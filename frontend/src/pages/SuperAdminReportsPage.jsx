import React, { useEffect, useState } from 'react';
import { apiFetch, formatUSD } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Store,
  Users,
  ShoppingBag,
  DollarSign,
  AlertCircle,
  Search,
  Download,
  Printer,
  Building2,
  CheckCircle2,
  Ban,
} from 'lucide-react';

export default function SuperAdminReportsPage() {
  const { lang } = useAuth();
  const isSo = lang === 'so';
  const [report, setReport] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadReport = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/super-admin/reports');
      setReport(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, []);

  const filteredShops = (report?.shops || []).filter((s) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      s.name?.toLowerCase().includes(q) ||
      s.owner_name?.toLowerCase().includes(q) ||
      s.owner_phone?.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleExportCSV = () => {
    const headers = [
      'Shop Name',
      'Owner',
      'Phone',
      'Status',
      'Branches',
      'Users',
      'Customers',
      'Orders',
      'Order Volume (USD)',
      'Platform Billing Paid (USD)',
      'Months Paid',
      'Unpaid Months',
      'Open Problems',
      'Total Problems',
    ];
    const rows = filteredShops.map((s) => [
      `"${(s.name || '').replace(/"/g, '""')}"`,
      `"${(s.owner_name || '').replace(/"/g, '""')}"`,
      `"${(s.owner_phone || '').replace(/"/g, '""')}"`,
      s.status,
      s.branch_count,
      s.user_count,
      s.customer_count,
      s.order_count,
      s.order_revenue_usd,
      s.billing_total_usd,
      `"${(s.paid_months || []).map((m) => `${m.billing_period} ($${m.amount_usd})`).join('; ')}"`,
      `"${(s.unpaid_months || []).join('; ')}"`,
      s.open_problems,
      s.total_problems,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `platform-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="p-6 text-sm text-slate-500">{isSo ? 'Soo dejinaya warbixinta nidaamka...' : 'Loading platform report...'}</div>;
  }

  const summary = report?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{isSo ? 'Warbixinnada Nidaamka' : 'Platform Reports'}</h2>
          <p className="text-xs text-slate-500">
            {isSo
              ? 'Xogta dhamaystiran ee dhammaan dukaamada, laamaha, dalabyada, lacag-bixinta, iyo ciladaha.'
              : 'Comprehensive platform data across all shops, branches, orders, billing, and problems.'}
          </p>
        </div>
        <div className="flex items-center gap-2 no-print">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {isSo ? 'Soo Dhoofi CSV' : 'Export CSV'}
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {isSo ? 'Daabac' : 'Print'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Platform Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between">
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate">{isSo ? 'Wadarta Dukaamada' : 'Total Shops'}</p>
            <Store className="w-4 h-4 text-indigo-600 shrink-0" />
          </div>
          <p className="text-lg sm:text-2xl font-bold text-slate-900 mt-1">{summary.total_shops || 0}</p>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1">
            <span className="text-emerald-600 font-semibold">{summary.active_shops || 0} {isSo ? 'Shaqeynaya' : 'Active'}</span>
            {' · '}
            <span className="text-amber-600 font-semibold">{summary.suspended_shops || 0} {isSo ? 'Xiran' : 'Suspended'}</span>
          </p>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between">
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate">{isSo ? 'Laamaha & Shaqaalaha' : 'Branches & Staff'}</p>
            <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
          </div>
          <p className="text-lg sm:text-2xl font-bold text-slate-900 mt-1">{summary.total_branches || 0}</p>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">
            {summary.total_users || 0} {isSo ? 'Shaqaale oo dukaamada ku jira' : 'Total Users across shops'}
          </p>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between">
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate">{isSo ? 'Macaamiisha & Dalabyada' : 'Customers & Orders'}</p>
            <ShoppingBag className="w-4 h-4 text-purple-600 shrink-0" />
          </div>
          <p className="text-lg sm:text-2xl font-bold text-slate-900 mt-1">{summary.total_orders || 0}</p>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">
            {summary.total_customers || 0} {isSo ? 'Macmiil' : 'Customers'} · {isSo ? 'Wadar' : 'Vol'}: {formatUSD(summary.total_order_revenue_usd || 0)}
          </p>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between">
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate">{isSo ? 'Lacagta La Qabtay' : 'Billing Collected'}</p>
            <DollarSign className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <p className="text-lg sm:text-2xl font-bold text-emerald-600 mt-1 truncate">
            {formatUSD(summary.total_billing_collected_usd || 0)}
          </p>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">{isSo ? 'Lacag-bixinta milkiilayaasha ee la qoray' : 'Manual owner payments recorded'}</p>
        </div>

        <div className="col-span-2 sm:col-span-1 bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between">
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate">{isSo ? 'Ciladaha Dukaamada' : 'Shop Problems'}</p>
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          </div>
          <p className="text-lg sm:text-2xl font-bold text-rose-600 mt-1">{summary.open_problems || 0}</p>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1">
            {isSo ? 'Furan' : 'Open'} · {summary.resolved_problems || 0} {isSo ? 'La Xalliyay' : 'Resolved'}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isSo ? 'Raadi dukaan, magac milkiile, ama telefoon...' : 'Search shop, owner name, or phone...'}
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {[
            { id: 'all', label: isSo ? 'Dhammaan' : 'All' },
            { id: 'active', label: isSo ? 'Shaqeynaya' : 'Active' },
            { id: 'suspended', label: isSo ? 'La Xiray' : 'Suspended' },
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                statusFilter === st.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Detailed Per-Shop Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-semibold text-sm text-slate-800">
            {isSo ? 'Faahfaahinta Dukaamada' : 'Detailed Shop Breakdown'} ({filteredShops.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">{isSo ? 'Dukaanka' : 'Shop'}</th>
                <th className="px-4 py-3">{isSo ? 'Milkiilaha' : 'Owner'}</th>
                <th className="px-4 py-3">{isSo ? 'Xaaladda' : 'Status'}</th>
                <th className="px-4 py-3 text-center">{isSo ? 'Laamaha' : 'Branches'}</th>
                <th className="px-4 py-3 text-center">{isSo ? 'Shaqaalaha' : 'Staff'}</th>
                <th className="px-4 py-3 text-center">{isSo ? 'Macaamiisha' : 'Customers'}</th>
                <th className="px-4 py-3 text-center">{isSo ? 'Dalabyada' : 'Orders'}</th>
                <th className="px-4 py-3 text-right">{isSo ? 'Wadarta Shaqada' : 'Shop Volume'}</th>
                <th className="px-4 py-3 text-right">{isSo ? 'Biilka La Bixiyay' : 'Billing Paid'}</th>
                <th className="px-4 py-3 text-center">{isSo ? 'Ciladaha' : 'Problems'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredShops.map((shop) => (
                <tr key={shop._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{shop.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {isSo ? 'Ku biiray' : 'Joined'} {new Date(shop.created_at).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-slate-800 font-medium">{shop.owner_name}</div>
                    <div className="text-xs text-slate-400">{shop.owner_phone}</div>
                  </td>
                  <td className="px-4 py-3">
                    {shop.status === 'active' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                        <CheckCircle2 className="w-3 h-3" />
                        {isSo ? 'Shaqeynaya' : 'Active'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700">
                        <Ban className="w-3 h-3" />
                        {isSo ? 'La Xiray' : 'Suspended'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center text-slate-700">{shop.branch_count}</td>
                  <td className="px-4 py-3 text-center text-slate-700">{shop.user_count}</td>
                  <td className="px-4 py-3 text-center text-slate-700">{shop.customer_count}</td>
                  <td className="px-4 py-3 text-center font-medium text-slate-800">{shop.order_count}</td>
                  <td className="px-4 py-3 text-right text-slate-700">
                    {formatUSD(shop.order_revenue_usd)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="font-semibold text-emerald-700">
                      {formatUSD(shop.billing_total_usd)}
                    </div>
                    <div className="flex flex-wrap justify-end gap-1 mt-1">
                      {(shop.paid_months || []).map((m) => (
                        <span
                          key={m.billing_period}
                          className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold"
                        >
                          {m.billing_period} ({formatUSD(m.amount_usd)})
                        </span>
                      ))}
                      {(shop.unpaid_months || []).map((um) => (
                        <span
                          key={um}
                          className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold"
                        >
                          {um} {isSo ? 'aan la bixin' : 'unpaid'}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {shop.open_problems > 0 ? (
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
                        {shop.open_problems} {isSo ? 'furan' : 'open'}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">
                        {shop.total_problems > 0 ? `${shop.total_problems} ${isSo ? 'la xalliyay' : 'resolved'}` : '0'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {filteredShops.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400 text-sm">
                    {isSo ? 'Ma jiraan dukaamo ku habboon shaandhadaada.' : 'No shops match your filter.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

