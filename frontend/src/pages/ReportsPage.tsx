import React, { useEffect, useState, useCallback } from 'react';
import {
  FileDown,
  FileSpreadsheet,
  Printer,
  Share2,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useToast } from '../context/ToastContext';
import { api, ApiError, formatCurrency } from '../services/api';
import { CategoryBreakdownItem, DashboardSummary, MonthlyTrend } from '../types';

interface ReportPayload {
  generatedAt: string;
  disclaimer: string;
  profile: {
    ownerName: string;
    email: string;
    phone: string;
    businessName: string;
    businessType: string;
    location: string;
    consentStatus: string;
  };
  reportingPeriod: {
    startDate: string | null;
    endDate: string | null;
  };
  summary: DashboardSummary;
  trends: MonthlyTrend[];
  categories: CategoryBreakdownItem[];
  indicator: {
    disclaimer: string;
    dimensions: Array<{
      title: string;
      observationLabel: string;
      summaryText: string;
    }>;
  };
  transactionsCount: number;
}

export const ReportsPage: React.FC = () => {
  const { showToast } = useToast();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState<ReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<'pdf' | 'csv' | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (startDate) qs.set('startDate', startDate);
      if (endDate) qs.set('endDate', endDate);
      const query = qs.toString() ? `?${qs.toString()}` : '';
      const data = await api.get<ReportPayload>(`/reports/summary${query}`);
      setReport(data);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to load summary report.', 'error');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, showToast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const buildExportQuery = (format: 'pdf' | 'csv') => {
    const qs = new URLSearchParams({ format });
    if (startDate) qs.set('startDate', startDate);
    if (endDate) qs.set('endDate', endDate);
    return `/reports/export?${qs.toString()}`;
  };

  const handleDownloadPdf = async () => {
    setDownloading('pdf');
    try {
      await api.downloadFile(buildExportQuery('pdf'), 'creditbridge-financial-summary.pdf');
      showToast('PDF financial summary downloaded.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'PDF download failed.', 'error');
    } finally {
      setDownloading(null);
    }
  };

  const handleDownloadCsv = async () => {
    setDownloading('csv');
    try {
      await api.downloadFile(buildExportQuery('csv'), 'creditbridge-transactions.csv');
      showToast('Transactions exported as CSV.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'CSV export failed.', 'error');
    } finally {
      setDownloading(null);
    }
  };

  const handleShareSummary = async () => {
    if (!report) return;
    const textSummary = [
      `CreditBridge Financial Activity Summary${report.summary.hasDemoData ? ' (DEMO DATA - FICTIONAL)' : ''}`,
      `Business: ${report.profile.businessName} (${report.profile.businessType}, ${report.profile.location})`,
      `Owner: ${report.profile.ownerName}`,
      `Period: ${report.reportingPeriod.startDate || 'N/A'} to ${report.reportingPeriod.endDate || 'N/A'}`,
      `Total Eligible Inflows: ${formatCurrency(report.summary.totalInflows)}`,
      `Total Operating Outflows: ${formatCurrency(report.summary.totalOutflows)}`,
      `Net Cash Flow: ${formatCurrency(report.summary.netCashFlow)}`,
      `Recurring Expense Share: ${report.summary.recurringExpenseShare}%`,
      `Note: ${report.disclaimer}`,
    ].join('\n');

    try {
      if (navigator.share) {
        await navigator.share({
          title: `${report.profile.businessName} - CreditBridge Summary`,
          text: textSummary,
        });
        showToast('Summary shared.', 'success');
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(textSummary);
        showToast('Formatted financial summary copied to clipboard for sharing.', 'success');
      } else {
        showToast('Sharing is not supported in this browser.', 'info');
      }
    } catch {
      // User cancelled native share dialog or clipboard blocked
    }
  };

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Action Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 no-print">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">
              Financial Summary & Export
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Review, print, download as PDF/CSV, or copy a structured summary of your business activity.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading === 'pdf'}
              className="inline-flex items-center gap-2 rounded-xl bg-royal-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-royal-700 disabled:opacity-60"
            >
              <FileDown className="w-4 h-4" />
              {downloading === 'pdf' ? 'Generating PDF...' : 'Download PDF'}
            </button>

            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={downloading === 'csv'}
              className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
            >
              <FileSpreadsheet className="w-4 h-4" />
              {downloading === 'csv' ? 'Exporting...' : 'Export CSV'}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>

            <button
              type="button"
              onClick={handleShareSummary}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Share2 className="w-4 h-4" />
              Share Summary
            </button>
          </div>
        </div>

        {/* Date Filter Bar */}
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm flex flex-wrap items-center gap-4 no-print">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Reporting Period:
          </span>
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5"
            />
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="text-royal-600 font-semibold hover:underline ml-2"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Printable Report Sheet */}
        {loading ? (
          <div className="rounded-2xl bg-white p-8 border border-slate-200 text-sm text-slate-500">
            Preparing financial summary...
          </div>
        ) : (
          report && (
            <div className="rounded-2xl bg-white p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6 print-container">
              {report.summary.hasDemoData && (
                <div className="rounded-xl bg-amber-100 border border-amber-300 px-4 py-2.5 text-xs font-bold text-amber-900 text-center tracking-wide">
                  DEMO REPORT – CONTAINS FICTIONAL TRANSACTIONS (NOT REAL FINANCIAL STATEMENTS)
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-royal-600">
                    CreditBridge Financial Activity Summary
                  </p>
                  <h2 className="text-2xl font-bold text-navy-900 mt-1">
                    {report.profile.businessName}
                  </h2>
                  <p className="text-sm text-slate-600">
                    Owner: {report.profile.ownerName} · {report.profile.businessType} ·{' '}
                    {report.profile.location}
                  </p>
                </div>
                <div className="text-xs text-slate-500 sm:text-right space-y-1">
                  <p>
                    <strong>Period:</strong> {report.reportingPeriod.startDate || 'N/A'} to{' '}
                    {report.reportingPeriod.endDate || 'N/A'}
                  </p>
                  <p>
                    <strong>Generated:</strong> {report.generatedAt.slice(0, 10)}
                  </p>
                  <p>
                    <strong>Data Source:</strong> {report.summary.dataSources.join(', ') || 'None'}
                  </p>
                </div>
              </div>

              {/* Key Totals */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                  <p className="text-xs text-slate-500">Total Inflows</p>
                  <p className="text-lg font-bold text-emerald-700 mt-1 tabular-nums">
                    {formatCurrency(report.summary.totalInflows)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                  <p className="text-xs text-slate-500">Total Outflows</p>
                  <p className="text-lg font-bold text-rose-700 mt-1 tabular-nums">
                    {formatCurrency(report.summary.totalOutflows)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                  <p className="text-xs text-slate-500">Net Cash Flow</p>
                  <p className="text-lg font-bold text-navy-900 mt-1 tabular-nums">
                    {formatCurrency(report.summary.netCashFlow)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                  <p className="text-xs text-slate-500">Recurring Expense Share</p>
                  <p className="text-lg font-bold text-navy-900 mt-1 tabular-nums">
                    {report.summary.recurringExpenseShare}%
                  </p>
                </div>
              </div>

              {/* Categories & Monthly Trends */}
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-bold text-navy-900 mb-3">Expense Categories</h3>
                  {report.categories.length === 0 ? (
                    <p className="text-xs text-slate-500">No operating expenses recorded.</p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {report.categories.map((cat) => (
                        <div
                          key={cat.category}
                          className="flex justify-between py-1.5 border-b border-slate-100"
                        >
                          <span className="font-medium text-slate-700">
                            {cat.category} ({cat.count})
                          </span>
                          <span className="font-semibold text-navy-900 tabular-nums">
                            {formatCurrency(cat.total)} ({cat.percentage}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-sm font-bold text-navy-900 mb-3">Monthly Trends</h3>
                  {report.trends.length === 0 ? (
                    <p className="text-xs text-slate-500">No monthly activity recorded.</p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {report.trends.map((m) => (
                        <div
                          key={m.month}
                          className="flex justify-between py-1.5 border-b border-slate-100 tabular-nums"
                        >
                          <span className="font-medium text-slate-700">{m.month}</span>
                          <span>
                            <span className="text-emerald-700">+{formatCurrency(m.inflows)}</span> /{' '}
                            <span className="text-rose-700">-{formatCurrency(m.outflows)}</span>{' '}
                            <strong className="text-navy-900 ml-1">
                              (Net {formatCurrency(m.netCashFlow)})
                            </strong>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Data Completeness & Warnings */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                <h3 className="text-sm font-bold text-navy-900">
                  Data Completeness ({report.summary.completeness.coveredMonths} of{' '}
                  {report.summary.completeness.expectedMonths} months covered)
                </h3>
                {report.summary.completeness.warnings.length > 0 && (
                  <div className="space-y-1 text-xs text-amber-900">
                    {report.summary.completeness.warnings.map((w, idx) => (
                      <p key={idx} className="flex items-start gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {/* Educational Indicator Summary */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-navy-900">
                  Educational Financial Readiness Observations
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {report.indicator.dimensions.map((d) => (
                    <div key={d.title} className="rounded-xl border border-slate-200 p-3.5 text-xs">
                      <p className="font-bold text-navy-900">
                        {d.title}: <span className="text-royal-600">{d.observationLabel}</span>
                      </p>
                      <p className="text-slate-600 mt-1 leading-relaxed">{d.summaryText}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Disclaimer */}
              <div className="rounded-xl bg-navy-900 text-slate-200 p-4 text-xs flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{report.disclaimer}</span>
              </div>
            </div>
          )
        )}
      </div>
    </AppLayout>
  );
};
