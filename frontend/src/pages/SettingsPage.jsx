import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { apiFetch, formatUSD } from '../api/client';
import { useAuth } from '../context/AuthContext';
import GarmentAvatar from '../components/GarmentAvatar';
import {
  Building2,
  UserPlus,
  Plus,
  Scissors,
  Pencil,
  Palette,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
  Store,
  Upload,
  Image as ImageIcon,
  MessageSquareWarning,
  Send,
  Clock,
  UserCog,
} from 'lucide-react';
import { THEMES } from '../theme/themes';

export default function SettingsPage({ section = 'branches' }) {
  const { user, tenant, branches, refreshMe, isSubscriptionActive, lang, t, theme: currentTheme } = useAuth();
  const isSo = lang === 'so';
  const roleLabel = (r) => {
    if (!isSo) return (r || '').replace('_', ' ');
    const map = {
      shop_owner: 'Milkiilaha Dukaanka',
      manager: 'Maareeye',
      receptionist: 'Qaabilaaye',
      tailor: 'Harqaanle',
      cashier: 'Khasnajiga',
    };
    return map[r] || (r || '').replace('_', ' ');
  };
  const [employees, setEmployees] = useState([]);
  const [garments, setGarments] = useState([]);
  const [branchName, setBranchName] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchPhone, setBranchPhone] = useState('');
  const [showAddBranch, setShowAddBranch] = useState(false);
  const [showAddEmp, setShowAddEmp] = useState(false);
  const [editEmpTarget, setEditEmpTarget] = useState(null);
  const [editEmpForm, setEditEmpForm] = useState({
    name: '',
    phone: '',
    role: 'tailor',
    branch_id: '',
    password: '',
  });

  const [empForm, setEmpForm] = useState({
    name: '',
    username: '',
    password: '',
    phone: '',
    role: 'tailor',
    branch_id: '',
  });
  const [error, setError] = useState('');
  const [themeSaving, setThemeSaving] = useState(false);
  const [themeSuccess, setThemeSuccess] = useState('');
  const [garmentModal, setGarmentModal] = useState(null); // null | 'new' | garmentObj
  const [garmentForm, setGarmentForm] = useState({
    name_en: '',
    name_so: '',
    default_consumption_meters: '',
    default_labor_cost_usd: '',
    default_price_usd: '',
    measurement_fields: [],
  });
  const [newField, setNewField] = useState({ label_en: '', label_so: '', unit: 'cm' });
  const [profileForm, setProfileForm] = useState({
    name: '',
    owner_name: '',
    owner_phone: '',
    email: '',
    address: '',
    logo_url: '',
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [supportProblems, setSupportProblems] = useState([]);
  const [supportForm, setSupportForm] = useState({
    title: '',
    category: 'technical',
    priority: 'medium',
    description: '',
  });
  const [supportSending, setSupportSending] = useState(false);
  const [supportSuccess, setSupportSuccess] = useState('');

  const isShopOwner = user?.role === 'shop_owner';
  const canManage = isShopOwner || user?.role === 'manager';

  useEffect(() => {
    if (tenant) {
      setProfileForm({
        name: tenant.name || '',
        owner_name: tenant.owner_name || user?.name || '',
        owner_phone: tenant.owner_phone || '',
        email: tenant.email || '',
        address: tenant.address || '',
        logo_url: tenant.logo_url || '',
      });
    }
  }, [tenant, user?.name]);

  const loadData = async () => {
    const reqs = [apiFetch('/users'), apiFetch('/garment-types')];
    if (isShopOwner) {
      reqs.push(apiFetch('/support/problems').catch(() => []));
    }
    const [uList, gList, sList] = await Promise.all(reqs);
    setEmployees(uList);
    setGarments(gList);
    if (sList) setSupportProblems(sList);
  };

  const handleSubmitProblem = async (e) => {
    e.preventDefault();
    setError('');
    setSupportSuccess('');
    setSupportSending(true);
    try {
      await apiFetch('/support/problems', {
        method: 'POST',
        body: JSON.stringify(supportForm),
      });
      setSupportForm({ title: '', category: 'technical', priority: 'medium', description: '' });
      setSupportSuccess(isSo ? 'Ciladdaada si toos ah ayaa loogu diray Super Admin-ka.' : 'Your problem report has been sent to the Super Admin.');
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSupportSending(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddBranch = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/branches', {
        method: 'POST',
        body: JSON.stringify({
          name: branchName,
          address: branchAddress,
          phone: branchPhone,
        }),
      });
      setBranchName('');
      setBranchAddress('');
      setBranchPhone('');
      setShowAddBranch(false);
      refreshMe();
    } catch (err) {
      setError(err.message);
    }
  };


  const handleAddEmployee = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/users', {
        method: 'POST',
        body: JSON.stringify(empForm),
      });
      setEmpForm({ name: '', username: '', password: '', phone: '', role: 'tailor', branch_id: '' });
      setShowAddEmp(false);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };


  const toggleEmployeeActive = async (emp) => {
    setError('');
    try {
      await apiFetch(`/users/${emp._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !emp.is_active }),
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };


  const openEditEmp = (emp) => {
    setEditEmpTarget(emp);
    setEditEmpForm({
      name: emp.name || '',
      phone: emp.phone || '',
      role: emp.role || 'tailor',
      branch_id: emp.branch_id || '',
      password: '',
    });
  };

  const handleEditEmployee = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        name: editEmpForm.name,
        phone: editEmpForm.phone,
        role: editEmpForm.role,
        branch_id: editEmpForm.branch_id || null,
      };
      if (editEmpForm.password.trim()) {
        payload.password = editEmpForm.password;
      }
      await apiFetch(`/users/${editEmpTarget._id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setEditEmpTarget(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };


  const handleApplyTheme = async (themeId) => {
    if (!isShopOwner) return;
    setThemeSaving(true);
    setError('');
    setThemeSuccess('');
    try {
      await apiFetch('/branches/theme', {
        method: 'PATCH',
        body: JSON.stringify({ theme: themeId }),
      });
      await refreshMe();
      setThemeSuccess(isSo ? 'Theme-ka dukaanka si guul leh ayaa loo beddelay!' : 'Shop theme updated successfully!');
      setTimeout(() => setThemeSuccess(''), 4000);
    } catch (err) {
      setError(err.message);
    } finally {
      setThemeSaving(false);
    }
  };

  const handleLaborModeChange = async (mode) => {
    if (!isShopOwner || !isSubscriptionActive) return;
    setError('');
    setThemeSuccess('');
    try {
      await apiFetch('/branches/labor-mode', {
        method: 'PATCH',
        body: JSON.stringify({ labor_billing_mode: mode }),
      });
      await refreshMe();
      setThemeSuccess(
        mode === 'monthly_salary'
          ? (isSo ? 'Qaabka shaqada waxaa loo beddelay: Mushahar Bileed Go\'an.' : 'Labor payment mode switched to Monthly Salary.')
          : (isSo ? 'Qaabka shaqada waxaa loo beddelay: Halkii Shayba Lacag.' : 'Labor payment mode switched to Per Garment.')
      );
      setTimeout(() => setThemeSuccess(''), 4000);
    } catch (err) {
      setError(err.message);
    }
  };


  const openNewGarment = () => {
    setError('');
    setGarmentModal('new');
    setGarmentForm({
      name_en: '',
      name_so: '',
      default_consumption_meters: '2.0',
      default_labor_cost_usd: '5.00',
      default_price_usd: '20.00',
      measurement_fields: [
        { key: 'length', label_en: 'Length', label_so: 'Dherer', unit: 'cm' },
      ],
    });
    setNewField({ label_en: '', label_so: '', unit: 'cm' });
  };

  const openEditGarment = (g) => {
    setError('');
    setGarmentModal(g);
    setGarmentForm({
      name_en: g.name_en || '',
      name_so: g.name_so || '',
      default_consumption_meters: String(g.default_consumption_meters ?? ''),
      default_labor_cost_usd: String(g.default_labor_cost_usd ?? ''),
      default_price_usd: String(g.default_price_usd ?? ''),
      measurement_fields: Array.isArray(g.measurement_fields)
        ? g.measurement_fields.map((f) => ({ ...f }))
        : [],
    });
    setNewField({ label_en: '', label_so: '', unit: 'cm' });
  };

  const addMeasurementField = () => {
    const en = newField.label_en.trim();
    const so = newField.label_so.trim();
    if (!en && !so) return;
    const baseKey = (en || so)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const key = baseKey || `field_${Date.now()}`;
    setGarmentForm((prev) => ({
      ...prev,
      measurement_fields: [
        ...prev.measurement_fields,
        {
          key,
          label_en: en || so,
          label_so: so || en,
          unit: newField.unit.trim() || 'cm',
        },
      ],
    }));
    setNewField({ label_en: '', label_so: '', unit: 'cm' });
  };

  const removeMeasurementField = (idx) => {
    setGarmentForm((prev) => ({
      ...prev,
      measurement_fields: prev.measurement_fields.filter((_, i) => i !== idx),
    }));
  };

  const updateMeasurementField = (idx, prop, val) => {
    setGarmentForm((prev) => ({
      ...prev,
      measurement_fields: prev.measurement_fields.map((f, i) =>
        i === idx ? { ...f, [prop]: val } : f
      ),
    }));
  };

  const handleSaveGarment = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        name_en: garmentForm.name_en.trim(),
        name_so: garmentForm.name_so.trim() || garmentForm.name_en.trim(),
        default_consumption_meters: Number(garmentForm.default_consumption_meters || 0),
        default_labor_cost_usd: Number(garmentForm.default_labor_cost_usd || 0),
        default_price_usd: Number(garmentForm.default_price_usd || 0),
        measurement_fields: garmentForm.measurement_fields,
      };
      if (garmentModal === 'new') {
        await apiFetch('/garment-types', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch(`/garment-types/${garmentModal._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      }
      setGarmentModal(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };


  const handleDisableGarment = async (g) => {
    setError('');
    try {
      await apiFetch(`/garment-types/${g._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: false }),
      });
      setGarmentModal(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };


  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError(isSo ? 'Cabirka logo-da waa inuu ka yaraadaa 2MB' : 'Logo size must be less than 2MB');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      setProfileForm((prev) => ({ ...prev, logo_url: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!isShopOwner) return;
    setProfileSaving(true);
    setError('');
    setThemeSuccess('');
    try {
      await apiFetch('/branches/profile', {
        method: 'PATCH',
        body: JSON.stringify(profileForm),
      });
      await refreshMe();
      setThemeSuccess(isSo ? 'Xogta & Logo-da dukaanka si guul leh ayaa loo kaydiyay!' : 'Shop profile & logo saved successfully!');
      setTimeout(() => setThemeSuccess(''), 4000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProfileSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Settings Navigation Tabs */}
      {canManage && (
        <div className="flex items-center gap-1.5 sm:gap-2 bg-white border border-slate-200 p-1.5 sm:p-2 rounded-2xl overflow-x-auto no-scrollbar shadow-xs w-full sm:w-fit max-w-full">
          {isShopOwner && (
            <NavLink
              to="/settings/profile"
              className={({ isActive }) =>
                `flex items-center gap-2 px-3.5 py-2 sm:px-5 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`
              }
            >
              <Store className="w-4 h-4" />
              <span>{isSo ? 'Xogta Dukaanka' : 'Shop Profile'}</span>
            </NavLink>
          )}
          <NavLink
            to="/settings/branches"
            className={({ isActive }) =>
              `flex items-center gap-2 px-3.5 py-2 sm:px-5 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`
            }
          >
            <Building2 className="w-4 h-4" />
            <span>{isSo ? 'Laamaha' : 'Branches'}</span>
          </NavLink>
          <NavLink
            to="/settings/staff"
            className={({ isActive }) =>
              `flex items-center gap-2 px-3.5 py-2 sm:px-5 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`
            }
          >
            <UserCog className="w-4 h-4" />
            <span>{isSo ? 'Shaqaalaha' : 'Users & Staff'}</span>
          </NavLink>
          {isShopOwner && (
            <>
              <NavLink
                to="/settings/theme"
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3.5 py-2 sm:px-5 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`
                }
              >
                <Palette className="w-4 h-4" />
                <span>{isSo ? 'Muuqaalka' : 'Theme'}</span>
              </NavLink>
              <NavLink
                to="/settings/support"
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3.5 py-2 sm:px-5 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`
                }
              >
                <MessageSquareWarning className="w-4 h-4" />
                <span>{isSo ? 'Sheeg Cilad' : 'Report Problem'}</span>
              </NavLink>
            </>
          )}
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs sm:text-sm">
          {error}
        </div>
      )}

      {themeSuccess && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{themeSuccess}</span>
        </div>
      )}

      {/* SECTION: BRANCHES */}
      {section === 'branches' && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">{isSo ? 'Laamaha' : 'Branches'}</h2>
                <p className="text-xs text-slate-500">
                  {isSo ? `Maamul laamaha dukaankaaga (${branches.length})` : `Manage your shop branches (${branches.length})`}
                </p>
              </div>
            </div>
            {isShopOwner && isSubscriptionActive && (
              <button
                onClick={() => setShowAddBranch(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold cursor-pointer shadow-sm hover:bg-indigo-700 transition-colors w-full sm:w-auto"
              >
                <Plus className="w-4 h-4" /> {isSo ? 'Kudar Laan' : 'Add Branch'}
              </button>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-sm">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="px-4 sm:px-5 py-3 whitespace-nowrap">{isSo ? 'Magaca Laanta' : 'Branch Name'}</th>
                  <th className="px-4 sm:px-5 py-3 whitespace-nowrap">{isSo ? 'Cinwaanka' : 'Address'}</th>
                  <th className="px-4 sm:px-5 py-3 whitespace-nowrap">{isSo ? 'Telefoonka' : 'Phone'}</th>
                  <th className="px-4 sm:px-5 py-3 whitespace-nowrap">{isSo ? 'Nooca' : 'Type'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {branches.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50">
                    <td className="px-4 sm:px-5 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      {b.name}
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 text-slate-600 whitespace-nowrap">
                      {b.address || '-'}
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 text-slate-600 whitespace-nowrap">
                      {b.phone || '-'}
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap">
                      {b.is_main ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-bold">
                          {isSo ? 'Laanta Ugu Weyn' : 'Main Branch'}
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                          {isSo ? 'Laan' : 'Branch'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tailor Payment Mode (Compact Bar) */}
          <div className="bg-white px-4 py-3.5 sm:px-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-xs sm:text-sm">
                  {isSo ? 'Habka Lacag-bixinta Harqaanlaha' : 'Tailor Payment Mode'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {tenant?.labor_billing_mode === 'monthly_salary'
                    ? (isSo ? 'Mushahar bileed (Kharashaadka) — Dalab kasta Shaqo = $0' : 'Monthly salary (Expenses) — Per-order Labor = $0')
                    : (isSo ? 'Halkii shayba lacag (Piece-rate) — Shaqada waa la xisaabiyaa' : 'Piece-rate per garment — Labor cost is calculated')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:w-auto">
              {[
                { id: 'per_garment', title: isSo ? 'Halkii Shayba' : 'Per Garment', sub: isSo ? 'Qiime gooni ah' : 'Piece-rate' },
                { id: 'monthly_salary', title: isSo ? 'Mushahar Bileed' : 'Monthly Salary', sub: isSo ? 'Bishiiba mar' : 'Fixed monthly' },
              ].map((opt) => {
                const active = (tenant?.labor_billing_mode || 'per_garment') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!isShopOwner || !isSubscriptionActive}
                    onClick={() => handleLaborModeChange(opt.id)}
                    className={`px-3 py-2 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${active
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900 shadow-xs'
                        : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
                      } ${!isShopOwner ? 'opacity-75 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-xs truncate">{opt.title}</div>
                      <div className="text-[10px] text-slate-500 truncate">{opt.sub}</div>
                    </div>
                    {active && <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Garment Types (Compact Cards) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scissors className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  {isSo ? 'Noocyada Dharka & Qiimaha' : 'Garments & Pricing'} ({garments.length})
                </h3>
              </div>
              {canManage && isSubscriptionActive && (
                <button
                  type="button"
                  onClick={openNewGarment}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer hover:bg-indigo-700 transition-colors shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> {isSo ? 'Kudar Dhar' : 'Add Garment'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {garments.map((g) => (
                <div
                  key={g._id}
                  className="group bg-white p-3.5 rounded-2xl border border-slate-200/90 hover:border-indigo-300 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <GarmentAvatar garment={g} size="md" />
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 text-sm truncate">
                          {isSo ? g.name_so || g.name_en : g.name_en}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {isSo ? g.name_en : g.name_so}
                        </div>
                      </div>
                    </div>
                    {canManage && isSubscriptionActive && (
                      <button
                        type="button"
                        onClick={() => openEditGarment(g)}
                        title={isSo ? 'Wax ka beddel dharka' : 'Edit Garment'}
                        className="p-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 cursor-pointer shrink-0 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-center bg-slate-50 rounded-xl p-2 border border-slate-100">
                    <div>
                      <div className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                        {isSo ? 'Yaardi' : 'Yards'}
                      </div>
                      <div className="text-xs font-bold text-slate-800">
                        {g.default_consumption_meters} yd
                      </div>
                    </div>
                    <div className="border-x border-slate-200/70">
                      <div className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                        {isSo ? 'Qiimaha' : 'Price'}
                      </div>
                      <div className="text-xs font-bold text-emerald-700">
                        {formatUSD(g.default_price_usd)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                        {isSo ? 'Shaqada' : 'Labor'}
                      </div>
                      <div className="text-xs font-bold text-indigo-700">
                        {formatUSD(g.default_labor_cost_usd)}
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400 truncate">
                    {g.measurement_fields?.length > 0 ? (
                      <>
                        <span className="font-semibold text-slate-500">
                          {g.measurement_fields.length} {isSo ? 'cabbir' : 'fields'}:
                        </span>{' '}
                        {g.measurement_fields.map((mf) => (isSo ? mf.label_so || mf.label_en : mf.label_en || mf.label_so)).join(', ')}
                      </>
                    ) : (
                      isSo ? 'Cabbirro lama gelin' : 'No measurement fields'
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add / Edit Garment Modal */}
          {garmentModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 sm:p-4 z-50 backdrop-blur-xs">
              <form
                onSubmit={handleSaveGarment}
                className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-base sm:text-lg text-slate-900">
                    {garmentModal === 'new'
                      ? (isSo ? 'Kudar Nooc Dhar Cusub' : 'Add Garment Type')
                      : `${isSo ? 'Wax ka beddel' : 'Edit'}: ${garmentModal.name_en} (${garmentModal.name_so})`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setGarmentModal(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {isSo ? 'Magaca (Ingiriisi)' : 'Name (English)'}
                    </label>
                    <input
                      required
                      placeholder={isSo ? 'tus. Shirt' : 'e.g. Shirt'}
                      value={garmentForm.name_en}
                      onChange={(e) => setGarmentForm({ ...garmentForm, name_en: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {isSo ? 'Magaca (Soomaali)' : 'Name (Somali)'}
                    </label>
                    <input
                      required
                      placeholder={isSo ? 'tus. Shaati' : 'e.g. Shaati'}
                      value={garmentForm.name_so}
                      onChange={(e) => setGarmentForm({ ...garmentForm, name_so: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {isSo ? 'Yaardiyada Caadiga ah (yd)' : 'Standard Yards (yd)'}
                    </label>
                    <input
                      required
                      type="number"
                      step="0.1"
                      min="0"
                      value={garmentForm.default_consumption_meters}
                      onChange={(e) =>
                        setGarmentForm({ ...garmentForm, default_consumption_meters: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {isSo ? 'Kharashka Shaqada (USD)' : 'Default Labor Cost (USD)'}
                    </label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      min="0"
                      value={garmentForm.default_labor_cost_usd}
                      onChange={(e) =>
                        setGarmentForm({ ...garmentForm, default_labor_cost_usd: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {isSo ? 'Qiimaha Caadiga ah (USD)' : 'Default Price (USD)'}
                    </label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      min="0"
                      value={garmentForm.default_price_usd}
                      onChange={(e) =>
                        setGarmentForm({ ...garmentForm, default_price_usd: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                    />
                  </div>
                </div>

                {/* Measurement Fields Editor */}
                <div className="space-y-2.5 pt-2 border-t border-slate-200">
                  <label className="block text-xs font-bold text-slate-800">
                    {isSo ? 'Qaybaha Cabbirka' : 'Measurement Fields'}
                  </label>
                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {garmentForm.measurement_fields.map((mf, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                        <input
                          placeholder={isSo ? 'Ingiriisi (tus. Chest)' : 'English (e.g. Chest)'}
                          value={mf.label_en}
                          onChange={(e) => updateMeasurementField(idx, 'label_en', e.target.value)}
                          className="col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                        />
                        <input
                          placeholder={isSo ? 'Soomaali (tus. Laab)' : 'Somali (e.g. Laab)'}
                          value={mf.label_so}
                          onChange={(e) => updateMeasurementField(idx, 'label_so', e.target.value)}
                          className="col-span-4 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                        />
                        <input
                          placeholder={isSo ? 'Halbeeg' : 'Unit'}
                          value={mf.unit || 'cm'}
                          onChange={(e) => updateMeasurementField(idx, 'unit', e.target.value)}
                          className="col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 text-xs text-center"
                        />
                        <button
                          type="button"
                          onClick={() => removeMeasurementField(idx)}
                          className="col-span-1 p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer flex justify-center"
                          title={isSo ? 'Tirtir qaybta' : 'Remove field'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Add new measurement field */}
                  <div className="grid grid-cols-12 gap-1.5 items-center pt-1">
                    <input
                      placeholder={isSo ? 'Cusub EN (tus. Cuff)' : 'New EN (e.g. Cuff)'}
                      value={newField.label_en}
                      onChange={(e) => setNewField({ ...newField, label_en: e.target.value })}
                      className="col-span-5 px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 text-xs bg-slate-50"
                    />
                    <input
                      placeholder={isSo ? 'Cusub SO (tus. Gacan)' : 'New SO (e.g. Gacan)'}
                      value={newField.label_so}
                      onChange={(e) => setNewField({ ...newField, label_so: e.target.value })}
                      className="col-span-4 px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 text-xs bg-slate-50"
                    />
                    <button
                      type="button"
                      onClick={addMeasurementField}
                      className="col-span-3 px-2 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-900 cursor-pointer"
                    >
                      + {isSo ? 'Kudar' : 'Add'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
                  {garmentModal !== 'new' ? (
                    <button
                      type="button"
                      onClick={() => handleDisableGarment(garmentModal)}
                      className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                    >
                      {isSo ? 'Ka saar' : 'Remove'}
                    </button>
                  ) : (
                    <span />
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setGarmentModal(null)}
                      className="px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm cursor-pointer hover:bg-slate-50"
                    >
                      {t('cancel')}
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold cursor-pointer hover:bg-indigo-700"
                    >
                      {t('save')}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* Add Branch Modal */}
          {showAddBranch && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 sm:p-4 z-50 backdrop-blur-xs">
              <form onSubmit={handleAddBranch} className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl">
                <h3 className="font-bold text-base sm:text-lg text-slate-900">{isSo ? 'Kudar Laan Cusub' : 'Add New Branch'}</h3>
                <input
                  required
                  placeholder={isSo ? 'Magaca Laanta' : 'Branch Name'}
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500/20"
                />
                <input
                  placeholder={isSo ? 'Cinwaanka (Ikhtiyaari)' : 'Address (Optional)'}
                  value={branchAddress}
                  onChange={(e) => setBranchAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500/20"
                />
                <input
                  placeholder={isSo ? 'Telefoonka (Ikhtiyaari)' : 'Phone (Optional)'}
                  value={branchPhone}
                  onChange={(e) => setBranchPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500/20"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddBranch(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm cursor-pointer hover:bg-slate-50"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold cursor-pointer hover:bg-indigo-700"
                  >
                    {t('save')}
                  </button>
                </div>
              </form>
            </div>
          )}
        </>
      )}

      {/* SECTION: STAFF */}
      {section === 'staff' && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">{isSo ? 'Shaqaalaha & Isticmaalayaasha' : 'Users & Staff'}</h2>
                <p className="text-xs text-slate-500">
                  {isSo ? `Maamul akoonnada iyo doorarka shaqaalaha (${employees.length})` : `Manage employee accounts & roles (${employees.length})`}
                </p>
              </div>
            </div>
            {isSubscriptionActive && (
              <button
                onClick={() => setShowAddEmp(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold cursor-pointer shadow-sm hover:bg-indigo-700 transition-colors w-full sm:w-auto"
              >
                <Plus className="w-4 h-4" /> {isSo ? 'Kudar Shaqaale' : 'Add Staff'}
              </button>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto shadow-sm">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="px-4 sm:px-5 py-3 whitespace-nowrap">{isSo ? 'Magaca' : 'Name'}</th>
                  <th className="px-4 sm:px-5 py-3 whitespace-nowrap">{isSo ? 'Magaca Gelidda' : 'Username'}</th>
                  <th className="px-4 sm:px-5 py-3 whitespace-nowrap">{isSo ? 'Doorka' : 'Role'}</th>
                  <th className="px-4 sm:px-5 py-3 whitespace-nowrap">{isSo ? 'Laanta' : 'Branch'}</th>
                  <th className="px-4 sm:px-5 py-3 whitespace-nowrap">{isSo ? 'Xaaladda' : 'Status'}</th>
                  <th className="px-4 sm:px-5 py-3 text-right whitespace-nowrap">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((emp) => (
                  <tr key={emp._id} className="hover:bg-slate-50">
                    <td className="px-4 sm:px-5 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      {emp.name}
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 font-mono text-xs text-slate-500 whitespace-nowrap">
                      @{emp.username}
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold capitalize">
                        {roleLabel(emp.role)}
                      </span>
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {emp.branch_id
                        ? branches.find((b) => b._id === emp.branch_id)?.name || (isSo ? 'Laan' : 'Branch')
                        : (isSo ? 'Dhammaan Laamaha' : 'All Branches')}
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${emp.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                          }`}
                      >
                        {emp.is_active ? (isSo ? 'Shaqeynaya' : 'Active') : (isSo ? 'Xiran' : 'Disabled')}
                      </span>
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                      {isSubscriptionActive && (
                        <button
                          onClick={() => openEditEmp(emp)}
                          title={isSo ? 'Wax ka beddel qofka' : 'Edit User & Role'}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" /> {isSo ? 'Beddel' : 'Edit'}
                        </button>
                      )}
                      {emp._id !== user?._id && isSubscriptionActive && (
                        <button
                          onClick={() => toggleEmployeeActive(emp)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          {emp.is_active ? (isSo ? 'Xir' : 'Disable') : (isSo ? 'Fur' : 'Enable')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add Staff Modal */}
          {showAddEmp && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 sm:p-4 z-50 backdrop-blur-xs">
              <form onSubmit={handleAddEmployee} className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl">
                <h3 className="font-bold text-base sm:text-lg text-slate-900">{isSo ? 'Kudar Shaqaale Cusub' : 'Add Staff Member'}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder={isSo ? 'Magaca oo Buuxa' : 'Full Name'}
                    value={empForm.name}
                    onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                    className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
                  />
                  <input
                    required
                    placeholder={isSo ? 'Magaca Gelidda' : 'Username'}
                    value={empForm.username}
                    onChange={(e) => setEmpForm({ ...empForm, username: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
                  />
                  <input
                    required
                    type="password"
                    placeholder={isSo ? 'Furaha Sirta' : 'Password'}
                    value={empForm.password}
                    onChange={(e) => setEmpForm({ ...empForm, password: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
                  />
                  <select
                    value={empForm.role}
                    onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
                  >
                    <option value="manager">{roleLabel('manager')}</option>
                    <option value="receptionist">{roleLabel('receptionist')}</option>
                    <option value="tailor">{roleLabel('tailor')}</option>
                    <option value="cashier">{roleLabel('cashier')}</option>
                  </select>
                  <select
                    value={empForm.branch_id}
                    onChange={(e) => setEmpForm({ ...empForm, branch_id: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
                  >
                    <option value="">{isSo ? 'Dhammaan Laamaha' : 'All Branches'}</option>
                    {branches.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddEmp(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm cursor-pointer hover:bg-slate-50"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold cursor-pointer hover:bg-indigo-700"
                  >
                    {t('save')}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Edit Staff Modal */}
          {editEmpTarget && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 sm:p-4 z-50 backdrop-blur-xs">
              <form onSubmit={handleEditEmployee} className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl">
                <h3 className="font-bold text-base sm:text-lg text-slate-900">
                  {isSo ? 'Wax ka beddel Shaqaalaha' : 'Edit Staff'}: @{editEmpTarget.username}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder={isSo ? 'Magaca oo Buuxa' : 'Full Name'}
                    value={editEmpForm.name}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, name: e.target.value })}
                    className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
                  />
                  <input
                    placeholder={isSo ? 'Telefoonka' : 'Phone'}
                    value={editEmpForm.phone}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, phone: e.target.value })}
                    className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
                  />
                  <select
                    value={editEmpForm.role}
                    disabled={editEmpTarget._id === user?._id}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, role: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
                  >
                    {editEmpTarget.role === 'shop_owner' && (
                      <option value="shop_owner">{roleLabel('shop_owner')}</option>
                    )}
                    <option value="manager">{roleLabel('manager')}</option>
                    <option value="receptionist">{roleLabel('receptionist')}</option>
                    <option value="tailor">{roleLabel('tailor')}</option>
                    <option value="cashier">{roleLabel('cashier')}</option>
                  </select>
                  <select
                    value={editEmpForm.branch_id}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, branch_id: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
                  >
                    <option value="">{isSo ? 'Dhammaan Laamaha' : 'All Branches'}</option>
                    {branches.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="password"
                    placeholder={isSo ? 'Furaha Sirta Cusub (bannaan u dhaaf haddii aad hayso)' : 'New Password (leave blank to keep)'}
                    value={editEmpForm.password}
                    onChange={(e) => setEditEmpForm({ ...editEmpForm, password: e.target.value })}
                    className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditEmpTarget(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm cursor-pointer hover:bg-slate-50"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold cursor-pointer hover:bg-indigo-700"
                  >
                    {t('save')}
                  </button>
                </div>
              </form>
            </div>
          )}
        </>
      )}

      {/* SECTION: SHOP PROFILE & LOGO */}
      {section === 'profile' && (
        <div className="space-y-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {isSo ? 'Xogta Dukaanka & Logo-da' : 'Shop Profile & Logo'}
              </h2>
              <p className="text-xs text-slate-500">
                {isSo
                  ? 'Geli magaca dukaankaaga iyo logo-daada si ay uga soo muuqdaan dhinaca kore ee nidaamka.'
                  : 'Set your shop name and logo to appear in the navigation header and printed reports.'}
              </p>
            </div>
          </div>

          {!isShopOwner ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                {isSo ? 'Kaliya Milkiilaha Dukaanka' : 'Shop Owner Only'}
              </h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                {isSo
                  ? 'Xogta dukaanka iyo logo-da waxaa beddeli kara kaliya milkiilaha dukaanka.'
                  : 'Only the Shop Owner can edit the shop profile and logo.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Live Sidebar Preview Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {isSo ? 'Muuqaalka Dhinaca' : 'Live Sidebar Preview'}
                </div>
                <div
                  className="rounded-2xl p-5 text-slate-100 shadow-inner"
                  style={{
                    background:
                      currentTheme?.sidebarBg || 'linear-gradient(180deg, #0b1f24 0%, #08171b 100%)',
                  }}
                >
                  <div className="flex items-center gap-3">
                    {profileForm.logo_url ? (
                      <img
                        src={profileForm.logo_url}
                        alt="Shop Logo"
                        className="w-12 h-12 rounded-2xl object-cover bg-white shadow-md shrink-0"
                      />
                    ) : (
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-md shrink-0"
                        style={{ backgroundColor: currentTheme?.accentColor || '#e8b84a' }}
                      >
                        <Scissors className="w-5 h-5 text-slate-900" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="font-extrabold text-base tracking-tight truncate text-white">
                        {profileForm.name || (isSo ? 'Magaca Dukaanka' : 'Shop Name')}
                      </h4>
                      <p className="text-[11px] text-slate-300/80 truncate">
                        {profileForm.owner_name || user?.name || (isSo ? 'Magaca Milkiilaha' : 'Owner Name')}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Upload Controls */}
                <div className="space-y-2.5 pt-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    {isSo ? 'Soo Geli Logo-da Dukaanka (PNG / JPG, Ugu badnaan 2MB)' : 'Upload Shop Logo (PNG / JPG, Max 2MB)'}
                  </label>
                  <label className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl border-2 border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/50 text-xs font-semibold text-slate-700 cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 text-indigo-600" />
                    <span>
                      {profileForm.logo_url
                        ? (isSo ? 'Beddel Sawirka Logo-da' : 'Change Logo Image')
                        : (isSo ? 'Soo Geli Sawirka Logo-da' : 'Upload Logo Image')}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                  {profileForm.logo_url && (
                    <button
                      type="button"
                      onClick={() => setProfileForm((prev) => ({ ...prev, logo_url: '' }))}
                      className="w-full py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                    >
                      {isSo ? 'Ka saar Logo-da (Isticmaal Astaanta Caadiga ah)' : 'Remove Logo (Use Default Icon)'}
                    </button>
                  )}
                </div>
              </div>

              {/* Shop Info Form */}
              <form
                onSubmit={handleSaveProfile}
                className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-4"
              >
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm sm:text-base">
                  <ImageIcon className="w-4 h-4 text-indigo-600" />
                  {isSo ? 'Xogta Dukaanka' : 'Shop Details'}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {isSo ? 'Magaca Dukaanka *' : 'Shop Name *'}
                    </label>
                    <input
                      required
                      placeholder={isSo ? 'tus. Horyaal Tailors' : 'e.g. Horyaal Tailors'}
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {isSo ? 'Magaca Milkiilaha *' : 'Owner Name *'}
                    </label>
                    <input
                      required
                      placeholder={isSo ? 'tus. Axmed Maxamed' : 'e.g. Axmed Maxamed'}
                      value={profileForm.owner_name}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, owner_name: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {isSo ? 'Telefoonka' : 'Phone'}
                    </label>
                    <input
                      placeholder="+252..."
                      value={profileForm.owner_phone}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, owner_phone: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {isSo ? 'Iimeelka (Ikhtiyaari)' : 'Email (Optional)'}
                    </label>
                    <input
                      type="email"
                      placeholder="info@shop.com"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {isSo ? 'Cinwaanka / Goobta' : 'Address / Tagline'}
                    </label>
                    <input
                      placeholder={isSo ? 'tus. KM4, Muqdisho' : 'e.g. KM4, Mogadishu'}
                      value={profileForm.address}
                      onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={profileSaving || !isSubscriptionActive}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold cursor-pointer shadow-sm disabled:opacity-50"
                  >
                    {profileSaving
                      ? (isSo ? 'Waa la kaydinayaa...' : 'Saving...')
                      : (isSo ? 'Kaydi Xogta Dukaanka' : 'Save Shop Profile')}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* SECTION: THEME */}
      {section === 'theme' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Palette className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  {isSo ? 'Muuqaalka Dukaanka & Naqshadaha' : 'Shop Theme & Brand Designs'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isSo
                    ? 'Dooro 7-da naqshadood ee gaarka ah midka ugu habboon aqoonsiga dukaankaaga.'
                    : 'Choose one of the 7 signature themes tailored for your shop identity.'}
                </p>
              </div>
            </div>
          </div>

          {!isShopOwner ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                {isSo ? 'Kaliya Milkiilaha Dukaanka' : 'Shop Owner Only'}
              </h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                {isSo
                  ? 'Muuqaalka & Theme-ka waxaa xaq u leh inuu doorto kaliya Milkiilaha Dukaanka.'
                  : 'Only the Shop Owner can change the shop theme.'}
              </p>
            </div>
          ) : (
            <>
              {/* Active Theme Preview Banner */}
              <div
                className="rounded-2xl p-5 sm:p-6 text-white shadow-md relative overflow-hidden"
                style={{
                  background: currentTheme?.heroBg || 'linear-gradient(135deg, #0d6762 0%, #0b3d44 100%)',
                }}
              >
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/20 backdrop-blur-xs text-white mb-2">
                      <Sparkles className="w-3 h-3" /> {isSo ? 'Muuqaalka Hadda Shaqeynaya' : 'Active Theme'}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black">{currentTheme?.name}</h3>
                    <p className="text-xs sm:text-sm text-white/80 mt-1 max-w-lg">
                      {currentTheme?.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-1.5 bg-white/15 p-2 rounded-xl backdrop-blur-xs">
                      {currentTheme?.swatch?.map((c, i) => (
                        <span
                          key={i}
                          className="w-6 h-6 rounded-full border-2 border-white shadow-sm"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 7 Themes Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {Object.values(THEMES).map((th) => {
                  const isActive = (tenant?.theme || 'emerald_gold') === th.id;
                  return (
                    <div
                      key={th.id}
                      className={`relative flex flex-col justify-between rounded-2xl border transition-all overflow-hidden bg-white shadow-xs ${isActive
                          ? 'border-indigo-600 ring-2 ring-indigo-500/20 shadow-md'
                          : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                        }`}
                    >
                      {/* Theme Top Preview Bar */}
                      <div
                        className="h-20 p-3.5 flex items-start justify-between relative overflow-hidden"
                        style={{ background: th.heroBg }}
                      >
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-900 shadow-xs"
                          style={{ backgroundColor: th.accentColor }}
                        >
                          <Scissors className="w-3.5 h-3.5" />
                        </div>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-900 shadow-xs">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> {isSo ? 'Hadda' : 'Active'}
                          </span>
                        )}
                      </div>

                      {/* Theme Details */}
                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-bold text-slate-900 text-sm">{th.name}</h4>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                            {th.description}
                          </p>
                        </div>

                        {/* Swatches */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <div className="flex -space-x-1">
                            {th.swatch.map((color, idx) => (
                              <span
                                key={idx}
                                className="w-5 h-5 rounded-full border border-white shadow-xs"
                                style={{ backgroundColor: color }}
                                title={color}
                              />
                            ))}
                          </div>
                          <span
                            className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded"
                            style={{
                              backgroundColor: th.primaryLight,
                              color: th.primaryColor,
                            }}
                          >
                            {isSo ? 'Eeg' : 'Preview'}
                          </span>
                        </div>

                        {/* Action Button */}
                        <button
                          type="button"
                          disabled={isActive || themeSaving || !isSubscriptionActive}
                          onClick={() => handleApplyTheme(th.id)}
                          className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${isActive
                              ? 'bg-slate-100 text-slate-400 cursor-default'
                              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                            }`}
                        >
                          {isActive ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {isSo ? 'La Doortay' : 'Current Theme'}
                            </>
                          ) : (
                            isSo ? 'Dooro Muuqaalkan' : 'Select Theme'
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ==================== SECTION: REPORT PROBLEM (SHOP OWNER ONLY) ==================== */}
      {section === 'support' && (
        <div className="space-y-6">
          {!isShopOwner ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex items-start gap-4">
              <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-amber-900">{isSo ? 'Kaliya Milkiilaha Dukaanka' : 'Shop Owner Only'}</h3>
                <p className="text-sm text-amber-800 mt-1">
                  {isSo
                    ? 'Kaliya Milkiilaha Dukaanka ayaa cilad toos ah u diri kara Maamulka Sare.'
                    : 'Only the Shop Owner can submit problem reports to the Super Admin.'}
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Clean Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                    <MessageSquareWarning className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {isSo ? 'Taageerada & Sheegista Ciladaha' : 'Support & Problem Reporting'}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {isSo
                        ? 'U dir ciladaha ama codsiyadaada si toos ah Maamulka Sare, kalana soco jawaabta halkaan.'
                        : 'Send technical issues or requests directly to the Super Admin and track replies here.'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700">
                    {isSo ? 'Furan' : 'Open'}:{' '}
                    <span className="text-rose-600 font-bold">
                      {supportProblems.filter((p) => p.status !== 'resolved').length}
                    </span>
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700">
                    {isSo ? 'La Xalliyay' : 'Resolved'}:{' '}
                    <span className="text-emerald-600 font-bold">
                      {supportProblems.filter((p) => p.status === 'resolved').length}
                    </span>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                {/* Submit Problem Card */}
                <form
                  onSubmit={handleSubmitProblem}
                  className="xl:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
                >
                  <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60">
                    <h3 className="font-bold text-slate-900 text-sm">{isSo ? 'Sheeg Cilad Cusub' : 'Report a New Problem'}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isSo
                        ? 'Buuxi foomka hoose si farriintaadu u gaarto maamulka sare.'
                        : 'Fill out the form below to send your issue to the platform admin.'}
                    </p>
                  </div>

                  <div className="p-6 space-y-5">
                    {supportSuccess && (
                      <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        {supportSuccess}
                      </div>
                    )}

                    {/* Title */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {isSo ? 'Cinwaanka Ciladda' : 'Problem Title'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        required
                        placeholder={isSo ? 'Tusaale: Daabacaadda warqadda ma shaqeyneyso...' : 'e.g. Receipt printer is not responding...'}
                        value={supportForm.title}
                        onChange={(e) => setSupportForm({ ...supportForm, title: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                      />
                    </div>

                    {/* Category Pills */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-2">
                        {isSo ? 'Nooca Ciladda' : 'Category'}
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { id: 'technical', label: isSo ? 'Farsamo' : 'Technical', sub: isSo ? 'Cilad Nidaam' : 'System issue' },
                          { id: 'billing', label: isSo ? 'Lacag-bixin' : 'Billing', sub: isSo ? 'Biilasha' : 'Payments' },
                          { id: 'feature', label: isSo ? 'Codsi Cusub' : 'Feature', sub: isSo ? 'Horumarin' : 'Enhancement' },
                          { id: 'other', label: isSo ? 'Kuwo Kale' : 'Other', sub: isSo ? 'Arrin Kale' : 'General' },
                        ].map((cat) => {
                          const active = supportForm.category === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => setSupportForm({ ...supportForm, category: cat.id })}
                              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                active
                                  ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/15'
                                  : 'border-slate-200 hover:border-slate-300 bg-white'
                              }`}
                            >
                              <div
                                className={`text-xs font-bold ${
                                  active ? 'text-indigo-700' : 'text-slate-800'
                                }`}
                              >
                                {cat.label}
                              </div>
                              <div className="text-[10px] text-slate-500 truncate">{cat.sub}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Priority Segmented Control */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-2">
                        {isSo ? 'Ahmiyadda' : 'Priority'}
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'low', label: isSo ? 'Hooseysa' : 'Low', sub: isSo ? 'Caadi' : 'Normal', dot: 'bg-slate-400' },
                          { id: 'medium', label: isSo ? 'Dhexdhexaad' : 'Medium', sub: isSo ? 'Muhim' : 'Important', dot: 'bg-amber-500' },
                          { id: 'high', label: isSo ? 'Sareysa' : 'High', sub: isSo ? 'Degdeg ah' : 'Urgent', dot: 'bg-rose-500' },
                        ].map((pri) => {
                          const active = supportForm.priority === pri.id;
                          return (
                            <button
                              key={pri.id}
                              type="button"
                              onClick={() => setSupportForm({ ...supportForm, priority: pri.id })}
                              className={`px-3 py-2 rounded-xl border flex items-center gap-2 transition-all cursor-pointer ${
                                active
                                  ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                                  : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                              }`}
                            >
                              <span className={`w-2 h-2 rounded-full shrink-0 ${pri.dot}`} />
                              <div className="text-left min-w-0">
                                <div className="text-xs font-bold leading-tight">{pri.label}</div>
                                <div
                                  className={`text-[10px] truncate ${
                                    active ? 'text-slate-300' : 'text-slate-400'
                                  }`}
                                >
                                  {pri.sub}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Description */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {isSo ? 'Faahfaahinta Ciladda' : 'Problem Description'} <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        required
                        rows={4}
                        placeholder={isSo ? 'Qor faahfaahinta dhibaatada ku haysata si aan si dhaqso ah kuugu xallinno...' : 'Describe the issue in detail so we can resolve it quickly...'}
                        value={supportForm.description}
                        onChange={(e) =>
                          setSupportForm({ ...supportForm, description: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={supportSending}
                      className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      <Send className="w-4 h-4" />
                      {supportSending
                        ? (isSo ? 'Waa la dirayaa...' : 'Sending...')
                        : (isSo ? 'Dir Ciladda' : 'Send to Super Admin')}
                    </button>
                  </div>
                </form>

                {/* Submitted Problems History */}
                <div className="xl:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">
                        {isSo ? 'Ciladaha Aad Dirtay' : 'Submitted Problems'} ({supportProblems.length})
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {isSo
                          ? 'Halkaan ka arag xaaladda iyo jawaabta Super Admin-ka.'
                          : 'Track status updates and replies from the Super Admin.'}
                      </p>
                    </div>
                  </div>

                  <div className="p-6 space-y-3">
                    {supportProblems.map((p) => (
                      <div
                        key={p._id}
                        className={`p-4 rounded-xl border bg-white space-y-2.5 border-l-4 ${
                          p.status === 'resolved'
                            ? 'border-slate-200 border-l-emerald-500'
                            : p.status === 'in_progress'
                              ? 'border-slate-200 border-l-blue-500'
                              : 'border-slate-200 border-l-rose-500'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-bold text-slate-900 text-sm">{p.title}</h4>
                            <p className="text-[11px] text-slate-400 capitalize mt-0.5">
                              {p.category} · {p.priority} ·{' '}
                              {new Date(p.created_at).toLocaleString()}
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                              p.status === 'resolved'
                                ? 'bg-emerald-50 text-emerald-700'
                                : p.status === 'in_progress'
                                  ? 'bg-blue-50 text-blue-700'
                                  : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {p.status === 'resolved' ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                            {p.status === 'in_progress'
                              ? (isSo ? 'Socota' : 'In Progress')
                              : p.status === 'resolved'
                                ? (isSo ? 'La Xalliyay' : 'Resolved')
                                : (isSo ? 'Furan' : 'Open')}
                          </span>
                        </div>

                        <p className="text-sm text-slate-700 leading-relaxed">{p.description}</p>

                        {p.admin_note && (
                          <div className="p-3 rounded-xl bg-indigo-50/80 border border-indigo-100 text-xs text-indigo-900">
                            <span className="font-bold">{isSo ? 'Jawaabta Maamulka Sare:' : 'Super Admin Reply:'}</span> {p.admin_note}
                          </div>
                        )}
                      </div>
                    ))}

                    {supportProblems.length === 0 && (
                      <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
                        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                          <MessageSquareWarning className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-bold text-slate-700">
                          {isSo ? 'Weli wax cilad ah ma aadan dirin' : 'No problem reports submitted yet'}
                        </p>
                        <p className="text-xs text-slate-400 mt-1 max-w-xs">
                          {isSo
                            ? "Haddii aad la kulanto cilad farsamo ama su'aal ku saabsan nidaamka, foomka dhinaca bidix ka soo dir."
                            : 'If you encounter any technical issue or have a question, use the form on the left to notify us.'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
