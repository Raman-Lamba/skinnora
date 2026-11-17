import type { StoreName } from '../types';

/** Search-link builder. Stores block bots, so these are search URLs (work for any product), never invented product pages. */
export function buildStoreLink(store: StoreName, product: { title: string; brand: string }): string {
  const { brand, title } = product;
  const rest = title.toLowerCase().startsWith(brand.toLowerCase()) ? title.slice(brand.length).trim() : title;
  const query = `${brand} ${rest}`.trim().slice(0, 80).trim();
  const enc = encodeURIComponent;
  switch (store) {
    case 'Nykaa': return `https://www.nykaa.com/search/result/?q=${enc(query)}`;
    // Sephora India's own search URL is unverified, so search Google restricted to its site.
    case 'Sephora': return `https://www.google.com/search?q=${enc('site:sephora.in ' + query)}`;
    case 'Myntra': return `https://www.myntra.com/${query.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join('-') ?? ''}`;
    case 'Dot & Key': return `https://www.dotandkey.com/search?q=${enc(query)}`;
    case 'Amazon': return `https://www.amazon.in/s?k=${enc(query)}`;
    case 'Tira': return `https://www.tirabeauty.com/search?q=${enc(query)}`;
    case 'Official Store': return `https://www.google.com/search?q=${enc(brand + ' official site')}`;
  }
}
