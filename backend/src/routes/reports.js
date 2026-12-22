const express = require('express');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Fabric = require('../models/Fabric');
const FabricSale = require('../models/FabricSale');
const Expense = require('../models/Expense');
const {
  authenticate,
  requireTenantContext,
  resolveBranchFilter,
} = require('../middleware/auth');
const { fromDecimal } = require('../utils/decimal');
const {
  serializeFabric,
  serializeOrder,
  serializeExpense,
  serializeFabricSale,
} = require('../utils/serializers');

const router = express.Router();

router.use(authenticate, requireTenantContext);

function parseLocalYmd(str, endOfDay = false) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || '').trim());
  if (!m) {
    const d = new Date(str);
    if (Number.isNaN(d.getTime())) return null;
    if (endOfDay) d.setHours(23, 59, 59, 999);
    else d.setHours(0, 0, 0, 0);
    return d;
  }
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  return endOfDay
    ? new Date(year, month, day, 23, 59, 59, 999)
    : new Date(year, month, day, 0, 0, 0, 0);
}

function buildDateFilter(fromStr, toStr) {
  const dateFilter = {};
  if (fromStr) {
    const fromDate = parseLocalYmd(fromStr, false);
    if (fromDate) dateFilter.$gte = fromDate;
  }
  if (toStr) {
    const toDate = parseLocalYmd(toStr, true);
    if (toDate) dateFilter.$lte = toDate;
  }
  return {
    dateFilter,
    hasDate: Boolean(dateFilter.$gte || dateFilter.$lte),
  };
}

