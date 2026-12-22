const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Tenant = require('../models/Tenant');
const Branch = require('../models/Branch');

const JWT_SECRET = () => process.env.JWT_SECRET || 'dev_tailor_saas_secret_key';

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    const token = header.slice(7);
    const decoded = jwt.verify(token, JWT_SECRET());
    const user = await User.findById(decoded.userId).lean();
    if (!user || !user.is_active) {
      return res.status(401).json({ message: 'User account inactive or not found' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient role permissions' });
    }
    next();
  };
}

async function requireTenantContext(req, res, next) {
  try {
    if (!req.user || !req.user.tenant_id) {
      return res.status(403).json({ message: 'Tenant context required' });
    }
    const tenant = await Tenant.findById(req.user.tenant_id).lean();
    if (!tenant) {
      return res.status(404).json({ message: 'Shop tenant not found' });
    }

    req.tenant = tenant;
    req.subscription = null;
    req.isSubscriptionActive = tenant.status === 'active';
    Tenant.updateOne({ _id: tenant._id }, { $set: { last_seen_at: new Date() } }).catch(() => {});
    next();
  } catch (err) {
    next(err);
  }
}

function enforceSubscriptionWritable(req, res, next) {
  const readMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (readMethods.includes(req.method)) {
    return next();
  }
  if (!req.isSubscriptionActive) {
    return res.status(403).json({
      code: 'SUBSCRIPTION_EXPIRED',
      message: 'Subscription has expired or shop is suspended. Read-only access only.',
    });
  }
  next();
}

/**
 * Resolves the branch_id for a request, enforcing server-side tenant & branch isolation.
 * - Branch-assigned staff can ONLY access their assigned branch.
 * - Shop owner / multi-branch managers (branch_id == null) can pass a branch_id belonging to their tenant,
 *   or omit it for read queries across all branches.
 */
async function resolveBranchFilter(req, explicitBranchId, { required = false } = {}) {
  if (req.user.branch_id) {
    return req.user.branch_id;
  }
  if (explicitBranchId) {
    const branch = await Branch.findOne({
      _id: explicitBranchId,
      tenant_id: req.user.tenant_id,
    }).lean();
    if (!branch) {
      const err = new Error('Branch not found in this shop');
      err.status = 403;
      throw err;
    }
    return branch._id;
  }
  if (required) {
    const mainBranch = await Branch.findOne({
      tenant_id: req.user.tenant_id,
      is_active: true,
    })
      .sort({ is_main: -1, created_at: 1 })
      .lean();
    if (!mainBranch) {
      const err = new Error('No active branch found for this shop');
      err.status = 400;
      throw err;
    }
    return mainBranch._id;
  }
  return null;
}

module.exports = {
  JWT_SECRET,
  authenticate,
  requireRole,
  requireTenantContext,
  enforceSubscriptionWritable,
  resolveBranchFilter,
};

