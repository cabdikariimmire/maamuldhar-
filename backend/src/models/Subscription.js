const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    tenant_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    plan_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubscriptionPlan',
      required: true,
    },
    plan_name: { type: String, required: true },
    billing_cycle: {
      type: String,
      enum: ['monthly', 'yearly'],
      required: true,
    },
    amount_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    start_date: { type: Date, required: true },
    end_date: { type: Date, required: true },
    status: {
      type: String,
      enum: ['active', 'expired', 'cancelled'],
      default: 'active',
    },
    is_trial: { type: Boolean, default: false },
    payment_reference: { type: String, trim: true, default: '' },
    verified_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verified_at: { type: Date },
    notes: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

subscriptionSchema.index({ tenant_id: 1, end_date: -1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);

