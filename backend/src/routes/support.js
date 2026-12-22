const express = require('express');
const SupportProblem = require('../models/SupportProblem');
const PlatformBilling = require('../models/PlatformBilling');
const ShopAnnouncement = require('../models/ShopAnnouncement');
const { authenticate, requireTenantContext, requireRole } = require('../middleware/auth');
const { fromDecimal } = require('../utils/decimal');
const { recordAudit } = require('../utils/audit');

const router = express.Router();

// Allow all shop users (owner, manager, tailor, etc.) to see active Super Admin announcements
router.get('/announcements', authenticate, requireTenantContext, async (req, res, next) => {
  try {
    const items = await ShopAnnouncement.find({
      is_active: true,
      $or: [{ tenant_id: null }, { tenant_id: req.tenant._id }],
    })
      .sort({ created_at: -1 })
      .limit(5)
      .lean();
    res.json(items);
  } catch (err) {
    next(err);
  }
});

// Allow shop owners to view billing notices and report problems even if shop is suspended
router.use(authenticate, requireTenantContext, requireRole('shop_owner'));

router.get('/billing-notices', async (req, res, next) => {
  try {
    const notices = await PlatformBilling.find({
      tenant_id: req.tenant._id,
      status: 'unpaid',
      notified: true,
    })
      .sort({ billing_period: -1 })
      .lean();

    res.json(
      notices.map((n) => ({
        ...n,
        amount_usd: fromDecimal(n.amount_usd, 2),
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.get('/problems', async (req, res, next) => {
  try {
    const problems = await SupportProblem.find({ tenant_id: req.tenant._id })
      .sort({ created_at: -1 })
      .lean();
    res.json(problems);
  } catch (err) {
    next(err);
  }
});

router.post('/problems', async (req, res, next) => {
  try {
    const { title, category, priority, description } = req.body;
    if (!title || !title.trim() || !description || !description.trim()) {
      return res.status(400).json({ message: 'Title and description are required' });
    }

    const problem = await SupportProblem.create({
      tenant_id: req.tenant._id,
      reported_by: req.user._id,
      reporter_name: req.user.name || req.tenant.owner_name || '',
      reporter_role: 'shop_owner',
      title: title.trim(),
      category: ['technical', 'billing', 'feature', 'other'].includes(category) ? category : 'technical',
      priority: ['low', 'medium', 'high'].includes(priority) ? priority : 'medium',
      description: description.trim(),
      status: 'open',
    });

    await recordAudit({
      tenant_id: req.tenant._id,
      user_id: req.user._id,
      action: 'SUPPORT_PROBLEM_REPORTED',
      entity_type: 'SupportProblem',
      entity_id: problem._id,
      details: { title: problem.title, priority: problem.priority },
    });

    res.status(201).json(problem);
  } catch (err) {
    next(err);
  }
});

module.exports = router;

