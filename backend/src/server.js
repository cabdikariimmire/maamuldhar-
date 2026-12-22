require('dotenv').config();
const { createApp } = require('./app');
const { connectDB } = require('./config/db');
const { seedDatabase } = require('./seed/seed');
const User = require('./models/User');
const whatsappService = require('./services/whatsapp');
const { startDueNotifier } = require('./services/dueNotifier');

const PORT = process.env.PORT || 5000;

function checkSecurityConfig() {
  const secret = process.env.JWT_SECRET || '';
  const isWeak =
    !secret ||
    secret.length < 24 ||
    secret.includes('change_this_to_a_strong_secret');
  if (isWeak) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'Refusing to start in production with a weak or default JWT_SECRET. Set a strong 32+ char JWT_SECRET in .env.'
      );
    }
    console.warn(
      '[Security Warning] JWT_SECRET is weak or default. Set a strong 32+ character secret in .env before deploying to production.'
    );
  }
}

async function start() {
  checkSecurityConfig();
  let uri = process.env.MONGODB_URI;

  if (process.env.USE_MEMORY_DB === 'true') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
    console.log('Running with in-memory MongoDB:', uri);
  }

  await connectDB(uri);
  console.log('MongoDB connected');

  const userCount = await User.countDocuments();
  if (userCount === 0 || process.env.USE_MEMORY_DB === 'true' || process.env.AUTO_SEED === 'true') {
    await seedDatabase();
  }

  const app = createApp();
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tailor SaaS API listening on http://0.0.0.0:${PORT}`);
    whatsappService.restoreSessionIfExists();
    startDueNotifier();
  });
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
}

process.on('unhandledRejection', (reason) => {
  console.error('[Process] Unhandled Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[Process] Uncaught Exception:', err);
});

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

