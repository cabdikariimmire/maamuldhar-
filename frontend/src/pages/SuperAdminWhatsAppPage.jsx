import React, { useCallback, useEffect, useState } from 'react';
import {
  QrCode,
  Wifi,
  WifiOff,
  RefreshCw,
  LogOut,
  Send,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function SuperAdminWhatsAppPage() {
  const { lang } = useAuth();
  const isSo = lang === 'so';

  const [waState, setWaState] = useState({
    status: 'disconnected',
    qr_data_url: null,
    connected_phone: null,
    connected_name: null,
    last_error: null,
  });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');

  const [testPhone, setTestPhone] = useState('');
  const [testMessage, setTestMessage] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [testFeedback, setTestFeedback] = useState(null);

  const fetchStatus = useCallback(async () => {
    try {
      const data = await apiFetch('/super-admin/whatsapp/status');
      setWaState(data);
    } catch (err) {
      setError(err.message || 'Failed to load WhatsApp status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Poll automatically while connecting or displaying QR code
  useEffect(() => {
    const intervalMs =
      waState.status === 'connecting' || waState.status === 'qr' ? 2500 : 12000;
    const timer = setInterval(() => {
      fetchStatus();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [waState.status, fetchStatus]);

  const handleConnect = async (forceFresh = false) => {
    setError('');
    setActionLoading(true);
    try {
      const data = await apiFetch('/super-admin/whatsapp/connect', {
        method: 'POST',
        body: JSON.stringify({ force_fresh: forceFresh }),
      });
      setWaState(data);
      // Quickly poll once more to grab QR as soon as Baileys emits it
      setTimeout(fetchStatus, 1200);
    } catch (err) {
      setError(err.message || 'Failed to initialize WhatsApp connection');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setError('');
    setActionLoading(true);
    try {
      const data = await apiFetch('/super-admin/whatsapp/disconnect', {
        method: 'POST',
      });
      setWaState(data);
    } catch (err) {
      setError(err.message || 'Failed to disconnect WhatsApp');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendTest = async (e) => {
    e.preventDefault();
    setTestFeedback(null);
    setSendingTest(true);
    try {
      const res = await apiFetch('/super-admin/whatsapp/test', {
        method: 'POST',
        body: JSON.stringify({
          phone: testPhone,
          message: testMessage || undefined,
        }),
      });
      setTestFeedback({
        type: 'success',
        text: isSo
          ? `Fariinta tijaabada waxaa loo diray +${res.phone}!`
          : `Test message sent to +${res.phone}!`,
      });
      setTestMessage('');
    } catch (err) {
      setTestFeedback({
        type: 'error',
        text: err.message || (isSo ? 'Dirista fariintu way fashilantay' : 'Failed to send test message'),
      });
    } finally {
      setSendingTest(false);
    }
  };

  const isConnected = waState.status === 'connected';
  const isQr = waState.status === 'qr';
  const isConnecting = waState.status === 'connecting';

  const statusBadge = () => {
    if (isConnected) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
          <Wifi className="w-3.5 h-3.5" />
          {isSo ? 'Waa ku xiran yahay' : 'Connected'}
        </span>
      );
    }
    if (isQr) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
          <QrCode className="w-3.5 h-3.5" />
          {isSo ? 'Sugaya Scan-ka QR' : 'Waiting for QR Scan'}
        </span>
      );
    }
    if (isConnecting) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-100 text-sky-800">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          {isSo ? 'Ku xirmaya...' : 'Connecting...'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
        <WifiOff className="w-3.5 h-3.5" />
        {isSo ? 'Kuma xirna' : 'Disconnected'}
      </span>
    );
  };

  return (
    <div className="space-y-6 rise-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {isSo ? 'Xiriirinta WhatsApp (OTP)' : 'WhatsApp OTP Connection'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isSo
              ? 'Ku xir WhatsApp-kaaga QR Code si dukaamada loo diro koodhka OTP marka ay password-ka iloobaan.'
              : 'Link your WhatsApp via QR code to automatically send Forgot Password OTP codes to registered shops.'}
          </p>
        </div>
        <div>{statusBadge()}</div>
      </div>

      {(error || waState.last_error) && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error || waState.last_error}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left: QR / Connection Card */}
        <div className="card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {isSo ? 'Xaaladda WhatsApp-ka' : 'WhatsApp Session'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {isSo ? 'Ku xir taleefankaaga Maamulaha Guud' : 'Super Admin linked WhatsApp device'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={fetchStatus}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                title={isSo ? 'Cusboonaysii' : 'Refresh status'}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Connection Body */}
            <div className="py-6 flex flex-col items-center justify-center text-center min-h-[290px]">
              {isConnected ? (
                <div className="space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                    <CheckCircle2 className="w-9 h-9 text-emerald-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {isSo ? 'WhatsApp-ku wuu ku xiran yahay!' : 'WhatsApp is Connected!'}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1">
                      {waState.connected_name ? `${waState.connected_name} · ` : ''}
                      <span className="font-mono font-semibold text-emerald-700">
                        +{waState.connected_phone || '—'}
                      </span>
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 max-w-sm">
                    {isSo
                      ? 'Hadda dukaan kasta ama isticmaale kasta oo lambarkiisu diiwaangashan yahay wuxuu heli karaa OTP markuu "Forgot password" taabto.'
                      : 'Any registered shop owner or staff member with a phone number can now receive Forgot Password OTP codes via your WhatsApp.'}
                  </p>
                </div>
              ) : isQr && waState.qr_data_url ? (
                <div className="space-y-4">
                  <div className="p-3 bg-white rounded-2xl border-2 border-emerald-600/20 shadow-md inline-block">
                    <img
                      src={waState.qr_data_url}
                      alt="WhatsApp QR Code"
                      className="w-60 h-60 object-contain rounded-lg"
                    />
                  </div>
                  <div className="text-left bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 max-w-sm mx-auto space-y-1.5 text-xs text-slate-600">
                    <p className="font-bold text-slate-800">
                      {isSo ? 'Sida loo scan-gareeyo:' : 'How to scan:'}
                    </p>
                    <p>1. {isSo ? 'Fur WhatsApp-ka taleefankaaga' : 'Open WhatsApp on your phone'}</p>
                    <p>
                      2.{' '}
                      {isSo
                        ? 'Taabo Settings / Menu (⋮) → Linked Devices'
                        : 'Tap Settings / Menu (⋮) → Linked Devices'}
                    </p>
                    <p>
                      3.{' '}
                      {isSo
                        ? 'Taabo "Link a Device" oo ku beeg QR Code-kan'
                        : 'Tap "Link a Device" and point your camera at this QR code'}
                    </p>
                  </div>
                </div>
              ) : isConnecting ? (
                <div className="space-y-3">
                  <RefreshCw className="w-10 h-10 text-emerald-600 animate-spin mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">
                    {isSo ? 'Diyaarinaya QR Code-ka WhatsApp...' : 'Generating WhatsApp QR code...'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {isSo ? 'Fadlan sug ilbiriqsiyo yar' : 'Please wait a few seconds'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center">
                    <QrCode className="w-8 h-8 text-slate-400" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800">
                    {isSo ? 'WhatsApp weli laguma xirin' : 'WhatsApp Not Connected Yet'}
                  </h3>
                  <p className="text-xs text-slate-500 max-w-xs">
                    {isSo
                      ? 'Taabo badhanka hoose si aad u soo saarto QR Code aad taleefankaaga ku scan-garayso.'
                      : 'Click the button below to generate a QR code and link your WhatsApp account.'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
            {!isConnected && (
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleConnect(isQr)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                {actionLoading
                  ? isSo
                    ? 'Sugaya...'
                    : 'Please wait...'
                  : isQr
                  ? isSo
                    ? 'Cusboonaysii QR Code'
                    : 'Regenerate QR Code'
                  : isSo
                  ? 'Soo saar QR Code'
                  : 'Connect WhatsApp (QR)'}
              </button>
            )}

            {(isConnected || isQr || isConnecting) && (
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleDisconnect}
                className="py-2.5 px-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                {isSo ? 'Ka jar WhatsApp' : 'Disconnect'}
              </button>
            )}
          </div>
        </div>

        {/* Right: Test Message + How OTP works */}
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Send className="w-4 h-4 text-emerald-600" />
              {isSo ? 'Tijaabi Dirista WhatsApp' : 'Send Test WhatsApp Message'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {isSo
                ? 'Hubi in WhatsApp-kaagu fariimo diro ka hor inta aan dukaamadu adeegsan.'
                : 'Verify that your connected WhatsApp sends messages reliably.'}
            </p>

            <form onSubmit={handleSendTest} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isSo ? 'Lambarka WhatsApp (tusaale: 0615123456 ama +252615123456)' : 'WhatsApp Phone Number'}
                </label>
                <input
                  type="text"
                  required
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  placeholder="+252615123456"
                  className="w-full px-3.5 py-2.5 border text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isSo ? 'Fariinta (ikhtiyaari)' : 'Custom Message (optional)'}
                </label>
                <textarea
                  rows={2}
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  placeholder={
                    isSo
                      ? 'Fariin tijaabo ah oo ka timid MaamulDhar...'
                      : 'Test message from MaamulDhar...'
                  }
                  className="w-full px-3.5 py-2 border text-sm"
                />
              </div>

              {testFeedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-medium ${
                    testFeedback.type === 'success'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border border-rose-200 text-rose-700'
                  }`}
                >
                  {testFeedback.text}
                </div>
              )}

              <button
                type="submit"
                disabled={!isConnected || sendingTest}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {sendingTest
                  ? isSo
                    ? 'Diraya...'
                    : 'Sending...'
                  : isSo
                  ? 'Dir Fariin Tijaabo ah'
                  : 'Send Test Message'}
              </button>
            </form>
          </div>

          <div className="card p-6 bg-emerald-50/40 border-emerald-200/70">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              {isSo ? 'Sida OTP-gu u shaqeeyo' : 'How Forgot Password OTP Works'}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-600 leading-relaxed">
              <li>
                •{' '}
                {isSo
                  ? 'Markaad dukaan cusub diiwaangeliso, lambarka milkiilaha (Owner Phone) si toos ah ayuu u kaydsamaa.'
                  : 'When you register a new shop, the owner phone number is saved automatically on their account.'}
              </li>
              <li>
                •{' '}
                {isSo
                  ? 'Haddii milkiiluhu ama shaqaaluhu iloobo password-kiisa, wuxuu bogga Login-ka ka taabanayaa "Ma ilowday gelitaanka ama furaha?".'
                  : 'If a shop owner or staff member forgets their password, they click "Forgot login or password?" on the Login page.'}
              </li>
              <li>
                •{' '}
                {isSo
                  ? 'Nidaamku wuxuu WhatsApp-kaaga ku xiran uga dirayaa koodh 6-lambar ah (OTP) oo shaqeynaya 10 daqiiqo, kaddibna password cusub ayay samaysan karaan.'
                  : 'The system sends a 6-digit OTP (valid for 10 minutes) directly from your connected WhatsApp so they can securely set a new password.'}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
