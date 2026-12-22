const API_BASE = '/api';

export function getToken() {
  return localStorage.getItem('tailor_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('tailor_token', token);
  else localStorage.removeItem('tailor_token');
}

export function formatUSD(val) {
  const num = Number(val || 0);
  return `$${num.toFixed(2)}`;
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || 'Request failed');
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

