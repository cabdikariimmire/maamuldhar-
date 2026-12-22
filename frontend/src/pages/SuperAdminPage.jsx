import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Plus, Ban, CheckCircle, Palette } from 'lucide-react';
import { THEMES, getTheme } from '../theme/themes';

export default function SuperAdminPage() {
  const { lang, t } = useAuth();
  const isSo = lang === 'so';
  const [dashboard, setDashboard] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [showNewShop, setShowNewShop] = useState(false);
  const [themeTarget, setThemeTarget] = useState(null);
  const [error, setError] = useState('');

  const [shopForm, setShopForm] = useState({
    shop_name: '',
    owner_name: '',
    owner_phone: '',
    email: '',
    address: '',
    username: '',
    password: '',
    main_branch_name: 'Main Branch',
    theme: 'emerald_gold',
  });

  const loadData = async () => {
    try {
      const [dash, tList] = await Promise.all([
        apiFetch('/super-admin/dashboard'),
        apiFetch('/super-admin/tenants'),
      ]);
      setDashboard(dash);
      setTenants(tList);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateShop = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/super-admin/tenants', {
        method: 'POST',
        body: JSON.stringify(shopForm),
      });
      setShowNewShop(false);
      setShopForm({
        shop_name: '',
        owner_name: '',
        owner_phone: '',
        email: '',
        address: '',
        username: '',
        password: '',
        main_branch_name: 'Main Branch',
        theme: 'emerald_gold',
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleStatus = async (tenant) => {
    const nextStatus = tenant.status === 'active' ? 'suspended' : 'active';
    await apiFetch(`/super-admin/tenants/${tenant._id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    loadData();
  };

  const handleUpdateTheme = async (tenantId, themeId) => {
    setError('');
    try {
      await apiFetch(`/super-admin/tenants/${tenantId}/theme`, {
        method: 'PATCH',
        body: JSON.stringify({ theme: themeId }),
      });
      setThemeTarget(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">{t('navSuperAdmin')}</h2>
        <button
          onClick={() => setShowNewShop(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t('createShop')}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {dashboard && (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200">
            <p className="text-[11px] sm:text-xs text-slate-500 truncate">{t('totalShops')}</p>
            <p className="text-lg sm:text-2xl font-bold text-slate-900 mt-1">{dashboard.total_shops}</p>
          </div>
          <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200">
            <p className="text-[11px] sm:text-xs text-slate-500 truncate">{t('activeShops')}</p>
            <p className="text-lg sm:text-2xl font-bold text-emerald-600 mt-1">{dashboard.active_shops}</p>
          </div>
          <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200">
            <p className="text-[11px] sm:text-xs text-slate-500 truncate">{isSo ? 'Dukaamada La Xiray' : 'Suspended Shops'}</p>
            <p className="text-lg sm:text-2xl font-bold text-amber-600 mt-1">{dashboard.suspended_shops ?? 0}</p>
          </div>
        </div>
      )}

      {/* Tenants Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 font-semibold text-sm text-slate-800">
          {isSo ? 'Dukaamada Harqaanka ee Diiwaangashan' : 'Registered Tailor Shops'}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">{isSo ? 'Dukaanka' : 'Shop'}</th>
                <th className="px-5 py-3">{isSo ? 'Muuqaalka' : 'Theme'}</th>
                <th className="px-5 py-3">{isSo ? 'Milkiilaha' : 'Owner'}</th>
                <th className="px-5 py-3">{isSo ? 'Laamaha' : 'Branches'}</th>
                <th className="px-5 py-3">{t('status')}</th>
                <th className="px-5 py-3 text-right">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {tenants.map((shop) => (
                <tr key={shop._id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-medium text-slate-900">{shop.name}</td>
                  <td className="px-5 py-3">
                    {(() => {
                      const th = getTheme(shop.theme);
                      return (
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-1">
                            {th.swatch.map((c, i) => (
                              <span
                                key={i}
                                className="w-3.5 h-3.5 rounded-full border border-white"
                                style={{ backgroundColor: c }}
                              />
                            ))}
                          </div>
                          <span className="text-xs font-semibold text-slate-700">{th.name}</span>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    <div>{shop.owner_name}</div>
                    <div className="text-xs text-slate-400">{shop.owner_phone}</div>
                  </td>
                  <td className="px-5 py-3 text-slate-700">{shop.branch_count}</td>
                  <td className="px-5 py-3">
                    {shop.status === 'active' ? (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                        {isSo ? 'Shaqeynaya' : 'Active'}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700">
                        {isSo ? 'La Xiray' : 'Suspended'}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right space-x-2">
                    <button
                      onClick={() => setThemeTarget(shop)}
                      title={isSo ? 'Beddel muuqaalka dukaanka' : 'Change shop theme'}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-medium cursor-pointer"
                    >
                      <Palette className="w-3 h-3 text-indigo-600" />
                      {isSo ? 'Muuqaal' : 'Theme'}
                    </button>
                    <button
                      onClick={() => handleToggleStatus(shop)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-medium cursor-pointer"
                    >
                      {shop.status === 'active' ? (
                        <>
                          <Ban className="w-3 h-3 text-red-500" />
                          {t('suspend')}
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          {t('reactivate')}
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create New Shop Modal */}
      {showNewShop && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreateShop}
            className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="font-bold text-lg text-slate-900">{t('createShop')}</h3>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder={isSo ? 'Magaca Dukaanka' : 'Shop Name'}
                value={shopForm.shop_name}
                onChange={(e) => setShopForm({ ...shopForm, shop_name: e.target.value })}
                className="col-span-2 px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                required
                placeholder={isSo ? 'Magaca Milkiilaha' : 'Owner Name'}
                value={shopForm.owner_name}
                onChange={(e) => setShopForm({ ...shopForm, owner_name: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                required
                placeholder={isSo ? 'Telefoonka Milkiilaha' : 'Owner Phone'}
                value={shopForm.owner_phone}
                onChange={(e) => setShopForm({ ...shopForm, owner_phone: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                required
                placeholder={isSo ? 'Magaca Gelidda' : 'Login Username'}
                value={shopForm.username}
                onChange={(e) => setShopForm({ ...shopForm, username: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                required
                type="password"
                placeholder={isSo ? 'Furaha Sirta ee Hore' : 'Initial Password'}
                value={shopForm.password}
                onChange={(e) => setShopForm({ ...shopForm, password: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                placeholder={isSo ? 'Magaca Laanta Ugu Weyn' : 'Main Branch Name'}
                value={shopForm.main_branch_name}
                onChange={(e) => setShopForm({ ...shopForm, main_branch_name: e.target.value })}
                className="col-span-2 px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />

              <div className="col-span-2 pt-2">
                <label className="block text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-indigo-600" />
                  {isSo ? 'Dooro Naqshadda Dukaanka (7 Themes):' : 'Choose Shop Design (7 Unique Themes):'}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                  {Object.values(THEMES).map((th) => {
                    const isSelected = shopForm.theme === th.id;
                    return (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => setShopForm({ ...shopForm, theme: th.id })}
                        className={`text-left p-2.5 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20 shadow-sm'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-bold text-slate-900 truncate">{th.name}</p>
                          <p className="text-[10px] text-slate-500 truncate">{th.description}</p>
                        </div>
                        <div className="flex -space-x-1 shrink-0">
                          {th.swatch.map((c, idx) => (
                            <span
                              key={idx}
                              className="w-4 h-4 rounded-full border border-white shadow-xs"
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewShop(false)}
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

      {/* Theme Selection Modal */}
      {themeTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg text-slate-900">
                  {isSo ? 'Beddel Muuqaalka' : 'Change Theme'}: {themeTarget.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {isSo
                    ? 'Dooro mid ka mid ah 7-da naqshadood si toos ah loogu dabaqo dukaankan.'
                    : 'Choose one of the 7 themes to apply directly to this shop.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
              {Object.values(THEMES).map((th) => {
                const isSelected = (themeTarget.theme || 'emerald_gold') === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => handleUpdateTheme(themeTarget._id, th.id)}
                    className={`text-left p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-bold text-slate-900 truncate">{th.name}</p>
                      <p className="text-[10px] text-slate-500 truncate">{th.description}</p>
                    </div>
                    <div className="flex -space-x-1 shrink-0">
                      {th.swatch.map((c, idx) => (
                        <span
                          key={idx}
                          className="w-4 h-4 rounded-full border border-white shadow-xs"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setThemeTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer"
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
