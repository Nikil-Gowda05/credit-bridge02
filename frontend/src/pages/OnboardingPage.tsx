import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, FileSpreadsheet, Sparkles, ArrowRight, Lock } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import { ConsentState } from '../types';

export const OnboardingPage: React.FC = () => {
  const { consent, setConsentState } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [agreed, setAgreed] = useState(consent?.consent_status === 'accepted');
  const [dataChoice, setDataChoice] = useState<'demo' | 'csv'>('demo');
  const [submitting, setSubmitting] = useState(false);

  const handleContinue = async () => {
    if (!agreed) {
      showToast('Please check the explicit consent box to proceed.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.put<{ consent: ConsentState }>('/consent', { status: 'accepted' });
      setConsentState(res.consent);

      if (dataChoice === 'demo') {
        await api.post('/transactions/import', { mode: 'demo', reset: false });
        showToast('Consent saved and fictional demo transactions loaded!', 'success');
        navigate('/dashboard');
      } else {
        showToast('Consent saved! Upload your CSV file on the Import page.', 'success');
        navigate('/import');
      }
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to complete onboarding.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async () => {
    setSubmitting(true);
    try {
      const res = await api.put<{ consent: ConsentState }>('/consent', { status: 'revoked' });
      setConsentState(res.consent);
      setAgreed(false);
      showToast('Consent has been revoked.', 'info');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to revoke consent.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-royal-600 bg-blue-50 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Onboarding & Informed Consent
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 mt-3">
            How CreditBridge Organizes Your Data
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Review how information is processed before loading demo records or importing CSV files.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {[
            {
              title: 'What Information Is Used',
              text: 'Only the transaction date, description, amount, type (income/expense/transfer), and your business profile details. CreditBridge never asks for real bank logins or passwords.',
            },
            {
              title: 'Why Transactions Are Organized',
              text: 'Grouping scattered receipts and entries into monthly inflows, operating outflows, and cash-flow trends makes daily business activity easier to understand and share.',
            },
            {
              title: 'How Categories Are Assigned',
              text: 'Transparent keyword rules suggest categories (Sales, Supplies, Rent, Utilities, Transport, Transfers). You can correct any category manually at any time.',
            },
            {
              title: 'What the Educational Indicator Means',
              text: 'It summarizes four descriptive observations (Income Consistency, Expense Visibility, Cash-Flow Trend, Data Completeness). It is NOT a credit score or loan decision.',
            },
          ].map((card) => (
            <div key={card.title} className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
              <h2 className="text-sm font-bold text-navy-900">{card.title}</h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">{card.text}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-navy-900">What Is Included in the Financial Summary</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Exported summaries include your business profile, selected reporting period, total
            eligible inflows, operating outflows, net cash flow (with internal transfers excluded),
            expense breakdown, data completeness warnings, and educational indicator explanations.
          </p>
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-700">
            <Lock className="w-4 h-4 text-royal-600 shrink-0" />
            <span>
              You remain in full control. You can review or revoke consent, delete transactions, or delete your account at any time in Privacy Settings.
            </span>
          </div>
        </div>

        {/* Consent Checkbox & Starting Data Option */}
        <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-5">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-royal-600 focus:ring-royal-600"
            />
            <span className="text-sm text-slate-800 leading-relaxed">
              <strong>I give explicit consent</strong> for CreditBridge to organize and calculate
              cash-flow summaries from the fictional demo data or CSV transaction files I choose to
              load. I understand CreditBridge is an educational prototype, not a lender or credit
              bureau.
            </span>
          </label>

          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Choose How to Start
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setDataChoice('demo')}
                className={`text-left rounded-xl p-4 border-2 transition-all ${
                  dataChoice === 'demo'
                    ? 'border-royal-600 bg-blue-50/50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-navy-900">
                    <Sparkles className="w-4 h-4 text-royal-600" />
                    Load Fictional Demo Data
                  </span>
                  {dataChoice === 'demo' && <CheckCircle2 className="w-4 h-4 text-royal-600" />}
                </div>
                <p className="text-xs text-slate-600 mt-1.5">
                  Explore 7 months of realistic fictional shop transactions right away.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setDataChoice('csv')}
                className={`text-left rounded-xl p-4 border-2 transition-all ${
                  dataChoice === 'csv'
                    ? 'border-royal-600 bg-blue-50/50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-navy-900">
                    <FileSpreadsheet className="w-4 h-4 text-tealaccent-600" />
                    Upload CSV Transactions
                  </span>
                  {dataChoice === 'csv' && <CheckCircle2 className="w-4 h-4 text-royal-600" />}
                </div>
                <p className="text-xs text-slate-600 mt-1.5">
                  Import your own CSV file with Date, Description, Amount, and Transaction Type.
                </p>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {consent?.consent_status === 'accepted' ? (
              <button
                type="button"
                disabled={submitting}
                onClick={handleRevoke}
                className="rounded-xl border border-rose-300 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors"
              >
                Revoke Existing Consent
              </button>
            ) : (
              <span className="text-xs text-slate-500">
                Current consent status: <strong>{consent?.consent_status || 'pending'}</strong>
              </span>
            )}

            <button
              type="button"
              disabled={submitting || !agreed}
              onClick={handleContinue}
              className="inline-flex items-center gap-2 rounded-xl bg-royal-600 px-6 py-3 text-sm font-semibold text-white hover:bg-royal-700 disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Processing...' : 'Save Consent & Continue'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
