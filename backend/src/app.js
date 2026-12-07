import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import env, { corsOptionsDelegate } from './config/env.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimit.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDistDir = path.resolve(__dirname, '../../frontend/dist');
const frontendIndexHtml = path.join(frontendDistDir, 'index.html');
const frontendImagesDir = [
  path.resolve(__dirname, '../../frontend/public/images'),
  path.join(frontendDistDir, 'images'),
].find((dir) => fs.existsSync(dir));
const shouldServeSpa = (env.isProd || env.serveFrontend) && fs.existsSync(frontendIndexHtml);

const app = express();

app.set('trust proxy', 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: shouldServeSpa
      ? {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
            fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
            imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
            connectSrc: ["'self'", 'ws:', 'wss:', 'https:'],
          },
        }
      : false,
  })
);
app.use(cors(corsOptionsDelegate));
app.use(express.json({ limit: '6mb' }));
app.use(express.urlencoded({ extended: true, limit: '6mb' }));
app.use(compression());
if (!env.isProd) app.use(morgan('dev'));

app.use('/uploads', express.static(path.resolve(process.cwd(), env.upload.dir)));
if (frontendImagesDir) {
  app.use('/images', express.static(frontendImagesDir, { maxAge: '7d' }));
}

app.get('/health', (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    success: connected,
    status: connected ? 'ok' : 'degraded',
    db: connected ? 'connected' : 'disconnected',
    time: new Date().toISOString(),
  });
});

app.use(env.apiPrefix, apiLimiter, routes);

if (shouldServeSpa) {
  app.use(express.static(frontendDistDir, { index: false, maxAge: '1h' }));
  app.get('*', (req, res, next) => {
    if (
      req.path.startsWith(env.apiPrefix) ||
      req.path.startsWith('/uploads') ||
      req.path.startsWith('/images')
    ) {
      return next();
    }
    return res.sendFile(frontendIndexHtml);
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      success: true,
      name: 'Smart Mall Management System API',
      version: '1.0.0',
      docs: `${env.apiPrefix}`,
      ai: env.ai.providers.length ? `${env.ai.providers.join(' → ')} → rule-based fallback` : 'rule-based-fallback',
    });
  });
}

app.use(notFound);
app.use(errorHandler);

export default app;
