const express = require('express');
const Fabric = require('../models/Fabric');
const FabricStockMovement = require('../models/FabricStockMovement');
const Order = require('../models/Order');
const FabricSale = require('../models/FabricSale');
const {
  authenticate,
  requireTenantContext,
  enforceSubscriptionWritable,
  resolveBranchFilter,
  requireRole,
} = require('../middleware/auth');
const { toDecimal, fromDecimal, divDec, subDec, addDec } = require('../utils/decimal');
const { serializeFabric, serializeStockMovement } = require('../utils/serializers');
const { recordAudit } = require('../utils/audit');

const router = express.Router();

router.use(authenticate, requireTenantContext, enforceSubscriptionWritable);

router.get('/', async (req, res, next) => {
  try {
    const branchId = await resolveBranchFilter(req, req.query.branch_id);
    const query = { tenant_id: req.user.tenant_id };
    if (req.query.archived === 'only') {
      query.is_active = false;
    } else if (req.query.include_archived !== 'true') {
      query.is_active = true;
    }
    if (branchId) query.branch_id = branchId;

    const fabrics = await Fabric.find(query)
      .populate('branch_id', 'name')
      .sort({ created_at: -1 })
      .lean();
    res.json(fabrics.map(serializeFabric));
  } catch (err) {
    next(err);
  }
});

const VALID_CATEGORIES = ['shirt', 'trousers', 'suit', 'khamiis', 'other'];
function inferCategory(category, name) {
  if (category && VALID_CATEGORIES.includes(category)) return category;
  const text = String(name || '').toLowerCase();
  if (/khamiis|qamiis|thobe|thawb|jalabiya/.test(text)) return 'khamiis';
  if (/suit|suud|jacket|blazer|koodh/.test(text)) return 'suit';
  if (/trouser|surwaal|pant|chino|slacks/.test(text)) return 'trousers';
  if (/shirt|shaati|shati|polo/.test(text)) return 'shirt';
  return 'other';
}

router.post('/', requireRole('shop_owner', 'manager', 'receptionist'), async (req, res, next) => {
  try {
    const {
      branch_id,
      name,
      category,
      image_url,
      total_meters_received,
      total_purchase_cost_usd,
      total_selling_value_usd,
      low_stock_threshold,
    } = req.body;

    if (!name || !total_meters_received || total_purchase_cost_usd === undefined || total_selling_value_usd === undefined) {
      return res.status(400).json({
        message: 'name, total_meters_received, total_purchase_cost_usd, and total_selling_value_usd are required',
      });
    }

    const meters = Number(total_meters_received);
    const totalCost = Number(total_purchase_cost_usd);
    const totalSell = Number(total_selling_value_usd);
    if (meters <= 0 || totalCost < 0 || totalSell < 0) {
      return res.status(400).json({ message: 'Meters must be > 0 and costs must be >= 0' });
    }

    const resolvedBranchId = await resolveBranchFilter(req, branch_id, { required: true });

    const costPerMeter = divDec(totalCost, meters, 4);
    const sellingPerMeter = divDec(totalSell, meters, 4);
    const profitPerMeter = subDec(sellingPerMeter, costPerMeter, 4);

    const fabric = await Fabric.create({
      tenant_id: req.user.tenant_id,
      branch_id: resolvedBranchId,
      name: name.trim(),
      category: inferCategory(category, name),
      image_url: image_url || '',
      total_meters_received: toDecimal(meters),
      remaining_meters: toDecimal(meters),
      total_purchase_cost_usd: toDecimal(totalCost),
      total_selling_value_usd: toDecimal(totalSell),
      cost_per_meter_usd: toDecimal(costPerMeter),
      selling_price_per_meter_usd: toDecimal(sellingPerMeter),
      expected_profit_per_meter_usd: toDecimal(profitPerMeter),
      low_stock_threshold: toDecimal(
        low_stock_threshold !== undefined
          ? low_stock_threshold
          : fromDecimal(req.tenant.default_low_stock_threshold, 2)
      ),
      created_by: req.user._id,
    });

    await FabricStockMovement.create({
      tenant_id: req.user.tenant_id,
      branch_id: resolvedBranchId,
      fabric_id: fabric._id,
      movement_type: 'initial_receive',
      meters_delta: toDecimal(meters),
      previous_stock: toDecimal(0),
      new_stock: toDecimal(meters),
      reason: 'Initial fabric registration',
      performed_by: req.user._id,
    });

    await recordAudit({
      tenant_id: req.user.tenant_id,
      branch_id: resolvedBranchId,
      user_id: req.user._id,
      action: 'FABRIC_REGISTERED',
      entity_type: 'Fabric',
      entity_id: fabric._id,
      details: { name: fabric.name, meters },
    });

    res.status(201).json(serializeFabric(fabric));
  } catch (err) {
    next(err);
  }
});

