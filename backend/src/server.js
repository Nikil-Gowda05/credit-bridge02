require('dotenv').config();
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
app.listen(PORT, () => {
  console.log(`CreditBridge API server listening on http://localhost:${PORT}`);
});
