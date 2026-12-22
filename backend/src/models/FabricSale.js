const mongoose = require('mongoose');

const fabricSaleSchema = new mongoose.Schema(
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
    fabric_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Fabric',
      required: true,
    },
    fabric_name_snapshot: { type: String, required: true },
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    customer_name_snapshot: { type: String, default: 'Walk-in Customer' },
    meters_sold: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    price_per_meter_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    cost_per_meter_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    total_amount_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    total_cost_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    profit_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    total_paid_usd: {
      type: mongoose.Schema.Types.Decimal128,
      default: null,
    },
    remaining_balance_usd: {
      type: mongoose.Schema.Types.Decimal128,
      default: () => mongoose.Types.Decimal128.fromString('0.0000'),
    },
    payment_status: {
      type: String,
      enum: ['unpaid', 'partially_paid', 'paid'],
      default: 'paid',
    },
    debt_due_date: { type: Date, default: null },
    payment_method: {
      type: String,
      enum: ['cash', 'mobile_money', 'bank_transfer', 'card'],
      default: 'cash',
    },
    notes: { type: String, default: '' },
    sold_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

fabricSaleSchema.index({ tenant_id: 1, branch_id: 1, created_at: -1 });

module.exports = mongoose.model('FabricSale', fabricSaleSchema);

