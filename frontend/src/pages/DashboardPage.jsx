import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, formatUSD } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Wallet,
  Users,
  Layers,
  Receipt,
  TrendingUp,
  AlertTriangle,
  CalendarClock,
  Scissors,
  Clock,
  CheckCircle2,
  ClipboardList,
  Ruler,
  Plus,
  ArrowUpRight,
} from 'lucide-react';
import { getGarmentStudioPhoto } from '../components/GarmentAvatar';

function ymd(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getPeriodRange(period) {
  const now = new Date();
  if (period === 'today') {
    const day = ymd(now);
    return { from: day, to: day };
  }
  if (period === 'yesterday') {
    const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const day = ymd(yest);
    return { from: day, to: day };
  }
  if (period === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: ymd(start), to: ymd(now) };
  }
  return { from: '', to: '' };
}

function parseYmdBounds(fromStr, toStr) {
  let startMs = null;
  let endMs = null;
  if (fromStr) {
    const [y, m, d] = fromStr.split('-').map(Number);
    startMs = new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
  }
  if (toStr) {
    const [y, m, d] = toStr.split('-').map(Number);
    endMs = new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
  }
  return { startMs, endMs };
}

export default function DashboardPage() {
  const { user, tenant, selectedBranchId, isSubscriptionActive, lang, t, theme } = useAuth();
  const isSo = lang === 'so';
  const [period, setPeriod] = useState('all');
  const [data, setData] = useState(null);
  const [financial, setFinancial] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [dueDebts, setDueDebts] = useState([]);
  const [viewMeas, setViewMeas] = useState(null);

  const isTailor = user?.role === 'tailor';

  const loadDashboard = () => {
    const { from, to } = getPeriodRange(period);
    const branchQ = selectedBranchId ? `?branch_id=${selectedBranchId}` : '';
    const reportParams = new URLSearchParams();
    if (selectedBranchId) reportParams.set('branch_id', selectedBranchId);
    if (from) reportParams.set('from', from);
    if (to) reportParams.set('to', to);
    const reportQ = reportParams.toString() ? `?${reportParams.toString()}` : '';

    Promise.all([
      apiFetch(`/reports/dashboard${reportQ}`),
      isTailor ? Promise.resolve(null) : apiFetch(`/reports/financial${reportQ}`),
      apiFetch(`/orders${branchQ}`),
      isTailor ? Promise.resolve({ debts: [] }) : apiFetch(`/debts${branchQ}`),
    ])
      .then(([dash, fin, orders, debtData]) => {
        setData(dash);
        setFinancial(fin);
        let filteredOrders = orders || [];
        if (from || to) {
          const { startMs, endMs } = parseYmdBounds(from, to);
          filteredOrders = filteredOrders.filter((o) => {
            const ts = new Date(o.created_at).getTime();
            if (startMs !== null && ts < startMs) return false;
            if (endMs !== null && ts > endMs) return false;
            return true;
          });
        }
        setRecentOrders(isTailor ? filteredOrders : filteredOrders.slice(0, 5));
        setDueDebts((debtData?.debts || []).filter((d) => d.is_due_alert).slice(0, 5));
      })
      .catch(console.error);
  };

  useEffect(() => {
    loadDashboard();
  }, [selectedBranchId, user?.role, period]);

  const handleTailorStatus = async (orderId, status) => {
    await apiFetch(`/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadDashboard();
  };

  if (!data || (!isTailor && !financial)) {
    return (
      <div className="space-y-6">
        <div className="h-36 rounded-3xl bg-slate-200/60 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200/60 animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-slate-200/60 animate-pulse" />
      </div>
    );
  }

  const hour = new Date().getHours();
  const greeting = isSo
    ? hour < 12
      ? 'Subax wanaagsan'
      : hour < 18
      ? 'Galab wanaagsan'
      : 'Fiid wanaagsan'
    : hour < 12
    ? 'Good morning'
    : hour < 18
    ? 'Good afternoon'
    : 'Good evening';

  const statusLabel = (st) => {
    if (!isSo) return st?.replace('_', ' ');
    return (
      {
        pending: 'Sugaya',
        assigned: 'La Xilsaaray',
        in_progress: 'Socda',
        ready: 'Diyaar',
        delivered: 'La Qaatay',
        on_hold: 'La Hakiyey',
      }[st] || st
    );
  };

  const periodOptions = [
    { key: 'today', label: isSo ? 'Maanta' : 'Today' },
    { key: 'yesterday', label: isSo ? 'Shalay' : 'Yesterday' },
    { key: 'month', label: isSo ? 'Bishan' : 'Month' },
    { key: 'all', label: isSo ? 'Dhammaan' : 'All' },
  ];

  const paymentsPeriodLabel = {
    today: isSo ? 'Lacagta Maanta' : 'Payments Today',
    yesterday: isSo ? 'Lacagta Shalay' : 'Payments Yesterday',
    month: isSo ? 'Lacagta Bishan' : 'Payments This Month',
    all: isSo ? 'Wadarta Lacagta' : 'Total Payments',
  }[period];

  const sewnPeriodLabel = {
    today: isSo ? 'La Tolay Maanta' : 'Sewn Today',
    yesterday: isSo ? 'La Tolay Shalay' : 'Sewn Yesterday',
    month: isSo ? 'La Tolay Bishan' : 'Sewn This Month',
    all: isSo ? 'Wadarta La Tolay' : 'Total Sewn',
  }[period];

  const shopSubtitle = {
    today: isSo ? 'Waa kan xaaladda dukaankaaga ee maanta.' : "Here's what's happening in your shop today.",
    yesterday: isSo ? 'Waa kan xaaladda dukaankaaga ee shalay.' : "Here's what happened in your shop yesterday.",
    month: isSo ? 'Waa kan xaaladda dukaankaaga ee bishan.' : "Here's what's happening in your shop this month.",
    all: isSo ? 'Waa kan xaaladda guud ee dukaankaaga.' : "Here's an overall view of your shop.",
  }[period];

  const periodFilterBar = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
        {periodOptions.map((opt) => {
          const active = period === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setPeriod(opt.key)}
              className={`px-2.5 sm:px-3.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold transition-all text-center whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#133C31] text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {!isTailor && isSubscriptionActive && (
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] sm:text-xs font-extrabold shadow-xs transition-all"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>{t('newOrder')}</span>
        </Link>
      )}
    </div>
  );

  // DEDICATED TAILOR DASHBOARD
  if (isTailor) {
    const ts = data.tailor_stats || {
      completed_today: 0,
      assigned_pending: 0,
      in_progress: 0,
      completed_total: 0,
      total_handled: 0,
    };

    const tailorCards = [
      {
        label: sewnPeriodLabel,
        value: ts.completed_today,
        icon: CheckCircle2,
        tint: 'from-emerald-400 to-emerald-600',
      },
      {
        label: isSo ? 'Sugaya / Laguu Xilsaaray' : 'Assigned / Waiting',
        value: ts.assigned_pending,
        icon: ClipboardList,
        tint: 'from-sky-500 to-blue-600',
      },
      {
        label: isSo ? 'Gacanta Lagu Hayo' : 'In Progress',
        value: ts.in_progress,
        icon: Clock,
        tint: 'from-amber-400 to-orange-500',
      },
      {
        label: isSo ? 'Wadarta Dalabaadka' : 'Total Orders Handled',
        value: `${ts.completed_total} / ${ts.total_handled}`,
        icon: Scissors,
        tint: 'from-violet-500 to-purple-600',
      },
    ];

    const maxT = Math.max(1, ts.completed_today, ts.assigned_pending, ts.in_progress, ts.completed_total);
    const tailorBars = [
      { label: sewnPeriodLabel, value: ts.completed_today, color: '#10b981' },
      { label: isSo ? 'Sugaya' : 'Waiting', value: ts.assigned_pending, color: '#0ea5e9' },
      { label: isSo ? 'Socda' : 'In Progress', value: ts.in_progress, color: '#f59e0b' },
      { label: isSo ? 'Dhammaaday' : 'Completed Total', value: ts.completed_total, color: '#0f7f78' },
    ];

    return (
      <div className="space-y-5 sm:space-y-6">
        {/* Tailor Hero */}
        <div
          className="relative overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-7 text-white"
          style={{
            background: theme?.heroBg || 'linear-gradient(135deg, #0d6762 0%, #0b3d44 100%)',
          }}
        >
          <div className="relative flex flex-wrap items-end justify-between gap-4 sm:gap-6">
            <div>
              <p className="text-xs sm:text-sm font-medium text-teal-100/80">
                {tenant?.name} · {isSo ? 'Goobta Shaqada Harqaanlaha' : 'Tailor Workspace'}
              </p>
              <h2 className="mt-1 text-xl sm:text-3xl font-extrabold tracking-tight">
                {greeting}, {user?.name?.split(' ')[0]} ✂️
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-teal-100/70">
                {isSo
                  ? 'La soco wax-soo-saarkaaga maalinlaha ah iyo dalabaadka laguu xilsaaray.'
                  : 'Track your daily sewing output and assigned orders.'}
              </p>
            </div>
            <div className="w-full sm:w-auto flex items-center gap-3 sm:gap-4 rounded-2xl bg-white/10 backdrop-blur border border-white/15 px-4 py-3 sm:px-6 sm:py-4">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gold-400 text-ink flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <p className="text-[11px] sm:text-xs font-medium text-teal-100/80">
                  {sewnPeriodLabel}
                </p>
                <p className="text-xl sm:text-3xl font-extrabold tracking-tight">
                  {ts.completed_today}{' '}
                  <span className="text-sm sm:text-base font-semibold">{isSo ? 'dhar' : 'items'}</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {periodFilterBar}

        {/* Tailor Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {tailorCards.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.label} className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br ${c.tint} flex items-center justify-center text-white shadow-md`}>
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <p className="mt-2.5 sm:mt-4 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400 truncate">{c.label}</p>
                <p className="mt-0.5 sm:mt-1 text-lg sm:text-2xl font-extrabold text-slate-900 truncate">{c.value}</p>
              </div>
            );
          })}
        </div>

        {/* Tailor Chart + Assigned Orders */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
            <h3 className="font-bold text-slate-900">{isSo ? 'Guudmarka Shaqadayda' : 'My Work Overview'}</h3>
            <p className="text-xs text-slate-500 mb-6">
              {isSo ? 'Shaqada maanta & tan socota' : 'Today & active workload'}
            </p>
            <div className="h-44 flex items-end justify-around gap-3 border-b border-slate-100 pb-2">
              {tailorBars.map((b) => {
                const hPct = Math.max(8, Math.round((b.value / maxT) * 100));
                return (
                  <div key={b.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-xs font-bold text-slate-700">{b.value}</span>
                    <div className="w-full max-w-[44px] bg-slate-100 rounded-t-lg h-32 flex items-end overflow-hidden">
                      <div className="w-full rounded-t-lg" style={{ height: `${hPct}%`, backgroundColor: b.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-around gap-2 pt-2.5 text-[10px] font-semibold text-slate-500 text-center">
              {tailorBars.map((b) => (
                <span key={b.label} className="flex-1">{b.label}</span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">
                {isSo ? `Dalabaadka La Ii Xilsaaray (${recentOrders.length})` : `My Assigned Orders (${recentOrders.length})`}
              </h3>
              <Link to="/orders" className="text-xs font-semibold text-indigo-600 hover:underline">
                {isSo ? 'Fur Dalabaadka →' : 'Open Orders →'}
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {recentOrders.slice(0, 6).map((o) => (
                <div key={o._id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-3">
                    {o.fabric_image_snapshot && (
                      <img src={o.fabric_image_snapshot} alt="" className="w-10 h-10 rounded-lg object-cover border" />
                    )}
                    <div>
                      <div className="font-semibold text-slate-900">
                        {o.customer_id?.name}{' '}
                        <span className="font-mono text-xs text-slate-400">({o.order_number})</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {o.garment_name_snapshot} · {o.fabric_name_snapshot || (isSo ? 'Maro ma jirto' : 'No fabric')}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setViewMeas(o)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                    >
                      <Ruler className="w-3.5 h-3.5" /> {isSo ? 'Cabbir' : 'Meas'}
                    </button>
                    {isSubscriptionActive && o.status === 'assigned' && (
                      <button
                        onClick={() => handleTailorStatus(o._id, 'in_progress')}
                        className="px-3 py-1 rounded-lg bg-amber-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        {isSo ? 'Bilow' : 'Start'}
                      </button>
                    )}
                    {isSubscriptionActive && (o.status === 'assigned' || o.status === 'in_progress') && (
                      <button
                        onClick={() => handleTailorStatus(o._id, 'ready')}
                        className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        {isSo ? 'Diyaar ka dhig' : 'Mark Ready'}
                      </button>
                    )}
                    {(o.status === 'ready' || o.status === 'delivered') && (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold capitalize">
                        {statusLabel(o.status)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {recentOrders.length === 0 && (
                <div className="px-5 py-10 text-center text-sm text-slate-400">
                  {isSo ? 'Weli dalab laguma xilsaarin' : 'No assigned orders yet'}
                </div>
              )}
            </div>
          </div>
        </div>

        {viewMeas && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-3 shadow-xl">
              <h3 className="font-bold text-base text-slate-900">
                {t('measurements')} — {viewMeas.order_number}
              </h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {Object.entries(viewMeas.measurement_snapshot || {}).map(([k, v]) => (
                  <div key={k} className="p-2 bg-slate-50 rounded-lg flex justify-between">
                    <span className="capitalize text-slate-600">{k}</span>
                    <strong>{v} cm</strong>
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  onClick={() => setViewMeas(null)}
                  className="px-4 py-1.5 rounded-lg border border-slate-300 text-xs cursor-pointer"
                >
                  {isSo ? 'Xir' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // SHOP OWNER / MANAGER / STAFF DASHBOARD
  const totalRevenue =
    (financial.tailoring?.revenue_usd || 0) + (financial.direct_fabric_sales?.revenue_usd || 0);
  const totalCosts =
    (financial.tailoring?.fabric_cost_usd || 0) +
    (financial.tailoring?.labor_cost_usd || 0) +
    (financial.direct_fabric_sales?.cost_usd || 0) +
    (financial.expenses_usd || 0);

  const cards = [
    {
      label: isSo ? 'Dakhliga Guud' : 'Total Revenue',
      value: formatUSD(totalRevenue),
      icon: TrendingUp,
      badgeBg: 'bg-emerald-50 text-emerald-600',
      to: '/reports',
    },
    {
      label: t('customersCount'),
      value: data.customers_count,
      icon: Users,
      badgeBg: 'bg-violet-50 text-violet-600',
      to: '/customers',
    },
    {
      label: t('fabricsStock'),
      value: `${data.total_meters_in_stock} yd`,
      icon: Layers,
      badgeBg: 'bg-amber-50 text-amber-700',
      to: '/fabrics',
    },
    {
      label: t('outstandingBalances'),
      value: formatUSD(data.outstanding_balances_usd),
      icon: Receipt,
      badgeBg: 'bg-rose-50 text-rose-600',
      to: '/debts',
    },
  ];

  const barItems = [
    { label: isSo ? 'Tolmada' : 'Tailoring', value: financial.tailoring?.revenue_usd || 0, color: '#0f172a' },
    { label: isSo ? 'Dharka' : 'Fabrics', value: financial.direct_fabric_sales?.revenue_usd || 0, color: '#f59e0b' },
    { label: isSo ? 'Kharash' : 'Costs', value: totalCosts, color: '#f43f5e' },
    { label: isSo ? 'Faa’iido' : 'Net Profit', value: Math.max(0, financial.net_business_profit_usd || 0), color: '#10b981' },
  ];
  const maxBar = Math.max(1, ...barItems.map((b) => b.value));

  const tailRev = financial.tailoring?.revenue_usd || 0;
  const fabRev = financial.direct_fabric_sales?.revenue_usd || 0;
  const revSum = tailRev + fabRev;
  const tailPct = revSum > 0 ? Math.round((tailRev / revSum) * 100) : 50;
  const fabPct = 100 - tailPct;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const tailStroke = (tailPct / 100) * circumference;

  return (
    <div className="space-y-4 sm:space-y-5 rise-in">
      {/* Compact Emerald Atelier Hero */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-white bg-gradient-to-br from-[#0F2F26] via-[#133C31] to-[#0A201A] shadow-md">
        <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-amber-300 tracking-wide">
              <Scissors className="w-3 h-3" />
              {tenant?.name}
            </span>
            <h2 className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight">
              {greeting}, {user?.name?.split(' ')[0]} 👋
            </h2>
            <p className="mt-0.5 text-xs text-emerald-100/75">
              {shopSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2.5 sm:gap-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-2.5 sm:px-5 sm:py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-[11px] font-medium text-emerald-100/80 truncate">{paymentsPeriodLabel}</p>
                <p className="text-sm sm:text-lg font-extrabold tracking-tight text-white tabular-nums truncate">
                  {formatUSD(data.payments_received_period_usd ?? data.payments_received_today_usd)}
                </p>
              </div>
            </div>
            <div className="sm:border-l sm:border-white/15 sm:pl-4 min-w-0">
              <p className="text-[10px] sm:text-[11px] font-medium text-emerald-100/80 truncate">
                {isSo ? 'Faa’iidada Saafiga' : 'Net Profit'}
              </p>
              <p className={`text-sm sm:text-lg font-extrabold tracking-tight tabular-nums truncate ${
                (financial.net_business_profit_usd || 0) < 0 ? 'text-rose-300' : 'text-emerald-300'
              }`}>
                {formatUSD(financial.net_business_profit_usd || 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {periodFilterBar}

      {/* 1. CLEAN KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {cards.map((c, i) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              to={c.to}
              style={{ animationDelay: `${i * 40}ms` }}
              className="group rise-in bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 hover:border-[#133C31]/40 shadow-2xs hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl ${c.badgeBg} flex items-center justify-center shrink-0`}>
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#133C31] transition-colors" />
              </div>
              <div className="mt-2.5 sm:mt-3">
                <p className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">
                  {c.label}
                </p>
                <p className="mt-0.5 text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight tabular-nums truncate">
                  {c.value}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* 2. CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-6 shadow-2xs">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                {isSo ? 'Guudmarka Maaliyadda (USD)' : 'Financial Overview (USD)'}
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-400">
                {isSo ? 'Dakhliga, kharashaadka, iyo faa’iidada saafiga ah' : 'Revenue, costs, and net business profit'}
              </p>
            </div>
            <span className="text-[11px] sm:text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 whitespace-nowrap">
              {isSo ? 'Saafi:' : 'Net:'} {formatUSD(financial.net_business_profit_usd)}
            </span>
          </div>

          <div className="h-48 flex items-end justify-around gap-2.5 sm:gap-5 pt-4 border-b border-slate-100 pb-2">
            {barItems.map((bar) => {
              const heightPct = Math.max(8, Math.round((bar.value / maxBar) * 100));
              return (
                <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end min-w-0">
                  <span className="text-[10px] sm:text-xs font-extrabold text-slate-800 truncate max-w-full">
                    {formatUSD(bar.value)}
                  </span>
                  <div className="w-full max-w-[56px] bg-slate-100 rounded-2xl h-32 flex items-end overflow-hidden">
                    <div
                      className="w-full rounded-2xl transition-all duration-500"
                      style={{ height: `${heightPct}%`, backgroundColor: bar.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-around gap-2.5 sm:gap-5 pt-3 text-[10.5px] sm:text-xs font-semibold text-slate-500">
            {barItems.map((bar) => (
              <span key={bar.label} className="flex-1 text-center truncate">
                {bar.label}
              </span>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-slate-900">{isSo ? 'Qaybaha Dakhliga' : 'Revenue Mix'}</h3>
            <p className="text-xs text-slate-400">
              {isSo ? 'Tolmada vs. Iibka Tooska ee Dharka' : 'Tailoring vs. Direct Fabric Sales'}
            </p>
          </div>

          <div className="my-4 flex items-center justify-center">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-36 h-36 -rotate-90" viewBox="0 0 130 130">
                <circle cx="65" cy="65" r={radius} fill="none" stroke="#f59e0b" strokeWidth="15" />
                <circle
                  cx="65"
                  cy="65"
                  r={radius}
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth="15"
                  strokeDasharray={`${tailStroke} ${circumference}`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-[10px] font-semibold uppercase text-slate-400">{t('total')}</p>
                <p className="text-base font-extrabold text-slate-900">{formatUSD(revSum)}</p>
              </div>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50">
              <span className="flex items-center gap-2 font-semibold text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-900" /> {isSo ? 'Tolmada' : 'Tailoring'} ({tailPct}%)
              </span>
              <strong className="text-slate-900">{formatUSD(tailRev)}</strong>
            </div>
            <div className="flex items-center justify-between p-2 rounded-xl bg-amber-50/70">
              <span className="flex items-center gap-2 font-semibold text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> {isSo ? 'Iibka Dharka' : 'Fabric Sales'} ({fabPct}%)
              </span>
              <strong className="text-slate-900">{formatUSD(fabRev)}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders + Due Debts / Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-slate-900">{isSo ? 'Dalabaadkii Ugu Dambeeyey' : 'Recent Orders'}</h3>
            <Link to="/orders" className="text-xs font-bold text-amber-700 hover:underline">
              {isSo ? 'Arag dhammaan →' : 'View all →'}
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recentOrders.map((o) => (
              <Link
                key={o._id}
                to="/orders"
                className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-sm hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={o.fabric_image_snapshot || getGarmentStudioPhoto(o.garment_name_snapshot)}
                    alt=""
                    className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate text-xs sm:text-sm">
                      {o.customer_id?.name || t('customer')}{' '}
                      <span className="font-mono text-[10.5px] font-semibold text-slate-400">
                        {o.order_number}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {o.garment_name_snapshot} · {o.fabric_name_snapshot || (isSo ? 'Maro ma jirto' : 'No fabric')}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-extrabold text-slate-900 text-xs sm:text-sm">{formatUSD(o.total_price_usd)}</div>
                  <div
                    className={`text-[11px] font-bold ${
                      o.remaining_balance_usd > 0 ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {o.remaining_balance_usd > 0
                      ? `${isSo ? 'Hadhay:' : 'Bal:'} ${formatUSD(o.remaining_balance_usd)}`
                      : t('paid')}
                  </div>
                </div>
              </Link>
            ))}
            {recentOrders.length === 0 && (
              <div className="px-5 py-8 text-center text-sm text-slate-400">{t('noData')}</div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-rose-200/80 overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 bg-rose-50/80 border-b border-rose-100 flex items-center justify-between text-rose-900 font-extrabold text-sm">
              <span className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-rose-600" />
                {isSo ? `Daymaha La Rabo (${dueDebts.length})` : `Due Debts (${dueDebts.length})`}
              </span>
              <Link to="/debts" className="text-xs font-bold text-rose-700 hover:underline">
                {isSo ? 'Fur →' : 'Open →'}
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {dueDebts.map((d) => (
                <div key={`${d.type}-${d._id}`} className="px-5 py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-800">{d.customer_name}</p>
                    <p className="text-slate-500">
                      {d.is_overdue
                        ? isSo
                          ? 'Wakhtigu Dhaafay'
                          : 'Overdue'
                        : isSo
                        ? 'Maanta ku eg'
                        : 'Due today'}
                    </p>
                  </div>
                  <span className="font-extrabold text-rose-600">
                    {formatUSD(d.remaining_balance_usd)}
                  </span>
                </div>
              ))}
              {dueDebts.length === 0 && (
                <div className="px-5 py-6 text-center text-xs text-slate-400">
                  {isSo ? 'Ma jirto deyn maanta ku eg' : 'No debts due today'}
                </div>
              )}
            </div>
          </div>

          {data.low_stock_alerts?.length > 0 && (
            <div className="bg-white rounded-3xl border border-amber-200/90 overflow-hidden shadow-2xs">
              <div className="px-5 py-3.5 bg-amber-50/80 border-b border-amber-100 flex items-center gap-2 text-amber-900 font-extrabold text-sm">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                {t('lowStockAlerts')} ({data.low_stock_alerts.length})
              </div>
              <div className="divide-y divide-slate-100">
                {data.low_stock_alerts.map((f) => (
                  <div key={f._id} className="px-5 py-3 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{f.name}</span>
                    <span className="font-bold text-rose-600">{f.remaining_meters} yd</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
