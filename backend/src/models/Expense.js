const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema(
  {
    tenant_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    branch_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: true,
      index: true,
    },
    category: {
      type: String,
      enum: ['rent', 'electricity', 'equipment', 'supplies', 'salaries', 'other'],
      default: 'other',
    },
    description: { type: String, required: true, trim: true },
    amount_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    expense_date: { type: Date, default: Date.now },
    recorded_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

expenseSchema.index({ tenant_id: 1, branch_id: 1, expense_date: -1 });

module.exports = mongoose.model('Expense', expenseSchema);

