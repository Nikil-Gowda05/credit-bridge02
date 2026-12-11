const { parse } = require('csv-parse/sync');
const { getDb } = require('../db/database');
const {
  VALID_CATEGORIES,
  VALID_TYPES,
  normalizeTransactionType,
  assignCategory,
} = require('../utils/categorizer');
const { generateDemoTransactions } = require('../utils/demoData');

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateString(dateStr) {
  if (!ISO_DATE_REGEX.test(String(dateStr || '').trim())) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function getUserBusinessId(db, userId) {
  const biz = db.prepare('SELECT id FROM businesses WHERE user_id = ?').get(userId);
  return biz ? biz.id : null;
}

function listTransactions(req, res) {
  const db = getDb();
  const {
    search = '',
    startDate = '',
    endDate = '',
    type = '',
    category = '',
    page = '1',
    limit = '50',
  } = req.query;

  const conditions = ['user_id = ?'];
  const params = [req.user.id];

  if (search && String(search).trim()) {
    conditions.push('LOWER(description) LIKE ?');
    params.push(`%${String(search).trim().toLowerCase()}%`);
  }
  if (startDate && isValidDateString(startDate)) {
    conditions.push('date >= ?');
    params.push(startDate);
  }
  if (endDate && isValidDateString(endDate)) {
    conditions.push('date <= ?');
    params.push(endDate);
  }
  if (type && VALID_TYPES.includes(type)) {
    conditions.push('transaction_type = ?');
    params.push(type);
  }
  if (category && VALID_CATEGORIES.includes(category)) {
    conditions.push('category = ?');
    params.push(category);
  }

  const whereClause = conditions.join(' AND ');
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
  const offset = (pageNum - 1) * limitNum;

  const countRow = db
    .prepare(`SELECT COUNT(*) as total FROM transactions WHERE ${whereClause}`)
    .get(...params);

  const items = db
    .prepare(
      `SELECT id, date, description, amount, transaction_type, category, source, is_demo, created_at
       FROM transactions
       WHERE ${whereClause}
       ORDER BY date DESC, id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limitNum, offset);

  return res.status(200).json({
    transactions: items,
    pagination: {
      total: countRow.total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(countRow.total / limitNum)),
    },
  });
}

function createTransaction(req, res) {
  const { date, description, amount, transaction_type, category } = req.body || {};

  if (!isValidDateString(date)) {
    return res.status(400).json({ error: 'Date must be a valid YYYY-MM-DD value.' });
  }
  if (!description || String(description).trim().length < 2) {
    return res.status(400).json({ error: 'Description must be at least 2 characters.' });
  }
  const numAmount = Number(amount);
  if (!Number.isFinite(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: 'Amount must be a positive number.' });
  }
  const normType = normalizeTransactionType(transaction_type);
  if (!normType) {
    return res.status(400).json({ error: 'Transaction type must be income, expense, or transfer.' });
  }

  const assigned = assignCategory(description, normType, category);
  const db = getDb();
  const businessId = getUserBusinessId(db, req.user.id);
  if (!businessId) {
    return res.status(400).json({ error: 'Business profile not found for this account.' });
  }

  const result = db
    .prepare(
      `INSERT INTO transactions (user_id, business_id, date, description, amount, transaction_type, category, source, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Manual Entry', 0)`
    )
    .run(
      req.user.id,
      businessId,
      date.trim(),
      String(description).trim(),
      Math.round(numAmount * 100) / 100,
      assigned.transactionType,
      assigned.category
    );

  const created = db
    .prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?')
    .get(Number(result.lastInsertRowid), req.user.id);

  return res.status(201).json({
    message: 'Transaction added successfully.',
    transaction: created,
  });
}

function updateTransaction(req, res) {
  const txId = Number(req.params.id);
  if (!Number.isInteger(txId) || txId <= 0) {
    return res.status(400).json({ error: 'Invalid transaction ID.' });
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?')
    .get(txId, req.user.id);

  if (!existing) {
    return res.status(404).json({ error: 'Transaction not found.' });
  }

  const { date, description, amount, transaction_type, category } = req.body || {};

  const nextDate = date !== undefined ? String(date).trim() : existing.date;
  if (!isValidDateString(nextDate)) {
    return res.status(400).json({ error: 'Date must be a valid YYYY-MM-DD value.' });
  }

  const nextDesc = description !== undefined ? String(description).trim() : existing.description;
  if (nextDesc.length < 2) {
    return res.status(400).json({ error: 'Description must be at least 2 characters.' });
  }

  const nextAmount = amount !== undefined ? Number(amount) : existing.amount;
  if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
    return res.status(400).json({ error: 'Amount must be a positive number.' });
  }

  let nextType = existing.transaction_type;
  if (transaction_type !== undefined) {
    const parsedType = normalizeTransactionType(transaction_type);
    if (!parsedType) {
      return res.status(400).json({ error: 'Transaction type must be income, expense, or transfer.' });
    }
    nextType = parsedType;
  }

  let nextCategory = existing.category;
  if (category !== undefined) {
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}` });
    }
    nextCategory = category;
    // Keep transfer type consistent with Transfers category
    if (category === 'Transfers') {
      nextType = 'transfer';
    } else if (nextType === 'transfer' && category !== 'Transfers') {
      nextType = category === 'Sales' ? 'income' : 'expense';
    }
  } else if (nextType === 'transfer') {
    nextCategory = 'Transfers';
  }

  db.prepare(
    `UPDATE transactions
     SET date = ?, description = ?, amount = ?, transaction_type = ?, category = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    nextDate,
    nextDesc,
    Math.round(nextAmount * 100) / 100,
    nextType,
    nextCategory,
    txId,
    req.user.id
  );

  const updated = db
    .prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?')
    .get(txId, req.user.id);

  return res.status(200).json({
    message: 'Transaction updated successfully.',
    transaction: updated,
  });
}

function deleteTransaction(req, res) {
  const txId = Number(req.params.id);
  if (!Number.isInteger(txId) || txId <= 0) {
    return res.status(400).json({ error: 'Invalid transaction ID.' });
  }

  const db = getDb();
  const result = db
    .prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?')
    .run(txId, req.user.id);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'Transaction not found.' });
  }

  return res.status(200).json({ message: 'Transaction deleted successfully.' });
}

