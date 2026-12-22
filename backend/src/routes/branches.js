const express = require('express');
const Branch = require('../models/Branch');
const Tenant = require('../models/Tenant');
const User = require('../models/User');
const {
  authenticate,
  requireTenantContext,
  enforceSubscriptionWritable,
  requireRole,
} = require('../middleware/auth');
const { recordAudit } = require('../utils/audit');

const router = express.Router();

const ALLOWED_THEMES = [
  'emerald_gold',
  'royal_navy',
  'sunset_amber',
  'amethyst_purple',
  'crimson_luxury',
  'minimal_slate',
  'nordic_frost',
];

router.use(authenticate, requireTenantContext, enforceSubscriptionWritable);

router.get('/', async (req, res, next) => {
  try {
    const query = { tenant_id: req.user.tenant_id };
    if (req.user.branch_id) {
      query._id = req.user.branch_id;
    }
    const branches = await Branch.find(query).sort({ is_main: -1, created_at: 1 }).lean();
    res.json(branches);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireRole('shop_owner'), async (req, res, next) => {
  try {
    const { name, address, phone, is_main } = req.body;
    if (!name) return res.status(400).json({ message: 'Branch name is required' });

    const branch = await Branch.create({
      tenant_id: req.user.tenant_id,
      name,
      address: address || '',
      phone: phone || '',
      is_main: Boolean(is_main),
    });

    await recordAudit({
      tenant_id: req.user.tenant_id,
      branch_id: branch._id,
      user_id: req.user._id,
      action: 'BRANCH_CREATED',
      entity_type: 'Branch',
      entity_id: branch._id,
      details: { name },
    });

    res.status(201).json(branch);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        message: `Branch "${req.body.name}" already exists in this shop`,
      });
    }
    next(err);
  }
});

router.patch('/theme', requireRole('shop_owner'), async (req, res, next) => {
  try {
    const { theme } = req.body;
    if (!theme || !ALLOWED_THEMES.includes(theme)) {
      return res.status(400).json({
        message: `Invalid theme. Allowed values: ${ALLOWED_THEMES.join(', ')}`,
      });
    }

    const updated = await Tenant.findByIdAndUpdate(
      req.user.tenant_id,
      { theme },
      { new: true }
    ).lean();

    await recordAudit({
      tenant_id: req.user.tenant_id,
      user_id: req.user._id,
      action: 'TENANT_THEME_UPDATED',
      entity_type: 'Tenant',
      entity_id: req.user.tenant_id,
      details: { theme },
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.patch('/labor-mode', requireRole('shop_owner'), async (req, res, next) => {
  try {
    const { labor_billing_mode } = req.body;
    if (!['per_garment', 'monthly_salary'].includes(labor_billing_mode)) {
      return res.status(400).json({
        message: 'Invalid labor_billing_mode. Allowed values: per_garment, monthly_salary',
      });
    }

    const updated = await Tenant.findByIdAndUpdate(
      req.user.tenant_id,
      { labor_billing_mode },
      { new: true }
    ).lean();

    await recordAudit({
      tenant_id: req.user.tenant_id,
      user_id: req.user._id,
      action: 'TENANT_LABOR_MODE_UPDATED',
      entity_type: 'Tenant',
      entity_id: req.user.tenant_id,
      details: { labor_billing_mode },
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.patch('/profile', requireRole('shop_owner'), async (req, res, next) => {
  try {
    const { name, owner_name, owner_phone, email, address, logo_url } = req.body;
    const updates = {};
    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({ message: 'Shop name is required' });
      }
      updates.name = name.trim();
    }
    if (owner_name !== undefined) {
      if (!owner_name.trim()) {
        return res.status(400).json({ message: 'Owner name is required' });
      }
      updates.owner_name = owner_name.trim();
    }
    if (owner_phone !== undefined) updates.owner_phone = owner_phone.trim();
    if (email !== undefined) updates.email = email.trim().toLowerCase();
    if (address !== undefined) updates.address = address.trim();
    if (logo_url !== undefined) updates.logo_url = logo_url;

    const updated = await Tenant.findByIdAndUpdate(
      req.user.tenant_id,
      updates,
      { new: true }
    ).lean();

    if (updates.owner_name) {
      await User.findByIdAndUpdate(req.user._id, { name: updates.owner_name });
    }

    await recordAudit({
      tenant_id: req.user.tenant_id,
      user_id: req.user._id,
      action: 'TENANT_PROFILE_UPDATED',
      entity_type: 'Tenant',
      entity_id: req.user.tenant_id,
      details: { name: updated?.name, has_logo: Boolean(updated?.logo_url) },
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireRole('shop_owner'), async (req, res, next) => {
  try {
    const { name, address, phone, is_active } = req.body;
    const branch = await Branch.findOneAndUpdate(
      { _id: req.params.id, tenant_id: req.user.tenant_id },
      { ...(name !== undefined && { name }), ...(address !== undefined && { address }), ...(phone !== undefined && { phone }), ...(is_active !== undefined && { is_active }) },
      { new: true }
    ).lean();
    if (!branch) return res.status(404).json({ message: 'Branch not found' });
    res.json(branch);
  } catch (err) {
    next(err);
  }
});

module.exports = router;

