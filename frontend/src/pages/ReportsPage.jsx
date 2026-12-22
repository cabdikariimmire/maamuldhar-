import React, { useEffect, useState } from 'react';
import { apiFetch, formatUSD } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Download,
  Printer,
  Scissors,
  Layers,
  Wallet,
  TrendingUp,
  TrendingDown,
  Receipt,
  Users,
  Boxes,
  Search,
  Clock,
  BarChart3,
} from 'lucide-react';

const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function Row({ label, value, negative, bold, tone }) {
  return (
    <div className={`flex items-center justify-between py-2 text-sm ${bold ? 'font-bold' : ''}`}>
      <span className={bold ? 'text-slate-900' : 'text-slate-500'}>{label}</span>
      <span
        className={
          tone === 'good'
            ? 'text-emerald-600'
            : tone === 'bad'
            ? 'text-rose-600'
            : 'text-slate-900'
        }
      >
        {negative ? '−' : ''}
        {formatUSD(value)}
      </span>
    </div>
  );
}

export default function ReportsPage() {
  const { tenant, branches, selectedBranchId, lang, t, theme } = useAuth();
  const isSo = lang === 'so';
  const PRESETS = [
    { id: 'all', label: isSo ? 'Dhammaan' : 'All time' },
    { id: 'today', label: isSo ? 'Maanta' : 'Today' },
    { id: 'week', label: isSo ? '7 maalmood' : '7 days' },
    { id: 'month', label: isSo ? '30 maalmood' : '30 days' },
    { id: 'custom', label: isSo ? 'Gaar ah' : 'Custom' },
  ];
  const REPORT_TABS = [
    { id: 'financial', label: isSo ? 'Maaliyadda' : 'Financial', icon: BarChart3 },
    { id: 'orders', label: isSo ? 'Dalabaadka' : 'Orders', icon: Scissors },
    { id: 'fabrics', label: isSo ? 'Dharka & Iibka' : 'Fabrics & Sales', icon: Layers },
    { id: 'customers', label: isSo ? 'Macaamiisha' : 'Customers', icon: Users },
    { id: 'debts', label: isSo ? 'Deymaha' : 'Debts', icon: Clock },
    { id: 'expenses', label: isSo ? 'Kharashaadka' : 'Expenses', icon: Receipt },
    { id: 'tailors', label: isSo ? 'Harqaanlayaasha' : 'Tailors', icon: TrendingUp },
  ];
  const statusLabel = (st) => {
    if (!isSo) return (st || '').replace('_', ' ');
    const map = {
      pending_cut: 'Sugaya Jarid',
      assigned: 'La Xilsaaray',
      in_progress: 'Shaqo Socota',
      ready: 'Diyaar',
      delivered: 'La Wareejiyay',
    };
    return map[st] || (st || '').replace('_', ' ');
  };
  const expCatLabel = (c) => {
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
  const [report, setReport] = useState(null);
  const [detailed, setDetailed] = useState(null);
  const [activeTab, setActiveTab] = useState('financial');
  const [preset, setPreset] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const load = async (f = from, tt = to) => {
    const params = new URLSearchParams();
    if (selectedBranchId) params.set('branch_id', selectedBranchId);
    if (f) params.set('from', f);
    if (tt) params.set('to', tt);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const [fin, det] = await Promise.all([
      apiFetch(`/reports/financial${qs}`),
      apiFetch(`/reports/detailed${qs}`),
    ]);
    setReport(fin);
    setDetailed(det);
  };

  useEffect(() => {
    load();
  }, [selectedBranchId]);

  const choose = (id) => {
    setPreset(id);
    if (id === 'custom') return;
    const now = new Date();
    if (id === 'all') {
      setFrom('');
      setTo('');
      load('', '');
      return;
    }
    const start = new Date(now);
    if (id === 'week') start.setDate(start.getDate() - 7);
    if (id === 'month') start.setDate(start.getDate() - 30);
    setFrom(ymd(start));
    setTo(ymd(now));
    load(ymd(start), ymd(now));
  };

  const exportCsv = () => {
    if (!report) return;
    const rows = [
      ['Section', 'Metric', 'USD'],
      ['Tailoring', 'Revenue', report.tailoring.revenue_usd],
      ['Tailoring', 'Fabric cost', report.tailoring.fabric_cost_usd],
      ['Tailoring', 'Labor cost', report.tailoring.labor_cost_usd],
      ['Tailoring', 'Other direct cost', report.tailoring.other_direct_cost_usd],
      ['Tailoring', 'Profit', report.tailoring.profit_usd],
      ['Fabric sales', 'Revenue', report.direct_fabric_sales.revenue_usd],
      ['Fabric sales', 'Cost', report.direct_fabric_sales.cost_usd],
      ['Fabric sales', 'Profit', report.direct_fabric_sales.profit_usd],
      ['Cash', 'Collected', report.collections.total_cash_in_usd],
      ['Cash', 'Receivables', report.collections.outstanding_receivables_usd],
      ['Expenses', 'Total', report.expenses_usd],
      ['Net', 'Business profit', report.net_business_profit_usd],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `report-${from || 'all'}-${to || 'time'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!report || !detailed) {
    return <div className="h-48 rounded-3xl bg-slate-200/60 animate-pulse" />;
  }

  const sq = searchQuery.trim().toLowerCase();
  const tail = report.tailoring;
  const fab = report.direct_fabric_sales;
  const col = report.collections;
  const totalRevenue = tail.revenue_usd + fab.revenue_usd;
  const tailShare = totalRevenue > 0 ? (tail.revenue_usd / totalRevenue) * 100 : 0;
  const net = report.net_business_profit_usd;
  const margin = totalRevenue > 0 ? (net / totalRevenue) * 100 : 0;
  const maxTailorValue = Math.max(1, ...report.tailor_performance.map((p) => p.total_order_value_usd));

  const filteredOrders = detailed.orders.filter(
    (o) =>
      !sq ||
      o.order_number?.toLowerCase().includes(sq) ||
      o.customer_id?.name?.toLowerCase().includes(sq) ||
      o.garment_name_snapshot?.toLowerCase().includes(sq)
  );
  const filteredFabrics = detailed.fabrics.filter(
    (f) => !sq || f.name?.toLowerCase().includes(sq)
  );
  const filteredSales = detailed.fabric_sales.filter(
    (s) =>
      !sq ||
      s.fabric_name_snapshot?.toLowerCase().includes(sq) ||
      s.customer_name_snapshot?.toLowerCase().includes(sq)
  );
  const filteredCustomers = detailed.customers_summary.filter(
    (c) =>
      !sq ||
      c.name?.toLowerCase().includes(sq) ||
      c.phone?.toLowerCase().includes(sq) ||
      c.customer_code?.toLowerCase().includes(sq)
  );
  const filteredDebts = detailed.debts.filter(
    (d) =>
      !sq ||
      d.customer_name?.toLowerCase().includes(sq) ||
      d.item?.toLowerCase().includes(sq) ||
      d.reference?.toLowerCase().includes(sq)
  );
  const filteredExpenses = detailed.expenses.filter(
    (e) =>
      !sq ||
      e.description?.toLowerCase().includes(sq) ||
      e.category?.toLowerCase().includes(sq)
  );
  const filteredTailors = report.tailor_performance.filter(
    (p) => !sq || p.name?.toLowerCase().includes(sq)
  );

  const kpis = [
    { label: isSo ? 'Wadarta Dakhliga' : 'Total revenue', value: totalRevenue, icon: TrendingUp, tone: 'text-sky-600 bg-sky-50' },
    { label: isSo ? 'Lacagta La Qabtay' : 'Cash collected', value: col.total_cash_in_usd, icon: Wallet, tone: 'text-emerald-600 bg-emerald-50' },
    { label: isSo ? 'Deymaha Maqan' : 'Receivables', value: col.outstanding_receivables_usd, icon: Receipt, tone: 'text-amber-600 bg-amber-50' },
    { label: isSo ? 'Kharashaadka' : 'Expenses', value: report.expenses_usd, icon: TrendingDown, tone: 'text-rose-600 bg-rose-50' },
  ];

  const currentTabLabel = REPORT_TABS.find((tb) => tb.id === activeTab)?.label || (isSo ? 'Warbixin' : 'Report');
  const currentBranchName = selectedBranchId
    ? branches.find((b) => b._id === selectedBranchId)?.name || (isSo ? 'Laan' : 'Branch')
    : (isSo ? 'Dhammaan Laamaha' : 'All Branches');

  return (
    <div className="space-y-6">
      {/* Print-Only Official Shop Report Header */}
      <div className="print-only border-b-2 border-slate-800 pb-4 mb-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {tenant?.logo_url ? (
              <img
                src={tenant.logo_url}
                alt={tenant.name}
                className="w-12 h-12 rounded-xl object-cover border border-slate-200"
              />
            ) : (
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: theme?.accentColor || '#e8b84a' }}
              >
                <Scissors className="w-6 h-6 text-slate-900" />
              </div>
            )}
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                {tenant?.name || 'MaamulDhar'}
              </h1>
              <p className="text-xs text-slate-600">
                {[tenant?.owner_name, tenant?.owner_phone, tenant?.address]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-base font-bold text-slate-900">
              {isSo ? `Warbixinta ${currentTabLabel}` : `${currentTabLabel} Report`}
            </div>
            <div className="text-xs text-slate-600">
              {isSo ? 'Laanta' : 'Branch'}: {currentBranchName} ·{' '}
              {from || to ? `${from || '…'} ${isSo ? 'ilaa' : 'to'} ${to || (isSo ? 'maanta' : 'today')}` : (isSo ? 'Waqti Kasta' : 'All Time')}
            </div>
            <div className="text-[11px] text-slate-400">
              {isSo ? 'La daabacay' : 'Printed'}: {new Date().toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 p-3.5 sm:p-5 shadow-2xs space-y-3 print:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-900">{t('navReports')}</h2>
            <p className="text-[11px] sm:text-xs text-slate-500">
              {from || to ? `${from || '…'} → ${to || (isSo ? 'maanta' : 'today')}` : (isSo ? 'Waqti kasta oo dhan' : 'Across all time')}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] sm:text-xs font-bold text-slate-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#133C31] hover:bg-[#194D3F] text-[11px] sm:text-xs font-bold text-white cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> {isSo ? 'Daabac' : 'Print'}
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="grid grid-cols-5 sm:inline-flex items-center gap-0.5 rounded-xl bg-slate-100 p-1 w-full sm:w-auto">
            {PRESETS.map((p) => {
              const shortLabel =
                p.id === 'week'
                  ? '7d'
                  : p.id === 'month'
                  ? '30d'
                  : p.id === 'custom'
                  ? isSo
                    ? 'Gaar'
                    : 'Custom'
                  : p.label;
              return (
                <button
                  key={p.id}
                  onClick={() => choose(p.id)}
                  className={`px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap text-center cursor-pointer transition-all ${
                    preset === p.id
                      ? 'bg-white text-[#133C31] shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span className="sm:hidden">{shortLabel}</span>
                  <span className="hidden sm:inline">{p.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isSo ? 'Ka raadi warbixinta…' : 'Search in reports…'}
              className="pl-8 pr-3 py-1.5 border border-slate-200 rounded-xl text-xs w-full bg-slate-50 focus:bg-white"
            />
          </div>
        </div>

        {preset === 'custom' && (
          <div className="flex items-center gap-1.5 pt-1">
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                load(e.target.value, to);
              }}
              className="px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs bg-white flex-1 sm:flex-none"
            />
            <span className="text-slate-400">→</span>
            <input
              type="date"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                load(from, e.target.value);
              }}
              className="px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs bg-white flex-1 sm:flex-none"
            />
          </div>
        )}
      </div>

      {/* Report Category Tabs */}
      <div className="grid grid-cols-3 sm:inline-flex gap-1 bg-slate-100/90 p-1 rounded-2xl border border-slate-200/70 print:hidden">
        {REPORT_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-bold cursor-pointer transition-all whitespace-nowrap ${
                active
                  ? 'bg-[#133C31] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: FINANCIAL OVERVIEW */}
      {activeTab === 'financial' && (
        <div className="space-y-4 sm:space-y-6">
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 overflow-hidden shadow-2xs">
            <div
              className="p-4 sm:p-7 text-white"
              style={{
                background: 'linear-gradient(135deg, #0F2F26 0%, #133C31 60%, #194D3F 100%)',
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-emerald-200/80">
                    {isSo ? 'Faa’iidada Saafiga ah ee Ganacsiga' : 'Net business profit'}
                  </p>
                  <p className={`mt-1 text-3xl sm:text-5xl font-extrabold tracking-tight tabular-nums ${net < 0 ? 'text-rose-300' : 'text-white'}`}>
                    {formatUSD(net)}
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 self-start sm:self-center rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-xs font-bold">
                  {margin >= 0 ? (
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5 text-rose-300" />
                  )}
                  <span>
                    {isSo
                      ? `${margin.toFixed(1)}% faa'iido · Dakhli ${formatUSD(totalRevenue)}`
                      : `${margin.toFixed(1)}% margin · ${formatUSD(totalRevenue)} rev`}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-white/10">
                <div className="flex justify-between text-[11px] text-emerald-100/80 mb-1.5">
                  <span>{isSo ? 'Isku-dhafka dakhliga' : 'Revenue mix'}</span>
                  <span className="font-semibold">
                    {isSo
                      ? `${tailShare.toFixed(0)}% tolid · ${(100 - tailShare).toFixed(0)}% dhar`
                      : `${tailShare.toFixed(0)}% tailoring · ${(100 - tailShare).toFixed(0)}% fabric`}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/15 overflow-hidden flex">
                  <div className="h-full bg-amber-400" style={{ width: `${tailShare}%` }} />
                  <div className="h-full bg-emerald-300" style={{ width: `${100 - tailShare}%` }} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-100 bg-slate-50/70 text-center">
              {[
                { l: isSo ? 'Faa’iidada Tolidda' : 'Tailoring Profit', v: tail.profit_usd },
                { l: isSo ? 'Faa’iidada Dharka' : 'Fabric Profit', v: fab.profit_usd },
                { l: isSo ? 'Kharashaadka' : 'Expenses', v: -report.expenses_usd },
              ].map((x) => (
                <div key={x.l} className="px-2 py-3 sm:px-4 sm:py-4">
                  <p className="text-[10px] sm:text-xs font-semibold text-slate-500 truncate">{x.l}</p>
                  <p className={`mt-0.5 text-sm sm:text-lg font-extrabold tabular-nums truncate ${
                    x.v < 0 ? 'text-rose-600' : 'text-slate-900'
                  }`}>
                    {x.v < 0 ? '−' : ''}
                    {formatUSD(Math.abs(x.v))}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {kpis.map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-2xs">
                  <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center ${k.tone}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <p className="mt-2.5 text-[11px] sm:text-xs font-semibold text-slate-500 truncate">
                    {k.label}
                  </p>
                  <p className="mt-0.5 text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums truncate">
                    {formatUSD(k.value)}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Scissors className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-slate-900">{isSo ? 'Dalabaadka tolidda' : 'Tailoring orders'}</p>
                  <p className="text-xs text-slate-400">{tail.orders_count} {isSo ? 'dalab' : 'orders'}</p>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                <Row label={isSo ? 'Dakhliga dalabaadka' : 'Order revenue'} value={tail.revenue_usd} bold />
                <Row label={isSo ? 'Qiimaha dharka' : 'Fabric cost'} value={tail.fabric_cost_usd} negative />
                <Row label={isSo ? 'Kharashka shaqada' : 'Labor cost'} value={tail.labor_cost_usd} negative />
                <Row label={isSo ? 'Kharashaad kale oo toos ah' : 'Other direct costs'} value={tail.other_direct_cost_usd} negative />
                <Row label={isSo ? 'Faa’iidada tolidda' : 'Tailoring profit'} value={tail.profit_usd} bold tone="good" />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-slate-900">{isSo ? 'Iibka dharka tooska ah' : 'Direct fabric sales'}</p>
                  <p className="text-xs text-slate-400">
                    {fab.sales_count} {isSo ? 'iib' : 'sales'} · {fab.meters_sold} {isSo ? 'm la iibiyay' : 'm sold'}
                  </p>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                <Row label={isSo ? 'Dakhliga iibka' : 'Sales revenue'} value={fab.revenue_usd} bold />
                <Row label={isSo ? 'Qiimaha dharka' : 'Fabric cost'} value={fab.cost_usd} negative />
                <Row label={isSo ? 'Faa’iidada iibka dharka' : 'Fabric sales profit'} value={fab.profit_usd} bold tone="good" />
                <Row label={isSo ? 'Lacagta la qabtay ilaa hadda' : 'Collected so far'} value={col.direct_fabric_sales_collected_usd} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ORDERS REPORT */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-sm">
          <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-bold text-slate-900">{isSo ? 'Warbixinta Dalabaadka' : 'Orders Report'} ({filteredOrders.length})</h3>
            <span className="text-xs font-bold text-emerald-600">
              {isSo ? 'Wadarta' : 'Total'}: {formatUSD(filteredOrders.reduce((s, o) => s + o.total_price_usd, 0))}
            </span>
          </div>
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">{isSo ? 'Dalab #' : 'Order #'}</th>
                <th className="px-4 py-3">{isSo ? 'Macmiilka' : 'Customer'}</th>
                <th className="px-4 py-3">{isSo ? 'Dharka' : 'Garment'}</th>
                <th className="px-4 py-3">{isSo ? 'Harqaanlaha' : 'Tailor'}</th>
                <th className="px-4 py-3">{isSo ? 'Xaaladda' : 'Status'}</th>
                <th className="px-4 py-3">{isSo ? 'Wadarta' : 'Total'}</th>
                <th className="px-4 py-3">{isSo ? 'La Bixiyay' : 'Paid'}</th>
                <th className="px-4 py-3">{isSo ? 'Haraaga' : 'Balance'}</th>
                <th className="px-4 py-3 text-right">{isSo ? 'Faa’iidada Saafiga' : 'Net Profit'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map((o) => (
                <tr key={o._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs font-bold">{o.order_number}</td>
                  <td className="px-4 py-3 font-medium">{o.customer_id?.name || '-'}</td>
                  <td className="px-4 py-3 text-xs">{o.garment_name_snapshot}</td>
                  <td className="px-4 py-3 text-xs">{o.assigned_tailor_id?.name || '-'}</td>
                  <td className="px-4 py-3 text-xs capitalize">{statusLabel(o.status)}</td>
                  <td className="px-4 py-3 font-semibold">{formatUSD(o.total_price_usd)}</td>
                  <td className="px-4 py-3 text-emerald-600">{formatUSD(o.total_paid_usd)}</td>
                  <td className="px-4 py-3 text-rose-600">{formatUSD(o.remaining_balance_usd)}</td>
                  <td className="px-4 py-3 text-right font-bold text-indigo-700">
                    {formatUSD(o.net_profit_usd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: FABRICS & DIRECT SALES REPORT */}
      {activeTab === 'fabrics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm">
              <p className="text-[10px] sm:text-xs font-semibold uppercase text-slate-400 truncate">{isSo ? 'Qiimaha Kaydka (Iibsi)' : 'Stock Cost Value'}</p>
              <p className="text-lg sm:text-2xl font-extrabold text-slate-900 mt-1 truncate">
                {formatUSD(report.inventory_valuation.cost_value_usd)}
              </p>
            </div>
            <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm">
              <p className="text-[10px] sm:text-xs font-semibold uppercase text-slate-400 truncate">{isSo ? 'Qiimaha Kaydka (Iib)' : 'Stock Selling Value'}</p>
              <p className="text-lg sm:text-2xl font-extrabold text-emerald-600 mt-1 truncate">
                {formatUSD(report.inventory_valuation.selling_value_usd)}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm">
              <p className="text-[10px] sm:text-xs font-semibold uppercase text-slate-400 truncate">{isSo ? 'Iibka Yaardiga Tooska ah' : 'Direct Yard Sales'}</p>
              <p className="text-lg sm:text-2xl font-extrabold text-indigo-600 mt-1 truncate">
                {fab.meters_sold} yd ({formatUSD(fab.revenue_usd)})
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 font-bold text-slate-900 flex items-center gap-2">
              <Boxes className="w-4 h-4 text-indigo-600" />
              {isSo ? 'Xaaladda Kaydka Dharka' : 'Fabric Inventory Status'} ({filteredFabrics.length})
            </div>
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">{isSo ? 'Dharka' : 'Fabric'}</th>
                  <th className="px-4 py-3">{isSo ? 'Laanta' : 'Branch'}</th>
                  <th className="px-4 py-3">{isSo ? 'La Helay' : 'Received'}</th>
                  <th className="px-4 py-3">{isSo ? 'Haraaga' : 'Remaining'}</th>
                  <th className="px-4 py-3">{isSo ? 'Qiimaha/yd' : 'Cost/yd'}</th>
                  <th className="px-4 py-3">{isSo ? 'Iibka/yd' : 'Sell/yd'}</th>
                  <th className="px-4 py-3 text-right">{isSo ? 'Qiimaha Kaydka (Iib)' : 'Stock Value (Sell)'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFabrics.map((f) => (
                  <tr key={f._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold">{f.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{f.branch_id?.name || '-'}</td>
                    <td className="px-4 py-3">{f.total_meters_received} yd</td>
                    <td className={`px-4 py-3 font-bold ${f.is_low_stock ? 'text-rose-600' : 'text-indigo-700'}`}>
                      {f.remaining_meters} yd
                    </td>
                    <td className="px-4 py-3">{formatUSD(f.cost_per_meter_usd)}</td>
                    <td className="px-4 py-3">{formatUSD(f.selling_price_per_meter_usd)}</td>
                    <td className="px-4 py-3 text-right font-bold">
                      {formatUSD(f.remaining_meters * f.selling_price_per_meter_usd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 font-bold text-slate-900">
              {isSo ? 'Iibka Yaardiga Tooska ah' : 'Direct Yard Sales'} ({filteredSales.length})
            </div>
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">{isSo ? 'Taariikhda' : 'Date'}</th>
                  <th className="px-4 py-3">{isSo ? 'Macmiilka' : 'Customer'}</th>
                  <th className="px-4 py-3">{isSo ? 'Dharka' : 'Fabric'}</th>
                  <th className="px-4 py-3">{isSo ? 'Yaardi' : 'Yards'}</th>
                  <th className="px-4 py-3">{isSo ? 'Wadarta' : 'Total'}</th>
                  <th className="px-4 py-3">{isSo ? 'La Bixiyay' : 'Paid'}</th>
                  <th className="px-4 py-3 text-right">{isSo ? 'Faa’iido' : 'Profit'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSales.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(s.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 font-medium">{s.customer_name_snapshot}</td>
                    <td className="px-4 py-3">{s.fabric_name_snapshot}</td>
                    <td className="px-4 py-3">{s.meters_sold} yd</td>
                    <td className="px-4 py-3 font-semibold">{formatUSD(s.total_amount_usd)}</td>
                    <td className="px-4 py-3 text-emerald-600">{formatUSD(s.total_paid_usd)}</td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-600">
                      {formatUSD(s.profit_usd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: CUSTOMERS REPORT */}
      {activeTab === 'customers' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-sm">
          <div className="px-5 py-4 border-b border-slate-100 font-bold text-slate-900">
            {isSo ? 'Warbixinta Macaamiisha' : 'Customers Report'} ({filteredCustomers.length})
          </div>
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">{isSo ? 'Macmiilka' : 'Customer'}</th>
                <th className="px-4 py-3">{isSo ? 'Telefoonka' : 'Phone'}</th>
                <th className="px-4 py-3">{isSo ? 'Dalabaadka' : 'Orders'}</th>
                <th className="px-4 py-3">{isSo ? 'Wadarta Biilka' : 'Total Billed'}</th>
                <th className="px-4 py-3">{isSo ? 'La Bixiyay' : 'Paid'}</th>
                <th className="px-4 py-3 text-right">{isSo ? 'Haraaga' : 'Balance'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.map((c) => (
                <tr key={c._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{c.customer_code}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{c.name}</td>
                  <td className="px-4 py-3 text-slate-600">{c.phone}</td>
                  <td className="px-4 py-3">{c.orders_count}</td>
                  <td className="px-4 py-3 font-semibold">{formatUSD(c.total_billed_usd)}</td>
                  <td className="px-4 py-3 text-emerald-600">{formatUSD(c.total_paid_usd)}</td>
                  <td className="px-4 py-3 text-right font-bold text-rose-600">
                    {formatUSD(c.balance_usd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 5: DEBTS REPORT */}
      {activeTab === 'debts' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-sm">
          <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-bold text-slate-900">{isSo ? 'Deymaha Maqan' : 'Outstanding Debts'} ({filteredDebts.length})</h3>
            <span className="text-sm font-extrabold text-rose-600">
              {isSo ? 'Wadarta Deynta' : 'Total Debt'}: {formatUSD(filteredDebts.reduce((s, d) => s + d.remaining_usd, 0))}
            </span>
          </div>
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">{isSo ? 'Macmiilka' : 'Customer'}</th>
                <th className="px-4 py-3">{isSo ? 'Nooca' : 'Type'}</th>
                <th className="px-4 py-3">{isSo ? 'Shayga' : 'Item'}</th>
                <th className="px-4 py-3">{isSo ? 'Wadarta' : 'Total'}</th>
                <th className="px-4 py-3">{isSo ? 'La Bixiyay' : 'Paid'}</th>
                <th className="px-4 py-3">{isSo ? 'Taariikhda Bixinta' : 'Due Date'}</th>
                <th className="px-4 py-3 text-right">{isSo ? 'Haraaga' : 'Remaining'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDebts.map((d) => (
                <tr key={d._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{d.customer_name}</div>
                    <div className="text-xs text-slate-400">{d.customer_phone}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">{d.type}</td>
                  <td className="px-4 py-3 text-xs">{d.item}</td>
                  <td className="px-4 py-3">{formatUSD(d.total_usd)}</td>
                  <td className="px-4 py-3 text-emerald-600">{formatUSD(d.paid_usd)}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {d.due_date ? new Date(d.due_date).toLocaleDateString() : (isSo ? 'Taariikh ma leh' : 'No date')}
                  </td>
                  <td className="px-4 py-3 text-right font-extrabold text-rose-600">
                    {formatUSD(d.remaining_usd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 6: EXPENSES REPORT */}
      {activeTab === 'expenses' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {detailed.expenses_by_category.map((ec) => (
              <div key={ec.category} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                <p className="text-[11px] font-bold uppercase text-slate-400">{expCatLabel(ec.category)}</p>
                <p className="text-lg font-extrabold text-rose-600 mt-1">{formatUSD(ec.amount_usd)}</p>
              </div>
            ))}
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-slate-900">{isSo ? 'Liiska Kharashaadka' : 'Expenses List'} ({filteredExpenses.length})</h3>
              <span className="text-sm font-extrabold text-rose-600">
                {isSo ? 'Wadarta' : 'Total'}: {formatUSD(filteredExpenses.reduce((s, e) => s + e.amount_usd, 0))}
              </span>
            </div>
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">{isSo ? 'Taariikhda' : 'Date'}</th>
                  <th className="px-4 py-3">{isSo ? 'Nooca' : 'Category'}</th>
                  <th className="px-4 py-3">{isSo ? 'Faahfaahin' : 'Description'}</th>
                  <th className="px-4 py-3">{isSo ? 'Laanta' : 'Branch'}</th>
                  <th className="px-4 py-3 text-right">{isSo ? 'Qiimaha' : 'Amount'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExpenses.map((e) => (
                  <tr key={e._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(e.expense_date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 capitalize text-xs font-semibold">{expCatLabel(e.category)}</td>
                    <td className="px-4 py-3">{e.description}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{e.branch_id?.name || '-'}</td>
                    <td className="px-4 py-3 text-right font-bold text-rose-600">
                      {formatUSD(e.amount_usd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 7: TAILORS PERFORMANCE REPORT */}
      {activeTab === 'tailors' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <p className="font-bold text-slate-900">{isSo ? 'Waxqabadka Harqaanlayaasha' : 'Tailor Performance'} ({filteredTailors.length})</p>
          </div>
          <div className="space-y-4">
            {filteredTailors.map((p) => {
              const done = p.assigned_orders > 0 ? (p.completed_orders / p.assigned_orders) * 100 : 0;
              return (
                <div key={p.tailor_id}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-900">{p.name}</span>
                    <span className="font-bold text-slate-900">
                      {formatUSD(p.total_order_value_usd)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-400 to-violet-600"
                      style={{ width: `${(p.total_order_value_usd / maxTailorValue) * 100}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {isSo
                      ? `${p.completed_orders}/${p.assigned_orders} dalab oo la dhammaystiray (${done.toFixed(0)}%)`
                      : `${p.completed_orders}/${p.assigned_orders} orders completed (${done.toFixed(0)}%)`}
                  </p>
                </div>
              );
            })}
            {filteredTailors.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-400">{t('noData')}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
