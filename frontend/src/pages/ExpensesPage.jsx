import React, { useEffect, useState } from 'react';
import { apiFetch, formatUSD } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Plus, Trash2 } from 'lucide-react';

export default function ExpensesPage() {
  const { branches, selectedBranchId, isSubscriptionActive, lang, t } = useAuth();
  const isSo = lang === 'so';
  const catLabel = (c) => {
    if (!isSo) return c;
    const map = {
      rent: 'Kiro',
      electricity: 'Koronto',
      equipment: 'Qalab',
      supplies: 'Agab',
      salaries: 'Mushahar',
      other: 'Kuwo Kale',
    };
    return map[c] || c;
  };
  const [expenses, setExpenses] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [expForm, setExpForm] = useState({
    branch_id: '',
    category: 'rent',
    description: '',
    amount_usd: '',
  });

  const loadData = async () => {
    const q = selectedBranchId ? `?branch_id=${selectedBranchId}` : '';
    const expList = await apiFetch(`/expenses${q}`);
    setExpenses(expList);
  };

  useEffect(() => {
    loadData();
  }, [selectedBranchId]);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    await apiFetch('/expenses', {
      method: 'POST',
      body: JSON.stringify({
        ...expForm,
        branch_id: expForm.branch_id || selectedBranchId || branches[0]?._id,
        amount_usd: Number(expForm.amount_usd),
      }),
    });
    setShowAdd(false);
    setExpForm({ branch_id: '', category: 'rent', description: '', amount_usd: '' });
    loadData();
  };

  const handleDeleteExpense = async (id) => {
    await apiFetch(`/expenses/${id}`, { method: 'DELETE' });
    loadData();
  };

  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount_usd || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t('navExpenses')}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('totalExpenses')}: <strong className="text-rose-600">{formatUSD(totalExpenses)}</strong>
          </p>
        </div>
        {isSubscriptionActive && (
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t('add')}
          </button>
        )}
      </div>

      {/* Mobile Card List */}
      <div className="sm:hidden space-y-2.5">
        {expenses.map((ex) => (
          <div
            key={ex._id}
            className="bg-white rounded-2xl border border-slate-200 p-3.5 flex items-start justify-between gap-3 shadow-xs"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 capitalize text-[10px] font-bold">
                  {catLabel(ex.category)}
                </span>
                <span className="text-[11px] text-slate-400">
                  {new Date(ex.expense_date).toLocaleDateString()}
                </span>
              </div>
              <p className="font-semibold text-sm text-slate-900 truncate">{ex.description}</p>
              <p className="text-xs text-slate-500 truncate">{ex.branch_id?.name || '-'}</p>
            </div>
            <div className="flex flex-col items-end gap-2 shrink-0">
              <span className="font-extrabold text-sm text-rose-600">{formatUSD(ex.amount_usd)}</span>
              {isSubscriptionActive && (
                <button
                  onClick={() => handleDeleteExpense(ex._id)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
        {expenses.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 px-5 py-8 text-center text-slate-400 text-sm">
            {t('noData')}
          </div>
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden sm:block bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left whitespace-nowrap">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="px-5 py-3">{t('date')}</th>
              <th className="px-5 py-3">{isSo ? 'Nooca' : 'Category'}</th>
              <th className="px-5 py-3">{isSo ? 'Faahfaahin' : 'Description'}</th>
              <th className="px-5 py-3">{t('branch')}</th>
              <th className="px-5 py-3">{t('amount')}</th>
              <th className="px-5 py-3 text-right">{t('actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {expenses.map((ex) => (
              <tr key={ex._id} className="hover:bg-slate-50">
                <td className="px-5 py-3 text-xs text-slate-500">
                  {new Date(ex.expense_date).toLocaleDateString()}
                </td>
                <td className="px-5 py-3 capitalize text-xs font-semibold">{catLabel(ex.category)}</td>
                <td className="px-5 py-3">{ex.description}</td>
                <td className="px-5 py-3 text-xs text-slate-500">{ex.branch_id?.name || '-'}</td>
                <td className="px-5 py-3 font-semibold text-rose-600">{formatUSD(ex.amount_usd)}</td>
                <td className="px-5 py-3 text-right">
                  {isSubscriptionActive && (
                    <button
                      onClick={() => handleDeleteExpense(ex._id)}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {expenses.length === 0 && (
              <tr>
                <td colSpan="6" className="px-5 py-8 text-center text-slate-400">
                  {t('noData')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleAddExpense} className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-slate-900">{isSo ? 'Diiwaangeli Kharash' : 'Record Expense'}</h3>
            {branches.length > 1 && !selectedBranchId && (
              <select
                value={expForm.branch_id || branches[0]?._id}
                onChange={(e) => setExpForm({ ...expForm, branch_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
            <select
              value={expForm.category}
              onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="rent">{isSo ? 'Kiro' : 'Rent'}</option>
              <option value="electricity">{isSo ? 'Koronto' : 'Electricity'}</option>
              <option value="equipment">{isSo ? 'Qalab' : 'Equipment'}</option>
              <option value="supplies">{isSo ? 'Agab' : 'Supplies'}</option>
              <option value="salaries">{isSo ? 'Mushahar' : 'Salaries'}</option>
              <option value="other">{isSo ? 'Kuwo Kale' : 'Other'}</option>
            </select>
            <input
              required
              placeholder={isSo ? 'Faahfaahin' : 'Description'}
              value={expForm.description}
              onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              required
              type="number"
              step="0.01"
              placeholder={t('amount')}
              value={expForm.amount_usd}
              onChange={(e) => setExpForm({ ...expForm, amount_usd: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium cursor-pointer"
              >
                {t('save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

