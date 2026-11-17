# Skinora Realism Implementation Plan (real links, honest prices, infinite scroll)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every store button open a working link, grow the catalog as the user scrolls using a real public product database, and label every price honestly as a sample.

**Architecture:** A pure `src/utils/storeLinks.ts` builds store search URLs (shared by server and client). The server gains a catalog service that pages Open Beauty Facts (free public API, ODbL), caches responses in memory, maps items to `Product`, and attaches deterministic *sample* offers. The client appends pages to the product list with an IntersectionObserver sentinel.

**Tech Stack:** Express 4, tsx, node:test, React 19, native `fetch` and `IntersectionObserver`. NO new dependencies.

## Global Constraints

- Do NOT run `npm install`; no new dependencies.
- Findings that bind this design: Nykaa returns 403 and Dot & Key / Minimalist return 429 to automated requests; scraping or evading those protections is out of scope. The only external data call is Open Beauty Facts (`https://world.openbeautyfacts.org`), sent with User-Agent `SkinoraStudentProject/1.0`, timeout 8 s, in-memory cache TTL 1 hour, at most 1 upstream request per distinct (page, category, q) per TTL, and no sending of user ids or any user data upstream.
- Honesty: every price not fetched from a store is a sample. Offers carry `priceSource: 'sample'` and the UI must say, near prices, "Sample prices. Open a store to see today's price." Never write "live", "real-time", or "auto-refreshed" in UI copy for sample prices (remove existing such copy, e.g. in Hero and scanner).
- Link honesty: store URLs are search links built from product title/brand (works for any product); do not invent product-page URLs or IDs. Store links open in a new tab with `rel="noopener noreferrer"`. State in the report that automated verification of store URLs was impossible because the stores block bots.
- Attribution: Open Beauty Facts data is ODbL; footer must credit "Product data: Open Beauty Facts (ODbL)" with a link to https://world.openbeautyfacts.org.
- Sample-offer generator must be deterministic from the product code (same product, same sample prices every time), produce 3-4 stores from the existing `StoreName` set, price in a plausible INR range for the category, and one clearly cheapest in-stock offer.
- Keep all existing exports/props. Style stays within the current soft palette (rose = sage brand, stone = warm neutrals, emerald = apricot reserved for the lowest price). Rubric constraint from the course: simple, not busy: no new colours, no banners, one quiet note line per surface.
- Every server route keeps validation/limits from the backend plan (`rateLimit(30, 60000)`, `ah`, `requireUser`, JSON errors).

## API Contract (new)

`GET /api/catalog?page=1&category=Serums&q=vitamin` → `{ items: Product[], page: number, hasMore: boolean }`
- `page` integer 1..50, default 1; `category` one of `ProductCategory` (optional); `q` <= 60 chars (optional). Page size 12. Upstream failure or timeout → 200 `{ items: [], page, hasMore: false, degraded: true }` (never 500 for upstream errors).
- Items are de-duplicated against `INITIAL_PRODUCTS` titles and across pages by `code`; products without a name or image are skipped.

---

### Task 1: Store links and honest price labels in the data model

**Files:**
- Create: `src/utils/storeLinks.ts`, `server/storeLinks.test.ts`
- Modify: `src/types/index.ts` (optional fields), `server/routes/products.ts` (apply links), `package.json` (`test` script includes new tests)

**Interfaces:**
- Produces: `buildStoreLink(store: StoreName, product: { title: string; brand: string }): string` returning:
  - Nykaa `https://www.nykaa.com/search/result/?q=<enc>`
  - Sephora `https://www.sephora.nykaa.com/search?q=<enc>` is unverified: instead use `https://www.google.com/search?q=<enc("site:sephora.in " + query)>`; document why in a comment
  - Myntra `https://www.myntra.com/<slug>` where slug is lower-case hyphenated words of the query
  - Dot & Key `https://www.dotandkey.com/search?q=<enc>`
  - Amazon `https://www.amazon.in/s?k=<enc>`
  - Tira `https://www.tirabeauty.com/search?q=<enc>`
  - Official Store `https://www.google.com/search?q=<enc(brand + " official site")>`
  - query is `"<brand> <title>"` with the brand removed from the title if the title already starts with it, trimmed to 80 chars.
