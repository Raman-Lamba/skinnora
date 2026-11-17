import { Router } from 'express';
import { INITIAL_PRODUCTS } from '../../src/data/mockProducts';

export const products = Router();

products.get('/', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.toLowerCase() : '';
  const { category, brand } = req.query;
  res.json(INITIAL_PRODUCTS.filter((p) =>
    (!q || `${p.title} ${p.brand}`.toLowerCase().includes(q)) &&
    (typeof category !== 'string' || p.category === category) &&
    (typeof brand !== 'string' || p.brand === brand)));
});

products.get('/:id', (req, res) => {
  const p = INITIAL_PRODUCTS.find((x) => x.id === req.params.id);
  if (p) res.json(p);
  else res.status(404).json({ error: 'Product not found' });
});
