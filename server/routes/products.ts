import { Router } from 'express';
import { INITIAL_PRODUCTS } from '../../src/data/mockProducts';
import { buildStoreLink } from '../../src/utils/storeLinks';
import type { Product } from '../../src/types';

export const products = Router();

const withLinks = (p: Product): Product => ({
  ...p,
  source: p.source ?? 'curated',
  offers: p.offers.map((o) => ({ ...o, productUrl: buildStoreLink(o.storeName, p), priceSource: 'sample' as const })),
});

products.get('/', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.toLowerCase() : '';
  const { category, brand } = req.query;
  res.json(INITIAL_PRODUCTS.filter((p) =>
    (!q || `${p.title} ${p.brand}`.toLowerCase().includes(q)) &&
    (typeof category !== 'string' || p.category === category) &&
    (typeof brand !== 'string' || p.brand === brand)).map(withLinks));
});

products.get('/:id', (req, res) => {
  const p = INITIAL_PRODUCTS.find((x) => x.id === req.params.id);
  if (p) res.json(withLinks(p));
  else res.status(404).json({ error: 'Product not found' });
});