- Produces: `RetailerOffer.priceSource?: 'sample'`; `Product.source?: 'curated' | 'openbeautyfacts'`.

- [ ] **Step 1: Failing tests** in `server/storeLinks.test.ts`: each store returns the exact URL shape above for `{brand:'Minimalist', title:'Minimalist 10% Vitamin C Serum'}` (assert encoded query has no double brand and that every URL parses with `new URL` and uses https); a title with `&`, `%` and unicode is encoded; a 200-char title is trimmed.
- [ ] **Step 2:** Run `npm test`; confirm the new tests fail.
- [ ] **Step 3: Implement** `storeLinks.ts` and the type fields. In `server/routes/products.ts` map each offer's `productUrl` through `buildStoreLink` and set `priceSource: 'sample'` for curated products too. (Do not edit `mockProducts.ts` data.)
- [ ] **Step 4:** `npm test` and `npx tsc --noEmit` pass.
- [ ] **Step 5: Commit** `feat: working store search links and sample-price flag`.

---

### Task 2: Catalog service over Open Beauty Facts

**Files:**
- Create: `server/catalog/obf.ts`, `server/catalog/sampleOffers.ts`, `server/routes/catalog.ts`, `server/catalog.test.ts`
- Modify: `server/app.ts` (mount `/api/catalog` with `requireUser` and `rateLimit(30, 60000)`; add optional `fetchImpl` to `createApp` opts for tests), `package.json` (`test` script)

**Interfaces:**
- Consumes: `buildStoreLink` (Task 1), `Product`, `RetailerOffer`, `ProductCategory`, `INITIAL_PRODUCTS`.
- Produces: `fetchCatalogPage(opts: { page: number; category?: ProductCategory; q?: string; fetchImpl?: typeof fetch }): Promise<{ items: Product[]; hasMore: boolean; degraded?: boolean }>`; `sampleOffers(code: string, category: ProductCategory, product: { title: string; brand: string }): RetailerOffer[]`.

Open Beauty Facts query: `GET https://world.openbeautyfacts.org/cgi/search.pl?search_terms=<term>&search_simple=1&action=process&json=1&page=<n>&page_size=12&fields=code,product_name,brands,image_front_url,categories,ingredients_text,quantity`, where `<term>` is `q` if given, else a category keyword (`Skincare`→`face cream`, `Serums`→`serum`, `Lipsticks`→`lipstick`, `Makeup`→`foundation`, `Haircare`→`shampoo`, `Personal Hygiene`→`soap`, none→`serum`). Map the item to `Product`: id `obf-<code>`, title `product_name` (trim, skip if empty), brand `brands` first value or `Unknown`, category from the requested category (default `Skincare`), `imageURL` `image_front_url` (skip item if absent), `skinType: ['All Skin Types']`, `concerns: []`, `rating: 0` and `reviewsCount: 0` (render nothing rather than invent ratings; Task 3 handles UI), `description` built from categories text or "Product details from Open Beauty Facts.", `volume` from `quantity` or empty, `ingredients` from `ingredients_text` split on commas (max 30), `keyHighlights: []`, `offers: sampleOffers(...)`, `priceAnalytics` with deterministic sample history (30/90 points around the cheapest price, `dealVerdict: 'Average'`, `verdictNote: 'Based on sample prices.'`), `source: 'openbeautyfacts'`.

