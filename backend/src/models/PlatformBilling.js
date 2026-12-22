const mongoose = require('mongoose');

const platformBillingSchema = new mongoose.Schema(
  {
    tenant_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    amount_usd: {
      type: mongoose.Schema.Types.Decimal128,
      default: () => mongoose.Types.Decimal128.fromString('0'),
    },
    billing_period: {
      type: String,
      trim: true,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['unpaid', 'paid'],
      default: 'unpaid',
      index: true,
    },
    payment_method: {
      type: String,
      trim: true,
      default: '',
    },
    reference: {
      type: String,
      trim: true,
      default: '',
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    paid_at: {
      type: Date,
      default: null,
    },
    notified: {
      type: Boolean,
      default: false,
    },
    notified_at: {
      type: Date,
      default: null,
    },
    notify_message: {
      type: String,
      trim: true,
      default: '',
    },
    recorded_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

platformBillingSchema.index({ tenant_id: 1, billing_period: 1 }, { unique: true });

module.exports = mongoose.model('PlatformBilling', platformBillingSchema);
