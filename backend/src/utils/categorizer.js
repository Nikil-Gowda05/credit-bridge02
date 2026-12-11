/**
 * Transparent rule-based transaction categorization.
 * Users can override any assigned category at any time.
 *
 * Categories supported:
 * - Sales
 * - Supplies
 * - Rent
 * - Utilities
 * - Transport
 * - Other operating expenses
 * - Transfers (excluded from business income and operating expense totals)
 * - Uncategorized
 */

const VALID_CATEGORIES = [
  'Sales',
  'Supplies',
  'Rent',
  'Utilities',
  'Transport',
  'Other operating expenses',
  'Transfers',
  'Uncategorized',
];

const VALID_TYPES = ['income', 'expense', 'transfer'];

const TRANSFER_KEYWORDS = [
  'transfer',
  'self transfer',
  'owner draw',
  'own account',
  'internal transfer',
  'bank transfer to self',
  'savings transfer',
  'contra',
];

const SALES_KEYWORDS = [
  'sale',
  'sales',
  'pos',
  'upi receipt',
  'upi collection',
  'counter',
  'customer',
  'retail',
  'daily collection',
  'cash collection',
  'invoice',
  'order payment',
  'store receipt',
  'revenue',
  'billing',
];

const RENT_KEYWORDS = [
  'rent',
  'lease',
  'shop rent',
  'godown',
  'landlord',
  'premises',
];

const UTILITIES_KEYWORDS = [
  'electricity',
  'power bill',
  'bescom',
  'water bill',
  'internet',
  'broadband',
  'wifi',
  'phone bill',
  'mobile recharge',
  'utility',
  'utilities',
  'gas cylinder',
  'eb bill',
];

const SUPPLIES_KEYWORDS = [
  'wholesale',
  'supplies',
  'supply',
  'stock',
  'inventory',
  'distributor',
  'packaging',
  'carry bags',
  'groceries',
  'grocery',
  'dairy',
  'beverages',
  'goods',
  'flour',
  'rice',
  'oil',
  'spices',
  'fmcg',
  'restock',
  'merchandise',
];

const TRANSPORT_KEYWORDS = [
  'transport',
  'delivery',
  'fuel',
  'petrol',
  'diesel',
  'tempo',
  'auto',
  'freight',
  'courier',
  'logistics',
  'loading',
  'cartage',
];

const OTHER_OPERATING_KEYWORDS = [
  'repair',
  'maintenance',
  'cleaning',
  'stationery',
  'helper',
  'wage',
  'wages',
  'salary',
  'staff',
  'license',
  'printing',
  'signage',
  'pest control',
  'accounting',
  'software',
];

function includesKeyword(text, keywords) {
  return keywords.some((kw) => text.includes(kw));
}

function normalizeTransactionType(rawType) {
  if (!rawType) return null;
  const val = String(rawType).trim().toLowerCase();
  if (['income', 'credit', 'cr', 'inflow', 'receipt'].includes(val)) return 'income';
  if (['expense', 'debit', 'dr', 'outflow', 'payment'].includes(val)) return 'expense';
  if (['transfer', 'contra', 'internal'].includes(val)) return 'transfer';
  return null;
}

function assignCategory(description, transactionType, explicitCategory) {
  const desc = String(description || '').trim().toLowerCase();

  if (explicitCategory && VALID_CATEGORIES.includes(explicitCategory)) {
    if (explicitCategory === 'Transfers' || transactionType === 'transfer') {
      return { category: 'Transfers', transactionType: 'transfer' };
    }
    return { category: explicitCategory, transactionType };
  }

  if (transactionType === 'transfer' || includesKeyword(desc, TRANSFER_KEYWORDS)) {
    return { category: 'Transfers', transactionType: 'transfer' };
  }

  if (transactionType === 'income') {
    if (includesKeyword(desc, SALES_KEYWORDS)) {
      return { category: 'Sales', transactionType: 'income' };
    }
    return { category: 'Uncategorized', transactionType: 'income' };
  }

  // Expense categorization rules
  if (includesKeyword(desc, RENT_KEYWORDS)) {
    return { category: 'Rent', transactionType: 'expense' };
  }
  if (includesKeyword(desc, UTILITIES_KEYWORDS)) {
    return { category: 'Utilities', transactionType: 'expense' };
  }
  if (includesKeyword(desc, SUPPLIES_KEYWORDS)) {
    return { category: 'Supplies', transactionType: 'expense' };
  }
  if (includesKeyword(desc, TRANSPORT_KEYWORDS)) {
    return { category: 'Transport', transactionType: 'expense' };
  }
  if (includesKeyword(desc, OTHER_OPERATING_KEYWORDS)) {
    return { category: 'Other operating expenses', transactionType: 'expense' };
  }

  return { category: 'Uncategorized', transactionType: 'expense' };
}

module.exports = {
  VALID_CATEGORIES,
  VALID_TYPES,
  normalizeTransactionType,
  assignCategory,
};
