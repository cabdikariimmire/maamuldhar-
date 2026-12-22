const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = [
  'super_admin',
  'shop_owner',
  'manager',
  'receptionist',
  'tailor',
  'cashier',
];

const userSchema = new mongoose.Schema(
  {
    tenant_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      default: null,
      index: true,
    },
    branch_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      default: null,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    username: { type: String, required: true, trim: true, lowercase: true, unique: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    password_hash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ROLES,
      required: true,
    },
    permissions: [{ type: String }],
    is_active: { type: Boolean, default: true },
    reset_otp_hash: { type: String, default: null, select: false },
    reset_otp_expires_at: { type: Date, default: null },
    reset_otp_attempts: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

userSchema.methods.comparePassword = async function (plain) {
  return bcrypt.compare(plain, this.password_hash);
};

userSchema.statics.hashPassword = async function (plain) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plain, salt);
};

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;

