import type { Product, SkinType } from '../types';

// Demo recommender: picks are rule-weighted with seeded randomness, not real dermatology.
export type Climate = 'Humid coastal' | 'Dry north' | 'Hot plains' | 'Cool hills';
export type Undertone = 'Warm' | 'Olive' | 'Neutral' | 'Deep';

export const CLIMATES: Climate[] = ['Humid coastal', 'Dry north', 'Hot plains', 'Cool hills'];
export const UNDERTONES: Undertone[] = ['Warm', 'Olive', 'Neutral', 'Deep'];

export interface SkinMatchInput {
  skinType: SkinType;
  concerns: string[];
  climate: Climate;
  undertone: Undertone;
  prompt?: string;
  shuffle?: number;
}

export interface SkinMatchResult {
  profileName: string;
  fitzpatrick: string;
  stats: { label: string; value: number }[];
  heroIngredients: string[];
  avoid: string[];
  tips: string[];
  picks: { product: Product; score: number; reason: string }[];
}

export const SCAN_STEPS = [
  'Reading your oil and hydration balance',
  'Factoring in Indian sun and humidity',
  'Mapping melanin-safe actives',
  'Comparing prices across 5 stores',
  'Building your Skinora match',
];

const PROFILE_NAMES: Record<string, string[]> = {
  Oily: ['Monsoon Glow Seeker', 'Matte Mumbai Muse', 'Shine Tamer'],
  Dry: ['Delhi Winter Survivor', 'Thirsty Barrier Hero', 'Dewy Dream Chaser'],
  Combination: ['T-Zone Balancer', 'Two-Season Skin', 'Coastal Combo'],
  Sensitive: ['Calm Barrier Keeper', 'Soothe-First Soul', 'Gentle Routine Lover'],
  Normal: ['Balanced Glow Getter', 'Easy-Care Radiance', 'Steady Skin Star'],
  'Acne-Prone': ['Clear Skin Quester', 'Breakout Buster', 'Calm & Clear Crew'],
};
const INGREDIENTS: Record<string, string[]> = {
  Oily: ['Niacinamide', 'Salicylic acid', 'Green tea', 'Zinc PCA', 'Clay'],
  Dry: ['Ceramides', 'Hyaluronic acid', 'Squalane', 'Shea butter', 'Glycerin'],
  Combination: ['Niacinamide', 'Hyaluronic acid', 'Centella', 'Aloe vera', 'Lactic acid'],
  Sensitive: ['Centella asiatica', 'Oat extract', 'Panthenol', 'Ceramides', 'Allantoin'],
  Normal: ['Vitamin C', 'Hyaluronic acid', 'Peptides', 'Niacinamide', 'Rice water'],
  'Acne-Prone': ['Salicylic acid', 'Azelaic acid', 'Tea tree', 'Niacinamide', 'Zinc'],
};
const AVOID = ['Heavy mineral oil', 'Strong fragrance', 'High-alcohol toners', 'Harsh physical scrubs', 'Coconut oil on face', 'Overnight lemon DIYs'];
const TIPS = [
  'Reapply SPF 50 PA++++ every 3 hours outdoors. Indian UV stays high even on cloudy days.',
  'Use a gel moisturiser in the monsoon and switch to a cream from November.',
  'Pat skin dry after washing. Rubbing worsens tanning and pigmentation on melanin-rich skin.',
  'Start actives 2 nights a week and build up slowly to avoid irritation.',
  'Haldi and besan packs are fine weekly, but patch-test first.',
  'Drink water and sleep 7 hours. Skin repairs itself overnight.',
  'Wash pillow covers twice a week if you get breakouts.',
  'Niacinamide plus sunscreen is the most budget-friendly fix for uneven tone.',
  'Blot instead of re-washing when you get oily mid-day.',
];
const CLIMATE_TIPS: Record<Climate, string> = {
  'Humid coastal': 'Coastal humidity means lighter layers. Skip heavy creams in the daytime.',
  'Dry north': 'North Indian winters strip moisture, so seal in hydration on damp skin.',
  'Hot plains': 'Heat makes you sweat off sunscreen, so carry an SPF stick or spray.',
  'Cool hills': 'Cold wind and high-altitude UV mean you need both a barrier cream and SPF.',
};
const FITZ: Record<Undertone, string[]> = {
  Warm: ['Type III', 'Type IV'],
  Olive: ['Type III', 'Type IV'],
  Neutral: ['Type III', 'Type IV', 'Type V'],
  Deep: ['Type V', 'Type VI'],
};

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickN<T>(arr: T[], n: number, r: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

const lowest = (p: Product) => Math.min(...(p.offers.filter((o) => o.inStock).length ? p.offers.filter((o) => o.inStock) : p.offers).map((o) => o.price));

// Same answers give the same result; bump `shuffle` for a fresh set.
export function skinMatch(input: SkinMatchInput, products: Product[]): SkinMatchResult {
  const r = rng(hash(JSON.stringify([input.skinType, [...input.concerns].sort(), input.climate, input.undertone, input.prompt ?? '', input.shuffle ?? 0])));
  const type = input.skinType in PROFILE_NAMES ? input.skinType : 'Normal';
  const q = (input.prompt ?? '').toLowerCase().trim();
  const budget = Number(q.match(/(?:under|below|<)\s*₹?\s*(\d+)/)?.[1]) || Infinity;

  const scored = products
    .filter((p) => p.offers?.length)
    .map((p) => {
      let s = r() * 30;
      let reason = `Suits ${input.climate.toLowerCase()} weather`;
      if (p.skinType?.includes(input.skinType)) { s += 30; reason = `Made for ${input.skinType.toLowerCase()} skin`; }
      else if (p.skinType?.includes('All Skin Types')) s += 15;
      const hit = p.concerns?.find((c) => input.concerns.includes(c));
      if (hit) { s += 25; reason = `Targets ${hit.toLowerCase()}`; }
      if (q && `${p.title} ${p.brand} ${p.description ?? ''}`.toLowerCase().includes(q)) s += 25;
      if (lowest(p) <= budget) s += budget < Infinity ? 15 : 0; else s -= 40;
      return { product: p, s, reason };
    })
    .sort((a, b) => b.s - a.s)
    .slice(0, 6);

  return {
    profileName: pickN(PROFILE_NAMES[type], 1, r)[0],
    fitzpatrick: pickN(FITZ[input.undertone], 1, r)[0],
    stats: [
      { label: 'Hydration', value: Math.round((type === 'Dry' ? 30 : type === 'Oily' ? 65 : 50) + r() * 25) },
      { label: 'Oil balance', value: Math.round((type === 'Oily' || type === 'Acne-Prone' ? 70 : type === 'Dry' ? 25 : 48) + r() * 20) },
      { label: 'Sun sensitivity', value: Math.round((input.undertone === 'Deep' ? 35 : 55) + r() * 30) },
      { label: 'Barrier strength', value: Math.round((type === 'Sensitive' ? 40 : 60) + r() * 30) },
    ],
    heroIngredients: pickN(INGREDIENTS[type], 3, r),
    avoid: pickN(AVOID, 2, r),
    tips: [CLIMATE_TIPS[input.climate], ...pickN(TIPS, 2, r)],
    picks: scored.map((x, i) => ({ product: x.product, score: Math.max(78, 98 - i * 3 - Math.floor(r() * 3)), reason: x.reason })),
  };
}
