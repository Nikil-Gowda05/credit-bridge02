import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Repeat,
  AlertTriangle,
  Calendar,
  ArrowRight,
  Upload,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useToast } from '../context/ToastContext';
import { api, ApiError, formatCurrency } from '../services/api';
import {
  CategoryBreakdownItem,
  DashboardSummary,
  FinancialInsight,
  MonthlyTrend,
  Transaction,
} from '../types';

const PIE_COLORS = ['#0B1F3A', '#1D4ED8', '#0D9488', '#3B82F6', '#64748B', '#F59E0B', '#EC4899'];

function subtractMonthsIso(months: number): string {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - months);
  return d.toISOString().slice(0, 10);
}

export const DashboardPage: React.FC = () => {
  const { showToast } = useToast();

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [preset, setPreset] = useState<'all' | '3m' | '6m' | 'custom'>('all');

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [insights, setInsights] = useState<FinancialInsight[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [trends, setTrends] = useState<MonthlyTrend[]>([]);
  const [categories, setCategories] = useState<CategoryBreakdownItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (startDate) qs.set('startDate', startDate);
      if (endDate) qs.set('endDate', endDate);
      const query = qs.toString() ? `?${qs.toString()}` : '';

      const [sumRes, trendRes, catRes] = await Promise.all([
        api.get<{
          summary: DashboardSummary;
          insights: FinancialInsight[];
          recentTransactions: Transaction[];
        }>(`/dashboard/summary${query}`),
        api.get<{ trends: MonthlyTrend[] }>(`/dashboard/trends${query}`),
        api.get<{ categories: CategoryBreakdownItem[] }>(`/dashboard/categories${query}`),
      ]);

      setSummary(sumRes.summary);
      setInsights(sumRes.insights);
      setRecentTransactions(sumRes.recentTransactions);
      setTrends(trendRes.trends);
      setCategories(catRes.categories);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to load dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const applyPreset = (nextPreset: 'all' | '3m' | '6m') => {
    setPreset(nextPreset);
    if (nextPreset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (nextPreset === '3m') {
      setStartDate(subtractMonthsIso(3));
      setEndDate(new Date().toISOString().slice(0, 10));
    } else if (nextPreset === '6m') {
      setStartDate(subtractMonthsIso(6));
      setEndDate(new Date().toISOString().slice(0, 10));
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header & Demo Label */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">
                Your Activity at a Glance
              </h1>
              {summary?.hasDemoData && (
                <span className="inline-flex items-center rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-bold text-amber-900 tracking-wide">
                  DEMO DATA – FICTIONAL TRANSACTIONS
                </span>
              )}
            </div>
            <p className="text-sm text-slate-600 mt-1">
              {summary?.dateRange.startDate
                ? `Selected period: ${startDate || summary.dateRange.startDate} to ${
                    endDate || summary.dateRange.endDate
                  } · ${summary.totalTransactions} recorded entries`
                : 'No transaction records in the selected period yet.'}
            </p>
          </div>

          {/* Date Range Controls */}
          <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-semibold">
              {[
                { key: 'all', label: 'All Time' },
                { key: '6m', label: '6 Months' },
                { key: '3m', label: '3 Months' },
              ].map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => applyPreset(p.key as 'all' | '3m' | '6m')}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    preset === p.key
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <Calendar className="w-3.5 h-3.5 text-slate-400 ml-1" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setPreset('custom');
                  setStartDate(e.target.value);
                }}
                aria-label="Dashboard start date"
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
              />
              <span className="text-slate-400">–</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setPreset('custom');
                  setEndDate(e.target.value);
                }}
                aria-label="Dashboard end date"
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Empty State */}
        {!loading && summary && summary.totalTransactions === 0 && (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-4 shadow-sm">
            <h2 className="text-lg font-bold text-navy-900">No Transactions Available</h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Import a CSV file or load the 7-month fictional demo dataset to see your cash-flow
              charts, recurring expense share, and readiness observations.
            </p>
            <Link
              to="/import"
              className="inline-flex items-center gap-2 rounded-xl bg-royal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-royal-700"
            >
              <Upload className="w-4 h-4" />
              Go to Import Transactions
            </Link>
          </div>
        )}

        {/* 4 Summary Cards */}
        {summary && (
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Inflows
                </span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-navy-900 mt-3 tabular-nums">
                {formatCurrency(summary.totalInflows)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                From {summary.eligibleIncomeCount} eligible income record(s)
              </p>
            </div>

            <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Outflows
                </span>
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
                  <TrendingDown className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-navy-900 mt-3 tabular-nums">
                {formatCurrency(summary.totalOutflows)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                From {summary.eligibleExpenseCount} operating expense(s)
              </p>
            </div>

            <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Net Cash Flow
                </span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-royal-600 flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
              </div>
              <p
                className={`text-2xl font-bold mt-3 tabular-nums ${
                  summary.netCashFlow >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {formatCurrency(summary.netCashFlow)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {summary.transfersCount > 0
                  ? `${summary.transfersCount} transfer(s) excluded (${formatCurrency(
                      summary.transfersTotal
                    )})`
                  : 'Transfers excluded automatically'}
              </p>
            </div>

            <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Recurring Expense Share
                </span>
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-tealaccent-600 flex items-center justify-center">
                  <Repeat className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-navy-900 mt-3 tabular-nums">
                {summary.recurringExpenseShare}%
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {formatCurrency(summary.recurringExpensesTotal)} recurring operating bills
              </p>
            </div>
          </div>
        )}

        {/* Charts Row 1: Monthly Income & Expense Charts + Net Cash Flow Trend */}
        {trends.length > 0 && (
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Monthly Income & Expense Chart */}
            <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
              <div className="mb-4">
                <h2 className="text-base font-bold text-navy-900">
                  Monthly Income & Operating Expenses
                </h2>
                <p className="text-xs text-slate-500">
                  Compares monthly eligible inflows against operating outflows (transfers excluded)
                </p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trends} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="inflows" name="Monthly Income" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="outflows" name="Monthly Expenses" fill="#0D9488" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Net Cash-Flow Trend */}
            <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
              <div className="mb-4">
                <h2 className="text-base font-bold text-navy-900">Net Cash-Flow Trend</h2>
                <p className="text-xs text-slate-500">
                  Monthly net balance (Inflows minus Operating Outflows)
                </p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trends} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="netCashGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="netCashFlow"
                      name="Net Cash Flow"
                      stroke="#1D4ED8"
                      strokeWidth={2.5}
                      fill="url(#netCashGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Row 2: Expense Category Breakdown + Insights + Data Completeness */}
        {summary && summary.totalTransactions > 0 && (
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Category Breakdown */}
            <div className="lg:col-span-5 rounded-2xl bg-white p-6 border border-slate-200 shadow-sm flex flex-col">
              <h2 className="text-base font-bold text-navy-900">Expense Category Breakdown</h2>
              <p className="text-xs text-slate-500 mb-3">
                Operating expenses grouped by category (transfers excluded)
              </p>

              {categories.length === 0 ? (
                <p className="text-sm text-slate-500 my-auto">No operating expenses recorded.</p>
              ) : (
                <>
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categories}
                          dataKey="total"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={78}
                          paddingAngle={2}
                        >
                          {categories.map((entry, idx) => (
                            <Cell key={entry.category} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-2 mt-2">
                    {categories.map((cat, idx) => (
                      <div key={cat.category} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                          />
                          <span className="font-medium text-slate-700 truncate">{cat.category}</span>
                        </div>
                        <div className="text-right tabular-nums shrink-0">
                          <span className="font-semibold text-navy-900">
                            {formatCurrency(cat.total)}
                          </span>{' '}
                          <span className="text-slate-500">({cat.percentage}%)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Income Consistency & Insights + Data Completeness */}
            <div className="lg:col-span-7 space-y-6">
              {/* Insights */}
              <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-navy-900">
                    Income Consistency & Activity Insights
                  </h2>
                  <Link
                    to="/insights"
                    className="text-xs font-semibold text-royal-600 hover:text-royal-700 inline-flex items-center gap-1"
                  >
                    View All
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="space-y-2.5">
                  {insights.slice(0, 4).map((ins) => (
                    <div
                      key={ins.id}
                      className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 flex items-start justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-navy-900">{ins.title}</p>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ins.detail}</p>
                      </div>
                      <Link
                        to={ins.route}
                        className="shrink-0 text-xs font-semibold text-royal-600 hover:underline mt-0.5"
                      >
                        Review
                      </Link>
                    </div>
                  ))}
                </div>
              </div>

              {/* Data Completeness */}
              <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-navy-900">Data Completeness</h2>
                  <span className="text-xs font-bold text-tealaccent-600 bg-teal-50 px-2.5 py-1 rounded-full">
                    {summary.completeness.coveragePercent}% Span Coverage
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <p className="text-slate-500">Months Covered</p>
                    <p className="text-base font-bold text-navy-900 mt-0.5 tabular-nums">
                      {summary.completeness.coveredMonths} / {summary.completeness.expectedMonths}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <p className="text-slate-500">Active Days</p>
                    <p className="text-base font-bold text-navy-900 mt-0.5 tabular-nums">
                      {summary.completeness.activeDays}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <p className="text-slate-500">Uncategorized</p>
                    <p className="text-base font-bold text-navy-900 mt-0.5 tabular-nums">
                      {summary.completeness.uncategorizedCount}
                    </p>
                  </div>
                </div>

                {summary.completeness.warnings.length > 0 ? (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-1">
                    <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Completeness & Source Notes
                    </p>
                    <ul className="text-xs text-amber-800 list-disc list-inside space-y-0.5">
                      {summary.completeness.warnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>All months in the selected span have categorized records.</span>
                  </div>
                )}

                <div className="flex items-start gap-2 text-[11px] text-slate-500 pt-1">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{summary.recurringMethodNote}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Recent Transactions */}
        {recentTransactions.length > 0 && (
          <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-navy-900">Recent Transactions</h2>
                <p className="text-xs text-slate-500">Latest records in the selected period</p>
              </div>
              <Link
                to="/transactions"
                className="inline-flex items-center gap-1 text-xs font-semibold text-royal-600 hover:text-royal-700"
              >
                Manage All
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Description</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-4 text-slate-600 tabular-nums whitespace-nowrap">
                        {tx.date}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-navy-900">{tx.description}</td>
                      <td className="py-2.5 pr-4">
                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                          {tx.category}
                        </span>
                      </td>
                      <td
                        className={`py-2.5 text-right font-semibold tabular-nums whitespace-nowrap ${
                          tx.transaction_type === 'income'
                            ? 'text-emerald-700'
                            : tx.transaction_type === 'transfer'
                            ? 'text-slate-500'
                            : 'text-rose-700'
                        }`}
                      >
                        {tx.transaction_type === 'income' ? '+' : tx.transaction_type === 'expense' ? '-' : ''}
                        {formatCurrency(tx.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};
