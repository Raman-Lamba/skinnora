import React from 'react';
import { Search, X, ArrowRight, Camera, Sparkles } from 'lucide-react';
import { Product, ProductCategory, StoreName } from '../types';
import { INITIAL_PRODUCTS } from '../data/mockProducts';
import { PriceStrip } from './PriceStrip';

interface HeroProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: ProductCategory | 'All';
  setSelectedCategory: (category: ProductCategory | 'All') => void;
  selectedStore: StoreName | 'All';
  setSelectedStore: (store: StoreName | 'All') => void;
  onOpenAiAssistant: () => void;
  totalProductsCount: number;
  onSelectProduct?: (product: Product) => void;
  allProducts?: Product[];
  onOpenVirtualTryOn?: () => void;
  onOpenPriceScanner?: (initialQuery?: string) => void;
}

const CATEGORIES: ProductCategory[] = ['Skincare', 'Serums', 'Lipsticks', 'Makeup', 'Haircare', 'Personal Hygiene'];
const STORES: StoreName[] = ['Nykaa', 'Sephora', 'Dot & Key', 'Myntra'];

const chip = (active: boolean) =>
  `rounded-md border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 ${
    active
      ? 'border-rose-700 bg-rose-700 text-white'
      : 'border-stone-300 bg-white text-stone-700 hover:border-stone-400'
  }`;

export const Hero: React.FC<HeroProps> = ({
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  selectedStore,
  setSelectedStore,
  onOpenAiAssistant,
  totalProductsCount,
  onSelectProduct,
  allProducts,
  onOpenVirtualTryOn,
  onOpenPriceScanner,
}) => {
  const catalog = allProducts && allProducts.length > 0 ? allProducts : INITIAL_PRODUCTS;
  const featured =
    catalog.find((p) => p.offers.filter((o) => o.inStock).length >= 3) ?? catalog[0];
  const inStock = featured?.offers.filter((o) => o.inStock) ?? [];
  const cheapest = inStock.length ? inStock.reduce((m, o) => (o.price < m.price ? o : m), inStock[0]) : null;

  return (
    <section className="bg-stone-50 border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-10 items-center">
        <div>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-rose-950 leading-[1.05] text-balance">
            Pay the lowest price for skin you care about.
          </h1>
          <p className="mt-5 max-w-[52ch] text-stone-600 text-base sm:text-lg leading-relaxed">
            Compare Nykaa, Sephora, Dot &amp; Key and Myntra side by side, see the price history, and get told when it
            drops.
          </p>

          <form
            className="mt-7 max-w-xl"
            onSubmit={(e) => {
              e.preventDefault();
              onOpenPriceScanner?.(searchQuery.trim() || undefined);
            }}
          >
            <label htmlFor="hero-compare" className="block text-sm font-medium text-stone-700 mb-1.5">
              Compare a product name or link
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500" aria-hidden="true" />
                <input
                  id="hero-compare"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Niacinamide serum, or paste a store link"
                  className="w-full rounded-lg border border-stone-300 bg-white py-2.5 pl-9 pr-9 text-sm text-stone-900 placeholder:text-stone-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-stone-500 hover:text-stone-800 rounded"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
              >
                Compare
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            {searchQuery.trim() && (
              <p className="mt-2 text-sm text-stone-600" aria-live="polite">
                {totalProductsCount} items match in the catalog below.
              </p>
            )}
          </form>

          <div className="mt-6">
            <div className="flex items-center justify-between max-w-xl mb-2">
              <span className="text-sm font-medium text-stone-700">Category</span>
              {selectedCategory !== 'All' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className="text-sm text-rose-700 underline"
                >
                  Show all
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={selectedCategory === c}
                  onClick={() => setSelectedCategory(selectedCategory === c ? 'All' : c)}
                  className={chip(selectedCategory === c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between max-w-xl mb-2">
              <span className="text-sm font-medium text-stone-700">Store</span>
              {selectedStore !== 'All' && (
                <button
                  type="button"
                  onClick={() => setSelectedStore('All')}
                  className="text-sm text-rose-700 underline"
                >
                  All stores
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {STORES.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={selectedStore === s}
                  onClick={() => setSelectedStore(selectedStore === s ? 'All' : s)}
                  className={chip(selectedStore === s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {onOpenVirtualTryOn && (
              <button
                type="button"
                onClick={onOpenVirtualTryOn}
                className="inline-flex items-center gap-1.5 text-stone-700 hover:text-rose-800 underline underline-offset-4"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                Try shades on camera
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAiAssistant}
              className="inline-flex items-center gap-1.5 text-stone-700 hover:text-rose-800 underline underline-offset-4"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              Ask the AI assistant
            </button>
          </div>
        </div>

        {featured && (
          <div className="rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="font-serif text-xl font-bold text-rose-950 leading-snug">{featured.title}</h2>
            <p className="mt-1 text-sm text-stone-600">
              {featured.brand} <span className="font-mono">{featured.volume}</span>
            </p>
            <div className="mt-4">
              <PriceStrip offers={featured.offers} size="lg" />
              <p className="mt-2 text-xs text-stone-500">Sample prices. Open a store to see today's price.</p>
            </div>
            {cheapest && (
              <p className="mt-4 text-sm text-stone-700">
                Lowest sample price: <span className="font-mono font-semibold">₹{cheapest.price}</span> at{' '}
                {cheapest.storeName}
              </p>
            )}
            {onSelectProduct && (
              <button
                type="button"
                onClick={() => onSelectProduct(featured)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-semibold text-rose-800 hover:border-stone-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
              >
                See price history
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
