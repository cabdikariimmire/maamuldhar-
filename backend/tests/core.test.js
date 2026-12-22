const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key';

const { createApp } = require('../src/app');
const User = require('../src/models/User');

let mongod;
let app;
let superToken;
let tenantA = {};
let tenantB = {};

describe('Tailor Management SaaS - Core Integration Tests', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    app = createApp();

    const superUser = await User.create({
      name: 'Super Admin',
      username: 'superadmin',
      password_hash: await User.hashPassword('Admin123!'),
      role: 'super_admin',
    });

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ username: 'superadmin', password: 'Admin123!' });
    assert.equal(loginRes.status, 200);
    superToken = loginRes.body.token;
    assert.ok(superUser._id);
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('Super Admin creates Tenant A and Tenant B', async () => {
    const resA = await request(app)
      .post('/api/super-admin/tenants')
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        shop_name: 'Shop Alpha',
        owner_name: 'Owner A',
        owner_phone: '111111',
        username: 'ownera',
        password: 'Password1!',
      });
    assert.equal(resA.status, 201);
    tenantA.id = resA.body.tenant._id;
    tenantA.branchId = resA.body.branch._id;

    const resB = await request(app)
      .post('/api/super-admin/tenants')
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        shop_name: 'Shop Beta',
        owner_name: 'Owner B',
        owner_phone: '222222',
        username: 'ownerb',
        password: 'Password1!',
      });
    assert.equal(resB.status, 201);
    tenantB.id = resB.body.tenant._id;
    tenantB.branchId = resB.body.branch._id;

    const loginA = await request(app)
      .post('/api/auth/login')
      .send({ username: 'ownera', password: 'Password1!' });
    tenantA.token = loginA.body.token;

    const loginB = await request(app)
      .post('/api/auth/login')
      .send({ username: 'ownerb', password: 'Password1!' });
    tenantB.token = loginB.body.token;
  });

  it('Enforces strict tenant isolation for customers, fabrics, and orders', async () => {
    const custA = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({
        tenant_id: tenantB.id, // Attempt spoofing tenant_id in body
        name: 'Customer Alpha',
        phone: '555-0001',
      });
    assert.equal(custA.status, 201);
    assert.equal(custA.body.tenant_id, tenantA.id);
    tenantA.customerId = custA.body._id;

    // Tenant B cannot see Tenant A's customer
    const listB = await request(app)
      .get('/api/customers')
      .set('Authorization', `Bearer ${tenantB.token}`);
    assert.equal(listB.status, 200);
    assert.equal(listB.body.length, 0);

    // Tenant B cannot fetch Tenant A's customer detail
    const detailB = await request(app)
      .get(`/api/customers/${tenantA.customerId}`)
      .set('Authorization', `Bearer ${tenantB.token}`);
    assert.equal(detailB.status, 404);
  });

  it('Calculates fabric pricing, deducts stock only on cut confirmation & direct meter sale, and prevents negative stock', async () => {
    const fabRes = await request(app)
      .post('/api/fabrics')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({
        branch_id: tenantA.branchId,
        name: 'Navy Blue',
        total_meters_received: 30,
        total_purchase_cost_usd: 30,
        total_selling_value_usd: 60,
      });
    assert.equal(fabRes.status, 201);
    assert.equal(fabRes.body.cost_per_meter_usd, 1);
    assert.equal(fabRes.body.selling_price_per_meter_usd, 2);
    assert.equal(fabRes.body.expected_profit_per_meter_usd, 1);
    assert.equal(fabRes.body.remaining_meters, 30);
    tenantA.fabricId = fabRes.body._id;

    // Fetch garment types for Tenant A
    const garmentsRes = await request(app)
      .get('/api/garment-types')
      .set('Authorization', `Bearer ${tenantA.token}`);
    assert.equal(garmentsRes.status, 200);
    const shirt = garmentsRes.body.find((g) => g.name_en === 'Shirt');
    assert.ok(shirt);

    // Create order ($10 total, $4 deposit) -> must NOT deduct stock yet
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({
        branch_id: tenantA.branchId,
        customer_id: tenantA.customerId,
        garment_type_id: shirt._id,
        fabric_id: tenantA.fabricId,
        estimated_meters: 2,
        total_price_usd: 10,
        labor_cost_usd: 3,
        deposit_usd: 4,
      });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.body.remaining_balance_usd, 6);
    assert.equal(orderRes.body.payment_status, 'partially_paid');
    tenantA.orderId = orderRes.body._id;

    // Verify stock is still 30m before cutting
    let fabList = await request(app)
      .get('/api/fabrics')
      .set('Authorization', `Bearer ${tenantA.token}`);
    assert.equal(fabList.body[0].remaining_meters, 30);

    // Confirm cut (2m) -> stock becomes 28m
    const cutRes = await request(app)
      .post(`/api/orders/${tenantA.orderId}/confirm-cut`)
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ confirmed_used_meters: 2 });
    assert.equal(cutRes.status, 200);
    assert.equal(cutRes.body.is_cut_confirmed, true);
    assert.equal(cutRes.body.fabric_cost_usd, 2);

    fabList = await request(app)
      .get('/api/fabrics')
      .set('Authorization', `Bearer ${tenantA.token}`);
    assert.equal(fabList.body[0].remaining_meters, 28);

    // Direct fabric sale by the meter (3m) -> stock becomes 25m
    const saleRes = await request(app)
      .post('/api/fabric-sales')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({
        fabric_id: tenantA.fabricId,
        meters_sold: 3,
      });
    assert.equal(saleRes.status, 201);
    assert.equal(saleRes.body.total_amount_usd, 6);
    assert.equal(saleRes.body.profit_usd, 3);

    fabList = await request(app)
      .get('/api/fabrics')
      .set('Authorization', `Bearer ${tenantA.token}`);
    assert.equal(fabList.body[0].remaining_meters, 25);

    // Attempt sale > remaining stock (30m > 25m) -> rejected
    const badSale = await request(app)
      .post('/api/fabric-sales')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({
        fabric_id: tenantA.fabricId,
        meters_sold: 30,
      });
    assert.equal(badSale.status, 400);
  });

  it('Handles multiple partial payments and rejects overpayment', async () => {
    const pay2 = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ order_id: tenantA.orderId, amount_usd: 3 });
    assert.equal(pay2.status, 201);
    assert.equal(pay2.body.order.total_paid_usd, 7);
    assert.equal(pay2.body.order.remaining_balance_usd, 3);
    assert.equal(pay2.body.order.payment_status, 'partially_paid');

    // Overpayment check ($5 > $3)
    const overPay = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ order_id: tenantA.orderId, amount_usd: 5 });
    assert.equal(overPay.status, 400);

    const pay3 = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ order_id: tenantA.orderId, amount_usd: 3 });
    assert.equal(pay3.status, 201);
    assert.equal(pay3.body.order.total_paid_usd, 10);
    assert.equal(pay3.body.order.remaining_balance_usd, 0);
    assert.equal(pay3.body.order.payment_status, 'paid');
  });

  it('Enforces read-only access when shop is suspended and restores write access after reactivation', async () => {
    // Suspend Tenant A
    const suspendRes = await request(app)
      .patch(`/api/super-admin/tenants/${tenantA.id}/status`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ status: 'suspended' });
    assert.equal(suspendRes.status, 200);
    assert.equal(suspendRes.body.status, 'suspended');

    // Login & GET still work
    const loginSuspended = await request(app)
      .post('/api/auth/login')
      .send({ username: 'ownera', password: 'Password1!' });
    assert.equal(loginSuspended.status, 200);
    assert.equal(loginSuspended.body.is_subscription_active, false);

    const readRes = await request(app)
      .get('/api/customers')
      .set('Authorization', `Bearer ${tenantA.token}`);
    assert.equal(readRes.status, 200);

    // Write operations are blocked
    const writeBlocked = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ name: 'Blocked Customer', phone: '999' });
    assert.equal(writeBlocked.status, 403);
    assert.equal(writeBlocked.body.code, 'SUBSCRIPTION_EXPIRED');

    // Super Admin reactivates shop
    const reactivateRes = await request(app)
      .patch(`/api/super-admin/tenants/${tenantA.id}/status`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ status: 'active' });
    assert.equal(reactivateRes.status, 200);
    assert.equal(reactivateRes.body.status, 'active');

    // Write access is restored
    const writeAllowed = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ name: 'Restored Customer', phone: '888' });
    assert.equal(writeAllowed.status, 201);
  });

  it('Only shop_owner can choose/update theme; staff cannot choose theme', async () => {
    // 1. Staff (tailor) attempts to change theme -> 403 Forbidden
    const tailorUser = await User.create({
      tenant_id: tenantA.id,
      name: 'Tailor Staff',
      username: 'tailor_test',
      password_hash: await User.hashPassword('Pass123!'),
      role: 'tailor',
    });
    const tailorLogin = await request(app)
      .post('/api/auth/login')
      .send({ username: 'tailor_test', password: 'Pass123!' });
    assert.equal(tailorLogin.status, 200);

    const staffThemeRes = await request(app)
      .patch('/api/branches/theme')
      .set('Authorization', `Bearer ${tailorLogin.body.token}`)
      .send({ theme: 'sunset_amber' });
    assert.equal(staffThemeRes.status, 403);

    // 2. Shop owner changes theme -> 200 OK
    const ownerThemeRes = await request(app)
      .patch('/api/branches/theme')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ theme: 'royal_navy' });
    assert.equal(ownerThemeRes.status, 200);
    assert.equal(ownerThemeRes.body.theme, 'royal_navy');

    // 3. Invalid theme rejected -> 400 Bad Request
    const badThemeRes = await request(app)
      .patch('/api/branches/theme')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ theme: 'invalid_theme_name' });
    assert.equal(badThemeRes.status, 400);
  });

  it('Shop owner can switch labor_billing_mode between per_garment and monthly_salary', async () => {
    const modeRes = await request(app)
      .patch('/api/branches/labor-mode')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ labor_billing_mode: 'monthly_salary' });
    assert.equal(modeRes.status, 200);
    assert.equal(modeRes.body.labor_billing_mode, 'monthly_salary');

    const gList = await request(app)
      .get('/api/garment-types')
      .set('Authorization', `Bearer ${tenantA.token}`);
    assert.equal(gList.status, 200);
    const garmentId = gList.body[0]._id;

    // Create order in monthly_salary mode -> labor_cost_usd must be 0
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({
        branch_id: tenantA.branchId,
        customer_id: tenantA.customerId,
        garment_type_id: garmentId,
        total_price_usd: 25,
        labor_cost_usd: 6,
      });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.body.labor_cost_usd, 0);

    // Switch back to per_garment
    const backRes = await request(app)
      .patch('/api/branches/labor-mode')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({ labor_billing_mode: 'per_garment' });
    assert.equal(backRes.status, 200);
    assert.equal(backRes.body.labor_billing_mode, 'per_garment');
  });

  it('Shop owner reports problem to Super Admin, Super Admin records billing, resolves problem, and reads platform report', async () => {
    // 1. Shop Owner submits a problem
    const probRes = await request(app)
      .post('/api/support/problems')
      .set('Authorization', `Bearer ${tenantA.token}`)
      .send({
        title: 'Printer layout issue',
        category: 'technical',
        priority: 'high',
        description: 'Receipt margins look narrow on A4.',
      });
    assert.equal(probRes.status, 201);
    assert.equal(probRes.body.status, 'open');

    // 2. Super Admin sees it in /problems and /notifications/summary
    const summaryRes = await request(app)
      .get('/api/super-admin/notifications/summary')
      .set('Authorization', `Bearer ${superToken}`);
    assert.equal(summaryRes.status, 200);
    assert.equal(summaryRes.body.unresolved_problems_count, 1);

    const listProbRes = await request(app)
      .get('/api/super-admin/problems')
      .set('Authorization', `Bearer ${superToken}`);
    assert.equal(listProbRes.status, 200);
    assert.equal(listProbRes.body.length, 1);

    // 3. Super Admin resolves the problem with an admin_note
    const resolveRes = await request(app)
      .patch(`/api/super-admin/problems/${probRes.body._id}`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ status: 'resolved', admin_note: 'Fixed in latest update.' });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.status, 'resolved');

    // Shop Owner sees the updated status & note
    const ownerProbs = await request(app)
      .get('/api/support/problems')
      .set('Authorization', `Bearer ${tenantA.token}`);
    assert.equal(ownerProbs.status, 200);
    assert.equal(ownerProbs.body[0].status, 'resolved');
    assert.equal(ownerProbs.body[0].admin_note, 'Fixed in latest update.');

    // 4. Auto-generate unpaid billing for a new month, notify owner, then mark paid
    const monthBillingRes = await request(app)
      .get('/api/super-admin/billing?month=2026-12')
      .set('Authorization', `Bearer ${superToken}`);
    assert.equal(monthBillingRes.status, 200);
    assert.equal(monthBillingRes.body.length, 2);
    assert.equal(monthBillingRes.body[0].status, 'unpaid');

    const tenantABilling = monthBillingRes.body.find(
      (b) => b.tenant_id._id.toString() === tenantA.id
    );
    assert.ok(tenantABilling);

    // Super Admin notifies Tenant A about unpaid 2026-12
    const notifyRes = await request(app)
      .post(`/api/super-admin/billing/${tenantABilling._id}/notify`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ amount_usd: 35, notify_message: 'Fadlan bixi bisha 2026-12' });
    assert.equal(notifyRes.status, 200);
    assert.equal(notifyRes.body.notified, true);

    // Shop Owner sees the unpaid billing notice inside their app
    const ownerNoticeRes = await request(app)
      .get('/api/support/billing-notices')
      .set('Authorization', `Bearer ${tenantA.token}`);
    assert.equal(ownerNoticeRes.status, 200);
    assert.equal(ownerNoticeRes.body.length, 1);
    assert.equal(ownerNoticeRes.body[0].billing_period, '2026-12');

    // Super Admin marks Tenant A as paid
    const payRes = await request(app)
      .patch(`/api/super-admin/billing/${tenantABilling._id}/pay`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ amount_usd: 35, payment_method: 'EVC Plus', reference: 'EVC-7788' });
    assert.equal(payRes.status, 200);
    assert.equal(payRes.body.status, 'paid');
    assert.equal(payRes.body.amount_usd, 35);

    // Shop Owner no longer sees the unpaid notice
    const clearedNoticeRes = await request(app)
      .get('/api/support/billing-notices')
      .set('Authorization', `Bearer ${tenantA.token}`);
    assert.equal(clearedNoticeRes.status, 200);
    assert.equal(clearedNoticeRes.body.length, 0);

    // 5. Super Admin reads comprehensive platform report with paid_months & unpaid_months
    const reportRes = await request(app)
      .get('/api/super-admin/reports')
      .set('Authorization', `Bearer ${superToken}`);
    assert.equal(reportRes.status, 200);
    assert.equal(reportRes.body.summary.total_shops, 2);
    assert.equal(reportRes.body.summary.total_billing_collected_usd, 35);
    assert.equal(reportRes.body.summary.resolved_problems, 1);
    const shopAReport = reportRes.body.shops.find((s) => s._id.toString() === tenantA.id);
    assert.equal(shopAReport.paid_months.length, 1);
    assert.equal(shopAReport.paid_months[0].billing_period, '2026-12');
    assert.ok(shopAReport.unpaid_months.length >= 1);
  });
});

