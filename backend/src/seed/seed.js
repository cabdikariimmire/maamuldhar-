require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const Tenant = require('../models/Tenant');
const Branch = require('../models/Branch');
const Fabric = require('../models/Fabric');
const FabricStockMovement = require('../models/FabricStockMovement');
const Customer = require('../models/Customer');
const { seedDefaultGarmentsForTenant } = require('./defaultGarments');
const { toDecimal } = require('../utils/decimal');

async function seedDatabase() {
  // 1. Super Admin
  let superAdmin = await User.findOne({ username: 'superadmin' });
  if (!superAdmin) {
    superAdmin = await User.create({
      name: 'Platform Super Admin',
      username: 'superadmin',
      email: 'admin@tailorsaas.com',
      phone: '+252610000000',
      password_hash: await User.hashPassword('Admin123!'),
      role: 'super_admin',
    });
  }

  // 2. Demo Tailor Shop
  let demoTenant = await Tenant.findOne({ name: 'Horyaal Tailors' });
  if (!demoTenant) {
    demoTenant = await Tenant.create({
      name: 'Horyaal Tailors',
      owner_name: 'Axmed Maxamed',
      owner_phone: '+252615112233',
      email: 'owner@horyaal.so',
      address: 'Mogadishu, Bakaro Market',
      status: 'active',
      created_by: superAdmin._id,
    });

    const mainBranch = await Branch.create({
      tenant_id: demoTenant._id,
      name: 'Bakaro Main Branch',
      address: 'Bakaro Street 1',
      phone: '+252615112233',
      is_main: true,
    });

    await Branch.create({
      tenant_id: demoTenant._id,
      name: 'Hodan Branch',
      address: 'KM4, Hodan',
      phone: '+252615445566',
      is_main: false,
    });

    const ownerUser = await User.create({
      tenant_id: demoTenant._id,
      branch_id: null,
      name: 'Axmed Maxamed',
      username: 'owner',
      email: 'owner@horyaal.so',
      phone: '+252615112233',
      password_hash: await User.hashPassword('Owner123!'),
      role: 'shop_owner',
    });

    await User.create({
      tenant_id: demoTenant._id,
      branch_id: mainBranch._id,
      name: 'Faarax Cali (Tailor)',
      username: 'tailor1',
      phone: '+252615778899',
      password_hash: await User.hashPassword('Tailor123!'),
      role: 'tailor',
    });

    await seedDefaultGarmentsForTenant(demoTenant._id);

    const fabric = await Fabric.create({
      tenant_id: demoTenant._id,
      branch_id: mainBranch._id,
      name: 'Navy Blue Cotton',
      image_url: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=400',
      total_meters_received: toDecimal(30),
      remaining_meters: toDecimal(30),
      total_purchase_cost_usd: toDecimal(30),
      total_selling_value_usd: toDecimal(60),
      cost_per_meter_usd: toDecimal(1),
      selling_price_per_meter_usd: toDecimal(2),
      expected_profit_per_meter_usd: toDecimal(1),
      low_stock_threshold: toDecimal(5),
      created_by: ownerUser._id,
    });

    await FabricStockMovement.create({
      tenant_id: demoTenant._id,
      branch_id: mainBranch._id,
      fabric_id: fabric._id,
      movement_type: 'initial_receive',
      meters_delta: toDecimal(30),
      previous_stock: toDecimal(0),
      new_stock: toDecimal(30),
      reason: 'Initial demo stock',
      performed_by: ownerUser._id,
    });

    await Customer.create({
      tenant_id: demoTenant._id,
      customer_code: 'CUST-0001',
      name: 'Cabdiqani Xasan',
      phone: '+252612334455',
      notes: 'Regular customer',
      created_by: ownerUser._id,
    });
  }

  console.log('Seed complete: superadmin / Admin123!, owner / Owner123!, tailor1 / Tailor123!');
}

if (require.main === module) {
  connectDB()
    .then(() => seedDatabase())
    .then(() => mongoose.disconnect())
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };

