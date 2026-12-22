const mongoose = require('mongoose');

const subscriptionPlanSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    billing_cycle: {
      type: String,
      enum: ['monthly', 'yearly'],
      required: true,
    },
    price_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    duration_days: { type: Number, required: true, min: 1 },
    max_branches: { type: Number, default: 5 },
    max_users: { type: Number, default: 25 },
    description: { type: String, default: '' },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

module.exports = mongoose.model('SubscriptionPlan', subscriptionPlanSchema);

