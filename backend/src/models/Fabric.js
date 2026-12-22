const mongoose = require('mongoose');

const fabricSchema = new mongoose.Schema(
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
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['shirt', 'trousers', 'suit', 'khamiis', 'other'],
      default: 'other',
      index: true,
    },
    image_url: { type: String, trim: true, default: '' },
    total_meters_received: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    remaining_meters: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    total_purchase_cost_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    total_selling_value_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    cost_per_meter_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    selling_price_per_meter_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    expected_profit_per_meter_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    low_stock_threshold: {
      type: mongoose.Schema.Types.Decimal128,
      default: () => mongoose.Types.Decimal128.fromString('5.0000'),
    },
    is_active: { type: Boolean, default: true },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

fabricSchema.index({ tenant_id: 1, branch_id: 1, name: 1 });

module.exports = mongoose.model('Fabric', fabricSchema);

