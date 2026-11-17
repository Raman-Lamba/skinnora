import { Router } from 'express';
import type { ProductCategory } from '../../src/types';
import { fetchCatalogPage } from '../catalog/obf';
import { HttpError, ah } from '../middleware';

const CATEGORIES: ProductCategory[] = ['Skincare', 'Lipsticks', 'Makeup', 'Haircare', 'Personal Hygiene', 'Serums'];

export function catalogRouter(fetchImpl?: typeof fetch) {
  return Router().get('/', ah(async (req, res) => {
    const { page: p = '1', category, q } = req.query;
    if (typeof p !== 'string' || !/^\d+$/.test(p) || Number(p) < 1 || Number(p) > 50) throw new HttpError(400, 'page must be an integer 1-50');
    if (category !== undefined && !CATEGORIES.includes(category as ProductCategory)) throw new HttpError(400, 'invalid category');
    if (q !== undefined && (typeof q !== 'string' || q.length > 60)) throw new HttpError(400, 'q must be at most 60 characters');
    const page = Number(p);
    res.json({ page, ...(await fetchCatalogPage({ page, category: category as ProductCategory | undefined, q: q || undefined, fetchImpl })) });
  }));
}
