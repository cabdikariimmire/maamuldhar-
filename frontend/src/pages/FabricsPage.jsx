import React, { useEffect, useState } from 'react';
import { apiFetch, formatUSD } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { GarmentMockupStage } from '../components/GarmentAvatar';
import CameraCaptureModal from '../components/CameraCaptureModal';
import {
  Plus,
  ShoppingBag,
  History,
  AlertTriangle,
  Pencil,
  PackagePlus,
  Archive,
  ArchiveRestore,
  Trash2,
  Upload,
  Camera,
  Search,
  Building2,
  X,
  Check,
  ArrowUpRight,
  Layers,
  ArrowLeft,
  ChevronRight,
  Ruler,
  Wallet,
} from 'lucide-react';

function compressImageToDataUrl(file, maxWidth = 700, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function resolveFabricCategory(fabric) {
  const valid = ['shirt', 'trousers', 'suit', 'khamiis'];
  if (fabric?.category && valid.includes(fabric.category)) return fabric.category;
  const text = String(fabric?.name || '').toLowerCase();
  if (/khamiis|qamiis|thobe|thawb|jalabiya/.test(text)) return 'khamiis';
  if (/suit|suud|jacket|blazer|koodh/.test(text)) return 'suit';
  if (/trouser|surwaal|pant|chino|slacks/.test(text)) return 'trousers';
  if (/shirt|shaati|shati|polo/.test(text)) return 'shirt';
  return 'other';
}

export default function FabricsPage() {
  const { branches, selectedBranchId, isSubscriptionActive, lang, t } = useAuth();
  const isSo = lang === 'so';

  const [fabrics, setFabrics] = useState([]);
  const [movements, setMovements] = useState([]);
  const [customers, setCustomers] = useState([]);

  const [tab, setTab] = useState('list'); // 'list' | 'low' | 'archived' | 'history'
  const [categoryFilter, setCategoryFilter] = useState('all'); // 'all' | 'shirt' | 'trousers' | 'suit' | 'khamiis'
  const [searchQuery, setSearchQuery] = useState('');

  // Minimalist E-Commerce Slide-Over Detail Drawer
  const [selectedFabricId, setSelectedFabricId] = useState(null);

  const [showAdd, setShowAdd] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [restockTarget, setRestockTarget] = useState(null);
  const [sellTarget, setSellTarget] = useState(null);
  const [cameraTarget, setCameraTarget] = useState(null); // 'add' | 'edit' | null
  const [error, setError] = useState('');
  const canUseLiveCamera =
    typeof window !== 'undefined' &&
    Boolean(window.isSecureContext && navigator.mediaDevices?.getUserMedia);

  const [form, setForm] = useState({
    branch_id: '',
    name: '',
    category: 'shirt',
    image_url: '',
    total_meters_received: '',
    total_purchase_cost_usd: '',
    total_selling_value_usd: '',
  });

  const [editForm, setEditForm] = useState({
    name: '',
    category: 'other',
    image_url: '',
    low_stock_threshold: '',
    total_purchase_cost_usd: '',
    total_selling_value_usd: '',
  });

  const [restockForm, setRestockForm] = useState({
    added_meters: '',
    purchase_cost_usd: '',
    selling_value_usd: '',
    reason: '',
  });

  const [saleForm, setSaleForm] = useState({
    customer_id: '',
    meters_sold: '',
    price_per_meter_usd: '',
    amount_paid_usd: '',
    debt_due_date: '',
    payment_method: 'cash',
  });

  const loadData = async () => {
    const params = new URLSearchParams();
    if (selectedBranchId) params.set('branch_id', selectedBranchId);
    if (tab === 'archived') params.set('archived', 'only');
    const qs = params.toString() ? `?${params.toString()}` : '';
    const movQs = selectedBranchId ? `?branch_id=${selectedBranchId}` : '';

    const [fList, mList, cList] = await Promise.all([
      apiFetch(`/fabrics${qs}`),
      apiFetch(`/fabrics/movements/all${movQs}`),
      apiFetch('/customers'),
    ]);
    setFabrics(fList);
    setMovements(mList);
    setCustomers(cList);
  };

  useEffect(() => {
    loadData();
  }, [selectedBranchId, tab]);

  const selectedFabric = fabrics.find((f) => f._id === selectedFabricId) || null;

  const m = Number(form.total_meters_received) || 0;
  const c = Number(form.total_purchase_cost_usd) || 0;
  const s = Number(form.total_selling_value_usd) || 0;
  const previewCostPerM = m > 0 ? c / m : 0;
  const previewSellPerM = m > 0 ? s / m : 0;
  const previewProfitPerM = previewSellPerM - previewCostPerM;

  const handleImagePick = async (e, setter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setter((prev) => ({ ...prev, image_url: dataUrl }));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddFabric = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/fabrics', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          branch_id: form.branch_id || selectedBranchId || branches[0]?._id,
          total_meters_received: Number(form.total_meters_received),
          total_purchase_cost_usd: Number(form.total_purchase_cost_usd),
          total_selling_value_usd: Number(form.total_selling_value_usd),
        }),
      });
      setShowAdd(false);
      setForm({
        branch_id: '',
        name: '',
        category: 'shirt',
        image_url: '',
        total_meters_received: '',
        total_purchase_cost_usd: '',
        total_selling_value_usd: '',
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const openEdit = (f) => {
    setEditTarget(f);
    setEditForm({
      name: f.name,
      category: resolveFabricCategory(f),
      image_url: f.image_url || '',
      low_stock_threshold: String(f.low_stock_threshold),
      total_purchase_cost_usd: String(f.total_purchase_cost_usd),
      total_selling_value_usd: String(f.total_selling_value_usd),
    });
  };

  const handleEditFabric = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/fabrics/${editTarget._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editForm.name,
          category: editForm.category,
          image_url: editForm.image_url,
          low_stock_threshold: Number(editForm.low_stock_threshold),
          total_purchase_cost_usd: Number(editForm.total_purchase_cost_usd),
          total_selling_value_usd: Number(editForm.total_selling_value_usd),
        }),
      });
      setEditTarget(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRestock = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/fabrics/${restockTarget._id}/restock`, {
        method: 'POST',
        body: JSON.stringify({
          added_meters: Number(restockForm.added_meters),
          purchase_cost_usd: Number(restockForm.purchase_cost_usd || 0),
          selling_value_usd: Number(restockForm.selling_value_usd || 0),
          reason: restockForm.reason || 'Restocked fabric',
        }),
      });
      setRestockTarget(null);
      setRestockForm({ added_meters: '', purchase_cost_usd: '', selling_value_usd: '', reason: '' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleArchiveToggle = async (f) => {
    setError('');
    try {
      await apiFetch(`/fabrics/${f._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !f.is_active }),
      });
      if (selectedFabricId === f._id) setSelectedFabricId(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (f) => {
    const msg = isSo
      ? `Ma hubtaa inaad tirtirto marada "${f.name}"?`
      : `Delete fabric "${f.name}" permanently?`;
    if (!window.confirm(msg)) return;
    setError('');
    try {
      await apiFetch(`/fabrics/${f._id}`, { method: 'DELETE' });
      if (selectedFabricId === f._id) setSelectedFabricId(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDirectSale = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const totalSale =
        (Number(saleForm.meters_sold) || 0) * (Number(saleForm.price_per_meter_usd) || 0);
      await apiFetch('/fabric-sales', {
        method: 'POST',
        body: JSON.stringify({
          fabric_id: sellTarget._id,
          customer_id: saleForm.customer_id || undefined,
          meters_sold: Number(saleForm.meters_sold),
          price_per_meter_usd: Number(saleForm.price_per_meter_usd),
          amount_paid_usd:
            saleForm.amount_paid_usd === '' ? totalSale : Number(saleForm.amount_paid_usd),
          debt_due_date: saleForm.debt_due_date || undefined,
          payment_method: saleForm.payment_method,
        }),
      });
      setSellTarget(null);
      setSaleForm({
        customer_id: '',
        meters_sold: '',
        price_per_meter_usd: '',
        amount_paid_usd: '',
        debt_due_date: '',
        payment_method: 'cash',
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  // Clean Category Definitions (All + 4 Tailoring Categories)
  const categories = [
    {
      id: 'shirt',
      title: isSo ? 'Shaati' : 'Shirts',
      subtitle: isSo ? 'Marada Shaatiga' : 'Shirt Fabrics',
      img: '/images/tailor/garment-shirt.jpg',
      fallback: '/images/tailor/garment-shirt.jpg',
    },
    {
      id: 'trousers',
      title: isSo ? 'Surwaal' : 'Trousers',
      subtitle: isSo ? 'Marada Surwaalka' : 'Trouser Fabrics',
      img: '/images/tailor/garment-trousers.jpg',
      fallback: '/images/tailor/garment-trousers.jpg',
    },
    {
      id: 'suit',
      title: isSo ? 'Suud' : 'Suits',
      subtitle: isSo ? 'Marada Suudka' : 'Suit Fabrics',
      img: '/images/tailor/garment-suit.jpg',
      fallback: '/images/tailor/fabrics-rolls.jpg',
    },
    {
      id: 'khamiis',
      title: isSo ? 'Qamiis' : 'Khamiis',
      subtitle: isSo ? 'Marada Qamiiska' : 'Khamiis Fabrics',
      img: '/images/tailor/garment-khamiis.jpg',
      fallback: '/images/tailor/garment-khamiis-cream.jpg',
    },
  ];

  const categoryLabel = (catId) => {
    const found = categories.find((x) => x.id === catId);
    if (found) return found.title;
    return isSo ? 'Maro Kale' : 'Other';
  };

  const getDefaultPhotoForCategory = (catId, idx = 0) => {
    const found = categories.find((x) => x.id === catId);
    if (found) return found.fallback;
    const fallbacks = [
      '/images/tailor/fabrics-rolls.jpg',
      '/images/tailor/fabrics-shelves.jpg',
      '/images/tailor/fabrics-swatches.jpg',
    ];
    return fallbacks[idx % fallbacks.length];
  };

  const studioSwatchPresets = [
    { label: isSo ? 'Shaati Xariiq' : 'Striped Shirt', url: '/images/tailor/garment-shirt.jpg' },
    { label: isSo ? 'Shaatiga Midab' : 'Shirt Grid', url: '/images/tailor/orders-hero.jpg' },
    { label: isSo ? 'Surwaal 1' : 'Trousers 1', url: '/images/tailor/garment-trousers.jpg' },
    { label: isSo ? 'Surwaal 2' : 'Trousers 2', url: '/images/tailor/garment-trousers-2.jpg' },
    { label: isSo ? 'Suud & Taay' : 'Suit & Ties', url: '/images/tailor/garment-suit.jpg' },
    { label: isSo ? 'Qamiis Cad' : 'White Khamiis', url: '/images/tailor/garment-khamiis.jpg' },
    { label: isSo ? 'Qamiis Cream' : 'Cream Khamiis', url: '/images/tailor/garment-khamiis-cream.jpg' },
    { label: isSo ? 'Dufcad' : 'Luxury Rolls', url: '/images/tailor/fabrics-rolls.jpg' },
    { label: isSo ? 'Shelves' : 'Boutique Shelves', url: '/images/tailor/fabrics-shelves.jpg' },
    { label: isSo ? 'Swatches' : 'Swatch Book', url: '/images/tailor/fabrics-swatches.jpg' },
  ];

  const totalYardsInStock = fabrics.reduce((sum, f) => sum + Number(f.remaining_meters || 0), 0);
  const lowStockCount = fabrics.filter((f) => f.is_low_stock || f.remaining_meters <= 0).length;
  const totalSellValue = fabrics.reduce(
    (sum, f) => sum + Number(f.remaining_meters || 0) * Number(f.selling_price_per_meter_usd || 0),
    0
  );

  const visibleFabrics = fabrics.filter((f) => {
    if (tab === 'low' && !(f.is_low_stock || f.remaining_meters <= 0)) return false;
    if (categoryFilter !== 'all' && resolveFabricCategory(f) !== categoryFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      f.name?.toLowerCase().includes(q) ||
      f.branch_id?.name?.toLowerCase().includes(q)
    );
  });

  const drawerMovements = selectedFabric
    ? movements.filter(
        (mv) =>
          (mv.fabric_id?._id || mv.fabric_id) === selectedFabric._id
      ).slice(0, 6)
    : [];

  return (
    <div className="space-y-6 rise-in">
      {selectedFabric ? (
        /* ================= FULL-PAGE FABRIC DETAIL (like Customer Profile) ================= */
        (() => {
          const cat = resolveFabricCategory(selectedFabric);
          const totalRec = Number(selectedFabric.total_meters_received) || 0;
          const rem = Number(selectedFabric.remaining_meters) || 0;
          const pct = totalRec > 0 ? Math.min(100, Math.max(0, Math.round((rem / totalRec) * 100))) : 0;
          const isOut = rem <= 0;
          const isLow = !isOut && selectedFabric.is_low_stock;
          const stockVal = rem * Number(selectedFabric.selling_price_per_meter_usd || 0);
          const estGarments = Math.floor(rem / (cat === 'suit' || cat === 'khamiis' ? 3 : 2));

          return (
            <div className="space-y-5">
              {/* Breadcrumb / Back */}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedFabricId(null)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-semibold shadow-2xs cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  {isSo ? 'Ku noqo Maradaha' : 'Back to Fabrics'}
                </button>
                <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400">
                  <span>{isSo ? 'Maradaha' : 'Fabrics'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span>{categoryLabel(cat)}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span className="text-slate-700 font-semibold truncate max-w-[180px]">{selectedFabric.name}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                {/* Left: Big product image */}
                <div className="lg:col-span-2 space-y-3">
                  <div className="relative aspect-[4/5] rounded-3xl overflow-hidden border border-slate-200 bg-white shadow-xs">
                    <GarmentMockupStage
                      category={cat}
                      name={selectedFabric.name}
                      fabricImage={selectedFabric.image_url}
                    />
                    <span
                      className={`absolute top-4 left-4 px-3 py-1 rounded-full text-[11px] font-extrabold shadow-xs ${
                        isOut
                          ? 'bg-rose-500 text-white'
                          : isLow
                          ? 'bg-amber-400 text-amber-950'
                          : 'bg-emerald-500 text-white'
                      }`}
                    >
                      {isOut
                        ? isSo
                          ? 'Dhammaaday'
                          : 'Out of stock'
                        : isLow
                        ? isSo
                          ? 'Kayd yar'
                          : 'Low stock'
                        : isSo
                        ? 'Kayd ku jira'
                        : 'In stock'}
                    </span>
                  </div>
                  {selectedFabric.image_url && (
                    <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-white border border-slate-200">
                      <img
                        src={selectedFabric.image_url}
                        alt={selectedFabric.name}
                        className="w-14 h-14 rounded-xl object-cover border border-slate-200"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800">
                          {isSo ? 'Sawirka asalka marada' : 'Original fabric swatch'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {isSo ? 'Naqshaddan ayaa lagu xiray dharka' : 'Pattern applied to the garment preview'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right: Info */}
                <div className="lg:col-span-3 space-y-4">
                  <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                        {categoryLabel(cat)}
                      </span>
                      {selectedFabric.branch_id?.name && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                          <Building2 className="w-3 h-3" />
                          {selectedFabric.branch_id.name}
                        </span>
                      )}
                      {!selectedFabric.is_active && (
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[11px] font-bold">
                          {isSo ? 'Keydsan' : 'Archived'}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
                        {selectedFabric.name}
                      </h2>
                      <div className="text-right">
                        <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                          {formatUSD(selectedFabric.selling_price_per_meter_usd)}
                          <span className="text-sm font-semibold text-slate-400"> / yd</span>
                        </p>
                      </div>
                    </div>

                    {/* Stock */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2.5">
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                            {isSo ? 'Yaardiyada Haray' : 'Remaining Stock'}
                          </p>
                          <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                            {rem}{' '}
                            <span className="text-sm font-semibold text-slate-400">/ {totalRec} yd</span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] text-slate-400 font-semibold">
                            {isSo ? 'Qiyaas dhar' : 'Approx. garments'}
                          </p>
                          <p className="text-base font-extrabold text-slate-800">~{estGarments}</p>
                        </div>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isOut ? 'bg-rose-500' : isLow ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {pct}% {isSo ? 'ayaa haray' : 'remaining'}
                      </p>
                    </div>

                    {/* Metrics */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {[
                        { label: isSo ? 'Kharash / yd' : 'Cost / yd', value: formatUSD(selectedFabric.cost_per_meter_usd), tone: 'text-slate-800' },
                        { label: isSo ? 'Iib / yd' : 'Sell / yd', value: formatUSD(selectedFabric.selling_price_per_meter_usd), tone: 'text-slate-900' },
                        { label: isSo ? 'Faa’iido / yd' : 'Profit / yd', value: formatUSD(selectedFabric.expected_profit_per_meter_usd), tone: 'text-emerald-700' },
                        { label: isSo ? 'Qiimaha Kaydka' : 'Stock Value', value: formatUSD(stockVal), tone: 'text-amber-700' },
                      ].map((mt) => (
                        <div key={mt.label} className="p-3 rounded-2xl border border-slate-200/80 bg-white">
                          <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">{mt.label}</p>
                          <p className={`text-base font-extrabold mt-1 ${mt.tone}`}>{mt.value}</p>
                        </div>
                      ))}
                    </div>

                    {/* Actions */}
                    {isSubscriptionActive && (
                      <div className="space-y-2.5 pt-1">
                        <div className="grid grid-cols-2 gap-2.5">
                          {selectedFabric.is_active && (
                            <button
                              onClick={() => {
                                setSellTarget(selectedFabric);
                                setSaleForm({
                                  customer_id: '',
                                  meters_sold: '',
                                  price_per_meter_usd: String(selectedFabric.selling_price_per_meter_usd),
                                  amount_paid_usd: '',
                                  debt_due_date: '',
                                  payment_method: 'cash',
                                });
                              }}
                              disabled={isOut}
                              className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-sm disabled:opacity-40 cursor-pointer"
                            >
                              <ShoppingBag className="w-4 h-4" />
                              {t('directSale')}
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setRestockTarget(selectedFabric);
                              setRestockForm({ added_meters: '', purchase_cost_usd: '', selling_value_usd: '', reason: '' });
                            }}
                            className={`inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold shadow-sm cursor-pointer ${
                              !selectedFabric.is_active ? 'col-span-2' : ''
                            }`}
                          >
                            <PackagePlus className="w-4 h-4" />
                            {isSo ? 'Ku Kordhi Kaydka' : 'Restock'}
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            onClick={() => openEdit(selectedFabric)}
                            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            {isSo ? 'Beddel' : 'Edit'}
                          </button>
                          <button
                            onClick={() => handleArchiveToggle(selectedFabric)}
                            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                          >
                            {selectedFabric.is_active ? <Archive className="w-3.5 h-3.5" /> : <ArchiveRestore className="w-3.5 h-3.5" />}
                            {selectedFabric.is_active ? (isSo ? 'Keydi' : 'Archive') : isSo ? 'Soo celi' : 'Restore'}
                          </button>
                          <button
                            onClick={() => handleDelete(selectedFabric)}
                            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {isSo ? 'Tirtir' : 'Delete'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Recent Activity */}
                  <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5" />
                      {isSo ? 'Dhaqdhaqaaqa Kaydka' : 'Stock Activity'}
                    </h4>
                    {drawerMovements.length === 0 ? (
                      <p className="text-xs text-slate-400 py-3 text-center">{t('noData')}</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {drawerMovements.map((mv) => (
                          <div key={mv._id} className="flex items-center justify-between text-xs py-2.5">
                            <div>
                              <p className="font-semibold text-slate-700 capitalize">
                                {mv.movement_type.replace('_', ' ')}
                              </p>
                              <p className="text-[10.5px] text-slate-400">
                                {new Date(mv.created_at).toLocaleDateString()} · {mv.performed_by?.name}
                              </p>
                            </div>
                            <span className={`font-extrabold ${mv.meters_delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {mv.meters_delta >= 0 ? `+${mv.meters_delta}` : mv.meters_delta} yd
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()
      ) : (
        <>
          {/* ================= HEADER ================= */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                {isSo ? 'Maradaha & Kaydka' : 'Fabrics & Inventory'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {isSo
                  ? 'Guji maro kasta si aad u aragto faahfaahinta buuxda, iibka iyo kaydka.'
                  : 'Tap any fabric to see full details, sell by yard, or restock.'}
              </p>
            </div>
            <div className="flex items-center gap-2.5 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isSo ? 'Raadi maro...' : 'Search fabrics...'}
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-2xl shadow-2xs"
                />
              </div>
              {isSubscriptionActive && (
                <button
                  onClick={() => {
                    setForm((prev) => ({ ...prev, category: categoryFilter !== 'all' ? categoryFilter : 'shirt' }));
                    setShowAdd(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-bold shadow-sm cursor-pointer shrink-0 transition-all"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  {t('registerFabric')}
                </button>
              )}
            </div>
          </div>

          {/* ================= KPI STRIP ================= */}
          <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
            {[
              { label: isSo ? 'Maradaha' : 'Fabric Rolls', shortLabel: isSo ? 'Maro' : 'Rolls', value: fabrics.length, icon: Layers, tone: 'bg-slate-100 text-slate-700' },
              { label: isSo ? 'Yaardiyada Kaydka' : 'Yards in Stock', shortLabel: isSo ? 'Yaardi' : 'Yards', value: `${Number(totalYardsInStock.toFixed(1))} yd`, icon: Ruler, tone: 'bg-amber-50 text-amber-700' },
              { label: isSo ? 'Qiimaha Kaydka' : 'Stock Value', shortLabel: isSo ? 'Qiimaha' : 'Value', value: formatUSD(totalSellValue), icon: Wallet, tone: 'bg-emerald-50 text-emerald-700' },
              { label: isSo ? 'Kayd Yar' : 'Low Stock', shortLabel: isSo ? 'Yar' : 'Low', value: lowStockCount, icon: AlertTriangle, tone: 'bg-rose-50 text-rose-600', onClick: () => setTab('low') },
            ].map((k) => {
              const Icon = k.icon;
              return (
                <button
                  key={k.label}
                  type="button"
                  onClick={k.onClick}
                  className={`flex flex-col sm:flex-row items-center sm:items-center gap-1 sm:gap-3 p-2 sm:p-3.5 rounded-xl sm:rounded-2xl bg-white border border-slate-200/90 shadow-2xs text-center sm:text-left min-w-0 ${
                    k.onClick ? 'hover:border-rose-200 cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <span className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 ${k.tone}`}>
                    <Icon className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                  </span>
                  <div className="min-w-0 w-full">
                    <p className="text-[9.5px] sm:text-[11px] font-semibold text-slate-400 truncate">
                      <span className="sm:hidden">{k.shortLabel}</span>
                      <span className="hidden sm:inline">{k.label}</span>
                    </p>
                    <p className="text-[11px] sm:text-lg font-extrabold text-slate-900 leading-tight truncate">{k.value}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* ================= TOOLBAR: Category pills + Status tabs ================= */}
          <div className="flex flex-col gap-2.5 sm:gap-3 bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 p-2 sm:p-4 shadow-2xs">
            {tab !== 'history' ? (
              <div className="grid grid-cols-5 gap-1 sm:gap-2">
                {[
                  { id: 'all', title: isSo ? 'Dhammaan' : 'All', img: '/images/tailor/fabrics-swatches.jpg', count: fabrics.length },
                  ...categories.map((cat) => ({
                    id: cat.id,
                    title: cat.title,
                    img: cat.img,
                    count: fabrics.filter((f) => resolveFabricCategory(f) === cat.id).length,
                  })),
                ].map((cat) => {
                  const active = categoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`relative flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-2 p-1.5 sm:p-1 sm:pr-3 rounded-xl sm:rounded-2xl border text-[10px] sm:text-xs font-semibold min-w-0 transition-all cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <img src={cat.img} alt="" className="w-7 h-7 rounded-lg sm:rounded-xl object-cover object-top shrink-0" />
                      <span className="truncate w-full sm:w-auto text-center sm:text-left">{cat.title}</span>
                      <span
                        className={`hidden sm:inline-block px-1.5 rounded-full text-[10px] font-bold ${
                          active ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div />
            )}

            <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-2xl">
              {[
                { id: 'list', label: isSo ? 'Kaydka' : 'In Stock' },
                { id: 'low', label: isSo ? 'Kayd Yar' : 'Low Stock', badge: lowStockCount },
                { id: 'archived', label: isSo ? 'Keydsan' : 'Archived' },
                { id: 'history', label: t('stockHistory'), icon: History },
              ].map((item) => {
                const active = tab === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex items-center justify-center gap-1 px-1.5 sm:px-3 py-2 rounded-xl text-[11px] sm:text-xs font-semibold min-w-0 transition-all cursor-pointer ${
                      active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {Icon && <Icon className="w-3.5 h-3.5 shrink-0 hidden sm:block" />}
                    <span className="truncate">{item.label}</span>
                    {item.badge > 0 && (
                      <span className="px-1.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">{item.badge}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-sm font-medium">
              {error}
            </div>
          )}

          {/* ================= SHOP GRID ================= */}
          {tab !== 'history' ? (
            visibleFabrics.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-3 shadow-2xs">
                <img
                  src="/images/tailor/fabrics-swatches.jpg"
                  alt=""
                  className="w-20 h-20 mx-auto rounded-2xl object-cover border border-slate-200"
                />
                <p className="text-sm font-bold text-slate-700">
                  {tab === 'archived'
                    ? isSo
                      ? 'Wax maro ah oo keydsan ma jiraan'
                      : 'No archived fabrics found'
                    : isSo
                    ? 'Maro lagama helin qaybtan — ku dar maro cusub!'
                    : 'No fabrics in this category yet'}
                </p>
                {isSubscriptionActive && tab === 'list' && (
                  <button
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({ ...prev, category: categoryFilter !== 'all' ? categoryFilter : 'shirt' }));
                      setShowAdd(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t('registerFabric')}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-3 gap-y-5 sm:gap-5">
                {visibleFabrics.map((f) => {
                  const cat = resolveFabricCategory(f);
                  const rem = Number(f.remaining_meters) || 0;
                  const totalRec = Number(f.total_meters_received) || 0;
                  const pct = totalRec > 0 ? Math.min(100, Math.max(0, Math.round((rem / totalRec) * 100))) : 0;
                  const isOut = rem <= 0;
                  const isLow = !isOut && f.is_low_stock;

                  return (
                    <button
                      key={f._id}
                      type="button"
                      onClick={() => {
                        setSelectedFabricId(f._id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="group text-left cursor-pointer flex flex-col"
                    >
                      <div className="relative aspect-square sm:aspect-[4/5] w-full rounded-2xl sm:rounded-3xl overflow-hidden bg-white border border-slate-200/90 shadow-2xs group-hover:shadow-xl group-hover:-translate-y-0.5 transition-all duration-300">
                        <GarmentMockupStage category={cat} name={f.name} fabricImage={f.image_url} />

                        <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-sm text-slate-700 text-[10px] font-bold shadow-2xs">
                          {categoryLabel(cat)}
                        </span>

                        {(isOut || isLow) && (
                          <span
                            className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shadow-xs ${
                              isOut ? 'bg-rose-500 text-white' : 'bg-amber-400 text-amber-950'
                            }`}
                          >
                            {isOut ? (isSo ? 'Dhammaaday' : 'Sold out') : isSo ? 'Kayd yar' : 'Low'}
                          </span>
                        )}

                        <span className="absolute bottom-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-slate-900 text-[11px] font-bold shadow-md opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 whitespace-nowrap">
                          {isSo ? 'Eeg Faahfaahinta' : 'View Details'}
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </div>

                      <div className="pt-3 px-1 space-y-1.5">
                        <h3 className="font-bold text-slate-900 text-[13px] sm:text-sm leading-snug line-clamp-1">{f.name}</h3>
                        <p className="text-sm font-extrabold text-amber-700">
                          {formatUSD(f.selling_price_per_meter_usd)}
                          <span className="text-[10px] font-medium text-slate-400"> / yd</span>
                        </p>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${isOut ? 'bg-rose-500' : isLow ? 'bg-amber-500' : 'bg-emerald-500'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                            {rem} / {totalRec} yd
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )
          ) : (
            /* Stock History Tab */
            <>
              <div className="md:hidden space-y-2.5">
                {movements.map((mv) => (
                  <div key={mv._id} className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-1.5 shadow-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{mv.fabric_id?.name}</p>
                        <p className="text-[11px] uppercase font-semibold text-slate-400">
                          {mv.movement_type.replace('_', ' ')} · {mv.performed_by?.name}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className={`text-sm font-extrabold ${mv.meters_delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {mv.meters_delta >= 0 ? `+${mv.meters_delta}` : mv.meters_delta} yd
                        </span>
                        <p className="text-[11px] text-slate-500">
                          {isSo ? 'Kaydka:' : 'Stock:'} {mv.new_stock} yd
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-400">{new Date(mv.created_at).toLocaleString()}</p>
                  </div>
                ))}
                {movements.length === 0 && (
                  <div className="bg-white rounded-2xl border border-slate-200 px-5 py-8 text-center text-slate-400 text-sm">
                    {t('noData')}
                  </div>
                )}
              </div>

              <div className="hidden md:block bg-white rounded-3xl border border-slate-200 overflow-x-auto shadow-2xs">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                    <tr>
                      <th className="px-5 py-3.5">{t('date')}</th>
                      <th className="px-5 py-3.5">{t('fabric')}</th>
                      <th className="px-5 py-3.5">{isSo ? 'Nooca' : 'Type'}</th>
                      <th className="px-5 py-3.5">{isSo ? 'Isbeddelka' : 'Change'}</th>
                      <th className="px-5 py-3.5">{isSo ? 'Kaydka Cusub' : 'New Stock'}</th>
                      <th className="px-5 py-3.5">{isSo ? 'Sameeyey' : 'By'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {movements.map((mv) => (
                      <tr key={mv._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 text-xs text-slate-500">{new Date(mv.created_at).toLocaleString()}</td>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">{mv.fabric_id?.name}</td>
                        <td className="px-5 py-3.5 text-xs uppercase text-slate-500">{mv.movement_type.replace('_', ' ')}</td>
                        <td className={`px-5 py-3.5 font-bold ${mv.meters_delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {mv.meters_delta >= 0 ? `+${mv.meters_delta}` : mv.meters_delta} yd
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-slate-800">{mv.new_stock} yd</td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">{mv.performed_by?.name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      {/* Register Fabric Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/45 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleAddFabric}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="font-bold text-lg text-slate-900">{t('registerFabric')}</h3>
            {branches.length > 1 && !selectedBranchId && (
              <select
                value={form.branch_id || branches[0]?._id}
                onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}

            {/* Category Selector */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                {isSo ? 'Qaybta Marada' : 'Fabric Category'}
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, category: cat.id }))}
                    className={`py-2 px-1.5 rounded-xl text-[11px] font-bold border cursor-pointer transition-all ${
                      form.category === cat.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {cat.id === 'shirt'
                      ? isSo ? 'Shaati' : 'Shirt'
                      : cat.id === 'trousers'
                      ? isSo ? 'Surwaal' : 'Trousers'
                      : cat.id === 'suit'
                      ? isSo ? 'Suud' : 'Suit'
                      : isSo ? 'Qamiis' : 'Khamiis'}
                  </button>
                ))}
              </div>
            </div>

            <input
              required
              placeholder={t('fabricName')}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />

            {/* Image Upload (Gallery or Live Camera) + Studio Swatch Presets */}
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center justify-center gap-1.5 px-3 py-2.5 border-2 border-dashed border-slate-300 rounded-xl text-xs font-semibold text-slate-600 hover:border-indigo-400 hover:bg-indigo-50/40 cursor-pointer">
                  <Upload className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span className="truncate">
                    {isSo ? 'Ka soo qaad Gallery' : 'Gallery / Files'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImagePick(e, setForm)}
                    className="hidden"
                  />
                </label>

                {canUseLiveCamera ? (
                  <button
                    type="button"
                    onClick={() => setCameraTarget('add')}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 border-2 border-dashed border-amber-400 bg-amber-50/50 rounded-xl text-xs font-bold text-amber-900 hover:bg-amber-100/70 cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="truncate">
                      {isSo ? 'Sawir Hadda (Camera)' : 'Take Photo (Camera)'}
                    </span>
                  </button>
                ) : (
                  <label className="flex items-center justify-center gap-1.5 px-3 py-2.5 border-2 border-dashed border-amber-400 bg-amber-50/50 rounded-xl text-xs font-bold text-amber-900 hover:bg-amber-100/70 cursor-pointer">
                    <Camera className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="truncate">
                      {isSo ? 'Sawir Hadda (Camera)' : 'Take Photo (Camera)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => handleImagePick(e, setForm)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
              {/* Live Automatic Single-Garment Mockup Preview */}
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                  <GarmentMockupStage
                    category={form.category}
                    name={form.name}
                    fabricImage={form.image_url}
                  />
                </div>
                <div className="min-w-0 flex-1 text-xs">
                  <p className="font-bold text-slate-800">
                    {isSo ? 'Muuqaalka tooska ah ee dharka' : 'Live Garment Preview'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {isSo
                      ? 'Sawirka marada aad geliso si toos ah ayuu ugu ekaanayaa hal ' +
                        (form.category === 'shirt'
                          ? 'Shaati'
                          : form.category === 'trousers'
                          ? 'Surwaal'
                          : form.category === 'suit'
                          ? 'Suud'
                          : 'Qamiis')
                      : 'Your uploaded fabric automatically wraps onto this single garment mockup.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <input
                required
                type="number"
                step="0.01"
                placeholder={t('totalMeters')}
                value={form.total_meters_received}
                onChange={(e) => setForm({ ...form, total_meters_received: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-500 font-medium">
                  {isSo ? 'Dufcad caadi ah:' : 'Standard roll:'}
                </span>
                {[20, 22, 25].map((yd) => (
                  <button
                    key={yd}
                    type="button"
                    onClick={() => setForm({ ...form, total_meters_received: String(yd) })}
                    className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border cursor-pointer transition-colors ${
                      Number(form.total_meters_received) === yd
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {yd} yd
                  </button>
                ))}
              </div>
            </div>

            <input
              required
              type="number"
              step="0.01"
              placeholder={t('totalPurchaseCost')}
              value={form.total_purchase_cost_usd}
              onChange={(e) => setForm({ ...form, total_purchase_cost_usd: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              required
              type="number"
              step="0.01"
              placeholder={t('totalSellingValue')}
              value={form.total_selling_value_usd}
              onChange={(e) => setForm({ ...form, total_selling_value_usd: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />

            <div className="grid grid-cols-3 gap-2 p-3 bg-indigo-50 rounded-lg text-xs">
              <div>
                <p className="text-indigo-700">{t('costPerMeter')}</p>
                <p className="font-bold text-indigo-950">{formatUSD(previewCostPerM)}</p>
              </div>
              <div>
                <p className="text-indigo-700">{t('sellingPerMeter')}</p>
                <p className="font-bold text-indigo-950">{formatUSD(previewSellPerM)}</p>
              </div>
              <div>
                <p className="text-indigo-700">{t('profitPerMeter')}</p>
                <p className="font-bold text-emerald-700">{formatUSD(previewProfitPerM)}</p>
              </div>
            </div>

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

      {/* Edit Fabric Modal */}
      {editTarget && (
        <div className="fixed inset-0 bg-black/45 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleEditFabric}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="font-bold text-lg text-slate-900">
              {isSo ? 'Wax ka Beddel Marada' : 'Edit Fabric'}
            </h3>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                {isSo ? 'Qaybta Marada' : 'Fabric Category'}
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setEditForm((prev) => ({ ...prev, category: cat.id }))}
                    className={`py-2 px-1.5 rounded-xl text-[11px] font-bold border cursor-pointer transition-all ${
                      editForm.category === cat.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {cat.id === 'shirt'
                      ? isSo ? 'Shaati' : 'Shirt'
                      : cat.id === 'trousers'
                      ? isSo ? 'Surwaal' : 'Trousers'
                      : cat.id === 'suit'
                      ? isSo ? 'Suud' : 'Suit'
                      : isSo ? 'Qamiis' : 'Khamiis'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t('fabricName')}
              </label>
              <input
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center justify-center gap-1.5 px-3 py-2.5 border-2 border-dashed border-slate-300 rounded-xl text-xs font-semibold text-slate-600 hover:border-indigo-400 cursor-pointer">
                  <Upload className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span className="truncate">{isSo ? 'Gallery / Files' : 'Gallery / Files'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImagePick(e, setEditForm)}
                    className="hidden"
                  />
                </label>
                {canUseLiveCamera ? (
                  <button
                    type="button"
                    onClick={() => setCameraTarget('edit')}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 border-2 border-dashed border-amber-400 bg-amber-50/50 rounded-xl text-xs font-bold text-amber-900 hover:bg-amber-100/70 cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="truncate">{isSo ? 'Camera Hadda' : 'Take Photo'}</span>
                  </button>
                ) : (
                  <label className="flex items-center justify-center gap-1.5 px-3 py-2.5 border-2 border-dashed border-amber-400 bg-amber-50/50 rounded-xl text-xs font-bold text-amber-900 hover:bg-amber-100/70 cursor-pointer">
                    <Camera className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="truncate">{isSo ? 'Camera Hadda' : 'Take Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => handleImagePick(e, setEditForm)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
              {editForm.image_url && (
                <img
                  src={editForm.image_url}
                  alt="Preview"
                  className="w-full h-28 object-cover rounded-xl border border-slate-200"
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t('totalPurchaseCost')}
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  value={editForm.total_purchase_cost_usd}
                  onChange={(e) =>
                    setEditForm({ ...editForm, total_purchase_cost_usd: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t('totalSellingValue')}
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  value={editForm.total_selling_value_usd}
                  onChange={(e) =>
                    setEditForm({ ...editForm, total_selling_value_usd: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {isSo ? 'Xadka Digniinta Kaydka (yard)' : 'Low Stock Alert Threshold (yards)'}
              </label>
              <input
                required
                type="number"
                step="0.01"
                value={editForm.low_stock_threshold}
                onChange={(e) => setEditForm({ ...editForm, low_stock_threshold: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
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

      {/* Restock Modal */}
      {restockTarget && (
        <div className="fixed inset-0 bg-black/45 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleRestock} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-slate-900">
              {isSo ? 'Ku Kordhi Kaydka:' : 'Restock:'} {restockTarget.name}
            </h3>
            <p className="text-xs text-slate-500">
              {isSo ? 'Kaydka hadda haray:' : 'Current remaining:'}{' '}
              <strong>{restockTarget.remaining_meters} yd</strong>
            </p>
            <div className="space-y-1.5">
              <input
                required
                type="number"
                step="0.01"
                placeholder={isSo ? 'Yaardiyada La Kordhinayo (tusaale: 20, 22, 25)' : 'Added Yards (e.g. 20, 22, 25)'}
                value={restockForm.added_meters}
                onChange={(e) => setRestockForm({ ...restockForm, added_meters: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-500 font-medium">
                  {isSo ? 'Dufcad:' : 'Roll:'}
                </span>
                {[20, 22, 25].map((yd) => (
                  <button
                    key={yd}
                    type="button"
                    onClick={() => setRestockForm({ ...restockForm, added_meters: String(yd) })}
                    className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border cursor-pointer transition-colors ${
                      Number(restockForm.added_meters) === yd
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {yd} yd
                  </button>
                ))}
              </div>
            </div>
            <input
              required
              type="number"
              step="0.01"
              placeholder={isSo ? 'Qiimaha Soo-iibka Dheeriga ah (USD)' : 'Additional Purchase Cost (USD)'}
              value={restockForm.purchase_cost_usd}
              onChange={(e) => setRestockForm({ ...restockForm, purchase_cost_usd: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              required
              type="number"
              step="0.01"
              placeholder={isSo ? 'Qiimaha Iibka Dheeriga ah (USD)' : 'Additional Selling Value (USD)'}
              value={restockForm.selling_value_usd}
              onChange={(e) => setRestockForm({ ...restockForm, selling_value_usd: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              placeholder={isSo ? 'Sababta / Faahfaahin (Ikhtiyaari)' : 'Reason / Supplier note (optional)'}
              value={restockForm.reason}
              onChange={(e) => setRestockForm({ ...restockForm, reason: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium cursor-pointer"
              >
                {isSo ? 'Ku Dar Kaydka' : 'Add Stock'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Direct Fabric Sale Modal */}
      {sellTarget && (
        <div className="fixed inset-0 bg-black/45 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleDirectSale} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-slate-900">
              {t('sellFabricMeter')}: {sellTarget.name}
            </h3>
            <p className="text-xs text-slate-500">
              {isSo ? 'La heli karo:' : 'Available:'} <strong>{sellTarget.remaining_meters} yd</strong>
            </p>
            <select
              value={saleForm.customer_id}
              onChange={(e) => setSaleForm({ ...saleForm, customer_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="">{isSo ? 'Macmiil Toos ah (Ikhtiyaari)' : 'Walk-in Customer (Optional)'}</option>
              {customers.map((cust) => (
                <option key={cust._id} value={cust._id}>
                  {cust.name} ({cust.phone})
                </option>
              ))}
            </select>
            <input
              required
              type="number"
              step="0.01"
              max={sellTarget.remaining_meters}
              placeholder={t('metersToSell')}
              value={saleForm.meters_sold}
              onChange={(e) => setSaleForm({ ...saleForm, meters_sold: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              required
              type="number"
              step="0.01"
              placeholder={isSo ? 'Qiimaha Halkii Yard (USD)' : 'Price per Yard (USD)'}
              value={saleForm.price_per_meter_usd}
              onChange={(e) => setSaleForm({ ...saleForm, price_per_meter_usd: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <div className="p-3 bg-emerald-50 rounded-lg text-sm flex justify-between">
              <span>{t('total')}:</span>
              <strong>
                {formatUSD((Number(saleForm.meters_sold) || 0) * (Number(saleForm.price_per_meter_usd) || 0))}
              </strong>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">
                  {isSo ? 'Hadda La Bixiyey / Carbuun (USD)' : 'Paid Now / Carbuun (USD)'}
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder={isSo ? 'Dhammaan haddii la dhaafo' : 'Full if left blank'}
                  value={saleForm.amount_paid_usd}
                  onChange={(e) => setSaleForm({ ...saleForm, amount_paid_usd: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">
                  {isSo ? 'Taariikhda Baaqiga Deynta' : 'Debt Due Date'}
                </label>
                <input
                  type="date"
                  value={saleForm.debt_due_date}
                  onChange={(e) => setSaleForm({ ...saleForm, debt_due_date: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <select
              value={saleForm.payment_method}
              onChange={(e) => setSaleForm({ ...saleForm, payment_method: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="cash">{isSo ? 'Kaash (Cash)' : 'Cash'}</option>
              <option value="mobile_money">{isSo ? 'EVC Plus / Zaad / Sahal' : 'Mobile Money'}</option>
              <option value="bank">{isSo ? 'Bangiga' : 'Bank'}</option>
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSellTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium cursor-pointer"
              >
                {isSo ? 'Xaqiiji Iibka' : 'Confirm Sale'}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Live Camera Capture Modal (asks Allow Camera -> opens live camera -> capture & use) */}
      <CameraCaptureModal
        open={Boolean(cameraTarget)}
        isSo={isSo}
        onClose={() => setCameraTarget(null)}
        onCapture={(dataUrl) => {
          if (cameraTarget === 'add') {
            setForm((prev) => ({ ...prev, image_url: dataUrl }));
          } else if (cameraTarget === 'edit') {
            setEditForm((prev) => ({ ...prev, image_url: dataUrl }));
          }
        }}
      />
    </div>
  );
}
