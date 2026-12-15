import { API_BASE } from './config';

const TOKEN_KEY = 'cms_token';
export const getToken = () => sessionStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? sessionStorage.setItem(TOKEN_KEY, t) : sessionStorage.removeItem(TOKEN_KEY));

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Network error. Please check your connection.', 0);
  }
  if (res.status === 401 && path !== '/api/auth/login') {
    setToken(null);
    window.dispatchEvent(new Event('cms:unauthorized'));
    throw new ApiError('Session expired. Please sign in again.', 401);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.message || data?.error || `Request failed (${res.status})`, res.status);
  return data;
}

export const login = async (email, password) => {
  const data = await request('/api/auth/login', { method: 'POST', body: { email, password } });
  const token = data?.token || data?.accessToken || data?.access_token || data?.data?.token;
  if (!token) throw new ApiError('Login response did not include a token.', 500);
  return token;
};

export const getSites = () => request('/api/sites');
const range = (siteId, fromUtc, toUtc) => ({ siteId, fromUtc, toUtc });
export const getFootfall = (s, f, t) => request('/api/analytics/footfall', { method: 'POST', body: range(s, f, t) });
export const getDwell = (s, f, t) => request('/api/analytics/dwell', { method: 'POST', body: range(s, f, t) });
export const getOccupancy = (s, f, t) => request('/api/analytics/occupancy', { method: 'POST', body: range(s, f, t) });
export const getDemographics = (s, f, t) => request('/api/analytics/demographics', { method: 'POST', body: range(s, f, t) });
export const getEntries = (s, f, t, pageNumber, pageSize) =>
  request('/api/analytics/entry-exit', { method: 'POST', body: { ...range(s, f, t), pageNumber, pageSize } });
