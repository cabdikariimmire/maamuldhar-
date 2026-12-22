const mongoose = require('mongoose');

const shopAnnouncementSchema = new mongoose.Schema(
  {
    // null means broadcast to ALL shops; otherwise targets a specific tenant
    tenant_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      default: null,
      index: true,
    },
    title: { type: String, trim: true, default: '' },
    message: { type: String, required: true, trim: true },
    tone: {
      type: String,
      enum: ['info', 'warning', 'success'],
      default: 'info',
    },
    is_active: { type: Boolean, default: true },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

module.exports = mongoose.model('ShopAnnouncement', shopAnnouncementSchema);
