import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Globe,
  Eye,
  EyeOff,
  ChevronLeft,
  CheckCircle2,
  Mail,
  Lock,
  User,
  Store,
  Phone,
  Scissors,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api/client';

export default function LoginPage() {
  const { login, requestRegisterOtp, verifyRegisterOtp, lang, toggleLang } = useAuth();
  const isSo = lang === 'so';
  const navigate = useNavigate();

  // 'login' | 'register' | 'register-otp' | 'forgot-request' | 'forgot-verify'
  const [mode, setMode] = useState('login');

  // Login states
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register states (no email: Shop Name, Full Name, Phone, Password -> WhatsApp OTP)
  const [regShopName, setRegShopName] = useState('');
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regOtp, setRegOtp] = useState('');
  const [regMaskedPhone, setRegMaskedPhone] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);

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

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (regPassword.length < 6) {
      setError(
        isSo
          ? 'Furaha sirta waa inuu ahaadaa ugu yaraan 6 xaraf'
          : 'Password must be at least 6 characters'
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await requestRegisterOtp({
        shop_name: regShopName,
        name: regName,
        phone: regPhone,
        password: regPassword,
      });
      setRegMaskedPhone(res.masked_phone || regPhone);
      setRegOtp('');
      setMode('register-otp');
    } catch (err) {
      setError(err.message || (isSo ? 'Dirista OTP-ga way fashilantay' : 'Failed to send OTP'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyRegisterOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await verifyRegisterOtp(regPhone, regOtp.trim());
      navigate('/');
    } catch (err) {
      setError(err.message || (isSo ? 'OTP-gu waa khalad ama wuu dhacay' : 'Invalid or expired OTP'));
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

  const switchMode = (next) => {
    setError('');
    setSuccessMsg('');
    setMode(next);
  };

  const inputWrap =
    'flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#EEF1F0] border border-transparent focus-within:border-[#2F6F5E] focus-within:bg-white transition-all';
  const inputCls =
    'clean-field-input w-full bg-transparent text-sm sm:text-base text-slate-800 placeholder:text-slate-400 focus:outline-none';

  return (
    <div className="min-h-screen w-full bg-[#EFF6F4] flex flex-col items-center justify-center p-4 relative">
      {/* Top-Right Language Switcher */}
      <button
        type="button"
        onClick={toggleLang}
        className="fixed top-4 right-4 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 border border-slate-200 shadow-xs text-xs font-bold text-slate-700 hover:border-[#2F6F5E] cursor-pointer"
      >
        <Globe className="w-3.5 h-3.5 text-[#2F6F5E]" />
        <span className={lang === 'en' ? 'text-[#2F6F5E]' : 'text-slate-400'}>EN</span>
        <span className="text-slate-300">|</span>
        <span className={lang === 'so' ? 'text-[#2F6F5E]' : 'text-slate-400'}>SO</span>
      </button>

      {/* Main Clean Card */}
      <div className="w-full max-w-[420px] bg-white rounded-[30px] shadow-[0_20px_50px_rgba(15,40,34,0.10)] overflow-hidden border border-slate-100">
        {mode === 'login' ? (
          <>
            {/* Curved Fabric Header (instead of leaves) */}
            <div className="relative h-44 w-full overflow-hidden bg-[#102A23]">
              <img
                src="/images/tailor/fabrics-rolls.jpg"
                alt="MaamulDhar Fabrics"
                className="w-full h-full object-cover opacity-70 scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0E2B23]/60 via-[#153D32]/55 to-[#0D261F]/80" />

              {/* Center Tailoring Emblem */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pb-4">
                <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-lg">
                  <Scissors className="w-7 h-7 text-amber-300" />
                </div>
                <span className="mt-1.5 text-[11px] font-extrabold tracking-[0.2em] uppercase text-white/90">
                  MaamulDhar
                </span>
              </div>

              {/* Smooth Diagonal Wave Divider */}
              <svg
                viewBox="0 0 400 70"
                preserveAspectRatio="none"
                className="absolute -bottom-px left-0 w-full h-14"
              >
                <path
                  d="M0,18 C110,68 270,58 400,2 L400,70 L0,70 Z"
                  fill="#ffffff"
                />
              </svg>
            </div>

            {/* Login Form Body */}
            <form onSubmit={handleLoginSubmit} className="px-7 pt-1 pb-7 space-y-3.5">
              <div className="text-center mb-2">
                <h1 className="text-2xl font-extrabold text-[#1E3B33] tracking-tight">
                  {isSo ? 'Ku Soo Dhawoow' : 'Welcome back'}
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isSo ? 'Soo gal akoonka dukaankaaga' : 'login to your account'}
                </p>
              </div>

              {error && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium text-center">
                  {error}
                </div>
              )}
              {successMsg && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div className={inputWrap}>
                <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                <input
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={isSo ? 'Telefoonka (tusaale 61xxxxxxx)' : 'Phone Number'}
                  className={inputCls}
                />
              </div>

              <div className={inputWrap}>
                <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                >
                  {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setResetIdentifier(identifier);
                    switchMode('forgot-request');
                  }}
                  className="text-[11.5px] font-semibold text-slate-500 hover:text-[#2F6F5E] cursor-pointer"
                >
                  {isSo ? 'Ma ilowday Password?' : 'Forgot Password?'}
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-full bg-[#2F6F5E] hover:bg-[#25594B] text-white text-sm sm:text-base font-bold shadow-md shadow-[#2F6F5E]/25 disabled:opacity-60 cursor-pointer transition-all"
              >
                {submitting ? '...' : isSo ? 'Soo Gal' : 'Login'}
              </button>

              <p className="text-center text-xs text-slate-400 pt-1">
                {isSo ? 'Akoon ma lihid miyaa? ' : "Don't have an account? "}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-bold text-[#2F6F5E] hover:underline cursor-pointer"
                >
                  {isSo ? 'Is Diiwaangeli' : 'Signup'}
                </button>
              </p>
            </form>
          </>
        ) : mode === 'register' ? (
          /* Clean Register Card (No Facebook / Google) */
          <form onSubmit={handleRegisterSubmit} className="p-7 space-y-3.5 relative">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shadow-2xs">
                <img
                  src="/images/tailor/fabrics-swatches.jpg"
                  alt="Fabrics"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="text-center pb-1">
              <h1 className="text-2xl font-extrabold text-[#1E3B33] tracking-tight">
                {isSo ? 'Is Diiwaangeli' : 'Register'}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                {isSo ? 'Abuur akoonkaaga cusub ee dukaanka' : 'Create your new account'}
              </p>
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium text-center">
                {error}
              </div>
            )}

            <div className={inputWrap}>
              <Store className="w-4 h-4 text-slate-500 shrink-0" />
              <input
                required
                value={regShopName}
                onChange={(e) => setRegShopName(e.target.value)}
                placeholder={isSo ? 'Magaca Dukaanka' : 'Shop Name'}
                className={inputCls}
              />
            </div>

            <div className={inputWrap}>
              <User className="w-4 h-4 text-slate-500 shrink-0" />
              <input
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder={isSo ? 'Magacaaga' : 'Full Name'}
                className={inputCls}
              />
            </div>

            <div className={inputWrap}>
              <Phone className="w-4 h-4 text-slate-500 shrink-0" />
              <input
                required
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                placeholder={isSo ? 'Lambarka WhatsApp / Mobile' : 'Mobile / WhatsApp Number'}
                className={inputCls}
              />
            </div>

            <div className={inputWrap}>
              <Lock className="w-4 h-4 text-slate-500 shrink-0" />
              <input
                required
                type={showRegPass ? 'text' : 'password'}
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder={isSo ? 'Password' : 'Password'}
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => setShowRegPass((s) => !s)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
              >
                {showRegPass ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-[#2F6F5E] hover:bg-[#25594B] text-white text-sm font-bold shadow-md shadow-[#2F6F5E]/25 disabled:opacity-60 cursor-pointer transition-all mt-1"
            >
              {submitting ? '...' : isSo ? 'Dir OTP WhatsApp' : 'Continue (Send OTP)'}
            </button>

            <p className="text-center text-xs text-slate-400 pt-1">
              {isSo ? 'Horey akoon ma u lahayd? ' : 'Already have an account? '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-bold text-[#2F6F5E] hover:underline cursor-pointer"
              >
                {isSo ? 'Soo Gal' : 'Log in'}
              </button>
            </p>
          </form>
        ) : mode === 'register-otp' ? (
          /* Step 2: Verify WhatsApp OTP to complete Registration */
          <form onSubmit={handleVerifyRegisterOtp} className="p-7 space-y-4">
            <button
              type="button"
              onClick={() => switchMode('register')}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="text-center">
              <h2 className="text-xl font-extrabold text-[#1E3B33]">
                {isSo ? 'Xaqiiji Lambarkaaga' : 'Verify WhatsApp OTP'}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {isSo
                  ? `Koodh 6-lambar ah ayaa loo diray WhatsApp (${regMaskedPhone})`
                  : `Enter the 6-digit code sent to WhatsApp (${regMaskedPhone})`}
              </p>
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs text-center">
                {error}
              </div>
            )}

            <div className={inputWrap}>
              <input
                required
                value={regOtp}
                onChange={(e) => setRegOtp(e.target.value)}
                placeholder="OTP (6 digits)"
                maxLength={6}
                className={`${inputCls} text-center tracking-[0.25em] font-bold`}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-[#2F6F5E] hover:bg-[#25594B] text-white text-sm font-bold shadow-md disabled:opacity-60 cursor-pointer"
            >
              {submitting ? '...' : isSo ? 'Xaqiiji & Soo Gal' : 'Verify & Sign Up'}
            </button>
          </form>
        ) : mode === 'forgot-request' ? (
          /* Step 1: Request WhatsApp OTP */
          <form onSubmit={handleRequestOtp} className="p-7 space-y-4">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="text-center">
              <h2 className="text-xl font-extrabold text-[#1E3B33]">
                {isSo ? 'Soo Celi Password-ka' : 'Forgot Password'}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {isSo
                  ? 'OTP 6-lambar ah ayaa laguu soo dirayaa WhatsApp.'
                  : 'We will send a 6-digit OTP to your WhatsApp.'}
              </p>
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs text-center">
                {error}
              </div>
            )}

            <div className={inputWrap}>
              <Phone className="w-4 h-4 text-slate-500 shrink-0" />
              <input
                required
                value={resetIdentifier}
                onChange={(e) => setResetIdentifier(e.target.value)}
                placeholder={isSo ? 'Telefoonka ama Email-ka' : 'Phone, Username or Email'}
                className={inputCls}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-[#2F6F5E] hover:bg-[#25594B] text-white text-sm font-bold shadow-md disabled:opacity-60 cursor-pointer"
            >
              {submitting ? '...' : isSo ? 'Dir OTP WhatsApp' : 'Send WhatsApp OTP'}
            </button>
          </form>
        ) : (
          /* Step 2: Verify OTP + New Password */
          <form onSubmit={handleResetPassword} className="p-7 space-y-3.5">
            <button
              type="button"
              onClick={() => switchMode('forgot-request')}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="text-center">
              <h2 className="text-xl font-extrabold text-[#1E3B33]">
                {isSo ? 'Geli OTP & Fure Cusub' : 'Verify OTP'}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {maskedPhone
                  ? isSo
                    ? `WhatsApp: ${maskedPhone}`
                    : `Sent to ${maskedPhone}`
                  : ''}
              </p>
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs text-center">
                {error}
              </div>
            )}

            <div className={inputWrap}>
              <input
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="OTP (6 digits)"
                maxLength={6}
                className={`${inputCls} text-center tracking-[0.25em] font-bold`}
              />
            </div>

            <div className={inputWrap}>
              <Lock className="w-4 h-4 text-slate-500 shrink-0" />
              <input
                required
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={isSo ? 'Password Cusub' : 'New Password'}
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((s) => !s)}
                className="text-slate-400 cursor-pointer"
              >
                {showNewPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>

            <div className={inputWrap}>
              <Lock className="w-4 h-4 text-slate-500 shrink-0" />
              <input
                required
                type={showNewPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={isSo ? 'Ku celi Password-ka' : 'Confirm Password'}
                className={inputCls}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-[#2F6F5E] hover:bg-[#25594B] text-white text-sm font-bold shadow-md disabled:opacity-60 cursor-pointer"
            >
              {submitting ? '...' : isSo ? 'Beddel Password-ka' : 'Reset Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
