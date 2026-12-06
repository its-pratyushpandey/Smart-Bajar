import axios from 'axios';

const API_BASE = `${import.meta.env?.VITE_API_URL || ''}/api/v1`;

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
    const payload = {
      message:
        error?.response?.data?.message ||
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
