// Demo "face analysis": tone comes from real camera pixels, the rest is seeded flavour text.
export type Audience = 'women' | 'men' | 'all';
export type Undertone = 'Warm' | 'Olive' | 'Neutral' | 'Cool';
export type Depth = 'Fair' | 'Light' | 'Medium' | 'Tan' | 'Deep';

export interface FaceRead {
  hex: string;
  depth: Depth;
  undertone: Undertone;
  shape: string;
  shapeTip: string;
  shades: { name: string; hex: string }[];
  tips: string[];
  bestLook: number;
}

const SHAPES = ['Oval', 'Round', 'Square', 'Heart', 'Long'] as const;
const SHAPE_TIPS: Record<'women' | 'men', Record<(typeof SHAPES)[number], string>> = {
  women: {
    Oval: 'Balanced proportions. Almost any lip shape works, so try a soft overline.',
    Round: 'A little contour under the cheekbones and a defined lip add structure.',
    Square: 'Soft, rounded blush on the apples balances a strong jaw.',
    Heart: 'Keep highlight low on the cheeks and let the lips be the focus.',
    Long: 'Blush across the cheeks, not up, adds width.',
  },
  men: {
    Oval: 'Most beard styles suit you. A short boxed beard keeps it sharp.',
    Round: 'Keep the sides short and a little length at the chin to add angles.',
    Square: 'A light stubble or a rounded beard softens a strong jaw.',
    Heart: 'A fuller beard at the jaw balances a wider forehead.',
    Long: 'Keep the chin short and the sides fuller.',
  },
};
const SHADES: Record<Undertone, { name: string; hex: string }[]> = {
  Warm: [{ name: 'Terracotta', hex: '#b5543c' }, { name: 'Brick red', hex: '#9b2d20' }, { name: 'Caramel nude', hex: '#a86b4c' }],
  Olive: [{ name: 'Rosewood', hex: '#8e4a4d' }, { name: 'Mauve', hex: '#9c6672' }, { name: 'Coffee', hex: '#6b3e2e' }],
  Neutral: [{ name: 'Berry', hex: '#8a2346' }, { name: 'Rose nude', hex: '#b97a76' }, { name: 'Classic red', hex: '#b0182b' }],
  Cool: [{ name: 'Plum', hex: '#6b2147' }, { name: 'Pink nude', hex: '#c58a92' }, { name: 'Blue red', hex: '#a3132f' }],
};
const TIPS: Record<'women' | 'men', string[]> = {
  women: [
    'A peach colour corrector under concealer cancels dark circles on Indian skin.',
    'Choose a foundation with a yellow base. Pink bases look grey on warm skin.',
    'Gel kajal on the waterline holds up better in humidity.',
    'Use SPF 50 every day. Tan settles fastest on the forehead and cheekbones.',
  ],
  men: [
    'Wash your face twice a day, and use a face wash, not soap.',
    'Use a gel sunscreen. It feels like nothing and stops tanning.',
    'Use beard oil after a shower, when the pores are open.',
    'Use a niacinamide serum to even out tone and control mid-day oil.',
  ],
};

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function readTone(r: number, g: number, b: number): { hex: string; depth: Depth; undertone: Undertone } {
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const depth: Depth = lum > 200 ? 'Fair' : lum > 165 ? 'Light' : lum > 125 ? 'Medium' : lum > 90 ? 'Tan' : 'Deep';
  const undertone: Undertone =
    b >= g ? 'Cool' : g > r * 0.9 ? 'Olive' : r - b > 55 ? 'Warm' : 'Neutral';
  const hex = '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  return { hex, depth, undertone };
}

export function readFace(rgb: [number, number, number], audience: Audience, lookCount: number): FaceRead {
  const tone = readTone(...rgb);
  const who = audience === 'men' ? 'men' : 'women';
  const h = hash(tone.hex + audience);
  const shape = SHAPES[h % SHAPES.length];
  const pool = TIPS[who];
  return {
    ...tone,
    shape,
    shapeTip: SHAPE_TIPS[who][shape],
    shades: SHADES[tone.undertone],
    tips: [pool[h % pool.length], pool[(h + 1) % pool.length]],
    bestLook: lookCount ? (h >>> 3) % lookCount : 0,
  };
}

// Fallback when there is no camera: a typical Indian medium-warm tone.
export const DEFAULT_RGB: [number, number, number] = [176, 128, 98];
