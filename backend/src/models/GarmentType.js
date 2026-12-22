const mongoose = require('mongoose');

const measurementFieldSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    label_en: { type: String, required: true, trim: true },
    label_so: { type: String, required: true, trim: true },
    unit: { type: String, default: 'cm' },
  },
  { _id: false }
);

const garmentTypeSchema = new mongoose.Schema(
  {
    tenant_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    name_en: { type: String, required: true, trim: true },
    name_so: { type: String, required: true, trim: true },
    default_consumption_meters: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    default_labor_cost_usd: {
      type: mongoose.Schema.Types.Decimal128,
      default: () => mongoose.Types.Decimal128.fromString('0.0000'),
    },
    default_price_usd: {
      type: mongoose.Schema.Types.Decimal128,
      default: () => mongoose.Types.Decimal128.fromString('0.0000'),
    },
    measurement_fields: [measurementFieldSchema],
    is_active: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

garmentTypeSchema.index({ tenant_id: 1, name_en: 1 }, { unique: true });

module.exports = mongoose.model('GarmentType', garmentTypeSchema);

