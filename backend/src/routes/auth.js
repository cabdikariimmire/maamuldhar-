const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Tenant = require('../models/Tenant');
const Branch = require('../models/Branch');
const { authenticate, JWT_SECRET } = require('../middleware/auth');
const whatsappService = require('../services/whatsapp');
const { seedDefaultGarmentsForTenant } = require('../seed/defaultGarments');

const router = express.Router();

async function buildAuthContext(userDoc) {
  const user = {
    _id: userDoc._id,
    tenant_id: userDoc.tenant_id,
    branch_id: userDoc.branch_id,
    name: userDoc.name,
    username: userDoc.username,
    email: userDoc.email,
    phone: userDoc.phone,
    role: userDoc.role,
    permissions: userDoc.permissions || [],
  };

  let tenant = null;
  let subscription = null;
  let isSubscriptionActive = true;
  let branches = [];

  if (userDoc.tenant_id) {
    tenant = await Tenant.findById(userDoc.tenant_id).lean();
    isSubscriptionActive = Boolean(tenant && tenant.status === 'active');
    branches = await Branch.find({ tenant_id: userDoc.tenant_id, is_active: true })
      .sort({ is_main: -1, created_at: 1 })
      .lean();
  }

  return {
    user,
    tenant,
    subscription,
    is_subscription_active: isSubscriptionActive,
    branches,
  };
}

/**
 * Find an active user by username, email, or phone number (handling local/international Somali formats).
 */
async function findUserByIdentifier(rawIdentifier, extraSelect = '') {
  const key = (rawIdentifier || '').trim().toLowerCase();
  if (!key) return null;

  const query = User.findOne({
    $or: [{ username: key }, { email: key }, { phone: rawIdentifier.trim() }],
    is_active: true,
  });
  if (extraSelect) query.select(extraSelect);
  let userDoc = await query;
  if (userDoc) return userDoc;

  // Fallback: match by normalized phone digits
  const targetDigits = whatsappService.normalizePhoneDigits(rawIdentifier);
  if (targetDigits && targetDigits.length >= 7) {
    const candidatesQuery = User.find({ is_active: true, phone: { $ne: '' } });
    if (extraSelect) candidatesQuery.select(extraSelect);
    const candidates = await candidatesQuery;
    userDoc = candidates.find(
      (u) => whatsappService.normalizePhoneDigits(u.phone) === targetDigits
    );
    if (userDoc) return userDoc;

    // Also check Tenant.owner_phone in case the shop owner's phone is stored on Tenant
    const tenants = await Tenant.find({ owner_phone: { $ne: '' } }).lean();
    const matchedTenant = tenants.find(
      (t) => whatsappService.normalizePhoneDigits(t.owner_phone) === targetDigits
    );
    if (matchedTenant) {
      const ownerQuery = User.findOne({
        tenant_id: matchedTenant._id,
        role: 'shop_owner',
        is_active: true,
      });
      if (extraSelect) ownerQuery.select(extraSelect);
      userDoc = await ownerQuery;
      if (userDoc) return userDoc;
    }
  }

  return null;
}

router.post('/login', async (req, res, next) => {
  try {
    const { identifier, username, email, password } = req.body;
    const rawId = (identifier || username || email || '').trim();
    if (!rawId || !password) {
      return res.status(400).json({ message: 'Username/email/phone and password are required' });
    }

    const userDoc = await findUserByIdentifier(rawId, '+password_hash');

    if (!userDoc || !userDoc.is_active) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const valid = await userDoc.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: userDoc._id.toString(), role: userDoc.role },
      JWT_SECRET(),
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const ctx = await buildAuthContext(userDoc);
    res.json({ token, ...ctx });
  } catch (err) {
    next(err);
  }
});

const pendingRegistrations = new Map();