function deleteAllUserTransactions(req, res) {
  const db = getDb();
  const result = db.prepare('DELETE FROM transactions WHERE user_id = ?').run(req.user.id);
  db.prepare('DELETE FROM imports WHERE user_id = ?').run(req.user.id);

  return res.status(200).json({
    message: `Deleted ${result.changes} transaction record(s).`,
    deletedCount: result.changes,
  });
}

function buildDuplicateKey(date, description, amount, type) {
  return `${date}|${String(description).trim().toLowerCase()}|${Number(amount).toFixed(2)}|${type}`;
}

function getExistingDuplicateSet(db, userId) {
  const rows = db
    .prepare('SELECT date, description, amount, transaction_type FROM transactions WHERE user_id = ?')
    .all(userId);
  const set = new Set();
  for (const r of rows) {
    set.add(buildDuplicateKey(r.date, r.description, r.amount, r.transaction_type));
  }
  return set;
}

function importTransactions(req, res) {
  const db = getDb();
  const businessId = getUserBusinessId(db, req.user.id);
  if (!businessId) {
    return res.status(400).json({ error: 'Business profile not found.' });
  }

  // Enforce consent before importing or processing transactions
  const consentRow = db.prepare('SELECT consent_status FROM consent WHERE user_id = ?').get(req.user.id);
  if (!consentRow || consentRow.consent_status !== 'accepted') {
    return res.status(403).json({
      error: 'Please accept data-processing consent in Onboarding or Privacy Settings before importing transactions.',
    });
  }

  const mode = (req.body && req.body.mode) || (req.file ? 'csv' : null);

  if (mode === 'demo') {
    const resetDemo = req.body.reset === true || req.body.reset === 'true';
    if (resetDemo) {
      db.prepare('DELETE FROM transactions WHERE user_id = ? AND is_demo = 1').run(req.user.id);
    }

    const demoRows = generateDemoTransactions();
    const existingSet = getExistingDuplicateSet(db, req.user.id);
    let inserted = 0;
    let duplicatesSkipped = 0;

    const stmt = db.prepare(
      `INSERT INTO transactions (user_id, business_id, date, description, amount, transaction_type, category, source, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    db.exec('BEGIN');
    try {
      for (const tx of demoRows) {
        const key = buildDuplicateKey(tx.date, tx.description, tx.amount, tx.transaction_type);
        if (existingSet.has(key)) {
          duplicatesSkipped += 1;
          continue;
        }
        existingSet.add(key);
        stmt.run(
          req.user.id,
          businessId,
          tx.date,
          tx.description,
          tx.amount,
          tx.transaction_type,
          tx.category,
          tx.source,
          1
        );
        inserted += 1;
      }

      const dates = demoRows.map((d) => d.date).sort();
      const warnings = [
        'Loaded fictional demo transactions (not real bank data).',
        ...(duplicatesSkipped > 0 ? [`${duplicatesSkipped} duplicate demo record(s) skipped.`] : []),
      ];

      db.prepare(
        `INSERT INTO imports (user_id, file_name, source, total_records, successful_records, failed_records, date_range_start, date_range_end, warnings)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        req.user.id,
        'fictional_demo_7months.json',
        'Demo Data (Fictional)',
        demoRows.length,
        inserted,
        duplicatesSkipped,
        dates[0] || null,
        dates[dates.length - 1] || null,
        warnings.join(' ')
      );
      db.exec('COMMIT');

      return res.status(201).json({
        message: resetDemo
          ? `Demo dataset reset with ${inserted} fictional transactions.`
          : `Imported ${inserted} fictional demo transactions.`,
        summary: {
          totalRecords: demoRows.length,
          successfulImports: inserted,
          invalidRecords: duplicatesSkipped,
          duplicatesSkipped,
          dateRange: { start: dates[0] || null, end: dates[dates.length - 1] || null },
          dataSource: 'Demo Data (Fictional)',
          warnings,
        },
      });
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  // CSV Import (supports uploaded file buffer OR csvText in body)
  let csvString = '';
  let fileName = 'uploaded_transactions.csv';
  if (req.file) {
    csvString = req.file.buffer.toString('utf8');
    fileName = req.file.originalname || fileName;
  } else if (req.body && req.body.csvText) {
    csvString = String(req.body.csvText);
    fileName = req.body.fileName || 'pasted_transactions.csv';
  } else {
    return res.status(400).json({ error: 'Please upload a CSV file or select demo data import.' });
  }

  if (!csvString.trim()) {
    return res.status(400).json({ error: 'The uploaded CSV file is empty.' });
  }

  let records;
  try {
    records = parse(csvString, {
      columns: (headers) => headers.map((h) => String(h).trim().toLowerCase().replace(/\s+/g, '_')),
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
    });
  } catch (err) {
    return res.status(400).json({
      error: `Invalid CSV format: ${err.message}`,
    });
  }

  if (!Array.isArray(records) || records.length === 0) {
    return res.status(400).json({ error: 'CSV contains no transaction rows.' });
  }

  // Verify expected columns exist in at least header keys
  const firstKeys = Object.keys(records[0]);
  const hasDateCol = firstKeys.some((k) => ['date', 'transaction_date', 'tx_date'].includes(k));
  const hasDescCol = firstKeys.some((k) => ['description', 'memo', 'narration', 'details'].includes(k));
  const hasAmtCol = firstKeys.some((k) => ['amount', 'value'].includes(k));
  const hasTypeCol = firstKeys.some((k) => ['transaction_type', 'type', 'tx_type'].includes(k));

  if (!hasDateCol || !hasDescCol || !hasAmtCol || !hasTypeCol) {
    return res.status(400).json({
      error:
        'CSV must include headers for Date, Description, Amount, and Transaction Type (e.g. date,description,amount,transaction_type).',
    });
  }

  const existingSet = getExistingDuplicateSet(db, req.user.id);
  const validRows = [];
  const rowErrors = [];
  let duplicatesSkipped = 0;

  records.forEach((row, index) => {
    const rowNumber = index + 2; // 1-based header + row
    const rawDate = row.date || row.transaction_date || row.tx_date;
    const rawDesc = row.description || row.memo || row.narration || row.details;
    const rawAmount = String(row.amount || row.value || '').replace(/,/g, '').trim();
    const rawType = row.transaction_type || row.type || row.tx_type;
    const rawCategory = row.category;

    if (!isValidDateString(rawDate)) {
      rowErrors.push(`Row ${rowNumber}: Invalid or missing date "${rawDate || ''}" (expected YYYY-MM-DD).`);
      return;
    }
    if (!rawDesc || String(rawDesc).trim().length < 2) {
      rowErrors.push(`Row ${rowNumber}: Missing or too short description.`);
      return;
    }
    const parsedAmt = Number(rawAmount);
    if (!Number.isFinite(parsedAmt) || parsedAmt <= 0) {
      rowErrors.push(`Row ${rowNumber}: Amount must be a positive number (got "${rawAmount}").`);
      return;
    }
    const normType = normalizeTransactionType(rawType);
    if (!normType) {
      rowErrors.push(
        `Row ${rowNumber}: Invalid transaction type "${rawType || ''}" (use income, expense, or transfer).`
      );
      return;
    }

    const assigned = assignCategory(rawDesc, normType, rawCategory);
    const cleanAmt = Math.round(parsedAmt * 100) / 100;
    const dupKey = buildDuplicateKey(rawDate.trim(), rawDesc.trim(), cleanAmt, assigned.transactionType);
    if (existingSet.has(dupKey)) {
      duplicatesSkipped += 1;
      return;
    }
    existingSet.add(dupKey);

    validRows.push({
      date: rawDate.trim(),
      description: String(rawDesc).trim(),
      amount: cleanAmt,
      transaction_type: assigned.transactionType,
      category: assigned.category,
    });
  });

  const stmt = db.prepare(
    `INSERT INTO transactions (user_id, business_id, date, description, amount, transaction_type, category, source, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`
  );

  db.exec('BEGIN');
  try {
    for (const tx of validRows) {
      stmt.run(
        req.user.id,
        businessId,
        tx.date,
        tx.description,
        tx.amount,
        tx.transaction_type,
        tx.category,
        `CSV Upload (${fileName})`
      );
    }

    const dates = validRows.map((v) => v.date).sort();
    const warnings = [];
    if (rowErrors.length > 0) {
      warnings.push(`${rowErrors.length} row(s) had invalid or missing fields and were skipped.`);
    }
    if (duplicatesSkipped > 0) {
      warnings.push(`${duplicatesSkipped} duplicate transaction(s) were skipped.`);
    }
    const uncategorizedInBatch = validRows.filter((v) => v.category === 'Uncategorized').length;
    if (uncategorizedInBatch > 0) {
      warnings.push(`${uncategorizedInBatch} imported transaction(s) were marked Uncategorized for your review.`);
    }

    db.prepare(
      `INSERT INTO imports (user_id, file_name, source, total_records, successful_records, failed_records, date_range_start, date_range_end, warnings)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      req.user.id,
      fileName,
      'CSV Upload',
      records.length,
      validRows.length,
      rowErrors.length + duplicatesSkipped,
      dates[0] || null,
      dates[dates.length - 1] || null,
      warnings.join(' ')
    );

    db.exec('COMMIT');

    return res.status(validRows.length > 0 ? 201 : 400).json({
      message:
        validRows.length > 0
          ? `Successfully imported ${validRows.length} of ${records.length} transactions.`
          : 'No valid new transactions were imported.',
      summary: {
        totalRecords: records.length,
        successfulImports: validRows.length,
        invalidRecords: rowErrors.length,
        duplicatesSkipped,
        dateRange: { start: dates[0] || null, end: dates[dates.length - 1] || null },
        dataSource: `CSV Upload (${fileName})`,
        warnings,
        rowErrors: rowErrors.slice(0, 15),
      },
    });
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function getImportHistory(req, res) {
  const db = getDb();
  const imports = db
    .prepare(
      `SELECT id, file_name, source, import_date, total_records, successful_records, failed_records, date_range_start, date_range_end, warnings
       FROM imports
       WHERE user_id = ?
       ORDER BY id DESC
       LIMIT 20`
    )
    .all(req.user.id);

  return res.status(200).json({ imports });
}

module.exports = {
  listTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  deleteAllUserTransactions,
  importTransactions,
  getImportHistory,
};
