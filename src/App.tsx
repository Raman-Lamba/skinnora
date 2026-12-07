import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { FilterSidebar } from './components/FilterSidebar';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { WishlistDrawer } from './components/WishlistDrawer';
import { AiBeautyAssistant } from './components/AiBeautyAssistant';
import { NotificationToast } from './components/NotificationToast';
import { VirtualTryOnModal } from './components/VirtualTryOnModal';
import { PriceComparisonScannerModal } from './components/PriceComparisonScannerModal';
import { Footer } from './components/Footer';
import { INITIAL_PRODUCTS } from './data/mockProducts';
import { useInfiniteCatalog, useDebounced } from './hooks/useInfiniteCatalog';
import { SAMPLE_NOTE } from './utils/display';
import {
  Product,
  FilterState,
  WishlistItem,
  NotificationAlert,
  ProductCategory,
  StoreName,
  ShadeOption,
} from './types';
import {
  getWishlist,
  saveWishlist,
  toggleWishlist,
  updateTargetPrice,
  getNotifications,
  saveNotifications,
  simulatePriceDropAlert,
  dismissNotification,
} from './services/storageService';
import {
  fetchWishlist,
  putWishlist,
  deleteWishlist,
  fetchNotifications,
  simulateAlert,
  dismissAlert,
} from './services/api';

const CATEGORY_SLUGS: (ProductCategory | 'All')[] = ['Skincare', 'Lipsticks', 'Serums', 'Makeup', 'Haircare', 'Personal Hygiene'];
const slugOf = (c: string) => c.toLowerCase().replace(/\s+/g, '-');
const catFromSlug = (slug: string) => CATEGORY_SLUGS.find((c) => slugOf(c) === slug.toLowerCase()) ?? 'All';
// Old links used #/skincare; move them to the real path before the first render.
if (window.location.hash.startsWith('#/')) {
  window.history.replaceState(null, '', pathFor(window.location.hash.slice(2).replace(/\/$/, '')));
}
const catFromPath = () => catFromSlug(window.location.pathname.replace(/^\/|\/$/g, ''));
const productFromPath = () => {
  const slug = slugFromProductPath(window.location.pathname);
  return (slug && INITIAL_PRODUCTS.find((p) => productSlug(p.id) === slug)) || null;
};
const setMeta = (sel: string, attr: string, value: string) => document.querySelector(sel)?.setAttribute(attr, value);
const OFFLINE_NOTE = 'Working offline: changes saved on this device';
import { SlidersHorizontal, Sparkles, AlertCircle, RotateCcw } from 'lucide-react';
import { seoFor, pathFor, productPath, productSeo, slugFromProductPath, productSlug, GUIDES } from './seo';

