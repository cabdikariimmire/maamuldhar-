const mongoose = require('mongoose');

const measurementSchema = new mongoose.Schema(
  {
    tenant_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true,
    },
    garment_type_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GarmentType',
      required: true,
    },
    values: {
      type: Map,
      of: Number,
      default: {},
    },
    notes: { type: String, default: '' },
    recorded_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

measurementSchema.index({ tenant_id: 1, customer_id: 1, garment_type_id: 1 });

module.exports = mongoose.model('Measurement', measurementSchema);

