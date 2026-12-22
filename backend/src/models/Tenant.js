const mongoose = require('mongoose');

const tenantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    owner_name: { type: String, required: true, trim: true },
    owner_phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    address: { type: String, trim: true, default: '' },
    logo_url: { type: String, default: '' },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },
    default_low_stock_threshold: {
      type: mongoose.Schema.Types.Decimal128,
      default: () => mongoose.Types.Decimal128.fromString('5.0000'),
    },
    theme: {
      type: String,
      enum: ['emerald_gold', 'royal_navy', 'sunset_amber', 'amethyst_purple', 'crimson_luxury', 'minimal_slate', 'nordic_frost'],
      default: 'emerald_gold',
    },
    labor_billing_mode: {
      type: String,
      enum: ['per_garment', 'monthly_salary'],
      default: 'per_garment',
    },
    currency: { type: String, default: 'USD', immutable: true },
    last_seen_at: { type: Date, default: Date.now },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

module.exports = mongoose.model('Tenant', tenantSchema);

