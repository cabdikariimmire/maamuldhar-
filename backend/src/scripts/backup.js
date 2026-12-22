require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');

const BACKUPS_ROOT = path.join(__dirname, '../../backups');
const MAX_BACKUPS_TO_KEEP = 14;

async function runBackup() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tailor_saas';

  await connectDB(uri);
  const db = mongoose.connection.db;

  const now = new Date();
  const stamp = now
    .toISOString()
    .replace(/[:.]/g, '-')
    .replace('T', '_')
    .slice(0, 19);
  const outDir = path.join(BACKUPS_ROOT, `backup-${stamp}`);
  fs.mkdirSync(outDir, { recursive: true });

  const collections = await db.listCollections().toArray();
  let totalDocs = 0;

  for (const col of collections) {
    const docs = await db.collection(col.name).find({}).toArray();
    totalDocs += docs.length;
    fs.writeFileSync(
      path.join(outDir, `${col.name}.json`),
      JSON.stringify(docs, null, 2),
      'utf8'
    );
  }

  fs.writeFileSync(
    path.join(outDir, '_manifest.json'),
    JSON.stringify(
      {
        created_at: now.toISOString(),
        collections: collections.map((c) => c.name),
        total_documents: totalDocs,
      },
      null,
      2
    ),
    'utf8'
  );

  // Retain only the newest MAX_BACKUPS_TO_KEEP backup folders
  const entries = fs
    .readdirSync(BACKUPS_ROOT, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name.startsWith('backup-'))
    .map((e) => e.name)
    .sort()
    .reverse();

  for (const oldDir of entries.slice(MAX_BACKUPS_TO_KEEP)) {
    fs.rmSync(path.join(BACKUPS_ROOT, oldDir), { recursive: true, force: true });
  }

  console.log(`[Backup] Saved ${totalDocs} documents across ${collections.length} collections to ${outDir}`);
  await mongoose.disconnect();
}

runBackup().catch((err) => {
  console.error('[Backup] Failed:', err.message);
  process.exit(1);
});
