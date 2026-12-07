import app from '../backend/src/app.js';
import { validateProductionEnv } from '../backend/src/config/env.js';
import { connectDB } from '../backend/src/config/db.js';

let readyPromise = null;

const ensureReady = async () => {
  if (!readyPromise) {
    readyPromise = (async () => {
      validateProductionEnv();
      await connectDB();
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
};

/**
 * Serverless request adapter for Vercel deployments serving /api/* and /health.
 */
export default async function handler(req, res) {
  try {
    await ensureReady();
    return app(req, res);
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err?.message || 'Server initialization failed.',
    });
  }
}
