import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env, isProd } from './config/env.js';
import { loadUser } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/error.js';
import { UPLOAD_DIR } from './middleware/upload.js';
import authRoutes from './routes/auth.js';
import categoryRoutes from './routes/categories.js';
import productRoutes from './routes/products.js';
import designRoutes from './routes/designs.js';
import postRoutes from './routes/posts.js';
import serviceRoutes from './routes/services.js';
import projectRoutes from './routes/projects.js';
import enquiryRoutes from './routes/enquiries.js';
import orderRoutes from './routes/orders.js';
import meetingRoutes from './routes/meetings.js';
import settingsRoutes from './routes/settings.js';
import { adminRouter, uploadsRouter, usersRouter, youtubeRouter } from './routes/misc.js';

export function createApp() {
  const app = express();
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: env.clientOrigin, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  if (!isProd) app.use(morgan('dev'));

  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

  const api = express.Router();
  api.use(loadUser);
  api.get('/health', (_req, res) => res.json({ ok: true }));
  api.use('/auth', authRoutes);
  api.use('/categories', categoryRoutes);
  api.use('/products', productRoutes);
  api.use('/designs', designRoutes);
  api.use('/posts', postRoutes);
  api.use('/services', serviceRoutes);
  api.use('/projects', projectRoutes);
  api.use('/enquiries', enquiryRoutes);
  api.use('/orders', orderRoutes);
  api.use('/meetings', meetingRoutes);
  api.use('/settings', settingsRoutes);
  api.use('/uploads', uploadsRouter);
  api.use('/users', usersRouter);
  api.use('/admin', adminRouter);
  api.use('/youtube', youtubeRouter);
  api.use(notFound);
  app.use('/api', api);

  // In production, serve the built React app from client/dist.
  const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
  if (isProd && fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('/{*splat}', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
