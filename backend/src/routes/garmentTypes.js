const express = require('express');
const GarmentType = require('../models/GarmentType');
const {
  authenticate,
  requireTenantContext,
  enforceSubscriptionWritable,
  requireRole,
} = require('../middleware/auth');
const { toDecimal, fromDecimal } = require('../utils/decimal');
const { syncDefaultGarmentsForTenant } = require('../seed/defaultGarments');

const router = express.Router();

router.use(authenticate, requireTenantContext, enforceSubscriptionWritable);

function serializeGarment(g) {
  return {
    ...g,
    default_consumption_meters: fromDecimal(g.default_consumption_meters, 2),
    default_labor_cost_usd: fromDecimal(g.default_labor_cost_usd, 2),
    default_price_usd: fromDecimal(g.default_price_usd, 2),
  };
}

router.get('/', async (req, res, next) => {
  try {
    const items = await GarmentType.find({ tenant_id: req.user.tenant_id, is_active: true })
      .sort({ name_en: 1 })
      .lean();
    res.json(items.map(serializeGarment));
  } catch (err) {
    next(err);
  }
});

router.post('/', requireRole('shop_owner', 'manager'), async (req, res, next) => {
  try {
    const {
      name_en,
      name_so,
      default_consumption_meters,
      default_labor_cost_usd,
      default_price_usd,
      measurement_fields,
    } = req.body;

    if (!name_en || default_consumption_meters === undefined) {
      return res.status(400).json({ message: 'name_en and default_consumption_meters are required' });
    }

    const created = await GarmentType.create({
      tenant_id: req.user.tenant_id,
      name_en: name_en.trim(),
      name_so: (name_so || name_en).trim(),
      default_consumption_meters: toDecimal(default_consumption_meters),
      default_labor_cost_usd: toDecimal(default_labor_cost_usd || 0),
      default_price_usd: toDecimal(default_price_usd || 0),
      measurement_fields: Array.isArray(measurement_fields) ? measurement_fields : [],
    });

    res.status(201).json(serializeGarment(created.toObject()));
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Garment type already exists' });
    }
    next(err);
  }
});

router.patch('/:id', requireRole('shop_owner', 'manager'), async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.name_en !== undefined) updates.name_en = req.body.name_en;
    if (req.body.name_so !== undefined) updates.name_so = req.body.name_so;
    if (req.body.default_consumption_meters !== undefined) {
      updates.default_consumption_meters = toDecimal(req.body.default_consumption_meters);
    }
    if (req.body.default_labor_cost_usd !== undefined) {
      updates.default_labor_cost_usd = toDecimal(req.body.default_labor_cost_usd);
    }
    if (req.body.default_price_usd !== undefined) {
      updates.default_price_usd = toDecimal(req.body.default_price_usd);
    }
    if (req.body.measurement_fields !== undefined) {
      updates.measurement_fields = req.body.measurement_fields;
    }
    if (req.body.is_active !== undefined) {
      updates.is_active = Boolean(req.body.is_active);
    }

    const updated = await GarmentType.findOneAndUpdate(
      { _id: req.params.id, tenant_id: req.user.tenant_id },
      updates,
      { new: true }
    ).lean();
    if (!updated) return res.status(404).json({ message: 'Garment type not found' });
    res.json(serializeGarment(updated));
  } catch (err) {
    next(err);
  }
});

router.post('/sync-defaults', requireRole('shop_owner', 'manager'), async (req, res, next) => {
  try {
    await syncDefaultGarmentsForTenant(req.user.tenant_id);
    const items = await GarmentType.find({ tenant_id: req.user.tenant_id, is_active: true })
      .sort({ name_en: 1 })
      .lean();
    res.json(items.map(serializeGarment));
  } catch (err) {
    next(err);
  }
});

module.exports = router;

