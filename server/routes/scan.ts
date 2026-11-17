import { Router } from 'express';
import { INITIAL_PRODUCTS } from '../../src/data/mockProducts';
import { compareProductPrices } from '../../src/services/priceComparisonService';
import { HttpError, ah } from '../middleware';

export const scanRouter = Router().post('/', ah(async (req, res) => {
  const q = req.body?.query;
  if (typeof q !== 'string' || !q.trim() || q.length > 500) throw new HttpError(400, 'query must be 1-500 characters');
  res.json(await compareProductPrices(q, INITIAL_PRODUCTS));
}));
