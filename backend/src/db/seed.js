const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const { getDb, closeDb } = require('./database');
const { generateDemoTransactions } = require('../utils/demoData');

const DEMO_EMAIL = 'raju@creditbridge.demo';
const DEMO_PASSWORD = 'DemoPassword123!';

function seedDemoAccount(db) {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(DEMO_EMAIL);
  let userId;
  let businessId;

  if (!existing) {
    const passwordHash = bcrypt.hashSync(DEMO_PASSWORD, 10);
    const userRes = db
      .prepare(
        'INSERT INTO users (full_name, email, phone, password_hash) VALUES (?, ?, ?, ?)'
      )
      .run('Raju Sharma', DEMO_EMAIL, '+91 98765 43210', passwordHash);
    userId = Number(userRes.lastInsertRowid);

    const bizRes = db
      .prepare(
        'INSERT INTO businesses (user_id, business_name, business_type, location) VALUES (?, ?, ?, ?)'
      )
      .run(userId, 'Raju General Stores', 'Retail & Kirana Shop', 'Bengaluru, Karnataka');
    businessId = Number(bizRes.lastInsertRowid);

    db.prepare(
      `INSERT INTO consent (user_id, consent_status, consent_date) VALUES (?, 'accepted', datetime('now'))`
    ).run(userId);
  } else {
    userId = existing.id;
    const biz = db.prepare('SELECT id FROM businesses WHERE user_id = ?').get(userId);
    businessId = biz.id;
    // Reset demo transactions cleanly for repeatable judging
    db.prepare('DELETE FROM transactions WHERE user_id = ? AND is_demo = 1').run(userId);
    db.prepare(
      `UPDATE consent SET consent_status = 'accepted', consent_date = COALESCE(consent_date, datetime('now')), revoked_at = NULL, updated_at = datetime('now') WHERE user_id = ?`
    ).run(userId);
  }

  const demoTx = generateDemoTransactions();
  const insertStmt = db.prepare(
    `INSERT INTO transactions (user_id, business_id, date, description, amount, transaction_type, category, source, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  db.exec('BEGIN');
  try {
    for (const tx of demoTx) {
      insertStmt.run(
        userId,
        businessId,
        tx.date,
        tx.description,
        tx.amount,
        tx.transaction_type,
        tx.category,
        tx.source,
        tx.is_demo
      );
    }

    const dates = demoTx.map((t) => t.date).sort();
    db.prepare(
      `INSERT INTO imports (user_id, file_name, source, total_records, successful_records, failed_records, date_range_start, date_range_end, warnings)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      userId,
      'raju_general_stores_demo_7m.json',
      'Demo Data (Fictional)',
      demoTx.length,
      demoTx.length,
      0,
      dates[0],
      dates[dates.length - 1],
      'Fictional demo transactions generated for hackathon demonstration.'
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return { userId, businessId, transactionCount: demoTx.length };
}

if (require.main === module) {
  const db = getDb();
  const result = seedDemoAccount(db);
  console.log(
    `Seeded demo account (${DEMO_EMAIL} / ${DEMO_PASSWORD}) with ${result.transactionCount} fictional transactions.`
  );
  closeDb();
}

module.exports = {
  seedDemoAccount,
  DEMO_EMAIL,
  DEMO_PASSWORD,
};
