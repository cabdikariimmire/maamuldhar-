import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Eye, EyeOff, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api/client';
import BotanicalPaperCut from '../components/BotanicalPaperCut';

export default function LoginPage() {
  const { login, lang, toggleLang, t } = useAuth();
  const isSo = lang === 'so';
  const navigate = useNavigate();

  // 'login' | 'forgot-request' | 'forgot-verify'
  const [mode, setMode] = useState('login');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password OTP states
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [maskedPhone, setMaskedPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const data = await login(identifier, password);
      navigate(data.user.role === 'super_admin' ? '/super-admin' : '/');
    } catch (err) {
      setError(err.message || (isSo ? 'Gelitaanku wuu fashilmay' : 'Login failed'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const res = await apiFetch('/auth/forgot-password/request', {
        method: 'POST',
        body: JSON.stringify({ identifier: resetIdentifier }),
      });
      setMaskedPhone(res.masked_phone || '');
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setMode('forgot-verify');
    } catch (err) {
      setError(
        err.message ||
          (isSo
            ? 'Dirista OTP-ga way fashilantay. Hubi in WhatsApp ku xiran yahay.'
            : 'Failed to send OTP. Ensure WhatsApp is connected.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (newPassword.length < 6) {
      setError(
        isSo
          ? 'Furaha cusub waa inuu ahaadaa ugu yaraan 6 xaraf'
          : 'New password must be at least 6 characters'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(isSo ? 'Labada fure isma waafaqsana' : 'Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch('/auth/forgot-password/reset', {
        method: 'POST',
        body: JSON.stringify({
          identifier: resetIdentifier,
          otp: otp.trim(),
          new_password: newPassword,
        }),
      });
      setIdentifier(resetIdentifier);
      setPassword('');
      setMode('login');
      setSuccessMsg(
        isSo
          ? 'Furaha sirta waa la beddelay! Hadda waad gali kartaa.'
          : 'Password reset successfully! You can now log in.'
      );
    } catch (err) {
      setError(err.message || (isSo ? 'OTP-gu waa khalad ama wuu dhacay' : 'Invalid or expired OTP'));
    } finally {
      setSubmitting(false);
    }
  };

  const openForgotFlow = () => {
    setError('');
    setSuccessMsg('');
    setResetIdentifier(identifier);
    setMode('forgot-request');
  };

  const backToLogin = () => {
    setError('');
    setMode('login');
  };

  const renderFormContent = () => {
    if (mode === 'forgot-request') {
      return (
        <div className="w-full max-w-[270px] mx-auto">
          <button
            type="button"
            onClick={backToLogin}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5B655F] hover:text-[#1A241F] cursor-pointer mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {isSo ? 'Ku noqo gelitaanka' : 'Back to login'}
          </button>

          <h1 className="text-center text-[22px] font-semibold tracking-tight text-[#1A241F]">
            {isSo ? 'Soo celi furaha' : 'Reset password'}
          </h1>
          <p className="mt-1.5 text-center text-[11px] leading-relaxed text-[#5B655F]">
            {isSo
              ? 'Geli magacaaga, iimaylkaaga ama lambarkaaga si koodh OTP ah WhatsApp laguugu soo diro.'
              : 'Enter your username, email, or phone number to receive a WhatsApp OTP code.'}
          </p>

          {error && (
            <div className="mt-4 px-3.5 py-2 rounded-2xl bg-[#FDF2F2] border border-[#ECCACA] text-[#8E2A2A] text-[11.5px] font-medium text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
            <div>
              <label className="block text-[10.5px] font-medium text-[#4A544E] mb-1.5 pl-2">
                {isSo ? 'Magaca, iimaylka ama lambarka' : 'Login, email or phone number'}
              </label>
              <input
                type="text"
                required
                value={resetIdentifier}
                onChange={(e) => setResetIdentifier(e.target.value)}
                className="login-pill-input w-full px-4 py-2 text-[13px] text-[#1A241F] placeholder:text-[#9CA6A0]"
                placeholder={isSo ? 'tusaale: 0615... ama owner' : 'e.g. 0615... or owner'}
              />
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-full text-[13px] font-medium text-white disabled:opacity-60 cursor-pointer transition-all"
                style={{
                  backgroundColor: '#435749',
                  boxShadow: '0 8px 18px -6px rgba(34, 52, 40, 0.45)',
                }}
              >
                {submitting
                  ? isSo
                    ? 'Diraya OTP...'
                    : 'Sending OTP...'
                  : isSo
                  ? 'Dir WhatsApp OTP'
                  : 'Send WhatsApp OTP'}
              </button>
            </div>
          </form>
        </div>
      );
    }

    if (mode === 'forgot-verify') {
      return (
        <div className="w-full max-w-[270px] mx-auto">
          <button
            type="button"
            onClick={() => {
              setError('');
              setMode('forgot-request');
            }}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5B655F] hover:text-[#1A241F] cursor-pointer mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {isSo ? 'Dib u noqo' : 'Back'}
          </button>

          <h1 className="text-center text-[21px] font-semibold tracking-tight text-[#1A241F]">
            {isSo ? 'Geli OTP & Fure Cusub' : 'Verify OTP'}
          </h1>

          <div className="mt-2.5 px-3 py-2 rounded-2xl bg-[#EEF6F1] border border-[#CBE2D3] text-[#284D38] text-[11px] font-medium text-center">
            {isSo ? 'OTP waxaa loo diray WhatsApp: ' : 'OTP sent via WhatsApp to '}
            <span className="font-mono font-bold">{maskedPhone}</span>
          </div>

          {error && (
            <div className="mt-3 px-3.5 py-2 rounded-2xl bg-[#FDF2F2] border border-[#ECCACA] text-[#8E2A2A] text-[11.5px] font-medium text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleResetPassword} className="mt-4 space-y-3">
            <div>
              <label className="block text-[10.5px] font-medium text-[#4A544E] mb-1 pl-2">
                {isSo ? 'Koodhka OTP (6 lambar)' : '6-digit OTP code'}
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/[^\d]/g, ''))}
                className="login-pill-input w-full px-4 py-2 text-[14px] text-center font-mono tracking-[0.3em] text-[#1A241F]"
                placeholder="••••••"
              />
            </div>

            <div>
              <label className="block text-[10.5px] font-medium text-[#4A544E] mb-1 pl-2">
                {isSo ? 'Furaha Cusub' : 'New password'}
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="login-pill-input w-full pl-4 pr-10 py-2 text-[13px] text-[#1A241F]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7670] hover:text-[#2D4035] cursor-pointer"
                >
                  {showNewPassword ? (
                    <EyeOff className="w-4 h-4 stroke-[1.6]" />
                  ) : (
                    <Eye className="w-4 h-4 stroke-[1.6]" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[10.5px] font-medium text-[#4A544E] mb-1 pl-2">
                {isSo ? 'Xaqiiji Furaha Cusub' : 'Confirm new password'}
              </label>
              <input
                type={showNewPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="login-pill-input w-full px-4 py-2 text-[13px] text-[#1A241F]"
              />
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-full text-[13px] font-medium text-white disabled:opacity-60 cursor-pointer transition-all"
                style={{
                  backgroundColor: '#435749',
                  boxShadow: '0 8px 18px -6px rgba(34, 52, 40, 0.45)',
                }}
              >
                {submitting
                  ? isSo
                    ? 'Beddelaya...'
                    : 'Resetting...'
                  : isSo
                  ? 'Beddel Furaha'
                  : 'Reset Password'}
              </button>
            </div>
          </form>

          <div className="mt-3 text-center">
            <button
              type="button"
              disabled={submitting}
              onClick={handleRequestOtp}
              className="text-[11px] font-medium text-[#5A8D99] hover:text-[#355E68] cursor-pointer"
            >
              {isSo ? 'Dib u dir koodhka OTP' : 'Resend OTP code'}
            </button>
          </div>
        </div>
      );
    }

    // Default: Login mode
    return (
      <div className="w-full max-w-[270px] mx-auto">
        <h1 className="text-center text-[25px] font-semibold tracking-tight text-[#1A241F]">
          {isSo ? 'Gal' : 'Log in'}
        </h1>

        {successMsg && (
          <div className="mt-4 px-3.5 py-2 rounded-2xl bg-[#EEF6F1] border border-[#CBE2D3] text-[#284D38] text-[11.5px] font-medium flex items-center justify-center gap-1.5 text-center">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {error && (
          <div className="mt-4 px-3.5 py-2 rounded-2xl bg-[#FDF2F2] border border-[#ECCACA] text-[#8E2A2A] text-[11.5px] font-medium text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-[10.5px] font-medium text-[#4A544E] mb-1.5 pl-2">
              {isSo ? 'Magaca, iimaylka ama lambarka' : 'Login, email or phone number'}
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="login-pill-input w-full px-4 py-2 text-[13px] text-[#1A241F] placeholder:text-[#9CA6A0]"
              placeholder=""
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-medium text-[#4A544E] mb-1.5 pl-2">
              {t('password')}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="login-pill-input w-full pl-4 pr-10 py-2 text-[13px] text-[#1A241F] placeholder:text-[#9CA6A0]"
                placeholder=""
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7670] hover:text-[#2D4035] cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4 stroke-[1.6]" />
                ) : (
                  <Eye className="w-4 h-4 stroke-[1.6]" />
                )}
              </button>
            </div>
          </div>

          <div className="pt-1.5">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-full text-[13px] font-medium text-white disabled:opacity-60 cursor-pointer transition-all"
              style={{
                backgroundColor: '#435749',
                boxShadow: '0 8px 18px -6px rgba(34, 52, 40, 0.45)',
              }}
            >
              {submitting ? (isSo ? 'Galaya...' : 'Logging in...') : isSo ? 'Gal' : 'Log in'}
            </button>
          </div>
        </form>

        {/* Forgot login or password link -> opens WhatsApp OTP flow */}
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={openForgotFlow}
            className="text-[11.5px] font-medium text-[#5A8D99] hover:text-[#355E68] cursor-pointer transition-colors"
          >
            {isSo ? 'Ma ilowday gelitaanka ama furaha?' : 'Forgot login or password?'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-4 sm:p-8 relative overflow-hidden"
      style={{
        background:
          'radial-gradient(900px 600px at 15% 15%, rgba(255,255,255,0.92), transparent 60%), radial-gradient(750px 580px at 88% 85%, rgba(44,98,64,0.16), transparent 65%), radial-gradient(600px 450px at 82% 8%, rgba(52,115,74,0.14), transparent 60%), #EBF0EC',
      }}
    >
      {/* Soft out-of-focus botanical ambient leaf silhouettes in outer backdrop */}
      <svg
        className="pointer-events-none fixed inset-0 w-full h-full opacity-30 blur-[6px]"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path d="M1320 -40 C1250 110, 1210 220, 1180 340 C1260 240, 1340 160, 1440 80 Z" fill="#2A623D" />
        <path d="M1440 120 C1340 240, 1280 350, 1250 480 C1340 390, 1400 320, 1480 260 Z" fill="#1F4D30" />
        <path d="M980 -60 C950 80, 940 190, 960 300 C1000 180, 1040 80, 1100 -40 Z" fill="#2F6A44" />
        <path d="M-40 760 C90 710, 210 690, 340 700 C220 770, 110 830, -20 900 Z" fill="#245736" />
        <path d="M1080 920 C1140 800, 1220 710, 1350 640 C1280 760, 1230 840, 1180 940 Z" fill="#2A623D" />
      </svg>

      {/* Minimal language toggle */}
      <button
        type="button"
        onClick={toggleLang}
        className="fixed top-5 right-5 z-30 flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#CFD8D2] bg-white/85 backdrop-blur-md hover:bg-white text-[11px] font-semibold tracking-wide text-[#2A3B31] shadow-sm cursor-pointer"
      >
        <Globe className="w-3.5 h-3.5 text-[#435749]" />
        <span className={lang === 'en' ? 'text-[#223328] font-bold' : 'text-[#8C9690]'}>EN</span>
        <span className="text-[#CBD3CE]">|</span>
        <span className={lang === 'so' ? 'text-[#223328] font-bold' : 'text-[#8C9690]'}>SO</span>
      </button>

      {/* DESKTOP VIEW: Wide white rounded card with 3D paper-cut botanical right half */}
      <div
        className="hidden md:flex relative z-10 w-full max-w-[920px] min-h-[580px] rounded-[28px] bg-white overflow-hidden rise-in"
        style={{
          boxShadow:
            '0 32px 76px -18px rgba(18, 38, 28, 0.24), 0 10px 24px -10px rgba(18, 38, 28, 0.10)',
        }}
      >
        <BotanicalPaperCut className="absolute inset-0 w-full h-full pointer-events-none select-none" />

        <div className="relative z-10 w-[46%] flex flex-col justify-center px-10 lg:px-12 py-12">
          {renderFormContent()}
        </div>
      </div>

      {/* MOBILE VIEW: Full-bleed paper-cut background + frosted glassmorphic floating card */}
      <div
        className="md:hidden relative z-10 w-full max-w-[380px] min-h-[620px] rounded-[32px] bg-white overflow-hidden flex items-center justify-center p-5 rise-in"
        style={{
          boxShadow: '0 28px 64px -16px rgba(18, 38, 28, 0.28)',
        }}
      >
        <BotanicalPaperCut className="absolute inset-0 w-full h-full pointer-events-none select-none" />

        <div
          className="relative z-10 w-full rounded-[26px] px-6 py-8 border border-white/75"
          style={{
            background: 'rgba(255, 255, 255, 0.78)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            boxShadow: '0 18px 42px -12px rgba(16, 36, 26, 0.28)',
          }}
        >
          {renderFormContent()}
        </div>
      </div>
    </div>
  );
}
