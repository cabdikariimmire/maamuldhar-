const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const pino = require('pino');

const AUTH_DIR = path.join(__dirname, '../../.whatsapp_auth');

const state = {
  status: 'disconnected', // 'disconnected' | 'connecting' | 'qr' | 'connected'
  qrDataUrl: null,
  connectedPhone: null,
  connectedName: null,
  lastError: null,
  updatedAt: new Date().toISOString(),
};

let sock = null;
let manualDisconnect = false;
let reconnectTimer = null;

function touchState(patch) {
  Object.assign(state, patch, { updatedAt: new Date().toISOString() });
}

/**
 * Normalize phone number to international digits without '+' (defaults Somali local numbers to 252).
 */
function normalizePhoneDigits(rawPhone) {
  if (!rawPhone) return '';
  let digits = String(rawPhone).replace(/[^\d]/g, '');
  if (!digits) return '';

  // Strip international 00 prefix
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // Somali local numbers: 061xxxxxxx / 062 / 063 / 068 / 069 / 077 (10 digits)
  if (digits.length === 10 && digits.startsWith('0')) {
    digits = '252' + digits.slice(1);
  } else if (
    digits.length === 9 &&
    /^(61|62|63|64|65|66|67|68|69|77|90)/.test(digits)
  ) {
    digits = '252' + digits;
  }

  return digits;
}

function maskPhone(rawPhone) {
  const digits = normalizePhoneDigits(rawPhone);
  if (!digits) return '';
  if (digits.length <= 4) return '***' + digits;
  return '+' + digits.slice(0, 3) + ' ••• ' + digits.slice(-4);
}

function getStatus() {
  return {
    status: state.status,
    qr_data_url: state.qrDataUrl,
    connected_phone: state.connectedPhone,
    connected_name: state.connectedName,
    last_error: state.lastError,
    updated_at: state.updatedAt,
  };
}

function clearAuthDir() {
  try {
    if (fs.existsSync(AUTH_DIR)) {
      fs.rmSync(AUTH_DIR, { recursive: true, force: true });
    }
  } catch (err) {
    console.error('[WhatsApp] Failed to clear auth directory:', err.message);
  }
}

async function connect({ forceFresh = false } = {}) {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  if (forceFresh) {
    await disconnect();
  }

  if (state.status === 'connected' && sock) {
    return getStatus();
  }

  if ((state.status === 'connecting' || state.status === 'qr') && sock) {
    return getStatus();
  }

  manualDisconnect = false;
  touchState({ status: 'connecting', lastError: null, qrDataUrl: null });

  try {
    if (!fs.existsSync(AUTH_DIR)) {
      fs.mkdirSync(AUTH_DIR, { recursive: true });
    }

    const baileys = await import('@whiskeysockets/baileys');
    const makeWASocket = baileys.default || baileys.makeWASocket;
    const { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = baileys;

    const { state: authState, saveCreds } = await useMultiFileAuthState(AUTH_DIR);

    let version;
    try {
      const latest = await fetchLatestBaileysVersion();
      version = latest.version;
    } catch {
      version = undefined;
    }

    const logger = pino({ level: 'silent' });
    const socket = makeWASocket({
      auth: authState,
      ...(version ? { version } : {}),
      logger,
      browser: ['TailorFlow SaaS', 'Chrome', '1.0.0'],
      printQRInTerminal: false,
      markOnlineOnConnect: false,
      syncFullHistory: false,
    });

    sock = socket;

    socket.ev.on('creds.update', saveCreds);

    socket.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        try {
          const qrDataUrl = await QRCode.toDataURL(qr, {
            width: 300,
            margin: 2,
            color: { dark: '#0B332C', light: '#FFFFFF' },
          });
          touchState({ status: 'qr', qrDataUrl, lastError: null });
        } catch (err) {
          touchState({ lastError: 'Failed to render QR code: ' + err.message });
        }
      }

      if (connection === 'open') {
        const rawId = socket.user?.id || '';
        const phone = rawId.split(':')[0].split('@')[0] || null;
        touchState({
          status: 'connected',
          qrDataUrl: null,
          connectedPhone: phone,
          connectedName: socket.user?.name || '',
          lastError: null,
        });
        console.log(`[WhatsApp] Connected as ${phone || 'unknown'}`);
      }

      if (connection === 'close') {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const isLoggedOut = statusCode === DisconnectReason.loggedOut || statusCode === 401;

        sock = null;

        if (manualDisconnect || isLoggedOut) {
          clearAuthDir();
          touchState({
            status: 'disconnected',
            qrDataUrl: null,
            connectedPhone: null,
            connectedName: null,
            lastError: isLoggedOut ? 'WhatsApp session logged out. Please scan QR code again.' : null,
          });
          return;
        }

        // Transient disconnect or post-pairing restart (515): auto-reconnect cleanly
        touchState({
          status: 'connecting',
          qrDataUrl: null,
          lastError: null,
        });
        reconnectTimer = setTimeout(() => {
          connect().catch((err) => {
            touchState({ status: 'disconnected', lastError: err.message });
          });
        }, 2500);
      }
    });

    return getStatus();
  } catch (err) {
    sock = null;
    touchState({
      status: 'disconnected',
      qrDataUrl: null,
      lastError: err.message || 'Failed to start WhatsApp connection',
    });
    throw err;
  }
}

async function disconnect() {
  manualDisconnect = true;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  if (sock) {
    const currentSock = sock;
    sock = null;
    try {
      await currentSock.logout();
    } catch {
      try {
        currentSock.end(undefined);
      } catch {
        // ignore close errors
      }
    }
  }

  clearAuthDir();
  touchState({
    status: 'disconnected',
    qrDataUrl: null,
    connectedPhone: null,
    connectedName: null,
    lastError: null,
  });

  return getStatus();
}

async function restoreSessionIfExists() {
  if (process.env.NODE_ENV === 'test') return;
  const credsPath = path.join(AUTH_DIR, 'creds.json');
  if (fs.existsSync(credsPath)) {
    console.log('[WhatsApp] Existing session found, restoring connection...');
    try {
      await connect();
    } catch (err) {
      console.error('[WhatsApp] Auto-restore failed:', err.message);
    }
  }
}

async function sendTextMessage(rawPhone, text) {
  if (state.status !== 'connected' || !sock) {
    const err = new Error('WhatsApp is not connected. Please connect WhatsApp in Super Admin first.');
    err.status = 503;
    throw err;
  }

  const digits = normalizePhoneDigits(rawPhone);
  if (!digits || digits.length < 8) {
    const err = new Error('Invalid phone number for WhatsApp delivery');
    err.status = 400;
    throw err;
  }

  let targetJid = `${digits}@s.whatsapp.net`;
  try {
    const results = await sock.onWhatsApp(targetJid);
    if (Array.isArray(results) && results.length > 0 && results[0].exists && results[0].jid) {
      targetJid = results[0].jid;
    }
  } catch {
    // Fallback to direct JID if onWhatsApp lookup fails
  }

  await sock.sendMessage(targetJid, { text });
  return { phone: digits, jid: targetJid };
}

module.exports = {
  connect,
  disconnect,
  getStatus,
  restoreSessionIfExists,
  sendTextMessage,
  normalizePhoneDigits,
  maskPhone,
};
