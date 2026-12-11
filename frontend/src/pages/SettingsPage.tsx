import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  KeyRound,
  Trash2,
  LogOut,
  Building2,
  Database,
  AlertTriangle,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError, setStoredToken } from '../services/api';
import { ConsentState } from '../types';

export const SettingsPage: React.FC = () => {
  const { user, business, consent, setConsentState, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [updatingPwd, setUpdatingPwd] = useState(false);
  const [processingConsent, setProcessingConsent] = useState(false);
  const [deletingData, setDeletingData] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (passwords.newPassword !== passwords.confirmNewPassword) {
      showToast('New password and confirmation do not match.', 'error');
      return;
    }

    setUpdatingPwd(true);
    try {
      await api.put('/auth/password', passwords);
      setPasswords({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to update password.', 'error');
    } finally {
      setUpdatingPwd(false);
    }
  };

  const handleToggleConsent = async (status: 'accepted' | 'revoked') => {
    setProcessingConsent(true);
    try {
      const res = await api.put<{ message: string; consent: ConsentState }>('/consent', { status });
      setConsentState(res.consent);
      showToast(res.message, status === 'accepted' ? 'success' : 'info');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to update consent.', 'error');
    } finally {
      setProcessingConsent(false);
    }
  };

  const handleDeleteTransactions = async () => {
    if (
      !window.confirm(
        'Are you sure you want to delete ALL transaction records and import logs for this account? Your business profile will stay intact.'
      )
    ) {
      return;
    }

    setDeletingData(true);
    try {
      const res = await api.del<{ message: string }>('/transactions');
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to delete transaction data.', 'error');
    } finally {
      setDeletingData(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (
      !window.confirm(
        'PERMANENT ACTION: Delete your account, business profile, consent history, and all transactions? This cannot be undone.'
      )
    ) {
      return;
    }

    setDeletingAccount(true);
    try {
      await api.del('/account');
      setStoredToken(null);
      await logout();
      showToast('Account permanently deleted.', 'info');
      navigate('/');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to delete account.', 'error');
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900">Settings & Privacy</h1>
          <p className="text-sm text-slate-600 mt-1">
            Control your profile, account security, data-processing consent, and stored records.
          </p>
        </div>

        {/* Profile & Data Source Info */}
        <div className="grid sm:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-navy-900 font-bold text-base">
              <Building2 className="w-5 h-5 text-royal-600" />
              <h2>Account & Business Profile</h2>
            </div>
            <div className="text-xs space-y-1.5 text-slate-600">
              <p>
                <strong>Owner:</strong> {user?.full_name} ({user?.email})
              </p>
              <p>
                <strong>Business:</strong> {business?.business_name} · {business?.business_type}
              </p>
              <p>
                <strong>Location:</strong> {business?.location}
              </p>
            </div>
            <Link
              to="/profile"
              className="inline-block rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
            >
              Edit Business Profile
            </Link>
          </div>

          <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-navy-900 font-bold text-base">
              <Database className="w-5 h-5 text-tealaccent-600" />
              <h2>Data Source Information</h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              CreditBridge only processes fictional demo records, CSV files you upload, or manual
              entries you create. It does not connect to live bank APIs or collect banking passwords.
            </p>
            <Link
              to="/import"
              className="inline-block rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
            >
              Manage Imports
            </Link>
          </div>
        </div>

        {/* Consent Management */}
        <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-navy-900 font-bold text-base">
              <ShieldCheck className="w-5 h-5 text-royal-600" />
              <h2>Consent Management</h2>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                consent?.consent_status === 'accepted'
                  ? 'bg-emerald-100 text-emerald-800'
                  : consent?.consent_status === 'revoked'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              Status: {consent?.consent_status || 'pending'}
            </span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {consent?.consent_status === 'accepted'
              ? `Consent granted on ${consent.consent_date?.slice(0, 10) || 'record'}. Revoking consent blocks new imports until granted again.`
              : consent?.consent_status === 'revoked'
              ? `Consent was revoked on ${consent.revoked_at?.slice(0, 10) || 'record'}. You may grant consent again at any time.`
              : 'Consent has not been granted yet.'}
          </p>
          <div className="flex flex-wrap gap-3">
            {consent?.consent_status === 'accepted' ? (
              <button
                type="button"
                disabled={processingConsent}
                onClick={() => handleToggleConsent('revoked')}
                className="rounded-xl border border-rose-300 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
              >
                Revoke Consent
              </button>
            ) : (
              <button
                type="button"
                disabled={processingConsent}
                onClick={() => handleToggleConsent('accepted')}
                className="rounded-xl bg-royal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-royal-700 disabled:opacity-60"
              >
                Accept Consent
              </button>
            )}
          </div>
        </div>

        {/* Change Password */}
        <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-navy-900 font-bold text-base">
            <KeyRound className="w-5 h-5 text-royal-600" />
            <h2>Change Password</h2>
          </div>
          <form onSubmit={handleChangePassword} className="grid sm:grid-cols-3 gap-4">
            <input
              type="password"
              required
              placeholder="Current password"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600"
            />
            <input
              type="password"
              required
              placeholder="New password (min 8 chars)"
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600"
            />
            <input
              type="password"
              required
              placeholder="Confirm new password"
              value={passwords.confirmNewPassword}
              onChange={(e) => setPasswords({ ...passwords, confirmNewPassword: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600"
            />
            <div className="sm:col-span-3 flex justify-end">
              <button
                type="submit"
                disabled={updatingPwd}
                className="rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
              >
                {updatingPwd ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>

        {/* Data Deletion & Logout */}
        <div className="rounded-2xl bg-white p-6 border border-rose-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-rose-800 font-bold text-base">
            <AlertTriangle className="w-5 h-5" />
            <h2>Data Deletion & Session Controls</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={deletingData}
              onClick={handleDeleteTransactions}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-300 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
            >
              <Trash2 className="w-4 h-4" />
              {deletingData ? 'Deleting...' : 'Delete Transaction Data'}
            </button>

            <button
              type="button"
              disabled={deletingAccount}
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              <Trash2 className="w-4 h-4" />
              {deletingAccount ? 'Deleting Account...' : 'Delete Account Permanently'}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="ml-auto inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
