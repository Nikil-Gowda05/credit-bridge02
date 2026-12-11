import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lightbulb, ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useToast } from '../context/ToastContext';
import { api, ApiError, formatCurrency } from '../services/api';
import { DashboardSummary, FinancialInsight } from '../types';

export const InsightsPage: React.FC = () => {
  const { showToast } = useToast();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [insights, setInsights] = useState<FinancialInsight[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ summary: DashboardSummary; insights: FinancialInsight[] }>('/dashboard/summary')
      .then((res) => {
        setSummary(res.summary);
        setInsights(res.insights);
      })
      .catch((err) => {
        showToast(err instanceof ApiError ? err.message : 'Failed to load insights.', 'error');
      })
      .finally(() => setLoading(false));
  }, [showToast]);

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">
              Financial Insights & Recommendations
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Actionable record-keeping recommendations grounded strictly in your available transaction records.
            </p>
          </div>
          {summary?.hasDemoData && (
            <span className="rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-bold text-amber-900">
              DEMO DATA – FICTIONAL TRANSACTIONS
            </span>
          )}
        </div>

        <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 flex items-start gap-3 text-xs text-blue-900">
          <Info className="w-4 h-4 text-royal-600 shrink-0 mt-0.5" />
          <span>
            Every observation below is computed from your recorded inflows (
            <strong>{summary ? formatCurrency(summary.totalInflows) : '—'}</strong>), operating outflows (
            <strong>{summary ? formatCurrency(summary.totalOutflows) : '—'}</strong>), and{' '}
            <strong>{summary?.totalTransactions ?? 0}</strong> transaction record(s). CreditBridge makes no loan approval predictions.
          </span>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white p-8 border border-slate-200 text-sm text-slate-500">
            Generating recommendations from your records...
          </div>
        ) : (
          <div className="space-y-4">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-navy-900 text-tealaccent-500 flex items-center justify-center shrink-0">
                    <Lightbulb className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-royal-600">
                      {ins.type}
                    </span>
                    <h2 className="text-base font-bold text-navy-900">{ins.title}</h2>
                    <p className="text-sm text-slate-600 leading-relaxed">{ins.detail}</p>
                    <p className="text-xs font-medium text-tealaccent-600 pt-1 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Suggested Step: {ins.action}
                    </p>
                  </div>
                </div>

                <Link
                  to={ins.route}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50 transition-colors"
                >
                  Open
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};
