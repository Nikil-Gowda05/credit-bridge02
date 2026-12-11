/**
 * Core Financial Calculation Engine for CreditBridge
 *
 * Rules & Safeguards:
 * 1. Transfers (`transaction_type === 'transfer'` or `category === 'Transfers'`)
 *    are NEVER counted as business income (Total Inflows) or operating expenses (Total Outflows).
 * 2. Total Inflows = sum of eligible `income` transactions in the selected period.
 * 3. Total Outflows = sum of eligible `expense` transactions in the selected period.
 * 4. Net Cash Flow = Total Inflows - Total Outflows.
 * 5. Recurring Expense Share = (Recurring Operating Expenses / Total Outflows) * 100.
 *    Safe zero-denominator handling returns 0 when Total Outflows === 0.
 *    Recurring operating expenses are transparently defined as:
 *    - Fixed recurring bill categories: 'Rent' and 'Utilities'
 *    - Plus any operating expense whose normalized description appears across
 *      at least 2 distinct months in the analyzed transaction set (e.g., regular helper wages).
 * 6. No official credit score, no invented thresholds, no ranking, no loan approval prediction.
 */

const RECURRING_FIXED_CATEGORIES = new Set(['Rent', 'Utilities']);

function round2(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

function round1(num) {
  return Math.round((Number(num) + Number.EPSILON) * 10) / 10;
}

function isTransfer(tx) {
  return tx.transaction_type === 'transfer' || tx.category === 'Transfers';
}

function getMonthKey(dateStr) {
  return String(dateStr).slice(0, 7); // YYYY-MM
}

function buildMonthSpan(startDate, endDate) {
  if (!startDate || !endDate) return [];
  const [sy, sm] = startDate.slice(0, 7).split('-').map(Number);
  const [ey, em] = endDate.slice(0, 7).split('-').map(Number);
  if (!sy || !sm || !ey || !em) return [];

  const result = [];
  let y = sy;
  let m = sm;
  let guard = 0;
  while ((y < ey || (y === ey && m <= em)) && guard < 120) {
    result.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    guard += 1;
  }
  return result;
}

function normalizeDescription(desc) {
  return String(desc || '')
    .toLowerCase()
    .replace(/\d+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function identifyRecurringExpenseIds(expenseTransactions) {
  // Count distinct months per normalized description for expenses
  const descMonths = new Map();
  for (const tx of expenseTransactions) {
    const norm = normalizeDescription(tx.description);
    if (!descMonths.has(norm)) descMonths.set(norm, new Set());
    descMonths.get(norm).add(getMonthKey(tx.date));
  }

  const recurringIds = new Set();
  for (const tx of expenseTransactions) {
    if (RECURRING_FIXED_CATEGORIES.has(tx.category)) {
      recurringIds.add(tx.id ?? `${tx.date}-${tx.description}-${tx.amount}`);
      continue;
    }
    // Check if an operating expense (other than variable Supplies) repeats across >= 2 months
    if (tx.category === 'Other operating expenses' || tx.category === 'Transport') {
      const months = descMonths.get(normalizeDescription(tx.description));
      if (months && months.size >= 2) {
        recurringIds.add(tx.id ?? `${tx.date}-${tx.description}-${tx.amount}`);
      }
    }
  }
  return recurringIds;
}

function computeSummary(transactions, options = {}) {
  const { startDate: filterStart, endDate: filterEnd } = options;

  const eligibleInflows = [];
  const eligibleOutflows = [];
  const transfers = [];
  const uncategorized = [];
  const demoCount = transactions.filter((t) => Number(t.is_demo) === 1).length;
  const sources = new Set();

  for (const tx of transactions) {
    if (tx.source) sources.add(tx.source);
    if (isTransfer(tx)) {
      transfers.push(tx);
      continue;
    }
    if (tx.category === 'Uncategorized') {
      uncategorized.push(tx);
    }
    if (tx.transaction_type === 'income') {
      eligibleInflows.push(tx);
    } else if (tx.transaction_type === 'expense') {
      eligibleOutflows.push(tx);
    }
  }

  const totalInflows = round2(eligibleInflows.reduce((sum, t) => sum + Number(t.amount), 0));
  const totalOutflows = round2(eligibleOutflows.reduce((sum, t) => sum + Number(t.amount), 0));
  const netCashFlow = round2(totalInflows - totalOutflows);
  const transfersTotal = round2(transfers.reduce((sum, t) => sum + Number(t.amount), 0));

  const recurringIds = identifyRecurringExpenseIds(eligibleOutflows);
  const recurringExpensesTotal = round2(
    eligibleOutflows
      .filter((tx) => recurringIds.has(tx.id ?? `${tx.date}-${tx.description}-${tx.amount}`))
      .reduce((sum, t) => sum + Number(t.amount), 0)
  );

  // Safe division when denominator is zero
  const recurringExpenseShare =
    totalOutflows > 0 ? round1((recurringExpensesTotal / totalOutflows) * 100) : 0;

  // Date coverage & completeness
  const sortedDates = transactions.map((t) => t.date).sort();
  const actualStartDate = sortedDates[0] || null;
  const actualEndDate = sortedDates[sortedDates.length - 1] || null;

  const spanStart = filterStart || actualStartDate;
  const spanEnd = filterEnd || actualEndDate;
  const expectedMonthKeys = spanStart && spanEnd ? buildMonthSpan(spanStart, spanEnd) : [];

  const activeMonthsSet = new Set(transactions.map((t) => getMonthKey(t.date)));
  const activeDaysSet = new Set(transactions.map((t) => t.date));
  const missingMonths = expectedMonthKeys.filter((m) => !activeMonthsSet.has(m));
  const coveredMonthsCount = activeMonthsSet.size;
  const expectedMonthsCount = expectedMonthKeys.length || coveredMonthsCount;
  const coveragePercent =
    expectedMonthsCount > 0 ? Math.min(100, Math.round((coveredMonthsCount / expectedMonthsCount) * 100)) : 0;

  const warnings = [];
  if (transactions.length === 0) {
    warnings.push('No transaction records found in the selected period.');
  } else {
    if (uncategorized.length > 0) {
      warnings.push(
        `${uncategorized.length} transaction${uncategorized.length === 1 ? ' is' : 's are'} currently marked Uncategorized and should be reviewed.`
      );
    }
    if (missingMonths.length > 0) {
      warnings.push(
        `No transaction records found for ${missingMonths.length} month(s): ${missingMonths.join(', ')}.`
      );
    }
    if (coveredMonthsCount < 3) {
      warnings.push(
        `Only ${coveredMonthsCount} month(s) of records available. Longer multi-month history improves visibility.`
      );
    }
    if (demoCount > 0) {
      warnings.push(
        demoCount === transactions.length
          ? 'All records in this view are fictional demo transactions.'
          : `${demoCount} of ${transactions.length} records in this view are fictional demo transactions.`
      );
    }
  }

  return {
    totalInflows,
    totalOutflows,
    netCashFlow,
    recurringExpensesTotal,
    recurringExpenseShare,
    recurringMethodNote:
      'Includes fixed recurring categories (Rent, Utilities) and operating expenses repeating across 2 or more months.',
    transfersCount: transfers.length,
    transfersTotal,
    totalTransactions: transactions.length,
    eligibleIncomeCount: eligibleInflows.length,
    eligibleExpenseCount: eligibleOutflows.length,
    uncategorizedCount: uncategorized.length,
    isDemoOnly: transactions.length > 0 && demoCount === transactions.length,
    hasDemoData: demoCount > 0,
    dataSources: Array.from(sources),
    dateRange: {
      startDate: actualStartDate,
      endDate: actualEndDate,
      selectedStart: filterStart || null,
      selectedEnd: filterEnd || null,
    },
    completeness: {
      coveredMonths: coveredMonthsCount,
      expectedMonths: expectedMonthsCount,
      missingMonths,
      activeDays: activeDaysSet.size,
      coveragePercent,
      uncategorizedCount: uncategorized.length,
      warnings,
    },
  };
}

function computeMonthlyTrends(transactions, options = {}) {
  const { startDate: filterStart, endDate: filterEnd } = options;
  const sortedDates = transactions.map((t) => t.date).sort();
  const spanStart = filterStart || sortedDates[0];
  const spanEnd = filterEnd || sortedDates[sortedDates.length - 1];

  const monthKeys = spanStart && spanEnd ? buildMonthSpan(spanStart, spanEnd) : [];
  const monthMap = new Map();

  for (const key of monthKeys) {
    monthMap.set(key, {
      month: key,
      inflows: 0,
      outflows: 0,
      netCashFlow: 0,
      transfers: 0,
      transactionCount: 0,
    });
  }

  for (const tx of transactions) {
    const key = getMonthKey(tx.date);
    if (!monthMap.has(key)) {
      monthMap.set(key, {
        month: key,
        inflows: 0,
        outflows: 0,
        netCashFlow: 0,
        transfers: 0,
        transactionCount: 0,
      });
    }
    const bucket = monthMap.get(key);
    bucket.transactionCount += 1;
    const amt = Number(tx.amount);
    if (isTransfer(tx)) {
      bucket.transfers = round2(bucket.transfers + amt);
    } else if (tx.transaction_type === 'income') {
      bucket.inflows = round2(bucket.inflows + amt);
    } else if (tx.transaction_type === 'expense') {
      bucket.outflows = round2(bucket.outflows + amt);
    }
    bucket.netCashFlow = round2(bucket.inflows - bucket.outflows);
  }

  return Array.from(monthMap.values()).sort((a, b) => a.month.localeCompare(b.month));
}

function computeCategoryBreakdown(transactions) {
  const expenses = transactions.filter((t) => !isTransfer(t) && t.transaction_type === 'expense');
  const totalOutflows = expenses.reduce((sum, t) => sum + Number(t.amount), 0);

  const byCat = new Map();
  for (const tx of expenses) {
    const cat = tx.category || 'Uncategorized';
    if (!byCat.has(cat)) {
      byCat.set(cat, { category: cat, total: 0, count: 0 });
    }
    const item = byCat.get(cat);
    item.total = round2(item.total + Number(tx.amount));
    item.count += 1;
  }

  return Array.from(byCat.values())
    .map((item) => ({
      ...item,
      percentage: totalOutflows > 0 ? round1((item.total / totalOutflows) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

function computeInsights(transactions, options = {}) {
  const summary = computeSummary(transactions, options);
  const trends = computeMonthlyTrends(transactions, options);
  const categories = computeCategoryBreakdown(transactions);

  const insights = [];

  if (transactions.length === 0) {
    insights.push({
      id: 'no-data',
      type: 'data',
      title: 'Add or import transaction records to begin',
      detail: 'No transactions were found in the selected period. Load fictional demo data or upload a CSV file to generate observations.',
      action: 'Go to Import Transactions',
      route: '/import',
    });
    return { summary, trends, categories, insights };
  }

  // 1. Income consistency observation
  const activeIncomeMonths = trends.filter((m) => m.inflows > 0);
  if (activeIncomeMonths.length >= 2) {
    const vals = activeIncomeMonths.map((m) => m.inflows);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const spreadRatio = avg > 0 ? (max - min) / avg : 0;

    if (spreadRatio <= 0.35) {
      insights.push({
        id: 'income-consistency',
        type: 'income',
        title: 'Recorded sales inflows appear steady across months',
        detail: `Inflows were recorded in ${activeIncomeMonths.length} of ${trends.length} month(s), ranging between ${round2(min).toLocaleString()} and ${round2(max).toLocaleString()}.`,
        action: 'Maintain organized daily sales records',
        route: '/transactions',
      });
    } else {
      insights.push({
        id: 'income-variability',
        type: 'income',
        title: 'Monthly inflows show noticeable variation',
        detail: `Recorded monthly inflows ranged from ${round2(min).toLocaleString()} to ${round2(max).toLocaleString()} across ${activeIncomeMonths.length} month(s).`,
        action: 'Review seasonal peaks and verify all sales entries are logged',
        route: '/transactions',
      });
    }
  } else if (activeIncomeMonths.length === 1) {
    insights.push({
      id: 'income-single-month',
      type: 'income',
      title: 'Only one month of recorded inflows available',
      detail: `Inflows of ${activeIncomeMonths[0].inflows.toLocaleString()} were recorded in ${activeIncomeMonths[0].month}. Multi-month history helps show income continuity.`,
      action: 'Record or import additional months of transactions',
      route: '/import',
    });
  }

  // 2. Recurring expenses observation
  if (summary.totalOutflows > 0 && summary.recurringExpensesTotal > 0) {
    const topCategory = categories[0];
    insights.push({
      id: 'recurring-expenses',
      type: 'expense',
      title: `Recurring expenses represent ${summary.recurringExpenseShare}% of operating outflows`,
      detail: `Fixed and repeating operating bills totaled ${summary.recurringExpensesTotal.toLocaleString()} out of ${summary.totalOutflows.toLocaleString()} in operating expenses.${topCategory ? ` Largest overall expense category: ${topCategory.category} (${topCategory.percentage}%).` : ''}`,
      action: 'Review recurring bills and fixed overheads',
      route: '/transactions',
    });
  }

  // 3. Uncategorized transactions check
  if (summary.uncategorizedCount > 0) {
    insights.push({
      id: 'uncategorized-items',
      type: 'data',
      title: `Categorize ${summary.uncategorizedCount} uncategorized transaction${summary.uncategorizedCount === 1 ? '' : 's'}`,
      detail: 'Uncategorized records reduce expense visibility and make category breakdowns less informative.',
      action: 'Assign accurate categories in Transaction Management',
      route: '/transactions?category=Uncategorized',
    });
  }

  // 4. Cash-flow trend observation
  const negativeMonths = trends.filter((m) => m.transactionCount > 0 && m.netCashFlow < 0);
  if (negativeMonths.length > 0) {
    insights.push({
      id: 'negative-months',
      type: 'cashflow',
      title: `Outflows exceeded inflows in ${negativeMonths.length} month(s)`,
      detail: `Negative net cash flow occurred in: ${negativeMonths.map((m) => `${m.month} (${m.netCashFlow.toLocaleString()})`).join(', ')}. Review whether bulk restocking or one-off repairs caused those dips.`,
      action: 'Inspect monthly cash-flow entries',
      route: '/transactions',
    });
  } else if (summary.netCashFlow > 0 && trends.length >= 2) {
    insights.push({
      id: 'positive-cashflow',
      type: 'cashflow',
      title: 'Net cash flow remained positive across observed months',
      detail: `Recorded inflows exceeded operating outflows by ${summary.netCashFlow.toLocaleString()} overall across ${trends.length} month(s).`,
      action: 'Keep recording both sales and operating expenses consistently',
      route: '/indicator',
    });
  }

  // 5. Missing months / record length recommendation
  if (summary.completeness.missingMonths.length > 0) {
    insights.push({
      id: 'missing-months',
      type: 'completeness',
      title: 'Missing transaction months detected',
      detail: `No records were found for ${summary.completeness.missingMonths.join(', ')}. Missing periods create gaps in cash-flow visibility.`,
      action: 'Import missing period records',
      route: '/import',
    });
  } else if (summary.completeness.coveredMonths < 6) {
    insights.push({
      id: 'extend-history',
      type: 'completeness',
      title: 'Keep transaction records for longer periods',
      detail: `Currently ${summary.completeness.coveredMonths} month(s) of records are available. Maintaining 6+ months of consistent records gives a clearer picture of business rhythm.`,
      action: 'Continue logging or importing monthly records',
      route: '/import',
    });
  }

  // 6. Transfers exclusion note
  if (summary.transfersCount > 0) {
    insights.push({
      id: 'transfers-excluded',
      type: 'transparency',
      title: `${summary.transfersCount} internal/owner transfer(s) excluded from business totals`,
      detail: `Transfers totaling ${summary.transfersTotal.toLocaleString()} were separated so they do not artificially inflate revenue or operating costs.`,
      action: 'Verify transfer classifications',
      route: '/transactions?category=Transfers',
    });
  }

  return { summary, trends, categories, insights };
}

function computeEducationalIndicator(transactions, options = {}) {
  const { summary, trends, categories } = computeInsights(transactions, options);
  const monthsWithActivity = trends.filter((m) => m.transactionCount > 0);
  const incomeMonths = trends.filter((m) => m.inflows > 0);

  // 1. Income Consistency
  let incomeLabel = 'No Income Records';
  let incomeExplanation = 'No eligible income transactions were found in the selected period.';
  if (incomeMonths.length === 1) {
    incomeLabel = 'Limited Observation (1 Month)';
    incomeExplanation = `Inflows of ${incomeMonths[0].inflows.toLocaleString()} were recorded in ${incomeMonths[0].month}. Multiple months are needed to observe consistency.`;
  } else if (incomeMonths.length >= 2) {
    const vals = incomeMonths.map((m) => m.inflows);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const spreadRatio = avg > 0 ? (max - min) / avg : 0;
    if (spreadRatio <= 0.35 && incomeMonths.length === trends.length) {
      incomeLabel = 'Regular Monthly Inflows Observed';
    } else if (spreadRatio <= 0.6) {
      incomeLabel = 'Moderately Variable Inflows';
    } else {
      incomeLabel = 'Irregular or Seasonal Inflows';
    }
    incomeExplanation = `Eligible inflows occurred in ${incomeMonths.length} of ${trends.length} month(s), averaging ${round2(avg).toLocaleString()} per active month (range: ${round2(min).toLocaleString()} to ${round2(max).toLocaleString()}).`;
  }

  // 2. Expense Visibility
  const categorizedExpenseCount = summary.eligibleExpenseCount -
    transactions.filter((t) => !isTransfer(t) && t.transaction_type === 'expense' && t.category === 'Uncategorized').length;
  const categorizedPercent =
    summary.eligibleExpenseCount > 0
      ? round1((categorizedExpenseCount / summary.eligibleExpenseCount) * 100)
      : 0;

  let expenseLabel = 'No Expense Records';
  if (summary.eligibleExpenseCount > 0) {
    if (categorizedPercent >= 95) {
      expenseLabel = 'Well-Categorized Operating Costs';
    } else if (categorizedPercent >= 75) {
      expenseLabel = 'Mostly Categorized (Some Review Needed)';
    } else {
      expenseLabel = 'Partially Categorized';
    }
  }

  // 3. Cash-Flow Trend
  const positiveMonths = monthsWithActivity.filter((m) => m.netCashFlow >= 0).length;
  let cashFlowLabel = 'No Activity';
  let cashFlowExplanation = 'No cash-flow activity available in the selected period.';
  if (monthsWithActivity.length > 0) {
    if (summary.netCashFlow > 0 && positiveMonths === monthsWithActivity.length) {
      cashFlowLabel = 'Consistently Positive Net Cash Flow';
    } else if (summary.netCashFlow > 0) {
      cashFlowLabel = 'Net Positive with Monthly Fluctuations';
    } else if (summary.netCashFlow === 0) {
      cashFlowLabel = 'Balanced Inflows and Outflows';
    } else {
      cashFlowLabel = 'Outflows Exceeded Inflows Overall';
    }
    cashFlowExplanation = `Overall Net Cash Flow is ${summary.netCashFlow.toLocaleString()} (${summary.totalInflows.toLocaleString()} inflows minus ${summary.totalOutflows.toLocaleString()} operating outflows). Inflows met or exceeded outflows in ${positiveMonths} of ${monthsWithActivity.length} active month(s).`;
  }

  // 4. Data Completeness
  let completenessLabel = 'No Records';
  if (summary.totalTransactions > 0) {
    if (
      summary.completeness.coveragePercent === 100 &&
      summary.completeness.coveredMonths >= 6 &&
      summary.uncategorizedCount === 0
    ) {
      completenessLabel = 'High Record Coverage';
    } else if (summary.completeness.coveredMonths >= 3) {
      completenessLabel = 'Moderate Record Coverage';
    } else {
      completenessLabel = 'Early / Limited Record Coverage';
    }
  }

  return {
    disclaimer:
      'This educational indicator is not a credit score, credit decision, loan approval, or guarantee of access to credit.',
    generatedAt: new Date().toISOString(),
    isDemoData: summary.hasDemoData,
    dimensions: [
      {
        key: 'income_consistency',
        title: 'Income Consistency',
        observationLabel: incomeLabel,
        summaryText: incomeExplanation,
        whatItMeans:
          'Shows whether business revenue arrives steadily across months or fluctuates sharply.',
        howObserved:
          'Observed by grouping eligible non-transfer income transactions by calendar month and comparing active months, minimum, maximum, and average monthly inflows.',
        contributingTransactions: `${summary.eligibleIncomeCount} eligible income transaction(s) totaling ${summary.totalInflows.toLocaleString()} (excluding ${summary.transfersCount} transfer(s)).`,
        limitations:
          'Reflects only recorded entries in CreditBridge. Unrecorded cash sales or missing months are not captured.',
        howToImprove:
          'Record daily or weekly sales consistently and separate personal/owner transfers from business receipts.',
      },
      {
        key: 'expense_visibility',
        title: 'Expense Visibility',
        observationLabel: expenseLabel,
        summaryText:
          summary.eligibleExpenseCount > 0
            ? `${categorizedPercent}% of ${summary.eligibleExpenseCount} operating expense entries are assigned to specific categories. Recurring bills account for ${summary.recurringExpenseShare}% (${summary.recurringExpensesTotal.toLocaleString()}) of total operating outflows.`
            : 'No operating expense records found for this period.',
        whatItMeans:
          'Shows how clearly operating expenses—especially recurring obligations like rent and utilities—are documented and categorized.',
        howObserved:
          'Calculated from eligible non-transfer expense transactions, dividing categorized entries by total expenses and measuring recurring fixed/repeating bills as a share of total outflows.',
        contributingTransactions: `${summary.eligibleExpenseCount} operating expense transaction(s) across ${categories.length} category group(s).`,
        limitations:
          'Rule-based auto-categorization relies on transaction descriptions; ambiguous memos require user confirmation.',
        howToImprove:
          'Review and re-categorize any Uncategorized expenses and use clear descriptions for supplies, rent, and utilities.',
      },
      {
        key: 'cash_flow_trend',
        title: 'Cash-Flow Trend',
        observationLabel: cashFlowLabel,
        summaryText: cashFlowExplanation,
        whatItMeans:
          'Shows whether recorded inflows exceed operating outflows during the selected period and how monthly net cash flow moves over time.',
        howObserved:
          'Calculated each month as Monthly Eligible Inflows minus Monthly Eligible Operating Outflows, excluding internal transfers.',
        contributingTransactions: `${summary.eligibleIncomeCount + summary.eligibleExpenseCount} eligible inflow and outflow transaction(s) across ${monthsWithActivity.length} active month(s).`,
        limitations:
          'Cash-flow timing (such as bulk inventory purchases before festival seasons or delayed customer payments) can make single months look negative even in healthy businesses.',
        howToImprove:
          'Log inventory purchases and sales in the periods they occur and review negative cash-flow months alongside restocking notes.',
      },
      {
        key: 'data_completeness',
        title: 'Data Completeness',
        observationLabel: completenessLabel,
        summaryText:
          summary.totalTransactions > 0
            ? `${summary.completeness.coveredMonths} of ${summary.completeness.expectedMonths} month(s) covered (${summary.completeness.coveragePercent}% span coverage), across ${summary.completeness.activeDays} active day(s). ${summary.uncategorizedCount} uncategorized item(s).`
            : 'No transactions recorded yet.',
        whatItMeans:
          'Shows how continuous and well-organized your uploaded or entered transaction history is over the reporting period.',
        howObserved:
          'Observed by counting calendar months with activity between the earliest and latest dates, identifying zero-activity months, checking uncategorized items, and noting data source (demo vs. CSV/manual).',
        contributingTransactions: `${summary.totalTransactions} total record(s) from source(s): ${summary.dataSources.join(', ') || 'None'}.`,
        limitations:
          summary.hasDemoData
            ? 'Current records include fictional demo transactions created for demonstration, not verified bank statements.'
            : 'Self-reported CSV and manual records have not been independently audited or verified against bank feeds.',
        howToImprove:
          'Upload continuous multi-month CSV records, fill any missing months, and resolve all Uncategorized entries.',
      },
    ],
  };
}

module.exports = {
  isTransfer,
  computeSummary,
  computeMonthlyTrends,
  computeCategoryBreakdown,
  computeInsights,
  computeEducationalIndicator,
  identifyRecurringExpenseIds,
};
