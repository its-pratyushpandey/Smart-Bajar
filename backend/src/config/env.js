import dotenv from 'dotenv';
import { AI_PROVIDER_ORDER } from './constants.js';

dotenv.config();

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: toNumber(process.env.PORT, 5000),
  apiPrefix: process.env.API_PREFIX || '/api/v1',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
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

export default env;
