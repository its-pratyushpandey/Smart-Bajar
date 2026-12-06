import { http, api, unwrapApiData } from './api.js';

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */
export const authService = {
  register: (data) => http.post('/auth/register', data),
  login: (data) => http.post('/auth/login', data),
  me: () => http.get('/auth/me'),
  updateProfile: (data) => http.put('/auth/profile', data),
  changePassword: (data) => http.put('/auth/password', data),
  addAddress: (data) => http.post('/auth/addresses', data),
  updateAddress: (id, data) => http.put(`/auth/addresses/${id}`, data),
  deleteAddress: (id) => http.delete(`/auth/addresses/${id}`),
  getWishlist: () => http.get('/auth/wishlist'),
  toggleWishlist: (productId) => http.post(`/auth/wishlist/${productId}`),
};

/* ------------------------------------------------------------------ */
/* Shops                                                               */
/* ------------------------------------------------------------------ */
export const shopService = {
  list: (params) => http.get('/shops', params),
  categories: () => http.get('/shops/categories'),
  mine: () => http.get('/shops/mine'),
  get: (id) => http.get(`/shops/${id}`),
  overview: (id) => http.get(`/shops/${id}/overview`),
  create: (data) => http.post('/shops', data),
  update: (id, data) => http.put(`/shops/${id}`, data),
  remove: (id) => http.delete(`/shops/${id}`),
};

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */
export const productService = {
  list: (params) => http.get('/products', params),
  filters: () => http.get('/products/filters'),
  get: (id) => http.get(`/products/${id}`),
  similar: (id) => http.get(`/products/${id}/similar`),
  compare: (ids) => http.get('/products/compare', { ids: ids.join(',') }),
  lowStock: (params) => http.get('/products/low-stock', params),
  create: (data) => http.post('/products', data),
  update: (id, data) => http.put(`/products/${id}`, data),
  remove: (id) => http.delete(`/products/${id}`),
  visualSearch: (formData) =>
    api.post('/products/visual-search', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data),
};

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */
export const orderService = {
  preview: (data) => http.post('/orders/preview', data),
  place: (data) => http.post('/orders', data),
  myOrders: (params) => http.get('/orders/my', params),
  shopOrders: (params) => http.get('/orders/shop', params),
  allOrders: (params) => http.get('/orders/all', params),
  get: (id) => http.get(`/orders/${id}`),
  timeline: (id) => http.get(`/orders/${id}/timeline`),
  cancel: (id, reason) => http.post(`/orders/${id}/cancel`, { reason }),
  updateStatus: (id, status, note) => http.put(`/orders/${id}/status`, { status, note }),
};

/* ------------------------------------------------------------------ */
/* Payments                                                            */
/* ------------------------------------------------------------------ */
export const paymentService = {
  list: (params) => http.get('/payments', params),
  summary: () => http.get('/payments/summary'),
  byOrder: (orderId) => http.get(`/payments/order/${orderId}`),
  markPaid: (id) => http.post(`/payments/${id}/paid`),
  refund: (id, data) => http.post(`/payments/${id}/refund`, data),
};

/* ------------------------------------------------------------------ */
/* Returns                                                             */
/* ------------------------------------------------------------------ */
export const returnService = {
  create: (data) => http.post('/returns', data),
  myReturns: (params) => http.get('/returns/my', params),
  allReturns: (params) => http.get('/returns', params),
  get: (id) => http.get(`/returns/${id}`),
  updateStatus: (id, data) => http.put(`/returns/${id}/status`, data),
  aiAnalyze: (params) => http.get('/returns/ai/analyze', params),
};

