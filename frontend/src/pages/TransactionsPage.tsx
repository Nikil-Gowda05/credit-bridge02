import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Info,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useToast } from '../context/ToastContext';
import { api, ApiError, formatCurrency } from '../services/api';
import {
  Transaction,
  TransactionCategory,
  TransactionType,
  TRANSACTION_CATEGORIES,
} from '../types';

interface ListResponse {
  transactions: Transaction[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

const EMPTY_FORM = {
  date: new Date().toISOString().slice(0, 10),
  description: '',
  amount: '',
  transaction_type: 'expense' as TransactionType,
  category: 'Uncategorized' as TransactionCategory,
};

export const TransactionsPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || '');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (startDate) qs.set('startDate', startDate);
      if (endDate) qs.set('endDate', endDate);
      if (typeFilter) qs.set('type', typeFilter);
      if (categoryFilter) qs.set('category', categoryFilter);
      qs.set('page', String(page));
      qs.set('limit', '20');

      const data = await api.get<ListResponse>(`/transactions?${qs.toString()}`);
      setTransactions(data.transactions);
      setPagination(data.pagination);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to load transactions.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, startDate, endDate, typeFilter, categoryFilter, page, showToast]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const handleQuickCategoryChange = async (tx: Transaction, nextCategory: TransactionCategory) => {
    try {
      const res = await api.put<{ transaction: Transaction }>(`/transactions/${tx.id}`, {
        category: nextCategory,
      });
      setTransactions((prev) => prev.map((t) => (t.id === tx.id ? res.transaction : t)));
      showToast(`Updated "${tx.description}" category to ${nextCategory}.`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to update category.', 'error');
    }
  };

  const openAddModal = () => {
    setEditingTx(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setForm({
      date: tx.date,
      description: tx.description,
      amount: String(tx.amount),
      transaction_type: tx.transaction_type,
      category: tx.category,
    });
    setModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        date: form.date,
        description: form.description,
        amount: Number(form.amount),
        transaction_type: form.transaction_type,
        category: form.category,
      };
      if (editingTx) {
        await api.put(`/transactions/${editingTx.id}`, payload);
        showToast('Transaction updated.', 'success');
      } else {
        await api.post('/transactions', payload);
        showToast('Transaction added.', 'success');
      }
      setModalOpen(false);
      await fetchTransactions();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to save transaction.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tx: Transaction) => {
    if (!window.confirm(`Delete transaction "${tx.description}" (${formatCurrency(tx.amount)})?`)) {
      return;
    }
    try {
      await api.del(`/transactions/${tx.id}`);
      showToast('Transaction deleted.', 'success');
      await fetchTransactions();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to delete transaction.', 'error');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStartDate('');
    setEndDate('');
    setTypeFilter('');
    setCategoryFilter('');
    setPage(1);
  };

  return (
    <AppLayout>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Transaction Management</h1>
            <p className="text-sm text-slate-600 mt-1">
              Search, filter, add, edit, or correct rule-based categories for your records.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 rounded-xl bg-royal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-royal-700 shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Transaction
          </button>
        </div>

        {/* Rule transparency banner */}
        <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 flex items-start gap-2.5 text-xs text-blue-900">
          <Info className="w-4 h-4 text-royal-600 shrink-0 mt-0.5" />
          <span>
            <strong>Category Safeguard:</strong> Transactions categorized as{' '}
            <strong>Transfers</strong> are automatically excluded from Business Inflows and Operating
            Outflows on your dashboard. You can correct any category inline below.
          </span>
        </div>

        {/* Filters */}
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search description..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600"
            />
          </div>

          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            aria-label="Filter start date"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            aria-label="Filter end date"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600"
          />

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by transaction type"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-royal-600"
          >
            <option value="">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
            <option value="transfer">Transfer</option>
          </select>

          <div className="flex gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-royal-600"
            >
              <option value="">All Categories</option>
              {TRANSACTION_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {(search || startDate || endDate || typeFilter || categoryFilter) && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading transactions...</div>
          ) : transactions.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-700">No matching transactions found.</p>
              <p className="text-xs text-slate-500">
                Try clearing filters, adding a manual entry, or importing transactions.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 tabular-nums">
                        {tx.date}
                      </td>
                      <td className="py-3 px-4 font-medium text-navy-900 min-w-[200px]">
                        {tx.description}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-semibold whitespace-nowrap tabular-nums ${
                          tx.transaction_type === 'income'
                            ? 'text-emerald-700'
                            : tx.transaction_type === 'transfer'
                            ? 'text-slate-500'
                            : 'text-rose-700'
                        }`}
                      >
                        {tx.transaction_type === 'income' ? '+' : tx.transaction_type === 'expense' ? '-' : ''}
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            tx.transaction_type === 'income'
                              ? 'bg-emerald-100 text-emerald-800'
                              : tx.transaction_type === 'transfer'
                              ? 'bg-slate-200 text-slate-700'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {tx.transaction_type}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          value={tx.category}
                          onChange={(e) =>
                            handleQuickCategoryChange(tx, e.target.value as TransactionCategory)
                          }
                          aria-label={`Category for ${tx.description}`}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-royal-600 ${
                            tx.category === 'Uncategorized'
                              ? 'border-amber-400 bg-amber-50 text-amber-900'
                              : 'border-slate-300 text-slate-700'
                          }`}
                        >
                          {TRANSACTION_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-500">
                        {tx.is_demo ? (
                          <span className="rounded-md bg-amber-100 text-amber-800 px-2 py-0.5 font-medium">
                            Demo (Fictional)
                          </span>
                        ) : (
                          tx.source
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(tx)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-royal-600"
                            title="Edit transaction"
                            aria-label="Edit transaction"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(tx)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete transaction"
                            aria-label="Delete transaction"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {pagination.total > 0 && (
            <div className="border-t border-slate-200 px-4 py-3 flex items-center justify-between text-xs text-slate-600 bg-slate-50/50">
              <span>
                Showing page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} total records)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium disabled:opacity-50 hover:bg-slate-50"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium disabled:opacity-50 hover:bg-slate-50"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-navy-900">
                {editingTx ? 'Edit Transaction' : 'Add New Transaction'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="e.g., Daily UPI Counter Sales"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
                  <select
                    value={form.transaction_type}
                    onChange={(e) => {
                      const nextType = e.target.value as TransactionType;
                      setForm({
                        ...form,
                        transaction_type: nextType,
                        category:
                          nextType === 'transfer'
                            ? 'Transfers'
                            : nextType === 'income'
                            ? 'Sales'
                            : 'Supplies',
                      });
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-royal-600"
                  >
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                    <option value="transfer">Transfer</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as TransactionCategory })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-royal-600"
                >
                  {TRANSACTION_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-royal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-700 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingTx ? 'Save Changes' : 'Add Transaction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
};
