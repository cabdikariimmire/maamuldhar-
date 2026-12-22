import React, { useEffect, useState } from 'react';
import { Download, X, Smartphone, Share, MoreVertical } from 'lucide-react';

export default function PwaInstallPrompt({ isSo = false, installPrompt, onClearPrompt }) {
  const [visible, setVisible] = useState(false);

  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.navigator?.standalone === true);

  const isIos =
    typeof navigator !== 'undefined' &&
    /iphone|ipad|ipod/i.test(navigator.userAgent || '');

  const isMobile =
    typeof navigator !== 'undefined' &&
    /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent || '');

  useEffect(() => {
    if (isStandalone) return;
    if (sessionStorage.getItem('pwa_popup_dismissed') === '1') return;

    if (installPrompt) {
      setVisible(true);
      return;
    }

    // On mobile browsers where beforeinstallprompt doesn't fire (iOS or HTTP LAN), show helpful popup
    if (isMobile) {
      const timer = setTimeout(() => {
        if (sessionStorage.getItem('pwa_popup_dismissed') !== '1') {
          setVisible(true);
        }
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [installPrompt, isStandalone, isMobile]);

  if (!visible || isStandalone) return null;

  const dismiss = () => {
    sessionStorage.setItem('pwa_popup_dismissed', '1');
    setVisible(false);
  };

  const handleInstall = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        onClearPrompt?.();
        setVisible(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4 no-print">
      <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/icons/icon-192.png"
              alt="MaamulDhar"
              className="w-12 h-12 rounded-2xl shadow-md shrink-0"
            />
            <div>
              <h3 className="font-extrabold text-base text-slate-900 leading-tight">
                {isSo ? 'Ku Soo Dego App-ka MaamulDhar' : 'Install MaamulDhar App'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isSo
                  ? 'Shaashadda taleefankaaga ku dar si aad hal taabasho uga furto.'
                  : 'Add to your home screen for fast, full-screen access.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {installPrompt ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={dismiss}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              {isSo ? 'Hadhow' : 'Later'}
            </button>
            <button
              type="button"
              onClick={handleInstall}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-sm cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {isSo ? 'Ku Soo Dego' : 'Install Now'}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <Smartphone className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{isSo ? 'Sida aad ugu soo dejinayso:' : 'How to install on your phone:'}</span>
              </div>
              {isIos ? (
                <p className="text-[11.5px] leading-relaxed text-slate-600 flex items-center gap-1.5 flex-wrap">
                  <span>1. {isSo ? 'Taabo' : 'Tap'}</span>
                  <Share className="w-3.5 h-3.5 text-indigo-600 inline" />
                  <span>(Share) → 2.</span>
                  <strong className="text-slate-900">Add to Home Screen</strong>
                </p>
              ) : (
                <p className="text-[11.5px] leading-relaxed text-slate-600 flex items-center gap-1.5 flex-wrap">
                  <span>1. {isSo ? 'Taabo' : 'Tap'}</span>
                  <MoreVertical className="w-3.5 h-3.5 text-slate-700 inline" />
                  <span>(Chrome Menu) → 2.</span>
                  <strong className="text-slate-900">Add to Home screen</strong>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={dismiss}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              {isSo ? 'Waan Fahmay' : 'Got it'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
