import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { AI_PROVIDER_ORDER } from './constants.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendEnvPath = path.resolve(__dirname, '../../.env');
if (fs.existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath });
} else {
  dotenv.config();
}

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizeOrigin = (origin = '') => String(origin).trim().replace(/\/+$/, '');

const parseOrigins = (raw) =>
  [...new Set(String(raw || '').split(',').map(normalizeOrigin).filter(Boolean))];

const matchesOriginPattern = (pattern, origin) => {
  if (pattern === '*') return true;
  if (!pattern.includes('*')) return pattern === origin;
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]+');
  return new RegExp(`^${escaped}$`, 'i').test(origin);
};

const INSECURE_DEFAULTS = new Set([
  'dev_only_insecure_secret_change_me',
  'dev_only_insecure_refresh_change_me',
  'change_this_to_a_long_random_secret_string',
  'change_this_to_another_long_random_secret_string',
]);

const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
]
  .filter(Boolean)
  .map((host) => (host.startsWith('http') ? normalizeOrigin(host) : `https://${normalizeOrigin(host)}`));

const configuredOrigins = [
  ...new Set([...parseOrigins(process.env.CLIENT_URL || 'http://localhost:5173'), ...vercelOrigins]),
];
const LOCAL_DEV_ORIGIN_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: toNumber(process.env.PORT, 5000),
  apiPrefix: process.env.API_PREFIX || '/api/v1',
  clientUrl: configuredOrigins[0] || 'http://localhost:5173',
  clientUrls: configuredOrigins,
  serveFrontend: String(process.env.SERVE_FRONTEND || '').toLowerCase() === 'true',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart_mall',
  jwt: {
    secret: process.env.JWT_SECRET || 'dev_only_insecure_secret_change_me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev_only_insecure_refresh_change_me',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },
  business: {
    loyaltyPointsPerUnit: toNumber(process.env.LOYALTY_POINTS_PER_CURRENCY_UNIT, 1),
    loyaltyPointValue: toNumber(process.env.LOYALTY_POINT_VALUE, 0.1),
    taxPercent: toNumber(process.env.DEFAULT_TAX_PERCENT, 5),
    currency: process.env.CURRENCY || 'INR',
    currencySymbol: process.env.CURRENCY_SYMBOL || 'Rs.',
  },
  ai: {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
    groqApiKey: process.env.GROQ_API_KEY || '',
    groqModel: process.env.GROQ_MODEL || 'qwen/qwen3.8-27b',
    fallbackEnabled: String(process.env.AI_FALLBACK_ENABLED || 'true') !== 'false',
    get providers() {
      return AI_PROVIDER_ORDER.filter((provider) =>
        provider === 'groq' ? this.groqApiKey : this.apiKey
      );
    },
    get enabled() {
      return this.providers.length > 0;
    },
  },
  upload: {
    dir: process.env.UPLOAD_DIR || 'uploads',
    maxMb: toNumber(process.env.MAX_UPLOAD_MB, 5),
  },
  isProd: (process.env.NODE_ENV || 'development') === 'production',
};

export const isOriginAllowed = (origin, config = env, requestHost = '') => {
  if (!origin) return true;
  const normalized = normalizeOrigin(origin);
  let parsed;
  try {
    parsed = new URL(normalized);
  } catch {
    return false;
  }
  if (parsed.origin !== normalized) return false;
  if (config.clientUrls.some((pattern) => matchesOriginPattern(pattern, normalized))) return true;
  if (!config.isProd && LOCAL_DEV_ORIGIN_RE.test(normalized)) return true;
  if (requestHost) {
    const originHost = parsed.host.toLowerCase();
    const targetHost = String(requestHost).split(',')[0].trim().toLowerCase();
    if (originHost && targetHost && originHost === targetHost) return true;
  }
  return false;
};

export const corsOriginCallback = (origin, callback) => {
  callback(null, isOriginAllowed(origin));
};

export const corsOptionsDelegate = (req, callback) => {
  const origin = req.headers?.origin;
  const host = req.headers?.['x-forwarded-host'] || req.headers?.host || '';
  callback(null, { origin: isOriginAllowed(origin, env, host), credentials: true });
};

export const validateProductionEnv = (config = env) => {
  if (!config.isProd) return;
  if (
    !config.jwt.secret ||
    INSECURE_DEFAULTS.has(config.jwt.secret) ||
    !config.jwt.refreshSecret ||
    INSECURE_DEFAULTS.has(config.jwt.refreshSecret)
  ) {
    throw new Error('Production startup aborted: set non-default JWT_SECRET and JWT_REFRESH_SECRET.');
  }
  if (!config.mongoUri) {
    throw new Error('Production startup aborted: MONGODB_URI must be configured.');
  }
};

export default env;
