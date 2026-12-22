import React, { useEffect, useState } from 'react';
import { apiFetch, formatUSD } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Plus, Receipt } from 'lucide-react';

export default function PaymentsPage() {
  const { selectedBranchId, isSubscriptionActive, tenant, t } = useAuth();
  const [payments, setPayments] = useState([]);
  const [orders, setOrders] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    order_id: '',
    amount_usd: '',
    payment_method: 'cash',
    notes: '',
  });

  const loadData = async () => {
    const q = selectedBranchId ? `?branch_id=${selectedBranchId}` : '';
    const [pList, oList] = await Promise.all([
      apiFetch(`/payments${q}`),
      apiFetch(`/orders${q}`),
    ]);
    setPayments(pList);
    setOrders(oList.filter((o) => o.remaining_balance_usd > 0 && o.status !== 'cancelled'));
  };

  useEffect(() => {
    loadData();
  }, [selectedBranchId]);

  const handlePay = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/payments', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          amount_usd: Number(form.amount_usd),
        }),
      });
      setShowAdd(false);
      setForm({ order_id: '', amount_usd: '', payment_method: 'cash', notes: '' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">{t('navPayments')}</h2>
        {isSubscriptionActive && (
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t('recordPayment')}
          </button>
        )}
      </div>

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="px-5 py-3">{t('receiptNumber')}</th>
              <th className="px-5 py-3">{t('orderNumber')}</th>
              <th className="px-5 py-3">{t('customer')}</th>
              <th className="px-5 py-3">{t('amount')}</th>
              <th className="px-5 py-3">{t('paymentMethod')}</th>
              <th className="px-5 py-3">{t('date')}</th>
              <th className="px-5 py-3 text-right">{t('actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {payments.map((p) => (
              <tr key={p._id} className="hover:bg-slate-50">
                <td className="px-5 py-3 font-mono text-xs font-semibold">{p.receipt_number}</td>
                <td className="px-5 py-3 font-mono text-xs">{p.order_id?.order_number}</td>
                <td className="px-5 py-3">{p.customer_id?.name}</td>
                <td className="px-5 py-3 font-bold text-emerald-600">{formatUSD(p.amount_usd)}</td>
                <td className="px-5 py-3 capitalize text-xs">{p.payment_method?.replace('_', ' ')}</td>
                <td className="px-5 py-3 text-xs text-slate-500">
                  {new Date(p.created_at).toLocaleString()}
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    onClick={() => setReceipt(p)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-xs hover:bg-slate-100 cursor-pointer"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    Receipt
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form onSubmit={handlePay} className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-slate-900">{t('recordPayment')}</h3>
            <select
              required
              value={form.order_id}
              onChange={(e) => {
                const ord = orders.find((o) => o._id === e.target.value);
                setForm({
                  ...form,
                  order_id: e.target.value,
                  amount_usd: ord ? String(ord.remaining_balance_usd) : '',
                });
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="">-- Select Order with Balance --</option>
              {orders.map((o) => (
                <option key={o._id} value={o._id}>
                  {o.order_number} — {o.customer_id?.name} (Bal: {formatUSD(o.remaining_balance_usd)})
                </option>
              ))}
            </select>
            <input
              required
              type="number"
              step="0.01"
              placeholder={t('amount')}
              value={form.amount_usd}
              onChange={(e) => setForm({ ...form, amount_usd: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <select
              value={form.payment_method}
              onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="cash">Cash</option>
              <option value="mobile_money">Mobile Money (EVC / Zaad / Sahal)</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="card">Card</option>
            </select>
            <input
              placeholder={t('notes')}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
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

      {receipt && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-sm w-full p-6 space-y-4">
            <div className="text-center border-b pb-3">
              <h3 className="font-bold text-lg text-slate-900">{tenant?.name || 'Tailor Shop'}</h3>
              <p className="text-xs text-slate-500">Payment Receipt • {receipt.receipt_number}</p>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Customer:</span>
                <strong>{receipt.customer_id?.name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Order:</span>
                <span>{receipt.order_id?.order_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Method:</span>
                <span className="capitalize">{receipt.payment_method?.replace('_', ' ')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date:</span>
                <span>{new Date(receipt.created_at).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between pt-2 border-t text-base">
                <span className="font-semibold">Amount Paid:</span>
                <strong className="text-emerald-600">{formatUSD(receipt.amount_usd)}</strong>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs cursor-pointer"
              >
                Print
              </button>
              <button
                onClick={() => setReceipt(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

