import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload,
  Sparkles,
  RefreshCw,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  Download,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';

interface ImportSummary {
  totalRecords: number;
  successfulImports: number;
  invalidRecords: number;
  duplicatesSkipped: number;
  dateRange: { start: string | null; end: string | null };
  dataSource: string;
  warnings: string[];
  rowErrors?: string[];
}

interface ImportHistoryRow {
  id: number;
  file_name: string;
  source: string;
  import_date: string;
  total_records: number;
  successful_records: number;
  failed_records: number;
  date_range_start: string | null;
  date_range_end: string | null;
  warnings: string | null;
}

const SAMPLE_CSV = `date,description,amount,transaction_type
2026-08-02,Daily Counter & UPI Sales,29500,income
2026-08-05,Monthly Shop Rent,14000,expense
2026-08-07,Metro Wholesale Grocery Stock,24200,expense
2026-08-09,BESCOM Electricity Utility Bill,3300,expense
2026-08-12,Local Tempo Delivery Transport,2100,expense
2026-08-15,Self Transfer to Personal Savings,8000,transfer
2026-08-18,NEFT Payment - Local Supplier #112,2600,expense`;

export const ImportPage: React.FC = () => {
  const { consent } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [uploadingCsv, setUploadingCsv] = useState(false);
  const [result, setResult] = useState<ImportSummary | null>(null);
  const [history, setHistory] = useState<ImportHistoryRow[]>([]);

  const loadHistory = async () => {
    try {
      const data = await api.get<{ imports: ImportHistoryRow[] }>('/transactions/imports');
      setHistory(data.imports);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleLoadDemo = async (reset = false) => {
    setLoadingDemo(true);
    try {
      const res = await api.post<{ message: string; summary: ImportSummary }>('/transactions/import', {
        mode: 'demo',
        reset,
      });
      setResult(res.summary);
      showToast(res.message, 'success');
      await loadHistory();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to load demo data.', 'error');
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleCsvUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      showToast('Please select a CSV file first.', 'error');
      return;
    }

    setUploadingCsv(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      const res = await api.post<{ message: string; summary: ImportSummary }>(
        '/transactions/import',
        formData
      );
      setResult(res.summary);
      showToast(res.message, 'success');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadHistory();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'CSV upload failed.', 'error');
    } finally {
      setUploadingCsv(false);
    }
  };

  const downloadSampleTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'creditbridge-sample-template.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Import Transactions</h1>
          <p className="text-sm text-slate-600 mt-1">
            Load fictional demo data covering 7 months or upload your own formatted CSV transaction file.
          </p>
        </div>

        {consent?.consent_status !== 'accepted' && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3 text-sm text-amber-900">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Data consent is required before importing.</strong> Please review and accept consent first.
              </div>
            </div>
            <Link
              to="/onboarding"
              className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Go to Consent Guide
            </Link>
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Option 1: Demo Data */}
          <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
                  <Sparkles className="w-3.5 h-3.5" />
                  Option 1 · Fictional Demo Data
                </span>
              </div>
              <h2 className="text-lg font-bold text-navy-900">
                Load 7 Months of Fictional Small-Shop Activity
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Generates realistic fictional records including daily counter/UPI sales, wholesale
                shop supplies, rent, electricity & internet utilities, transport, helper wages,
                excluded owner transfers, and uncategorized items to test review workflows.
              </p>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                <strong>Clear Demo Labeling:</strong> All generated records are tagged{' '}
                <code className="bg-slate-200 px-1 py-0.5 rounded">Demo Data (Fictional)</code> so
                they are never mistaken for real bank records.
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={loadingDemo}
                onClick={() => handleLoadDemo(false)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-3 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-tealaccent-500" />
                {loadingDemo ? 'Loading...' : 'Load Demo Transactions'}
              </button>
              <button
                type="button"
                disabled={loadingDemo}
                onClick={() => handleLoadDemo(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
                title="Clear existing demo entries and re-seed fresh demo dataset"
              >
                <RefreshCw className="w-4 h-4" />
                Reset Demo
              </button>
            </div>
          </div>

          {/* Option 2: CSV Upload */}
          <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-royal-600 bg-blue-50 px-3 py-1 rounded-full">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Option 2 · CSV Upload
                </span>
                <button
                  type="button"
                  onClick={downloadSampleTemplate}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-royal-600 hover:text-royal-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  Sample CSV
                </button>
              </div>
              <h2 className="text-lg font-bold text-navy-900">Upload a CSV Transaction File</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                CSV must include column headers:{' '}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">date</code> (YYYY-MM-DD),{' '}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">description</code>,{' '}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">amount</code>, and{' '}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">transaction_type</code>{' '}
                (income, expense, or transfer). Duplicate entries are automatically skipped.
              </p>
            </div>

            <form onSubmit={handleCsvUpload} className="space-y-3">
              <label className="block rounded-xl border-2 border-dashed border-slate-300 hover:border-royal-500 p-4 text-center cursor-pointer transition-colors bg-slate-50/70">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="sr-only"
                />
                <Upload className="w-6 h-6 text-royal-600 mx-auto mb-1.5" />
                <p className="text-sm font-medium text-slate-700">
                  {selectedFile ? selectedFile.name : 'Click to choose a .csv file'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Maximum file size: 5 MB</p>
              </label>

              <button
                type="submit"
                disabled={uploadingCsv || !selectedFile}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-royal-600 px-4 py-3 text-sm font-semibold text-white hover:bg-royal-700 disabled:opacity-50 transition-colors"
              >
                <Upload className="w-4 h-4" />
                {uploadingCsv ? 'Validating & Importing...' : 'Upload & Import CSV'}
              </button>
            </form>
          </div>
        </div>

        {/* Post-Import Summary Card */}
        {result && (
          <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-navy-900">Import Summary</h3>
              </div>
              <div className="flex gap-2">
                <Link
                  to="/transactions"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Review Categories
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-royal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-royal-700"
                >
                  Open Dashboard
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <p className="text-xs text-slate-500">Total Records</p>
                <p className="text-lg font-bold text-navy-900 tabular-nums">{result.totalRecords}</p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3 border border-emerald-100">
                <p className="text-xs text-emerald-700">Successful Imports</p>
                <p className="text-lg font-bold text-emerald-800 tabular-nums">{result.successfulImports}</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-3 border border-rose-100">
                <p className="text-xs text-rose-700">Invalid Records</p>
                <p className="text-lg font-bold text-rose-800 tabular-nums">{result.invalidRecords}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <p className="text-xs text-slate-500">Duplicates Skipped</p>
                <p className="text-lg font-bold text-slate-800 tabular-nums">{result.duplicatesSkipped}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100 col-span-2 sm:col-span-1">
                <p className="text-xs text-slate-500">Date Range</p>
                <p className="text-xs font-bold text-navy-900 mt-1">
                  {result.dateRange.start ? `${result.dateRange.start} → ${result.dateRange.end}` : 'N/A'}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600">
              <strong>Data Source:</strong> {result.dataSource}
            </p>

            {result.warnings.length > 0 && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-1">
                <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  Missing-Data & Import Warnings
                </p>
                <ul className="text-xs text-amber-800 list-disc list-inside space-y-0.5">
                  {result.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.rowErrors && result.rowErrors.length > 0 && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 space-y-1">
                <p className="text-xs font-bold text-red-900">Row Validation Details</p>
                <ul className="text-xs text-red-800 list-disc list-inside space-y-0.5">
                  {result.rowErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Import History */}
        <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
          <h3 className="text-base font-bold text-navy-900 mb-4">Recent Import History</h3>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500">No imports recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                    <th className="py-2.5 pr-4">File / Batch</th>
                    <th className="py-2.5 pr-4">Source</th>
                    <th className="py-2.5 pr-4">Imported</th>
                    <th className="py-2.5 pr-4">Date Span</th>
                    <th className="py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td className="py-2.5 pr-4 font-medium text-navy-900">{h.file_name}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{h.source}</td>
                      <td className="py-2.5 pr-4 tabular-nums">
                        <span className="text-emerald-700 font-semibold">{h.successful_records}</span> / {h.total_records}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600">
                        {h.date_range_start ? `${h.date_range_start} to ${h.date_range_end}` : '—'}
                      </td>
                      <td className="py-2.5 text-slate-500">{h.import_date.slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
};
