const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { Duplex } = require('node:stream');
const { createDatabase, setDb, closeDb } = require('../src/db/database');
const { createApp } = require('../src/app');
const {
  computeSummary,
  computeMonthlyTrends,
  computeCategoryBreakdown,
} = require('../src/utils/calculations');

class MockSocket extends Duplex {
  constructor() {
    super();
    this.remoteAddress = '127.0.0.1';
    this.encrypted = false;
  }
  _read() {}
  _write(chunk, encoding, callback) {
    callback();
  }
  setTimeout() {}
  destroy() {}
}

function invokeApp(app, { method = 'GET', path = '/', headers = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const socket = new MockSocket();
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = path;
    req.headers = {};
    for (const [k, v] of Object.entries(headers)) {
      req.headers[k.toLowerCase()] = v;
    }

    let payloadBuf = null;
    if (body !== null && body !== undefined) {
      const str = typeof body === 'string' ? body : JSON.stringify(body);
      payloadBuf = Buffer.from(str, 'utf8');
      if (!req.headers['content-type']) {
        req.headers['content-type'] = 'application/json';
      }
      req.headers['content-length'] = String(payloadBuf.length);
    }

    const res = new http.ServerResponse(req);
    const chunks = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = (chunk, encoding, cb) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding || 'utf8'));
      }
      return origWrite(chunk, encoding, cb);
    };

    res.end = (chunk, encoding, cb) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding || 'utf8'));
      }
      const rawBuffer = Buffer.concat(chunks);
      const result = {
        status: res.statusCode,
        headers: res.getHeaders(),
        buffer: rawBuffer,
        text: () => rawBuffer.toString('utf8'),
        json: () => JSON.parse(rawBuffer.toString('utf8')),
      };
      origEnd(chunk, encoding, cb);
      resolve(result);
    };

    res.on('error', reject);
    app.handle(req, res, (err) => {
      if (err) reject(err);
    });

    process.nextTick(() => {
      if (payloadBuf) req.push(payloadBuf);
      req.push(null);
    });
  });
}

let app;
let db;

