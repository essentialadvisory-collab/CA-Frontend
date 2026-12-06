const RAW_API_URL = import.meta.env.VITE_API_URL || 'https://ca-backend-puce.vercel.app/api/v1';
export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '');

const TOKEN_KEY = 'rightpro_token';
const USER_KEY = 'rightpro_user';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredSession(token, user) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

export function clearStoredSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export class ApiClientError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiClientError(
      data.message || `Request failed with status ${response.status}`,
      response.status,
      data.details || null
    );
  }

  return data;
}

export const authApi = {
  login: ({ email, password, expected_role }) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, expected_role }),
    }),

  register: (payload) =>
    apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => apiRequest('/auth/me', { method: 'GET' }),
};
