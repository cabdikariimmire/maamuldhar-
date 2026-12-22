const express = require('express');
const User = require('../models/User');
const Branch = require('../models/Branch');
const {
  authenticate,
  requireTenantContext,
  enforceSubscriptionWritable,
  requireRole,
} = require('../middleware/auth');
const { recordAudit } = require('../utils/audit');

const router = express.Router();

router.use(authenticate, requireTenantContext, enforceSubscriptionWritable);

const SHOP_ROLES = ['shop_owner', 'manager', 'receptionist', 'tailor', 'cashier'];

router.get('/', async (req, res, next) => {
  try {
    const query = { tenant_id: req.user.tenant_id };
    if (req.query.role) query.role = req.query.role;
    if (req.user.branch_id) {
      query.$or = [{ branch_id: req.user.branch_id }, { branch_id: null }];
    } else if (req.query.branch_id) {
      query.$or = [{ branch_id: req.query.branch_id }, { branch_id: null }];
    }
    const users = await User.find(query).sort({ created_at: -1 }).lean();
    res.json(users);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireRole('shop_owner', 'manager'), async (req, res, next) => {
  try {
    const { name, username, email, phone, password, role, branch_id, permissions } = req.body;
    if (!name || !username || !password || !role) {
      return res.status(400).json({ message: 'name, username, password, and role are required' });
    }
    if (!SHOP_ROLES.includes(role) || role === 'super_admin') {
      return res.status(400).json({ message: 'Invalid employee role' });
    }
    if (req.user.role === 'manager' && role === 'shop_owner') {
      return res.status(403).json({ message: 'Managers cannot create shop owners' });
    }

    let resolvedBranchId = branch_id || req.user.branch_id || null;
    if (resolvedBranchId) {
      const branch = await Branch.findOne({
        _id: resolvedBranchId,
        tenant_id: req.user.tenant_id,
      }).lean();
      if (!branch) return res.status(400).json({ message: 'Invalid branch_id for this shop' });
    }

    const password_hash = await User.hashPassword(password);
    const created = await User.create({
      tenant_id: req.user.tenant_id,
      branch_id: resolvedBranchId,
      name,
      username: username.trim().toLowerCase(),
      email: email || '',
      phone: phone || '',
      password_hash,
      role,
      permissions: Array.isArray(permissions) ? permissions : [],
    });

    await recordAudit({
      tenant_id: req.user.tenant_id,
      branch_id: resolvedBranchId,
      user_id: req.user._id,
      action: 'EMPLOYEE_CREATED',
      entity_type: 'User',
      entity_id: created._id,
      details: { username: created.username, role },
    });

    const userObj = created.toObject();
    delete userObj.password_hash;
    res.status(201).json(userObj);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Username already exists' });
    }
    next(err);
  }
});

router.patch('/:id', requireRole('shop_owner', 'manager'), async (req, res, next) => {
  try {
    const target = await User.findOne({ _id: req.params.id, tenant_id: req.user.tenant_id });
    if (!target) return res.status(404).json({ message: 'Employee not found' });

    const { name, phone, email, role, branch_id, is_active, password } = req.body;
    if (role !== undefined) {
      if (!SHOP_ROLES.includes(role)) return res.status(400).json({ message: 'Invalid role' });
      target.role = role;
    }
    if (name !== undefined) target.name = name;
    if (phone !== undefined) target.phone = phone;
    if (email !== undefined) target.email = email;
    if (is_active !== undefined) target.is_active = Boolean(is_active);
    if (branch_id !== undefined) target.branch_id = branch_id || null;
    if (password) target.password_hash = await User.hashPassword(password);

    await target.save();
    const out = target.toObject();
    delete out.password_hash;
    res.json(out);
  } catch (err) {
    next(err);
  }
});

module.exports = router;

