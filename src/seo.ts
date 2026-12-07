import type { Product } from './types';

// One source for page titles/descriptions: used live in the browser (App) and baked into
// static HTML at build time (scripts/seo-pages.ts) so crawlers and link previews see them without JS.
export interface SeoPage {
  slug: string; // '' = home
  name: string;
  title: string;
  description: string;
}

const STORES = 'Nykaa, Myntra, Amazon, Sephora and Tira';

export const SEO_PAGES: SeoPage[] = [
  {
    slug: '',
    name: 'Home',
    title: 'Skinora: Compare Beauty & Skincare Prices Across Indian Stores',
    description: `Compare skincare, makeup and haircare prices across ${STORES}. Find what suits your skin and pay the lowest price.`,
  },
  {
    slug: 'skincare',
    name: 'Skincare',
    title: 'Skincare Price Comparison: Best Price in India | Skinora',
    description: `Compare face wash, moisturiser and sunscreen prices across ${STORES}, filtered by skin type and concern.`,
  },
  {
    slug: 'lipsticks',
    name: 'Lipsticks',
    title: 'Lipstick Price Comparison: Buy at the Best Price in India | Skinora',
    description: `Compare matte, liquid and nude lipstick prices across ${STORES}, with price history and drop alerts.`,
  },
  {
    slug: 'serums',
    name: 'Serums',
    title: 'Face Serum Price Comparison: Niacinamide, Vitamin C & More | Skinora',
    description: `Compare niacinamide, vitamin C and hyaluronic acid serum prices across ${STORES}. See the cheapest store first.`,
  },
  {
    slug: 'makeup',
    name: 'Makeup',
    title: 'Makeup Price Comparison: Best Price in India | Skinora',
    description: `Compare foundation, kajal and compact prices across ${STORES}. Track price drops before you buy.`,
  },
  {
    slug: 'haircare',
    name: 'Haircare',
    title: 'Haircare Price Comparison: Shampoo, Oil & Serum Prices | Skinora',
    description: `Compare shampoo, conditioner and hair oil prices across ${STORES} and pay the lowest price.`,
  },
  {
    slug: 'personal-hygiene',
    name: 'Personal Hygiene',
    title: 'Personal Hygiene Price Comparison: Best Price in India | Skinora',
    description: `Compare body wash, deodorant and hygiene product prices across ${STORES}.`,
  },
];

// Short buying guide under each category's grid: unique text per page, the way Myntra and Purplle do it.
export const GUIDES: Record<string, { heading: string; body: string[] }> = {
  skincare: {
    heading: 'How to choose skincare for Indian weather',
    body: [
      'Start with three steps: a gentle face wash, a moisturiser that suits your skin type, and a broad-spectrum sunscreen of SPF 30 or higher every morning. Gel textures sit lighter in humid cities; creams help in dry north Indian winters.',
      'Prices for the same product often differ by ₹100 or more between stores, and sales move them again. Compare the size too: a 100 ml pack can cost less per ml than a 50 ml one even when its price tag is higher.',
    ],
  },
  lipsticks: {
    heading: 'How to choose a lipstick',
    body: [
      'Matte formulas last longest but can feel dry, so prep with a lip balm. Liquid lipsticks transfer least; satin and creamy bullets are more comfortable all day. Warm undertones suit brick reds and terracotta; cool undertones suit berry and plum.',
      'The same shade can cost noticeably less at one store than another, especially during sales. Check the shade name and size before you compare, since minis and full sizes are often listed together.',
    ],
  },
  serums: {
    heading: 'How to choose a face serum',
    body: [
      'Pick a serum for one goal: niacinamide for oil and uneven tone, vitamin C for dullness, hyaluronic acid for hydration, salicylic acid for clogged pores. Introduce one active at a time and patch-test first.',
      'Serums come in small bottles with big price gaps between stores. Compare the price per ml and the concentration on the label, not just the price tag.',
    ],
  },
  makeup: {
    heading: 'How to choose makeup that lasts',
    body: [
      'For Indian skin tones, look for foundations with a yellow or golden base, and match the shade on your jawline in daylight. Long-wear and matte formulas hold up better in heat and humidity.',
      'Makeup prices swing a lot during store sales. Compare the same shade and size across stores, and check that the seller is the brand or an authorised retailer.',
    ],
  },
  haircare: {
    heading: 'How to choose haircare',
    body: [
      'Choose a shampoo for your scalp and a conditioner or serum for your lengths. Oily scalps do better with lighter, clarifying shampoos; dry or coloured hair needs sulphate-free formulas and a leave-in serum.',
      'Haircare is often sold in several sizes, and the larger bottle is usually cheaper per ml. Compare the price per ml across stores before you buy.',
    ],
  },
  'personal-hygiene': {
    heading: 'How to choose personal hygiene products',
    body: [
      'Look for products made for your skin: fragrance-free if you are sensitive, aluminium-free deodorants if you want to avoid antiperspirants, and gentle, pH-balanced body washes for daily use.',
      'These are everyday buys, so small savings add up. Compare prices and pack sizes across stores, and set a price-drop alert on the ones you buy every month.',
    ],
  },
};

export const seoFor = (slug: string) => SEO_PAGES.find((p) => p.slug === slug) ?? SEO_PAGES[0];
export const pathFor = (slug: string) => (slug ? `/${slug}` : '/');

// Curated products get their own page at /product/<slug>; catalog (Open Beauty Facts) items stay popup-only.
export const productSlug = (id: string) => id.replace(/^prod-/, '');
export const productPath = (id: string) => `/product/${productSlug(id)}`;
export const slugFromProductPath = (pathname: string) => pathname.match(/^\/product\/([^/]+)\/?$/)?.[1];
export function productSeo(p: Product) {
  const stores = [...new Set(p.offers.map((o) => o.storeName))].join(', ');
  const desc = `Compare ${p.title} prices across ${stores}. ${p.description}`;
  return {
    title: `${p.title}: Price Comparison | Skinora`,
    description: desc.length > 160 ? desc.slice(0, desc.lastIndexOf(' ', 157)) + '...' : desc,
  };
}
