import React, { useEffect, useState } from 'react';
import { apiFetch, formatUSD } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  DollarSign,
  AlertTriangle,
  Plus,
  CheckCircle2,
  Clock,
  MessageSquare,
  BellRing,
  Undo2,
  X,
} from 'lucide-react';

export default function SuperAdminNotificationsPage() {
  const { lang } = useAuth();
  const isSo = lang === 'so';
  const [activeTab, setActiveTab] = useState('billing'); // 'billing' | 'problems'
  const [tenants, setTenants] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [billingStatusFilter, setBillingStatusFilter] = useState('all'); // 'all' | 'unpaid' | 'paid'
  const [billingList, setBillingList] = useState([]);
  const [problems, setProblems] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [annForm, setAnnForm] = useState({
    tenant_id: '',
    title: '',
    message: '',
    tone: 'info',
  });
  const [sendingAnn, setSendingAnn] = useState(false);
  const [problemFilter, setProblemFilter] = useState('all');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Mark Paid Modal
  const [payTarget, setPayTarget] = useState(null);
  const [payForm, setPayForm] = useState({
    amount_usd: '',
    payment_method: 'EVC Plus',
    reference: '',
    note: '',
    paid_at: new Date().toISOString().slice(0, 10),
  });

  // Notify Owner Modal (single or all)
  const [notifyTarget, setNotifyTarget] = useState(null); // billingObj | 'all' | null
  const [notifyForm, setNotifyForm] = useState({
    amount_usd: '',
    notify_message: '',
  });

  // New Problem Modal (Super Admin logging a problem)
  const [showProblemModal, setShowProblemModal] = useState(false);
  const [problemForm, setProblemForm] = useState({
    tenant_id: '',
    title: '',
    category: 'technical',
    priority: 'medium',
    description: '',
  });

  // Update Problem Status/Note Modal
  const [editProblem, setEditProblem] = useState(null);
  const [editProblemForm, setEditProblemForm] = useState({
    status: 'open',
    admin_note: '',
  });

  const loadAll = async (month = selectedMonth) => {
    setError('');
    try {
      const [tList, bList, pList, aList] = await Promise.all([
        apiFetch('/super-admin/tenants'),
        apiFetch(`/super-admin/billing?month=${encodeURIComponent(month)}`),
        apiFetch('/super-admin/problems'),
        apiFetch('/super-admin/announcements').catch(() => []),
      ]);
      setTenants(tList);
      setBillingList(bList);
      setProblems(pList);
      setAnnouncements(Array.isArray(aList) ? aList : []);
      if (tList.length > 0 && !problemForm.tenant_id) {
        setProblemForm((prev) => ({ ...prev, tenant_id: tList[0]._id }));
      }
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll(selectedMonth);
  }, [selectedMonth]);

  const handleMarkPaid = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    try {
      await apiFetch(`/super-admin/billing/${payTarget._id}/pay`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...payForm,
          amount_usd: Number(payForm.amount_usd),
        }),
      });
      setPayTarget(null);
      setSuccessMsg(isSo ? 'Lacag-bixinta waa la xaqiijiyay.' : 'Payment marked as paid.');
      loadAll(selectedMonth);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMarkUnpaid = async (record) => {
    const confirmText = isSo
      ? `Ma hubtaa inaad ${record.tenant_id?.name} (${record.billing_period}) ka dhigto Aan la bixin?`
      : `Mark ${record.tenant_id?.name} (${record.billing_period}) as Unpaid?`;
    if (!window.confirm(confirmText)) return;
    setError('');
    try {
      await apiFetch(`/super-admin/billing/${record._id}/unpay`, { method: 'PATCH' });
      loadAll(selectedMonth);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSendNotify = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    try {
      if (notifyTarget === 'all') {
        await apiFetch('/super-admin/billing/notify-all', {
          method: 'POST',
          body: JSON.stringify({
            month: selectedMonth,
            notify_message: notifyForm.notify_message,
          }),
        });
        setSuccessMsg(
          isSo
            ? `Ogeysiis lacag-bixin ayaa loo diray dhammaan kuwa aan bixin bisha ${selectedMonth}.`
            : `Payment reminder sent to all unpaid shops for ${selectedMonth}.`
        );
      } else {
        await apiFetch(`/super-admin/billing/${notifyTarget._id}/notify`, {
          method: 'POST',
          body: JSON.stringify({
            amount_usd: notifyForm.amount_usd ? Number(notifyForm.amount_usd) : undefined,
            notify_message: notifyForm.notify_message,
          }),
        });
        setSuccessMsg(
          isSo
            ? `Ogeysiis lacag-bixin ayaa loo diray ${notifyTarget.tenant_id?.name}.`
            : `Payment reminder sent to ${notifyTarget.tenant_id?.name}.`
        );
      }
      setNotifyTarget(null);
      loadAll(selectedMonth);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateProblem = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/super-admin/problems', {
        method: 'POST',
        body: JSON.stringify(problemForm),
      });
      setShowProblemModal(false);
      setProblemForm((prev) => ({
        ...prev,
        title: '',
        description: '',
      }));
      loadAll(selectedMonth);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateProblem = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/super-admin/problems/${editProblem._id}`, {
        method: 'PATCH',
        body: JSON.stringify(editProblemForm),
      });
      setEditProblem(null);
      loadAll(selectedMonth);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSendAnnouncement = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSendingAnn(true);
    try {
      await apiFetch('/super-admin/announcements', {
        method: 'POST',
        body: JSON.stringify({
          tenant_id: annForm.tenant_id || null,
          title: annForm.title,
          message: annForm.message,
          tone: annForm.tone,
        }),
      });
      setAnnForm({ tenant_id: '', title: '', message: '', tone: 'info' });
      setSuccessMsg(
        isSo ? 'Fariinta waxaa loo diray dukaamada!' : 'Announcement sent to shops!'
      );
      loadAll(selectedMonth);
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingAnn(false);
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    try {
      await apiFetch(`/super-admin/announcements/${id}`, { method: 'DELETE' });
      loadAll(selectedMonth);
    } catch (err) {
      setError(err.message);
    }
  };

  const paidRecords = billingList.filter((b) => b.status === 'paid');
  const unpaidRecords = billingList.filter((b) => b.status !== 'paid');
  const totalPaidUSD = paidRecords.reduce((sum, b) => sum + (Number(b.amount_usd) || 0), 0);
  const filteredBilling = billingList.filter((b) =>
    billingStatusFilter === 'all' ? true : b.status === billingStatusFilter
  );

  const filteredProblems = problems.filter(
    (p) => problemFilter === 'all' || p.status === problemFilter
  );
  const openCount = problems.filter((p) => p.status !== 'resolved').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{isSo ? 'Ogeysiisyada & Biilasha' : 'Notifications & Billing'}</h2>
          <p className="text-xs text-slate-500">
            {isSo
              ? 'Liiska dhammaan milkiilayaasha (La bixiyay & Aan la bixin bil kasta), ogeysiinta lacagta, iyo ciladaha.'
              : 'Monthly owner billing status (Paid & Unpaid), payment reminders, and problem reports.'}
          </p>
        </div>

        {/* Two Type Switcher: Billing | Problem */}
        <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 self-start">
          <button
            onClick={() => setActiveTab('billing')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
              activeTab === 'billing'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            {isSo ? 'Biilasha' : 'Billing'}
            {unpaidRecords.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-500 text-white">
                {unpaidRecords.length} {isSo ? 'aan bixin' : 'unpaid'}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('problems')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
              activeTab === 'problems'
                ? 'bg-white text-rose-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            {isSo ? 'Ciladaha' : 'Problems'}
            {openCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-600 text-white">
                {openCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('announcements')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
              activeTab === 'announcements'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BellRing className="w-3.5 h-3.5" />
            {isSo ? 'Fariimaha Dukaamada' : 'Shop Messages'}
          </button>
        </div>
      </div>

      {activeTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form
            onSubmit={handleSendAnnouncement}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs"
          >
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                {isSo ? 'U Dir Fariin Dukaamada (Kor ka Muuqata)' : 'Send Top System Message to Shops'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isSo
                  ? 'Fariintan waxay si toos ah uga soo muuqanaysaa kore ee shaashadda dukaamada.'
                  : 'This message appears at the top of the shop dashboard/screen.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isSo ? 'Dukaanka' : 'Target Shop'}
                </label>
                <select
                  value={annForm.tenant_id}
                  onChange={(e) => setAnnForm({ ...annForm, tenant_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
                >
                  <option value="">{isSo ? 'Dhammaan Dukaamada' : 'All Shops'}</option>
                  {tenants.map((tn) => (
                    <option key={tn._id} value={tn._id}>
                      {tn.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isSo ? 'Nooca Fariinta' : 'Message Style'}
                </label>
                <select
                  value={annForm.tone}
                  onChange={(e) => setAnnForm({ ...annForm, tone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
                >
                  <option value="info">{isSo ? 'Ogeysiin (Buluug)' : 'Info (Blue)'}</option>
                  <option value="warning">{isSo ? 'Digniin (Jaalle)' : 'Warning (Amber)'}</option>
                  <option value="success">{isSo ? 'Guul / Wanaagsan (Cagaar)' : 'Success (Green)'}</option>
                </select>
              </div>
            </div>

            <input
              value={annForm.title}
              onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
              placeholder={isSo ? 'Cinwaanka fariinta (ikhtiyaari)' : 'Message title (optional)'}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />

            <textarea
              required
              rows={3}
              value={annForm.message}
              onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })}
              placeholder={isSo ? 'Qor fariinta aad u dirayso dukaamada...' : 'Write your announcement message...'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />

            <button
              type="submit"
              disabled={sendingAnn}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              {sendingAnn
                ? '...'
                : isSo
                ? 'U Dir Dukaamada Hadda'
                : 'Send Message to Shops'}
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
            <h3 className="font-bold text-slate-900 text-base">
              {isSo ? 'Fariimaha Hadda Socda' : 'Active Shop Messages'} ({announcements.length})
            </h3>
            {announcements.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                {isSo ? 'Weli fariin lama dirin.' : 'No announcements sent yet.'}
              </p>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {announcements.map((a) => (
                  <div
                    key={a._id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                          {a.tenant_id?.name || (isSo ? 'Dhammaan Dukaamada' : 'All Shops')}
                        </span>
                        {a.title && <span className="font-bold text-xs text-slate-900">{a.title}</span>}
                      </div>
                      <p className="text-xs text-slate-700 mt-1">{a.message}</p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {new Date(a.created_at).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAnnouncement(a._id)}
                      className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer shrink-0"
                      title={isSo ? 'Tirtir' : 'Delete'}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium">
          {successMsg}
        </div>
      )}

      {/* TAB 1: BILLING (ALL OWNERS PAID / UNPAID PER MONTH) */}
      {activeTab === 'billing' && (
        <div className="space-y-4">
          {/* Month KPI Cards */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200">
              <p className="text-[11px] sm:text-xs text-slate-500 truncate">{isSo ? 'Dhammaan Milkiilayaasha' : 'All Owners'} ({selectedMonth})</p>
              <p className="text-lg sm:text-2xl font-bold text-slate-900 mt-1">{billingList.length}</p>
            </div>
            <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200">
              <p className="text-[11px] sm:text-xs text-slate-500 truncate">{isSo ? 'Bixiyay Bishan' : 'Paid This Month'}</p>
              <p className="text-lg sm:text-2xl font-bold text-emerald-600 mt-1">
                {paidRecords.length}{' '}
                <span className="text-xs sm:text-sm font-semibold text-slate-500">
                  ({formatUSD(totalPaidUSD)})
                </span>
              </p>
            </div>
            <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200">
              <p className="text-[11px] sm:text-xs text-slate-500 truncate">{isSo ? 'Aan Bixin Bishan' : 'Unpaid This Month'}</p>
              <p className="text-lg sm:text-2xl font-bold text-rose-600 mt-1">{unpaidRecords.length}</p>
            </div>
          </div>

          {/* Controls: Month Picker, Filter Pills, Notify All */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600">{isSo ? 'Bisha:' : 'Month:'}</label>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
                />
              </div>

              <div className="flex items-center gap-1">
                {[
                  { id: 'all', label: `${isSo ? 'Dhammaan' : 'All'} (${billingList.length})` },
                  { id: 'unpaid', label: `${isSo ? 'Aan Bixin' : 'Unpaid'} (${unpaidRecords.length})` },
                  { id: 'paid', label: `${isSo ? 'Bixiyay' : 'Paid'} (${paidRecords.length})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setBillingStatusFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      billingStatusFilter === f.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {unpaidRecords.length > 0 && (
              <button
                onClick={() => {
                  setNotifyTarget('all');
                  setNotifyForm({
                    amount_usd: '',
                    notify_message: isSo
                      ? `Fadlan bixi lacagta bisha ${selectedMonth}.`
                      : `Please pay your monthly fee for ${selectedMonth}.`,
                  });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold cursor-pointer self-start sm:self-auto"
              >
                <BellRing className="w-3.5 h-3.5" />
                {isSo ? 'Ogeysii Dhammaan Kuwa Aan Bixin' : 'Notify All Unpaid'} ({unpaidRecords.length})
              </button>
            )}
          </div>

          {/* All Owners Billing Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">{isSo ? 'Dukaanka & Milkiilaha' : 'Shop & Owner'}</th>
                    <th className="px-4 py-3">{isSo ? 'Bisha' : 'Month'}</th>
                    <th className="px-4 py-3">{isSo ? 'Xaaladda' : 'Status'}</th>
                    <th className="px-4 py-3">{isSo ? 'Qiimaha' : 'Amount'}</th>
                    <th className="px-4 py-3">{isSo ? 'Habka & Tixraaca' : 'Method & Ref'}</th>
                    <th className="px-4 py-3 text-right">{isSo ? 'Hawlaha' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredBilling.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">
                          {b.tenant_id?.name || '-'}
                        </div>
                        <div className="text-xs text-slate-400">
                          {b.tenant_id?.owner_name} · {b.tenant_id?.owner_phone}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                        {b.billing_period}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {b.status === 'paid' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                              <CheckCircle2 className="w-3 h-3" />
                              {isSo ? 'La Bixiyay' : 'Paid'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
                              <Clock className="w-3 h-3" />
                              {isSo ? 'Aan La Bixin' : 'Unpaid'}
                            </span>
                          )}
                          {b.status === 'unpaid' && b.notified && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                              {isSo ? 'La Ogeysiiyay' : 'Notified'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-800">
                        {Number(b.amount_usd) > 0 ? formatUSD(b.amount_usd) : '-'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {b.status === 'paid' ? (
                          <div>
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                              {b.payment_method || (isSo ? 'La Bixiyay' : 'Paid')}
                            </span>
                            {b.reference && <span className="ml-1.5">#{b.reference}</span>}
                            {b.paid_at && (
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                {new Date(b.paid_at).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        {b.status === 'unpaid' ? (
                          <>
                            <button
                              onClick={() => {
                                setNotifyTarget(b);
                                setNotifyForm({
                                  amount_usd: Number(b.amount_usd) > 0 ? String(b.amount_usd) : '',
                                  notify_message:
                                    b.notify_message ||
                                    (isSo
                                      ? `Fadlan bixi lacagta bisha ${b.billing_period}.`
                                      : `Please pay your monthly fee for ${b.billing_period}.`),
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer"
                            >
                              <BellRing className="w-3 h-3" />
                              {b.notified ? (isSo ? 'Dib u Ogeysii' : 'Re-Notify') : (isSo ? 'Ogeysii' : 'Notify')}
                            </button>
                            <button
                              onClick={() => {
                                setPayTarget(b);
                                setPayForm({
                                  amount_usd: Number(b.amount_usd) > 0 ? String(b.amount_usd) : '',
                                  payment_method: 'EVC Plus',
                                  reference: '',
                                  note: '',
                                  paid_at: new Date().toISOString().slice(0, 10),
                                });
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              {isSo ? 'La Bixiyay' : 'Mark Paid'}
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleMarkUnpaid(b)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-medium cursor-pointer"
                          >
                            <Undo2 className="w-3 h-3" />
                            {isSo ? 'Ka Dhig Aan La Bixin' : 'Set Unpaid'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredBilling.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400 text-sm">
                        {isSo ? 'Milkiile ku habboon shaandhadan lama helin.' : 'No owners found for this filter.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PROBLEMS */}
      {activeTab === 'problems' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'all', label: isSo ? 'Dhammaan' : 'All' },
                { id: 'open', label: isSo ? 'Furan' : 'Open' },
                { id: 'in_progress', label: isSo ? 'Socota' : 'In Progress' },
                { id: 'resolved', label: isSo ? 'La Xalliyay' : 'Resolved' },
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setProblemFilter(st.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    problemFilter === st.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowProblemModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              {isSo ? 'Diiwaangeli Cilad' : 'Log Problem'}
            </button>
          </div>

          <div className="space-y-3">
            {filteredProblems.map((p) => (
              <div
                key={p._id}
                className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 text-sm">{p.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        p.status === 'resolved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : p.status === 'in_progress'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {p.status === 'in_progress'
                        ? (isSo ? 'Socota' : 'In Progress')
                        : p.status === 'resolved'
                          ? (isSo ? 'La Xalliyay' : 'Resolved')
                          : (isSo ? 'Furan' : 'Open')}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium capitalize ${
                        p.priority === 'high'
                          ? 'bg-red-100 text-red-700'
                          : p.priority === 'low'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {p.priority} {isSo ? 'ahmiyad' : 'priority'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] capitalize">
                      {p.category}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">
                      {p.tenant_id?.name || (isSo ? 'Dukaan aan la aqoon' : 'Unknown Shop')}
                    </span>
                    {' · '}
                    {isSo ? 'Waxaa soo sheegay' : 'Reported by'}{' '}
                    <span className="font-medium text-slate-700">
                      {p.reporter_name || p.tenant_id?.owner_name}
                    </span>{' '}
                    ({p.reporter_role === 'shop_owner' ? (isSo ? 'Milkiilaha Dukaanka' : 'Shop Owner') : (isSo ? 'Maamulka Sare' : 'Super Admin')})
                    {' · '}
                    {new Date(p.created_at).toLocaleString()}
                  </p>

                  <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100">
                    {p.description}
                  </p>

                  {p.admin_note && (
                    <div className="text-xs text-indigo-800 bg-indigo-50 p-2.5 rounded-lg border border-indigo-100 flex items-start gap-2">
                      <MessageSquare className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-semibold">{isSo ? 'Jawaabta Maamulka:' : 'Admin Reply:'}</span> {p.admin_note}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => {
                    setEditProblem(p);
                    setEditProblemForm({
                      status: p.status,
                      admin_note: p.admin_note || '',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer shrink-0"
                >
                  {p.status === 'resolved' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                  )}
                  {isSo ? 'Cusboonaysii / Jawaab' : 'Update / Reply'}
                </button>
              </div>
            ))}

            {filteredProblems.length === 0 && (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-400">
                {isSo ? 'Cilado lama helin shaandhadan.' : 'No problems found in this filter.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Mark Owner Paid */}
      {payTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleMarkPaid} className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg text-slate-900">{isSo ? 'Xaqiiji Lacag-Bixinta Milkiilaha' : 'Confirm Owner Payment'}</h3>
                <p className="text-xs text-slate-500">
                  {payTarget.tenant_id?.name} ({payTarget.tenant_id?.owner_name}) · {isSo ? 'Bisha:' : 'Month:'}{' '}
                  {payTarget.billing_period}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isSo ? 'Qiimaha (USD) *' : 'Amount (USD) *'}
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="25.00"
                    value={payForm.amount_usd}
                    onChange={(e) => setPayForm({ ...payForm, amount_usd: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{isSo ? 'Taariikhda Bixinta' : 'Paid Date'}</label>
                  <input
                    type="date"
                    value={payForm.paid_at}
                    onChange={(e) => setPayForm({ ...payForm, paid_at: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{isSo ? 'Habka' : 'Method'}</label>
                  <select
                    value={payForm.payment_method}
                    onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="EVC Plus">EVC Plus</option>
                    <option value="ZAAD">ZAAD</option>
                    <option value="Sahal">Sahal</option>
                    <option value="Cash">{isSo ? 'Kaash' : 'Cash'}</option>
                    <option value="Bank Transfer">{isSo ? 'Wareejin Bangi' : 'Bank Transfer'}</option>
                    <option value="Other">{isSo ? 'Kuwo Kale' : 'Other'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{isSo ? 'Tixraaca' : 'Reference'}</label>
                  <input
                    placeholder={isSo ? 'tus. EVC-8812' : 'e.g. EVC-8812'}
                    value={payForm.reference}
                    onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <textarea
                rows={2}
                placeholder={isSo ? 'Qoraal (Ikhtiyaari)' : 'Note (Optional)'}
                value={payForm.note}
                onChange={(e) => setPayForm({ ...payForm, note: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm cursor-pointer"
              >
                {isSo ? 'Ka noqo' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium cursor-pointer"
              >
                {isSo ? 'Xaqiiji Bixinta' : 'Confirm Paid'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Send Payment Due Notification to Owner */}
      {notifyTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSendNotify}
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg text-slate-900">
                  {notifyTarget === 'all'
                    ? (isSo ? `Ogeysii Dhammaan Kuwa Aan Bixin (${selectedMonth})` : `Notify All Unpaid (${selectedMonth})`)
                    : (isSo ? `Ogeysii ${notifyTarget.tenant_id?.name}` : `Notify ${notifyTarget.tenant_id?.name}`)}
                </h3>
                <p className="text-xs text-slate-500">
                  {isSo
                    ? 'Milkiiluhu wuxuu gudaha app-ka ka arki doonaa ogeysiiskan ilaa uu bixiyo.'
                    : 'The owner will see this payment notice inside their dashboard until paid.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotifyTarget(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {notifyTarget !== 'all' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isSo ? 'Lacagta la rabo (USD, Ikhtiyaari)' : 'Amount Due (USD, Optional)'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={isSo ? 'tus. 25.00' : 'e.g. 25.00'}
                    value={notifyForm.amount_usd}
                    onChange={(e) => setNotifyForm({ ...notifyForm, amount_usd: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isSo ? 'Farriinta Ogeysiiska' : 'Notification Message'}
                </label>
                <textarea
                  required
                  rows={3}
                  value={notifyForm.notify_message}
                  onChange={(e) =>
                    setNotifyForm({ ...notifyForm, notify_message: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNotifyTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm cursor-pointer"
              >
                {isSo ? 'Ka noqo' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium cursor-pointer"
              >
                {isSo ? 'Dir Ogeysiiska' : 'Send Notify'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Log Problem (Super Admin) */}
      {showProblemModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreateProblem}
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900">{isSo ? 'Diiwaangeli Cilad Dukaan' : 'Log Shop Problem'}</h3>
              <button
                type="button"
                onClick={() => setShowProblemModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{isSo ? 'Dukaanka' : 'Shop'}</label>
                <select
                  required
                  value={problemForm.tenant_id}
                  onChange={(e) => setProblemForm({ ...problemForm, tenant_id: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  {tenants.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name} ({t.owner_name})
                    </option>
                  ))}
                </select>
              </div>
              <input
                required
                placeholder={isSo ? 'Cinwaanka Ciladda' : 'Problem Title'}
                value={problemForm.title}
                onChange={(e) => setProblemForm({ ...problemForm, title: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={problemForm.category}
                  onChange={(e) => setProblemForm({ ...problemForm, category: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="technical">{isSo ? 'Farsamo' : 'Technical'}</option>
                  <option value="billing">{isSo ? 'Lacag-bixin' : 'Billing'}</option>
                  <option value="feature">{isSo ? 'Codsi Cusub' : 'Feature Request'}</option>
                  <option value="other">{isSo ? 'Kuwo Kale' : 'Other'}</option>
                </select>
                <select
                  value={problemForm.priority}
                  onChange={(e) => setProblemForm({ ...problemForm, priority: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="low">{isSo ? 'Ahmiyad Hooseysa' : 'Low Priority'}</option>
                  <option value="medium">{isSo ? 'Ahmiyad Dhexdhexaad ah' : 'Medium Priority'}</option>
                  <option value="high">{isSo ? 'Ahmiyad Sareysa' : 'High Priority'}</option>
                </select>
              </div>
              <textarea
                required
                rows={3}
                placeholder={isSo ? 'Sharax ciladda...' : 'Describe the problem...'}
                value={problemForm.description}
                onChange={(e) => setProblemForm({ ...problemForm, description: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowProblemModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm cursor-pointer"
              >
                {isSo ? 'Ka noqo' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-medium cursor-pointer"
              >
                {isSo ? 'Kaydi Ciladda' : 'Save Problem'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Update Problem Status & Reply */}
      {editProblem && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleUpdateProblem}
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900">{isSo ? 'Cusboonaysii Ciladda' : 'Update Problem'}</h3>
              <button
                type="button"
                onClick={() => setEditProblem(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-slate-500">
              <span className="font-semibold text-slate-800">{editProblem.title}</span> —{' '}
              {editProblem.tenant_id?.name}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{isSo ? 'Xaaladda' : 'Status'}</label>
                <select
                  value={editProblemForm.status}
                  onChange={(e) => setEditProblemForm({ ...editProblemForm, status: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="open">{isSo ? 'Furan' : 'Open'}</option>
                  <option value="in_progress">{isSo ? 'Socota' : 'In Progress'}</option>
                  <option value="resolved">{isSo ? 'La Xalliyay' : 'Resolved'}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isSo ? 'Qoraalka / Jawaabta Maamulka (Milkiiluhu waa arkaa)' : 'Admin Note / Reply (Visible to Shop Owner)'}
                </label>
                <textarea
                  rows={3}
                  placeholder={isSo ? 'Qor jawaabta ama xalka la gaaray...' : 'Write a note or resolution update...'}
                  value={editProblemForm.admin_note}
                  onChange={(e) =>
                    setEditProblemForm({ ...editProblemForm, admin_note: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditProblem(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm cursor-pointer"
              >
                {isSo ? 'Ka noqo' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium cursor-pointer"
              >
                {isSo ? 'Kaydi Cusboonaysiinta' : 'Save Update'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