router.post('/:id/restock', requireRole('shop_owner', 'manager'), async (req, res, next) => {
  try {
    const { added_meters, purchase_cost_usd, selling_value_usd, reason } = req.body;
    const added = Number(added_meters);
    if (!added || added <= 0) {
      return res.status(400).json({ message: 'added_meters must be > 0' });
    }

    const query = { _id: req.params.id, tenant_id: req.user.tenant_id };
    if (req.user.branch_id) query.branch_id = req.user.branch_id;

    const fabric = await Fabric.findOne(query);
    if (!fabric) return res.status(404).json({ message: 'Fabric not found' });

    const prevStock = fromDecimal(fabric.remaining_meters, 4);
    const newStock = addDec(prevStock, added, 4);

    const newTotalReceived = addDec(fabric.total_meters_received, added, 4);
    const newTotalCost = addDec(fabric.total_purchase_cost_usd, Number(purchase_cost_usd || 0), 4);
    const newTotalSell = addDec(fabric.total_selling_value_usd, Number(selling_value_usd || 0), 4);

    const costPerMeter = divDec(newTotalCost, newTotalReceived, 4);
    const sellingPerMeter = divDec(newTotalSell, newTotalReceived, 4);
    const profitPerMeter = subDec(sellingPerMeter, costPerMeter, 4);

    fabric.total_meters_received = toDecimal(newTotalReceived);
    fabric.remaining_meters = toDecimal(newStock);
    fabric.total_purchase_cost_usd = toDecimal(newTotalCost);
    fabric.total_selling_value_usd = toDecimal(newTotalSell);
    fabric.cost_per_meter_usd = toDecimal(costPerMeter);
    fabric.selling_price_per_meter_usd = toDecimal(sellingPerMeter);
    fabric.expected_profit_per_meter_usd = toDecimal(profitPerMeter);
    await fabric.save();

    await FabricStockMovement.create({
      tenant_id: req.user.tenant_id,
      branch_id: fabric.branch_id,
      fabric_id: fabric._id,
      movement_type: 'restock',
      meters_delta: toDecimal(added),
      previous_stock: toDecimal(prevStock),
      new_stock: toDecimal(newStock),
      reason: reason || 'Fabric restock',
      performed_by: req.user._id,
    });

    res.json(serializeFabric(fabric));
  } catch (err) {
    next(err);
  }
});

