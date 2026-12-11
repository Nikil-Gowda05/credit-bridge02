/**
 * Generates realistic 7-month fictional transaction data for a small shop
 * such as "Raju General Stores" (all values in fictional INR-like business amounts).
 *
 * Explicitly labeled as fictional demo data (`is_demo = 1`, `source = 'Demo Data (Fictional)'`).
 * Includes:
 * - Regular sales income (UPI, cash counter, local B2B/bulk orders)
 * - Shop supplies & inventory restocking
 * - Monthly shop rent
 * - Electricity & utility bills (internet, water)
 * - Transport / delivery charges
 * - Other operating expenses (helper wages, repairs, stationery)
 * - Owner / internal transfers (excluded from income & operating expenses)
 * - A few intentionally uncategorized entries so users can practice reviewing & categorizing
 */

const { assignCategory } = require('./categorizer');

function formatDate(year, monthIndex0, day) {
  const d = new Date(Date.UTC(year, monthIndex0, day));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function generateDemoTransactions(referenceDate = new Date()) {
  // Generate 7 complete recent months up to the previous/current month so it's always fresh
  const endYear = referenceDate.getUTCFullYear();
  const endMonth0 = referenceDate.getUTCMonth(); // 0-indexed

  // Build 7 months ending at current month (capped at day 25 for current month or last 6 full + current)
  const months = [];
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(Date.UTC(endYear, endMonth0 - offset, 1));
    months.push({
      year: dt.getUTCFullYear(),
      month0: dt.getUTCMonth(),
      offsetFromEnd: offset,
    });
  }

  const rawRows = [];

  months.forEach((m, idx) => {
    const seasonalFactor = [0.94, 0.98, 1.03, 1.0, 1.07, 1.12, 0.96][idx] || 1;
    const isCurrentMonth = m.offsetFromEnd === 0;
    const maxDay = isCurrentMonth ? Math.min(referenceDate.getUTCDate(), 26) : 28;

    // Sales income entries throughout the month
    const salesTemplates = [
      { day: 3, desc: 'Daily Counter & UPI Sales - Week 1', amt: Math.round(28400 * seasonalFactor) },
      { day: 10, desc: 'Daily Counter & UPI Sales - Week 2', amt: Math.round(31200 * seasonalFactor) },
      { day: 17, desc: 'Retail POS & Cash Sales - Week 3', amt: Math.round(29600 * seasonalFactor) },
      { day: 24, desc: 'Daily Counter & UPI Sales - Week 4', amt: Math.round(33100 * seasonalFactor) },
    ];

    salesTemplates.forEach((s) => {
      if (s.day <= maxDay) {
        rawRows.push({
          date: formatDate(m.year, m.month0, s.day),
          description: s.desc,
          amount: s.amt,
          transaction_type: 'income',
        });
      }
    });

    // Monthly wholesale & shop supplies
    const supplyTemplates = [
      { day: 4, desc: 'Metro Wholesale Grocery Stock Purchase', amt: Math.round(26500 * seasonalFactor) },
      { day: 12, desc: 'Nandini Dairy & Beverages Restock', amt: Math.round(11800 * seasonalFactor) },
      { day: 19, desc: 'Grain, Oil & Spices Distributor Invoice', amt: Math.round(21400 * seasonalFactor) },
    ];
    if (!isCurrentMonth || maxDay >= 22) {
      supplyTemplates.push({
        day: 22,
        desc: 'Packaging Carry Bags & FMCG Supplies',
        amt: Math.round(5400 * seasonalFactor),
      });
    }

    supplyTemplates.forEach((sup) => {
      if (sup.day <= maxDay) {
        rawRows.push({
          date: formatDate(m.year, m.month0, sup.day),
          description: sup.desc,
          amount: sup.amt,
          transaction_type: 'expense',
        });
      }
    });

    // Fixed monthly rent (5th of month)
    if (5 <= maxDay) {
      rawRows.push({
        date: formatDate(m.year, m.month0, 5),
        description: 'Monthly Shop Rent - Main Market Complex',
        amount: 14000,
        transaction_type: 'expense',
      });
    }

    // Monthly electricity & internet utilities
    if (8 <= maxDay) {
      rawRows.push({
        date: formatDate(m.year, m.month0, 8),
        description: 'BESCOM Commercial Electricity Bill',
        amount: 3150 + (idx % 3) * 280,
        transaction_type: 'expense',
      });
    }
    if (14 <= maxDay) {
      rawRows.push({
        date: formatDate(m.year, m.month0, 14),
        description: 'Shop Broadband & Phone Utility Bill',
        amount: 999,
        transaction_type: 'expense',
      });
    }

    // Transport / delivery
    if (15 <= maxDay) {
      rawRows.push({
        date: formatDate(m.year, m.month0, 15),
        description: 'Local Tempo Delivery & Freight Charges',
        amount: 2150 + (idx % 2) * 350,
        transaction_type: 'expense',
      });
    }

    // Other operating expenses (helper wages + occasional repairs)
    if (25 <= maxDay) {
      rawRows.push({
        date: formatDate(m.year, m.month0, 25),
        description: 'Part-time Shop Helper Monthly Wages',
        amount: 8500,
        transaction_type: 'expense',
      });
    }

    if (idx === 2 && 18 <= maxDay) {
      rawRows.push({
        date: formatDate(m.year, m.month0, 18),
        description: 'Refrigerator Compressor Repair & Maintenance',
        amount: 4200,
        transaction_type: 'expense',
      });
    }
    if (idx === 4 && 11 <= maxDay) {
      rawRows.push({
        date: formatDate(m.year, m.month0, 11),
        description: 'Shop Signage & Billing Stationery Printing',
        amount: 1850,
        transaction_type: 'expense',
      });
    }

    // Internal / owner transfers (should be excluded from inflows & outflows)
    if (20 <= maxDay) {
      rawRows.push({
        date: formatDate(m.year, m.month0, 20),
        description: 'Self Transfer to Personal Savings Account',
        amount: 10000,
        transaction_type: 'transfer',
      });
    }

    // Add 2 intentionally Uncategorized items across the timeline for review demonstration
    if (idx === 4 && 16 <= maxDay) {
      rawRows.push({
        date: formatDate(m.year, m.month0, 16),
        description: 'NEFT Payment - R.K. Traders #408',
        amount: 3250,
        transaction_type: 'expense',
      });
    }
    if (idx === 5 && 21 <= maxDay) {
      rawRows.push({
        date: formatDate(m.year, m.month0, 21),
        description: 'NEFT Credit - Local Society Event',
        amount: 6500,
        transaction_type: 'income',
      });
    }
  });

  return rawRows
    .map((row) => {
      const assigned = assignCategory(row.description, row.transaction_type);
      return {
        date: row.date,
        description: row.description,
        amount: Number(row.amount.toFixed(2)),
        transaction_type: assigned.transactionType,
        category: assigned.category,
        source: 'Demo Data (Fictional)',
        is_demo: 1,
      };
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

module.exports = {
  generateDemoTransactions,
};
