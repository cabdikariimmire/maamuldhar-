const express = require('express');
const Order = require('../models/Order');
const FabricSale = require('../models/FabricSale');
const Payment = require('../models/Payment');
const {
  authenticate,
  requireTenantContext,
  enforceSubscriptionWritable,
  resolveBranchFilter,
  requireRole,
} = require('../middleware/auth');
const { toDecimal, fromDecimal, addDec, subDec } = require('../utils/decimal');
const { recordAudit } = require('../utils/audit');
const whatsappService = require('../services/whatsapp');

const router = express.Router();

router.use(authenticate, requireTenantContext, enforceSubscriptionWritable);

function classifyDue(dueDate) {
  if (!dueDate) return { is_overdue: false, is_due_today: false, is_due_alert: false };
  const todayStr = new Date().toISOString().slice(0, 10);
  const dueStr = new Date(dueDate).toISOString().slice(0, 10);
  const is_due_today = dueStr === todayStr;
  const is_overdue = dueStr < todayStr;
  return {
    is_overdue,
    is_due_today,
    is_due_alert: is_overdue || is_due_today,
  };
}

router.get('/', async (req, res, next) => {
  try {
    const branchId = await resolveBranchFilter(req, req.query.branch_id);
    const scope = { tenant_id: req.user.tenant_id };
    if (branchId) scope.branch_id = branchId;

    const [orders, sales] = await Promise.all([
      Order.find({
        ...scope,
        status: { $ne: 'cancelled' },
        payment_status: { $in: ['unpaid', 'partially_paid'] },
      })
        .populate('customer_id', 'name phone customer_code')
        .populate('branch_id', 'name')
        .lean(),
      FabricSale.find({
        ...scope,
        payment_status: { $in: ['unpaid', 'partially_paid'] },
      })
        .populate('customer_id', 'name phone customer_code')
        .populate('branch_id', 'name')
        .lean(),
    ]);

    const debts = [];

    for (const o of orders) {
      const remaining = fromDecimal(o.remaining_balance_usd, 2);
      if (remaining <= 0) continue;
      const dueFlags = classifyDue(o.debt_due_date);
      debts.push({
        _id: o._id,
        type: 'order',
        reference: o.order_number,
        item_label: o.garment_name_snapshot,
        customer_name: o.customer_id?.name || 'Customer',
        customer_phone: o.customer_id?.phone || '',
        branch_name: o.branch_id?.name || '',
        total_amount_usd: fromDecimal(o.total_price_usd, 2),
        paid_amount_usd: fromDecimal(o.total_paid_usd, 2),
        remaining_balance_usd: remaining,
        debt_due_date: o.debt_due_date,
        created_at: o.created_at,
        ...dueFlags,
      });
    }

    for (const s of sales) {
      const remaining = fromDecimal(s.remaining_balance_usd, 2);
      if (remaining <= 0) continue;
      const dueFlags = classifyDue(s.debt_due_date);
      debts.push({
        _id: s._id,
        type: 'fabric_sale',
        reference: 'Direct Sale',
        item_label: `${s.fabric_name_snapshot} (${fromDecimal(s.meters_sold, 2)} yd)`,
        customer_name: s.customer_id?.name || s.customer_name_snapshot || 'Walk-in',
        customer_phone: s.customer_id?.phone || '',
        branch_name: s.branch_id?.name || '',
        total_amount_usd: fromDecimal(s.total_amount_usd, 2),
        paid_amount_usd: fromDecimal(s.total_paid_usd, 2),
        remaining_balance_usd: remaining,
        debt_due_date: s.debt_due_date,
        created_at: s.created_at,
        ...dueFlags,
      });
    }

    debts.sort((a, b) => {
      if (a.is_due_alert !== b.is_due_alert) return a.is_due_alert ? -1 : 1;
      if (a.debt_due_date && b.debt_due_date) {
        return new Date(a.debt_due_date) - new Date(b.debt_due_date);
      }
      if (a.debt_due_date) return -1;
      if (b.debt_due_date) return 1;
      return new Date(b.created_at) - new Date(a.created_at);
    });

    const totalDebt = debts.reduce((sum, d) => sum + d.remaining_balance_usd, 0);
    const dueAlertsCount = debts.filter((d) => d.is_due_alert).length;

    res.json({
      debts,
      summary: {
        total_debt_usd: Number(totalDebt.toFixed(2)),
        due_alerts_count: dueAlertsCount,
        total_count: debts.length,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:type/:id/due-date', requireRole('shop_owner', 'manager', 'receptionist', 'cashier'), async (req, res, next) => {
  try {
    const { type, id } = req.params;
    const { debt_due_date } = req.body;
    const query = { _id: id, tenant_id: req.user.tenant_id };
    if (req.user.branch_id) query.branch_id = req.user.branch_id;

    const Model = type === 'fabric_sale' ? FabricSale : Order;
    const updated = await Model.findOneAndUpdate(
      query,
      { debt_due_date: debt_due_date ? new Date(debt_due_date) : null },
      { new: true }
    ).lean();

    if (!updated) return res.status(404).json({ message: 'Debt record not found' });
    res.json({ message: 'Due date updated', debt_due_date: updated.debt_due_date });
  } catch (err) {
    next(err);
  }
});

router.post('/:type/:id/pay', requireRole('shop_owner', 'manager', 'receptionist', 'cashier'), async (req, res, next) => {
  try {
    const { type, id } = req.params;
    const { amount_usd, payment_method, notes } = req.body;
    const query = { _id: id, tenant_id: req.user.tenant_id };
    if (req.user.branch_id) query.branch_id = req.user.branch_id;

    if (type === 'order') {
      const order = await Order.findOne(query);
      if (!order) return res.status(404).json({ message: 'Order debt not found' });

      const remaining = fromDecimal(order.remaining_balance_usd, 2);
      const amount = amount_usd !== undefined ? Number(amount_usd) : remaining;
      if (!amount || amount <= 0 || amount > remaining) {
        return res.status(400).json({ message: `Invalid payment amount (max $${remaining})` });
      }

      const newPaid = addDec(order.total_paid_usd, amount, 2);
      const newBalance = subDec(order.total_price_usd, newPaid, 2);
      order.total_paid_usd = toDecimal(newPaid);
      order.remaining_balance_usd = toDecimal(newBalance);
      order.payment_status = newBalance === 0 ? 'paid' : 'partially_paid';
      await order.save();

      const payCount = await Payment.countDocuments({ tenant_id: req.user.tenant_id });
      const receipt_number = `RCPT-${String(payCount + 1).padStart(5, '0')}`;
      await Payment.create({
        tenant_id: req.user.tenant_id,
        branch_id: order.branch_id,
        order_id: order._id,
        customer_id: order.customer_id,
        receipt_number,
        amount_usd: toDecimal(amount),
        payment_method: payment_method || 'cash',
        notes: notes || 'Debt settlement',
        recorded_by: req.user._id,
      });

      await recordAudit({
        tenant_id: req.user.tenant_id,
        branch_id: order.branch_id,
        user_id: req.user._id,
        action: 'DEBT_PAID',
        entity_type: 'Order',
        entity_id: order._id,
        details: { order_number: order.order_number, amount, newBalance },
      });

      return res.json({
        message: 'Payment recorded',
        receipt_number,
        amount_paid_usd: amount,
        remaining_balance_usd: newBalance,
        payment_method: payment_method || 'cash',
      });
    }

    if (type === 'fabric_sale') {
      const sale = await FabricSale.findOne(query);
      if (!sale) return res.status(404).json({ message: 'Fabric sale debt not found' });

      const remaining = fromDecimal(sale.remaining_balance_usd, 2);
      const amount = amount_usd !== undefined ? Number(amount_usd) : remaining;
      if (!amount || amount <= 0 || amount > remaining) {
        return res.status(400).json({ message: `Invalid payment amount (max $${remaining})` });
      }

      const currentPaid =
        sale.total_paid_usd !== undefined && sale.total_paid_usd !== null
          ? fromDecimal(sale.total_paid_usd, 2)
          : 0;
      const newPaid = addDec(currentPaid, amount, 2);
      const newBalance = subDec(sale.total_amount_usd, newPaid, 2);
      sale.total_paid_usd = toDecimal(newPaid);
      sale.remaining_balance_usd = toDecimal(newBalance);
      sale.payment_status = newBalance === 0 ? 'paid' : 'partially_paid';
      await sale.save();

      await recordAudit({
        tenant_id: req.user.tenant_id,
        branch_id: sale.branch_id,
        user_id: req.user._id,
        action: 'FABRIC_SALE_DEBT_PAID',
        entity_type: 'FabricSale',
        entity_id: sale._id,
        details: { fabric: sale.fabric_name_snapshot, amount, newBalance },
      });

      const saleReceipt = `FS-${Date.now().toString().slice(-5)}`;
      return res.json({
        message: 'Payment recorded',
        receipt_number: saleReceipt,
        amount_paid_usd: amount,
        remaining_balance_usd: newBalance,
        payment_method: payment_method || 'cash',
      });
    }

    res.status(400).json({ message: 'Invalid debt type' });
  } catch (err) {
    next(err);
  }
});

router.post('/:type/:id/remind', requireRole('shop_owner', 'manager', 'receptionist', 'cashier'), async (req, res, next) => {
  try {
    const { type, id } = req.params;
    const query = { _id: id, tenant_id: req.user.tenant_id };
    if (req.user.branch_id) query.branch_id = req.user.branch_id;

    let custName = 'Macmiil';
    let custPhone = '';
    let remaining = 0;
    let itemDesc = '';

    if (type === 'order') {
      const order = await Order.findOne(query).populate('customer_id', 'name phone').lean();
      if (!order) return res.status(404).json({ message: 'Order debt not found' });
      custName = order.customer_id?.name || custName;
      custPhone = order.customer_id?.phone || '';
      remaining = fromDecimal(order.remaining_balance_usd, 2);
      itemDesc = `${order.garment_name_snapshot} (#${order.order_number})`;
    } else if (type === 'fabric_sale') {
      const sale = await FabricSale.findOne(query).populate('customer_id', 'name phone').lean();
      if (!sale) return res.status(404).json({ message: 'Fabric sale debt not found' });
      custName = sale.customer_id?.name || sale.customer_name_snapshot || custName;
      custPhone = sale.customer_id?.phone || '';
      remaining = fromDecimal(sale.remaining_balance_usd, 2);
      itemDesc = `${sale.fabric_name_snapshot} (${fromDecimal(sale.meters_sold, 2)} yd)`;
    } else {
      return res.status(400).json({ message: 'Invalid debt type' });
    }

    if (!custPhone || custPhone === 'N/A') {
      return res.status(400).json({ message: 'Customer does not have a valid phone number' });
    }

    const shopName = req.tenant?.name || 'dukaanka';
    const msg = [
      `Asc ${custName},`,
      `Waxaan si xushmad leh kuugu xusuusinaynaa baaqigaaga haray ee ah $${remaining.toFixed(2)} ee dukaanka ${shopName}.`,
      'Mahadsanid!',
    ].join('\n');

    const result = await whatsappService.sendTextMessage(custPhone, msg);
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

