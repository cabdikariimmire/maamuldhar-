const express = require('express');
const Tenant = require('../models/Tenant');
const Branch = require('../models/Branch');
const User = require('../models/User');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const PlatformBilling = require('../models/PlatformBilling');
const SupportProblem = require('../models/SupportProblem');
const ShopAnnouncement = require('../models/ShopAnnouncement');
const { authenticate, requireRole } = require('../middleware/auth');
const { toDecimal, fromDecimal } = require('../utils/decimal');
const { recordAudit } = require('../utils/audit');
const { seedDefaultGarmentsForTenant } = require('../seed/defaultGarments');
const whatsappService = require('../services/whatsapp');

const router = express.Router();

router.use(authenticate, requireRole('super_admin'));

function getCurrentPeriod() {
  return new Date().toISOString().slice(0, 7);
}

async function ensureMonthlyBillingForPeriod(period) {
  if (!period || period === 'all') return;
  const tenants = await Tenant.find({}, '_id').lean();
  if (tenants.length === 0) return;

  const ops = tenants.map((t) => ({
    updateOne: {
      filter: { tenant_id: t._id, billing_period: period },
      update: {
        $setOnInsert: {
          tenant_id: t._id,
          billing_period: period,
          status: 'unpaid',
          amount_usd: toDecimal(0),
          notified: false,
        },
      },
      upsert: true,
    },
  }));
  await PlatformBilling.bulkWrite(ops, { ordered: false }).catch(() => {});
}

