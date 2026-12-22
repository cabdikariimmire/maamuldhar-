const express = require('express');
const Expense = require('../models/Expense');
const {
  authenticate,
  requireTenantContext,
  enforceSubscriptionWritable,
  resolveBranchFilter,
  requireRole,
} = require('../middleware/auth');
const { toDecimal } = require('../utils/decimal');
const { serializeExpense } = require('../utils/serializers');

const router = express.Router();

router.use(authenticate, requireTenantContext, enforceSubscriptionWritable);

router.get('/', async (req, res, next) => {
  try {
    const branchId = await resolveBranchFilter(req, req.query.branch_id);
    const query = { tenant_id: req.user.tenant_id };
    if (branchId) query.branch_id = branchId;

    const expenses = await Expense.find(query)
      .populate('branch_id', 'name')
      .populate('recorded_by', 'name')
      .sort({ expense_date: -1, created_at: -1 })
      .lean();
    res.json(expenses.map(serializeExpense));
  } catch (err) {
    next(err);
  }
});

router.post('/', requireRole('shop_owner', 'manager', 'cashier'), async (req, res, next) => {
  try {
    const { branch_id, category, description, amount_usd, expense_date } = req.body;
    const amount = Number(amount_usd);
    if (!description || !amount || amount <= 0) {
      return res.status(400).json({ message: 'description and positive amount_usd are required' });
    }

    const resolvedBranchId = await resolveBranchFilter(req, branch_id, { required: true });

    const expense = await Expense.create({
      tenant_id: req.user.tenant_id,
      branch_id: resolvedBranchId,
      category: category || 'other',
      description: description.trim(),
      amount_usd: toDecimal(amount),
      expense_date: expense_date ? new Date(expense_date) : new Date(),
      recorded_by: req.user._id,
    });

    res.status(201).json(serializeExpense(expense));
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireRole('shop_owner', 'manager'), async (req, res, next) => {
  try {
    const query = { _id: req.params.id, tenant_id: req.user.tenant_id };
    if (req.user.branch_id) query.branch_id = req.user.branch_id;

    const deleted = await Expense.findOneAndDelete(query).lean();
    if (!deleted) return res.status(404).json({ message: 'Expense not found' });
    res.json({ message: 'Expense deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

