const express = require('express');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const Measurement = require('../models/Measurement');
const FabricSale = require('../models/FabricSale');
const Payment = require('../models/Payment');
const {
  authenticate,
  requireTenantContext,
  enforceSubscriptionWritable,
} = require('../middleware/auth');
const { fromDecimal } = require('../utils/decimal');
const { serializeOrder, serializePayment } = require('../utils/serializers');
const whatsappService = require('../services/whatsapp');

const router = express.Router();

router.use(authenticate, requireTenantContext, enforceSubscriptionWritable);

function classifyGarmentName(name) {
  const text = String(name || '').toLowerCase();
  if (/khamiis|qamiis|thobe|thawb|jalabiya/.test(text)) return 'khamiis';
  if (/suit|suud|jacket|blazer|koodh/.test(text)) return 'suit';
  if (/trouser|surwaal|pant|chino|slacks/.test(text)) return 'trousers';
  if (/shirt|shaati|shati|polo/.test(text)) return 'shirt';
  return 'other';
}

router.get('/', async (req, res, next) => {
  try {
    const query = { tenant_id: req.user.tenant_id };
    if (req.query.q) {
      const regex = new RegExp(req.query.q.trim(), 'i');
      query.$or = [{ name: regex }, { phone: regex }, { customer_code: regex }];
    }

    const [customers, orderAgg, saleAgg] = await Promise.all([
      Customer.find(query).sort({ created_at: -1 }).lean(),
      Order.aggregate([
        { $match: { tenant_id: req.user.tenant_id, status: { $ne: 'cancelled' } } },
        {
          $group: {
            _id: '$customer_id',
            orders_count: { $sum: 1 },
            ready_orders_count: {
              $sum: { $cond: [{ $eq: ['$status', 'ready'] }, 1, 0] },
            },
            active_orders_count: {
              $sum: {
                $cond: [{ $in: ['$status', ['pending', 'assigned', 'in_progress', 'ready']] }, 1, 0],
              },
            },
            total_billed: { $sum: { $toDouble: '$total_price_usd' } },
            total_paid: { $sum: { $toDouble: '$total_paid_usd' } },
            total_balance: { $sum: { $toDouble: '$remaining_balance_usd' } },
            last_order_at: { $max: '$created_at' },
          },
        },
      ]),
      FabricSale.aggregate([
        { $match: { tenant_id: req.user.tenant_id, customer_id: { $ne: null } } },
        {
          $group: {
            _id: '$customer_id',
            sales_count: { $sum: 1 },
            total_billed: { $sum: { $toDouble: '$total_amount_usd' } },
            total_paid: { $sum: { $toDouble: '$total_paid_usd' } },
            total_balance: { $sum: { $toDouble: '$remaining_balance_usd' } },
          },
        },
      ]),
    ]);

    const orderMap = new Map(orderAgg.map((x) => [x._id?.toString(), x]));
    const saleMap = new Map(saleAgg.map((x) => [x._id?.toString(), x]));

    const enriched = customers.map((c) => {
      const cid = c._id.toString();
      const o = orderMap.get(cid) || {};
      const s = saleMap.get(cid) || {};
      const totalBilled = (o.total_billed || 0) + (s.total_billed || 0);
      const totalPaid = (o.total_paid || 0) + (s.total_paid || 0);
      const totalBalance = (o.total_balance || 0) + (s.total_balance || 0);

      return {
        ...c,
        stats: {
          orders_count: o.orders_count || 0,
          ready_orders_count: o.ready_orders_count || 0,
          active_orders_count: o.active_orders_count || 0,
          fabric_sales_count: s.sales_count || 0,
          total_billed_usd: Number(totalBilled.toFixed(2)),
          total_paid_usd: Number(totalPaid.toFixed(2)),
          outstanding_balance_usd: Number(totalBalance.toFixed(2)),
          last_order_at: o.last_order_at || null,
        },
      };
    });

    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, phone, notes } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ message: 'Customer name and phone are required' });
    }
    const count = await Customer.countDocuments({ tenant_id: req.user.tenant_id });
    const customer_code = `CUST-${String(count + 1).padStart(4, '0')}`;

    const customer = await Customer.create({
      tenant_id: req.user.tenant_id,
      customer_code,
      name: name.trim(),
      phone: phone.trim(),
      notes: notes || '',
      created_by: req.user._id,
    });
    res.status(201).json(customer);
  } catch (err) {
    next(err);
  }
});