- [ ] **Step 1: Failing tests** (`server/catalog.test.ts`, inject a fake `fetchImpl` returning a canned OBF JSON with 3 valid items, one with no image, one duplicate code): returns only valid de-duplicated items; same code gives identical sample offers twice; cheapest offer is in stock and unique; second identical call within TTL does not call fetch again; upstream rejects/timeouts/500 → `{items: [], hasMore: false, degraded: true}`; route returns 400 for `page=0`, `page=51`, `category=Nope`, 61-char `q`; route returns 200 JSON for valid params.
- [ ] **Step 2:** Run `npm test`; see them fail.
- [ ] **Step 3: Implement.** Use `AbortSignal.timeout(8000)`; cache with a `Map<string, { at: number; value }>` keyed by `page|category|q` capped at 200 entries (evict oldest). `hasMore` is true when the upstream returned a full page. Sample price: seeded PRNG from the code (e.g. mulberry32 over a 32-bit hash of the code); base price by category: Skincare 250-900, Serums 399-1500, Lipsticks 199-1200, Makeup 249-1500, Haircare 199-800, Personal Hygiene 99-500; each store offer = base × (0.9..1.15), rounded to a whole rupee; `mrp` = round(price × 1.1..1.35); `discountPercent` from mrp; `inStock` true except at most one store; `deliveryEstimate` from a fixed list; `priceSource: 'sample'`; `productUrl` from `buildStoreLink`; `isLowest` on the cheapest in-stock. Stores: pick 3 or 4 from `['Nykaa','Sephora','Myntra','Amazon','Tira','Dot & Key']` deterministically, always including Nykaa.
- [ ] **Step 4:** `npm test` and `npx tsc --noEmit` pass. Also run the real server on a free port and `curl` `/api/catalog?page=1&category=Serums` with an `x-user-id` header; report item count and that images and titles look real (or that the upstream was unreachable, if so).
- [ ] **Step 5: Commit** `feat(server): paged catalog from Open Beauty Facts with sample offers`.

---

### Task 3: Client infinite scroll, links and honest labels

**Files:**
- Create: `src/hooks/useInfiniteCatalog.ts`
- Modify: `src/services/api.ts` (add `fetchCatalog`), `src/App.tsx`, `src/components/ProductCard.tsx`, `src/components/ProductDetailModal.tsx`, `src/components/Hero.tsx`, `src/components/PriceComparisonScannerModal.tsx`, `src/components/Footer.tsx`, `src/components/PriceStrip.tsx` (only if needed)

**Interfaces:**
- Consumes: `GET /api/catalog` contract above, `buildStoreLink` from `src/utils/storeLinks.ts`.
- Produces: `useInfiniteCatalog(filters: { category?: ProductCategory; q?: string }): { items: Product[]; loading: boolean; hasMore: boolean; error: string | null; loadMore(): void; retry(): void; sentinelRef: React.RefObject<HTMLDivElement> }` (IntersectionObserver with `rootMargin: '400px'`; resets when category/q change; ignores stale responses; stops when `hasMore` false or `degraded`).

- [ ] **Step 1:** Read App.tsx product list/filter code, ProductCard, ProductDetailModal (how offers link out), Hero, the scanner, Footer.
- [ ] **Step 2:** Implement the hook and `fetchCatalog`. In App.tsx, append hook items after `INITIAL_PRODUCTS` (curated first), de-duplicated by id, then apply the existing client filters to the combined list; render a sentinel `<div ref={sentinelRef} />` after the grid, a quiet loading row (existing skeleton-style cards, max 3, no new colours), an inline error row with a `Retry` button, and an end row "You've seen everything for these filters." when `!hasMore`. Pass `category` and the search text (debounced 400 ms) to the hook so the loaded pages match the active filters.
- [ ] **Step 3:** Links: every store cell/button that opens a store uses `buildStoreLink(...)` with `target="_blank" rel="noopener noreferrer"` (cards stay buttons that open the detail modal; the detail modal's per-store rows and its shop buttons become real anchors; the scanner's store buttons likewise). `PriceStrip` cells stay non-links in cards, but the detail modal's large strip cells link out.
- [ ] **Step 4:** Honest labels: remove copy claiming live/real-time/auto-refresh; add one quiet line `Sample prices. Open a store to see today's price.` under the PriceStrip in the detail modal and under the hero panel strip; on cards show it once above the grid instead of per card. Hide rating UI when `rating === 0`. Footer: add the Open Beauty Facts attribution line with link.
- [ ] **Step 5:** `npx tsc --noEmit`, `npm test`, `npx vite build` (delete `dist/`). Start the server on a free port; with curl confirm `/api/catalog?page=1` and `/api/catalog?page=2` return different items. State clearly that browser behaviour was not tested.
- [ ] **Step 6: Commit** `feat: infinite scroll catalog, working store links, honest sample-price labels`.

---

### Task 4: README

- [ ] Add a "Data and links" section to README.md: where the catalog comes from, that prices are samples and why (stores block automated access; no key-less public price API), how links work, how to plug a licensed price API later, and the Open Beauty Facts attribution. Commit `docs: data sources and limits`.
