import React, { useEffect, useMemo, useState } from 'react';
import { apiFetch, formatUSD } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageCircle,
  Phone,
  Search,
  X,
} from 'lucide-react';

const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dueKey = (v) => (v ? new Date(v).toISOString().slice(0, 10) : null);
const dayDiff = (key) => {
  if (!key) return null;
  const [y, m, d] = key.split('-').map(Number);
  const [ty, tm, td] = ymd(new Date()).split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000);
};
const initials = (name = '?') =>
  name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

function DueBadge({ diff, isSo }) {
  if (diff === null)
    return (
      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 text-[11px] font-semibold">
        {isSo ? 'Taariikh ma leh' : 'No date'}
      </span>
    );
  if (diff < 0)
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
        <AlertTriangle className="w-3 h-3" /> {isSo ? `Dib u dhacay ${Math.abs(diff)}m` : `Overdue ${Math.abs(diff)}d`}
      </span>
    );
  if (diff === 0)
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
        <Clock className="w-3 h-3" /> {isSo ? 'Maanta' : 'Due today'}
      </span>
    );
  if (diff === 1)
    return (
      <span className="px-2.5 py-1 rounded-full bg-sky-100 text-sky-700 text-[11px] font-bold">
        {isSo ? 'Berri' : 'Tomorrow'}
      </span>
    );
  return (
    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
      {isSo ? `${diff} maalmood gudahood` : `In ${diff} days`}
    </span>
  );
}

