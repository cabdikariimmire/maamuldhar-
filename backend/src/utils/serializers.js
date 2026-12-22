const { fromDecimal } = require('./decimal');

function serializeFabric(doc) {
  if (!doc) return null;
  const d = doc.toObject ? doc.toObject() : doc;
  const remaining = fromDecimal(d.remaining_meters, 2);
  const threshold = fromDecimal(d.low_stock_threshold, 2);
  const totalMeters = fromDecimal(d.total_meters_received, 2);
  const totalCost = fromDecimal(d.total_purchase_cost_usd, 2);
  const totalSelling = fromDecimal(d.total_selling_value_usd, 2);
  return {
    ...d,
    total_meters_received: totalMeters,
    remaining_meters: remaining,
    total_purchase_cost_usd: totalCost,
    total_selling_value_usd: totalSelling,
    cost_per_meter_usd: fromDecimal(d.cost_per_meter_usd, 2),
    selling_price_per_meter_usd: fromDecimal(d.selling_price_per_meter_usd, 2),
    expected_profit_per_meter_usd: fromDecimal(d.expected_profit_per_meter_usd, 2),
    expected_total_profit_usd: Number((totalSelling - totalCost).toFixed(2)),
    low_stock_threshold: threshold,
    is_low_stock: remaining <= threshold,
  };
}

function serializeOrder(doc) {
  if (!doc) return null;
  const d = doc.toObject ? doc.toObject() : doc;
  const measurementSnapshot =
    d.measurement_snapshot instanceof Map
      ? Object.fromEntries(d.measurement_snapshot)
      : d.measurement_snapshot || {};
  const totalPrice = fromDecimal(d.total_price_usd, 2);
  const fabricCost = fromDecimal(d.fabric_cost_usd, 2);
  const laborCost = fromDecimal(d.labor_cost_usd, 2);
  const otherCost = fromDecimal(d.other_direct_cost_usd, 2);
  return {
    ...d,
    measurement_snapshot: measurementSnapshot,
    estimated_meters: fromDecimal(d.estimated_meters, 2),
    confirmed_used_meters: fromDecimal(d.confirmed_used_meters, 2),
    total_price_usd: totalPrice,
    fabric_cost_usd: fabricCost,
    labor_cost_usd: laborCost,
    other_direct_cost_usd: otherCost,
    total_paid_usd: fromDecimal(d.total_paid_usd, 2),
    remaining_balance_usd: fromDecimal(d.remaining_balance_usd, 2),
    net_profit_usd: Number((totalPrice - fabricCost - laborCost - otherCost).toFixed(2)),
  };
}

function serializePayment(doc) {
  if (!doc) return null;
  const d = doc.toObject ? doc.toObject() : doc;
  return {
    ...d,
    amount_usd: fromDecimal(d.amount_usd, 2),
  };
}

function serializeExpense(doc) {
  if (!doc) return null;
  const d = doc.toObject ? doc.toObject() : doc;
  return {
    ...d,
    amount_usd: fromDecimal(d.amount_usd, 2),
  };
}

function serializeFabricSale(doc) {
  if (!doc) return null;
  const d = doc.toObject ? doc.toObject() : doc;
  const totalAmount = fromDecimal(d.total_amount_usd, 2);
  return {
    ...d,
    meters_sold: fromDecimal(d.meters_sold, 2),
    price_per_meter_usd: fromDecimal(d.price_per_meter_usd, 2),
    cost_per_meter_usd: fromDecimal(d.cost_per_meter_usd, 2),
    total_amount_usd: totalAmount,
    total_cost_usd: fromDecimal(d.total_cost_usd, 2),
    profit_usd: fromDecimal(d.profit_usd, 2),
    total_paid_usd: d.total_paid_usd !== undefined && d.total_paid_usd !== null ? fromDecimal(d.total_paid_usd, 2) : totalAmount,
    remaining_balance_usd: fromDecimal(d.remaining_balance_usd, 2),
  };
}

function serializeStockMovement(doc) {
  if (!doc) return null;
  const d = doc.toObject ? doc.toObject() : doc;
  return {
    ...d,
    meters_delta: fromDecimal(d.meters_delta, 2),
    previous_stock: fromDecimal(d.previous_stock, 2),
    new_stock: fromDecimal(d.new_stock, 2),
  };
}

module.exports = {
  serializeFabric,
  serializeOrder,
  serializePayment,
  serializeExpense,
  serializeFabricSale,
  serializeStockMovement,
};

