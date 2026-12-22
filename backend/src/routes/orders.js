const express = require('express');
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const GarmentType = require('../models/GarmentType');
const Measurement = require('../models/Measurement');
const Fabric = require('../models/Fabric');
const FabricStockMovement = require('../models/FabricStockMovement');
const Payment = require('../models/Payment');
const User = require('../models/User');
const {
  authenticate,
  requireTenantContext,
  enforceSubscriptionWritable,
  resolveBranchFilter,
  requireRole,
} = require('../middleware/auth');
const { toDecimal, fromDecimal, subDec, addDec, mulDec } = require('../utils/decimal');
const { serializeOrder } = require('../utils/serializers');
const { recordAudit } = require('../utils/audit');
const whatsappService = require('../services/whatsapp');

const router = express.Router();

router.use(authenticate, requireTenantContext, enforceSubscriptionWritable);

router.get('/', async (req, res, next) => {
  try {
    const query = { tenant_id: req.user.tenant_id };
    if (req.user.role === 'tailor') {
      query.assigned_tailor_id = req.user._id;
    } else {
      const branchId = await resolveBranchFilter(req, req.query.branch_id);
      if (branchId) query.branch_id = branchId;
      if (req.query.status) query.status = req.query.status;
      if (req.query.customer_id) query.customer_id = req.query.customer_id;
    }

    const orders = await Order.find(query)
      .populate('customer_id', 'name phone customer_code')
      .populate('assigned_tailor_id', 'name username')
      .populate('branch_id', 'name')
      .sort({ created_at: -1 })
      .lean();

    res.json(orders.map(serializeOrder));
  } catch (err) {
    next(err);
  }
});

// Due-today & overdue automatic workflow check (for Shop Owner, Manager & Tailor)
router.get('/due-today-check', async (req, res, next) => {
  try {
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const query = {
      tenant_id: req.user.tenant_id,
      status: { $nin: ['delivered', 'cancelled'] },
      expected_completion_date: { $ne: null, $lte: endOfToday },
    };

    if (req.user.role === 'tailor') {
      query.assigned_tailor_id = req.user._id;
    } else if (req.user.branch_id) {
      query.branch_id = req.user.branch_id;
    }

    const dueOrders = await Order.find(query)
      .populate('customer_id', 'name phone')
      .populate('assigned_tailor_id', 'name')
      .sort({ expected_completion_date: 1, created_at: 1 })
      .lean();

    const serialized = dueOrders.map(serializeOrder);
    const now = new Date();

    const unconfirmed = serialized.filter((o) => o.status !== 'ready');
    const pendingNotify = serialized.filter(
      (o) =>
        o.status === 'ready' &&
        o.ready_notify_at &&
        new Date(o.ready_notify_at) > now &&
        !o.ready_notified_at
    );

    res.json({
      unconfirmed_count: unconfirmed.length,
      pending_notify_count: pendingNotify.length,
      total_due_count: serialized.length,
      orders: serialized,
    });
  } catch (err) {
    next(err);
  }
});

