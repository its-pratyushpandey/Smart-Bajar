import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import env from './config/env.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimit.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendImagesDir = [
  path.resolve(__dirname, '../../frontend/public/images'),
  path.resolve(__dirname, '../../frontend/dist/images'),
].find((dir) => fs.existsSync(dir));

const app = express();

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: [env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '6mb' }));
app.use(express.urlencoded({ extended: true, limit: '6mb' }));
app.use(compression());
if (!env.isProd) app.use(morgan('dev'));

app.use('/uploads', express.static(path.resolve(process.cwd(), env.upload.dir)));
if (frontendImagesDir) {
  app.use('/images', express.static(frontendImagesDir, { maxAge: '7d' }));
}

app.get('/', (_req, res) => {
  res.json({
    success: true,
    name: 'Smart Mall Management System API',
    version: '1.0.0',
    docs: `${env.apiPrefix}`,
    ai: env.ai.providers.length ? `${env.ai.providers.join(' → ')} → rule-based fallback` : 'rule-based-fallback',
  });
});

app.use(env.apiPrefix, apiLimiter, routes);

app.use(notFound);
app.use(errorHandler);

export default app;
