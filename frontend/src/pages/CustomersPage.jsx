import React, { useEffect, useState } from 'react';
import { apiFetch, formatUSD } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Plus,
  Search,
  Phone,
  MessageCircle,
  Scissors,
  ShoppingBag,
  Ruler,
  Receipt,
  Pencil,
  Users,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  BellRing,
  Wallet,
  CreditCard,
  PackageCheck,
  Printer,
  Banknote,
} from 'lucide-react';
import GarmentAvatar from '../components/GarmentAvatar';

const AVATAR_TONES = [
  'from-emerald-500 to-teal-600',
  'from-indigo-500 to-violet-600',
  'from-amber-500 to-orange-600',
  'from-sky-500 to-blue-600',
  'from-rose-500 to-pink-600',
  'from-slate-700 to-slate-900',
];

function getInitials(name = '?') {
  return name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function getTone(str = '') {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export default function CustomersPage() {
  const { tenant, isSubscriptionActive, lang, t } = useAuth();
  const isSo = lang === 'so';

  const [customers, setCustomers] = useState([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'ready' | 'debt'
  const [showAdd, setShowAdd] = useState(false);
  const [editCustomer, setEditCustomer] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', notes: '' });
  const [editForm, setEditForm] = useState({ name: '', phone: '', notes: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [alertingKey, setAlertingKey] = useState('');
  const [sendingBulkReady, setSendingBulkReady] = useState(false);

  // In-profile debt payment & printable mini receipt state
  const [payTarget, setPayTarget] = useState(null);
  const [payForm, setPayForm] = useState({ amount_usd: '', payment_method: 'cash', notes: '' });
  const [paySubmitting, setPaySubmitting] = useState(false);
  const [receiptData, setReceiptData] = useState(null);

  const loadCustomers = async (search = q) => {
    const query = search ? `?q=${encodeURIComponent(search)}` : '';
    const data = await apiFetch(`/customers${query}`);
    setCustomers(data);
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/customers', { method: 'POST', body: JSON.stringify(form) });
      setShowAdd(false);
      setForm({ name: '', phone: '', notes: '' });
      loadCustomers();
    } catch (err) {
      setError(err.message);
    }
  };

  const openDetail = async (id) => {
    setError('');
    setNotice('');
    setDetailLoading(true);
    try {
      const data = await apiFetch(`/customers/${id}`);
      setDetail(data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const updated = await apiFetch(`/customers/${editCustomer._id}`, {
        method: 'PATCH',
        body: JSON.stringify(editForm),
      });
      setEditCustomer(null);
      if (detail?.customer?._id === updated._id) {
        setDetail((prev) => ({ ...prev, customer: updated }));
      }
      loadCustomers();
    } catch (err) {
      setError(err.message);
    }
  };

  const openWhatsAppFallback = (phone, text) => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return;
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const sendOrderReadyAlert = async (order, customerName, customerPhone) => {
    setError('');
    setNotice('');
    setAlertingKey(`order-${order._id}`);
    try {
      const res = await apiFetch(`/orders/${order._id}/notify-ready`, { method: 'POST' });
      setNotice(
        isSo
          ? `Ogeysiiska dharka diyaarka ah waxaa WhatsApp loogu diray ${customerName} (+${res.phone})`
          : `Ready pickup alert sent via WhatsApp to ${customerName} (+${res.phone})`
      );
    } catch (err) {
      if (String(err.message || '').toLowerCase().includes('not connected')) {
        const shopName = tenant?.name || 'dukaanka';
        openWhatsAppFallback(
          customerPhone,
          `Asc ${customerName || ''},\nDharkaagii (${order.garment_name_snapshot}) waa diyaar. Fadlan ka soo qaado dukaanka ${shopName}.\nMahadsanid!`
        );
      } else {
        setError(err.message);
      }
    } finally {
      setAlertingKey('');
    }
  };

  const sendDebtAlert = async (debt, customerName, customerPhone) => {
    setError('');
    setNotice('');
    setAlertingKey(`debt-${debt._id}`);
    try {
      const res = await apiFetch(`/debts/${debt.type}/${debt._id}/remind`, { method: 'POST' });
      setNotice(
        isSo
          ? `Xasuusinta deynta waxaa WhatsApp loogu diray ${customerName} (+${res.phone})`
          : `Debt reminder sent via WhatsApp to ${customerName} (+${res.phone})`
      );
    } catch (err) {
      if (String(err.message || '').toLowerCase().includes('not connected')) {
        const shopName = tenant?.name || 'dukaanka';
        openWhatsAppFallback(
          customerPhone,
          `Asc ${customerName || ''},\nWaxaan si xushmad leh kuugu xusuusinaynaa baaqigaaga haray ee ah $${Number(debt.remaining_balance_usd || 0).toFixed(2)} ee dukaanka ${shopName}.\nMahadsanid!`
        );
      } else {
        setError(err.message);
      }
    } finally {
      setAlertingKey('');
    }
  };

  const handleCardQuickAlert = (e, customer) => {
    e.stopPropagation();
    const shopName = tenant?.name || 'dukaanka';
    const hasReady = (customer.stats?.ready_orders_count || 0) > 0;
    const msg = hasReady
      ? `Asc ${customer.name},\nDharkaagii waa diyaar. Fadlan ka soo qaado dukaanka ${shopName}.\nMahadsanid!`
      : `Asc ${customer.name},\nWaxaan si xushmad leh kuugu xusuusinaynaa baaqigaaga haray ee ah ${formatUSD(customer.stats?.outstanding_balance_usd || 0)} ee dukaanka ${shopName}.\nMahadsanid!`;
    openWhatsAppFallback(customer.phone, msg);
  };

  const handlePrintMiniReceipt = (rcpt) => {
    const shopName = tenant?.name || 'MaamulDhar';
    const shopPhone = tenant?.owner_phone || '';
    const win = window.open('', '_blank', 'width=360,height=560');
    if (!win) return;
    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${rcpt.receipt_number || 'Receipt'} — ${shopName}</title>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
    body { margin: 0; padding: 14px; color: #0f172a; max-width: 300px; margin-inline: auto; }
    .box { border: 1.5px dashed #94a3b8; border-radius: 10px; padding: 14px; }
    h1 { font-size: 16px; margin: 0; text-align: center; }
    .sub { font-size: 11px; color: #64748b; text-align: center; margin-top: 2px; }
    .tag { display: inline-block; background: #059669; color: #fff; font-size: 10px; font-weight: 700; padding: 2px 10px; border-radius: 99px; text-transform: uppercase; letter-spacing: .05em; margin-bottom: 6px; }
    .hr { border-top: 1px dashed #cbd5e1; margin: 10px 0; }
    .row { display: flex; justify-content: space-between; font-size: 12px; padding: 3px 0; }
    .row span { color: #475569; }
    .row strong { color: #0f172a; }
    .paid-box { background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 8px 10px; margin: 10px 0; display: flex; justify-content: space-between; font-size: 14px; font-weight: 800; color: #065f46; }
    .foot { text-align: center; font-size: 11px; color: #64748b; margin-top: 10px; }
    @media print { body { padding: 4px; } }
  </style>
</head>
<body>
  <div class="box">
    <div style="text-align:center"><span class="tag">${isSo ? 'Rasiidka Lacag-bixinta' : 'Payment Receipt'}</span></div>
    <h1>${shopName}</h1>
    ${shopPhone ? `<div class="sub">${shopPhone}</div>` : ''}
    <div class="sub">${rcpt.receipt_number || ''} · ${new Date(rcpt.date || Date.now()).toLocaleString()}</div>
    <div class="hr"></div>
    <div class="row"><span>${isSo ? 'Macmiilka' : 'Customer'}</span><strong>${rcpt.customer_name || '-'}</strong></div>
    ${rcpt.customer_phone ? `<div class="row"><span>${isSo ? 'Telefoonka' : 'Phone'}</span><strong>${rcpt.customer_phone}</strong></div>` : ''}
    ${rcpt.item_label ? `<div class="row"><span>${isSo ? 'Faahfaahin' : 'Item'}</span><strong>${rcpt.item_label}</strong></div>` : ''}
    <div class="row"><span>${isSo ? 'Habka Lacagta' : 'Method'}</span><strong style="text-transform:capitalize">${String(rcpt.payment_method || 'cash').replace('_', ' ')}</strong></div>
    <div class="paid-box"><span>${isSo ? 'La Bixiyay' : 'Amount Paid'}</span><span>${formatUSD(rcpt.amount_paid_usd)}</span></div>
    ${
      rcpt.remaining_balance_usd !== undefined
        ? `<div class="row"><span>${isSo ? 'Baaqiga Haray' : 'Remaining Balance'}</span><strong>${formatUSD(rcpt.remaining_balance_usd)}</strong></div>`
        : ''
    }
    <div class="hr"></div>
    <div class="foot">${isSo ? 'Waad ku mahadsan tahay ganacsigaaga!' : 'Thank you for your payment!'}</div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
    win.document.close();
  };

  const handlePayDebtSubmit = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    setError('');
    setNotice('');
    setPaySubmitting(true);
    try {
      const amountNum = Number(payForm.amount_usd);
      const res = await apiFetch(`/debts/${payTarget.type}/${payTarget._id}/pay`, {
        method: 'POST',
        body: JSON.stringify({
          amount_usd: amountNum,
          payment_method: payForm.payment_method,
          notes: payForm.notes || 'Customer profile payment',
        }),
      });

      const builtReceipt = {
        receipt_number: res.receipt_number || `RCPT-${Date.now().toString().slice(-5)}`,
        customer_name: detail?.customer?.name,
        customer_phone: detail?.customer?.phone,
        item_label: payTarget.item_label,
        amount_paid_usd: amountNum,
        remaining_balance_usd: res.remaining_balance_usd,
        payment_method: payForm.payment_method,
        date: new Date().toISOString(),
      };

      setPayTarget(null);
      setReceiptData(builtReceipt);
      setNotice(
        isSo
          ? `Lacagta ${formatUSD(amountNum)} waa la diiwaangeliyay! Rasiidka waa diyaar.`
          : `Payment of ${formatUSD(amountNum)} recorded! Receipt is ready to print.`
      );

      if (detail?.customer?._id) {
        const refreshed = await apiFetch(`/customers/${detail.customer._id}`);
        setDetail(refreshed);
      }
      loadCustomers();
    } catch (err) {
      setError(err.message);
    } finally {
      setPaySubmitting(false);
    }
  };

  const handleBulkNotifyReady = async () => {
    const readyCount = customers.filter((c) => (c.stats?.ready_orders_count || 0) > 0).length;
    if (readyCount === 0) {
      setError(
        isSo
          ? 'Hadda ma jiro macmiil dharkiisu diyaar yahay.'
          : 'No customers currently have garments marked Ready.'
      );
      return;
    }
    const ok = window.confirm(
      isSo
        ? `Ma hubtaa inaad fariin WhatsApp u dirto dhammaan ${readyCount} macmiil ee dharkoodu diyaar yahay (qof walba magaciisa)?`
        : `Send a personalized WhatsApp ready alert (by name) to all ${readyCount} customers with ready garments?`
    );
    if (!ok) return;

    setError('');
    setNotice('');
    setSendingBulkReady(true);
    try {
      const res = await apiFetch('/customers/notify-all-ready', { method: 'POST' });
      setNotice(
        isSo
          ? `WhatsApp: Fariinta "Dharkaagu waa diyaar" waxaa si guul leh loogu diray ${res.sent_count} macmiil${
              res.sent_names?.length ? ` (${res.sent_names.join(', ')})` : ''
            }!`
          : `WhatsApp: Ready alert sent to ${res.sent_count} customer(s)${
              res.sent_names?.length ? ` (${res.sent_names.join(', ')})` : ''
            }!`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingBulkReady(false);
    }
  };

  const statusLabel = (st) =>
    isSo
      ? {
          pending: 'Sugaya',
          assigned: 'La Xilsaaray',
          in_progress: 'Socda',
          ready: 'Diyaar',
          delivered: 'La Qaatay',
          on_hold: 'La Hakiyey',
          cancelled: 'La Joojiyey',
        }[st] || st
      : st?.replace('_', ' ');

  const statusTone = (st) =>
    ({
      pending: 'bg-amber-50 text-amber-800 border-amber-200',
      assigned: 'bg-sky-50 text-sky-700 border-sky-200',
      in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      ready: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      delivered: 'bg-slate-100 text-slate-600 border-slate-200',
      on_hold: 'bg-rose-50 text-rose-700 border-rose-200',
    }[st] || 'bg-slate-100 text-slate-600 border-slate-200');

  // =========================================================================
  // FULL-PAGE CUSTOMER PROFILE VIEW (No side drawer!)
  // =========================================================================
  if (detail) {
    const cust = detail.customer;
    const sum = detail.summary || {};
    const readyOrders = (detail.orders || []).filter((o) => o.status === 'ready');
    const firstDebt = (detail.debts || [])[0];

    return (
      <div className="space-y-5 rise-in">
        {/* Top Navigation Back Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setDetail(null);
              setNotice('');
              setError('');
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-bold text-slate-700 shadow-2xs cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isSo ? 'Ku noqo Macaamiisha' : 'Back to Customers'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {readyOrders.length > 0 && cust.phone && cust.phone !== 'N/A' && (
              <button
                type="button"
                disabled={alertingKey === `order-${readyOrders[0]._id}`}
                onClick={() => sendOrderReadyAlert(readyOrders[0], cust.name, cust.phone)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs disabled:opacity-50 cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5" />
                {isSo ? 'Dir Alert: Dharkaagu waa Diyaar' : 'Send Ready Alert'}
              </button>
            )}
            {firstDebt && cust.phone && cust.phone !== 'N/A' && (
              <button
                type="button"
                disabled={alertingKey === `debt-${firstDebt._id}`}
                onClick={() => sendDebtAlert(firstDebt, cust.name, cust.phone)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                {isSo ? 'Dir Alert Deyn' : 'Send Debt Alert'}
              </button>
            )}
            {isSubscriptionActive && (
              <button
                type="button"
                onClick={() => {
                  setEditCustomer(cust);
                  setEditForm({
                    name: cust.name,
                    phone: cust.phone,
                    notes: cust.notes || '',
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                {isSo ? 'Wax ka beddel' : 'Edit Profile'}
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-sm font-medium">
            {error}
          </div>
        )}
        {notice && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs sm:text-sm font-medium flex items-center justify-between gap-2">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} className="font-bold text-xs cursor-pointer">
              ✕
            </button>
          </div>
        )}

        {/* Full-Width Profile Header Card */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <div
                className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${getTone(
                  cust.name
                )} text-white font-extrabold text-xl flex items-center justify-center shrink-0 shadow-md`}
              >
                {getInitials(cust.name)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-slate-900 truncate">{cust.name}</h1>
                  <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-lg">
                    {cust.customer_code}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {cust.phone}
                  </span>
                  {cust.notes && <span className="italic text-slate-400">“{cust.notes}”</span>}
                </div>

                {/* Garment Type Breakdown Pills */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                  {[
                    { key: 'shirt', label: isSo ? 'Shaati' : 'Shirts' },
                    { key: 'trousers', label: isSo ? 'Surwaal' : 'Trousers' },
                    { key: 'suit', label: isSo ? 'Suud' : 'Suits' },
                    { key: 'khamiis', label: isSo ? 'Qamiis' : 'Khamiis' },
                  ]
                    .filter((g) => (sum.garment_counts?.[g.key] || 0) > 0)
                    .map((g) => (
                      <span
                        key={g.key}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold"
                      >
                        <Scissors className="w-3 h-3" />
                        {sum.garment_counts[g.key]} {g.label}
                      </span>
                    ))}
                  {sum.total_fabric_sales > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-bold">
                      <ShoppingBag className="w-3 h-3" />
                      {sum.total_fabric_sales} {isSo ? 'Maro la iibsaday' : 'Fabrics bought'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Direct Call & WhatsApp Buttons */}
            {cust.phone && cust.phone !== 'N/A' && (
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`tel:${cust.phone}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs font-bold"
                >
                  <Phone className="w-4 h-4" />
                  {isSo ? 'Wac' : 'Call'}
                </a>
                <button
                  type="button"
                  onClick={() => openWhatsAppFallback(cust.phone, `Asc ${cust.name}, `)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp
                </button>
              </div>
            )}
          </div>

          {/* 4 KPI Stat Cards with Crisp Icons */}
          <div className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <Scissors className="w-5 h-5" />
              </span>
              <div>
                <p className="text-[10.5px] uppercase tracking-wider text-slate-400 font-bold">
                  {isSo ? 'Dalabaadka Dharka' : 'Total Orders'}
                </p>
                <p className="text-lg font-extrabold text-slate-900">{sum.total_orders || 0}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Receipt className="w-5 h-5" />
              </span>
              <div>
                <p className="text-[10.5px] uppercase tracking-wider text-slate-400 font-bold">
                  {isSo ? 'Wadarta Guud' : 'Total Billed'}
                </p>
                <p className="text-lg font-extrabold text-slate-900">
                  {formatUSD(sum.total_billed_usd || 0)}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/60 flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" />
              </span>
              <div>
                <p className="text-[10.5px] uppercase tracking-wider text-emerald-700 font-bold">
                  {t('paid')}
                </p>
                <p className="text-lg font-extrabold text-emerald-700">
                  {formatUSD(sum.total_paid_usd || 0)}
                </p>
              </div>
            </div>

            <div
              className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
                (sum.outstanding_balance_usd || 0) > 0
                  ? 'bg-rose-50/70 border-rose-200'
                  : 'bg-slate-50 border-slate-100'
              }`}
            >
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  (sum.outstanding_balance_usd || 0) > 0
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-slate-200/70 text-slate-500'
                }`}
              >
                <Wallet className="w-5 h-5" />
              </span>
              <div>
                <p
                  className={`text-[10.5px] uppercase tracking-wider font-bold ${
                    (sum.outstanding_balance_usd || 0) > 0 ? 'text-rose-700' : 'text-slate-400'
                  }`}
                >
                  {isSo ? 'Deynta Haray' : 'Debt Due'}
                </p>
                <p
                  className={`text-lg font-extrabold ${
                    (sum.outstanding_balance_usd || 0) > 0 ? 'text-rose-700' : 'text-slate-800'
                  }`}
                >
                  {formatUSD(sum.outstanding_balance_usd || 0)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 2-Column Customer Data Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT 7 COLS: Tailored Garments & Direct Fabric Purchases */}
          <div className="lg:col-span-7 space-y-5">
            {/* Tailored Garments Card */}
            <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Scissors className="w-4 h-4" />
                  </span>
                  {isSo ? 'Dharka uu Dukaanka ka Jartay' : 'Tailored Garments'} ({detail.orders?.length || 0})
                </h2>
              </div>

              {detail.orders?.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-6">
                  {isSo ? 'Weli dhar kama jaran dukaanka.' : 'No tailored garments yet.'}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {detail.orders.map((o) => (
                    <div
                      key={o._id}
                      className="p-3.5 rounded-2xl border border-slate-200/80 hover:border-slate-300 bg-slate-50/40 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <GarmentAvatar
                          name={o.garment_name_snapshot}
                          fabricImage={o.fabric_image_snapshot}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900">
                              {o.garment_name_snapshot}
                            </span>
                            <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                              {o.order_number}
                            </span>
                            <span
                              className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full border capitalize ${statusTone(
                                o.status
                              )}`}
                            >
                              {statusLabel(o.status)}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2">
                            <span>{o.fabric_name_snapshot || '-'}</span>
                            <span>·</span>
                            <span>
                              {o.is_cut_confirmed ? `${o.confirmed_used_meters} yd` : `~${o.estimated_meters} yd`}
                            </span>
                            {o.assigned_tailor_id?.name && (
                              <>
                                <span>·</span>
                                <span>{o.assigned_tailor_id.name}</span>
                              </>
                            )}
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(o.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 ml-auto shrink-0">
                        {o.status === 'ready' && cust.phone && cust.phone !== 'N/A' && (
                          <button
                            type="button"
                            disabled={alertingKey === `order-${o._id}`}
                            onClick={() => sendOrderReadyAlert(o, cust.name, cust.phone)}
                            title={isSo ? 'Dir Alert: Dharkaagu waa diyaar' : 'Send Ready Alert'}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 text-[11px] font-bold cursor-pointer"
                          >
                            <BellRing className="w-3.5 h-3.5" />
                            <span>{isSo ? 'Alert' : 'Alert'}</span>
                          </button>
                        )}
                        <div className="text-right">
                          <div className="text-sm font-extrabold text-slate-900">
                            {formatUSD(o.total_price_usd)}
                          </div>
                          <div
                            className={`text-[11px] font-bold ${
                              o.remaining_balance_usd > 0 ? 'text-rose-600' : 'text-emerald-600'
                            }`}
                          >
                            {o.remaining_balance_usd > 0
                              ? `${isSo ? 'Hadhay:' : 'Bal:'} ${formatUSD(o.remaining_balance_usd)}`
                              : isSo
                              ? '✓ La bixiyay'
                              : '✓ Paid'}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Direct Fabric Purchases Card */}
            <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3.5">
              <h2 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </span>
                {isSo ? 'Maradaha uu Toos uga Iibsaday' : 'Direct Fabric Purchases'} ({detail.fabric_sales?.length || 0})
              </h2>

              {detail.fabric_sales?.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-5">
                  {isSo ? 'Weli maro toos ah kama iibsan.' : 'No direct fabric purchases yet.'}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {detail.fabric_sales.map((s) => (
                    <div
                      key={s._id}
                      className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/40 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-slate-900 truncate">
                          {s.fabric_name_snapshot}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {s.meters_sold} yd × {formatUSD(s.price_per_meter_usd)} ·{' '}
                          {new Date(s.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-extrabold text-slate-900">
                          {formatUSD(s.total_amount_usd)}
                        </p>
                        <p
                          className={`text-[11px] font-bold ${
                            s.remaining_balance_usd > 0 ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                        >
                          {s.remaining_balance_usd > 0
                            ? `${isSo ? 'Hadhay:' : 'Bal:'} ${formatUSD(s.remaining_balance_usd)}`
                            : isSo
                            ? '✓ La bixiyay'
                            : '✓ Paid'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT 5 COLS: Measurements + Debts & Payment History */}
          <div className="lg:col-span-5 space-y-5">
            {/* Saved Measurements Card */}
            <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3.5">
              <h2 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Ruler className="w-4 h-4" />
                </span>
                {isSo ? 'Cabbirrada u Kaydsan' : 'Saved Measurements'} ({detail.measurements?.length || 0})
              </h2>

              {detail.measurements?.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-5">
                  {isSo ? 'Cabbirro weli looma kaydin.' : 'No measurements saved yet.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {detail.measurements.map((m) => (
                    <div
                      key={m._id}
                      className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs sm:text-sm text-slate-900">
                          {isSo
                            ? m.garment_type_id?.name_so || m.garment_type_id?.name_en || 'Dhar'
                            : m.garment_type_id?.name_en || 'Garment'}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(m.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {Object.entries(m.values || {}).map(([k, v]) => (
                          <div
                            key={k}
                            className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200/70 flex items-center justify-between text-xs"
                          >
                            <span className="text-slate-500 capitalize truncate">
                              {k.replace(/_/g, ' ')}
                            </span>
                            <strong className="text-slate-900 ml-1">{v}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Debts & Payment History Card */}
            <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-4">
              <h2 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </span>
                {isSo ? 'Daymaha & Lacag-bixinta' : 'Debts & Payments'}
              </h2>

              {detail.debts?.length === 0 ? (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold text-center">
                  {isSo ? '✓ Macmiilkan wax deyn ah laguma laha!' : '✓ No outstanding debts!'}
                </div>
              ) : (
                <div className="space-y-2">
                  {detail.debts.map((d) => (
                    <div
                      key={`${d.type}-${d._id}`}
                      className="p-3.5 rounded-2xl border border-rose-200/80 bg-rose-50/40 flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                          {d.item_label}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {d.reference}
                          {d.debt_due_date
                            ? ` · ${isSo ? 'Ballanta:' : 'Due:'} ${new Date(
                                d.debt_due_date
                              ).toLocaleDateString()}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {isSubscriptionActive && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayTarget(d);
                              setPayForm({
                                amount_usd: String(d.remaining_balance_usd),
                                payment_method: 'cash',
                                notes: '',
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-2xs cursor-pointer"
                          >
                            <Banknote className="w-3.5 h-3.5" />
                            <span>{isSo ? 'Bixi' : 'Pay'}</span>
                          </button>
                        )}
                        {cust.phone && cust.phone !== 'N/A' && (
                          <button
                            type="button"
                            disabled={alertingKey === `debt-${d._id}`}
                            onClick={() => sendDebtAlert(d, cust.name, cust.phone)}
                            title={isSo ? 'Dir Alert Deyn' : 'Send Debt Alert'}
                            className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-100 cursor-pointer"
                          >
                            <BellRing className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <div className="text-right">
                          <p className="text-sm font-extrabold text-rose-700">
                            {formatUSD(d.remaining_balance_usd)}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {isSo ? 'ka mid ah' : 'of'} {formatUSD(d.total_amount_usd)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {detail.payments?.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {isSo ? 'Rasiidyada Lacag-bixinta' : 'Payment Receipts'} ({detail.payments.length})
                  </p>
                  {detail.payments.map((p) => (
                    <div
                      key={p._id}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-800">{p.receipt_number}</span>
                        <span className="text-slate-400 ml-2">
                          {new Date(p.created_at).toLocaleDateString()} · {p.payment_method}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-emerald-700">
                          +{formatUSD(p.amount_usd)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handlePrintMiniReceipt({
                              receipt_number: p.receipt_number,
                              customer_name: cust.name,
                              customer_phone: cust.phone,
                              item_label:
                                p.order_id?.garment_name_snapshot || p.notes || (isSo ? 'Lacag-bixin' : 'Payment'),
                              amount_paid_usd: p.amount_usd,
                              payment_method: p.payment_method,
                              date: p.created_at,
                            })
                          }
                          title={isSo ? 'Daabac Rasiidka' : 'Print Receipt'}
                          className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Pay Customer Debt Modal */}
        {payTarget && (
          <div className="fixed inset-0 bg-black/45 flex items-center justify-center p-4 z-50">
            <form onSubmit={handlePayDebtSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
              <div>
                <h3 className="font-bold text-lg text-slate-900">
                  {isSo ? 'Bixi Deynta Macmiilka' : 'Record Customer Payment'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {cust.name} · {payTarget.item_label} ({isSo ? 'Hadhay:' : 'Due:'}{' '}
                  <strong className="text-rose-600">{formatUSD(payTarget.remaining_balance_usd)}</strong>)
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isSo ? 'Lacagta la bixinayo (USD)' : 'Amount to Pay (USD)'}
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={payTarget.remaining_balance_usd}
                  value={payForm.amount_usd}
                  onChange={(e) => setPayForm({ ...payForm, amount_usd: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('paymentMethod')}
                </label>
                <select
                  value={payForm.payment_method}
                  onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
                >
                  <option value="cash">{isSo ? 'Kaash (Cash)' : 'Cash'}</option>
                  <option value="mobile_money">{isSo ? 'EVC Plus / Zaad / Sahal' : 'Mobile Money'}</option>
                  <option value="bank">{isSo ? 'Bangiga' : 'Bank'}</option>
                </select>
              </div>

              <input
                placeholder={isSo ? 'Faahfaahin (Ikhtiyaari)' : 'Notes (optional)'}
                value={payForm.notes}
                onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPayTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={paySubmitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
                >
                  <Banknote className="w-4 h-4" />
                  {paySubmitting
                    ? isSo ? 'Kaydinaya...' : 'Saving...'
                    : isSo ? 'Xaqiiji & Diyaari Rasiid' : 'Confirm & Receipt'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Mini Printable Receipt Ready Modal */}
        {receiptData && (
          <div className="fixed inset-0 bg-black/45 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
              <div className="text-center space-y-1">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isSo ? 'Lacagta Waa La Bixiyay' : 'Payment Recorded'}
                </span>
                <h3 className="font-extrabold text-lg text-slate-900 pt-1">
                  {tenant?.name || 'MaamulDhar'}
                </h3>
                <p className="font-mono text-xs text-slate-500">
                  {receiptData.receipt_number} · {new Date(receiptData.date).toLocaleString()}
                </p>
              </div>

              <div className="border-y border-dashed border-slate-300 py-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">{isSo ? 'Macmiilka:' : 'Customer:'}</span>
                  <strong className="text-slate-900">{receiptData.customer_name}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{isSo ? 'Faahfaahin:' : 'Item:'}</span>
                  <strong className="text-slate-900">{receiptData.item_label}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{isSo ? 'Habka:' : 'Method:'}</span>
                  <strong className="text-slate-900 capitalize">
                    {String(receiptData.payment_method || '').replace('_', ' ')}
                  </strong>
                </div>
                <div className="flex justify-between items-center pt-1.5 border-t border-slate-100 text-sm">
                  <span className="font-bold text-emerald-700">{isSo ? 'La Bixiyay:' : 'Paid:'}</span>
                  <strong className="text-emerald-700 text-base">
                    {formatUSD(receiptData.amount_paid_usd)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{isSo ? 'Baaqiga Haray:' : 'Remaining:'}</span>
                  <strong className={receiptData.remaining_balance_usd > 0 ? 'text-rose-600' : 'text-emerald-600'}>
                    {formatUSD(receiptData.remaining_balance_usd)}
                  </strong>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReceiptData(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {isSo ? 'Xir' : 'Close'}
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintMiniReceipt(receiptData)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  {isSo ? 'Daabac Rasiid' : 'Print Receipt'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Customer Modal */}
        {editCustomer && (
          <div className="fixed inset-0 bg-black/45 flex items-center justify-center p-4 z-50">
            <form onSubmit={handleSaveEdit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
              <h3 className="font-bold text-lg text-slate-900">
                {isSo ? 'Wax ka Beddel Macmiilka' : 'Edit Customer'}
              </h3>
              <input
                required
                placeholder={isSo ? 'Magaca Macmiilka' : 'Customer Name'}
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                required
                placeholder={isSo ? 'Lambarka Telefoonka' : 'Phone Number'}
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <textarea
                placeholder={t('notes')}
                value={editForm.notes}
                onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditCustomer(null)}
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

  // =========================================================================
  // CUSTOMERS DIRECTORY VIEW (3 Top Action Buttons + Customer Cards)
  // =========================================================================
  const readyCustomersCount = customers.filter(
    (c) => (c.stats?.ready_orders_count || 0) > 0
  ).length;
  const withDebtCount = customers.filter(
    (c) => (c.stats?.outstanding_balance_usd || 0) > 0
  ).length;
  const totalOutstanding = customers.reduce(
    (sum, c) => sum + (c.stats?.outstanding_balance_usd || 0),
    0
  );

  const visibleCustomers = customers.filter((c) => {
    if (filter === 'ready') return (c.stats?.ready_orders_count || 0) > 0;
    if (filter === 'debt') return (c.stats?.outstanding_balance_usd || 0) > 0;
    return true;
  });

  return (
    <div className="space-y-5 rise-in">
      {/* Top Title + Search + Add */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            {t('navCustomers')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {isSo
              ? 'Guji macmiil kasta si aad u aragto dharkiisa, cabbirradiisa, maradaha iyo daymihiisa.'
              : 'Click any customer card to open their full garments, measurements, fabrics & debts profile.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                loadCustomers(e.target.value);
              }}
              placeholder={isSo ? 'Raadi magac, lambar, ID...' : 'Search name, phone, ID...'}
              className="w-full pl-9 pr-3.5 py-2.5 border border-slate-200 rounded-2xl text-xs sm:text-sm bg-white shadow-2xs"
            />
          </div>
          {isSubscriptionActive && (
            <button
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer shrink-0 transition-all"
            >
              <Plus className="w-4 h-4" />
              {isSo ? 'Macmiil Cusub' : 'Add Customer'}
            </button>
          )}
        </div>
      </div>

      {/* Compact Top Filter Chips + 1-Click Bulk WhatsApp Ready Alert Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`inline-flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3.5 py-2 rounded-xl border text-[11px] sm:text-xs font-bold transition-all cursor-pointer min-w-0 ${
              filter === 'all'
                ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
            <span className="truncate">{isSo ? 'Dhammaan' : 'All'}</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] sm:text-[10.5px] font-extrabold shrink-0 ${
                filter === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {customers.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilter('ready')}
            className={`inline-flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3.5 py-2 rounded-xl border text-[11px] sm:text-xs font-bold transition-all cursor-pointer min-w-0 ${
              filter === 'ready'
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
            }`}
          >
            <PackageCheck className={`w-3.5 h-3.5 shrink-0 hidden sm:block ${filter === 'ready' ? 'text-white' : 'text-emerald-600'}`} />
            <span className="truncate">{isSo ? 'Diyaar' : 'Ready'}</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] sm:text-[10.5px] font-extrabold shrink-0 ${
                filter === 'ready' ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {readyCustomersCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilter('debt')}
            className={`inline-flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3.5 py-2 rounded-xl border text-[11px] sm:text-xs font-bold transition-all cursor-pointer min-w-0 ${
              filter === 'debt'
                ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
            }`}
          >
            <Wallet className={`w-3.5 h-3.5 shrink-0 hidden sm:block ${filter === 'debt' ? 'text-white' : 'text-rose-600'}`} />
            <span className="truncate sm:hidden">{isSo ? 'Deyn' : 'Debt'}</span>
            <span className="hidden sm:inline">{isSo ? 'Deyn Leh' : 'Has Debt'}</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] sm:text-[10.5px] font-extrabold shrink-0 truncate ${
                filter === 'debt' ? 'bg-white/20 text-white' : 'bg-rose-50 text-rose-700'
              }`}
            >
              <span className="sm:hidden">{formatUSD(totalOutstanding)}</span>
              <span className="hidden sm:inline">{withDebtCount} · {formatUSD(totalOutstanding)}</span>
            </span>
          </button>
        </div>

        <button
          type="button"
          disabled={sendingBulkReady || readyCustomersCount === 0}
          onClick={handleBulkNotifyReady}
          title={
            isSo
              ? 'Hal mar WhatsApp ugu wada dir dhammaan dadka dharkoodu diyaar yahay (qof walba magaciisa)'
              : 'Send personalized WhatsApp ready alert to all customers with ready clothes'
          }
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs disabled:opacity-45 cursor-pointer transition-all w-full sm:w-auto"
        >
          <BellRing className="w-3.5 h-3.5" />
          <span>
            {sendingBulkReady
              ? isSo
                ? 'Diraya WhatsApp...'
                : 'Sending WhatsApp...'
              : isSo
              ? `Ogeysii Dhammaan Diyaarka (${readyCustomersCount})`
              : `Alert All Ready (${readyCustomersCount})`}
          </span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-sm font-medium">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs sm:text-sm font-medium flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="font-bold text-xs cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {detailLoading && (
        <div className="p-3 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-2xl text-xs font-semibold text-center">
          {t('loading')}
        </div>
      )}

      {/* Customer Cards Grid */}
      {visibleCustomers.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-2 shadow-2xs">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
            <Users className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-700">{t('noData')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
          {visibleCustomers.map((c) => {
            const st = c.stats || {};
            const hasDebt = (st.outstanding_balance_usd || 0) > 0;
            const hasReady = (st.ready_orders_count || 0) > 0;
            const tone = getTone(c.name || c._id);

            return (
              <div
                key={c._id}
                onClick={() => openDetail(c._id)}
                className="group bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 hover:border-indigo-300 shadow-2xs hover:shadow-lg transition-all duration-200 p-3 sm:p-4 flex flex-col justify-between gap-2.5 sm:gap-3.5 cursor-pointer min-w-0"
              >
                {/* Top: Avatar + Name + Code */}
                <div className="flex items-start justify-between gap-1.5 sm:gap-2.5 min-w-0">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br ${tone} text-white font-extrabold text-xs sm:text-sm flex items-center justify-center shrink-0 shadow-xs`}
                    >
                      {getInitials(c.name)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-xs sm:text-sm truncate group-hover:text-indigo-700 transition-colors">
                        {c.name}
                      </h3>
                      <div className="flex items-center gap-1 mt-0.5 text-[10px] sm:text-[11px] text-slate-500">
                        <Phone className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{c.phone}</span>
                      </div>
                    </div>
                  </div>
                  <span className="hidden sm:inline-block font-mono text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md shrink-0">
                    {c.customer_code}
                  </span>
                </div>

                {/* Middle: 3-Stat Mini Strip */}
                <div className="grid grid-cols-3 gap-1 sm:gap-1.5 text-center bg-slate-50/90 rounded-xl sm:rounded-2xl p-1.5 sm:p-2.5 border border-slate-100">
                  <div className="min-w-0">
                    <p className="text-[8.5px] sm:text-[9.5px] uppercase tracking-wider text-slate-400 font-bold truncate">
                      {isSo ? 'Dharka' : 'Orders'}
                    </p>
                    <p className="text-[11px] sm:text-xs font-extrabold text-slate-800 mt-0.5">
                      {st.orders_count || 0}
                    </p>
                  </div>
                  <div className="border-x border-slate-200/70 min-w-0">
                    <p className="text-[8.5px] sm:text-[9.5px] uppercase tracking-wider text-slate-400 font-bold truncate">
                      {isSo ? 'Diyaar' : 'Ready'}
                    </p>
                    <p className={`text-[11px] sm:text-xs font-extrabold mt-0.5 ${hasReady ? 'text-emerald-600' : 'text-slate-700'}`}>
                      {st.ready_orders_count || 0}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[8.5px] sm:text-[9.5px] uppercase tracking-wider text-slate-400 font-bold truncate">
                      {isSo ? 'Wadarta' : 'Spent'}
                    </p>
                    <p className="text-[11px] sm:text-xs font-extrabold text-slate-900 mt-0.5 truncate">
                      {formatUSD(st.total_billed_usd || 0)}
                    </p>
                  </div>
                </div>

                {/* Footer: Status Pill + Small Alert Button + Open Profile */}
                <div className="flex items-center justify-between gap-1.5 sm:gap-2 pt-0.5">
                  <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap min-w-0">
                    {hasReady ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9.5px] sm:text-[10.5px] font-bold">
                        <PackageCheck className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                        {st.ready_orders_count} {isSo ? 'Diyaar' : 'Ready'}
                      </span>
                    ) : hasDebt ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[9.5px] sm:text-[10.5px] font-bold">
                        <AlertTriangle className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                        {formatUSD(st.outstanding_balance_usd)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-slate-100 text-slate-600 text-[9.5px] sm:text-[10.5px] font-semibold">
                        <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-600 shrink-0" />
                        {isSo ? 'Nadiif' : 'Clear'}
                      </span>
                    )}

                    {(hasReady || hasDebt) && c.phone && c.phone !== 'N/A' && (
                      <button
                        type="button"
                        onClick={(e) => handleCardQuickAlert(e, c)}
                        title={
                          hasReady
                            ? isSo
                              ? 'Dir Alert: Dharkaagu waa diyaar'
                              : 'Send Ready Alert'
                            : isSo
                            ? 'Dir Alert Deyn'
                            : 'Send Debt Alert'
                        }
                        className={`inline-flex items-center gap-1 px-2 py-0.5 sm:py-1 rounded-full text-[9.5px] sm:text-[10.5px] font-bold border cursor-pointer transition-colors ${
                          hasReady
                            ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                            : 'bg-rose-600 text-white border-rose-600 hover:bg-rose-700'
                        }`}
                      >
                        <BellRing className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                        <span>Alert</span>
                      </button>
                    )}
                  </div>

                  <span className="hidden sm:inline-flex items-center gap-0.5 text-xs font-bold text-slate-500 group-hover:text-indigo-700 transition-colors shrink-0">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Customer Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/45 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleAdd} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-slate-900">
              {isSo ? 'Diiwaangeli Macmiil Cusub' : 'Add New Customer'}
            </h3>
            <input
              required
              placeholder={isSo ? 'Magaca Macmiilka' : 'Customer Name'}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              required
              placeholder={isSo ? 'Lambarka Telefoonka' : 'Phone Number'}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <textarea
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
    </div>
  );
}