/* ------------------------------------------------------------------ */
/* Reviews                                                             */
/* ------------------------------------------------------------------ */
export const reviewService = {
  byProduct: (productId, params) => http.get(`/reviews/product/${productId}`, params),
  aiSummary: (productId) => http.get(`/reviews/product/${productId}/ai-summary`),
  sentiment: (text) => http.post('/reviews/sentiment', { text }),
  myReviews: (params) => http.get('/reviews/my', params),
  shopReviews: (params) => http.get('/reviews/shop', params),
  create: (data) => http.post('/reviews', data),
  update: (id, data) => http.put(`/reviews/${id}`, data),
  remove: (id) => http.delete(`/reviews/${id}`),
  respond: (id, text) => http.post(`/reviews/${id}/respond`, { text }),
  helpful: (id) => http.post(`/reviews/${id}/helpful`),
};

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */
export const notificationService = {
  list: (params) => http.get('/notifications', params),
  unreadCount: () => http.get('/notifications/unread-count'),
  markRead: (id) => http.put(`/notifications/${id}/read`),
  markAllRead: () => http.put('/notifications/read-all'),
  remove: (id) => http.delete(`/notifications/${id}`),
  clearAll: () => http.delete('/notifications'),
  broadcast: (data) => http.post('/notifications/broadcast', data),
};

/* ------------------------------------------------------------------ */
/* Loyalty                                                             */
/* ------------------------------------------------------------------ */
export const loyaltyService = {
  balance: () => http.get('/loyalty/balance'),
  history: (params) => http.get('/loyalty/history', params),
  value: () => http.get('/loyalty/value'),
  leaderboard: () => http.get('/loyalty/leaderboard'),
  adjust: (data) => http.post('/loyalty/adjust', data),
};

/* ------------------------------------------------------------------ */
/* Customers                                                           */
/* ------------------------------------------------------------------ */
export const customerService = {
  dashboard: () => http.get('/customers/dashboard'),
  analytics: (params) => http.get('/customers/analytics', params),
  updatePreferences: (data) => http.put('/customers/preferences', data),
  recordSearch: (data) => http.post('/customers/search', data),
  list: (params) => http.get('/customers', params),
  get: (id) => http.get(`/customers/${id}`),
};

/* ------------------------------------------------------------------ */
/* Reports                                                             */
/* ------------------------------------------------------------------ */
export const reportService = {
  dashboard: (params) => http.get('/reports/dashboard', params),
  sales: (params) => http.get('/reports/sales', params),
  topProducts: (params) => http.get('/reports/top-products', params),
  categories: (params) => http.get('/reports/categories', params),
  orderStatus: (params) => http.get('/reports/order-status', params),
  payments: (params) => http.get('/reports/payments', params),
  inventory: (params) => http.get('/reports/inventory', params),
  lowStock: (params) => http.get('/reports/low-stock', params),
  shopPerformance: (params) => http.get('/reports/shop-performance', params),
  customerActivity: (params) => http.get('/reports/customers', params),
};

/* ------------------------------------------------------------------ */
/* AI                                                                  */
/* ------------------------------------------------------------------ */
const aiData = (request) => request.then(unwrapApiData);

export const aiService = {
  status: () => aiData(http.get('/ai/status')),
  features: () => aiData(http.get('/ai/features')),
  assistant: (question, history = []) => aiData(http.post('/ai/assistant', { question, history })),
  recommendations: (params) => aiData(http.get('/ai/recommendations', params)),
  navigator: (q) => aiData(http.get('/ai/navigator', { q })),
  visualSearch: (formData) =>
    aiData(api.post('/ai/visual-search', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data)),
  priceComparison: (params) => aiData(http.get('/ai/price-comparison', params)),
  discounts: () => aiData(http.get('/ai/discounts')),
  demand: (productId, days = 7) => aiData(http.get('/ai/demand', { productId, days })),
  inventoryIntelligence: (params) => aiData(http.get('/ai/inventory', params)),
  salesForecast: (params) => aiData(http.get('/ai/sales-forecast', params)),
  behavior: (params) => aiData(http.get('/ai/behavior', params)),
  sentiment: (text) => aiData(http.post('/ai/sentiment', { text })),
  reviewSummary: (productId) => aiData(http.get(`/ai/review-summary/${productId}`)),
  returns: (params) => aiData(http.get('/ai/returns', params)),
  support: (question) => aiData(http.post('/ai/support', { question })),
  personalized: () => aiData(http.get('/ai/personalized')),
};

export const healthCheck = () => http.get('/health');
