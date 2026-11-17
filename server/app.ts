import express from 'express';
import { Db } from './db';
import { securityHeaders, requireUser, errorHandler } from './middleware';
import { products } from './routes/products';
import { wishlistRouter } from './routes/wishlist';
import { notificationsRouter } from './routes/notifications';

export function createApp(opts: { dbPath?: string } = {}): express.Express {
  const db = new Db(opts.dbPath ?? process.env.SKINORA_DB_PATH ?? 'server/data/db.json');
  const app = express();
  app.use(securityHeaders);
  app.use(express.json({ limit: '100kb' }));
  app.get('/api/health', (_req, res) => res.json({ ok: true, gemini: !!process.env.GEMINI_API_KEY }));
  app.use('/api/products', products);
  app.use('/api/wishlist', requireUser, wishlistRouter(db));
  app.use('/api/notifications', requireUser, notificationsRouter(db));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(errorHandler);
  return app;
}
