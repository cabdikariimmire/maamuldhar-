const express = require('express');
const Measurement = require('../models/Measurement');
const Customer = require('../models/Customer');
const GarmentType = require('../models/GarmentType');
const {
  authenticate,
  requireTenantContext,
  enforceSubscriptionWritable,
} = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireTenantContext, enforceSubscriptionWritable);

router.get('/', async (req, res, next) => {
  try {
    const query = { tenant_id: req.user.tenant_id };
    if (req.query.customer_id) query.customer_id = req.query.customer_id;
    if (req.query.garment_type_id) query.garment_type_id = req.query.garment_type_id;

    const list = await Measurement.find(query)
      .populate('customer_id', 'name customer_code phone')
      .populate('garment_type_id', 'name_en name_so')
      .sort({ created_at: -1 })
      .lean();

    res.json(
      list.map((m) => ({
        ...m,
        values: m.values instanceof Map ? Object.fromEntries(m.values) : m.values || {},
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { customer_id, garment_type_id, values, notes } = req.body;
    if (!customer_id || !garment_type_id || !values) {
      return res.status(400).json({ message: 'customer_id, garment_type_id, and values are required' });
    }

    const [customer, garment] = await Promise.all([
      Customer.findOne({ _id: customer_id, tenant_id: req.user.tenant_id }).lean(),
      GarmentType.findOne({ _id: garment_type_id, tenant_id: req.user.tenant_id }).lean(),
    ]);
    if (!customer) return res.status(404).json({ message: 'Customer not found in this shop' });
    if (!garment) return res.status(404).json({ message: 'Garment type not found in this shop' });

    const created = await Measurement.create({
      tenant_id: req.user.tenant_id,
      customer_id,
      garment_type_id,
      values,
      notes: notes || '',
      recorded_by: req.user._id,
    });

    const out = created.toObject();
    res.status(201).json({
      ...out,
      values: out.values instanceof Map ? Object.fromEntries(out.values) : out.values || {},
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

