import React from 'react';
import { Search, X, ArrowRight, Camera, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Product } from '../types';
import { INITIAL_PRODUCTS } from '../data/mockProducts';
import { displayTitle } from '../utils/display';

interface HeroProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onOpenAiAssistant: () => void;
  totalProductsCount: number;
  onSelectProduct?: (product: Product) => void;
  allProducts?: Product[];
  onOpenVirtualTryOn?: () => void;
  onOpenPriceScanner?: (initialQuery?: string) => void;
}

// Three colours: forest (dark base), sand (type), coral (accent, ~135° from the green). Coral is used sparingly.
const FOREST = '#13261d';
const SAND = '#efe6d8';
const CORAL = '#ff6b5b';
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const EASE = [0.16, 1, 0.3, 1] as const;

const lowestOf = (p: Product) => {
  const inStock = p.offers.filter((o) => o.inStock);
  return (inStock.length ? inStock : p.offers).reduce((m, o) => (o.price < m.price ? o : m));
};

export const Hero: React.FC<HeroProps> = ({
  searchQuery,
  setSearchQuery,
  onOpenAiAssistant,
  totalProductsCount,
  onSelectProduct,
  allProducts,
  onOpenVirtualTryOn,
  onOpenPriceScanner,
}) => {
  const reduce = useReducedMotion();
  const catalog = allProducts && allProducts.length > 0 ? allProducts : INITIAL_PRODUCTS;
  const featured =
    catalog.find((p) => p.offers.filter((o) => o.inStock).length >= 3 && p.priceAnalytics?.data30?.length) ??
    catalog.find((p) => p.offers?.length) ??
    INITIAL_PRODUCTS[0];
  const cheapest = lowestOf(featured);

  // Real numbers from the catalog, no invented metrics.
  const priced = catalog.filter((p) => p.offers?.length > 1);
  const avgGap = priced.length
    ? Math.round(priced.reduce((s, p) => s + Math.max(...p.offers.map((o) => o.price)) - Math.min(...p.offers.map((o) => o.price)), 0) / priced.length)
    : 0;
  const storeCount = new Set(catalog.flatMap((p) => p.offers.map((o) => o.storeName))).size;
  const stats = [
    { value: `${storeCount}`, label: 'Stores compared' },
    { value: `₹${avgGap}`, label: 'Avg gap between stores' },
    { value: `${catalog.length}+`, label: 'Products tracked' },
    { value: '30d', label: 'Price history' },
  ];

  const history = featured.priceAnalytics?.data30?.map((d) => d.lowest) ?? [];
  const hMin = Math.min(...history), hMax = Math.max(...history);
  const spark = history
    .map((v, i) => `${(i / Math.max(1, history.length - 1)) * 100},${hMax === hMin ? 20 : 36 - ((v - hMin) / (hMax - hMin)) * 32}`)
    .join(' ');

  const rise = (i: number, y = 18) => ({
    initial: reduce ? { opacity: 0 } : { opacity: 0, y },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay: reduce ? 0 : 0.05 + i * 0.08, ease: EASE },
  });

  const Stat = ({ s, align }: { s: (typeof stats)[number]; align: 'left' | 'right' }) => (
    <div className={align === 'right' ? 'text-right' : ''}>
      <p className="font-['Instrument_Serif'] text-4xl leading-none">{s.value}</p>
      <p className="mt-1.5 text-[10px] uppercase tracking-[0.2em] opacity-55">{s.label}</p>
    </div>
  );

  return (
    <section className="relative overflow-hidden" style={{ backgroundColor: FOREST, color: SAND }}>
      {/* Coral bloom rising from the bottom, fluted-glass ribs, and film grain */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ background: `radial-gradient(ellipse 65% 55% at 50% 92%, ${CORAL}b3, ${CORAL}40 40%, transparent 72%)` }}
        animate={reduce ? undefined : { opacity: [0.85, 1, 0.85] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent_25%,black_80%)]"
        style={{ background: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.045) 0 1px, transparent 1px 16px)' }}
      />
      <div aria-hidden="true" className="absolute inset-0" style={{ backgroundImage: GRAIN }} />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 text-center">
        {/* Side stats, desktop */}
        <div className="hidden lg:flex absolute left-8 top-36 flex-col gap-10 text-left">
          <motion.div {...rise(3)}><Stat s={stats[0]} align="left" /></motion.div>
          <motion.div {...rise(4)}><Stat s={stats[1]} align="left" /></motion.div>
        </div>
        <div className="hidden lg:flex absolute right-8 top-36 flex-col gap-10">
          <motion.div {...rise(3)}><Stat s={stats[2]} align="right" /></motion.div>
          <motion.div {...rise(4)}><Stat s={stats[3]} align="right" /></motion.div>
        </div>

        <motion.p {...rise(0)} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: CORAL }} />
          Nykaa · Sephora · Dot &amp; Key · Myntra · Amazon
        </motion.p>

        <motion.h1
          {...rise(1)}
          className="mx-auto mt-7 max-w-4xl font-['Instrument_Serif'] font-normal leading-[0.98] tracking-tight text-[clamp(3rem,8vw,6.75rem)]"
        >
          Pay the <em style={{ color: CORAL }}>lowest</em> price for skin you care about.
        </motion.h1>

        <motion.p {...rise(2)} className="mx-auto mt-6 max-w-[44ch] text-base sm:text-lg leading-relaxed opacity-75">
          One search across every store. See 30 days of price history and get told the moment it drops.
        </motion.p>

        <motion.form
          {...rise(3)}
          className="mx-auto mt-9 max-w-xl"
          onSubmit={(e) => {
            e.preventDefault();
            onOpenPriceScanner?.(searchQuery.trim() || undefined);
          }}
        >
          <label htmlFor="hero-compare" className="sr-only">Compare a product name or link</label>
          <div className="flex gap-2 rounded-full border border-white/15 bg-white/[0.07] p-1.5 backdrop-blur-md focus-within:border-white/40 transition-colors">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-60" aria-hidden="true" />
              <input
                id="hero-compare"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Niacinamide serum, or paste a store link"
                className="w-full bg-transparent py-2.5 pl-10 pr-8 text-sm text-[#efe6d8] placeholder:text-[#efe6d8]/45 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-1 top-1/2 -translate-y-1/2 p-1 opacity-60 hover:opacity-100 rounded-full"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition-[filter,transform] hover:brightness-110 active:scale-[0.97]"
              style={{ backgroundColor: CORAL, color: FOREST }}
            >
              Compare
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          {searchQuery.trim() && (
            <p className="mt-2 text-sm opacity-70" aria-live="polite">{totalProductsCount} items match in the catalog below.</p>
          )}
        </motion.form>

        <motion.div {...rise(4)} className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
          <button type="button" onClick={onOpenAiAssistant} className="inline-flex items-center gap-1.5 opacity-80 hover:opacity-100 underline underline-offset-4 decoration-white/25 hover:decoration-white/70">
            <Sparkles className="w-4 h-4" aria-hidden="true" /> Find products for my skin type
          </button>
          {onOpenVirtualTryOn && (
            <button type="button" onClick={onOpenVirtualTryOn} className="inline-flex items-center gap-1.5 opacity-80 hover:opacity-100 underline underline-offset-4 decoration-white/25 hover:decoration-white/70">
              <Camera className="w-4 h-4" aria-hidden="true" /> Face Studio
            </button>
          )}
        </motion.div>

        {/* Stats, mobile and tablet */}
        <motion.div {...rise(5)} className="lg:hidden mt-10 grid grid-cols-2 sm:grid-cols-4 gap-6 text-left">
          {stats.map((s) => <Stat key={s.label} s={s} align="left" />)}
        </motion.div>

        {/* Product UI cards: large, rising from below and cut off by the section edge */}
        <div className="mt-14 sm:mt-20 grid grid-cols-1 sm:grid-cols-[1fr_0.9fr_1fr] gap-4 items-end text-left -mb-16 sm:-mb-20">
          <motion.button
            type="button"
            {...rise(6, 60)}
            onClick={() => onSelectProduct?.(featured)}
            className="hidden sm:block rounded-t-2xl border border-white/12 bg-white/[0.06] p-5 pb-24 backdrop-blur-md -rotate-2 origin-bottom-right hover:bg-white/[0.09] transition-colors"
          >
            <p className="text-[11px] uppercase tracking-[0.18em] opacity-60 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#efe6d8]/60" /> Price check · sample
            </p>
            <p className="mt-2 text-sm line-clamp-1">{displayTitle(featured.title)}</p>
            <ul className="mt-4 space-y-2.5">
              {featured.offers.slice(0, 4).map((o) => (
                <li key={o.storeName} className="flex items-center justify-between text-sm">
                  <span className="opacity-75">{o.storeName}</span>
                  <span className="flex items-center gap-2">
                    {o.storeName === cheapest.storeName && (
                      <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: CORAL, color: FOREST }}>Lowest</span>
                    )}
                    <span className="font-mono">₹{o.price}</span>
                  </span>
                </li>
              ))}
            </ul>
          </motion.button>

          <motion.button
            type="button"
            {...rise(5, 80)}
            onClick={onOpenAiAssistant}
            className="rounded-t-2xl p-5 pb-24 text-center shadow-[0_-10px_60px_rgba(255,107,91,0.35)] transition-transform hover:-translate-y-1"
            style={{ background: `linear-gradient(180deg, ${CORAL}, #e8503f)`, color: FOREST }}
          >
            <p className="text-[11px] uppercase tracking-[0.18em] font-semibold opacity-80">Skin match</p>
            <svg viewBox="0 0 120 70" className="mx-auto mt-3 w-40" aria-hidden="true">
              <path d="M10 64 A50 50 0 0 1 110 64" fill="none" stroke={FOREST} strokeOpacity="0.2" strokeWidth="10" strokeLinecap="round" />
              <motion.path
                d="M10 64 A50 50 0 0 1 110 64" fill="none" stroke={FOREST} strokeWidth="10" strokeLinecap="round"
                initial={{ pathLength: reduce ? 0.94 : 0 }}
                animate={{ pathLength: 0.94 }}
                transition={{ duration: 1.4, delay: reduce ? 0 : 0.8, ease: EASE }}
              />
            </svg>
            <p className="-mt-12 font-['Instrument_Serif'] text-5xl leading-none">94</p>
            <p className="mt-2 text-xs font-medium opacity-80">Take the 30-second quiz</p>
          </motion.button>

          <motion.button
            type="button"
            {...rise(7, 60)}
            onClick={() => onSelectProduct?.(featured)}
            className="hidden sm:block rounded-t-2xl border border-white/12 bg-white/[0.06] p-5 pb-24 backdrop-blur-md rotate-2 origin-bottom-left hover:bg-white/[0.09] transition-colors"
          >
            <p className="text-[11px] uppercase tracking-[0.18em] opacity-60 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#efe6d8]/60" /> 30-day lowest price
            </p>
            <p className="mt-2 font-['Instrument_Serif'] text-4xl leading-none">₹{cheapest.price}</p>
            <p className="mt-1 text-xs opacity-60">at {cheapest.storeName} today</p>
            {history.length > 1 && (
              <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="mt-4 h-16 w-full" aria-hidden="true">
                <motion.polyline
                  points={spark} fill="none" stroke={CORAL} strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.8, delay: reduce ? 0 : 0.9 }}
                />
              </svg>
            )}
          </motion.button>
        </div>
      </div>
    </section>
  );
};
