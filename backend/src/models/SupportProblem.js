const mongoose = require('mongoose');

const supportProblemSchema = new mongoose.Schema(
  {
    tenant_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    reported_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reporter_name: {
      type: String,
      trim: true,
      default: '',
    },
    reporter_role: {
      type: String,
      enum: ['shop_owner', 'super_admin'],
      default: 'shop_owner',
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['technical', 'billing', 'feature', 'other'],
      default: 'technical',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved'],
      default: 'open',
      index: true,
    },
    admin_note: {
      type: String,
      trim: true,
      default: '',
    },
    resolved_at: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

supportProblemSchema.index({ tenant_id: 1, created_at: -1 });

module.exports = mongoose.model('SupportProblem', supportProblemSchema);

