import React, { useEffect, useState } from 'react';
import { apiFetch, formatUSD } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Plus,
  Scissors,
  CheckCircle,
  Ruler,
  Calendar,
  CalendarClock,
  User,
  Phone,
  Printer,
  MessageCircle,
  AlertTriangle,
  Search,
  Clock,
  Undo2,
} from 'lucide-react';
import GarmentAvatar, { detectGarmentKind, getGarmentStudioPhoto } from '../components/GarmentAvatar';

export default function OrdersPage() {
  const { user, tenant, branches, selectedBranchId, isSubscriptionActive, lang, t, theme } = useAuth();
  const isMonthlySalary = tenant?.labor_billing_mode === 'monthly_salary';
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [garments, setGarments] = useState([]);
  const [fabrics, setFabrics] = useState([]);
  const [tailors, setTailors] = useState([]);

  const [showNew, setShowNew] = useState(false);
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const [cutTarget, setCutTarget] = useState(null);
  const [cutMeters, setCutMeters] = useState('');
  const [viewMeas, setViewMeas] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [sendingWaId, setSendingWaId] = useState('');
  const [measAutoFilled, setMeasAutoFilled] = useState(false);
  const [periodFilter, setPeriodFilter] = useState('today'); // 'today' | 'yesterday' | 'this_month' | 'last_month' | 'all'
  const [statusFilter, setStatusFilter] = useState('all');
  const [garmentFilter, setGarmentFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [form, setForm] = useState({
    branch_id: '',
    customer_id: '',
    customer_name: '',
    customer_phone: '',
    garment_type_id: '',
    fabric_id: '',
    estimated_meters: '',
    assigned_tailor_id: '',
    total_price_usd: '',
    labor_cost_usd: '',
    deposit_usd: '0',
    debt_due_date: '',
    expected_completion_date: '',
    measurement_values: {},
    notes: '',
  });

  const isTailor = user?.role === 'tailor';
  const isSo = lang === 'so';
  const statusLabel = (st) =>
    isSo
      ? {
          pending: 'Sugaya',
          assigned: 'La Xilsaaray',
          in_progress: 'Socda',
          ready: 'Diyaar',
          delivered: 'La Qaatay',
          on_hold: 'La Hakiyey',
        }[st] || st
      : st.replace('_', ' ');

  const loadData = async () => {
    const q = selectedBranchId ? `?branch_id=${selectedBranchId}` : '';
    const orderList = await apiFetch(`/orders${q}`);
    setOrders(orderList);

    if (!isTailor) {
      const [cList, gList, fList, uList] = await Promise.all([
        apiFetch('/customers'),
        apiFetch('/garment-types'),
        apiFetch(`/fabrics${q}`),
        apiFetch('/users?role=tailor'),
      ]);
      setCustomers(cList);
      setGarments(gList);
      setFabrics(fList);
      setTailors(uList);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedBranchId]);

  useEffect(() => {
    const onOrdersUpdated = () => {
      loadData();
    };
    window.addEventListener('tailor:orders-updated', onOrdersUpdated);
    return () => window.removeEventListener('tailor:orders-updated', onOrdersUpdated);
  }, [selectedBranchId]);

  const selectedGarment = garments.find((g) => g._id === form.garment_type_id);
  const selectedFabric = fabrics.find((f) => f._id === form.fabric_id);

  // Auto-fill previous measurements when an existing customer + garment type are selected
  useEffect(() => {
    let active = true;
    setMeasAutoFilled(false);
    if (!showNew || !form.customer_id || !form.garment_type_id) return;

    apiFetch(`/measurements?customer_id=${form.customer_id}&garment_type_id=${form.garment_type_id}`)
      .then((list) => {
        if (!active) return;
        const latest = Array.isArray(list) ? list[0] : null;
        if (latest?.values && Object.keys(latest.values).length > 0) {
          setForm((prev) => ({
            ...prev,
            measurement_values: { ...latest.values },
          }));
          setMeasAutoFilled(true);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [showNew, form.customer_id, form.garment_type_id]);

  const handleGarmentChange = (gid) => {
    const g = garments.find((item) => item._id === gid);
    setMeasAutoFilled(false);
    setForm((prev) => ({
      ...prev,
      garment_type_id: gid,
      estimated_meters: g ? String(g.default_consumption_meters) : '',
      labor_cost_usd: isMonthlySalary ? '0' : g ? String(g.default_labor_cost_usd) : '',
      total_price_usd: g ? String(g.default_price_usd) : '',
      measurement_values: {},
    }));
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.expected_completion_date) {
      setError(
        isSo
          ? 'Fadlan dooro taariikhda ballanta dharka (lagama boodi karo).'
          : 'Please select the delivery / pickup date (required).'
      );
      return;
    }
    try {
      await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          branch_id: form.branch_id || selectedBranchId || branches[0]?._id,
        }),
      });
      setShowNew(false);
      setForm({
        branch_id: '',
        customer_id: '',
        customer_name: '',
        customer_phone: '',
        garment_type_id: '',
        fabric_id: '',
        estimated_meters: '',
        assigned_tailor_id: '',
        total_price_usd: '',
        labor_cost_usd: '',
        deposit_usd: '0',
        debt_due_date: '',
        expected_completion_date: '',
        measurement_values: {},
        notes: '',
      });
      setMeasAutoFilled(false);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleConfirmCut = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/orders/${cutTarget._id}/confirm-cut`, {
        method: 'POST',
        body: JSON.stringify({ confirmed_used_meters: Number(cutMeters) }),
      });
      setCutTarget(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (orderId, status) => {
    setError('');
    setNotice('');
    try {
      const res = await apiFetch(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (res?.whatsapp_notified) {
        setNotice(
          isSo
            ? 'WhatsApp: Macmiilka si toos ah ayaa loogu diray in dharkiisu diyaar yahay!'
            : 'WhatsApp: Customer automatically notified that their order is ready!'
        );
      }
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUnmarkReady = async (orderId) => {
    setError('');
    setNotice('');
    try {
      await apiFetch(`/orders/${orderId}/unmark-ready`, { method: 'POST' });
      setNotice(
        isSo
          ? 'Tik-ta Ready waa laga qaaday — fariin WhatsApp looma diri doono.'
          : 'Unticked from Ready — no WhatsApp alert will be sent.'
      );
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSendWhatsAppReady = async (order) => {
    setError('');
    setNotice('');
    setSendingWaId(order._id);
    try {
      const res = await apiFetch(`/orders/${order._id}/notify-ready`, { method: 'POST' });
      setNotice(
        isSo
          ? `Fariinta WhatsApp waxaa loo diray ${order.customer_id?.name || ''} (+${res.phone})`
          : `WhatsApp alert sent to ${order.customer_id?.name || ''} (+${res.phone})`
      );
    } catch (err) {
      if (String(err.message || '').toLowerCase().includes('not connected')) {
        const digits = String(order.customer_id?.phone || '').replace(/\D/g, '');
        const shopName = tenant?.name || 'dukaanka';
        const msg = encodeURIComponent(
          `Asc ${order.customer_id?.name || ''},\nDharkaagii (${order.garment_name_snapshot}) waa diyaar. Fadlan ka soo qaado dukaanka ${shopName}.\nMahadsanid!`
        );
        window.open(`https://wa.me/${digits}?text=${msg}`, '_blank', 'noopener,noreferrer');
      } else {
        setError(err.message);
      }
    } finally {
      setSendingWaId('');
    }
  };

  const handlePrintTicket = (order) => {
    const shopName = tenant?.name || 'MaamulDhar';
    const shopPhone = tenant?.owner_phone || '';
    const dueStr = order.expected_completion_date
      ? new Date(order.expected_completion_date).toLocaleDateString()
      : '-';
    const measEntries = Object.entries(order.measurement_snapshot || {});
    const measHtml =
      measEntries.length > 0
        ? measEntries
            .map(
              ([k, v]) =>
                `<div class="m-item"><span class="m-k">${k.replace(/_/g, ' ')}</span><span class="m-v">${v}</span></div>`
            )
            .join('')
        : `<div class="muted">${isSo ? 'Cabbirro lama gelin' : 'No measurements recorded'}</div>`;

    const win = window.open('', '_blank', 'width=420,height=720');
    if (!win) return;
    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${order.order_number} — ${shopName}</title>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
    body { margin: 0; padding: 14px; color: #0f172a; max-width: 360px; margin-inline: auto; }
    .ticket { border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 12px 14px; margin-bottom: 14px; }
    .cut-line { border-top: 1.5px dashed #94a3b8; margin: 14px 0; text-align: center; font-size: 10px; color: #64748b; }
    h1 { font-size: 16px; margin: 0; text-align: center; }
    .sub { font-size: 11px; color: #64748b; text-align: center; margin-top: 2px; }
    .badge { display: inline-block; background: #0f172a; color: #fff; font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 99px; letter-spacing: .04em; text-transform: uppercase; margin-bottom: 6px; }
    .row { display: flex; justify-content: space-between; font-size: 12px; padding: 3px 0; border-bottom: 1px dotted #e2e8f0; }
    .row strong { font-weight: 700; }
    .m-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px; }
    .m-item { display: flex; justify-content: space-between; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 4px 8px; font-size: 11.5px; }
    .m-k { text-transform: capitalize; color: #475569; }
    .m-v { font-weight: 700; }
    .muted { font-size: 11px; color: #64748b; margin-top: 6px; }
    .total-row { display: flex; justify-content: space-between; font-size: 13px; font-weight: 800; padding-top: 6px; }
    @media print { body { padding: 4px; } }
  </style>
</head>
<body>
  <div class="ticket">
    <div style="text-align:center"><span class="badge">${isSo ? 'Warqadda Harqaanlaha' : 'Tailor Work Ticket'}</span></div>
    <h1>${shopName}</h1>
    <div class="sub">${order.order_number} · ${new Date(order.created_at).toLocaleDateString()}</div>
    <div style="margin-top:8px">
      <div class="row"><span>${isSo ? 'Macmiilka' : 'Customer'}</span><strong>${order.customer_id?.name || '-'}</strong></div>
      <div class="row"><span>${isSo ? 'Nooca Dharka' : 'Garment'}</span><strong>${order.garment_name_snapshot}</strong></div>
      <div class="row"><span>${isSo ? 'Marada' : 'Fabric'}</span><strong>${order.fabric_name_snapshot || '-'} (${order.is_cut_confirmed ? order.confirmed_used_meters : order.estimated_meters} yd)</strong></div>
      <div class="row"><span>${isSo ? 'Harqaanle' : 'Tailor'}</span><strong>${order.assigned_tailor_id?.name || '-'}</strong></div>
      <div class="row"><span>${isSo ? 'Ballanta' : 'Delivery Date'}</span><strong>${dueStr}</strong></div>
    </div>
    <div style="margin-top:10px;font-size:11px;font-weight:700;text-transform:uppercase;color:#334155;">${isSo ? 'Cabbirrada' : 'Measurements'}</div>
    <div class="m-grid">${measHtml}</div>
  </div>

  <div class="cut-line">✂ ${isSo ? 'Halkaan ka jar — Rasiidka Macmiilka' : 'Cut here — Customer Receipt'} ✂</div>

  <div class="ticket">
    <div style="text-align:center"><span class="badge">${isSo ? 'Rasiidka Macmiilka' : 'Customer Receipt'}</span></div>
    <h1>${shopName}</h1>
    <div class="sub">${shopPhone ? shopPhone + ' · ' : ''}${order.order_number}</div>
    <div style="margin-top:8px">
      <div class="row"><span>${isSo ? 'Macmiilka' : 'Customer'}</span><strong>${order.customer_id?.name || '-'}</strong></div>
      <div class="row"><span>${isSo ? 'Dharka' : 'Garment'}</span><strong>${order.garment_name_snapshot}</strong></div>
      <div class="row"><span>${isSo ? 'Ballanta Qaadashada' : 'Pickup Date'}</span><strong>${dueStr}</strong></div>
      <div class="row"><span>${isSo ? 'Wadarta' : 'Total'}</span><strong>${formatUSD(order.total_price_usd)}</strong></div>
      <div class="row"><span>${isSo ? 'La Bixiyay (Carbuun)' : 'Paid / Deposit'}</span><strong>${formatUSD(order.total_paid_usd)}</strong></div>
      <div class="total-row"><span>${isSo ? 'Baaqiga Haray' : 'Balance Due'}</span><span>${formatUSD(order.remaining_balance_usd)}</span></div>
    </div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
    win.document.close();
  };

  const getDueBadge = (order) => {
    if (!order.expected_completion_date) return null;
    const due = new Date(order.expected_completion_date);
    const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    const diffDays = Math.round((dueDay - startOfToday) / 86400000);
    const label = due.toLocaleDateString([], { month: 'short', day: 'numeric' });
    const isDone = order.status === 'delivered';

    if (!isDone && diffDays < 0) {
      return {
        text: isSo ? `Ballantu dhaaftay (${label})` : `Overdue (${label})`,
        cls: 'bg-rose-50 text-rose-700 border-rose-200',
        urgent: true,
      };
    }
    if (!isDone && diffDays === 0) {
      return {
        text: isSo ? 'Ballanta: Maanta' : 'Due: Today',
        cls: 'bg-amber-50 text-amber-800 border-amber-200',
        urgent: true,
      };
    }
    if (!isDone && diffDays === 1) {
      return {
        text: isSo ? 'Ballanta: Berri' : 'Due: Tomorrow',
        cls: 'bg-amber-50 text-amber-700 border-amber-200',
        urgent: false,
      };
    }
    return {
      text: `${isSo ? 'Ballanta:' : 'Due:'} ${label}`,
      cls: 'bg-slate-100 text-slate-600 border-slate-200',
      urgent: false,
    };
  };

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const periodOrders = orders.filter((o) => {
    if (periodFilter === 'all') return true;
    if (!o.created_at) return false;
    const dt = new Date(o.created_at);
    if (periodFilter === 'today') return dt >= startOfToday;
    if (periodFilter === 'yesterday') return dt >= startOfYesterday && dt < startOfToday;
    if (periodFilter === 'this_month') return dt >= startOfThisMonth;
    if (periodFilter === 'last_month') return dt >= startOfLastMonth && dt < startOfThisMonth;
    return true;
  });

  const filteredOrders = periodOrders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (garmentFilter !== 'all' && detectGarmentKind(o.garment_name_snapshot) !== garmentFilter) {
      return false;
    }
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      o.order_number?.toLowerCase().includes(q) ||
      o.customer_id?.name?.toLowerCase().includes(q) ||
      o.customer_id?.phone?.toLowerCase().includes(q) ||
      o.garment_name_snapshot?.toLowerCase().includes(q) ||
      o.fabric_name_snapshot?.toLowerCase().includes(q)
    );
  });

  const garmentFilterOptions = [
    { id: 'all', label: isSo ? 'Dhammaan' : 'All', img: '/images/tailor/fabrics-swatches.jpg' },
    { id: 'shirt', label: isSo ? 'Shaati' : 'Shirts', img: '/images/tailor/garment-shirt.jpg' },
    { id: 'trousers', label: isSo ? 'Surwaal' : 'Trousers', img: '/images/tailor/garment-trousers.jpg' },
    { id: 'suit', label: isSo ? 'Suud' : 'Suits', img: '/images/tailor/garment-suit.jpg' },
    { id: 'khamiis', label: isSo ? 'Qamiis' : 'Khamiis', img: '/images/tailor/garment-khamiis.jpg' },
  ];

  const todayCount = orders.filter((o) => o.created_at && new Date(o.created_at) >= startOfToday).length;
  const inProgressCount = orders.filter((o) => ['pending', 'assigned', 'in_progress'].includes(o.status)).length;
  const readyCount = orders.filter((o) => o.status === 'ready').length;
  const totalUnpaidBalance = periodOrders.reduce((s, o) => s + Number(o.remaining_balance_usd || 0), 0);

  const statusAccent = (st) =>
    ({
      pending: 'from-amber-400 to-orange-400',
      assigned: 'from-sky-400 to-blue-500',
      in_progress: 'from-indigo-500 to-violet-500',
      ready: 'from-emerald-400 to-teal-500',
      delivered: 'from-slate-400 to-slate-500',
      on_hold: 'from-rose-400 to-rose-500',
    }[st] || 'from-slate-300 to-slate-400');

  const formatOrderDate = (iso) => {
    if (!iso) return '';
    const dt = new Date(iso);
    if (dt >= startOfToday) {
      return `${isSo ? 'Maanta' : 'Today'} · ${dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    if (dt >= startOfYesterday && dt < startOfToday) {
      return `${isSo ? 'Shalay' : 'Yesterday'} · ${dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    return dt.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const periodOptions = [
    { id: 'today', label: isSo ? 'Maanta' : 'Today' },
    { id: 'yesterday', label: isSo ? 'Shalay' : 'Yesterday' },
    { id: 'this_month', label: isSo ? 'Bishan' : 'This Month' },
    { id: 'last_month', label: isSo ? 'Bishii Hore' : 'Last Month' },
    { id: 'all', label: isSo ? 'Dhammaan' : 'All' },
  ];

  return (
    <div className="space-y-5 rise-in">
      {/* Compact Editorial Orders Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 text-white shadow-md border border-slate-900/10">
        <img
          src="/images/tailor/orders-hero.jpg"
          alt="Luxury Tailored Shirts"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.03]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(105deg, rgba(8, 22, 20, 0.94) 0%, rgba(12, 42, 37, 0.84) 55%, rgba(8, 22, 20, 0.65) 100%)',
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-200 text-[10px] font-bold tracking-wider uppercase mb-1.5">
                <Scissors className="w-3 h-3" />
                <span>{t('navOrders')}</span>
              </div>
              <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white truncate">
                {isSo ? 'Dalabaadka & Harqaanka' : 'Orders & Tailoring'}
              </h1>
              <p className="hidden sm:block mt-0.5 text-xs text-slate-200/80">
                {isSo
                  ? 'Maamul dalabaadka macaamiisha, cabbirrada, jarista marada, iyo ogeysiisyada WhatsApp.'
                  : 'Manage custom garments, client measurements, fabric cutting, and WhatsApp alerts.'}
              </p>
            </div>

            {!isTailor && isSubscriptionActive && (
              <button
                onClick={() => setShowNew(true)}
                className="lg:hidden inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-md cursor-pointer shrink-0 transition-all"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                {t('newOrder')}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="grid grid-cols-3 gap-2 w-full lg:w-auto">
              <div className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-black/35 backdrop-blur-md border border-white/15 flex items-center justify-between sm:block gap-2">
                <p className="text-[10px] uppercase tracking-wider text-amber-200/80 font-semibold">
                  {isSo ? 'Maanta' : 'Today'}
                </p>
                <p className="text-sm sm:text-lg font-extrabold">{todayCount}</p>
              </div>
              <div className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-black/35 backdrop-blur-md border border-white/15 flex items-center justify-between sm:block gap-2">
                <p className="text-[10px] uppercase tracking-wider text-amber-200/80 font-semibold">
                  {isSo ? 'Socda' : 'Active'}
                </p>
                <p className="text-sm sm:text-lg font-extrabold">{inProgressCount}</p>
              </div>
              <div className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-black/35 backdrop-blur-md border border-white/15 flex items-center justify-between sm:block gap-2">
                <p className="text-[10px] uppercase tracking-wider text-amber-200/80 font-semibold">
                  {isSo ? 'Diyaar' : 'Ready'}
                </p>
                <p className="text-sm sm:text-lg font-extrabold text-emerald-300">{readyCount}</p>
              </div>
            </div>

            {!isTailor && isSubscriptionActive && (
              <button
                onClick={() => setShowNew(true)}
                className="hidden lg:inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950 text-sm font-extrabold shadow-lg cursor-pointer shrink-0 transition-all"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                {t('newOrder')}
              </button>
            )}
          </div>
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
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-emerald-700 font-bold text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Period Segmented Filter Bar + Search + Status Filter */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-2.5 sm:p-3.5 shadow-2xs space-y-2.5 sm:space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline text-xs sm:text-sm font-semibold text-slate-600 shrink-0">
              {isSo ? 'Muddada:' : 'Period:'}
            </span>
            <div className="grid grid-cols-5 sm:inline-flex items-center gap-0.5 bg-slate-100 p-1 rounded-xl w-full sm:w-auto">
              {periodOptions.map((opt) => {
                const active = periodFilter === opt.id;
                const shortLabel = {
                  today: isSo ? 'Maanta' : 'Today',
                  yesterday: isSo ? 'Shalay' : 'Yest.',
                  this_month: isSo ? 'Bishan' : 'Month',
                  last_month: isSo ? 'Hore' : 'Last',
                  all: isSo ? 'Dham.' : 'All',
                }[opt.id];
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPeriodFilter(opt.id)}
                    className={`px-1 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-[13px] font-semibold transition-all cursor-pointer truncate text-center ${
                      active
                        ? 'bg-white text-indigo-600 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className="sm:hidden">{shortLabel}</span>
                    <span className="hidden sm:inline">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isSo ? 'Raadi macmiil, lambar, dhar...' : 'Search customer, order #, garment...'}
                className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            {!isTailor && (
              <span className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600 whitespace-nowrap">
                {filteredOrders.length} {isSo ? 'dalab' : 'orders'}
                {totalUnpaidBalance > 0 && (
                  <span className="ml-1.5 text-rose-600">· {formatUSD(totalUnpaidBalance)}</span>
                )}
              </span>
            )}
          </div>
        </div>

        {/* Garment Visual Quick Filter + Status Pills */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="grid grid-cols-5 sm:flex sm:flex-wrap items-center gap-1 sm:gap-1.5">
            {garmentFilterOptions.map((g) => {
              const active = garmentFilter === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGarmentFilter(g.id)}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 p-1 sm:pl-1 sm:pr-3 sm:py-1 rounded-xl sm:rounded-full text-[10px] sm:text-xs font-semibold border transition-all cursor-pointer min-w-0 ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <img
                    src={g.img}
                    alt={g.label}
                    className="w-6 h-6 sm:w-5 sm:h-5 rounded-lg sm:rounded-full object-cover border border-white/50 shrink-0"
                  />
                  <span className="truncate w-full sm:w-auto text-center">{g.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-5 sm:flex sm:flex-wrap items-center gap-1 sm:gap-1.5 bg-slate-100 sm:bg-transparent p-1 sm:p-0 rounded-xl">
            {[
              { id: 'all', label: isSo ? 'Dhammaan Xaaladaha' : 'All Statuses', shortLabel: isSo ? 'Dham.' : 'All' },
              { id: 'pending', label: statusLabel('pending'), shortLabel: isSo ? 'Sug.' : 'Pend.' },
              { id: 'in_progress', label: statusLabel('in_progress'), shortLabel: isSo ? 'Socda' : 'Active' },
              { id: 'ready', label: statusLabel('ready'), shortLabel: isSo ? 'Diyaar' : 'Ready' },
              { id: 'delivered', label: statusLabel('delivered'), shortLabel: isSo ? 'Qaat.' : 'Done' },
            ].map((st) => {
              const active = statusFilter === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-1 sm:px-3 py-1.5 sm:py-1 rounded-lg sm:rounded-full text-[10.5px] sm:text-[11.5px] font-semibold transition-all cursor-pointer capitalize truncate text-center ${
                    active
                      ? 'bg-white sm:bg-indigo-600 text-indigo-600 sm:text-white shadow-2xs'
                      : 'text-slate-600 sm:bg-slate-100 hover:bg-slate-200/70'
                  }`}
                >
                  <span className="sm:hidden">{st.shortLabel}</span>
                  <span className="hidden sm:inline">{st.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Elevated Bespoke Order Cards */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-12 text-center space-y-2 shadow-xs">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
            <Scissors className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-700">
            {isSo ? 'Wax dalab ah lagama helin qaybtan.' : 'No orders found for this filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-5">
          {filteredOrders.map((o) => {
            const totalAmt = Number(o.total_price_usd) || 0;
            const paidAmt = Number(o.total_paid_usd) || 0;
            const paidPct = totalAmt > 0 ? Math.min(100, Math.round((paidAmt / totalAmt) * 100)) : 100;
            const headerPhoto = getGarmentStudioPhoto(o.garment_name_snapshot);

            return (
              <div
                key={o._id}
                className="group bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 hover:border-amber-400/70 shadow-2xs hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col justify-between min-w-0"
              >
                {/* Clean Full-Width Garment Photo Stage */}
                <div className="relative h-32 sm:h-44 w-full overflow-hidden bg-slate-100">
                  <img
                    src={o.fabric_image_snapshot || headerPhoto}
                    alt={o.garment_name_snapshot}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/30" />
                  <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${statusAccent(o.status)}`} />

                  {/* Order # Top-Left */}
                  <span className="absolute top-2.5 left-2.5 font-mono text-[9.5px] sm:text-[11px] font-bold text-white bg-slate-950/70 backdrop-blur-md px-2 py-0.5 rounded-lg whitespace-nowrap">
                    {o.order_number}
                  </span>

                  {/* Due Date Badge Top-Right */}
                  {(() => {
                    const dueBadge = getDueBadge(o);
                    if (!dueBadge) return null;
                    return (
                      <span
                        className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] sm:text-[10.5px] font-bold shadow-xs max-w-[55%] ${
                          dueBadge.urgent
                            ? 'bg-rose-500 text-white'
                            : 'bg-white/95 text-slate-800'
                        }`}
                      >
                        <CalendarClock className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                        <span className="truncate">{dueBadge.text.replace(/^Due:\s*|^Ballanta:\s*/i, '')}</span>
                      </span>
                    );
                  })()}

                  {/* Garment Title & Customer Overlaid Cleanly at Bottom of Photo */}
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 text-white">
                    <h3 className="font-extrabold text-xs sm:text-base leading-tight truncate drop-shadow-xs">
                      {o.garment_name_snapshot}
                    </h3>
                    <p className="text-[10.5px] sm:text-xs text-white/90 font-medium truncate mt-0.5 flex items-center gap-1">
                      <User className="w-3 h-3 shrink-0 text-amber-300" />
                      <span className="truncate">{o.customer_id?.name || '-'}</span>
                    </p>
                  </div>
                </div>

                {/* Clean Compact Card Body */}
                <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3">
                  {/* Fabric & Tailor 1-Line Info + Price */}
                  <div className="space-y-2 text-[10.5px] sm:text-xs">
                    <div className="flex items-center justify-between gap-2 text-slate-500">
                      <span className="truncate">
                        <strong className="text-slate-700">{o.fabric_name_snapshot || '-'}</strong>
                        <span className="hidden sm:inline text-slate-400">
                          {' '}
                          {o.is_cut_confirmed
                            ? `(${o.confirmed_used_meters} yd)`
                            : `(~${o.estimated_meters} yd)`}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700 shrink-0 truncate max-w-[45%]">
                        <Scissors className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{o.assigned_tailor_id?.name || '-'}</span>
                      </span>
                    </div>

                    {!isTailor && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-extrabold text-slate-900 text-xs sm:text-sm">
                            {formatUSD(o.total_price_usd)}
                          </span>
                          <span
                            className={`font-bold text-[10px] sm:text-xs truncate ${
                              o.remaining_balance_usd > 0 ? 'text-rose-600' : 'text-emerald-600'
                            }`}
                          >
                            {o.remaining_balance_usd > 0
                              ? `${isSo ? 'Haray:' : 'Bal:'} ${formatUSD(o.remaining_balance_usd)}`
                              : isSo
                              ? '✓ La Bixiyay'
                              : '✓ Paid'}
                          </span>
                        </div>
                        <div className="h-1 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              o.remaining_balance_usd > 0 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${paidPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Footer: Grace Window Untick + Status + WhatsApp + Actions */}
                  <div className="space-y-1.5 sm:space-y-2 pt-0.5">
                    {o.status === 'ready' &&
                      o.ready_notify_at &&
                      !o.ready_notified_at &&
                      new Date(o.ready_notify_at).getTime() > Date.now() && (
                        <div className="flex items-center justify-between gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl bg-amber-50 border border-amber-200/90 text-amber-900">
                          <span className="inline-flex items-center gap-1 text-[9.5px] sm:text-[11px] font-bold truncate">
                            <Clock className="w-3 h-3 text-amber-600 shrink-0" />
                            ~{Math.max(
                              1,
                              Math.ceil((new Date(o.ready_notify_at).getTime() - Date.now()) / 60000)
                            )}m
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUnmarkReady(o._id)}
                            className="inline-flex items-center gap-0.5 px-1.5 sm:px-2 py-0.5 rounded-lg bg-white border border-amber-300 text-rose-700 hover:bg-rose-50 text-[9.5px] sm:text-[11px] font-bold cursor-pointer transition-colors shrink-0"
                          >
                            <Undo2 className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            <span>{isSo ? 'Ka qaad' : 'Untick'}</span>
                          </button>
                        </div>
                      )}

                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <select
                        disabled={!isSubscriptionActive}
                        value={o.status}
                        onChange={(e) => handleStatusChange(o._id, e.target.value)}
                        className="text-[10.5px] sm:text-xs border border-slate-200 rounded-xl px-2 sm:px-3 py-1.5 sm:py-2 bg-slate-50 hover:bg-white font-semibold text-slate-800 flex-1 min-w-0 capitalize"
                      >
                        {['pending', 'assigned', 'in_progress', 'ready', 'delivered', 'on_hold'].map(
                          (st) => (
                            <option key={st} value={st}>
                              {statusLabel(st)}
                            </option>
                          )
                        )}
                      </select>

                      {!isTailor && o.customer_id?.phone && o.customer_id.phone !== 'N/A' && (
                        <button
                          type="button"
                          disabled={sendingWaId === o._id}
                          onClick={() => handleSendWhatsAppReady(o)}
                          title={isSo ? 'Dir Ogeysiis WhatsApp' : 'Send WhatsApp Alert'}
                          className="inline-flex items-center justify-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold hover:bg-emerald-100 disabled:opacity-50 cursor-pointer shrink-0 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{sendingWaId === o._id ? '...' : 'WhatsApp'}</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1 sm:gap-1.5">
                        <button
                          onClick={() => setViewMeas(o)}
                          title={isSo ? 'Cabbirrada' : 'Measurements'}
                          className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl border border-slate-200 text-[10.5px] sm:text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
                        >
                          <Ruler className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                          <span>{isSo ? 'Cabbir' : 'Meas'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handlePrintTicket(o)}
                          title={isSo ? 'Daabac Warqadda & Rasiidka' : 'Print Ticket & Receipt'}
                          className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl border border-slate-200 text-[10.5px] sm:text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
                        >
                          <Printer className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                          <span className="hidden sm:inline">{isSo ? 'Daabac' : 'Print'}</span>
                        </button>
                      </div>

                      {o.fabric_id && !o.is_cut_confirmed && isSubscriptionActive && (
                        <button
                          onClick={() => {
                            setCutTarget(o);
                            setCutMeters(String(o.estimated_meters));
                          }}
                          title={t('confirmCut')}
                          className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[10.5px] sm:text-xs font-bold hover:bg-amber-100 cursor-pointer transition-colors shrink-0"
                        >
                          <Scissors className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                          <span>{isSo ? 'Jar' : 'Cut'}</span>
                        </button>
                      )}

                      {o.is_cut_confirmed && (
                        <span
                          title={t('cutConfirmed')}
                          className="inline-flex items-center gap-1 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-lg sm:rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-700 text-[9.5px] sm:text-[11px] font-bold shrink-0"
                        >
                          <CheckCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                          <span className="hidden sm:inline">{isSo ? 'La jaray' : 'Cut'}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Order Modal */}
      {showNew && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 sm:p-4 z-50 backdrop-blur-xs">
          <form
            onSubmit={handleCreateOrder}
            className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto shadow-2xl"
          >
            <h3 className="font-bold text-base sm:text-lg text-slate-900">{t('newOrder')}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Typeable Customer Input with Autocomplete & Auto-Create */}
              <div className="relative">
                <input
                  required
                  placeholder={isSo ? 'Qor Magaca Macmiilka...' : 'Type Customer Name...'}
                  value={form.customer_name}
                  onFocus={() => setCustomerDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setCustomerDropdownOpen(false), 150)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      customer_id: '',
                      customer_name: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                {!form.customer_id && form.customer_name.trim() && (
                  <span className="absolute right-2.5 top-2.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                    {isSo ? 'Cusub' : 'New'}
                  </span>
                )}
                {customerDropdownOpen && (
                  <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-44 overflow-y-auto">
                    {customers
                      .filter((c) => {
                        const q = form.customer_name.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          c.name.toLowerCase().includes(q) ||
                          c.phone.toLowerCase().includes(q)
                        );
                      })
                      .map((c) => (
                        <button
                          key={c._id}
                          type="button"
                          onMouseDown={() => {
                            setForm({
                              ...form,
                              customer_id: c._id,
                              customer_name: c.name,
                              customer_phone: c.phone,
                            });
                            setCustomerDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 text-xs hover:bg-indigo-50 flex justify-between items-center cursor-pointer"
                        >
                          <span className="font-semibold text-slate-800">{c.name}</span>
                          <span className="text-slate-400">{c.phone}</span>
                        </button>
                      ))}
                  </div>
                )}
              </div>

              {!form.customer_id ? (
                <input
                  required
                  placeholder={isSo ? 'Telefoonka Macmiilka (Macmiil Cusub)' : 'Customer Phone (New Customer)'}
                  value={form.customer_phone}
                  onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              ) : (
                <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs flex items-center justify-between text-slate-600">
                  <span>
                    {isSo ? 'La doortay:' : 'Selected:'} {form.customer_phone}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, customer_id: '', customer_name: '', customer_phone: '' })
                    }
                    className="text-rose-600 font-semibold cursor-pointer"
                  >
                    {isSo ? 'Tirtir' : 'Clear'}
                  </button>
                </div>
              )}

              <select
                required
                value={form.garment_type_id}
                onChange={(e) => handleGarmentChange(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="">{isSo ? '-- Dooro Nooca Dharka --' : '-- Select Garment --'}</option>
                {garments.map((g) => (
                  <option key={g._id} value={g._id}>
                    {lang === 'so' ? g.name_so : g.name_en} ({g.default_consumption_meters} yd)
                  </option>
                ))}
              </select>

              <select
                value={form.fabric_id}
                onChange={(e) => setForm({ ...form, fabric_id: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="">
                  {isSo ? '-- Dooro Marada (Ikhtiyaari) --' : '-- Select Fabric (Optional) --'}
                </option>
                {fabrics.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.name} ({f.remaining_meters} yd {isSo ? 'haray' : 'left'})
                  </option>
                ))}
              </select>

              <div className="space-y-1.5">
                <input
                  type="number"
                  step="0.01"
                  placeholder={t('estimatedMeters')}
                  value={form.estimated_meters}
                  onChange={(e) => setForm({ ...form, estimated_meters: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-400 font-medium">
                    {isSo ? 'Qiyaas:' : 'Quick:'}
                  </span>
                  {[2, 2.5, 3].map((yd) => (
                    <button
                      key={yd}
                      type="button"
                      onClick={() => setForm({ ...form, estimated_meters: String(yd) })}
                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold border cursor-pointer transition-colors ${
                        Number(form.estimated_meters) === yd
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      {yd} yd
                    </button>
                  ))}
                </div>
              </div>

              <select
                value={form.assigned_tailor_id}
                onChange={(e) => setForm({ ...form, assigned_tailor_id: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="">
                  {isSo ? '-- U Xilsaar Harqaanle (Ikhtiyaari) --' : '-- Assign Tailor (Optional) --'}
                </option>
                {tailors.map((tl) => (
                  <option key={tl._id} value={tl._id}>
                    {tl.name}
                  </option>
                ))}
              </select>

              <input
                required
                type="number"
                step="0.01"
                placeholder={t('totalPrice')}
                value={form.total_price_usd}
                onChange={(e) => setForm({ ...form, total_price_usd: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />

              {isMonthlySalary ? (
                <input
                  disabled
                  value={isSo ? 'Shaqada: $0 (Mushahar Bileed)' : 'Labor: $0 (Monthly Salary Mode)'}
                  className="px-3 py-2 border border-slate-200 bg-slate-100 text-slate-500 rounded-lg text-sm cursor-not-allowed"
                  title="Shop is configured for Monthly Salary mode"
                />
              ) : (
                <input
                  type="number"
                  step="0.01"
                  placeholder={t('laborCost')}
                  value={form.labor_cost_usd}
                  onChange={(e) => setForm({ ...form, labor_cost_usd: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              )}

              <input
                type="number"
                step="0.01"
                placeholder={t('deposit')}
                value={form.deposit_usd}
                onChange={(e) => setForm({ ...form, deposit_usd: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                  {isSo ? 'Taariikhda Ballanta Dharka (Delivery Date)' : 'Delivery / Pickup Date'}{' '}
                  <span className="text-rose-600 font-bold">*</span>
                </label>
                <input
                  required
                  type="date"
                  value={form.expected_completion_date}
                  onChange={(e) => setForm({ ...form, expected_completion_date: e.target.value })}
                  className="w-full px-3 py-1.5 border border-amber-300 bg-amber-50/40 rounded-lg text-sm font-medium focus:bg-white focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">
                  {isSo ? 'Taariikhda Baaqiga Deynta (haddii uu jiro)' : 'Debt Due Date (if balance remains)'}
                </label>
                <input
                  type="date"
                  value={form.debt_due_date}
                  onChange={(e) => setForm({ ...form, debt_due_date: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            {/* Show ONLY the selected garment's design preview with the selected fabric's real image */}
            {selectedGarment && (
              <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <GarmentAvatar
                  garment={selectedGarment}
                  fabricImage={selectedFabric?.image_url}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900">
                    {lang === 'so'
                      ? selectedGarment.name_so || selectedGarment.name_en
                      : selectedGarment.name_en}
                    {selectedFabric ? ` — ${selectedFabric.name}` : ''}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {selectedGarment.default_consumption_meters} yd ·{' '}
                    {formatUSD(selectedGarment.default_price_usd)}
                    {selectedFabric && !selectedFabric.image_url && (
                      <span className="ml-1.5 text-[11px] text-amber-600">
                        ({isSo ? 'maradan sawir ma leh' : 'no fabric photo'})
                      </span>
                    )}
                  </div>
                </div>
                {selectedFabric?.image_url && (
                  <img
                    src={selectedFabric.image_url}
                    alt={selectedFabric.name}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                    title={selectedFabric.name}
                  />
                )}
              </div>
            )}

            {selectedGarment?.measurement_fields?.length > 0 && (
              <div className="p-3 bg-slate-50 rounded-lg space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-700">{t('measurements')}</p>
                  {measAutoFilled && (
                    <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                      {isSo ? '✓ Cabbirkii hore waa la soo buuxiyay' : '✓ Previous measurements loaded'}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {selectedGarment.measurement_fields.map((mf) => (
                    <input
                      key={mf.key}
                      type="number"
                      step="0.1"
                      placeholder={lang === 'so' ? mf.label_so : mf.label_en}
                      value={form.measurement_values[mf.key] || ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          measurement_values: {
                            ...form.measurement_values,
                            [mf.key]: Number(e.target.value),
                          },
                        })
                      }
                      className="px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white"
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNew(false)}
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

      {/* Confirm Cut Modal */}
      {cutTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleConfirmCut} className="bg-white rounded-xl max-w-sm w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-slate-900">
              {t('confirmCut')} — {cutTarget.order_number}
            </h3>
            <p className="text-xs text-slate-500">
              {t('fabric')}: <strong>{cutTarget.fabric_name_snapshot}</strong>.{' '}
              {isSo ? 'Hagaaji yaardiyada dhabta ah ee la jaray haddii loo baahdo:' : 'Adjust actual yards cut if needed:'}
            </p>
            <input
              required
              type="number"
              step="0.01"
              value={cutMeters}
              onChange={(e) => setCutMeters(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCutTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium cursor-pointer"
              >
                {t('confirmCut')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Measurement Snapshot Modal */}
      {viewMeas && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-sm w-full p-6 space-y-3">
            <h3 className="font-bold text-base text-slate-900">
              {t('measurements')} — {viewMeas.order_number}
            </h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {Object.entries(viewMeas.measurement_snapshot || {}).map(([k, v]) => (
                <div key={k} className="p-2 bg-slate-50 rounded flex justify-between">
                  <span className="capitalize text-slate-600">{k}</span>
                  <strong>{v} cm</strong>
                </div>
              ))}
              {Object.keys(viewMeas.measurement_snapshot || {}).length === 0 && (
                <p className="col-span-2 text-xs text-slate-400">
                  {isSo ? 'Cabbir lama diiwaangelin.' : 'No measurements recorded.'}
                </p>
              )}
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