export default function DebtsPage() {
  const { selectedBranchId, isSubscriptionActive, lang, t, theme } = useAuth();
  const isSo = lang === 'so';
  const [debts, setDebts] = useState([]);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedDay, setSelectedDay] = useState('');
  const [showMobileCal, setShowMobileCal] = useState(false);
  const [month, setMonth] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });
  const [payTarget, setPayTarget] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [dateTarget, setDateTarget] = useState(null);
  const [dateValue, setDateValue] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [remindingId, setRemindingId] = useState('');

  const load = async () => {
    const q = selectedBranchId ? `?branch_id=${selectedBranchId}` : '';
    const data = await apiFetch(`/debts${q}`);
    setDebts(
      (data.debts || []).map((d) => ({
        id: d._id,
        kind: d.type,
        name: d.customer_name,
        phone: d.customer_phone,
        reference: d.reference,
        item: d.item_label,
        total: d.total_amount_usd,
        paid: d.paid_amount_usd,
        remaining: d.remaining_balance_usd,
        key: dueKey(d.debt_due_date),
      }))
    );
  };

  useEffect(() => {
    load();
  }, [selectedBranchId]);

  const enriched = useMemo(() => debts.map((d) => ({ ...d, diff: dayDiff(d.key) })), [debts]);

  const totalDebt = enriched.reduce((s, d) => s + d.remaining, 0);
  const dueToday = enriched.filter((d) => d.diff === 0);
  const overdue = enriched.filter((d) => d.diff !== null && d.diff < 0);
  const thisWeek = enriched.filter((d) => d.diff !== null && d.diff >= 0 && d.diff <= 7);
  const noDate = enriched.filter((d) => d.diff === null);

  const tabs = [
    { id: 'all', label: isSo ? 'Dhammaan' : 'All', count: enriched.length },
    { id: 'today', label: isSo ? 'Maanta' : 'Today', count: dueToday.length, tone: 'amber' },
    { id: 'overdue', label: isSo ? 'Dib u dhacay' : 'Overdue', count: overdue.length, tone: 'rose' },
    { id: 'week', label: isSo ? 'Toddobaadkan' : 'This week', count: thisWeek.length },
    { id: 'nodate', label: isSo ? 'Taariikh ma leh' : 'No date', count: noDate.length },
  ];

  const list = enriched
    .filter((d) => {
      if (selectedDay) return d.key === selectedDay;
      if (filter === 'today') return d.diff === 0;
      if (filter === 'overdue') return d.diff !== null && d.diff < 0;
      if (filter === 'week') return d.diff !== null && d.diff >= 0 && d.diff <= 7;
      if (filter === 'nodate') return d.diff === null;
      return true;
    })
    .filter((d) => {
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        d.name?.toLowerCase().includes(q) ||
        d.phone?.toLowerCase().includes(q) ||
        d.item?.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const av = a.diff === null ? 9999 : a.diff;
      const bv = b.diff === null ? 9999 : b.diff;
      return av - bv;
    });

  // calendar
  const year = month.getFullYear();
  const mon = month.getMonth();
  const firstDow = new Date(year, mon, 1).getDay();
  const daysInMonth = new Date(year, mon + 1, 0).getDate();
  const todayKey = ymd(new Date());
  const byDay = new Map();
  enriched.forEach((d) => {
    if (!d.key) return;
    byDay.set(d.key, (byDay.get(d.key) || 0) + d.remaining);
  });

  const submitPay = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/debts/${payTarget.kind}/${payTarget.id}/pay`, {
        method: 'POST',
        body: JSON.stringify({ amount_usd: Number(payAmount), payment_method: 'cash' }),
      });
      setPayTarget(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const submitDate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/debts/${dateTarget.kind}/${dateTarget.id}/due-date`, {
        method: 'PATCH',
        body: JSON.stringify({ debt_due_date: dateValue || null }),
      });
      setDateTarget(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const reminderLink = (d) =>
    `https://wa.me/${(d.phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(
      `Asc ${d.name}, waxaan kugu xusuusinaynaa deyntaada oo ah ${formatUSD(d.remaining)}. Mahadsanid.`
    )}`;

  const handleDirectWhatsAppRemind = async (d) => {
    setError('');
    setNotice('');
    setRemindingId(d.id);
    try {
      const res = await apiFetch(`/debts/${d.kind}/${d.id}/remind`, { method: 'POST' });
      setNotice(
        isSo
          ? `Xasuusinta deynta waxaa WhatsApp loogu diray ${d.name} (+${res.phone})`
          : `Debt reminder sent via WhatsApp to ${d.name} (+${res.phone})`
      );
    } catch (err) {
      // If WhatsApp server isn't connected yet, gracefully fall back to wa.me link
      if (String(err.message || '').toLowerCase().includes('not connected')) {
        window.open(reminderLink(d), '_blank', 'noopener,noreferrer');
      } else {
        setError(err.message);
      }
    } finally {
      setRemindingId('');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-emerald-700 font-bold text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
      {/* Summary banner */}
      <div
        className="relative overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-7 text-white"
        style={{
          background: theme?.heroBg || 'linear-gradient(135deg, #0d6762 0%, #0b3d44 100%)',
        }}
      >
        <div className="relative flex flex-wrap items-center justify-between gap-3 sm:gap-6">
          <div>
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-teal-100/70">
              {t('navDebts')} · {isSo ? 'Haraaga' : 'Outstanding'}
            </p>
            <p className="mt-0.5 sm:mt-1 text-2xl sm:text-5xl font-extrabold tracking-tight">{formatUSD(totalDebt)}</p>
            <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-teal-100/70">
              {isSo
                ? `waxaa lagaa leeyahay ${enriched.length} ${enriched.length === 1 ? 'macmiil' : 'macmiil'}`
                : `owed by ${enriched.length} ${enriched.length === 1 ? 'customer' : 'customers'}`}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:flex gap-2 sm:gap-3 w-full sm:w-auto">
            <button
              onClick={() => {
                setSelectedDay('');
                setFilter('today');
              }}
              className="text-left rounded-xl sm:rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-2 sm:px-5 sm:py-3.5 min-w-0 sm:min-w-[150px] cursor-pointer flex items-center justify-between sm:block"
            >
              <div>
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-amber-200">
                  {isSo ? 'Maanta ku eg' : 'Due today'}
                </p>
                <p className="text-[11px] sm:hidden text-teal-100/80 font-medium">
                  {formatUSD(dueToday.reduce((s, d) => s + d.remaining, 0))}
                </p>
              </div>
              <p className="text-xl sm:text-2xl font-extrabold">{dueToday.length}</p>
              <p className="hidden sm:block text-xs text-teal-100/70">
                {formatUSD(dueToday.reduce((s, d) => s + d.remaining, 0))}
              </p>
            </button>
            <button
              onClick={() => {
                setSelectedDay('');
                setFilter('overdue');
              }}
              className="text-left rounded-xl sm:rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-2 sm:px-5 sm:py-3.5 min-w-0 sm:min-w-[150px] cursor-pointer flex items-center justify-between sm:block"
            >
              <div>
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-rose-200">
                  {isSo ? 'Dib u dhacay' : 'Overdue'}
                </p>
                <p className="text-[11px] sm:hidden text-teal-100/80 font-medium">
                  {formatUSD(overdue.reduce((s, d) => s + d.remaining, 0))}
                </p>
              </div>
              <p className="text-xl sm:text-2xl font-extrabold">{overdue.length}</p>
              <p className="hidden sm:block text-xs text-teal-100/70">
                {formatUSD(overdue.reduce((s, d) => s + d.remaining, 0))}
              </p>
            </button>
          </div>
        </div>
      </div>

      {/* Today alert */}
      {dueToday.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 p-4 flex flex-wrap items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-[220px] text-sm text-amber-950">
            <p className="font-bold">{isSo ? 'Maanta waa maalintii bixinta deynta' : 'Debt payments due today'}</p>
            <p className="text-amber-900/80">
              {dueToday.map((d) => `${d.name} (${formatUSD(d.remaining)})`).join(' · ')}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[340px_1fr] gap-4 sm:gap-6 items-start">
        {/* Calendar */}
        <div className={`${showMobileCal ? 'block' : 'hidden'} xl:block bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm xl:sticky xl:top-24`}>
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <CalendarDays className="w-4 h-4 text-indigo-600" />
              {month.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => setMonth(new Date(year, mon - 1, 1))}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setMonth(new Date(year, mon + 1, 1))}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <div key={i} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDow }).map((_, i) => (
              <div key={`e${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const key = `${year}-${String(mon + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const amount = byDay.get(key);
              const isSel = selectedDay === key;
              const isToday = key === todayKey;
              const past = key < todayKey;
              return (
                <button
                  key={key}
                  onClick={() => setSelectedDay(isSel ? '' : key)}
                  className={`relative h-9 sm:h-11 rounded-xl text-xs font-semibold flex flex-col items-center justify-center cursor-pointer transition-colors ${
                    isSel
                      ? 'bg-indigo-600 text-white'
                      : amount
                      ? past
                        ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                      : isToday
                      ? 'bg-slate-100 text-slate-900 ring-1 ring-indigo-300'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{day}</span>
                  {amount ? (
                    <span className={`text-[9px] font-bold ${isSel ? 'text-white/90' : ''}`}>
                      ${Math.round(amount)}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <div className="mt-3 sm:mt-4 flex items-center gap-4 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded bg-amber-200" /> {isSo ? 'Soo socda' : 'Upcoming'}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded bg-rose-200" /> {isSo ? 'Dib u dhacay' : 'Overdue'}
            </span>
          </div>
        </div>

        {/* List */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-3.5 sm:p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex flex-wrap items-center gap-1.5 w-full xl:w-auto">
              {tabs.map((tab) => {
                const active = !selectedDay && filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setSelectedDay('');
                      setFilter(tab.id);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer border ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {tab.label}
                    <span
                      className={`px-1.5 rounded-full text-[10px] font-bold ${
                        active
                          ? 'bg-white/20'
                          : tab.tone === 'rose' && tab.count
                          ? 'bg-rose-100 text-rose-700'
                          : tab.tone === 'amber' && tab.count
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
              {selectedDay && (
                <button
                  onClick={() => setSelectedDay('')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 cursor-pointer"
                >
                  {selectedDay} <X className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowMobileCal((v) => !v)}
                className={`xl:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer border ml-auto ${
                  showMobileCal || selectedDay
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                {selectedDay ? selectedDay : showMobileCal ? (isSo ? 'Qari Kalandarka' : 'Hide Calendar') : (isSo ? 'Kalandarka' : 'Calendar')}
              </button>
            </div>
            <div className="relative w-full sm:w-auto">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isSo ? 'Raadi macmiil…' : 'Search customer…'}
                className="pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm w-full sm:w-56"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {list.map((d) => {
              const pct = d.total > 0 ? Math.round((d.paid / d.total) * 100) : 0;
              const urgent = d.diff !== null && d.diff <= 0;
              return (
                <div
                  key={`${d.kind}-${d.id}`}
                  className={`p-4 grid gap-4 md:grid-cols-[1.4fr_1fr_auto] items-center hover:bg-slate-50/70 ${
                    urgent ? 'bg-amber-50/30' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center font-bold text-sm ${
                        d.diff !== null && d.diff < 0
                          ? 'bg-rose-100 text-rose-700'
                          : d.diff === 0
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-indigo-50 text-indigo-700'
                      }`}
                    >
                      {initials(d.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{d.name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {d.item} · {d.reference}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <DueBadge diff={d.diff} isSo={isSo} />
                        {d.key && <span className="text-[11px] text-slate-400">{d.key}</span>}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                        {isSo ? 'Haraaga' : 'Remaining'}
                      </span>
                      <span className="text-xl font-extrabold text-rose-600">
                        {formatUSD(d.remaining)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {isSo
                        ? `${formatUSD(d.paid)} la bixiyay oo ka mid ah ${formatUSD(d.total)} (${pct}%)`
                        : `${formatUSD(d.paid)} paid of ${formatUSD(d.total)} (${pct}%)`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap md:justify-end">
                    {d.phone && (
                      <>
                        <a
                          href={`tel:${d.phone}`}
                          title={d.phone}
                          className="w-9 h-9 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center"
                        >
                          <Phone className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          disabled={remindingId === d.id}
                          onClick={() => handleDirectWhatsAppRemind(d)}
                          title={isSo ? 'Dir Xusuusin WhatsApp' : 'Send WhatsApp Reminder'}
                          className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 flex items-center justify-center cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    {isSubscriptionActive && (
                      <>
                        <button
                          onClick={() => {
                            setDateTarget(d);
                            setDateValue(d.key || '');
                          }}
                          title={isSo ? 'U qabo taariikh' : 'Set due date'}
                          className="w-9 h-9 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                        >
                          <CalendarClock className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setPayTarget(d);
                            setPayAmount(String(d.remaining));
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {isSo ? 'La Bixiyay' : 'Paid'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
            {list.length === 0 && (
              <div className="py-16 text-center">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <p className="mt-3 font-bold text-slate-800">{isSo ? 'Deyn halkan ma taal' : 'No debts here'}</p>
                <p className="text-sm text-slate-500">{isSo ? 'Wax ku habboon shaandhadan lama helin.' : 'Nothing matches this view.'}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pay modal */}
      {payTarget && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={submitPay} className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
            <div>
              <h3 className="font-bold text-lg text-slate-900">{isSo ? 'Qabasho Lacag' : 'Receive payment'}</h3>
              <p className="text-sm text-slate-500">
                {payTarget.name} · {isSo ? 'waxaa lagu leeyahay' : 'owes'} {formatUSD(payTarget.remaining)}
              </p>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">
                $
              </span>
              <input
                required
                autoFocus
                type="number"
                step="0.01"
                min="0.01"
                max={payTarget.remaining}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full pl-8 pr-3 py-3 border border-slate-300 rounded-xl text-lg font-bold"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPayAmount(String(payTarget.remaining))}
                className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {isSo ? 'Dhammaan' : 'Full'} {formatUSD(payTarget.remaining)}
              </button>
              <button
                type="button"
                onClick={() => setPayAmount(String((payTarget.remaining / 2).toFixed(2)))}
                className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {isSo ? 'Bar' : 'Half'}
              </button>
            </div>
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
                className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
              >
                {isSo ? 'Xaqiiji' : 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Date modal */}
      {dateTarget && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={submitDate} className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
            <div>
              <h3 className="font-bold text-lg text-slate-900">{isSo ? 'Taariikhda Bixinta' : 'Due date'}</h3>
              <p className="text-sm text-slate-500">{dateTarget.name}</p>
            </div>
            <input
              type="date"
              value={dateValue}
              onChange={(e) => setDateValue(e.target.value)}
              className="w-full px-3 py-3 border border-slate-300 rounded-xl text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDateTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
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
