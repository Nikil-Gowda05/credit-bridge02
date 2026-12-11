export interface User {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  created_at: string;
}

export interface Business {
  id: number;
  business_name: string;
  business_type: string;
  location: string;
  updated_at?: string;
}

export interface ConsentState {
  consent_status: 'pending' | 'accepted' | 'revoked';
  consent_date: string | null;
  revoked_at: string | null;
  updated_at?: string | null;
}

export type TransactionType = 'income' | 'expense' | 'transfer';

export type TransactionCategory =
  | 'Sales'
  | 'Supplies'
  | 'Rent'
  | 'Utilities'
  | 'Transport'
  | 'Other operating expenses'
  | 'Transfers'
  | 'Uncategorized';

export const TRANSACTION_CATEGORIES: TransactionCategory[] = [
  'Sales',
  'Supplies',
  'Rent',
  'Utilities',
  'Transport',
  'Other operating expenses',
  'Transfers',
  'Uncategorized',
];

export interface Transaction {
  id: number;
  date: string;
  description: string;
  amount: number;
  transaction_type: TransactionType;
  category: TransactionCategory;
  source: string;
  is_demo: number;
  created_at?: string;
}

export interface DashboardSummary {
  totalInflows: number;
  totalOutflows: number;
  netCashFlow: number;
  recurringExpensesTotal: number;
  recurringExpenseShare: number;
  recurringMethodNote: string;
  transfersCount: number;
  transfersTotal: number;
  totalTransactions: number;
  eligibleIncomeCount: number;
  eligibleExpenseCount: number;
  uncategorizedCount: number;
  isDemoOnly: boolean;
  hasDemoData: boolean;
  dataSources: string[];
  dateRange: {
    startDate: string | null;
    endDate: string | null;
    selectedStart: string | null;
    selectedEnd: string | null;
  };
  completeness: {
    coveredMonths: number;
    expectedMonths: number;
    missingMonths: string[];
    activeDays: number;
    coveragePercent: number;
    uncategorizedCount: number;
    warnings: string[];
  };
}

export interface MonthlyTrend {
  month: string;
  inflows: number;
  outflows: number;
  netCashFlow: number;
  transfers: number;
  transactionCount: number;
}

export interface CategoryBreakdownItem {
  category: string;
  total: number;
  count: number;
  percentage: number;
}

export interface FinancialInsight {
  id: string;
  type: string;
  title: string;
  detail: string;
  action: string;
  route: string;
}

export interface IndicatorDimension {
  key: string;
  title: string;
  observationLabel: string;
  summaryText: string;
  whatItMeans: string;
  howObserved: string;
  contributingTransactions: string;
  limitations: string;
  howToImprove: string;
}

export interface EducationalIndicatorResponse {
  disclaimer: string;
  generatedAt: string;
  isDemoData: boolean;
  dimensions: IndicatorDimension[];
  summary: DashboardSummary;
}
