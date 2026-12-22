import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, BellRing, CheckCircle2, Clock, X, Scissors } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function DueTodayAutomation() {
  const { user, lang, isSubscriptionActive } = useAuth();
  const isSo = lang === 'so';

  const [dueData, setDueData] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [checkedIds, setCheckedIds] = useState({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const isShopUser = Boolean(user && user.role !== 'super_admin');

  const fetchDue = useCallback(async () => {
    if (!isShopUser) return;
    try {
      const data = await apiFetch('/orders/due-today-check');
      setDueData(data);

      if (Array.isArray(data?.orders)) {
        setCheckedIds((prev) => {
          const next = {};
          for (const o of data.orders) {
            if (prev[o._id] !== undefined) {
              next[o._id] = prev[o._id];
            } else {
              next[o._id] = true;
            }
          }
          return next;
        });

        // Auto-open popup ONLY once per day when there are unconfirmed due-today garments.
        // Once confirmed Ready (or dismissed), it will NOT keep coming back — user can open via Bell icon anytime.
        const todayKey = `due_popup_seen_${user?.id || 'u'}_${new Date().toISOString().slice(0, 10)}`;
        if (data.unconfirmed_count > 0 && !localStorage.getItem(todayKey)) {
          localStorage.setItem(todayKey, '1');
          setModalOpen(true);
        }
      }
    } catch {
      // ignore transient network errors
    }
  }, [isShopUser, user?.id]);

  useEffect(() => {
    fetchDue();
    const timer = setInterval(fetchDue, 60 * 1000);
    const onRefresh = () => fetchDue();
    window.addEventListener('tailor:orders-updated', onRefresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('tailor:orders-updated', onRefresh);
    };
  }, [fetchDue]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  if (!isShopUser) return null;

  const orders = dueData?.orders || [];
  const unconfirmed_count = dueData?.unconfirmed_count || 0;
  const pending_notify_count = dueData?.pending_notify_count || 0;
  const badgeCount = unconfirmed_count > 0 ? unconfirmed_count : pending_notify_count;

  // Calculate earliest remaining minutes for the 1-hour WhatsApp countdown
  const nowMs = Date.now();
  const pendingOrders = orders.filter(
    (o) => o.status === 'ready' && o.ready_notify_at && !o.ready_notified_at
  );
  let minMinutesLeft = null;
  for (const o of pendingOrders) {
    const diffMin = Math.max(1, Math.ceil((new Date(o.ready_notify_at).getTime() - nowMs) / 60000));
    if (minMinutesLeft === null || diffMin < minMinutesLeft) {
      minMinutesLeft = diffMin;
    }
  }

  const toggleOrder = (id) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleConfirm = async () => {
    if (!isSubscriptionActive) return;
    setSaving(true);
    try {
      const ready_order_ids = [];
      const not_ready_order_ids = [];
      for (const o of orders) {
        if (checkedIds[o._id]) ready_order_ids.push(o._id);
        else not_ready_order_ids.push(o._id);
      }
      await apiFetch('/orders/due-today/confirm-ready', {
        method: 'POST',
        body: JSON.stringify({ ready_order_ids, not_ready_order_ids }),
      });
      const todayKey = `due_popup_seen_${user?.id || 'u'}_${new Date().toISOString().slice(0, 10)}`;
      localStorage.setItem(todayKey, '1');
      setModalOpen(false);
      setToast(
        isSo
          ? `${ready_order_ids.length} dhar waa Diyaar — WhatsApp 1 saac kadib ayaa la dirayaa.`
          : `${ready_order_ids.length} garment(s) marked Ready — WhatsApp sends in 1 hour.`
      );
      fetchDue();
      window.dispatchEvent(new CustomEvent('tailor:orders-updated'));
    } catch {
      // ignore
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Clean Notification Bell Button in Top Header */}
      <button
        type="button"
        onClick={() => {
          fetchDue();
          setModalOpen(true);
        }}
        title={isSo ? 'Ogeysiisyada Ballanta Maanta' : "Today's Due Garment Notifications"}
        className={`relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
          unconfirmed_count > 0
            ? 'bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100'
            : pending_notify_count > 0
            ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800'
        }`}
      >
        {unconfirmed_count > 0 ? (
          <BellRing className="w-4 h-4" />
        ) : (
          <Bell className="w-4 h-4" />
        )}
        {badgeCount > 0 && (
          <span
            className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold text-white flex items-center justify-center shadow-xs ${
              unconfirmed_count > 0 ? 'bg-rose-500' : 'bg-emerald-600'
            }`}
          >
            {badgeCount}
          </span>
        )}
      </button>

      {/* Brief Auto-Dismissing Floating Toast (disappears after 4.5s) */}
      {toast &&
        createPortal(
          <div className="fixed bottom-5 right-5 z-[70] max-w-sm bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl text-xs font-semibold flex items-center gap-2.5 no-print">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="flex-1">{toast}</span>
            <button
              type="button"
              onClick={() => setToast('')}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>,
          document.body
        )}

      {/* Due-Today Notification & Ready Confirmation Popup (portaled to body so header blur/overflow never clips it) */}
      {modalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setModalOpen(false)}
          >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    unconfirmed_count > 0
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {unconfirmed_count > 0 ? (
                    <BellRing className="w-5 h-5" />
                  ) : (
                    <Bell className="w-5 h-5" />
                  )}
                </span>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-slate-900">
                    {isSo ? 'Ballamaha Dharka Maanta' : "Today's Due Garments"}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {orders.length === 0
                      ? isSo
                        ? 'Maanta wax ballan dhar ah ma jiraan.'
                        : 'No garments are due for pickup today.'
                      : minMinutesLeft !== null && unconfirmed_count === 0
                      ? isSo
                        ? `Dharka saxan WhatsApp toos ayuu u dirayaa ~${minMinutesLeft} daqiiqo kadib. Haddii mid aan diyaar ahayn, tick-ta ka qaad.`
                        : `Checked garments auto-notify on WhatsApp in ~${minMinutesLeft} min. Untick any not ready.`
                      : isSo
                      ? 'Ma diyaar baa dharka maanta? Ka qaad tick-ta midka aan diyaar ahayn — kuwa saxan 1 saac kadib WhatsApp ayaa la dirayaa.'
                      : 'Are today’s garments ready? Untick any item not ready yet — checked items auto-notify in 1 hour.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="py-8 text-center text-slate-400 space-y-2">
                <CheckCircle2 className="w-9 h-9 mx-auto text-emerald-400" />
                <p className="text-sm font-semibold text-slate-600">
                  {isSo ? 'Dhammaan waa nadiif maanta!' : 'All clear for today!'}
                </p>
              </div>
            ) : (
              <>
                {/* Checklist of Due-Today Garments */}
                <div className="overflow-y-auto space-y-2 pr-1 flex-1">
                  {orders.map((o) => {
                    const checked = Boolean(checkedIds[o._id]);
                    const alreadySent = Boolean(o.ready_notified_at);
                    const minsForItem =
                      o.status === 'ready' && o.ready_notify_at && !alreadySent
                        ? Math.max(
                            1,
                            Math.ceil((new Date(o.ready_notify_at).getTime() - nowMs) / 60000)
                          )
                        : null;

                    return (
                      <label
                        key={o._id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-2xl border cursor-pointer transition-all ${
                          checked
                            ? 'bg-emerald-50/70 border-emerald-200'
                            : 'bg-slate-50 border-slate-200 opacity-75'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={alreadySent}
                            onChange={() => toggleOrder(o._id)}
                            className="w-4 h-4 accent-emerald-600 rounded cursor-pointer shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-sm text-slate-900 truncate">
                                {o.garment_name_snapshot}
                              </span>
                              <span className="font-mono text-[10px] font-bold text-indigo-700 bg-white border border-indigo-100 px-1.5 py-0.5 rounded">
                                {o.order_number}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 truncate">
                              {o.customer_id?.name || '-'} · {o.customer_id?.phone || '-'}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          {alreadySent ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                              <CheckCircle2 className="w-3 h-3" />
                              {isSo ? 'WA la diray' : 'WA Sent'}
                            </span>
                          ) : minsForItem !== null && checked ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                              <Clock className="w-3 h-3" />
                              WA ~{minsForItem}m
                            </span>
                          ) : checked ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                              <Scissors className="w-3 h-3" />
                              {isSo ? 'Diyaar' : 'Ready'}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold">
                              {isSo ? 'Diyaar ma aha' : 'Not ready'}
                            </span>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    {isSo ? 'Xir' : 'Close'}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleConfirm}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {saving
                      ? isSo
                        ? 'Kaydinaya...'
                        : 'Saving...'
                      : isSo
                      ? 'Haa, Xaqiiji Diyaar'
                      : 'Yes, Confirm Ready'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