describe('CreditBridge Backend API & Calculations', () => {
  before(() => {
    db = createDatabase(':memory:');
    setDb(db);
    app = createApp();
  });

  after(() => {
    closeDb();
  });

  describe('Core Financial Calculations Unit Tests', () => {
    it('handles zero denominator safely for recurring expense share', () => {
      const summary = computeSummary([]);
      assert.equal(summary.totalInflows, 0);
      assert.equal(summary.totalOutflows, 0);
      assert.equal(summary.netCashFlow, 0);
      assert.equal(summary.recurringExpenseShare, 0);
    });

    it('excludes transfers from total inflows and total outflows', () => {
      const txs = [
        { id: 1, date: '2026-06-05', description: 'Daily Sales', amount: 10000, transaction_type: 'income', category: 'Sales', source: 'CSV', is_demo: 0 },
        { id: 2, date: '2026-06-06', description: 'Monthly Shop Rent', amount: 2000, transaction_type: 'expense', category: 'Rent', source: 'CSV', is_demo: 0 },
        { id: 3, date: '2026-06-07', description: 'Wholesale Stock', amount: 3000, transaction_type: 'expense', category: 'Supplies', source: 'CSV', is_demo: 0 },
        { id: 4, date: '2026-06-08', description: 'Self Transfer', amount: 50000, transaction_type: 'transfer', category: 'Transfers', source: 'CSV', is_demo: 0 },
      ];

      const summary = computeSummary(txs);
      assert.equal(summary.totalInflows, 10000);
      assert.equal(summary.totalOutflows, 5000);
      assert.equal(summary.netCashFlow, 5000);
      assert.equal(summary.transfersCount, 1);
      assert.equal(summary.transfersTotal, 50000);
      assert.equal(summary.recurringExpensesTotal, 2000);
      assert.equal(summary.recurringExpenseShare, 40);

      const trends = computeMonthlyTrends(txs);
      assert.equal(trends.length, 1);
      assert.equal(trends[0].inflows, 10000);
      assert.equal(trends[0].outflows, 5000);
      assert.equal(trends[0].netCashFlow, 5000);

      const cats = computeCategoryBreakdown(txs);
      assert.equal(cats.length, 2);
      assert.equal(cats[0].category, 'Supplies');
      assert.equal(cats[0].percentage, 60);
    });
  });

  describe('Auth, Access Control, Transactions & Exports Integration Tests', () => {
    let tokenA;
    let tokenB;
    let createdTxId;

    it('registers a user with hashed password and rejects duplicate email', async () => {
      const res = await invokeApp(app, {
        method: 'POST',
        path: '/api/auth/register',
        body: {
          fullName: 'Anita Verma',
          businessName: 'Verma Tailors',
          email: 'anita@example.com',
          phone: '9876500001',
          password: 'SecurePassword123',
          confirmPassword: 'SecurePassword123',
          businessType: 'Tailoring & Apparel',
          businessLocation: 'Pune, Maharashtra',
        },
      });
      assert.equal(res.status, 201);
      const data = res.json();
      assert.ok(data.token);
      assert.equal(data.user.email, 'anita@example.com');
      tokenA = data.token;

      // Verify password is hashed in DB
      const dbUser = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('anita@example.com');
      assert.notEqual(dbUser.password_hash, 'SecurePassword123');
      assert.ok(dbUser.password_hash.startsWith('$2'));

      // Duplicate registration fails with 409
      const dupRes = await invokeApp(app, {
        method: 'POST',
        path: '/api/auth/register',
        body: {
          fullName: 'Anita Duplicate',
          businessName: 'Verma Tailors 2',
          email: 'anita@example.com',
          password: 'SecurePassword123',
          confirmPassword: 'SecurePassword123',
          businessType: 'Retail',
          businessLocation: 'Pune',
        },
      });
      assert.equal(dupRes.status, 409);
    });

    it('blocks unauthorized access to protected routes', async () => {
      const res = await invokeApp(app, {
        method: 'GET',
        path: '/api/dashboard/summary',
      });
      assert.equal(res.status, 401);
    });

    it('requires consent before importing, then allows demo and CSV imports', async () => {
      const blockedImport = await invokeApp(app, {
        method: 'POST',
        path: '/api/transactions/import',
        headers: { Authorization: `Bearer ${tokenA}` },
        body: { mode: 'demo' },
      });
      assert.equal(blockedImport.status, 403);

      const consentRes = await invokeApp(app, {
        method: 'PUT',
        path: '/api/consent',
        headers: { Authorization: `Bearer ${tokenA}` },
        body: { status: 'accepted' },
      });
      assert.equal(consentRes.status, 200);

      const csvPayload = [
        'date,description,amount,transaction_type',
        '2026-07-05,Daily Counter Sales,15000,income',
        '2026-07-06,Shop Rent July,5000,expense',
        '2026-07-08,Self Transfer Savings,4000,transfer',
        '2026-07-08,Self Transfer Savings,4000,transfer',
        'bad-date,Invalid Row,100,expense',
      ].join('\n');

      const importRes = await invokeApp(app, {
        method: 'POST',
        path: '/api/transactions/import',
        headers: { Authorization: `Bearer ${tokenA}` },
        body: { csvText: csvPayload, fileName: 'july.csv' },
      });
      assert.equal(importRes.status, 201);
      const importData = importRes.json();
      assert.equal(importData.summary.successfulImports, 3);
      assert.equal(importData.summary.duplicatesSkipped, 1);
      assert.equal(importData.summary.invalidRecords, 1);
    });

    it('creates, updates category, and isolates transactions per user', async () => {
      const createRes = await invokeApp(app, {
        method: 'POST',
        path: '/api/transactions',
        headers: { Authorization: `Bearer ${tokenA}` },
        body: {
          date: '2026-07-10',
          description: 'Misc Vendor Payment',
          amount: 1200,
          transaction_type: 'expense',
        },
      });
      assert.equal(createRes.status, 201);
      const created = createRes.json();
      assert.equal(created.transaction.category, 'Uncategorized');
      createdTxId = created.transaction.id;

      const updateRes = await invokeApp(app, {
        method: 'PUT',
        path: `/api/transactions/${createdTxId}`,
        headers: { Authorization: `Bearer ${tokenA}` },
        body: { category: 'Supplies' },
      });
      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.json().transaction.category, 'Supplies');

      const regB = await invokeApp(app, {
        method: 'POST',
        path: '/api/auth/register',
        body: {
          fullName: 'Vikram Rao',
          businessName: 'Rao Electronics',
          email: 'vikram@example.com',
          password: 'VikramPassword123',
          confirmPassword: 'VikramPassword123',
          businessType: 'Electronics',
          businessLocation: 'Hyderabad',
        },
      });
      assert.equal(regB.status, 201);
      tokenB = regB.json().token;

      const listB = await invokeApp(app, {
        method: 'GET',
        path: '/api/transactions',
        headers: { Authorization: `Bearer ${tokenB}` },
      });
      assert.equal(listB.json().transactions.length, 0);

      const delB = await invokeApp(app, {
        method: 'DELETE',
        path: `/api/transactions/${createdTxId}`,
        headers: { Authorization: `Bearer ${tokenB}` },
      });
      assert.equal(delB.status, 404);
    });

    it('computes dashboard summary, educational indicator, and generates CSV/PDF exports', async () => {
      const dashRes = await invokeApp(app, {
        method: 'GET',
        path: '/api/dashboard/summary',
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(dashRes.status, 200);
      const dash = dashRes.json();
      assert.equal(dash.summary.totalInflows, 15000);
      assert.equal(dash.summary.totalOutflows, 6200);
      assert.equal(dash.summary.netCashFlow, 8800);

      const indRes = await invokeApp(app, {
        method: 'GET',
        path: '/api/indicator',
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(indRes.status, 200);
      const ind = indRes.json();
      assert.equal(ind.dimensions.length, 4);
      assert.ok(ind.disclaimer.includes('not a credit score'));

      const csvRes = await invokeApp(app, {
        method: 'GET',
        path: '/api/reports/export?format=csv',
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(csvRes.status, 200);
      assert.ok(csvRes.text().includes('Daily Counter Sales'));

      const pdfRes = await invokeApp(app, {
        method: 'GET',
        path: '/api/reports/export?format=pdf',
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(pdfRes.status, 200);
      assert.equal(pdfRes.headers['content-type'], 'application/pdf');
      assert.ok(pdfRes.buffer.length > 500);
    });
  });
});
