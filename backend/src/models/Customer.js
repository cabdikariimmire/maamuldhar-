const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    tenant_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    customer_code: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    notes: { type: String, default: '' },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

customerSchema.index({ tenant_id: 1, customer_code: 1 }, { unique: true });
customerSchema.index({ tenant_id: 1, phone: 1 });
customerSchema.index({ tenant_id: 1, name: 1 });

module.exports = mongoose.model('Customer', customerSchema);

