const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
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
    order_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    receipt_number: { type: String, required: true, trim: true },
    amount_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    payment_method: {
      type: String,
      enum: ['cash', 'mobile_money', 'bank_transfer', 'card'],
      default: 'cash',
    },
    notes: { type: String, default: '' },
    recorded_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

paymentSchema.index({ tenant_id: 1, receipt_number: 1 }, { unique: true });

module.exports = mongoose.model('Payment', paymentSchema);

