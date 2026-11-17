import type { Product, StoreName } from '../types';
import { buildStoreLink } from './storeLinks';

/** Open Beauty Facts titles are often ALL CAPS; only those get re-cased, curated titles are left alone. */
export function displayTitle(title: string): string {
  const t = title.trim();
  if (!/[A-Z]/.test(t) || t !== t.toUpperCase()) return t;
  return t.toLowerCase().replace(/(^|[\s(\-/])(\p{L})/gu, (_, sep: string, c: string) => sep + c.toUpperCase());
}

/** Brand to show, or '' when unknown. */
export const displayBrand = (p: Pick<Product, 'brand'>): string => (p.brand === 'Unknown' ? '' : p.brand);

export const storeHref = (store: StoreName, p: Pick<Product, 'title' | 'brand'>): string =>
  buildStoreLink(store, { title: displayTitle(p.title), brand: displayBrand(p) });

export const SAMPLE_NOTE = "Sample prices. Open a store to see today's price.";
