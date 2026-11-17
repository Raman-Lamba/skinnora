import { Router } from 'express';
import type { Db } from '../db';
import { INITIAL_PRODUCTS } from '../../src/data/mockProducts';
import { HttpError, ah } from '../middleware';
import { seed, today } from '../seed';


const lowestInStock = (productId: string) =>
  INITIAL_PRODUCTS.find((p) => p.id === productId)?.offers
    .filter((o) => o.inStock).reduce((m, o) => Math.min(m, o.price), Infinity) ?? Infinity;


export function wishlistRouter(db: Db) {
  const r = Router();

  r.get('/', ah(async (_req, res) => {
    const s = await db.update(res.locals.userId, (s) => {
      seed(s);
    });
    res.json(s.wishlist);
  }));

  r.put('/:productId', ah(async (req, res) => {
    const id = req.params.productId;
    if (!INITIAL_PRODUCTS.some((p) => p.id === id)) throw new HttpError(404, 'Product not found');
    const t = req.body?.targetAlertPrice;
    if (t !== undefined && !(typeof t === 'number' && Number.isFinite(t) && t > 0 && t <= 1_000_000))
      throw new HttpError(400, 'targetAlertPrice must be a positive number');
    const low = lowestInStock(id);
    const s = await db.update(res.locals.userId, (s) => {
      seed(s);
      const item = s.wishlist.find((i) => i.productId === id);
      if (item) {
        if (t === undefined) return;
        item.targetAlertPrice = t;
        item.alertTriggered = low <= t;
        if (item.alertTriggered) item.lastAlertDate = today();
      } else {
        const target = t ?? (Number.isFinite(low) ? Math.round(low * 0.9) : 500);
        s.wishlist.push({ productId: id, addedAt: new Date().toISOString(), targetAlertPrice: target, alertTriggered: low <= target });
      }
    });
    res.json(s.wishlist);
  }));

  r.delete('/:productId', ah(async (req, res) => {
    const s = await db.update(res.locals.userId, (s) => {
      seed(s);
      s.wishlist = s.wishlist.filter((i) => i.productId !== req.params.productId);
    });
    res.json(s.wishlist);
  }));

  return r;
}
