import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2, Save } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import { Business, User } from '../types';

interface ProfileResponse {
  user: User;
  business: Business;
  completion: {
    completedFields: number;
    totalFields: number;
    percent: number;
    status: string;
  };
}

export const ProfilePage: React.FC = () => {
  const { refreshSession } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    businessName: '',
    businessType: '',
    location: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get<ProfileResponse>('/profile')
      .then((data) => {
        setProfile(data);
        setForm({
          fullName: data.user.full_name || '',
          phone: data.user.phone || '',
          businessName: data.business?.business_name || '',
          businessType: data.business?.business_type || '',
          location: data.business?.location || '',
        });
      })
      .catch((err) => {
        showToast(err instanceof ApiError ? err.message : 'Failed to load profile.', 'error');
      })
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.put<ProfileResponse>('/profile', form);
      setProfile(updated);
      await refreshSession();
      showToast('Business profile updated successfully.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Business Profile</h1>
            <p className="text-sm text-slate-600 mt-1">
              Manage your owner and small-business details included on financial summaries.
            </p>
          </div>
          {profile && (
            <div className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-2 text-xs font-semibold text-navy-900 shadow-sm">
              <CheckCircle2
                className={`w-4 h-4 ${
                  profile.completion.percent === 100 ? 'text-emerald-600' : 'text-amber-500'
                }`}
              />
              <span>
                Profile {profile.completion.status} ({profile.completion.percent}%)
              </span>
            </div>
          )}
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white p-8 border border-slate-200 text-sm text-slate-500">
            Loading profile...
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Overview Card */}
            <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-navy-900 text-white flex items-center justify-center">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-navy-900">{profile?.business?.business_name}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{profile?.business?.business_type}</p>
              </div>
              <div className="space-y-2 pt-3 border-t border-slate-100 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Owner</span>
                  <span className="font-semibold text-slate-800">{profile?.user.full_name}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Email</span>
                  <span className="font-semibold text-slate-800 truncate">{profile?.user.email}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Location</span>
                  <span className="font-semibold text-slate-800">{profile?.business?.location}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Account Created</span>
                  <span className="font-semibold text-slate-800">
                    {profile?.user.created_at?.slice(0, 10)}
                  </span>
                </div>
              </div>
              <div className="pt-2">
                <div className="flex justify-between text-xs font-medium text-slate-600 mb-1.5">
                  <span>Completion</span>
                  <span>
                    {profile?.completion.completedFields}/{profile?.completion.totalFields} fields
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-tealaccent-600 rounded-full transition-all"
                    style={{ width: `${profile?.completion.percent || 0}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Edit Form */}
            <div className="lg:col-span-2 rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
              <h2 className="text-base font-bold text-navy-900 mb-4">Edit Business Details</h2>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Owner Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Business Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.businessName}
                    onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Business Type
                    </label>
                    <input
                      type="text"
                      required
                      value={form.businessType}
                      onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Business Location
                    </label>
                    <input
                      type="text"
                      required
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-royal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-royal-700 disabled:opacity-60 transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};