router.post('/notify-all-ready', async (req, res, next) => {
  try {
    if (whatsappService.getStatus().status !== 'connected') {
      return res.status(503).json({
        message: 'WhatsApp is not connected. Please connect WhatsApp in Super Admin first.',
      });
    }

    const orderQuery = {
      tenant_id: req.user.tenant_id,
      status: 'ready',
    };
    if (req.user.branch_id) orderQuery.branch_id = req.user.branch_id;

    const readyOrders = await Order.find(orderQuery)
      .populate('customer_id', 'name phone')
      .lean();

    if (readyOrders.length === 0) {
      return res.status(400).json({ message: 'No customers currently have ready garments to notify.' });
    }

    // Group ready garments by customer so each person receives 1 personalized message by name
    const byCustomer = new Map();
    for (const o of readyOrders) {
      const cust = o.customer_id;
      if (!cust || !cust.phone || cust.phone === 'N/A') continue;
      const cid = cust._id.toString();
      if (!byCustomer.has(cid)) {
        byCustomer.set(cid, {
          name: cust.name || 'Macmiil',
          phone: cust.phone,
          garments: [],
        });
      }
      byCustomer.get(cid).garments.push(o.garment_name_snapshot);
    }

    if (byCustomer.size === 0) {
      return res.status(400).json({ message: 'None of the customers with ready orders have a valid phone number.' });
    }

    const shopName = req.tenant?.name || 'dukaanka';
    let sentCount = 0;
    let failedCount = 0;
    const sentNames = [];

    for (const entry of byCustomer.values()) {
      const uniqueGarments = [...new Set(entry.garments)].join(', ');
      const msg = [
        `Asc ${entry.name},`,
        `Dharkaagii (${uniqueGarments}) waa diyaar. Fadlan ka soo qaado dukaanka ${shopName}.`,
        'Mahadsanid!',
      ].join('\n');

      try {
        await whatsappService.sendTextMessage(entry.phone, msg);
        sentCount += 1;
        sentNames.push(entry.name);
        // Polite 600ms pacing between messages
        await new Promise((r) => setTimeout(r, 600));
      } catch (err) {
        failedCount += 1;
        console.warn(`[WhatsApp Bulk Ready] Failed for ${entry.name}:`, err.message);
      }
    }

    res.json({
      sent_count: sentCount,
      failed_count: failedCount,
      total_customers: byCustomer.size,
      sent_names: sentNames,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const customer = await Customer.findOne({
      _id: req.params.id,
      tenant_id: req.user.tenant_id,
    }).lean();
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    const [measurements, orders, fabricSales, payments] = await Promise.all([
      Measurement.find({ tenant_id: req.user.tenant_id, customer_id: customer._id })
        .populate('garment_type_id', 'name_en name_so')
        .sort({ created_at: -1 })
        .lean(),
      Order.find({ tenant_id: req.user.tenant_id, customer_id: customer._id })
        .populate('assigned_tailor_id', 'name')
        .populate('branch_id', 'name')
        .sort({ created_at: -1 })
        .lean(),
      FabricSale.find({ tenant_id: req.user.tenant_id, customer_id: customer._id })
        .populate('fabric_id', 'name image_url')
        .populate('branch_id', 'name')
        .sort({ created_at: -1 })
        .lean(),
      Payment.find({ tenant_id: req.user.tenant_id, customer_id: customer._id })
        .populate('order_id', 'order_number garment_name_snapshot')
        .sort({ created_at: -1 })
        .lean(),
    ]);

    const serializedOrders = orders.map(serializeOrder);
    const serializedSales = fabricSales.map((s) => ({
      ...s,
      meters_sold: fromDecimal(s.meters_sold, 2),
      price_per_meter_usd: fromDecimal(s.price_per_meter_usd, 2),
      total_amount_usd: fromDecimal(s.total_amount_usd, 2),
      total_paid_usd: fromDecimal(s.total_paid_usd, 2),
      remaining_balance_usd: fromDecimal(s.remaining_balance_usd, 2),
    }));
    const serializedPayments = payments.map(serializePayment);

    const activeOrders = serializedOrders.filter((o) => o.status !== 'cancelled');
    const garmentCounts = { shirt: 0, trousers: 0, suit: 0, khamiis: 0, other: 0 };
    for (const o of activeOrders) {
      const k = classifyGarmentName(o.garment_name_snapshot);
      garmentCounts[k] = (garmentCounts[k] || 0) + 1;
    }

    const debts = [];
    for (const o of activeOrders) {
      if (o.remaining_balance_usd > 0) {
        debts.push({
          _id: o._id,
          type: 'order',
          reference: o.order_number,
          item_label: o.garment_name_snapshot,
          total_amount_usd: o.total_price_usd,
          paid_amount_usd: o.total_paid_usd,
          remaining_balance_usd: o.remaining_balance_usd,
          debt_due_date: o.debt_due_date,
          created_at: o.created_at,
        });
      }
    }
    for (const s of serializedSales) {
      if (s.remaining_balance_usd > 0) {
        debts.push({
          _id: s._id,
          type: 'fabric_sale',
          reference: 'Direct Sale',
          item_label: `${s.fabric_name_snapshot} (${s.meters_sold} yd)`,
          total_amount_usd: s.total_amount_usd,
          paid_amount_usd: s.total_paid_usd,
          remaining_balance_usd: s.remaining_balance_usd,
          debt_due_date: s.debt_due_date,
          created_at: s.created_at,
        });
      }
    }

    const totalBilled =
      activeOrders.reduce((s, o) => s + o.total_price_usd, 0) +
      serializedSales.reduce((s, x) => s + x.total_amount_usd, 0);
    const totalPaid =
      activeOrders.reduce((s, o) => s + o.total_paid_usd, 0) +
      serializedSales.reduce((s, x) => s + x.total_paid_usd, 0);
    const totalBalance =
      activeOrders.reduce((s, o) => s + o.remaining_balance_usd, 0) +
      serializedSales.reduce((s, x) => s + x.remaining_balance_usd, 0);

    res.json({
      customer,
      measurements: measurements.map((m) => ({
        ...m,
        values: m.values instanceof Map ? Object.fromEntries(m.values) : m.values || {},
      })),
      orders: serializedOrders,
      fabric_sales: serializedSales,
      payments: serializedPayments,
      debts,
      summary: {
        total_orders: activeOrders.length,
        total_fabric_sales: serializedSales.length,
        total_billed_usd: Number(totalBilled.toFixed(2)),
        total_paid_usd: Number(totalPaid.toFixed(2)),
        outstanding_balance_usd: Number(totalBalance.toFixed(2)),
        garment_counts: garmentCounts,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const { name, phone, notes } = req.body;
    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, tenant_id: req.user.tenant_id },
      { ...(name !== undefined && { name }), ...(phone !== undefined && { phone }), ...(notes !== undefined && { notes }) },
      { new: true }
    ).lean();
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    res.json(customer);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
