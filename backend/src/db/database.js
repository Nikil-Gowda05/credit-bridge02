const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

let dbInstance = null;

function ensureDirectory(filePath) {
  if (filePath === ':memory:') return;
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function initializeSchema(db) {
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS businesses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      business_name TEXT NOT NULL,
      business_type TEXT NOT NULL,
      location TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      business_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL CHECK (amount > 0),
      transaction_type TEXT NOT NULL CHECK (transaction_type IN ('income', 'expense', 'transfer')),
      category TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'Manual Entry',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_user_date
      ON transactions(user_id, date);

    CREATE INDEX IF NOT EXISTS idx_transactions_user_category
      ON transactions(user_id, category);

    CREATE TABLE IF NOT EXISTS consent (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      consent_status TEXT NOT NULL DEFAULT 'pending' CHECK (consent_status IN ('pending', 'accepted', 'revoked')),
      consent_date TEXT,
      revoked_at TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS imports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      file_name TEXT NOT NULL,
      source TEXT NOT NULL,
      import_date TEXT NOT NULL DEFAULT (datetime('now')),
      total_records INTEGER NOT NULL DEFAULT 0,
      successful_records INTEGER NOT NULL DEFAULT 0,
      failed_records INTEGER NOT NULL DEFAULT 0,
      date_range_start TEXT,
      date_range_end TEXT,
      warnings TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
}

function createDatabase(dbPath) {
  const rawPath = dbPath || process.env.DB_PATH || path.join(__dirname, '../../data/creditbridge.db');
  const resolved =
    rawPath === ':memory:'
      ? ':memory:'
      : path.isAbsolute(rawPath)
      ? rawPath
      : path.resolve(__dirname, '../..', rawPath);
  ensureDirectory(resolved);
  const db = new DatabaseSync(resolved);
  initializeSchema(db);
  return db;
}

function getDb() {
  if (!dbInstance) {
    dbInstance = createDatabase();
  }
  return dbInstance;
}

function setDb(db) {
  dbInstance = db;
}

function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  createDatabase,
  initializeSchema,
  getDb,
  setDb,
  closeDb,
};
