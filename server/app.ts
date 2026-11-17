import express from 'express';
import { Db } from './db';
import { securityHeaders, requireUser, rateLimit, errorHandler } from './middleware';
import { products } from './routes/products';
import { wishlistRouter } from './routes/wishlist';
import { notificationsRouter } from './routes/notifications';
import { scanRouter } from './routes/scan';
import { advisorRouter } from './routes/advisor';
import { catalogRouter } from './routes/catalog';
import { getModel, type Model } from './gemini';

export function createApp(opts: { dbPath?: string; gemini?: Model | null; fetchImpl?: typeof fetch } = {}): express.Express {
  const db = new Db(opts.dbPath ?? process.env.SKINORA_DB_PATH ?? 'server/data/db.json');
  let model: Model | null | undefined;
  const app = express();
  app.use(securityHeaders);
  app.use(express.json({ limit: '100kb' }));
  app.get('/api/health', (_req, res) => res.json({ ok: true, gemini: !!process.env.GEMINI_API_KEY }));
  app.use('/api/products', products);
  app.use('/api/wishlist', requireUser, wishlistRouter(db));
  app.use('/api/notifications', requireUser, notificationsRouter(db));
  app.use('/api/scan', requireUser, rateLimit(30, 60000), scanRouter);
  app.use('/api/advisor', requireUser, rateLimit(30, 60000), advisorRouter(() => ('gemini' in opts ? opts.gemini ?? null : (model ??= getModel()))));
  app.use('/api/catalog', requireUser, rateLimit(30, 60000), catalogRouter(opts.fetchImpl));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(errorHandler);
  return app;
}
