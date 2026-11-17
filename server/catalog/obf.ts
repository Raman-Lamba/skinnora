import type { PriceHistoryPoint, Product, ProductCategory } from '../../src/types';
import { INITIAL_PRODUCTS } from '../../src/data/mockProducts';
import { sampleOffers, rngFor } from './sampleOffers';

const PAGE_SIZE = 12;
const TTL = 60 * 60 * 1000;
const MAX_CACHE = 200;
const TERMS: Record<ProductCategory, string> = {
  Skincare: 'face cream', Serums: 'serum', Lipsticks: 'lipstick', Makeup: 'foundation', Haircare: 'shampoo', 'Personal Hygiene': 'soap',
};
type Result = { items: Product[]; hasMore: boolean; degraded?: boolean };

const cache = new Map<string, { at: number; value: Result }>();
const seen = new Map<string, Map<string, number>>(); // query key -> code -> page first shown
const curatedTitles = new Set(INITIAL_PRODUCTS.map((p) => p.title.toLowerCase()));
export const clearCatalogCache = () => { cache.clear(); seen.clear(); };

function history(code: string, price: number, n: number, stores: Product['offers']): PriceHistoryPoint[] {
  const rnd = rngFor('h' + code + n);
  const at = (s: string) => stores.find((o) => o.storeName === s)?.price ?? price;
  return Array.from({ length: n }, (_, i) => {
    const f = i === n - 1 ? 1 : 1 + (rnd() * 0.2 - 0.05);
    const p = (v: number) => Math.round(v * f);
    return { date: `Day ${i + 1}`, Nykaa: p(at('Nykaa')), Sephora: p(at('Sephora')), Myntra: p(at('Myntra')), lowest: p(price) };
  });
}

function toProduct(raw: any, category: ProductCategory): Product | null {
  const title = typeof raw?.product_name === 'string' ? raw.product_name.trim() : '';
  const code = typeof raw?.code === 'string' ? raw.code : '';
  const img = typeof raw?.image_front_url === 'string' ? raw.image_front_url : '';
  if (!title || !code || !img.startsWith('https://')) return null;
  const brand = (typeof raw.brands === 'string' && raw.brands.split(',')[0].trim()) || 'Unknown';
  const offers = sampleOffers(code, category, { title, brand });
  const lowest = offers.find((o) => o.isLowest)!.price;
  const prices = offers.map((o) => o.price);
  return {
    id: `obf-${code}`, title, brand, category, imageURL: img, skinType: ['All Skin Types'], concerns: [], rating: 0, reviewsCount: 0,
    description: (typeof raw.categories === 'string' && raw.categories.trim()) || 'Product details from Open Beauty Facts.',
    volume: typeof raw.quantity === 'string' ? raw.quantity : '',
    ingredients: typeof raw.ingredients_text === 'string' ? raw.ingredients_text.split(',').map((s: string) => s.trim()).filter(Boolean).slice(0, 30) : [],
    keyHighlights: [], offers,
    priceAnalytics: {
      productId: `obf-${code}`, data30: history(code, lowest, 30, offers), data90: history(code, lowest, 90, offers),
      allTimeLow: Math.round(lowest * 0.95), avgPrice30: Math.round(lowest * 1.03), avgPrice90: Math.round(lowest * 1.06),
      dealVerdict: 'Average', verdictNote: 'Based on sample prices.',
    },
    source: 'openbeautyfacts',
  };
}

export async function fetchCatalogPage(opts: { page: number; category?: ProductCategory; q?: string; fetchImpl?: typeof fetch }): Promise<Result> {
  const { page, category, q } = opts;
  const qKey = `${category ?? ''}|${q ?? ''}`;
  const key = `${page}|${qKey}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value;

  const term = q || (category ? TERMS[category] : 'serum');
  const url = 'https://world.openbeautyfacts.org/cgi/search.pl?' + new URLSearchParams({
    search_terms: term, search_simple: '1', action: 'process', json: '1', page: String(page), page_size: String(PAGE_SIZE),
    fields: 'code,product_name,brands,image_front_url,categories,ingredients_text,quantity',
  });
  try {
    const res = await (opts.fetchImpl ?? fetch)(url, { headers: { 'User-Agent': 'SkinoraStudentProject/1.0' }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`upstream ${res.status}`);
    const rows: unknown[] = ((await res.json()) as { products?: unknown[] }).products ?? [];
    const pages = seen.get(qKey) ?? new Map<string, number>();
    const items: Product[] = [];
    for (const raw of rows) {
      const p = toProduct(raw, category ?? 'Skincare');
      if (!p || curatedTitles.has(p.title.toLowerCase())) continue;
      const code = p.id.slice(4);
      if ((pages.get(code) ?? page) !== page || items.some((i) => i.id === p.id)) continue;
      pages.set(code, page);
      items.push(p);
    }
    seen.set(qKey, pages);
    const value = { items, hasMore: rows.length >= PAGE_SIZE };
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value!);
    cache.set(key, { at: Date.now(), value });
    return value;
  } catch {
    return { items: [], hasMore: false, degraded: true };
  }
}
