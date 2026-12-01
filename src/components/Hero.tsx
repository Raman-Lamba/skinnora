import React from 'react';
import { Search, X, ArrowRight, Camera, Sparkles, Store, TrendingDown, LineChart } from 'lucide-react';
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

const MODEL_IMAGE = '/src/assets/images/model_face.jpg';

// Three colours: studio blue (sampled from the photo's backdrop), cream + ink for type,
// and coral as the accent (~190° from the blue), used only on one word, the CTA and prices.
const BLUE_LIGHT = '#7c9ca7';
const BLUE_DARK = '#7597a1';
const CREAM = '#fbf4ea';
const INK = '#0e1c24';
const CORAL = '#ff6b5b';
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .14 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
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
    catalog.find((p) => p.category === 'Serums' && p.offers.filter((o) => o.inStock).length >= 3) ??
    catalog.find((p) => p.offers?.length) ??
    INITIAL_PRODUCTS[0];
  const cheapest = lowestOf(featured);

  // Real numbers from the catalog, no invented metrics.
  const priced = catalog.filter((p) => p.offers?.length > 1);
  const avgGap = priced.length
    ? Math.round(priced.reduce((s, p) => s + Math.max(...p.offers.map((o) => o.price)) - Math.min(...p.offers.map((o) => o.price)), 0) / priced.length)
    : 0;
  const storeCount = new Set(catalog.flatMap((p) => p.offers.map((o) => o.storeName))).size;
  const features = [
    { icon: Store, title: `${storeCount} stores`, sub: 'Nykaa to Amazon' },
    { icon: TrendingDown, title: `₹${avgGap} avg gap`, sub: 'cheapest vs dearest' },
    { icon: LineChart, title: 'Price history', sub: '30 days + drop alerts' },
  ];

  const rise = (i: number, y = 24) => ({
    initial: reduce ? { opacity: 0 } : { opacity: 0, y },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay: reduce ? 0 : 0.1 + i * 0.08, ease: EASE },
  });

  return (
    <section
      className="relative overflow-hidden"
      style={{ background: `linear-gradient(100deg, ${BLUE_LIGHT} 0%, ${BLUE_LIGHT} 35%, ${BLUE_DARK} 100%)`, color: INK }}
    >
      {/* The subject: the model, oversized and bleeding off the right and bottom, edges dissolved into the studio blue */}
      <motion.img
        src={MODEL_IMAGE}
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        className="pointer-events-none select-none absolute top-0 right-0 h-[62vh] w-full object-cover object-[50%_22%] [mask-image:linear-gradient(to_top,transparent,black_35%)] lg:h-[118%] lg:w-auto lg:max-w-none lg:right-[2%] xl:right-[6%] lg:[mask-image:linear-gradient(to_right,transparent_0%,black_18%,black_86%,transparent_100%)]"
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.06 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.4, ease: EASE }}
      />
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none" style={{ backgroundImage: GRAIN }} />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-[46vh] lg:pt-20 pb-8 lg:min-h-[calc(100vh-3.5rem)] lg:max-h-[960px] flex flex-col">
        <div className="flex-1 lg:max-w-[50%]">
          <motion.p {...rise(0)} className="text-xs font-semibold uppercase tracking-[0.3em]">
            Skincare · Makeup · Haircare
          </motion.p>

          <motion.h1
            {...rise(1)}
            className="mt-3 font-display uppercase leading-[0.88] tracking-tight text-[clamp(5rem,13vw,11.5rem)]"
            style={{ color: CREAM, textShadow: '0 2px 30px rgba(14,28,36,0.18)' }}
          >
            Glow
            <span className="block">
              <span className="font-editorial normal-case italic font-normal tracking-normal text-[0.55em] mr-3 align-[0.35em]">for</span>
              <span style={{ color: CORAL }}>less.</span>
            </span>
          </motion.h1>

          <motion.p {...rise(2)} className="mt-6 max-w-[38ch] text-lg sm:text-xl leading-snug font-medium">
            Every store, one search. Find what suits your skin, then pay the lowest price for it.
          </motion.p>

          <motion.form
            {...rise(3)}
            className="mt-7 max-w-lg"
            onSubmit={(e) => {
              e.preventDefault();
              onOpenPriceScanner?.(searchQuery.trim() || undefined);
            }}
          >
            <label htmlFor="hero-compare" className="sr-only">Compare a product name or link</label>
            <div className="flex gap-2 rounded-full bg-[#fbf4ea]/90 p-1.5 shadow-[0_10px_40px_rgba(14,28,36,0.18)] backdrop-blur focus-within:ring-2 focus-within:ring-[#0e1c24]/40">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" aria-hidden="true" />
                <input
                  id="hero-compare"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Niacinamide serum, or paste a store link"
                  className="w-full bg-transparent py-2.5 pl-10 pr-8 text-sm placeholder:text-[#0e1c24]/45 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-1 top-1/2 -translate-y-1/2 p-1 opacity-50 hover:opacity-100 rounded-full"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="shrink-0 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-bold transition-[filter,transform] hover:brightness-105 active:scale-[0.97]"
                style={{ backgroundColor: CORAL, color: INK }}
              >
                Compare
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            {searchQuery.trim() && (
              <p className="mt-2 pl-4 text-sm font-medium" aria-live="polite">{totalProductsCount} items match in the catalog below.</p>
            )}
          </motion.form>

          <motion.div {...rise(4)} className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
            <button type="button" onClick={onOpenAiAssistant} className="inline-flex items-center gap-1.5 underline underline-offset-4 decoration-[#0e1c24]/30 hover:decoration-[#0e1c24]">
              <Sparkles className="w-4 h-4" aria-hidden="true" /> Find products for my skin type
            </button>
            {onOpenVirtualTryOn && (
              <button type="button" onClick={onOpenVirtualTryOn} className="inline-flex items-center gap-1.5 underline underline-offset-4 decoration-[#0e1c24]/30 hover:decoration-[#0e1c24]">
                <Camera className="w-4 h-4" aria-hidden="true" /> Face Studio
              </button>
            )}
          </motion.div>
        </div>

        {/* Glass stickers on the subject */}
        <motion.button
          type="button"
          {...rise(6)}
          onClick={onOpenAiAssistant}
          className="hidden lg:flex absolute right-[40%] xl:right-[42%] top-[24%] items-center gap-2 rounded-full border border-white/40 bg-white/25 px-4 py-2 text-sm font-semibold backdrop-blur-md shadow-lg hover:bg-white/40 transition-colors"
          style={{ color: INK }}
        >
          <Sparkles className="w-4 h-4" style={{ color: CORAL }} aria-hidden="true" /> What suits my skin?
        </motion.button>
        {featured && (
          <motion.button
            type="button"
            {...rise(7)}
            onClick={() => onSelectProduct?.(featured)}
            className="hidden lg:block absolute lg:bottom-32 lg:right-[3%] w-56 text-left rounded-2xl border border-white/40 bg-white/25 p-4 backdrop-blur-md shadow-[0_10px_40px_rgba(14,28,36,0.2)] hover:bg-white/40 transition-colors"
          >
            <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] opacity-70">Lowest today · sample</span>
            <span className="mt-1 block text-sm leading-snug line-clamp-2">{displayTitle(featured.title)}</span>
            <span className="mt-2 flex items-baseline justify-between">
              <span className="font-display text-3xl" style={{ color: INK }}>₹{cheapest.price}</span>
              <span className="text-xs font-medium opacity-75">at {cheapest.storeName}</span>
            </span>
          </motion.button>
        )}

        {/* Feature strip */}
        <motion.ul {...rise(5)} className="mt-12 lg:mt-10 grid sm:grid-cols-3 gap-5 sm:gap-0 border-t border-[#0e1c24]/20 pt-6 lg:max-w-[50%]">
          {features.map(({ icon: Icon, title, sub }, i) => (
            <li key={title} className={`flex items-start gap-3 ${i > 0 ? 'sm:border-l sm:border-[#0e1c24]/20 sm:pl-6' : ''} sm:pr-6`}>
              <Icon className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                <span className="block text-sm font-bold">{title}</span>
                <span className="block text-xs opacity-75">{sub}</span>
              </span>
            </li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
};
