import type { ProductCategory, RetailerOffer, StoreName } from '../../src/types';
import { buildStoreLink } from '../../src/utils/storeLinks';

const RANGE: Record<ProductCategory, [number, number]> = {
  Skincare: [250, 900], Serums: [399, 1500], Lipsticks: [199, 1200],
  Makeup: [249, 1500], Haircare: [199, 800], 'Personal Hygiene': [99, 500],
};
const OTHERS: StoreName[] = ['Sephora', 'Myntra', 'Amazon', 'Tira', 'Dot & Key'];
const DELIVERY = ['1 - 2 Days', '2 - 3 Days', '3 Days', '3 - 5 Days', '4 - 6 Days'];

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rngFor = (code: string) => {
  let h = 2166136261;
  for (const c of code) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return mulberry32(h >>> 0);
};

/** Deterministic made-up prices (same code, same output); every offer is flagged priceSource 'sample'. */
export function sampleOffers(code: string, category: ProductCategory, product: { title: string; brand: string }): RetailerOffer[] {
  const rnd = rngFor(code);
  const [lo, hi] = RANGE[category];
  const base = lo + rnd() * (hi - lo);
  const pool = [...OTHERS];
  const stores: StoreName[] = ['Nykaa'];
  const count = 3 + Math.floor(rnd() * 2);
  while (stores.length < count) stores.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  const outOfStock = rnd() < 0.5 ? 1 + Math.floor(rnd() * (count - 1)) : -1;
  const offers: RetailerOffer[] = stores.map((storeName, i) => {
    const price = Math.round(base * (0.9 + rnd() * 0.25));
    const mrp = Math.max(price, Math.round(price * (1.1 + rnd() * 0.25)));
    return {
      storeName, price, mrp, discountPercent: Math.round((1 - price / mrp) * 100),
      productUrl: buildStoreLink(storeName, product), inStock: i !== outOfStock,
      deliveryEstimate: DELIVERY[Math.floor(rnd() * DELIVERY.length)], isLowest: false, priceSource: 'sample',
    };
  });
  // Ties go to the first store so exactly one offer is flagged.
  const cheapest = offers.filter((o) => o.inStock).reduce((a, b) => (b.price < a.price ? b : a));
  cheapest.isLowest = true;
  return offers;
}