export default function App() {
  const [localProducts, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(productFromPath);

  // Filters State
  const [filters, setFilters] = useState<FilterState>({
    searchQuery: '',
    category: catFromPath(),
    brand: 'All',
    selectedStore: 'All',
    skinType: 'All',
    concern: 'All',
    priceRange: [0, 3500],
    inStockOnly: false,
    sortBy: 'lowestPrice',
  });

  // Each category is its own page (/skincare, /lipsticks, /serums); URL and filter stay in sync.
  useEffect(() => {
    const sync = () => {
      const product = productFromPath();
      setSelectedProduct(product);
      if (product) return; // a product page keeps the category underneath it
      const cat = catFromPath();
      setFilters((prev) => (prev.category === cat ? prev : { ...prev, category: cat, searchQuery: '' }));
      window.scrollTo(0, 0);
    };
    // In-app links to category pages switch without a full page reload.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a || a.origin !== window.location.origin || a.target || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const slug = a.pathname.replace(/^\/|\/$/g, '');
      if (slug && catFromSlug(slug) === 'All') return;
      e.preventDefault();
      if (a.pathname !== window.location.pathname) window.history.pushState(null, '', a.pathname);
      sync();
    };
    window.addEventListener('popstate', sync);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('popstate', sync);
      document.removeEventListener('click', onClick);
    };
  }, []);
  useEffect(() => {
    const slug = filters.category === 'All' ? '' : slugOf(filters.category);
    const shareable = selectedProduct && INITIAL_PRODUCTS.some((p) => p.id === selectedProduct.id) ? selectedProduct : null;
    const want = shareable ? productPath(shareable.id) : pathFor(slug);
    const onProduct = !!slugFromProductPath(window.location.pathname);
    if (window.location.pathname !== want) {
      if (shareable && onProduct) window.history.replaceState({ product: true }, '', want); // product to product
      else if (shareable) window.history.pushState({ product: true }, '', want); // opened a product
      else if (onProduct && window.history.state?.product) window.history.back(); // closed one we opened
      else if (onProduct) window.history.replaceState(null, '', want); // closed one we landed on
      else window.history.pushState(null, '', want); // changed category
    }
    const page = shareable ? productSeo(shareable) : seoFor(slug);
    const url = window.location.origin + want;
    document.title = page.title;
    setMeta('meta[name="description"]', 'content', page.description);
    setMeta('meta[property="og:title"]', 'content', page.title);
    setMeta('meta[property="og:description"]', 'content', page.description);
    setMeta('meta[property="og:url"]', 'content', url);
    setMeta('link[rel="canonical"]', 'href', url);
  }, [filters.category, selectedProduct]);
  const isCategoryPage = filters.category !== 'All';

  // Curated products first, then Open Beauty Facts pages as the user scrolls.
  const debouncedQuery = useDebounced(filters.searchQuery.trim().slice(0, 60), 400);
  const debouncedCategory = useDebounced(filters.category, 400);
  const catalog = useInfiniteCatalog({
    category: debouncedCategory === 'All' ? undefined : debouncedCategory,
    q: debouncedQuery || undefined,
  });
  const products = useMemo(() => {
    const seen = new Set(localProducts.map((p) => p.id));
    return [...localProducts, ...catalog.items.filter((p) => !seen.has(p.id))];
  }, [localProducts, catalog.items]);

  // UI Drawers & Modals
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [isVirtualTryOnOpen, setIsVirtualTryOnOpen] = useState(false);
  const [isPriceScannerOpen, setIsPriceScannerOpen] = useState(false);
  const [scannerInitialQuery, setScannerInitialQuery] = useState('');
  const [tryOnProduct, setTryOnProduct] = useState<Product | null>(null);
  const [tryOnShade, setTryOnShade] = useState<ShadeOption | null>(null);

  const handleOpenVirtualTryOn = (prod?: Product, shade?: ShadeOption) => {
    if (prod) {
      setTryOnProduct(prod);
    }
    if (shade) {
      setTryOnShade(shade);
    } else {
      setTryOnShade(null);
    }
    setIsVirtualTryOnOpen(true);
  };

  const handleOpenPriceScanner = (initialQuery?: string) => {
    setScannerInitialQuery(initialQuery || '');
    setIsPriceScannerOpen(true);
  };

  const handleAddProductToCatalog = (newProduct: Product) => {
    setProducts((prev) => {
      if (prev.some((p) => p.id === newProduct.id)) return prev;
      return [newProduct, ...prev];
    });
  };

  // Wishlist & Notifications
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationAlert[]>([]);
  const [activeToastAlert, setActiveToastAlert] = useState<NotificationAlert | null>(null);

  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const offlineNote = () => setNotice(OFFLINE_NOTE);

  // API first (mirrored into localStorage); on any failure use the local copy.
  useEffect(() => {
    fetchWishlist()
      .then((w) => { saveWishlist(w); setWishlist(w); })
      .catch(() => { setWishlist(getWishlist()); offlineNote(); });
    fetchNotifications()
      .then((n) => { saveNotifications(n); setNotifications(n); })
      .catch(() => setNotifications(getNotifications()));
  }, []);

  // Unique brands
  const availableBrands = useMemo(() => {
    return Array.from(new Set(products.map((p) => p.brand))).sort();
  }, [products]);

  // Order already on screen; reset only when filters/sort change.
  const shownOrder = useRef<{ filters: FilterState; ids: string[] }>({ filters, ids: [] });

  // Filtering & Sorting Logic
  const filteredProducts = useMemo(() => {
    const sorted = products
      .filter((p) => {
        // Search query
        if (filters.searchQuery.trim()) {
          const query = filters.searchQuery.toLowerCase();
          const matchTitle = p.title.toLowerCase().includes(query);
          const matchBrand = p.brand.toLowerCase().includes(query);
          const matchCat = p.category.toLowerCase().includes(query);
          const matchIng = p.ingredients.some((i) => i.toLowerCase().includes(query));
          const matchShades = p.shadeOptions?.some((s) => s.name.toLowerCase().includes(query));
          if (!matchTitle && !matchBrand && !matchCat && !matchIng && !matchShades) {
            return false;
          }
        }

        // Category
        if (filters.category !== 'All' && p.category !== filters.category) {
          return false;
        }

        // Brand
        if (filters.brand !== 'All' && p.brand !== filters.brand) {
          return false;
        }

        // Store
        if (filters.selectedStore !== 'All') {
          const hasOfferInStore = p.offers.some(
            (o) => o.storeName === filters.selectedStore && (!filters.inStockOnly || o.inStock)
          );
          if (!hasOfferInStore) return false;
        }

        // Skin Type
        if (filters.skinType !== 'All') {
          const matchSkin =
            p.skinType.includes(filters.skinType) || p.skinType.includes('All Skin Types');
          if (!matchSkin) return false;
        }

        // Concern
        if (filters.concern !== 'All') {
          if (!p.concerns.includes(filters.concern)) return false;
        }

        // In-Stock only
        if (filters.inStockOnly) {
          const anyInStock = p.offers.some((o) => o.inStock);
          if (!anyInStock) return false;
        }

        // Price Range: Check lowest available price against max price
        const inStockOffers = p.offers.filter((o) => o.inStock);
        const lowestPrice = inStockOffers.length > 0
          ? Math.min(...inStockOffers.map((o) => o.price))
          : Math.min(...p.offers.map((o) => o.price));

        if (lowestPrice > filters.priceRange[1]) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const getLowest = (p: Product) => {
          const inStock = p.offers.filter((o) => o.inStock);
          return inStock.length > 0
            ? Math.min(...inStock.map((o) => o.price))
            : Math.min(...p.offers.map((o) => o.price));
        };

        const getMaxDiscount = (p: Product) => {
          return Math.max(...p.offers.map((o) => o.discountPercent));
        };

        if (filters.sortBy === 'lowestPrice') {
          return getLowest(a) - getLowest(b);
        }
        if (filters.sortBy === 'discount') {
          return getMaxDiscount(b) - getMaxDiscount(a);
        }
        if (filters.sortBy === 'rating') {
          return b.rating - a.rating;
        }
        if (filters.sortBy === 'popular') {
          return b.reviewsCount - a.reviewsCount;
        }
        return 0;
      });

    // Infinite scroll: keep cards already shown in place and append new ones (sorted among
    // themselves) so loaded pages never shove existing cards around or replay their animation.
    const prev = shownOrder.current;
    let next = sorted;
    if (prev.filters === filters) {
      const rank = new Map(prev.ids.map((id, i) => [id, i]));
      next = [
        ...sorted.filter((p) => rank.has(p.id)).sort((a, b) => rank.get(a.id)! - rank.get(b.id)!),
        ...sorted.filter((p) => !rank.has(p.id)),
      ];
    }
    shownOrder.current = { filters, ids: next.map((p) => p.id) };
    return next;
  }, [products, filters]);

  // Wishlist handlers
  const handleToggleWishlist = async (productId: string, targetPrice?: number) => {
    try {
      const exists = wishlist.some((item) => item.productId === productId);
      const updated = exists ? await deleteWishlist(productId) : await putWishlist(productId, targetPrice);
      saveWishlist(updated);
      setWishlist(updated);
    } catch {
      setWishlist(toggleWishlist(productId, targetPrice));
      offlineNote();
    }
  };

  const handleUpdateTargetPrice = async (productId: string, newTarget: number) => {
    try {
      const updated = await putWishlist(productId, newTarget);
      saveWishlist(updated);
      setWishlist(updated);
    } catch {
      setWishlist(updateTargetPrice(productId, newTarget));
      offlineNote();
    }
  };

  // Price Drop Simulation handler
  const handleSimulateDrop = async (specificProductId?: string) => {
    try {
      const alert = await simulateAlert(specificProductId);
      const [n, w] = await Promise.all([fetchNotifications(), fetchWishlist()]);
      saveNotifications(n);
      saveWishlist(w);
      setNotifications(n);
      setWishlist(w);
      setActiveToastAlert(alert);
    } catch {
      const alert = simulatePriceDropAlert(specificProductId);
      setNotifications(getNotifications());
      setWishlist(getWishlist());
      setActiveToastAlert(alert);
      offlineNote();
    }
  };

  const handleDismissNotification = async (id: string) => {
    try {
      const updated = await dismissAlert(id);
      saveNotifications(updated);
      setNotifications(updated);
    } catch {
      setNotifications(dismissNotification(id));
      offlineNote();
    }
  };

  const isCurrentProductWishlisted = selectedProduct
    ? wishlist.some((item) => item.productId === selectedProduct.id)
    : false;

  const currentWishlistItem = selectedProduct
    ? wishlist.find((item) => item.productId === selectedProduct.id)
    : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-stone-800">
      {/* Top Header */}
      <Header
        wishlist={wishlist}
        notifications={notifications}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
        onOpenVirtualTryOn={() => handleOpenVirtualTryOn()}
        onOpenPriceScanner={() => handleOpenPriceScanner()}
        activeNav={filters.category}
      />

      {/* Category pages get a plain title; the home page keeps the hero */}
      {isCategoryPage && (
        <section className="bg-white border-b border-stone-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <a href="/" className="text-xs font-semibold text-rose-700 hover:underline">← All products</a>
            <h1 className="font-display uppercase tracking-tight text-5xl sm:text-6xl text-stone-900 mt-2">{filters.category}</h1>
            <p className="text-sm text-stone-600 mt-1 max-w-2xl">{seoFor(slugOf(filters.category)).description}</p>
            {GUIDES[slugOf(filters.category)] && (
              <details className="group mt-4 max-w-2xl">
                <summary className="cursor-pointer list-none text-sm font-semibold text-stone-900 inline-flex items-center gap-1.5 hover:text-rose-700">
                  <span className="transition-transform group-open:rotate-90" aria-hidden="true">›</span>
                  Buying guide: {GUIDES[slugOf(filters.category)].heading.replace(/^How to /, 'how to ')}
                </summary>
                <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-600">
                  {GUIDES[slugOf(filters.category)].body.map((para) => <p key={para}>{para}</p>)}
                </div>
              </details>
            )}
          </div>
        </section>
      )}
      {!isCategoryPage && <Hero
        searchQuery={filters.searchQuery}
        setSearchQuery={(query) => setFilters((prev) => ({ ...prev, searchQuery: query }))}
        onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
        totalProductsCount={filteredProducts.length}
        onSelectProduct={(p) => setSelectedProduct(p)}
        allProducts={products}
        onOpenVirtualTryOn={() => handleOpenVirtualTryOn()}
        onOpenPriceScanner={handleOpenPriceScanner}
      />}

      {/* Main Catalog Section */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Filter Sidebar */}
          <FilterSidebar
            filters={filters}
            setFilters={setFilters}
            availableBrands={availableBrands}
            totalMatches={filteredProducts.length}
            isOpenMobile={isMobileFilterOpen}
            onCloseMobile={() => setIsMobileFilterOpen(false)}
          />

          {/* Results Grid Area */}
          <div className="flex-1 w-full min-w-0">
            {/* Top Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-6 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <span className="font-display uppercase tracking-tight text-3xl text-stone-900">
                  {filteredProducts.length} Products Found
                </span>
                {filters.category !== 'All' && (
                  <>
                    <span className="text-stone-300">/</span>
                    <span className="text-rose-700 font-semibold text-xs">
                      {filters.category}
                    </span>
                  </>
                )}
                {filters.selectedStore !== 'All' && (
                  <>
                    <span className="text-stone-300">/</span>
                    <span className="text-stone-600 font-medium text-xs">
                      Store: {filters.selectedStore}
                    </span>
                  </>
                )}
              </div>

              {/* Mobile Filter Button & Sort */}
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  onClick={() => setIsMobileFilterOpen(true)}
                  className="lg:hidden px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs font-semibold text-stone-700 flex items-center gap-1.5"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-rose-600" />
                  <span>Filters</span>
                </button>

                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-stone-400 hidden sm:inline">Sort:</span>
                  <select
                    value={filters.sortBy}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        sortBy: e.target.value as FilterState['sortBy'],
                      }))
                    }
                    className="bg-white border border-stone-300 rounded-lg py-1.5 px-2 text-xs font-medium text-stone-800 focus:outline-none focus:ring-1 focus:ring-rose-500"
                  >
                    <option value="lowestPrice">Lowest Price</option>
                    <option value="discount">Highest Discount</option>
                    <option value="rating">Top Rated</option>
                    <option value="popular">Most Popular</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Empty State */}
            {filteredProducts.length === 0 && !catalog.loading && !catalog.hasMore ? (
              <div className="bg-white rounded-xl border border-stone-200 p-12 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <h3 className="font-serif font-bold text-lg text-stone-900">
                  No products match your current filters
                </h3>
                <p className="text-stone-500 text-xs max-w-sm mx-auto leading-relaxed">
                  Try clearing your search keyword, adjusting your price ceiling, or resetting
                  brand and skin-type filters.
                </p>
                <button
                  onClick={() =>
                    setFilters({
                      searchQuery: '',
                      category: 'All',
                      brand: 'All',
                      selectedStore: 'All',
                      skinType: 'All',
                      concern: 'All',
                      priceRange: [0, 3500],
                      inStockOnly: false,
                      sortBy: 'lowestPrice',
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset filters</span>
                </button>
              </div>
            ) : (
              /* Product Grid */
              <>
              <p className="text-xs text-stone-500 mb-3">{SAMPLE_NOTE}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onSelect={(p) => setSelectedProduct(p)}
                    isWishlisted={wishlist.some((item) => item.productId === product.id)}
                    onToggleWishlist={(id) => handleToggleWishlist(id)}
                    onOpenVirtualTryOn={handleOpenVirtualTryOn}
                  />
                ))}
              </div>
              </>
            )}

            <div ref={catalog.sentinelRef} />
            {catalog.loading && (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mt-4" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="bg-white rounded-xl border border-stone-200 overflow-hidden animate-pulse">
                    <div className="aspect-4/3 bg-stone-100" />
                    <div className="p-4 space-y-2">
                      <div className="h-3 w-1/3 bg-stone-100 rounded" />
                      <div className="h-4 w-4/5 bg-stone-100 rounded" />
                      <div className="h-10 bg-stone-100 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {catalog.error && (
              <div className="mt-4 flex items-center justify-center gap-3 text-xs text-stone-500">
                <span>{catalog.error}</span>
                <button
                  type="button"
                  onClick={catalog.retry}
                  className="px-3 py-1.5 bg-white border border-stone-300 rounded-lg font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
                >
                  Retry
                </button>
              </div>
            )}
            {!catalog.hasMore && !catalog.error && !catalog.loading && filteredProducts.length > 0 && (
              <p className="mt-6 text-center text-xs text-stone-500">You&apos;ve seen everything for these filters.</p>
            )}
          </div>
        </div>
      </main>

      {/* Product Detail & Comparison Modal */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          isWishlisted={isCurrentProductWishlisted}
          onToggleWishlist={(id) => handleToggleWishlist(id)}
          targetPrice={currentWishlistItem?.targetAlertPrice ?? 500}
          onUpdateTargetPrice={handleUpdateTargetPrice}
          onSimulatePriceDrop={(pid) => handleSimulateDrop(pid)}
          onOpenVirtualTryOn={handleOpenVirtualTryOn}
        />
      )}

      {/* Wishlist & Price Alerts Drawer */}
      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlist={wishlist}
        products={products}
        onRemoveItem={(id) => handleToggleWishlist(id)}
        onUpdateTargetPrice={handleUpdateTargetPrice}
        onSelectProduct={(p) => setSelectedProduct(p)}
        notifications={notifications}
        onDismissNotification={handleDismissNotification}
        onSimulatePriceDrop={() => handleSimulateDrop()}
      />

      {/* AI Beauty Assistant Drawer */}
      <AiBeautyAssistant
        isOpen={isAiAssistantOpen}
        onClose={() => setIsAiAssistantOpen(false)}
        products={products}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      {/* Floating Price Drop Toast Notification */}
      <NotificationToast
        alert={activeToastAlert}
        notice={notice}
        onDismiss={() => setActiveToastAlert(null)}
        onViewProduct={(productId) => {
          const found = products.find((p) => p.id === productId);
          if (found) setSelectedProduct(found);
        }}
      />

      {/* Face Studio: camera face reading + gender-aware looks */}
      <VirtualTryOnModal
        isOpen={isVirtualTryOnOpen}
        onClose={() => setIsVirtualTryOnOpen(false)}
        products={products}
        initialProduct={tryOnProduct}
        initialShade={tryOnShade}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onToggleWishlist={(id) => handleToggleWishlist(id)}
        isWishlisted={(pid) => wishlist.some((item) => item.productId === pid)}
      />

      {/* Universal Price Comparison Scanner Modal */}
      <PriceComparisonScannerModal
        isOpen={isPriceScannerOpen}
        onClose={() => setIsPriceScannerOpen(false)}
        catalog={products}
        onAddProductToCatalog={handleAddProductToCatalog}
        onAddToWishlist={async (product, targetPrice) => {
          await handleToggleWishlist(product.id, targetPrice);
          handleSimulateDrop(product.id);
        }}
        onNotice={setNotice}
        onOpenVirtualTryOn={(product) => {
          handleOpenVirtualTryOn(product);
        }}
        initialQuery={scannerInitialQuery}
      />

      {/* Footer */}
      <Footer
        onSelectCategory={(cat) =>
          setFilters((prev) => ({
            ...prev,
            category: cat,
          }))
        }
        onSelectStore={(store) =>
          setFilters((prev) => ({
            ...prev,
            selectedStore: store,
          }))
        }
        onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
      />
    </div>
  );
}
