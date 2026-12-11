import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  Eye,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div id="home" className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="shrink-0">
            <Logo size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#home" className="hover:text-navy-900 transition-colors">
              Home
            </a>
            <a href="#how-it-works" className="hover:text-navy-900 transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-navy-900 transition-colors">
              Features
            </a>
            <a href="#about" className="hover:text-navy-900 transition-colors">
              About
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800 transition-colors"
              >
                Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-semibold text-slate-700 hover:text-navy-900 px-3 py-2 rounded-lg transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-royal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-700 shadow-sm transition-colors"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(29,78,216,0.32),_transparent_55%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 relative">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-xs font-medium text-tealaccent-500">
                <ShieldCheck className="w-4 h-4" />
                <span>Owner-Controlled Financial Readiness Prototype</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
                Make Every Transaction Count.
              </h1>

              <p className="text-lg sm:text-xl text-slate-300 max-w-2xl leading-relaxed">
                Turn everyday business activity into a clearer picture of financial readiness.
              </p>

              <p className="text-sm sm:text-base text-slate-400 max-w-2xl leading-relaxed">
                Built for small shop owners, microbusinesses, and sole proprietors whose daily
                revenue is real—even when formal credit histories or organized books are missing.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-royal-600 px-6 py-3.5 text-sm font-semibold text-white hover:bg-royal-500 shadow-lg shadow-royal-600/25 transition-all"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/login?demo=1"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 border border-white/20 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/15 transition-all"
                >
                  Explore Demo
                </Link>
              </div>

              <p className="text-xs text-slate-400 pt-1">
                Educational tool only. CreditBridge is not a lender and does not issue credit scores or loan approvals.
              </p>
            </div>

            {/* Clean Architectural Preview Card (not fake stats—explicitly labeled illustrative workflow preview) */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-white text-slate-900 p-6 shadow-2xl border border-slate-200/80 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-royal-600">
                      Sample Demo Workspace
                    </p>
                    <h3 className="text-base font-bold text-navy-900 mt-0.5">Raju General Stores</h3>
                  </div>
                  <span className="rounded-full bg-amber-100 text-amber-800 px-2.5 py-1 text-[11px] font-semibold">
                    Fictional Demo Mode
                  </span>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <FileSpreadsheet className="w-5 h-5 text-royal-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-navy-900">1. Organized Cash-Flow Records</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Import CSV statements or explore 7 months of seeded shop transactions.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <BarChart3 className="w-5 h-5 text-tealaccent-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-navy-900">2. Transparent Categorization</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Separates sales, rent, supplies, and utilities while excluding internal transfers.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <Eye className="w-5 h-5 text-royal-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-navy-900">3. Explainable Readiness Insights</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Four plain-English dimensions plus downloadable PDF and CSV summaries.
                      </p>
                    </div>
                  </div>
                </div>

                <Link
                  to="/login?demo=1"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 transition-colors"
                >
                  Launch Raju General Stores Demo
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section className="py-16 lg:py-20 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="rounded-2xl bg-white p-8 border border-slate-200 shadow-sm">
              <span className="inline-block text-xs font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-3 py-1 rounded-full">
                The Challenge
              </span>
              <h2 className="text-2xl font-bold text-navy-900 mt-4">
                Active businesses often remain financially invisible
              </h2>
              <p className="text-slate-600 mt-3 leading-relaxed">
                Small shop owners, microbusinesses, and first-time borrowers frequently earn steady
                daily revenue, yet their financial records are scattered across informal receipts,
                mixed personal transfers, and uncategorized entries. Without organized records,
                communicating business stability becomes difficult.
              </p>
            </div>

            <div className="rounded-2xl bg-white p-8 border border-slate-200 shadow-sm">
              <span className="inline-block text-xs font-bold uppercase tracking-wider text-tealaccent-600 bg-teal-50 px-3 py-1 rounded-full">
                The CreditBridge Approach
              </span>
              <h2 className="text-2xl font-bold text-navy-900 mt-4">
                Structured, owner-controlled cash-flow clarity
              </h2>
              <p className="text-slate-600 mt-3 leading-relaxed">
                CreditBridge lets business owners import CSV records or test fictional demo data
                under explicit consent. It organizes inflows and operating expenses, excludes
                non-business transfers, highlights data gaps, and produces transparent educational
                observations and exportable summaries—without pretending to be a credit bureau or lender.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-royal-600">How It Works</p>
            <h2 className="text-3xl font-bold text-navy-900 mt-2">
              From scattered entries to an organized financial profile
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-10">
            {[
              {
                step: '01',
                title: 'Consent & Profile',
                desc: 'Create your business profile and review exactly how your transaction records will be used.',
              },
              {
                step: '02',
                title: 'Import CSV or Demo',
                desc: 'Upload a standard transaction CSV or load 6+ months of clearly labeled fictional shop data.',
              },
              {
                step: '03',
                title: 'Review & Categorize',
                desc: 'Inspect rule-based categories (Sales, Rent, Supplies, Utilities, Transfers) and correct any item.',
              },
              {
                step: '04',
                title: 'Understand & Export',
                desc: 'Explore cash-flow trends, four educational readiness dimensions, and download PDF or CSV reports.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 p-6 bg-slate-50/60 hover:bg-white hover:shadow-md transition-all"
              >
                <span className="text-xs font-bold text-royal-600 bg-blue-50 px-2.5 py-1 rounded-md">
                  Step {item.step}
                </span>
                <h3 className="text-lg font-bold text-navy-900 mt-4">{item.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features & Benefits */}
      <section id="features" className="py-16 lg:py-20 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-royal-600">Key Features</p>
            <h2 className="text-3xl font-bold text-navy-900 mt-2">
              Built for transparency, accuracy, and small business owners
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mt-10">
            {[
              {
                icon: TrendingUp,
                title: 'Dynamic Cash-Flow Dashboard',
                desc: 'Track Total Inflows, Total Outflows, Net Cash Flow, and Recurring Expense Share across custom date ranges.',
              },
              {
                icon: Store,
                title: 'Transfer Exclusion Safeguard',
                desc: 'Internal and owner transfers are separated automatically so personal transfers never inflate business revenue.',
              },
              {
                icon: Sparkles,
                title: 'Explainable Readiness Indicator',
                desc: 'Examines Income Consistency, Expense Visibility, Cash-Flow Trend, and Data Completeness without opaque scores.',
              },
              {
                icon: FileSpreadsheet,
                title: 'CSV Validation & Deduplication',
                desc: 'Validates uploaded files row-by-row, flags missing fields or dates, and prevents duplicate imports.',
              },
              {
                icon: CheckCircle2,
                title: 'Data-Backed Recommendations',
                desc: 'Highlights uncategorized transactions, missing months, and recurring cost patterns based strictly on your data.',
              },
              {
                icon: Lock,
                title: 'Owner Privacy Controls',
                desc: 'Revoke consent, delete transaction records, or permanently remove your account whenever you choose.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
                  <div className="w-10 h-10 rounded-xl bg-navy-900 text-white flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-navy-900 mt-4">{feat.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* About / Privacy & Transparency */}
      <section id="about" className="py-16 lg:py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-navy-900 text-white p-8 sm:p-10 shadow-xl">
            <div className="flex items-center gap-3 text-tealaccent-500">
              <ShieldCheck className="w-6 h-6" />
              <span className="text-xs font-bold uppercase tracking-wider">Privacy & Responsible Design</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold mt-3">
              Clear boundaries. Zero hidden scoring.
            </h2>
            <div className="grid sm:grid-cols-2 gap-6 mt-6 text-sm text-slate-300 leading-relaxed">
              <div className="space-y-2">
                <p className="font-semibold text-white">What CreditBridge Does</p>
                <ul className="space-y-1.5 list-disc list-inside">
                  <li>Organizes CSV or fictional demo business transactions.</li>
                  <li>Lets owners review and override every category.</li>
                  <li>Explains cash-flow patterns and record completeness clearly.</li>
                </ul>
              </div>
              <div className="space-y-2">
                <p className="font-semibold text-white">What CreditBridge Does NOT Do</p>
                <ul className="space-y-1.5 list-disc list-inside">
                  <li>Does NOT connect to real bank accounts or collect banking credentials.</li>
                  <li>Is NOT a lender and does NOT approve or reject loans.</li>
                  <li>Does NOT generate an official credit score or guarantee credit access.</li>
                </ul>
              </div>
            </div>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-royal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-royal-500 transition-colors"
              >
                Create Free Prototype Account
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login?demo=1"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
              >
                Try Seeded Demo Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-slate-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <Logo size="sm" />
            <p className="text-xs text-slate-500">
              CreditBridge – Make Every Transaction Count. Hackathon Prototype.
            </p>
          </div>
          <p className="text-xs text-slate-500 max-w-xl">
            Disclaimer: CreditBridge is an educational financial organization and cash-flow visibility prototype. It is not a lender, bank, or credit bureau, does not partner with real lenders, and does not issue credit scores or credit decisions.
          </p>
        </div>
      </footer>
    </div>
  );
};
