import clsx from 'clsx';

export const cn = (...args) => clsx(...args);

export const CURRENCY = '₹';
export const currencySymbol = '₹';

export const formatCurrency = (value, { compact = false } = {}) => {
  const num = Number(value) || 0;
  if (compact && Math.abs(num) >= 100000) return `${CURRENCY}${(num / 100000).toFixed(1)}L`;
  if (compact && Math.abs(num) >= 1000) return `${CURRENCY}${(num / 1000).toFixed(1)}K`;
  const hasFraction = Math.abs(num % 1) > 0.001;
  return `${CURRENCY}${num.toLocaleString('en-IN', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
};

export const pluralize = (count, singular, plural = `${singular}s`) =>
  `${formatNumber(count)} ${Number(count) === 1 ? singular : plural}`;

export const formatNumber = (value) => (Number(value) || 0).toLocaleString('en-IN');

export const formatDate = (date, options = {}) => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', ...options });
};

export const formatDateTime = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const timeAgo = (date) => {
  if (!date) return '';
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  const intervals = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unit, secs] of intervals) {
    const count = Math.floor(seconds / secs);
    if (count >= 1) return `${count} ${unit}${count > 1 ? 's' : ''} ago`;
  }
  return 'just now';
};

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('') || 'U';

export const ORDER_STATUS_STYLES = {
  pending: 'badge-warning',
  confirmed: 'badge-info',
  processing: 'badge-info',
  shipped: 'badge-brand',
  out_for_delivery: 'badge-brand',
  delivered: 'badge-success',
  cancelled: 'badge-danger',
  returned: 'badge-neutral',
};

export const PAYMENT_STATUS_STYLES = {
  pending: 'badge-warning',
  paid: 'badge-success',
  failed: 'badge-danger',
  refunded: 'badge-neutral',
  partially_refunded: 'badge-info',
};

export const RETURN_STATUS_STYLES = {
  requested: 'badge-warning',
  approved: 'badge-info',
  rejected: 'badge-danger',
  picked_up: 'badge-brand',
  refund_initiated: 'badge-info',
  refunded: 'badge-success',
  completed: 'badge-success',
};

export const AVAILABILITY_STYLES = {
  in_stock: 'badge-success',
  low_stock: 'badge-warning',
  out_of_stock: 'badge-danger',
};

export const SENTIMENT_STYLES = {
  positive: 'badge-success',
  neutral: 'badge-neutral',
  negative: 'badge-danger',
  unknown: 'badge-neutral',
};

export const titleCase = (str = '') =>
  String(str)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const truncate = (str = '', n = 80) => (str.length > n ? `${str.slice(0, n)}…` : str);

export const debounce = (fn, delay = 400) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
};

/** Deterministic gradient for a product card fallback based on its name. */
export const gradientFor = (seed = '') => {
  const palettes = [
    'from-indigo-500 to-violet-600',
    'from-emerald-500 to-teal-600',
    'from-amber-500 to-orange-600',
    'from-rose-500 to-pink-600',
    'from-sky-500 to-blue-600',
    'from-fuchsia-500 to-purple-600',
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % palettes.length;
  return palettes[hash];
};
