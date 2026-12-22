const mongoose = require('mongoose');

/**
 * Converts a number, string, or Decimal128 into a Mongoose Decimal128.
 */
function toDecimal(val, defaultValue = 0) {
  if (val === undefined || val === null || val === '') {
    return mongoose.Types.Decimal128.fromString(Number(defaultValue).toFixed(4));
  }
  if (val instanceof mongoose.Types.Decimal128) {
    return val;
  }
  const num = Number(val);
  if (Number.isNaN(num)) {
    throw new Error(`Invalid numeric value: ${val}`);
  }
  return mongoose.Types.Decimal128.fromString(num.toFixed(4));
}

/**
 * Converts a Decimal128 (or numeric value) to a plain JS number rounded to `places`.
 */
function fromDecimal(val, places = 2) {
  if (val === undefined || val === null) return 0;
  const num = Number(val.toString());
  if (Number.isNaN(num)) return 0;
  const factor = Math.pow(10, places);
  return Math.round((num + Number.EPSILON) * factor) / factor;
}

/**
 * Exact integer-scaled arithmetic (scale 10000) to avoid floating-point drift.
 */
function roundTo(val, places = 2) {
  const num = Number(val || 0);
  const factor = Math.pow(10, places);
  return Math.round((num + Number.EPSILON) * factor) / factor;
}

function addDec(a, b, places = 4) {
  const scale = Math.pow(10, places);
  return roundTo((Math.round(fromDecimal(a, places) * scale) + Math.round(fromDecimal(b, places) * scale)) / scale, places);
}

function subDec(a, b, places = 4) {
  const scale = Math.pow(10, places);
  return roundTo((Math.round(fromDecimal(a, places) * scale) - Math.round(fromDecimal(b, places) * scale)) / scale, places);
}

function mulDec(a, b, places = 4) {
  return roundTo(fromDecimal(a, 4) * fromDecimal(b, 4), places);
}

function divDec(a, b, places = 4) {
  const divisor = fromDecimal(b, 4);
  if (divisor === 0) return 0;
  return roundTo(fromDecimal(a, 4) / divisor, places);
}

module.exports = {
  toDecimal,
  fromDecimal,
  roundTo,
  addDec,
  subDec,
  mulDec,
  divDec,
};

