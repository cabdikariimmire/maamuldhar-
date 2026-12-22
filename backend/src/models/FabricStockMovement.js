const mongoose = require('mongoose');

const fabricStockMovementSchema = new mongoose.Schema(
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
      index: true,
    },
    movement_type: {
      type: String,
      enum: [
        'initial_receive',
        'restock',
        'order_cut',
        'direct_sale',
        'return_to_stock',
        'adjustment',
      ],
      required: true,
    },
    meters_delta: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    previous_stock: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    new_stock: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
    },
    order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    fabric_sale_id: { type: mongoose.Schema.Types.ObjectId, ref: 'FabricSale', default: null },
    reason: { type: String, default: '' },
    performed_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

fabricStockMovementSchema.index({ tenant_id: 1, fabric_id: 1, created_at: -1 });

module.exports = mongoose.model('FabricStockMovement', fabricStockMovementSchema);

