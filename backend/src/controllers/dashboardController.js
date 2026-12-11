const { getDb } = require('../db/database');
const {
  computeSummary,
  computeMonthlyTrends,
  computeCategoryBreakdown,
  computeInsights,
  computeEducationalIndicator,
} = require('../utils/calculations');

function fetchUserTransactions(db, userId, startDate, endDate) {
  const conditions = ['user_id = ?'];
  const params = [userId];
  if (startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    conditions.push('date >= ?');
    params.push(startDate);
  }
  if (endDate && /^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    conditions.push('date <= ?');
    params.push(endDate);
  }

  return db
    .prepare(
      `SELECT id, date, description, amount, transaction_type, category, source, is_demo, created_at
       FROM transactions
       WHERE ${conditions.join(' AND ')}
       ORDER BY date DESC, id DESC`
    )
    .all(...params);
}

function getSummary(req, res) {
  const db = getDb();
  const { startDate, endDate } = req.query;
  const transactions = fetchUserTransactions(db, req.user.id, startDate, endDate);
  const { summary, insights } = computeInsights(transactions, { startDate, endDate });
  const recentTransactions = transactions.slice(0, 8);

  return res.status(200).json({
    summary,
    insights,
    recentTransactions,
  });
}

function getTrends(req, res) {
  const db = getDb();
  const { startDate, endDate } = req.query;
  const transactions = fetchUserTransactions(db, req.user.id, startDate, endDate);
  const trends = computeMonthlyTrends(transactions, { startDate, endDate });

  return res.status(200).json({ trends });
}

function getCategories(req, res) {
  const db = getDb();
  const { startDate, endDate } = req.query;
  const transactions = fetchUserTransactions(db, req.user.id, startDate, endDate);
  const categories = computeCategoryBreakdown(transactions);

  return res.status(200).json({ categories });
}

function getIndicator(req, res) {
  const db = getDb();
  const { startDate, endDate } = req.query;
  const transactions = fetchUserTransactions(db, req.user.id, startDate, endDate);
  const indicator = computeEducationalIndicator(transactions, { startDate, endDate });
  const summary = computeSummary(transactions, { startDate, endDate });

  return res.status(200).json({
    ...indicator,
    summary,
  });
}

module.exports = {
  getSummary,
  getTrends,
  getCategories,
  getIndicator,
  fetchUserTransactions,
};