router.get('/dashboard', async (req, res, next) => {
  try {
    const branchId = await resolveBranchFilter(req, req.query.branch_id);
    const tenantId = req.user.tenant_id;
    const { dateFilter, hasDate } = buildDateFilter(req.query.from, req.query.to);

    const branchScope = { tenant_id: tenantId };
    if (branchId) branchScope.branch_id = branchId;

    const orderScope = { ...branchScope };
    if (req.user.role === 'tailor') {
      orderScope.assigned_tailor_id = req.user._id;
    }

    const customerQuery = { tenant_id: tenantId };
    const paymentQuery = { ...branchScope };
    const saleQuery = { ...branchScope };
    const expenseQuery = { ...branchScope };

    if (hasDate) {
      customerQuery.created_at = dateFilter;
      orderScope.created_at = dateFilter;
      paymentQuery.created_at = dateFilter;
      saleQuery.created_at = dateFilter;
      expenseQuery.expense_date = dateFilter;
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [customersCount, orders, fabrics, payments, fabricSales, expenses] =
      await Promise.all([
        Customer.countDocuments(customerQuery),
        Order.find(orderScope).lean(),
        Fabric.find({ ...branchScope, is_active: true }).lean(),
        Payment.find(paymentQuery).lean(),
        FabricSale.find(saleQuery).lean(),
        Expense.find(expenseQuery).lean(),
      ]);

    const newOrders = orders.filter((o) => o.status === 'pending' || o.status === 'assigned').length;
    const inProgressOrders = orders.filter((o) => o.status === 'in_progress').length;
    const readyOrders = orders.filter((o) => o.status === 'ready').length;
    const outstandingBalances = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + fromDecimal(o.remaining_balance_usd, 2), 0);

    const paymentsTotal =
      payments.reduce((sum, p) => sum + fromDecimal(p.amount_usd, 2), 0) +
      fabricSales.reduce(
        (sum, s) =>
          sum +
          fromDecimal(
            s.total_paid_usd !== undefined && s.total_paid_usd !== null
              ? s.total_paid_usd
              : s.total_amount_usd,
            2
          ),
        0
      );

    const serializedFabrics = fabrics.map(serializeFabric);
    const lowStockFabrics = serializedFabrics.filter((f) => f.is_low_stock);
    const totalMetersInStock = serializedFabrics.reduce((s, f) => s + f.remaining_meters, 0);

    const totalExpenses = expenses.reduce((s, e) => s + fromDecimal(e.amount_usd, 2), 0);

    const completedTotal = orders.filter(
      (o) => o.status === 'ready' || o.status === 'delivered'
    ).length;
    const completedToday = hasDate
      ? completedTotal
      : orders.filter(
          (o) =>
            (o.status === 'ready' || o.status === 'delivered') &&
            new Date(o.updated_at) >= startOfToday
        ).length;
    const totalHandled = orders.filter((o) => o.status !== 'cancelled').length;

    const roundedPayments = Number(paymentsTotal.toFixed(2));

    res.json({
      customers_count: customersCount,
      new_orders: newOrders,
      in_progress_orders: inProgressOrders,
      ready_orders: readyOrders,
      payments_received_today_usd: roundedPayments,
      payments_received_period_usd: roundedPayments,
      outstanding_balances_usd: Number(outstandingBalances.toFixed(2)),
      fabrics_count: serializedFabrics.length,
      total_meters_in_stock: Number(totalMetersInStock.toFixed(2)),
      low_stock_alerts: lowStockFabrics,
      total_expenses_usd: Number(totalExpenses.toFixed(2)),
      is_subscription_active: req.isSubscriptionActive,
      tailor_stats: {
        completed_today: completedToday,
        assigned_pending: newOrders,
        in_progress: inProgressOrders,
        completed_total: completedTotal,
        total_handled: totalHandled,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/financial', async (req, res, next) => {
  try {
    const branchId = await resolveBranchFilter(req, req.query.branch_id);
    const tenantId = req.user.tenant_id;

    const scope = { tenant_id: tenantId };
    if (branchId) scope.branch_id = branchId;

    const { dateFilter, hasDate } = buildDateFilter(req.query.from, req.query.to);

    const orderQuery = { ...scope, status: { $ne: 'cancelled' } };
    const saleQuery = { ...scope };
    const paymentQuery = { ...scope };
    const expenseQuery = { ...scope };

    if (hasDate) {
      orderQuery.created_at = dateFilter;
      saleQuery.created_at = dateFilter;
      paymentQuery.created_at = dateFilter;
      expenseQuery.expense_date = dateFilter;
    }

    const [orders, fabricSales, payments, expenses, fabrics] = await Promise.all([
      Order.find(orderQuery).populate('assigned_tailor_id', 'name').lean(),
      FabricSale.find(saleQuery).lean(),
      Payment.find(paymentQuery).lean(),
      Expense.find(expenseQuery).lean(),
      Fabric.find({ ...scope, is_active: true }).lean(),
    ]);

    const orderRevenue = orders.reduce((s, o) => s + fromDecimal(o.total_price_usd, 2), 0);
    const orderFabricCost = orders.reduce((s, o) => s + fromDecimal(o.fabric_cost_usd, 2), 0);
    const orderLaborCost = orders.reduce((s, o) => s + fromDecimal(o.labor_cost_usd, 2), 0);
    const orderOtherCost = orders.reduce((s, o) => s + fromDecimal(o.other_direct_cost_usd, 2), 0);
    const orderProfit = orderRevenue - orderFabricCost - orderLaborCost - orderOtherCost;

    const directFabricRevenue = fabricSales.reduce((s, f) => s + fromDecimal(f.total_amount_usd, 2), 0);
    const directFabricCost = fabricSales.reduce((s, f) => s + fromDecimal(f.total_cost_usd, 2), 0);
    const directFabricProfit = fabricSales.reduce((s, f) => s + fromDecimal(f.profit_usd, 2), 0);

    const directFabricCollected = fabricSales.reduce(
      (s, f) =>
        s +
        fromDecimal(
          f.total_paid_usd !== undefined && f.total_paid_usd !== null
            ? f.total_paid_usd
            : f.total_amount_usd,
          2
        ),
      0
    );
    const directFabricReceivable = fabricSales.reduce(
      (s, f) => s + fromDecimal(f.remaining_balance_usd, 2),
      0
    );

    const paymentsCollected = payments.reduce((s, p) => s + fromDecimal(p.amount_usd, 2), 0);
    const outstandingReceivables =
      orders.reduce((s, o) => s + fromDecimal(o.remaining_balance_usd, 2), 0) +
      directFabricReceivable;

    const totalExpenses = expenses.reduce((s, e) => s + fromDecimal(e.amount_usd, 2), 0);
    const netBusinessProfit = orderProfit + directFabricProfit - totalExpenses;

    const inventoryCostValuation = fabrics.reduce(
      (s, f) => s + fromDecimal(f.remaining_meters, 2) * fromDecimal(f.cost_per_meter_usd, 4),
      0
    );
    const inventorySellingValuation = fabrics.reduce(
      (s, f) => s + fromDecimal(f.remaining_meters, 2) * fromDecimal(f.selling_price_per_meter_usd, 4),
      0
    );

    // Tailor performance summary
    const tailorMap = new Map();
    for (const o of orders) {
      if (!o.assigned_tailor_id) continue;
      const tid = o.assigned_tailor_id._id.toString();
      if (!tailorMap.has(tid)) {
        tailorMap.set(tid, {
          tailor_id: tid,
          name: o.assigned_tailor_id.name,
          assigned_orders: 0,
          completed_orders: 0,
          total_order_value_usd: 0,
        });
      }
      const entry = tailorMap.get(tid);
      entry.assigned_orders += 1;
      if (o.status === 'ready' || o.status === 'delivered') entry.completed_orders += 1;
      entry.total_order_value_usd = Number(
        (entry.total_order_value_usd + fromDecimal(o.total_price_usd, 2)).toFixed(2)
      );
    }

    res.json({
      tailoring: {
        orders_count: orders.length,
        revenue_usd: Number(orderRevenue.toFixed(2)),
        fabric_cost_usd: Number(orderFabricCost.toFixed(2)),
        labor_cost_usd: Number(orderLaborCost.toFixed(2)),
        other_direct_cost_usd: Number(orderOtherCost.toFixed(2)),
        profit_usd: Number(orderProfit.toFixed(2)),
      },
      direct_fabric_sales: {
        sales_count: fabricSales.length,
        meters_sold: Number(
          fabricSales.reduce((s, f) => s + fromDecimal(f.meters_sold, 2), 0).toFixed(2)
        ),
        revenue_usd: Number(directFabricRevenue.toFixed(2)),
        cost_usd: Number(directFabricCost.toFixed(2)),
        profit_usd: Number(directFabricProfit.toFixed(2)),
      },
      collections: {
        order_payments_collected_usd: Number(paymentsCollected.toFixed(2)),
        direct_fabric_sales_collected_usd: Number(directFabricCollected.toFixed(2)),
        total_cash_in_usd: Number((paymentsCollected + directFabricCollected).toFixed(2)),
        outstanding_receivables_usd: Number(outstandingReceivables.toFixed(2)),
      },
      expenses_usd: Number(totalExpenses.toFixed(2)),
      net_business_profit_usd: Number(netBusinessProfit.toFixed(2)),
      inventory_valuation: {
        cost_value_usd: Number(inventoryCostValuation.toFixed(2)),
        selling_value_usd: Number(inventorySellingValuation.toFixed(2)),
      },
      tailor_performance: Array.from(tailorMap.values()),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/detailed', async (req, res, next) => {
  try {
    const branchId = await resolveBranchFilter(req, req.query.branch_id);
    const tenantId = req.user.tenant_id;
    const scope = { tenant_id: tenantId };
    if (branchId) scope.branch_id = branchId;

    const { dateFilter, hasDate } = buildDateFilter(req.query.from, req.query.to);

    const orderQuery = { ...scope, status: { $ne: 'cancelled' } };
    const saleQuery = { ...scope };
    const expenseQuery = { ...scope };
    if (hasDate) {
      orderQuery.created_at = dateFilter;
      saleQuery.created_at = dateFilter;
      expenseQuery.expense_date = dateFilter;
    }

    const [orders, fabricSales, fabrics, expenses, customers] = await Promise.all([
      Order.find(orderQuery)
        .populate('customer_id', 'name phone customer_code')
        .populate('assigned_tailor_id', 'name')
        .sort({ created_at: -1 })
        .lean(),
      FabricSale.find(saleQuery)
        .populate('customer_id', 'name phone')
        .sort({ created_at: -1 })
        .lean(),
      Fabric.find({ ...scope, is_active: true }).populate('branch_id', 'name').lean(),
      Expense.find(expenseQuery).populate('branch_id', 'name').sort({ expense_date: -1 }).lean(),
      Customer.find({ tenant_id: tenantId }).lean(),
    ]);

    const serializedOrders = orders.map(serializeOrder);
    const serializedSales = fabricSales.map(serializeFabricSale);
    const serializedFabrics = fabrics.map(serializeFabric);
    const serializedExpenses = expenses.map(serializeExpense);

    // Group expenses by category
    const expCatMap = new Map();
    for (const e of serializedExpenses) {
      expCatMap.set(e.category, Number(((expCatMap.get(e.category) || 0) + e.amount_usd).toFixed(2)));
    }

    // Aggregate customer summary from orders
    const custAgg = new Map();
    for (const c of customers) {
      custAgg.set(c._id.toString(), {
        _id: c._id,
        customer_code: c.customer_code,
        name: c.name,
        phone: c.phone,
        orders_count: 0,
        total_billed_usd: 0,
        total_paid_usd: 0,
        balance_usd: 0,
      });
    }
    for (const o of serializedOrders) {
      const cid = o.customer_id?._id?.toString();
      if (!cid || !custAgg.has(cid)) continue;
      const entry = custAgg.get(cid);
      entry.orders_count += 1;
      entry.total_billed_usd = Number((entry.total_billed_usd + o.total_price_usd).toFixed(2));
      entry.total_paid_usd = Number((entry.total_paid_usd + o.total_paid_usd).toFixed(2));
      entry.balance_usd = Number((entry.balance_usd + o.remaining_balance_usd).toFixed(2));
    }

    // Debts list
    const debts = [];
    for (const o of serializedOrders) {
      if (o.remaining_balance_usd > 0) {
        debts.push({
          _id: o._id,
          type: 'Order',
          reference: o.order_number,
          customer_name: o.customer_id?.name || 'Customer',
          customer_phone: o.customer_id?.phone || '',
          item: o.garment_name_snapshot,
          total_usd: o.total_price_usd,
          paid_usd: o.total_paid_usd,
          remaining_usd: o.remaining_balance_usd,
          due_date: o.debt_due_date,
        });
      }
    }
    for (const s of serializedSales) {
      if (s.remaining_balance_usd > 0) {
        debts.push({
          _id: s._id,
          type: 'Fabric Sale',
          reference: 'Direct Sale',
          customer_name: s.customer_id?.name || s.customer_name_snapshot || 'Walk-in',
          customer_phone: s.customer_id?.phone || '',
          item: `${s.fabric_name_snapshot} (${s.meters_sold}m)`,
          total_usd: s.total_amount_usd,
          paid_usd: s.total_paid_usd,
          remaining_usd: s.remaining_balance_usd,
          due_date: s.debt_due_date,
        });
      }
    }

    res.json({
      orders: serializedOrders,
      fabric_sales: serializedSales,
      fabrics: serializedFabrics,
      expenses: serializedExpenses,
      expenses_by_category: Array.from(expCatMap.entries()).map(([category, amount_usd]) => ({
        category,
        amount_usd,
      })),
      customers_summary: Array.from(custAgg.values()),
      debts,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

