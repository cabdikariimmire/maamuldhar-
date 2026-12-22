const Order = require('../models/Order');
const whatsappService = require('./whatsapp');

let timer = null;
let running = false;

async function processScheduledReadyNotifications() {
  if (running) return;
  if (whatsappService.getStatus().status !== 'connected') return;

  running = true;
  try {
    const now = new Date();
    const dueToNotify = await Order.find({
      status: 'ready',
      ready_notify_at: { $ne: null, $lte: now },
      ready_notified_at: null,
    })
      .populate('customer_id', 'name phone')
      .populate('tenant_id', 'name')
      .lean();

    if (dueToNotify.length === 0) return;

    // Group by tenant + customer so each client gets 1 clean personalized message
    const groups = new Map();
    for (const o of dueToNotify) {
      const cust = o.customer_id;
      const tenant = o.tenant_id;
      if (!cust || !cust.phone || cust.phone === 'N/A') {
        await Order.updateOne({ _id: o._id }, { $set: { ready_notified_at: now } });
        continue;
      }
      const key = `${tenant?._id || 't'}:${cust._id}`;
      if (!groups.has(key)) {
        groups.set(key, {
          shopName: tenant?.name || 'dukaanka',
          customerName: cust.name || 'Macmiil',
          phone: cust.phone,
          garments: [],
          orderIds: [],
        });
      }
      const g = groups.get(key);
      g.garments.push(o.garment_name_snapshot);
      g.orderIds.push(o._id);
    }

    for (const g of groups.values()) {
      const uniqueGarments = [...new Set(g.garments)].join(', ');
      const msg = [
        `Asc ${g.customerName},`,
        `Dharkaagii (${uniqueGarments}) waa diyaar. Fadlan ka soo qaado dukaanka ${g.shopName}.`,
        'Mahadsanid!',
      ].join('\n');

      try {
        await whatsappService.sendTextMessage(g.phone, msg);
        await Order.updateMany(
          { _id: { $in: g.orderIds } },
          { $set: { ready_notified_at: new Date() } }
        );
        console.log(`[DueNotifier] Auto WhatsApp sent to ${g.customerName} (${g.phone})`);
        await new Promise((r) => setTimeout(r, 600));
      } catch (err) {
        console.warn(`[DueNotifier] Failed to notify ${g.customerName}:`, err.message);
      }
    }
  } catch (err) {
    console.error('[DueNotifier] Error checking scheduled notifications:', err.message);
  } finally {
    running = false;
  }
}

function startDueNotifier() {
  if (process.env.NODE_ENV === 'test' || timer) return;
  timer = setInterval(processScheduledReadyNotifications, 60 * 1000);
  // Also run once 10s after boot in case notifications matured while server restarted
  setTimeout(processScheduledReadyNotifications, 10 * 1000);
}

module.exports = { startDueNotifier, processScheduledReadyNotifications };