// Step 1: Request WhatsApp OTP for new shop registration (Phone + Password, no email)
router.post('/register/request-otp', async (req, res, next) => {
  try {
    const { shop_name, name, phone, password } = req.body;
    const cleanShop = (shop_name || '').trim();
    const cleanName = (name || '').trim();
    const cleanPhone = (phone || '').trim();
    const digits = whatsappService.normalizePhoneDigits(cleanPhone);

    if (!cleanShop || !cleanName || !cleanPhone || !password) {
      return res.status(400).json({ message: 'Shop name, full name, phone, and password are required' });
    }
    if (!digits || digits.length < 7) {
      return res.status(400).json({ message: 'Please enter a valid WhatsApp phone number' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const existingUser = await findUserByIdentifier(cleanPhone);
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this phone number already exists' });
    }

    if (whatsappService.getStatus().status !== 'connected') {
      return res.status(503).json({
        message: 'WhatsApp OTP service is currently offline. Please ask the administrator to connect WhatsApp.',
      });
    }

    const otpCode = String(crypto.randomInt(100000, 999999));
    const passwordHash = await User.hashPassword(password);

    pendingRegistrations.set(digits, {
      shop_name: cleanShop,
      name: cleanName,
      phone: cleanPhone,
      digits,
      passwordHash,
      otp: otpCode,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });

    await whatsappService.sendTextMessage(
      cleanPhone,
      `MaamulDhar - Xaqiijinta Diiwaangelinta:\nKoodhkaaga OTP waa: *${otpCode}*\nWuxuu dhacayaa 10 daqiiqo gudahood.`
    );

    const masked =
      digits.length > 4
        ? `${'*'.repeat(Math.max(2, digits.length - 4))}${digits.slice(-4)}`
        : digits;

    res.json({ sent: true, masked_phone: masked });
  } catch (err) {
    next(err);
  }
});

// Step 2: Verify WhatsApp OTP and create Shop + Owner
router.post('/register/verify', async (req, res, next) => {
  try {
    const { phone, otp } = req.body;
    const digits = whatsappService.normalizePhoneDigits(phone || '');
    const record = pendingRegistrations.get(digits);

    if (!record || Date.now() > record.expiresAt) {
      pendingRegistrations.delete(digits);
      return res.status(400).json({ message: 'OTP expired or not found. Please request a new code.' });
    }
    if (record.otp !== String(otp || '').trim()) {
      return res.status(400).json({ message: 'Invalid OTP code' });
    }

    pendingRegistrations.delete(digits);

    const tenant = await Tenant.create({
      name: record.shop_name,
      owner_name: record.name,
      owner_phone: record.phone,
      status: 'active',
      last_seen_at: new Date(),
    });

    await Branch.create({
      tenant_id: tenant._id,
      name: 'Main Branch',
      phone: record.phone,
      is_main: true,
    });

    const userDoc = await User.create({
      tenant_id: tenant._id,
      branch_id: null,
      name: record.name,
      username: record.digits,
      phone: record.phone,
      password_hash: record.passwordHash,
      role: 'shop_owner',
      is_active: true,
    });

    await seedDefaultGarmentsForTenant(tenant._id);

    const token = jwt.sign(
      { userId: userDoc._id.toString(), role: userDoc.role },
      JWT_SECRET(),
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const ctx = await buildAuthContext(userDoc);
    res.status(201).json({ token, ...ctx });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password/request', async (req, res, next) => {
  try {
    const { identifier } = req.body;
    if (!identifier || !identifier.trim()) {
      return res.status(400).json({ message: 'Username, email, or phone number is required' });
    }

    const userDoc = await findUserByIdentifier(identifier);
    if (!userDoc) {
      return res.status(404).json({ message: 'No active account found with that username, email, or phone' });
    }

    let targetPhone = (userDoc.phone || '').trim();
    let shopName = 'TailorFlow';
    if (userDoc.tenant_id) {
      const tenant = await Tenant.findById(userDoc.tenant_id).lean();
      if (tenant) {
        shopName = tenant.name || shopName;
        if (!targetPhone && tenant.owner_phone) {
          targetPhone = tenant.owner_phone.trim();
        }
      }
    }

    if (!targetPhone) {
      return res.status(400).json({
        message: 'No WhatsApp phone number is registered for this account. Please contact Super Admin.',
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = await User.hashPassword(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const waMessage = [
      `*${shopName} — Password Reset OTP*`,
      '',
      `Your OTP code is: *${otp}*`,
      `Koodhkaaga xaqiijinta (OTP) waa: *${otp}*`,
      '',
      'This code expires in 10 minutes. Do not share it with anyone.',
    ].join('\n');

    await whatsappService.sendTextMessage(targetPhone, waMessage);

    userDoc.reset_otp_hash = otpHash;
    userDoc.reset_otp_expires_at = expiresAt;
    userDoc.reset_otp_attempts = 0;
    await userDoc.save();

    res.json({
      message: 'OTP sent to your registered WhatsApp number',
      masked_phone: whatsappService.maskPhone(targetPhone),
      expires_in_minutes: 10,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password/reset', async (req, res, next) => {
  try {
    const { identifier, otp, new_password } = req.body;
    if (!identifier || !otp || !new_password) {
      return res.status(400).json({ message: 'Identifier, OTP code, and new password are required' });
    }
    if (String(new_password).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters long' });
    }

    const userDoc = await findUserByIdentifier(identifier, '+reset_otp_hash +password_hash');
    if (!userDoc || !userDoc.reset_otp_hash || !userDoc.reset_otp_expires_at) {
      return res.status(400).json({ message: 'No active OTP request found. Please request a new code.' });
    }

    if (new Date() > new Date(userDoc.reset_otp_expires_at)) {
      userDoc.reset_otp_hash = null;
      userDoc.reset_otp_expires_at = null;
      userDoc.reset_otp_attempts = 0;
      await userDoc.save();
      return res.status(400).json({ message: 'OTP code has expired. Please request a new code.' });
    }

    if ((userDoc.reset_otp_attempts || 0) >= 5) {
      userDoc.reset_otp_hash = null;
      userDoc.reset_otp_expires_at = null;
      userDoc.reset_otp_attempts = 0;
      await userDoc.save();
      return res.status(429).json({ message: 'Too many invalid attempts. Please request a new OTP.' });
    }

    const isMatch = await bcrypt.compare(String(otp).trim(), userDoc.reset_otp_hash);
    if (!isMatch) {
      userDoc.reset_otp_attempts = (userDoc.reset_otp_attempts || 0) + 1;
      await userDoc.save();
      return res.status(400).json({ message: 'Invalid OTP code. Please try again.' });
    }

    userDoc.password_hash = await User.hashPassword(String(new_password));
    userDoc.reset_otp_hash = null;
    userDoc.reset_otp_expires_at = null;
    userDoc.reset_otp_attempts = 0;
    await userDoc.save();

    res.json({ message: 'Password has been reset successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const ctx = await buildAuthContext(req.user);
    res.json(ctx);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
