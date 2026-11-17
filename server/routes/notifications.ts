import { Router } from 'express';
import type { Db } from '../db';
import { seed } from '../seed';
import type { NotificationAlert } from '../../src/types';
import { INITIAL_PRODUCTS } from '../../src/data/mockProducts';
import { HttpError, ah } from '../middleware';



export function notificationsRouter(db: Db) {
  const r = Router();

  r.get('/', ah(async (_req, res) => {
    const s = await db.update(res.locals.userId, seed);
    res.json(s.notifications);
  }));

  r.post('/simulate', ah(async (req, res) => {
    const pid = req.body?.productId;
    if (pid !== undefined && (typeof pid !== 'string' || pid.length > 100)) throw new HttpError(400, 'Invalid productId');
    const product = pid
      ? INITIAL_PRODUCTS.find((p) => p.id === pid) || INITIAL_PRODUCTS[0]
      : INITIAL_PRODUCTS[Math.floor(Math.random() * INITIAL_PRODUCTS.length)];
    const offer = product.offers.filter((o) => o.inStock)[0] || product.offers[0];
    const oldPrice = offer.price;
    const newPrice = Math.max(99, oldPrice - Math.max(30, Math.round(oldPrice * 0.12)));
    const alert: NotificationAlert = {
      id: `alert-${Date.now()}`,
      productId: product.id,
      productTitle: product.title,
      brand: product.brand,
      storeName: offer.storeName,
      oldPrice,
      newPrice,
      targetPrice: oldPrice - 20,
      timestamp: 'Just now',
      read: false,
    };
    await db.update(res.locals.userId, (s) => {
      seed(s);
      s.notifications = [alert, ...s.notifications.slice(0, 8)];
    });
    res.json(alert);
  }));

  r.delete('/:id', ah(async (req, res) => {
    const s = await db.update(res.locals.userId, (s) => {
      seed(s);
      s.notifications = s.notifications.filter((n) => n.id !== req.params.id);
    });
    res.json(s.notifications);
  }));

  return r;
}
