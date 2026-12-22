const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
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
    order_number: { type: String, required: true, trim: true },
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
    garment_name_snapshot: { type: String, required: true },
    measurement_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Measurement',
      default: null,
    },
    measurement_snapshot: {
      type: Map,
      of: Number,
      default: {},
    },
    fabric_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Fabric',
      default: null,
    },
    fabric_name_snapshot: { type: String, default: '' },
    fabric_image_snapshot: { type: String, default: '' },
    estimated_meters: {
      type: mongoose.Schema.Types.Decimal128,
      default: () => mongoose.Types.Decimal128.fromString('0.0000'),
    },
    confirmed_used_meters: {
      type: mongoose.Schema.Types.Decimal128,
      default: () => mongoose.Types.Decimal128.fromString('0.0000'),
    },
    is_cut_confirmed: { type: Boolean, default: false },
    cut_confirmed_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    cut_confirmed_at: { type: Date, default: null },
    assigned_tailor_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    total_price_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    fabric_cost_usd: {
      type: mongoose.Schema.Types.Decimal128,
      default: () => mongoose.Types.Decimal128.fromString('0.0000'),
    },
    labor_cost_usd: {
      type: mongoose.Schema.Types.Decimal128,
      default: () => mongoose.Types.Decimal128.fromString('0.0000'),
    },
    other_direct_cost_usd: {
      type: mongoose.Schema.Types.Decimal128,
      default: () => mongoose.Types.Decimal128.fromString('0.0000'),
    },
    total_paid_usd: {
      type: mongoose.Schema.Types.Decimal128,
      default: () => mongoose.Types.Decimal128.fromString('0.0000'),
    },
    remaining_balance_usd: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    payment_status: {
      type: String,
      enum: ['unpaid', 'partially_paid', 'paid'],
      default: 'unpaid',
    },
    status: {
      type: String,
      enum: [
        'pending',
        'assigned',
        'in_progress',
        'ready',
        'delivered',
        'cancelled',
        'on_hold',
      ],
      default: 'pending',
    },
    debt_due_date: { type: Date, default: null },
    expected_completion_date: { type: Date, default: null },
    ready_notify_at: { type: Date, default: null },
    ready_notified_at: { type: Date, default: null },
    notes: { type: String, default: '' },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

orderSchema.index({ tenant_id: 1, order_number: 1 }, { unique: true });
orderSchema.index({ tenant_id: 1, branch_id: 1, status: 1 });

module.exports = mongoose.model('Order', orderSchema);

