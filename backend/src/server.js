const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// On Vercel (serverless), the only writable directory is /tmp, and the
// database does not persist between instances. Point SQLite there so the
// backend can start at all; the demo account is re-seeded on cold start.
// For persistent data, deploy on Render instead (see render.yaml).
if (process.env.VERCEL === '1' && !process.env.DB_PATH) {
  process.env.DB_PATH = '/tmp/creditbridge.db';
}

const { getDb } = require('./db/database');
const { seedDemoAccount } = require('./db/seed');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 5000;

// Initialize database and ensure demo account exists for judges
const db = getDb();
const existingDemo = db.prepare('SELECT id FROM users WHERE email = ?').get('raju@creditbridge.demo');
if (!existingDemo) {
  const res = seedDemoAccount(db);
  console.log(`Initialized demo account raju@creditbridge.demo with ${res.transactionCount} fictional transactions.`);
}

const app = createApp();

// Vercel's Express service runs this file as a serverless function: it
// imports the app instead of listening on a port. Everywhere else
// (local dev, Render), start the long-lived server as before.
if (process.env.VERCEL !== '1') {
  const hasBuiltFrontend = fs.existsSync(path.resolve(__dirname, '../../frontend/dist/index.html'));
  app.listen(PORT, () => {
    console.log(`CreditBridge server listening on http://localhost:${PORT}`);
    if (hasBuiltFrontend) {
      console.log(`Unified mode active: serving frontend & API from http://localhost:${PORT}`);
    }
  });
}

module.exports = app;
