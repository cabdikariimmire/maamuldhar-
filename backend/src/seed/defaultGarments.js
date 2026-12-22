const GarmentType = require('../models/GarmentType');
const { toDecimal } = require('../utils/decimal');

const DEFAULT_GARMENTS = [
  {
    name_en: 'Shirt',
    name_so: 'Shaati',
    default_consumption_meters: 2.0, // 2 yards (standard minimum estimate, editable by admin)
    default_labor_cost_usd: 4.0,
    default_price_usd: 15.0,
    measurement_fields: [
      { key: 'shoulder', label_en: 'Shoulder', label_so: 'Garabka', unit: 'in' },
      { key: 'sleeve', label_en: 'Sleeve', label_so: 'Gacanta', unit: 'in' },
      { key: 'width', label_en: 'Width', label_so: 'Balaca', unit: 'in' },
      { key: 'length', label_en: 'Length', label_so: 'Dhererka', unit: 'in' },
      { key: 'collar', label_en: 'Collar', label_so: 'Kuleetiga', unit: 'in' },
      { key: 'cuff', label_en: 'Cuff', label_so: 'Afka Gacanta', unit: 'in' },
    ],
  },
  {
    name_en: 'Trousers',
    name_so: 'Surwaal',
    default_consumption_meters: 2.0, // 2 yards (editable by admin)
    default_labor_cost_usd: 3.5,
    default_price_usd: 14.0,
    measurement_fields: [
      { key: 'waist', label_en: 'Waist', label_so: 'Dhexda', unit: 'in' },
      { key: 'length', label_en: 'Length', label_so: 'Dhererka', unit: 'in' },
      { key: 'width', label_en: 'Hip / Width', label_so: 'Balaca', unit: 'in' },
      { key: 'thigh', label_en: 'Thigh', label_so: 'Cajarka', unit: 'in' },
      { key: 'tube', label_en: 'Leg Tube', label_so: 'Tubada', unit: 'in' },
      { key: 'crotch', label_en: 'Rise / Crotch', label_so: 'Kabaalaha', unit: 'in' },
    ],
  },
  {
    name_en: 'Suit',
    name_so: 'Suud',
    default_consumption_meters: 3.0, // 3 yards (standard max estimate, editable by admin)
    default_labor_cost_usd: 15.0,
    default_price_usd: 60.0,
    measurement_fields: [
      { key: 'shoulder', label_en: 'Shoulder', label_so: 'Garabka', unit: 'in' },
      { key: 'sleeve', label_en: 'Sleeve', label_so: 'Gacanta', unit: 'in' },
      { key: 'width', label_en: 'Width', label_so: 'Balaca', unit: 'in' },
      { key: 'jacket_length', label_en: 'Jacket Length', label_so: 'Dhererka Koodhka', unit: 'in' },
      { key: 'waist', label_en: 'Waist', label_so: 'Dhexda', unit: 'in' },
      { key: 'trouser_length', label_en: 'Trouser Length', label_so: 'Dhererka Surwaalka', unit: 'in' },
    ],
  },
  {
    name_en: 'Khamiis',
    name_so: 'Qamiis',
    default_consumption_meters: 3.0, // 3 yards (standard max estimate, editable by admin)
    default_labor_cost_usd: 6.0,
    default_price_usd: 25.0,
    measurement_fields: [
      { key: 'shoulder', label_en: 'Shoulder', label_so: 'Garabka', unit: 'in' },
      { key: 'sleeve', label_en: 'Sleeve', label_so: 'Gacanta', unit: 'in' },
      { key: 'width', label_en: 'Width', label_so: 'Balaca', unit: 'in' },
      { key: 'length', label_en: 'Length', label_so: 'Dhererka', unit: 'in' },
      { key: 'collar', label_en: 'Collar', label_so: 'Kuleetiga', unit: 'in' },
    ],
  },
];

async function seedDefaultGarmentsForTenant(tenantId) {
  const docs = DEFAULT_GARMENTS.map((g) => ({
    tenant_id: tenantId,
    name_en: g.name_en,
    name_so: g.name_so,
    default_consumption_meters: toDecimal(g.default_consumption_meters),
    default_labor_cost_usd: toDecimal(g.default_labor_cost_usd),
    default_price_usd: toDecimal(g.default_price_usd),
    measurement_fields: g.measurement_fields,
  }));
  await GarmentType.insertMany(docs);
}

async function syncDefaultGarmentsForTenant(tenantId) {
  for (const g of DEFAULT_GARMENTS) {
    await GarmentType.findOneAndUpdate(
      { tenant_id: tenantId, name_en: g.name_en },
      {
        $set: {
          name_so: g.name_so,
          default_consumption_meters: toDecimal(g.default_consumption_meters),
          measurement_fields: g.measurement_fields,
          is_active: true,
        },
        $setOnInsert: {
          default_labor_cost_usd: toDecimal(g.default_labor_cost_usd),
          default_price_usd: toDecimal(g.default_price_usd),
        },
      },
      { upsert: true }
    );
  }
}

module.exports = { DEFAULT_GARMENTS, seedDefaultGarmentsForTenant, syncDefaultGarmentsForTenant };