// Confirm due-today orders as Ready -> schedules automatic WhatsApp alert in 1 hour
router.post('/due-today/confirm-ready', async (req, res, next) => {
  try {
    const readyIds = Array.isArray(req.body.ready_order_ids) ? req.body.ready_order_ids : [];
    const notReadyIds = Array.isArray(req.body.not_ready_order_ids) ? req.body.not_ready_order_ids : [];

    const scope = { tenant_id: req.user.tenant_id };
    if (req.user.role === 'tailor') {
      scope.assigned_tailor_id = req.user._id;
    } else if (req.user.branch_id) {
      scope.branch_id = req.user.branch_id;
    }

    const notifyAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour grace window

    if (readyIds.length > 0) {
      await Order.updateMany(
        { ...scope, _id: { $in: readyIds }, status: { $nin: ['delivered', 'cancelled'] } },
        {
          $set: {
            status: 'ready',
            ready_notify_at: notifyAt,
            ready_notified_at: null,
          },
        }
      );
    }

    if (notReadyIds.length > 0) {
      await Order.updateMany(
        { ...scope, _id: { $in: notReadyIds }, status: { $nin: ['delivered', 'cancelled'] } },
        {
          $set: {
            status: 'in_progress',
            ready_notify_at: null,
          },
        }
      );
    }

    res.json({
      ok: true,
      marked_ready_count: readyIds.length,
      unmarked_count: notReadyIds.length,
      notify_at: notifyAt.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

// Untick / unmark a single Ready order during the 1-hour grace window before WhatsApp sends
router.post('/:id/unmark-ready', async (req, res, next) => {
  try {
    const query = { _id: req.params.id, tenant_id: req.user.tenant_id };
    if (req.user.role === 'tailor') {
      query.assigned_tailor_id = req.user._id;
    } else if (req.user.branch_id) {
      query.branch_id = req.user.branch_id;
    }

    const order = await Order.findOneAndUpdate(
      query,
      { $set: { status: 'in_progress', ready_notify_at: null } },
      { new: true }
    );
    if (!order) return res.status(404).json({ message: 'Order not found' });

    res.json(serializeOrder(order));
  } catch (err) {
    next(err);
  }
});

router.post('/', requireRole('shop_owner', 'manager', 'receptionist'), async (req, res, next) => {
  try {
    const {
      branch_id,
      customer_id,
      customer_name,
      customer_phone,
      garment_type_id,
      measurement_id,
      measurement_values,
      fabric_id,
      estimated_meters,
      assigned_tailor_id,
      total_price_usd,
      labor_cost_usd,
      other_direct_cost_usd,
      deposit_usd,
      payment_method,
      debt_due_date,
      expected_completion_date,
      notes,
    } = req.body;

    if ((!customer_id && !customer_name?.trim()) || !garment_type_id || total_price_usd === undefined) {
      return res.status(400).json({
        message: 'Customer (existing or new name), garment_type_id, and total_price_usd are required',
      });
    }
    if (!expected_completion_date) {
      return res.status(400).json({
        message: 'Delivery / completion date (expected_completion_date) is required',
      });
    }

    const resolvedBranchId = await resolveBranchFilter(req, branch_id, { required: true });

    let customer = null;
    if (customer_id) {
      customer = await Customer.findOne({ _id: customer_id, tenant_id: req.user.tenant_id }).lean();
      if (!customer) return res.status(404).json({ message: 'Customer not found' });
    } else {
      const cleanName = customer_name.trim();
      const cleanPhone = (customer_phone || '').trim();
      if (cleanPhone) {
        customer = await Customer.findOne({
          tenant_id: req.user.tenant_id,
          phone: cleanPhone,
        }).lean();
      }
      if (!customer) {
        const count = await Customer.countDocuments({ tenant_id: req.user.tenant_id });
        const customer_code = `CUST-${String(count + 1).padStart(4, '0')}`;
        customer = await Customer.create({
          tenant_id: req.user.tenant_id,
          customer_code,
          name: cleanName,
          phone: cleanPhone || 'N/A',
          created_by: req.user._id,
        });
      }
    }

    const garment = await GarmentType.findOne({
      _id: garment_type_id,
      tenant_id: req.user.tenant_id,
    }).lean();
    if (!garment) return res.status(404).json({ message: 'Garment type not found' });
    const resolvedCustomerId = customer._id;

    let measurementSnapshot = {};
    let resolvedMeasurementId = measurement_id || null;
    if (measurement_values && typeof measurement_values === 'object' && Object.keys(measurement_values).length > 0) {
      measurementSnapshot = measurement_values;
      if (!resolvedMeasurementId) {
        const savedMeas = await Measurement.create({
          tenant_id: req.user.tenant_id,
          customer_id: resolvedCustomerId,
          garment_type_id,
          values: measurement_values,
          recorded_by: req.user._id,
        });
        resolvedMeasurementId = savedMeas._id;
      }
    } else if (measurement_id) {
      const meas = await Measurement.findOne({
        _id: measurement_id,
        tenant_id: req.user.tenant_id,
      }).lean();
      if (!meas) return res.status(404).json({ message: 'Measurement not found' });
      measurementSnapshot =
        meas.values instanceof Map ? Object.fromEntries(meas.values) : meas.values || {};
    }

    let fabricDoc = null;
    if (fabric_id) {
      fabricDoc = await Fabric.findOne({
        _id: fabric_id,
        tenant_id: req.user.tenant_id,
        branch_id: resolvedBranchId,
      }).lean();
      if (!fabricDoc) return res.status(404).json({ message: 'Fabric not found in selected branch' });
    }

    let tailorId = null;
    if (assigned_tailor_id) {
      const tailor = await User.findOne({
        _id: assigned_tailor_id,
        tenant_id: req.user.tenant_id,
        role: 'tailor',
        is_active: true,
      }).lean();
      if (!tailor) return res.status(404).json({ message: 'Tailor not found' });
      tailorId = tailor._id;
    }

    const totalPrice = Number(total_price_usd);
    const deposit = Number(deposit_usd || 0);
    if (totalPrice < 0 || deposit < 0 || deposit > totalPrice) {
      return res.status(400).json({ message: 'Invalid total price or deposit amount' });
    }

    const estMeters =
      estimated_meters !== undefined && estimated_meters !== ''
        ? Number(estimated_meters)
        : fromDecimal(garment.default_consumption_meters, 2);

    const isMonthlySalary = req.tenant?.labor_billing_mode === 'monthly_salary';
    const laborCost = isMonthlySalary
      ? 0
      : labor_cost_usd !== undefined && labor_cost_usd !== ''
        ? Number(labor_cost_usd)
        : fromDecimal(garment.default_labor_cost_usd, 2);

    const otherCost = Number(other_direct_cost_usd || 0);

    const orderCount = await Order.countDocuments({ tenant_id: req.user.tenant_id });
    const order_number = `ORD-${String(orderCount + 1).padStart(5, '0')}`;

    const remainingBalance = subDec(totalPrice, deposit, 2);
    const paymentStatus =
      deposit === 0 ? 'unpaid' : remainingBalance === 0 ? 'paid' : 'partially_paid';

    const order = await Order.create({
      tenant_id: req.user.tenant_id,
      branch_id: resolvedBranchId,
      order_number,
      customer_id: resolvedCustomerId,
      garment_type_id,
      garment_name_snapshot: `${garment.name_en} (${garment.name_so})`,
      measurement_id: resolvedMeasurementId,
      measurement_snapshot: measurementSnapshot,
      fabric_id: fabricDoc ? fabricDoc._id : null,
      fabric_name_snapshot: fabricDoc ? fabricDoc.name : '',
      fabric_image_snapshot: fabricDoc ? fabricDoc.image_url : '',
      estimated_meters: toDecimal(estMeters),
      assigned_tailor_id: tailorId,
      total_price_usd: toDecimal(totalPrice),
      labor_cost_usd: toDecimal(laborCost),
      other_direct_cost_usd: toDecimal(otherCost),
      total_paid_usd: toDecimal(deposit),
      remaining_balance_usd: toDecimal(remainingBalance),
      payment_status: paymentStatus,
      status: tailorId ? 'assigned' : 'pending',
      debt_due_date: debt_due_date ? new Date(debt_due_date) : null,
      expected_completion_date: expected_completion_date ? new Date(expected_completion_date) : null,
      notes: notes || '',
      created_by: req.user._id,
    });

    if (deposit > 0) {
      const payCount = await Payment.countDocuments({ tenant_id: req.user.tenant_id });
      await Payment.create({
        tenant_id: req.user.tenant_id,
        branch_id: resolvedBranchId,
        order_id: order._id,
        customer_id: resolvedCustomerId,
        receipt_number: `RCPT-${String(payCount + 1).padStart(5, '0')}`,
        amount_usd: toDecimal(deposit),
        payment_method: payment_method || 'cash',
        notes: 'Initial deposit (Carbuun)',
        recorded_by: req.user._id,
      });
    }

    await recordAudit({
      tenant_id: req.user.tenant_id,
      branch_id: resolvedBranchId,
      user_id: req.user._id,
      action: 'ORDER_CREATED',
      entity_type: 'Order',
      entity_id: order._id,
      details: { order_number, totalPrice, deposit },
    });

    res.status(201).json(serializeOrder(order));
  } catch (err) {
    next(err);
  }
});

router.post('/:id/confirm-cut', requireRole('shop_owner', 'manager', 'receptionist', 'tailor'), async (req, res, next) => {
  try {
    const query = { _id: req.params.id, tenant_id: req.user.tenant_id };
    if (req.user.branch_id) query.branch_id = req.user.branch_id;

    const order = await Order.findOne(query);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.is_cut_confirmed) {
      return res.status(400).json({ message: 'Fabric cutting has already been confirmed for this order' });
    }
    if (!order.fabric_id) {
      return res.status(400).json({ message: 'No fabric is linked to this order' });
    }

    const usedMeters =
      req.body.confirmed_used_meters !== undefined && req.body.confirmed_used_meters !== ''
        ? Number(req.body.confirmed_used_meters)
        : fromDecimal(order.estimated_meters, 2);

    if (usedMeters <= 0) {
      return res.status(400).json({ message: 'confirmed_used_meters must be > 0' });
    }

    const fabric = await Fabric.findOne({
      _id: order.fabric_id,
      tenant_id: req.user.tenant_id,
    });
    if (!fabric) return res.status(404).json({ message: 'Linked fabric not found' });

    const prevStock = fromDecimal(fabric.remaining_meters, 4);
    if (prevStock < usedMeters) {
      return res.status(400).json({
        message: `Insufficient fabric stock. Available: ${prevStock}m, Required: ${usedMeters}m`,
      });
    }

    const newStock = subDec(prevStock, usedMeters, 4);
    fabric.remaining_meters = toDecimal(newStock);
    await fabric.save();

    const fabricCost = mulDec(usedMeters, fromDecimal(fabric.cost_per_meter_usd, 4), 2);
    order.confirmed_used_meters = toDecimal(usedMeters);
    order.fabric_cost_usd = toDecimal(fabricCost);
    order.is_cut_confirmed = true;
    order.cut_confirmed_by = req.user._id;
    order.cut_confirmed_at = new Date();
    if (order.status === 'pending' || order.status === 'assigned') {
      order.status = 'in_progress';
    }
    await order.save();

    await FabricStockMovement.create({
      tenant_id: req.user.tenant_id,
      branch_id: order.branch_id,
      fabric_id: fabric._id,
      movement_type: 'order_cut',
      meters_delta: toDecimal(-usedMeters),
      previous_stock: toDecimal(prevStock),
      new_stock: toDecimal(newStock),
      order_id: order._id,
      reason: `Confirmed cut for order ${order.order_number}`,
      performed_by: req.user._id,
    });

    await recordAudit({
      tenant_id: req.user.tenant_id,
      branch_id: order.branch_id,
      user_id: req.user._id,
      action: 'ORDER_CUT_CONFIRMED',
      entity_type: 'Order',
      entity_id: order._id,
      details: { order_number: order.order_number, usedMeters, prevStock, newStock },
    });

    res.json(serializeOrder(order));
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/assign', requireRole('shop_owner', 'manager', 'receptionist'), async (req, res, next) => {
  try {
    const { assigned_tailor_id } = req.body;
    const tailor = await User.findOne({
      _id: assigned_tailor_id,
      tenant_id: req.user.tenant_id,
      role: 'tailor',
      is_active: true,
    }).lean();
    if (!tailor) return res.status(404).json({ message: 'Tailor not found' });

    const query = { _id: req.params.id, tenant_id: req.user.tenant_id };
    if (req.user.branch_id) query.branch_id = req.user.branch_id;

    const order = await Order.findOne(query);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    order.assigned_tailor_id = tailor._id;
    if (order.status === 'pending') order.status = 'assigned';
    await order.save();

    res.json(serializeOrder(order));
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['pending', 'assigned', 'in_progress', 'ready', 'delivered', 'on_hold'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    const query = { _id: req.params.id, tenant_id: req.user.tenant_id };
    if (req.user.role === 'tailor') {
      query.assigned_tailor_id = req.user._id;
    } else if (req.user.branch_id) {
      query.branch_id = req.user.branch_id;
    }

    const existingOrder = await Order.findOne(query)
      .populate('customer_id', 'name phone')
      .populate('branch_id', 'name');
    if (!existingOrder) return res.status(404).json({ message: 'Order not found' });

    const prevStatus = existingOrder.status;
    existingOrder.status = status;
    await existingOrder.save();

    await recordAudit({
      tenant_id: req.user.tenant_id,
      branch_id: existingOrder.branch_id?._id || existingOrder.branch_id,
      user_id: req.user._id,
      action: 'ORDER_STATUS_UPDATED',
      entity_type: 'Order',
      entity_id: existingOrder._id,
      details: { order_number: existingOrder.order_number, status },
    });

    // Auto-send WhatsApp "Ready for Pickup" notification when transitioning to 'ready'
    let whatsapp_notified = false;
    if (status === 'ready' && prevStatus !== 'ready') {
      const custPhone = existingOrder.customer_id?.phone;
      const custName = existingOrder.customer_id?.name || 'Macmiil';
      const shopName = req.tenant?.name || 'TailorFlow';
      const remaining = fromDecimal(existingOrder.remaining_balance_usd, 2);

      if (custPhone && custPhone !== 'N/A' && whatsappService.getStatus().status === 'connected') {
        const msg = [
          `Asc ${custName},`,
          `Dharkaagii (${existingOrder.garment_name_snapshot}) waa diyaar. Fadlan ka soo qaado dukaanka ${shopName}.`,
          'Mahadsanid!',
        ].join('\n');

        try {
          await whatsappService.sendTextMessage(custPhone, msg);
          whatsapp_notified = true;
        } catch (waErr) {
          console.warn('[WhatsApp] Ready notification failed:', waErr.message);
        }
      }
    }

    res.json({ ...serializeOrder(existingOrder), whatsapp_notified });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/notify-ready', requireRole('shop_owner', 'manager', 'receptionist', 'cashier'), async (req, res, next) => {
  try {
    const query = { _id: req.params.id, tenant_id: req.user.tenant_id };
    if (req.user.branch_id) query.branch_id = req.user.branch_id;

    const order = await Order.findOne(query).populate('customer_id', 'name phone').lean();
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const custPhone = order.customer_id?.phone;
    if (!custPhone || custPhone === 'N/A') {
      return res.status(400).json({ message: 'Customer does not have a valid phone number' });
    }

    const custName = order.customer_id?.name || 'Macmiil';
    const shopName = req.tenant?.name || 'dukaanka';

    const msg = [
      `Asc ${custName},`,
      `Dharkaagii (${order.garment_name_snapshot}) waa diyaar. Fadlan ka soo qaado dukaanka ${shopName}.`,
      'Mahadsanid!',
    ].join('\n');

    const result = await whatsappService.sendTextMessage(custPhone, msg);
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/cancel', requireRole('shop_owner', 'manager'), async (req, res, next) => {
  try {
    const { return_reusable_meters, reason } = req.body;
    const query = { _id: req.params.id, tenant_id: req.user.tenant_id };
    if (req.user.branch_id) query.branch_id = req.user.branch_id;

    const order = await Order.findOne(query);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status === 'cancelled') {
      return res.status(400).json({ message: 'Order is already cancelled' });
    }

    const returnMeters = Number(return_reusable_meters || 0);
    if (order.is_cut_confirmed && returnMeters > 0 && order.fabric_id) {
      const fabric = await Fabric.findOne({ _id: order.fabric_id, tenant_id: req.user.tenant_id });
      if (fabric) {
        const prevStock = fromDecimal(fabric.remaining_meters, 4);
        const newStock = addDec(prevStock, returnMeters, 4);
        fabric.remaining_meters = toDecimal(newStock);
        await fabric.save();

        await FabricStockMovement.create({
          tenant_id: req.user.tenant_id,
          branch_id: order.branch_id,
          fabric_id: fabric._id,
          movement_type: 'return_to_stock',
          meters_delta: toDecimal(returnMeters),
          previous_stock: toDecimal(prevStock),
          new_stock: toDecimal(newStock),
          order_id: order._id,
          reason: reason || `Reusable fabric returned from cancelled order ${order.order_number}`,
          performed_by: req.user._id,
        });
      }
    }

    order.status = 'cancelled';
    await order.save();

    await recordAudit({
      tenant_id: req.user.tenant_id,
      branch_id: order.branch_id,
      user_id: req.user._id,
      action: 'ORDER_CANCELLED',
      entity_type: 'Order',
      entity_id: order._id,
      details: { order_number: order.order_number, returnMeters, reason },
    });

    res.json(serializeOrder(order));
  } catch (err) {
    next(err);
  }
});

module.exports = router;

