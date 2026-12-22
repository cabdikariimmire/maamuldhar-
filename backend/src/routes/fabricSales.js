const express = require('express');
const Fabric = require('../models/Fabric');
const FabricSale = require('../models/FabricSale');
const FabricStockMovement = require('../models/FabricStockMovement');
const Customer = require('../models/Customer');
const {
  authenticate,
  requireTenantContext,
  enforceSubscriptionWritable,
  resolveBranchFilter,
} = require('../middleware/auth');
const { toDecimal, fromDecimal, subDec, mulDec } = require('../utils/decimal');
const { serializeFabricSale } = require('../utils/serializers');
const { recordAudit } = require('../utils/audit');

const router = express.Router();

router.use(authenticate, requireTenantContext, enforceSubscriptionWritable);

router.get('/', async (req, res, next) => {
  try {
    const branchId = await resolveBranchFilter(req, req.query.branch_id);
    const query = { tenant_id: req.user.tenant_id };
    if (branchId) query.branch_id = branchId;

    const sales = await FabricSale.find(query)
      .populate('sold_by', 'name')
      .populate('branch_id', 'name')
      .sort({ created_at: -1 })
      .lean();

    res.json(sales.map(serializeFabricSale));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const {
      fabric_id,
      customer_id,
      meters_sold,
      price_per_meter_usd,
      amount_paid_usd,
      debt_due_date,
      payment_method,
      notes,
    } = req.body;
    const meters = Number(meters_sold);
    if (!fabric_id || !meters || meters <= 0) {
      return res.status(400).json({ message: 'fabric_id and meters_sold (> 0) are required' });
    }

    const query = { _id: fabric_id, tenant_id: req.user.tenant_id };
    if (req.user.branch_id) query.branch_id = req.user.branch_id;

    const fabric = await Fabric.findOne(query);
    if (!fabric) return res.status(404).json({ message: 'Fabric not found in your branch' });

    const prevStock = fromDecimal(fabric.remaining_meters, 4);
    if (prevStock < meters) {
      return res.status(400).json({
        message: `Insufficient fabric stock. Available: ${prevStock}m, Requested: ${meters}m`,
      });
    }

    let customerName = 'Walk-in Customer';
    if (customer_id) {
      const cust = await Customer.findOne({ _id: customer_id, tenant_id: req.user.tenant_id }).lean();
      if (!cust) return res.status(404).json({ message: 'Customer not found' });
      customerName = cust.name;
    }

    const unitPrice =
      price_per_meter_usd !== undefined && price_per_meter_usd !== ''
        ? Number(price_per_meter_usd)
        : fromDecimal(fabric.selling_price_per_meter_usd, 4);
    const unitCost = fromDecimal(fabric.cost_per_meter_usd, 4);

    const totalAmount = mulDec(meters, unitPrice, 2);
    const totalCost = mulDec(meters, unitCost, 2);
    const profit = subDec(totalAmount, totalCost, 2);
    const newStock = subDec(prevStock, meters, 4);

    const paidAmount =
      amount_paid_usd !== undefined && amount_paid_usd !== ''
        ? Number(amount_paid_usd)
        : totalAmount;
    if (paidAmount < 0 || paidAmount > totalAmount) {
      return res.status(400).json({ message: 'Invalid amount_paid_usd' });
    }
    const remainingBalance = subDec(totalAmount, paidAmount, 2);
    const paymentStatus =
      paidAmount === 0 ? 'unpaid' : remainingBalance === 0 ? 'paid' : 'partially_paid';

    fabric.remaining_meters = toDecimal(newStock);
    await fabric.save();

    const sale = await FabricSale.create({
      tenant_id: req.user.tenant_id,
      branch_id: fabric.branch_id,
      fabric_id: fabric._id,
      fabric_name_snapshot: fabric.name,
      customer_id: customer_id || null,
      customer_name_snapshot: customerName,
      meters_sold: toDecimal(meters),
      price_per_meter_usd: toDecimal(unitPrice),
      cost_per_meter_usd: toDecimal(unitCost),
      total_amount_usd: toDecimal(totalAmount),
      total_cost_usd: toDecimal(totalCost),
      profit_usd: toDecimal(profit),
      total_paid_usd: toDecimal(paidAmount),
      remaining_balance_usd: toDecimal(remainingBalance),
      payment_status: paymentStatus,
      debt_due_date: debt_due_date ? new Date(debt_due_date) : null,
      payment_method: payment_method || 'cash',
      notes: notes || '',
      sold_by: req.user._id,
    });

    await FabricStockMovement.create({
      tenant_id: req.user.tenant_id,
      branch_id: fabric.branch_id,
      fabric_id: fabric._id,
      movement_type: 'direct_sale',
      meters_delta: toDecimal(-meters),
      previous_stock: toDecimal(prevStock),
      new_stock: toDecimal(newStock),
      fabric_sale_id: sale._id,
      reason: `Direct fabric sale (${meters}m)`,
      performed_by: req.user._id,
    });

    await recordAudit({
      tenant_id: req.user.tenant_id,
      branch_id: fabric.branch_id,
      user_id: req.user._id,
      action: 'DIRECT_FABRIC_SALE',
      entity_type: 'FabricSale',
      entity_id: sale._id,
      details: { fabric: fabric.name, meters, totalAmount },
    });

    res.status(201).json(serializeFabricSale(sale));
  } catch (err) {
    next(err);
  }
});

module.exports = router;

