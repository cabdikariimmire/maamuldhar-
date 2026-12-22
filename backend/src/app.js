const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const authRoutes = require('./routes/auth');
const superAdminRoutes = require('./routes/superAdmin');
const branchRoutes = require('./routes/branches');
const userRoutes = require('./routes/users');
const customerRoutes = require('./routes/customers');
const garmentTypeRoutes = require('./routes/garmentTypes');
const measurementRoutes = require('./routes/measurements');
const fabricRoutes = require('./routes/fabrics');
const fabricSaleRoutes = require('./routes/fabricSales');
const orderRoutes = require('./routes/orders');
const paymentRoutes = require('./routes/payments');
const debtRoutes = require('./routes/debts');
const expenseRoutes = require('./routes/expenses');
const reportRoutes = require('./routes/reports');
const supportRoutes = require('./routes/support');

function createApp() {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors());
  app.use(express.json({ limit: '15mb' }));
  app.use('/images', express.static(path.resolve(__dirname, '../../frontend/public/images')));
  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'tailor-saas-backend', version: '1.1.0' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/super-admin', superAdminRoutes);
  app.use('/api/branches', branchRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/customers', customerRoutes);
  app.use('/api/garment-types', garmentTypeRoutes);
  app.use('/api/measurements', measurementRoutes);
  app.use('/api/fabrics', fabricRoutes);
  app.use('/api/fabric-sales', fabricSaleRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/debts', debtRoutes);
  app.use('/api/expenses', expenseRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/support', supportRoutes);

  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status >= 500 && process.env.NODE_ENV !== 'test') {
      console.error(err);
    }
    res.status(status).json({
      message: err.message || 'Internal server error',
    });
  });

  return app;
}

module.exports = { createApp };

