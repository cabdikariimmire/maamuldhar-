import React, { useEffect, useState } from 'react';
import { NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Scissors,
  Layers,
  Clock,
  Receipt,
  BarChart3,
  Settings,
  ShieldCheck,
  Bell,
  MessageSquareWarning,
  MessageCircle,
  LogOut,
  Globe,
  AlertTriangle,
  Building2,
  Store,
  ChevronDown,
  UserCog,
  Palette,
  Menu,
  X,
  Download,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api/client';
import DueTodayAutomation from './DueTodayAutomation';
import PwaInstallPrompt from './PwaInstallPrompt';

export default function Layout() {
  const {
    user,
    tenant,
    isSubscriptionActive,
    branches,
    selectedBranchId,
    setSelectedBranchId,
    lang,
    toggleLang,
    t,
    logout,
    theme,
  } = useAuth();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [unresolvedProblems, setUnresolvedProblems] = useState(0);
  const [billingNotices, setBillingNotices] = useState([]);
  const [billingCountdown, setBillingCountdown] = useState(0); // > 0 shows full-screen 15s takeover
  const [announcements, setAnnouncements] = useState([]);
  const [dismissedAnnIds, setDismissedAnnIds] = useState({});
  const [installPrompt, setInstallPrompt] = useState(null);
  const isSuperAdmin = user?.role === 'super_admin';
  const isTailor = user?.role === 'tailor';
  const isShopOwner = user?.role === 'shop_owner';
  const canManage = isShopOwner || user?.role === 'manager';
  const location = useLocation();
  const isSo = lang === 'so';

  const roleLabel = (r) => {
    if (!isSo) return r?.replace('_', ' ');
    const map = {
      super_admin: 'Maamulaha Guud',
      shop_owner: 'Milkiilaha Dukaanka',
      manager: 'Maamule',
      tailor: 'Harqaanle',
      receptionist: 'Soo-dhaweeye',
      cashier: 'Khasnaji',
    };
    return map[r] || r?.replace('_', ' ');
  };

  useEffect(() => {
    if (billingCountdown <= 0) return;
    const tmr = setTimeout(() => setBillingCountdown((c) => c - 1), 1000);
    return () => clearTimeout(tmr);
  }, [billingCountdown]);

  useEffect(() => {
    if (!isShopOwner || !tenant?._id) return;
    const hourly = setInterval(() => {
      if (billingNotices.length > 0) {
        const key = `billing_fs_${tenant._id}`;
        const last = Number(localStorage.getItem(key) || 0);
        if (Date.now() - last >= 3600 * 1000) {
          localStorage.setItem(key, String(Date.now()));
          setBillingCountdown(15);
        }
      }
    }, 60 * 1000);
    return () => clearInterval(hourly);
  }, [isShopOwner, tenant?._id, billingNotices.length]);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  useEffect(() => {
    if (isSuperAdmin) {
      apiFetch('/super-admin/notifications/summary')
        .then((res) =>
          setUnresolvedProblems(
            (res?.unresolved_problems_count || 0) + (res?.unpaid_current_month_count || 0)
          )
        )
        .catch(() => {});
    } else {
      apiFetch('/support/announcements')
        .then((res) => setAnnouncements(Array.isArray(res) ? res : []))
        .catch(() => {});
      if (isShopOwner) {
        apiFetch('/support/billing-notices')
          .then((res) => {
            const list = Array.isArray(res) ? res : [];
            setBillingNotices(list);
            if (list.length > 0 && tenant?._id) {
              const key = `billing_fs_${tenant._id}`;
              const last = Number(localStorage.getItem(key) || 0);
              if (!last || Date.now() - last >= 3600 * 1000) {
                localStorage.setItem(key, String(Date.now()));
                setBillingCountdown(15);
              }
            }
          })
          .catch(() => {});
      }
    }
  }, [isSuperAdmin, isShopOwner, location.pathname]);

  const shopLinks = [
    { to: '/', label: t('navDashboard'), icon: LayoutDashboard, end: true },
    ...(!isTailor ? [{ to: '/customers', label: t('navCustomers'), icon: Users }] : []),
    { to: '/orders', label: t('navOrders'), icon: Scissors },
    ...(!isTailor ? [{ to: '/fabrics', label: t('navFabrics'), icon: Layers }] : []),
    ...(!isTailor ? [{ to: '/debts', label: t('navDebts'), icon: Clock }] : []),
    ...(canManage ? [{ to: '/expenses', label: t('navExpenses'), icon: Receipt }] : []),
    ...(canManage ? [{ to: '/reports', label: t('navReports'), icon: BarChart3 }] : []),
    ...(canManage ? [{ to: isShopOwner ? '/settings/profile' : '/settings/branches', label: t('navSettings'), icon: Settings, matchPrefix: '/settings' }] : []),
  ];

  const adminLinks = [
    { to: '/super-admin', label: t('navSuperAdmin'), icon: ShieldCheck, end: true },
    { to: '/super-admin/reports', label: isSo ? 'Warbixinnada' : 'Report', icon: BarChart3 },
    {
      to: '/super-admin/notifications',
      label: isSo ? 'Ogeysiisyada & Lacagta' : 'Notifications',
      icon: Bell,
      badge: unresolvedProblems,
    },
    {
      to: '/super-admin/whatsapp',
      label: isSo ? 'WhatsApp OTP' : 'WhatsApp OTP',
      icon: MessageCircle,
    },
  ];

  const links = isSuperAdmin ? adminLinks : shopLinks;
  const initials = (user?.name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const renderNavItems = () => (
    <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
      {links.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileSidebarOpen(false)}
            className={({ isActive }) => {
              const active = item.matchPrefix
                ? location.pathname.startsWith(item.matchPrefix)
                : isActive;
              return `group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all ${
                active
                  ? 'bg-white/10 text-white shadow-inner'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`;
            }}
          >
            {({ isActive }) => {
              const active = item.matchPrefix
                ? location.pathname.startsWith(item.matchPrefix)
                : isActive;
              return (
                <>
                  {active && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gold-400" />
                  )}
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      active
                        ? 'bg-indigo-500 text-white'
                        : 'bg-white/5 text-slate-400 group-hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                      {item.badge}
                    </span>
                  )}
                </>
              );
            }}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-slate-50/70 overflow-x-hidden">
      {/* Desktop Sticky Sidebar */}
      <aside
        className="hidden lg:flex w-72 shrink-0 flex-col text-slate-100 sticky top-0 h-screen z-20"
        style={{
          background: theme?.sidebarBg || 'linear-gradient(180deg, #0b1f24 0%, #08171b 100%)',
        }}
      >
        <div className="px-6 pt-7 pb-6">
          <div className="flex items-center gap-3">
            {!isSuperAdmin && tenant?.logo_url ? (
              <img
                src={tenant.logo_url}
                alt={tenant.name}
                className="w-11 h-11 rounded-2xl object-cover shadow-lg shadow-black/30 bg-white shrink-0"
              />
            ) : (
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-lg shadow-black/30 text-ink shrink-0"
                style={{
                  backgroundColor: theme?.accentColor || '#e8b84a',
                }}
              >
                <Scissors className="w-5 h-5 text-slate-900" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-extrabold text-[17px] tracking-tight leading-tight truncate">
                {isSuperAdmin ? (
                  <>
                    Maamul<span style={{ color: theme?.accentColor || '#e8b84a' }}>Dhar</span>
                  </>
                ) : (
                  tenant?.name || 'MaamulDhar'
                )}
              </h1>
              <p className="text-[11px] text-slate-400 truncate">
                {isSuperAdmin
                  ? isSo
                    ? 'Maamulka Guud'
                    : 'Platform Control'
                  : user?.role === 'shop_owner'
                    ? tenant?.owner_name || user?.name
                    : user?.name || tenant?.address || t('tagline')}
              </p>
            </div>
          </div>
        </div>

        <div className="px-6 pb-2 text-[10px] font-semibold tracking-[0.14em] uppercase text-slate-500">
          {isSo ? 'Liiska' : 'Menu'}
        </div>
        {renderNavItems()}
      </aside>

      {/* Mobile Drawer Backdrop & Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside
            className="relative z-50 w-72 max-w-[82vw] flex flex-col text-slate-100 h-full shadow-2xl transition-transform"
            style={{
              background: theme?.sidebarBg || 'linear-gradient(180deg, #0b1f24 0%, #08171b 100%)',
            }}
          >
            <div className="px-5 pt-5 pb-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                {!isSuperAdmin && tenant?.logo_url ? (
                  <img
                    src={tenant.logo_url}
                    alt={tenant.name}
                    className="w-9 h-9 rounded-xl object-cover bg-white shrink-0"
                  />
                ) : (
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-ink shrink-0"
                    style={{
                      backgroundColor: theme?.accentColor || '#e8b84a',
                    }}
                  >
                    <Scissors className="w-4 h-4 text-slate-900" />
                  </div>
                )}
                <div className="min-w-0">
                  <h1 className="font-extrabold text-base tracking-tight leading-tight truncate">
                    {isSuperAdmin ? (
                      <>
                        Maamul<span style={{ color: theme?.accentColor || '#e8b84a' }}>Dhar</span>
                      </>
                    ) : (
                      tenant?.name || 'MaamulDhar'
                    )}
                  </h1>
                  <p className="text-[10px] text-slate-400 truncate max-w-[140px]">
                    {isSuperAdmin
                      ? isSo
                        ? 'Maamulka Guud'
                        : 'Platform'
                      : user?.role === 'shop_owner'
                        ? tenant?.owner_name || user?.name
                        : user?.name || tenant?.address || t('tagline')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 pt-3 pb-2 text-[10px] font-semibold tracking-[0.14em] uppercase text-slate-500">
              {isSo ? 'Liiska' : 'Menu'}
            </div>
            {renderNavItems()}

            {/* Mobile Drawer Footer */}
            <div className="p-4 border-t border-white/10 space-y-3 bg-black/20">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-indigo-500 flex items-center justify-center font-bold text-xs text-white shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{user?.name}</p>
                    <p className="text-[10px] text-slate-400 capitalize truncate">
                      {roleLabel(user?.role)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleLang}
                  className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-bold text-white cursor-pointer shrink-0"
                >
                  {lang === 'en' ? 'EN' : 'SO'}
                </button>
              </div>
              <button
                type="button"
                onClick={logout}
                className="w-full py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t('logout')}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-14 sm:h-16 sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/70 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-3 flex-1 min-w-0">
            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-1.5 sm:p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0"
              title="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {!isSuperAdmin && branches.length > 0 && (
              <div className="flex items-center gap-1 sm:gap-1.5 pl-2 sm:pl-3 pr-1.5 py-1 sm:py-1.5 rounded-xl bg-slate-100/80 border border-slate-200 min-w-0 max-w-[140px] sm:max-w-none">
                <Building2 className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-indigo-600 shrink-0" />
                {user?.branch_id ? (
                  <span className="text-xs sm:text-sm font-semibold text-slate-700 truncate pr-1">
                    {branches.find((b) => b._id === user.branch_id)?.name || t('branch')}
                  </span>
                ) : (
                  <select
                    value={selectedBranchId}
                    onChange={(e) => setSelectedBranchId(e.target.value)}
                    className="w-full min-w-0 text-xs sm:text-sm font-semibold border-0 bg-transparent text-slate-700 py-0.5 pr-3 sm:pr-6 focus:ring-0 cursor-pointer truncate"
                  >
                    <option value="">{tenant?.name || t('allBranches')}</option>
                    {branches.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {isSuperAdmin && (
              <div className="hidden sm:flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600">
                <Store className="w-4 h-4 text-indigo-600" />{' '}
                {isSo ? 'Nidaamka Dukaamada Badan' : 'Multi-Tenant Platform'}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            {installPrompt && (
              <button
                type="button"
                onClick={async () => {
                  installPrompt.prompt();
                  await installPrompt.userChoice;
                  setInstallPrompt(null);
                }}
                className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] sm:text-[11px] font-extrabold shadow-xs cursor-pointer"
                title={isSo ? 'Ku rakib App-ka' : 'Install App'}
              >
                <Download className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span>Install</span>
              </button>
            )}
            {!isSuperAdmin && <DueTodayAutomation />}
            <span className="hidden sm:inline-flex text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
              USD $
            </span>
            <button
              onClick={toggleLang}
              className="flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full border border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50 text-[11px] sm:text-xs font-bold text-slate-700 cursor-pointer"
            >
              <Globe className="hidden sm:block w-3.5 h-3.5 text-indigo-600" />
              <span className={lang === 'en' ? 'text-indigo-700' : 'text-slate-400'}>EN</span>
              <span className="text-slate-300">|</span>
              <span className={lang === 'so' ? 'text-indigo-700' : 'text-slate-400'}>SO</span>
            </button>

            <div className="hidden sm:block h-6 w-px bg-slate-200 mx-0.5" />

            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((o) => !o)}
                className="flex items-center gap-1.5 pl-0.5 pr-1 py-0.5 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
                title={user?.name}
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#133C31] to-[#1E5949] flex items-center justify-center font-bold text-xs text-white shrink-0 shadow-xs">
                  {initials}
                </div>
                <div className="hidden md:block leading-tight text-left">
                  <p className="text-xs font-bold text-slate-800 max-w-[120px] truncate">{user?.name}</p>
                  <p className="text-[10px] text-slate-500 capitalize">
                    {roleLabel(user?.role)}
                  </p>
                </div>
                <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-slate-400" />
              </button>

              {userMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setUserMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-slate-200 shadow-xl py-2 z-50">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="text-xs font-extrabold text-slate-900 truncate">{user?.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{roleLabel(user?.role)}</p>
                    </div>
                    {!isSuperAdmin && !isTailor && (
                      <Link
                        to="/settings"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Settings className="w-4 h-4 text-slate-500" />
                        <span>{t('navSettings')}</span>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{t('logout')}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Read-Only Subscription Alert Banner */}
        {!isSuperAdmin && !isSubscriptionActive && (
          <div className="mx-3.5 sm:mx-6 lg:mx-8 mt-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 p-3 sm:px-5 sm:py-3.5 flex items-center gap-3 text-amber-900 text-xs sm:text-sm">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600" />
            </div>
            <span className="font-medium">{t('subscriptionExpiredBanner')}</span>
            <span className="ml-auto px-2 py-0.5 text-[10px] sm:text-[11px] font-bold bg-amber-200 text-amber-900 rounded-full whitespace-nowrap">
              {t('readOnlyMode')}
            </span>
          </div>
        )}

        {/* Super Admin Top Broadcast Messages for Shops */}
        {!isSuperAdmin &&
          announcements
            .filter((a) => !dismissedAnnIds[a._id])
            .map((a) => {
              const toneCls =
                a.tone === 'warning'
                  ? 'from-amber-50 to-orange-50 border-amber-300 text-amber-950'
                  : a.tone === 'success'
                  ? 'from-emerald-50 to-teal-50 border-emerald-300 text-emerald-950'
                  : 'from-indigo-50 to-sky-50 border-indigo-200 text-indigo-950';
              return (
                <div
                  key={a._id}
                  className={`mx-3.5 sm:mx-6 lg:mx-8 mt-3 rounded-2xl bg-gradient-to-r border px-4 py-3 flex items-start justify-between gap-3 text-xs sm:text-sm shadow-2xs ${toneCls}`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Bell className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      {a.title && <p className="font-extrabold">{a.title}</p>}
                      <p className="text-xs leading-relaxed opacity-90">{a.message}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDismissedAnnIds((p) => ({ ...p, [a._id]: true }))}
                    className="p-1 rounded-lg hover:bg-black/5 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}

        {/* Billing Payment Due Notification Banner (Shop Owner) */}
        {isShopOwner && billingNotices.length > 0 && (
          <div className="mx-3.5 sm:mx-6 lg:mx-8 mt-4 rounded-2xl bg-gradient-to-r from-rose-50 to-amber-50 border border-rose-200 p-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-950 text-xs sm:text-sm shadow-xs">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <div className="font-bold text-rose-900">
                  {isSo
                    ? `Ogeysiis Lacag-Bixin (Bisha: ${billingNotices.map((n) => n.billing_period).join(', ')})`
                    : `Payment Due Notice (${billingNotices.map((n) => n.billing_period).join(', ')})`}
                </div>
                <p className="text-xs text-rose-800 mt-0.5">
                  {billingNotices[0]?.notify_message ||
                    (isSo
                      ? 'Fadlan bixi lacagta bisha si aad u sii wadato adeegga.'
                      : 'Please pay your monthly platform fee to continue uninterrupted service.')}
                  {Number(billingNotices[0]?.amount_usd) > 0 && (
                    <span className="ml-1.5 font-bold">
                      ({isSo ? 'Lacagta' : 'Amount'}: ${Number(billingNotices[0].amount_usd).toFixed(2)})
                    </span>
                  )}
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-rose-600 text-white self-start sm:self-center whitespace-nowrap">
              {isSo ? 'Aan La Bixin' : 'Unpaid'}
            </span>
          </div>
        )}

        {/* Dynamic Page Content */}
        <main className="flex-1 p-3 sm:p-5 lg:p-8 pb-24 lg:pb-8 overflow-y-auto min-w-0">
          <div className="max-w-7xl mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>

      <PwaInstallPrompt
        isSo={isSo}
        installPrompt={installPrompt}
        onClearPrompt={() => setInstallPrompt(null)}
      />

      {/* Full-Screen 15-Second Billing Takeover (repeats every 1 hour until paid) */}
      {isShopOwner && billingCountdown > 0 && billingNotices.length > 0 && (
        <div className="fixed inset-0 z-[80] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-5 no-print">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 text-center space-y-5 shadow-2xl border border-rose-200">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <Bell className="w-8 h-8 animate-bounce" />
            </div>
            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-extrabold">
                {isSo
                  ? `Ogeysiis Lacag-Bixin (${billingNotices.map((n) => n.billing_period).join(', ')})`
                  : `Payment Due (${billingNotices.map((n) => n.billing_period).join(', ')})`}
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {isSo ? 'Fadlan Bixi Lacagta Bisha' : 'Monthly Fee Payment Required'}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {billingNotices[0]?.notify_message ||
                  (isSo
                    ? 'Fadlan bixi lacagta bisha si adeegga dukaankaagu uusan u istaagin.'
                    : 'Please pay your monthly platform fee to keep your shop active.')}
              </p>
              {Number(billingNotices[0]?.amount_usd) > 0 && (
                <p className="text-2xl font-extrabold text-rose-600 pt-1">
                  ${Number(billingNotices[0].amount_usd).toFixed(2)}
                </p>
              )}
            </div>
            <div className="p-3 rounded-2xl bg-slate-100 text-xs font-bold text-slate-600">
              {isSo
                ? `Shaashaddani waxay iskeed u xirmaysaa ${billingCountdown} ilbiriqsi kadib...`
                : `Returning to dashboard in ${billingCountdown}s...`}
            </div>
          </div>
        </div>
      )}

      {/* Auto-Suspended Full Lock Screen (blocks usage until Super Admin reopens) */}
      {!isSuperAdmin && !isSubscriptionActive && (
        <div className="fixed inset-0 z-[90] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-5 no-print">
          <div className="bg-white rounded-3xl max-w-md w-full p-7 text-center space-y-5 shadow-2xl border border-rose-200">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">
              {isSo ? 'Nidaamka Dukaanka Waa La Hakiyey' : 'Shop Account Suspended'}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {isSo
                ? 'Akoonka dukaankaaga si toos ah ayaa loo hakiyey maadaama lacagta bisha aan la bixin. Fadlan la xiriir maamulka guud si laguu furo.'
                : 'Your shop account has been suspended due to unpaid monthly billing. Please contact the administrator to reactivate your account.'}
            </p>
            <button
              type="button"
              onClick={logout}
              className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
            >
              {t('logout')}
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1 py-1.5 flex items-center justify-around shadow-lg no-print">
        {(isSuperAdmin
          ? [
              { to: '/super-admin', label: isSo ? 'Dukaamada' : 'Platform', icon: ShieldCheck, end: true },
              { to: '/super-admin/reports', label: isSo ? 'Warbixin' : 'Report', icon: BarChart3 },
              {
                to: '/super-admin/notifications',
                label: isSo ? 'Ogeysiis' : 'Alerts',
                icon: Bell,
                badge: unresolvedProblems,
              },
            ]
          : isTailor
            ? [
                { to: '/', label: lang === 'so' ? 'Xogta' : 'Home', icon: LayoutDashboard, end: true },
                { to: '/orders', label: lang === 'so' ? 'Dalabka' : 'Orders', icon: Scissors },
              ]
            : [
                { to: '/', label: lang === 'so' ? 'Xogta' : 'Home', icon: LayoutDashboard, end: true },
                { to: '/orders', label: lang === 'so' ? 'Dalabka' : 'Orders', icon: Scissors },
                { to: '/customers', label: lang === 'so' ? 'Macaamiil' : 'Clients', icon: Users },
                { to: '/fabrics', label: lang === 'so' ? 'Dharka' : 'Fabrics', icon: Layers },
                { to: '/debts', label: lang === 'so' ? 'Deymaha' : 'Debts', icon: Receipt },
                { to: '/reports', label: lang === 'so' ? 'Warbixin' : 'Report', icon: BarChart3 },
              ]
        ).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 px-0.5 py-1 rounded-xl text-[10px] font-semibold transition-colors ${
                  isActive ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute -top-1.5 w-5 h-1 rounded-full bg-indigo-600" />
                  )}
                  <div
                    className={`p-1 rounded-lg transition-colors ${
                      isActive ? 'bg-indigo-50 text-indigo-600' : ''
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="whitespace-nowrap tracking-tight truncate max-w-full">{item.label}</span>
                  {item.badge > 0 && (
                    <span className="absolute top-0.5 right-2 px-1 min-w-[16px] h-4 flex items-center justify-center rounded-full text-[9px] font-bold bg-rose-500 text-white">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