router.get('/dashboard', async (req, res, next) => {
  try {
    const tenants = await Tenant.find().sort({ created_at: -1 }).lean();
    const totalBranches = await Branch.countDocuments();

    let activeShops = 0;
    let suspendedShops = 0;

    for (const t of tenants) {
      if (t.status === 'active') {
        activeShops += 1;
      } else {
        suspendedShops += 1;
      }
    }

    res.json({
      total_shops: tenants.length,
      active_shops: activeShops,
      suspended_shops: suspendedShops,
      total_branches: totalBranches,
      recent_shops: tenants.slice(0, 5),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/tenants', async (req, res, next) => {
  try {
    const tenants = await Tenant.find().sort({ created_at: -1 }).lean();
    const branchCounts = await Branch.aggregate([
      { $group: { _id: '$tenant_id', count: { $sum: 1 } } },
    ]);
    const branchMap = new Map(branchCounts.map((b) => [b._id.toString(), b.count]));

    const enriched = tenants.map((t) => ({
      ...t,
      default_low_stock_threshold: fromDecimal(t.default_low_stock_threshold, 2),
      branch_count: branchMap.get(t._id.toString()) || 0,
      is_subscription_active: t.status === 'active',
    }));

    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

router.post('/tenants', async (req, res, next) => {
  try {
    const {
      shop_name,
      owner_name,
      owner_phone,
      email,
      address,
      username,
      password,
      main_branch_name,
      theme,
    } = req.body;

    if (!shop_name || !owner_name || !owner_phone || !username || !password) {
      return res.status(400).json({
        message: 'shop_name, owner_name, owner_phone, username, and password are required',
      });
    }

    const existingUser = await User.findOne({ username: username.trim().toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ message: 'Username already exists' });
    }

    const tenant = await Tenant.create({
      name: shop_name,
      owner_name,
      owner_phone,
      email: email || '',
      address: address || '',
      theme: theme || 'emerald_gold',
      status: 'active',
      created_by: req.user._id,
    });

    const branch = await Branch.create({
      tenant_id: tenant._id,
      name: main_branch_name || 'Main Branch',
      address: address || '',
      phone: owner_phone,
      is_main: true,
    });

    const password_hash = await User.hashPassword(password);
    const ownerUser = await User.create({
      tenant_id: tenant._id,
      branch_id: null,
      name: owner_name,
      username: username.trim().toLowerCase(),
      email: email || '',
      phone: owner_phone,
      password_hash,
      role: 'shop_owner',
    });

    await seedDefaultGarmentsForTenant(tenant._id);

    await recordAudit({
      tenant_id: tenant._id,
      user_id: req.user._id,
      action: 'TENANT_CREATED',
      entity_type: 'Tenant',
      entity_id: tenant._id,
      details: { shop_name },
    });

    res.status(201).json({
      tenant,
      branch,
      owner: { _id: ownerUser._id, username: ownerUser.username, name: ownerUser.name, role: ownerUser.role },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/tenants/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    const tenant = await Tenant.findByIdAndUpdate(req.params.id, { status }, { new: true }).lean();
    if (!tenant) return res.status(404).json({ message: 'Tenant not found' });

    await recordAudit({
      tenant_id: tenant._id,
      user_id: req.user._id,
      action: status === 'suspended' ? 'TENANT_SUSPENDED' : 'TENANT_REACTIVATED',
      entity_type: 'Tenant',
      entity_id: tenant._id,
    });

    res.json(tenant);
  } catch (err) {
    next(err);
  }
});

router.patch('/tenants/:id/theme', async (req, res, next) => {
  try {
    const { theme } = req.body;
    const allowed = [
      'emerald_gold',
      'royal_navy',
      'sunset_amber',
      'amethyst_purple',
      'crimson_luxury',
      'minimal_slate',
      'nordic_frost',
    ];
    if (!allowed.includes(theme)) {
      return res.status(400).json({ message: 'Invalid theme selection' });
    }
    const tenant = await Tenant.findByIdAndUpdate(
      req.params.id,
      { theme },
      { new: true }
    ).lean();
    if (!tenant) return res.status(404).json({ message: 'Tenant not found' });

    await recordAudit({
      tenant_id: tenant._id,
      user_id: req.user._id,
      action: 'TENANT_THEME_UPDATED',
      entity_type: 'Tenant',
      entity_id: tenant._id,
      details: { theme },
    });

    res.json(tenant);
  } catch (err) {
    next(err);
  }
});

// Comprehensive Platform Report
router.get('/reports', async (req, res, next) => {
  try {
    await ensureMonthlyBillingForPeriod(getCurrentPeriod());

    const [
      tenants,
      branchCounts,
      userCounts,
      customerCounts,
      orderStats,
      billingRecords,
      problemStats,
    ] = await Promise.all([
      Tenant.find().sort({ created_at: -1 }).lean(),
      Branch.aggregate([{ $group: { _id: '$tenant_id', count: { $sum: 1 } } }]),
      User.aggregate([
        { $match: { tenant_id: { $ne: null } } },
        { $group: { _id: '$tenant_id', count: { $sum: 1 } } },
      ]),
      Customer.aggregate([{ $group: { _id: '$tenant_id', count: { $sum: 1 } } }]),
      Order.aggregate([
        {
          $group: {
            _id: '$tenant_id',
            count: { $sum: 1 },
            revenue: { $sum: { $toDouble: '$total_price_usd' } },
          },
        },
      ]),
      PlatformBilling.find().sort({ billing_period: -1 }).lean(),
      SupportProblem.aggregate([
        {
          $group: {
            _id: '$tenant_id',
            total: { $sum: 1 },
            open_count: {
              $sum: { $cond: [{ $ne: ['$status', 'resolved'] }, 1, 0] },
            },
            resolved_count: {
              $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const toMap = (arr) => new Map(arr.map((x) => [x._id?.toString(), x]));
    const branchMap = toMap(branchCounts);
    const userMap = toMap(userCounts);
    const customerMap = toMap(customerCounts);
    const orderMap = toMap(orderStats);
    const problemMap = toMap(problemStats);

    const billingMap = new Map();
    for (const b of billingRecords) {
      const tid = b.tenant_id.toString();
      if (!billingMap.has(tid)) {
        billingMap.set(tid, {
          total_paid: 0,
          count: 0,
          last_paid_at: null,
          paid_months: [],
          unpaid_months: [],
        });
      }
      const entry = billingMap.get(tid);
      const amt = fromDecimal(b.amount_usd, 2);
      if (b.status === 'paid') {
        entry.total_paid += amt;
        entry.count += 1;
        if (!entry.last_paid_at || (b.paid_at && new Date(b.paid_at) > new Date(entry.last_paid_at))) {
          entry.last_paid_at = b.paid_at;
        }
        entry.paid_months.push({
          billing_period: b.billing_period,
          amount_usd: amt,
          payment_method: b.payment_method,
          reference: b.reference,
          paid_at: b.paid_at,
        });
      } else {
        entry.unpaid_months.push(b.billing_period);
      }
    }

    let totalBranches = 0;
    let totalUsers = 0;
    let totalCustomers = 0;
    let totalOrders = 0;
    let totalOrderRevenue = 0;
    let totalBillingCollected = 0;
    let openProblems = 0;
    let resolvedProblems = 0;
    let activeShops = 0;
    let suspendedShops = 0;

    const shops = tenants.map((t) => {
      const tid = t._id.toString();
      const bCount = branchMap.get(tid)?.count || 0;
      const uCount = userMap.get(tid)?.count || 0;
      const cCount = customerMap.get(tid)?.count || 0;
      const oStat = orderMap.get(tid) || { count: 0, revenue: 0 };
      const billStat = billingMap.get(tid) || {
        total_paid: 0,
        count: 0,
        last_paid_at: null,
        paid_months: [],
        unpaid_months: [],
      };
      const probStat = problemMap.get(tid) || { total: 0, open_count: 0, resolved_count: 0 };

      if (t.status === 'active') activeShops += 1;
      else suspendedShops += 1;

      totalBranches += bCount;
      totalUsers += uCount;
      totalCustomers += cCount;
      totalOrders += oStat.count;
      totalOrderRevenue += oStat.revenue || 0;
      totalBillingCollected += billStat.total_paid || 0;
      openProblems += probStat.open_count;
      resolvedProblems += probStat.resolved_count;

      return {
        _id: t._id,
        name: t.name,
        owner_name: t.owner_name,
        owner_phone: t.owner_phone,
        email: t.email,
        address: t.address,
        status: t.status,
        theme: t.theme,
        labor_billing_mode: t.labor_billing_mode || 'per_garment',
        created_at: t.created_at,
        branch_count: bCount,
        user_count: uCount,
        customer_count: cCount,
        order_count: oStat.count,
        order_revenue_usd: Number((oStat.revenue || 0).toFixed(2)),
        billing_total_usd: Number((billStat.total_paid || 0).toFixed(2)),
        billing_count: billStat.count,
        last_paid_at: billStat.last_paid_at,
        paid_months: billStat.paid_months,
        unpaid_months: billStat.unpaid_months,
        open_problems: probStat.open_count,
        total_problems: probStat.total,
      };
    });

    res.json({
      summary: {
        total_shops: tenants.length,
        active_shops: activeShops,
        suspended_shops: suspendedShops,
        total_branches: totalBranches,
        total_users: totalUsers,
        total_customers: totalCustomers,
        total_orders: totalOrders,
        total_order_revenue_usd: Number(totalOrderRevenue.toFixed(2)),
        total_billing_collected_usd: Number(totalBillingCollected.toFixed(2)),
        open_problems: openProblems,
        resolved_problems: resolvedProblems,
      },
      shops,
    });
  } catch (err) {
    next(err);
  }
});

// Notification badge summary
router.get('/notifications/summary', async (req, res, next) => {
  try {
    const currentPeriod = getCurrentPeriod();
    await ensureMonthlyBillingForPeriod(currentPeriod);

    const [openCount, inProgressCount, unpaidCurrentMonthCount, billingCount] = await Promise.all([
      SupportProblem.countDocuments({ status: 'open' }),
      SupportProblem.countDocuments({ status: 'in_progress' }),
      PlatformBilling.countDocuments({ billing_period: currentPeriod, status: 'unpaid' }),
      PlatformBilling.countDocuments({ status: 'paid' }),
    ]);
    res.json({
      open_problems_count: openCount,
      in_progress_problems_count: inProgressCount,
      unresolved_problems_count: openCount + inProgressCount,
      unpaid_current_month_count: unpaidCurrentMonthCount,
      billing_count: billingCount,
    });
  } catch (err) {
    next(err);
  }
});

// Billing records (auto-generates unpaid for every new month for all owners)
router.get('/billing', async (req, res, next) => {
  try {
    const month = req.query.month || getCurrentPeriod();
    if (month !== 'all') {
      await ensureMonthlyBillingForPeriod(month);
    }

    const filter = {};
    if (month !== 'all') filter.billing_period = month;
    if (req.query.tenant_id) filter.tenant_id = req.query.tenant_id;
    if (req.query.status && ['paid', 'unpaid'].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const records = await PlatformBilling.find(filter)
      .populate('tenant_id', 'name owner_name owner_phone status')
      .sort({ status: -1, billing_period: -1, created_at: -1 })
      .lean();

    res.json(
      records.map((r) => ({
        ...r,
        amount_usd: fromDecimal(r.amount_usd, 2),
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.post('/billing', async (req, res, next) => {
  try {
    const { tenant_id, amount_usd, billing_period, payment_method, reference, note, paid_at } = req.body;
    if (!tenant_id || amount_usd === undefined || Number(amount_usd) <= 0) {
      return res.status(400).json({ message: 'tenant_id and positive amount_usd are required' });
    }
    const tenant = await Tenant.findById(tenant_id).lean();
    if (!tenant) return res.status(404).json({ message: 'Shop tenant not found' });

    const period = billing_period || getCurrentPeriod();
    const record = await PlatformBilling.findOneAndUpdate(
      { tenant_id, billing_period: period },
      {
        $set: {
          amount_usd: toDecimal(amount_usd),
          billing_period: period,
          status: 'paid',
          payment_method: payment_method || 'EVC Plus',
          reference: reference || '',
          note: note || '',
          paid_at: paid_at ? new Date(paid_at) : new Date(),
          recorded_by: req.user._id,
        },
      },
      { upsert: true, new: true }
    );

    await recordAudit({
      tenant_id: tenant._id,
      user_id: req.user._id,
      action: 'PLATFORM_BILLING_RECORDED',
      entity_type: 'PlatformBilling',
      entity_id: record._id,
      details: { billing_period: period, amount_usd: Number(amount_usd), payment_method: record.payment_method },
    });

    const populated = await PlatformBilling.findById(record._id)
      .populate('tenant_id', 'name owner_name owner_phone status')
      .lean();

    res.status(201).json({
      ...populated,
      amount_usd: fromDecimal(populated.amount_usd, 2),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/billing/:id/pay', async (req, res, next) => {
  try {
    const { amount_usd, payment_method, reference, note, paid_at } = req.body;
    if (amount_usd === undefined || Number(amount_usd) <= 0) {
      return res.status(400).json({ message: 'Positive amount_usd is required' });
    }
    const updated = await PlatformBilling.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: 'paid',
          amount_usd: toDecimal(amount_usd),
          payment_method: payment_method || 'EVC Plus',
          reference: reference || '',
          note: note || '',
          paid_at: paid_at ? new Date(paid_at) : new Date(),
          recorded_by: req.user._id,
        },
      },
      { new: true }
    )
      .populate('tenant_id', 'name owner_name owner_phone status')
      .lean();
    if (!updated) return res.status(404).json({ message: 'Billing record not found' });

    res.json({ ...updated, amount_usd: fromDecimal(updated.amount_usd, 2) });
  } catch (err) {
    next(err);
  }
});

router.patch('/billing/:id/unpay', async (req, res, next) => {
  try {
    const updated = await PlatformBilling.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: 'unpaid',
          paid_at: null,
        },
      },
      { new: true }
    )
      .populate('tenant_id', 'name owner_name owner_phone status')
      .lean();
    if (!updated) return res.status(404).json({ message: 'Billing record not found' });

    res.json({ ...updated, amount_usd: fromDecimal(updated.amount_usd, 2) });
  } catch (err) {
    next(err);
  }
});

router.post('/billing/:id/notify', async (req, res, next) => {
  try {
    const { amount_usd, notify_message } = req.body;
    const existing = await PlatformBilling.findById(req.params.id).lean();
    if (!existing) return res.status(404).json({ message: 'Billing record not found' });

    const updates = {
      notified: true,
      notified_at: new Date(),
      notify_message:
        notify_message?.trim() ||
        `Fadlan bixi lacagta bisha ${existing.billing_period}.`,
    };
    if (amount_usd !== undefined && Number(amount_usd) > 0) {
      updates.amount_usd = toDecimal(amount_usd);
    }

    const updated = await PlatformBilling.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true }
    )
      .populate('tenant_id', 'name owner_name owner_phone status')
      .lean();

    res.json({ ...updated, amount_usd: fromDecimal(updated.amount_usd, 2) });
  } catch (err) {
    next(err);
  }
});

router.post('/billing/notify-all', async (req, res, next) => {
  try {
    const month = req.body.month || getCurrentPeriod();
    await ensureMonthlyBillingForPeriod(month);
    const message =
      req.body.notify_message?.trim() ||
      `Fadlan bixi lacagta bisha ${month}.`;

    const result = await PlatformBilling.updateMany(
      { billing_period: month, status: 'unpaid' },
      {
        $set: {
          notified: true,
          notified_at: new Date(),
          notify_message: message,
        },
      }
    );

    res.json({ modifiedCount: result.modifiedCount });
  } catch (err) {
    next(err);
  }
});

router.delete('/billing/:id', async (req, res, next) => {
  try {
    const deleted = await PlatformBilling.findByIdAndDelete(req.params.id).lean();
    if (!deleted) return res.status(404).json({ message: 'Billing record not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
});

// Problems / Issues (from Shop Owners & Super Admin)
router.get('/problems', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.tenant_id) filter.tenant_id = req.query.tenant_id;

    const problems = await SupportProblem.find(filter)
      .populate('tenant_id', 'name owner_name owner_phone status')
      .sort({ created_at: -1 })
      .lean();
    res.json(problems);
  } catch (err) {
    next(err);
  }
});

router.post('/problems', async (req, res, next) => {
  try {
    const { tenant_id, title, category, priority, description } = req.body;
    if (!tenant_id || !title || !title.trim() || !description || !description.trim()) {
      return res.status(400).json({ message: 'tenant_id, title, and description are required' });
    }
    const tenant = await Tenant.findById(tenant_id).lean();
    if (!tenant) return res.status(404).json({ message: 'Shop tenant not found' });

    const problem = await SupportProblem.create({
      tenant_id,
      reported_by: req.user._id,
      reporter_name: req.user.name || 'Platform Super Admin',
      reporter_role: 'super_admin',
      title: title.trim(),
      category: ['technical', 'billing', 'feature', 'other'].includes(category) ? category : 'technical',
      priority: ['low', 'medium', 'high'].includes(priority) ? priority : 'medium',
      description: description.trim(),
      status: 'open',
    });

    const populated = await SupportProblem.findById(problem._id)
      .populate('tenant_id', 'name owner_name owner_phone status')
      .lean();
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

router.patch('/problems/:id', async (req, res, next) => {
  try {
    const { status, admin_note } = req.body;
    const updates = {};
    if (status && ['open', 'in_progress', 'resolved'].includes(status)) {
      updates.status = status;
      updates.resolved_at = status === 'resolved' ? new Date() : null;
    }
    if (admin_note !== undefined) {
      updates.admin_note = admin_note;
    }

    const updated = await SupportProblem.findByIdAndUpdate(req.params.id, updates, { new: true })
      .populate('tenant_id', 'name owner_name owner_phone status')
      .lean();
    if (!updated) return res.status(404).json({ message: 'Problem not found' });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// WhatsApp Connection & QR Setup (Super Admin)
router.get('/whatsapp/status', (req, res) => {
  res.json(whatsappService.getStatus());
});

router.post('/whatsapp/connect', async (req, res, next) => {
  try {
    const forceFresh = Boolean(req.body?.force_fresh);
    const status = await whatsappService.connect({ forceFresh });
    res.json(status);
  } catch (err) {
    next(err);
  }
});

router.post('/whatsapp/disconnect', async (req, res, next) => {
  try {
    const status = await whatsappService.disconnect();
    res.json(status);
  } catch (err) {
    next(err);
  }
});

router.post('/whatsapp/test', async (req, res, next) => {
  try {
    const { phone, message } = req.body;
    if (!phone || !phone.trim()) {
      return res.status(400).json({ message: 'Phone number is required' });
    }
    const text =
      (message && message.trim()) ||
      'TailorFlow SaaS: WhatsApp connection test successful! OTP delivery is ready.';
    const result = await whatsappService.sendTextMessage(phone.trim(), text);
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
});

// Super Admin Top System Announcements (for all shops or a specific shop)
router.get('/announcements', async (req, res, next) => {
  try {
    const list = await ShopAnnouncement.find()
      .populate('tenant_id', 'name')
      .sort({ created_at: -1 })
      .limit(30)
      .lean();
    res.json(list);
  } catch (err) {
    next(err);
  }
});

router.post('/announcements', async (req, res, next) => {
  try {
    const { tenant_id, title, message, tone } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ message: 'Message text is required' });
    }
    const created = await ShopAnnouncement.create({
      tenant_id: tenant_id || null,
      title: (title || '').trim(),
      message: message.trim(),
      tone: ['info', 'warning', 'success'].includes(tone) ? tone : 'info',
      is_active: true,
      created_by: req.user._id,
    });
    const populated = await ShopAnnouncement.findById(created._id).populate('tenant_id', 'name').lean();
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

router.delete('/announcements/:id', async (req, res, next) => {
  try {
    await ShopAnnouncement.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
