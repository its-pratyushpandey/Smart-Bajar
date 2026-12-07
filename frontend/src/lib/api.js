import axios from 'axios';

export const normalizeApiBase = (rawUrl = '') => {
  const cleaned = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!cleaned) return '/api/v1';
  return cleaned.endsWith('/api/v1') ? cleaned : `${cleaned}/api/v1`;
};

const API_BASE = normalizeApiBase(import.meta.env?.VITE_API_URL);

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 45000,
});

let tokenGetter = () => localStorage.getItem('sm_access_token');
let onUnauthorized = null;

export const setAuthTokenGetter = (fn) => {
  tokenGetter = fn;
};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

api.interceptors.request.use((config) => {
  const token = tokenGetter?.();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const serverMessage = error?.response?.data?.message;
    const fallback404 =
      status === 404 && !serverMessage
        ? 'API endpoint not found (404). Make sure the backend API is running and VITE_API_URL points to your backend URL.'
        : null;
    const payload = {
      message:
        serverMessage ||
        fallback404 ||
        error?.message ||
        'Something went wrong. Please try again.',
      errors: error?.response?.data?.errors || null,
      status,
    };
    if (status === 401 && onUnauthorized) onUnauthorized();
    return Promise.reject(payload);
  }
);

/** Convenience wrappers returning the response body directly. */
export const http = {
  get: (url, params) => api.get(url, { params }).then((r) => r.data),
  post: (url, data) => api.post(url, data).then((r) => r.data),
  put: (url, data) => api.put(url, data).then((r) => r.data),
  patch: (url, data) => api.patch(url, data).then((r) => r.data),
  delete: (url) => api.delete(url).then((r) => r.data),
};

export const unwrapApiData = (response) =>
  response?.success === true && Object.prototype.hasOwnProperty.call(response, 'data')
    ? response.data
    : response;

export default api;
