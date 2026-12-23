const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getToken() {
  return localStorage.getItem('skinart_token');
}

export function setAuthSession(token, user, role) {
  localStorage.setItem('skinart_token', token);
  localStorage.setItem('skinart_user', JSON.stringify(user));
  localStorage.setItem('skinart_role', role);
}

export function clearAuthSession() {
  localStorage.removeItem('skinart_token');
  localStorage.removeItem('skinart_user');
  localStorage.removeItem('skinart_role');
}

export function getStoredSession() {
  const token = getToken();
  const role = localStorage.getItem('skinart_role') || '';
  const userRaw = localStorage.getItem('skinart_user');
  let user = null;
  try {
    user = userRaw ? JSON.parse(userRaw) : null;
  } catch {
    user = null;
  }
  return { token, role, user };
}

export async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    const message =
      (data && (data.message || data.title || (typeof data === 'string' ? data : null))) ||
      `Erro ${response.status}`;
    throw new Error(message);
  }

  return data;
}