router.post('/:id/adjust', requireRole('shop_owner', 'manager'), async (req, res, next) => {
  try {
    const { meters_delta, reason } = req.body;
    const delta = Number(meters_delta);
    if (Number.isNaN(delta) || delta === 0 || !reason) {
      return res.status(400).json({ message: 'Non-zero meters_delta and reason are required' });
    }

    const query = { _id: req.params.id, tenant_id: req.user.tenant_id };
    if (req.user.branch_id) query.branch_id = req.user.branch_id;

    const fabric = await Fabric.findOne(query);
    if (!fabric) return res.status(404).json({ message: 'Fabric not found' });

    const prevStock = fromDecimal(fabric.remaining_meters, 4);
    const newStock = addDec(prevStock, delta, 4);
    if (newStock < 0) {
      return res.status(400).json({ message: 'Stock cannot become negative' });
    }

    fabric.remaining_meters = toDecimal(newStock);
    await fabric.save();

    await FabricStockMovement.create({
      tenant_id: req.user.tenant_id,
      branch_id: fabric.branch_id,
      fabric_id: fabric._id,
      movement_type: 'adjustment',
      meters_delta: toDecimal(delta),
      previous_stock: toDecimal(prevStock),
      new_stock: toDecimal(newStock),
      reason,
      performed_by: req.user._id,
    });

    await recordAudit({
      tenant_id: req.user.tenant_id,
      branch_id: fabric.branch_id,
      user_id: req.user._id,
      action: 'STOCK_ADJUSTED',
      entity_type: 'Fabric',
      entity_id: fabric._id,
      details: { delta, prevStock, newStock, reason },
    });

    res.json(serializeFabric(fabric));
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireRole('shop_owner', 'manager', 'receptionist'), async (req, res, next) => {
  try {
    const query = { _id: req.params.id, tenant_id: req.user.tenant_id };
    if (req.user.branch_id) query.branch_id = req.user.branch_id;

    const fabric = await Fabric.findOne(query);
    if (!fabric) return res.status(404).json({ message: 'Fabric not found' });

    const {
      name,
      category,
      image_url,
      low_stock_threshold,
      total_purchase_cost_usd,
      total_selling_value_usd,
      is_active,
    } = req.body;

    if (name !== undefined) fabric.name = name.trim();
    if (category !== undefined && VALID_CATEGORIES.includes(category)) fabric.category = category;
    if (image_url !== undefined) fabric.image_url = image_url;
    if (low_stock_threshold !== undefined) {
      fabric.low_stock_threshold = toDecimal(Number(low_stock_threshold));
    }
    if (is_active !== undefined) fabric.is_active = Boolean(is_active);

    if (total_purchase_cost_usd !== undefined || total_selling_value_usd !== undefined) {
      const totalMeters = fromDecimal(fabric.total_meters_received, 4);
      const totalCost =
        total_purchase_cost_usd !== undefined
          ? Number(total_purchase_cost_usd)
          : fromDecimal(fabric.total_purchase_cost_usd, 4);
      const totalSell =
        total_selling_value_usd !== undefined
          ? Number(total_selling_value_usd)
          : fromDecimal(fabric.total_selling_value_usd, 4);

      const costPerMeter = divDec(totalCost, totalMeters, 4);
      const sellingPerMeter = divDec(totalSell, totalMeters, 4);
      const profitPerMeter = subDec(sellingPerMeter, costPerMeter, 4);

      fabric.total_purchase_cost_usd = toDecimal(totalCost);
      fabric.total_selling_value_usd = toDecimal(totalSell);
      fabric.cost_per_meter_usd = toDecimal(costPerMeter);
      fabric.selling_price_per_meter_usd = toDecimal(sellingPerMeter);
      fabric.expected_profit_per_meter_usd = toDecimal(profitPerMeter);
    }

    await fabric.save();

    await recordAudit({
      tenant_id: req.user.tenant_id,
      branch_id: fabric.branch_id,
      user_id: req.user._id,
      action: 'FABRIC_UPDATED',
      entity_type: 'Fabric',
      entity_id: fabric._id,
      details: { name: fabric.name, is_active: fabric.is_active },
    });

    res.json(serializeFabric(fabric));
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireRole('shop_owner', 'manager'), async (req, res, next) => {
  try {
    const query = { _id: req.params.id, tenant_id: req.user.tenant_id };
    if (req.user.branch_id) query.branch_id = req.user.branch_id;

    const fabric = await Fabric.findOne(query);
    if (!fabric) return res.status(404).json({ message: 'Fabric not found' });

    const [hasOrders, hasSales] = await Promise.all([
      Order.exists({ tenant_id: req.user.tenant_id, fabric_id: fabric._id }),
      FabricSale.exists({ tenant_id: req.user.tenant_id, fabric_id: fabric._id }),
    ]);

    if (hasOrders || hasSales) {
      return res.status(400).json({
        message: 'This fabric is linked to existing orders or sales. Please Archive it instead of deleting.',
      });
    }

    await FabricStockMovement.deleteMany({ tenant_id: req.user.tenant_id, fabric_id: fabric._id });
    await fabric.deleteOne();

    await recordAudit({
      tenant_id: req.user.tenant_id,
      branch_id: fabric.branch_id,
      user_id: req.user._id,
      action: 'FABRIC_DELETED',
      entity_type: 'Fabric',
      entity_id: fabric._id,
      details: { name: fabric.name },
    });

    res.json({ message: 'Fabric deleted' });
  } catch (err) {
    next(err);
  }
});

router.get('/movements/all', async (req, res, next) => {
  try {
    const branchId = await resolveBranchFilter(req, req.query.branch_id);
    const query = { tenant_id: req.user.tenant_id };
    if (branchId) query.branch_id = branchId;
    if (req.query.fabric_id) query.fabric_id = req.query.fabric_id;

    const movements = await FabricStockMovement.find(query)
      .populate('fabric_id', 'name')
      .populate('performed_by', 'name role')
      .populate('order_id', 'order_number')
      .sort({ created_at: -1 })
      .limit(200)
      .lean();

    res.json(movements.map(serializeStockMovement));
  } catch (err) {
    next(err);
  }
});

module.exports = router;

