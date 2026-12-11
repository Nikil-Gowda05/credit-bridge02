# CreditBridge – Make Every Transaction Count

> **Turn everyday business activity into a clearer picture of financial readiness.**

CreditBridge is a full-stack hackathon prototype that helps small shop owners, microbusinesses, and sole proprietors organize scattered business transactions (from CSV files or clearly labeled fictional demo data) into a transparent cash-flow profile, inspect rule-based categories, explore four explainable readiness dimensions, and export downloadable PDF and CSV summaries.

---

## Important Boundaries & Responsible Design

- **CreditBridge is NOT a lender.**
- It **does NOT** approve or reject loans.
- It **does NOT** generate an official credit score or rank users.
- It **does NOT** guarantee access to credit or claim real lender/bank partnerships.
- It **does NOT** connect to real bank accounts or collect real banking credentials.

---

## Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React, React Router
- **Backend:** Node.js, Express, `bcryptjs`, `jsonwebtoken`, `multer`, `csv-parse`, `pdfkit`, `helmet`, `cors`
- **Database:** SQLite via Node's built-in `node:sqlite` (`DatabaseSync`) with foreign-key constraints
- **Testing:** Node.js built-in test runner (`node --test`)

---

## Project Structure

```text
creditbridge/
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js                     # Express application & route wiring
│   │   ├── server.js                  # HTTP server & initial demo seed check
│   │   ├── db/
│   │   │   ├── database.js            # SQLite schema & connection helper
│   │   │   ├── init.js                # Database initialization CLI
│   │   │   └── seed.js                # Demo account seeding ("Raju General Stores")
│   │   ├── middleware/
│   │   │   └── auth.js                # JWT authentication middleware
│   │   ├── controllers/               # Auth, Profile, Transactions, Dashboard, Reports, Consent
│   │   ├── routes/                    # Express REST API routers
│   │   └── utils/
│   │       ├── calculations.js        # Cash-flow, recurring share, completeness & indicator logic
│   │       ├── categorizer.js         # Transparent keyword-based categorization rules
│   │       └── demoData.js            # 7-month fictional small-shop transaction generator
│   └── tests/
│       └── api.test.js                # Unit & integration tests (calculations, auth, isolation, exports)
├── frontend/
│   ├── package.json
│   ├── vite.config.ts                 # Proxies /api requests to backend port 5000
│   └── src/
│       ├── components/                # Logo, AppLayout, ProtectedRoute
│       ├── context/                   # AuthContext, ToastContext
│       ├── pages/                     # All 12 complete pages (Landing -> Settings)
│       ├── services/                  # API client & currency formatting
│       └── types/                     # Shared TypeScript interfaces
└── README.md
```

---

## Installation & Setup

### Prerequisites
- Node.js **v22.5+** (tested on Node **v26.15.0**, which provides built-in `node:sqlite`)
- npm

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
npm run init-db
npm run seed
```

### 2. Frontend Setup
```bash
cd frontend
npm install
```

---

## Running the Application

### Option 1: Unified Single-Server Mode (Merged Frontend + Backend)
Build the frontend once and serve both the React app and the Express API from a single server on **port 5000**:

```bash
npm run build
npm start
```

Open `http://localhost:5000` in your browser.

### Option 2: Development Mode (Single Command, Hot Reload)
Run both the backend (`--watch` on port 5000) and Vite frontend (port 5173) together from the project root:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Hackathon Demo Account

A seeded fictional small-business profile (**Raju General Stores**) with 7 months of fictional transactions is ready out of the box:

- **Email:** `raju@creditbridge.demo`
- **Password:** `DemoPassword123!`

You can also click **"Explore Demo"** on the landing page or **"Sign In as Demo Account"** on the login page, and reset the demo dataset anytime from **Import Data → Reset Demo**.

---

## Core Financial Calculation Rules

All metrics are computed dynamically from the user's SQLite records in `backend/src/utils/calculations.js`:

1. **Transfers Exclusion:** Any record with `transaction_type = 'transfer'` or `category = 'Transfers'` is excluded from both business inflows and operating outflows so owner/self transfers never distort business performance.
2. **Total Inflows:** Sum of eligible `income` transactions in the selected date range.
3. **Total Outflows:** Sum of eligible `expense` transactions in the selected date range.
4. **Net Cash Flow:** `Total Inflows - Total Outflows`.
5. **Recurring Expense Share:** `(Recurring Operating Expenses / Total Outflows) * 100` (returns `0` safely when `Total Outflows === 0`). Recurring operating expenses include fixed recurring categories (`Rent`, `Utilities`) plus operating expenses whose normalized description repeats across 2 or more distinct months.
6. **Monthly Trends:** Transactions grouped by `YYYY-MM` across the selected span, preserving zero-activity months so missing periods remain visible.
7. **Category Breakdown:** Operating expenses grouped by category with totals and percentage of `Total Outflows`.
8. **Data Completeness:** Measures active months covered vs. calendar months spanned, active days, uncategorized entries, and missing-data warnings.

---

## REST API Endpoints

### Authentication
- `POST /api/auth/register` — Register user & business profile (hashes password with bcryptjs)
- `POST /api/auth/login` — Authenticate and receive JWT token
- `GET /api/auth/me` — Fetch authenticated user, business, and consent status
- `POST /api/auth/logout` — Logout acknowledgement
- `PUT /api/auth/password` — Change account password

### Business Profile
- `GET /api/profile` — Get profile and completion percentage
- `PUT /api/profile` — Update owner & business details

### Transactions
- `GET /api/transactions` — List with search, date range, type, category, and pagination
- `POST /api/transactions` — Create manual transaction (auto-categorized)
- `PUT /api/transactions/:id` — Edit transaction or override category
- `DELETE /api/transactions/:id` — Delete single transaction
- `DELETE /api/transactions` — Delete all transactions for current user
- `POST /api/transactions/import` — Import fictional demo data (`mode: 'demo'`) or CSV file upload (`multipart/form-data` or `csvText`)
- `GET /api/transactions/imports` — List recent import logs

### Dashboard & Indicator
- `GET /api/dashboard/summary` — Summary cards, data-backed insights, completeness, recent transactions
- `GET /api/dashboard/trends` — Monthly inflows, outflows, and net cash flow
- `GET /api/dashboard/categories` — Expense category totals and shares
- `GET /api/indicator` — 4-dimension educational readiness observations + disclaimer

### Reports & Privacy
- `GET /api/reports/summary` — Complete JSON summary report
- `GET /api/reports/export?format=pdf|csv` — Download PDF report or CSV export
- `GET /api/consent` — Get current consent status
- `PUT /api/consent` — Accept or revoke data-processing consent
- `DELETE /api/account` — Permanently delete user account and all related records

---

## Running Backend Tests

```bash
cd backend
npm test
```

Tests verify calculation edge cases (zero-denominator safety, transfer exclusion), password hashing, duplicate email protection, consent gating, CSV validation & deduplication, cross-user isolation, dashboard metrics, educational indicator output, and CSV/PDF exports.

---

## Current Limitations

- Designed as a hackathon prototype; before any real-world deployment with live financial data, production-grade field-level encryption, audit logging, formal consent retention policies, security penetration testing, and legal/regulatory review are required.
- Categorization uses transparent keyword rules and relies on user review for ambiguous descriptions.
- Self-reported CSV uploads and manual entries are not verified against external banking institutions.
