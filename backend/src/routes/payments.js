const express = require('express');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const {
  authenticate,
  requireTenantContext,
  enforceSubscriptionWritable,
  resolveBranchFilter,
  requireRole,
} = require('../middleware/auth');
const { toDecimal, fromDecimal, addDec, subDec } = require('../utils/decimal');
const { serializePayment, serializeOrder } = require('../utils/serializers');
const { recordAudit } = require('../utils/audit');

const router = express.Router();

router.use(authenticate, requireTenantContext, enforceSubscriptionWritable);

router.get('/', async (req, res, next) => {
  try {
    const branchId = await resolveBranchFilter(req, req.query.branch_id);
    const query = { tenant_id: req.user.tenant_id };
    if (branchId) query.branch_id = branchId;
    if (req.query.order_id) query.order_id = req.query.order_id;

    const payments = await Payment.find(query)
      .populate('order_id', 'order_number garment_name_snapshot total_price_usd')
      .populate('customer_id', 'name phone customer_code')
      .populate('recorded_by', 'name')
      .populate('branch_id', 'name')
      .sort({ created_at: -1 })
      .lean();

    res.json(
      payments.map((p) => ({
        ...serializePayment(p),
        order_id: p.order_id
          ? {
              ...p.order_id,
              total_price_usd: fromDecimal(p.order_id.total_price_usd, 2),
            }
          : null,
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.post('/', requireRole('shop_owner', 'manager', 'receptionist', 'cashier'), async (req, res, next) => {
  try {
    const { order_id, amount_usd, payment_method, notes } = req.body;
    const amount = Number(amount_usd);
    if (!order_id || !amount || amount <= 0) {
      return res.status(400).json({ message: 'order_id and positive amount_usd are required' });
    }

    const query = { _id: order_id, tenant_id: req.user.tenant_id };
    if (req.user.branch_id) query.branch_id = req.user.branch_id;

    const order = await Order.findOne(query);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const remaining = fromDecimal(order.remaining_balance_usd, 2);
    if (amount > remaining) {
      return res.status(400).json({
        message: `Payment ($${amount}) exceeds remaining balance ($${remaining})`,
      });
    }

    const newPaid = addDec(order.total_paid_usd, amount, 2);
    const newBalance = subDec(order.total_price_usd, newPaid, 2);
    const paymentStatus = newBalance === 0 ? 'paid' : 'partially_paid';

    const payCount = await Payment.countDocuments({ tenant_id: req.user.tenant_id });
    const receipt_number = `RCPT-${String(payCount + 1).padStart(5, '0')}`;

    const payment = await Payment.create({
      tenant_id: req.user.tenant_id,
      branch_id: order.branch_id,
      order_id: order._id,
      customer_id: order.customer_id,
      receipt_number,
      amount_usd: toDecimal(amount),
      payment_method: payment_method || 'cash',
      notes: notes || '',
      recorded_by: req.user._id,
    });

    order.total_paid_usd = toDecimal(newPaid);
    order.remaining_balance_usd = toDecimal(newBalance);
    order.payment_status = paymentStatus;
    await order.save();

    await recordAudit({
      tenant_id: req.user.tenant_id,
      branch_id: order.branch_id,
      user_id: req.user._id,
      action: 'PAYMENT_RECORDED',
      entity_type: 'Payment',
      entity_id: payment._id,
      details: { order_number: order.order_number, receipt_number, amount },
    });

    res.status(201).json({
      payment: serializePayment(payment),
      order: serializeOrder(order),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

