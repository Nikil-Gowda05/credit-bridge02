import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, Sparkles, LogIn } from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../services/api';

const DEMO_EMAIL = 'raju@creditbridge.demo';
const DEMO_PASSWORD = 'DemoPassword123!';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (searchParams.get('demo') === '1') {
      setEmail(DEMO_EMAIL);
      setPassword(DEMO_PASSWORD);
    }
  }, [searchParams]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      showToast('Welcome back to CreditBridge.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoQuickSignIn = async () => {
    setError('');
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setSubmitting(true);
    try {
      await login(DEMO_EMAIL, DEMO_PASSWORD);
      showToast('Signed in to Raju General Stores (Fictional Demo Account).', 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in to demo account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <Link to="/">
            <Logo size="lg" />
          </Link>
        </div>
        <h1 className="mt-6 text-center text-2xl sm:text-3xl font-bold text-navy-900">
          Sign in to CreditBridge
        </h1>
        <p className="mt-2 text-center text-sm text-slate-600">
          Access your business cash-flow profile and readiness overview
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md space-y-5">
        <div className="bg-white py-8 px-6 sm:px-8 shadow-sm rounded-2xl border border-slate-200">
          {error && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@business.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600 focus:border-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-royal-600 px-4 py-3 text-sm font-semibold text-white hover:bg-royal-700 disabled:opacity-60 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            New to CreditBridge?{' '}
            <Link to="/register" className="font-semibold text-royal-600 hover:text-royal-700">
              Create an account
            </Link>
          </p>
        </div>

        {/* Hackathon Demo Account Card */}
        <div className="rounded-2xl bg-navy-900 text-white p-5 shadow-md border border-navy-800">
          <div className="flex items-center gap-2 text-tealaccent-500 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            <span>Hackathon Demo Account (Fictional Data)</span>
          </div>
          <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
            Explore the seeded 7-month profile for <strong>Raju General Stores</strong> without
            connecting any real bank account.
          </p>
          <div className="mt-3 rounded-xl bg-navy-950/60 border border-white/10 p-3 text-xs font-mono text-slate-200 space-y-1">
            <div>Email: {DEMO_EMAIL}</div>
            <div>Password: {DEMO_PASSWORD}</div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={handleDemoQuickSignIn}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-tealaccent-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-tealaccent-500 disabled:opacity-60 transition-colors"
          >
            Sign In as Demo Account (Raju General Stores)
          </button>
        </div>
      </div>
    </div>
  );
};
