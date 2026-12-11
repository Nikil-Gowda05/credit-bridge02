import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  TrendingUp,
  Eye,
  Activity,
  Database,
  ArrowRight,
  Info,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import { EducationalIndicatorResponse } from '../types';

const DIMENSION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  income_consistency: TrendingUp,
  expense_visibility: Eye,
  cash_flow_trend: Activity,
  data_completeness: Database,
};

export const IndicatorPage: React.FC = () => {
  const { showToast } = useToast();
  const [data, setData] = useState<EducationalIndicatorResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<EducationalIndicatorResponse>('/indicator')
      .then(setData)
      .catch((err) => {
        showToast(err instanceof ApiError ? err.message : 'Failed to load indicator.', 'error');
      })
      .finally(() => setLoading(false));
  }, [showToast]);

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">
              Understand Your Financial Activity
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Transparent, educational observations derived directly from your recorded transactions.
            </p>
          </div>
          {data?.isDemoData && (
            <span className="rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-bold text-amber-900">
              DEMO DATA – FICTIONAL TRANSACTIONS
            </span>
          )}
        </div>

        {/* Prominent Required Disclaimer */}
        <div className="rounded-2xl bg-navy-900 text-white p-5 border border-navy-800 shadow-md flex items-start gap-3.5">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Important Educational Disclaimer
            </p>
            <p className="text-sm font-medium leading-relaxed">
              {data?.disclaimer ||
                'This educational indicator is not a credit score, credit decision, loan approval, or guarantee of access to credit.'}
            </p>
            <p className="text-xs text-slate-300">
              CreditBridge does not assign numerical credit scores, invent lending weights, or rank businesses.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white p-8 border border-slate-200 text-sm text-slate-500">
            Calculating educational observations...
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {data?.dimensions.map((dim) => {
              const Icon = DIMENSION_ICONS[dim.key] || Info;
              return (
                <div
                  key={dim.key}
                  className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm flex flex-col space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-navy-900 text-white flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-navy-900">{dim.title}</h2>
                        <span className="inline-block mt-1 rounded-full bg-blue-50 text-royal-700 px-2.5 py-0.5 text-xs font-semibold">
                          {dim.observationLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-800 font-medium bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                    {dim.summaryText}
                  </p>

                  <div className="space-y-3 text-xs leading-relaxed text-slate-600">
                    <div>
                      <p className="font-bold text-navy-900 uppercase tracking-wider text-[11px]">
                        What It Means
                      </p>
                      <p className="mt-0.5">{dim.whatItMeans}</p>
                    </div>
                    <div>
                      <p className="font-bold text-navy-900 uppercase tracking-wider text-[11px]">
                        How It Is Observed
                      </p>
                      <p className="mt-0.5">{dim.howObserved}</p>
                    </div>
                    <div>
                      <p className="font-bold text-navy-900 uppercase tracking-wider text-[11px]">
                        Contributing Transactions
                      </p>
                      <p className="mt-0.5">{dim.contributingTransactions}</p>
                    </div>
                    <div>
                      <p className="font-bold text-amber-800 uppercase tracking-wider text-[11px]">
                        Limitations
                      </p>
                      <p className="mt-0.5 text-amber-900/90">{dim.limitations}</p>
                    </div>
                    <div className="rounded-xl bg-teal-50 border border-teal-100 p-3">
                      <p className="font-bold text-tealaccent-600 uppercase tracking-wider text-[11px]">
                        What You Can Improve
                      </p>
                      <p className="mt-0.5 text-slate-700">{dim.howToImprove}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap justify-between items-center gap-4 rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
          <p className="text-sm text-slate-600">
            Want to see data-backed record-keeping steps or export a summary report?
          </p>
          <div className="flex gap-3">
            <Link
              to="/insights"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              View Recommendations
            </Link>
            <Link
              to="/reports"
              className="inline-flex items-center gap-1.5 rounded-xl bg-royal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-royal-700"
            >
              Generate Summary Report
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
