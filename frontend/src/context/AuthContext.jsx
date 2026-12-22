import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch, getToken, setToken } from '../api/client';
import { translations } from '../i18n/translations';
import { getTheme } from '../theme/themes';

const AuthContext = createContext(null);

function applyThemeVars(themeObj) {
  const root = document.documentElement.style;
  root.setProperty('--brand-primary', themeObj.primaryColor);
  root.setProperty('--brand-primary-hover', themeObj.primaryHover);
  root.setProperty('--brand-primary-light', themeObj.primaryLight);
  root.setProperty('--brand-accent', themeObj.accentColor);
  root.setProperty('--brand-glow', themeObj.primaryGlow);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [tenant, setTenant] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [isSubscriptionActive, setIsSubscriptionActive] = useState(true);
  const [branches, setBranches] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState(() => localStorage.getItem('tailor_lang') || 'en');

  const toggleLang = () => {
    const next = lang === 'en' ? 'so' : 'en';
    setLang(next);
    localStorage.setItem('tailor_lang', next);
  };

  const t = useCallback(
    (key) => translations[lang]?.[key] || translations.en[key] || key,
    [lang]
  );

  const applyContext = useCallback((data) => {
    setUser(data.user);
    setTenant(data.tenant || null);
    setSubscription(data.subscription || null);
    setIsSubscriptionActive(
      data.user?.role === 'super_admin' ? true : Boolean(data.is_subscription_active)
    );
    setBranches(data.branches || []);
    if (data.user?.branch_id) {
      setSelectedBranchId(data.user.branch_id);
    }
  }, []);

  const refreshMe = useCallback(async () => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch('/auth/me');
      applyContext(data);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [applyContext]);

  const theme = getTheme(tenant?.theme);

  useEffect(() => {
    applyThemeVars(theme);
    document.title = tenant?.name || 'MaamulDhar';
  }, [theme, tenant?.name]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (identifier, password) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    setToken(data.token);
    applyContext(data);
    return data;
  };

  const requestRegisterOtp = async (payload) => {
    return apiFetch('/auth/register/request-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  };

  const verifyRegisterOtp = async (phone, otp) => {
    const data = await apiFetch('/auth/register/verify', {
      method: 'POST',
      body: JSON.stringify({ phone, otp }),
    });
    localStorage.setItem('token', data.token);
    setUser(data.user);
    setTenant(data.tenant);
    setSubscription(data.subscription || null);
    setIsSubscriptionActive(
      data.is_subscription_active !== undefined ? data.is_subscription_active : true
    );
    setBranches(data.branches || []);
    return data;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setTenant(null);
    setSubscription(null);
    setBranches([]);
    setSelectedBranchId('');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        tenant,
        subscription,
        isSubscriptionActive,
        branches,
        selectedBranchId,
        setSelectedBranchId,
        loading,
        lang,
        toggleLang,
        t,
        login,
        requestRegisterOtp,
        verifyRegisterOtp,
        logout,
        refreshMe,
        theme,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

