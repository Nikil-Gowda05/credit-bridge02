import React, { useState } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Upload,
  TableProperties,
  Compass,
  Lightbulb,
  FileText,
  Building2,
  Settings,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/import', label: 'Import Data', icon: Upload },
  { to: '/transactions', label: 'Transactions', icon: TableProperties },
  { to: '/indicator', label: 'Readiness Indicator', icon: Compass },
  { to: '/insights', label: 'Insights', icon: Lightbulb },
  { to: '/reports', label: 'Summary & Export', icon: FileText },
  { to: '/profile', label: 'Business Profile', icon: Building2 },
  { to: '/onboarding', label: 'Consent Guide', icon: ShieldCheck },
  { to: '/settings', label: 'Settings & Privacy', icon: Settings },
];

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, business, consent, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-navy-900 text-slate-200">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <Link to="/" onClick={() => setMobileOpen(false)}>
          <Logo variant="light" size="md" />
        </Link>
        <button
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {business && (
        <div className="px-5 py-4 border-b border-white/10 bg-navy-950/40">
          <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Active Business</p>
          <p className="text-sm font-semibold text-white truncate mt-0.5">{business.business_name}</p>
          <p className="text-xs text-slate-400 truncate">{business.business_type}</p>
        </div>
      )}

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-royal-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        {consent?.consent_status !== 'accepted' && (
          <Link
            to="/onboarding"
            onClick={() => setMobileOpen(false)}
            className="block rounded-xl bg-amber-500/15 border border-amber-400/30 px-3 py-2 text-xs text-amber-200 hover:bg-amber-500/20 transition-colors"
          >
            Consent is currently <strong>{consent?.consent_status || 'pending'}</strong>. Review consent settings.
          </Link>
        )}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{user?.full_name}</p>
            <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 no-print sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between no-print">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="Open navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Logo size="sm" />
          <div className="w-8" />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-500 no-print">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <span>
              <strong>CreditBridge</strong> — Educational Financial Readiness & Cash-Flow Organization Prototype.
            </span>
            <span>
              Not a lender. Does not generate an official credit score or approve/reject loans.
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
};
