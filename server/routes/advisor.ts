import { Router } from 'express';
import { INITIAL_PRODUCTS } from '../../src/data/mockProducts';
import type { Model } from '../gemini';
import { HttpError, ah } from '../middleware';

const catalog = INITIAL_PRODUCTS.map((p) => ({
  id: p.id, title: p.title, brand: p.brand, category: p.category, skinType: p.skinType, concerns: p.concerns,
  lowestPrice: p.offers.filter((o) => o.inStock).reduce((m, o) => Math.min(m, o.price), Infinity),
}));
const ids = new Set(catalog.map((p) => p.id));

export function advisorRouter(getModel: () => Model | null) {
  return Router().post('/', ah(async (req, res) => {
    const { skinType, concerns, prompt } = req.body ?? {};
    if (typeof skinType !== 'string' || !skinType || skinType.length > 50) throw new HttpError(400, 'skinType required');
    if (!Array.isArray(concerns) || concerns.length > 20 || concerns.some((c) => typeof c !== 'string' || c.length > 50))
      throw new HttpError(400, 'concerns must be an array of short strings');
    if (prompt !== undefined && (typeof prompt !== 'string' || prompt.length > 500)) throw new HttpError(400, 'prompt must be at most 500 characters');
    const model = getModel();
    if (!model) throw new HttpError(503, 'Advisor unavailable');

    const text = `You are a skincare advisor. Skin type: ${skinType}. Concerns: ${concerns.join(', ') || 'none'}. Extra request: ${prompt ?? 'none'}.
Catalog (JSON): ${JSON.stringify(catalog)}
Answer with JSON only: {"summary": string, "productIds": string[]}. Choose productIds only from the catalog ids, at most 6, preferring the lowest price among equally suitable products.`;
    let out: { summary?: unknown; productIds?: unknown };
    try {
      const raw = await model.generate(text);
      out = JSON.parse(raw.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, ''));
    } catch {
      throw new HttpError(502, 'Advisor returned an invalid response');
    }
    if (typeof out?.summary !== 'string' || !Array.isArray(out.productIds)) throw new HttpError(502, 'Advisor returned an invalid response');
    res.json({ summary: out.summary, productIds: out.productIds.filter((i): i is string => typeof i === 'string' && ids.has(i)).slice(0, 6) });
  }));
}
