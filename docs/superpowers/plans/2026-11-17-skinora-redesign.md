# Skinora "Chemist's Strip" Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Skinora's pink/serif look with a committed "chemist's strip" visual world, price-comparison first, across the whole site, keeping all features, data and props.

**Architecture:** The look is carried by (1) Tailwind v4 `@theme` overrides that remap the existing `rose`, `pink`, `stone`, `emerald` scales and the `font-serif` family, so every modal, drawer and chart re-skins at once; (2) a new `PriceStrip` component (the signature move) used on cards and the detail modal; (3) hand rewrites of Header, Hero, ProductCard, FilterSidebar, Footer; (4) a sweep for hardcoded hex/gradients in the remaining components.

**Tech Stack:** React 19, Vite 8, Tailwind v4 (`@tailwindcss/vite`), motion, recharts, lucide-react, TypeScript. No test runner exists: verification is `npx tsc --noEmit`, `npx vite build`, the Impeccable detector, and browser screenshots.

## Global Constraints

- Audience: skincare-conscious, value-seeking shoppers in India. Currency `₹`. Stores: Nykaa, Sephora, Dot & Key, Myntra (+ others already in `StoreName`). Source: `PRODUCT.md`.
- Price comparison leads. Try-on and AI assistant are secondary actions, never hero.
- Keep every component's exported name and props interface unchanged. Keep all behaviour, data (`src/data/mockProducts.ts`), services and types unchanged.
- No fabricated claims: no invented user counts, reviews, press, or discounts beyond data in `mockProducts.ts`.
- Banned: gradient text, gradient button/bar backgrounds, glassmorphism as decoration, kicker/eyebrow labels above headings, section numbers, nested cards, `border-left`/`border-right` >1px accents, hard offset shadows, emoji as icons, colored zero-offset glows, `tracking` tighter than `-0.04em`.
- Banned fonts: Playfair Display, Plus Jakarta Sans, Inter, DM Sans, Fraunces, Space Grotesk, Outfit, IBM Plex, Instrument Sans.
- Fonts: display `Bricolage Grotesque`, body `Figtree`, data/prices `JetBrains Mono` (monospace only for prices, volumes, data).
- Contrast: body text ≥ 4.5:1, large ≥ 3:1. Visible keyboard focus on every control. Respect `prefers-reduced-motion`.
- Motion: ease-out exponential (`cubic-bezier(0.16, 1, 0.3, 1)`), one authored moment (the strip "pop"), no scattered hover effects.
- Card radius 12px max; pills only on small controls. Elevation is border OR shadow, never both.

## Design Direction (contract)

- **THESIS:** A price is a strip of foil cells you press the cheapest one out of. Refuses the category default: pink serif beauty store with a discount-badge carnival.
- **OWN-WORLD:** Pharmacy blister strip. Deep ink-teal shell, cool foil-grey neutrals, saffron marks the single lowest price (the "popped" cell). Type: Bricolage Grotesque display, Figtree body, JetBrains Mono prices. Dense, ruled, label-like.
- **STORY:** Visitor sees the lowest trustworthy price for a skin-safe product within seconds, trusts it via price history and store cells, and saves it with a target price.
- **FIRST VIEWPORT:** Slim ink-teal header (wordmark left, nav center, actions right). Below, a two-column hero on foil-white: left, headline "Pay the lowest price for skin you care about." + one search/compare input (opens scanner) + skin-type quick chips; right, a live `PriceStrip` for one real product from `INITIAL_PRODUCTS` with its cheapest cell popped in saffron. Catalog starts right under the fold.
- **FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

## Palette Reference (use exactly)

Brand scale (replaces `rose` and `pink`): 50 `#effaf6`, 100 `#d6f3e8`, 200 `#aee6d1`, 300 `#7dd3b6`, 400 `#3fb893`, 500 `#1f9a78`, 600 `#14795e`, 700 `#115f4a`, 800 `#0f4b3b`, 900 `#0c3a2e`, 950 `#07241c`.
Foil neutrals (replaces `stone`): 50 `#f5f7f6`, 100 `#eaeeed`, 200 `#d9dfde`, 300 `#bcc6c4`, 400 `#8d9a98`, 500 `#66736f`, 600 `#4d5a57`, 700 `#3b4643`, 800 `#28312f`, 900 `#1a211f`, 950 `#0e1312`.
Saffron "lowest price" (replaces `emerald`): 50 `#fff8e6`, 100 `#ffefbf`, 200 `#ffdf85`, 300 `#ffcc47`, 400 `#f7b414`, 500 `#e29a05`, 600 `#a86d00`, 700 `#8f5c00`, 800 `#6e4600`, 900 `#4f3200`, 950 `#2f1d00`.

---

### Task 1: Foundation: tokens, fonts, browser surfaces

**Files:**
- Modify: `src/index.css` (full rewrite)
- Modify: `index.html:13-16` (fonts link, body classes)

**Interfaces:**
- Produces: Tailwind theme where `rose-*`, `pink-*`, `stone-*`, `emerald-*` resolve to the Palette Reference; `font-serif` = Bricolage Grotesque, `font-sans` = Figtree, `font-mono` = JetBrains Mono; CSS var `--ease-out-expo`.

- [ ] **Step 1: Replace the Google Fonts link in `index.html`**

Replace the `<link href="https://fonts.googleapis.com/css2?family=Playfair...">` line with:

```html
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Figtree:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
```

Change the `<body>` class to `class="bg-stone-50 text-stone-800 antialiased selection:bg-emerald-200 selection:text-stone-950 min-h-screen"`.

- [ ] **Step 2: Rewrite `src/index.css`**

```css
@import "tailwindcss";

@theme {
  --font-serif: 'Bricolage Grotesque', system-ui, sans-serif;
  --font-sans: 'Figtree', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);

  --color-rose-50: #effaf6;  --color-rose-100: #d6f3e8; --color-rose-200: #aee6d1;
  --color-rose-300: #7dd3b6; --color-rose-400: #3fb893; --color-rose-500: #1f9a78;
  --color-rose-600: #14795e; --color-rose-700: #115f4a; --color-rose-800: #0f4b3b;
  --color-rose-900: #0c3a2e; --color-rose-950: #07241c;
  --color-pink-50: #effaf6;  --color-pink-100: #d6f3e8; --color-pink-200: #aee6d1;
  --color-pink-300: #7dd3b6; --color-pink-400: #3fb893; --color-pink-500: #1f9a78;
  --color-pink-600: #14795e; --color-pink-700: #115f4a; --color-pink-800: #0f4b3b;
  --color-pink-900: #0c3a2e; --color-pink-950: #07241c;

  --color-stone-50: #f5f7f6;  --color-stone-100: #eaeeed; --color-stone-200: #d9dfde;
  --color-stone-300: #bcc6c4; --color-stone-400: #8d9a98; --color-stone-500: #66736f;
  --color-stone-600: #4d5a57; --color-stone-700: #3b4643; --color-stone-800: #28312f;
  --color-stone-900: #1a211f; --color-stone-950: #0e1312;

  --color-emerald-50: #fff8e6;  --color-emerald-100: #ffefbf; --color-emerald-200: #ffdf85;
  --color-emerald-300: #ffcc47; --color-emerald-400: #f7b414; --color-emerald-500: #e29a05;
  --color-emerald-600: #a86d00; --color-emerald-700: #8f5c00; --color-emerald-800: #6e4600;
  --color-emerald-900: #4f3200; --color-emerald-950: #2f1d00;
}

@layer base {
  html { color-scheme: light; }
  body { font-family: var(--font-sans); }
  h1, h2, h3 { text-wrap: balance; }
  :focus-visible { outline: 2px solid var(--color-rose-600); outline-offset: 2px; }
  .font-mono, .tabular { font-variant-numeric: tabular-nums; }
}

::selection { background: var(--color-emerald-200); color: var(--color-stone-950); }
::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-track { background: var(--color-stone-100); }
::-webkit-scrollbar-thumb { background: var(--color-stone-300); border-radius: 9999px; }
::-webkit-scrollbar-thumb:hover { background: var(--color-rose-500); }
input, textarea { caret-color: var(--color-rose-600); }

/* PriceStrip: the signature "pop" — one authored moment */
@keyframes pop-cell {
  from { transform: scale(0.94); box-shadow: none; }
  to   { transform: scale(1);    box-shadow: 0 2px 6px rgb(143 92 0 / 0.25); }
}
.strip-pop { animation: pop-cell 450ms var(--ease-out-expo) both; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
```

- [ ] **Step 3: Verify build**

Run: `cd C:/Users/DeLL/Desktop/skinnora && npx vite build`
Expected: build succeeds (if `node_modules` missing, run `npm install` first).

- [ ] **Step 4: Commit** (skip if not a git repo; this folder is not one)

---

### Task 2: PriceStrip component and ProductCard rewrite

**Files:**
- Create: `src/components/PriceStrip.tsx`
- Modify: `src/components/ProductCard.tsx` (full rewrite, same props)

**Interfaces:**
- Consumes: `Product`, `Offer` shapes from `src/types/index.ts` (`offers[].storeName`, `.price`, `.inStock`).
- Produces: `export const PriceStrip: React.FC<{ offers: Product['offers']; size?: 'sm' | 'lg' }>`. Cheapest in-stock cell gets saffron fill + `strip-pop`; other in-stock cells foil-white; out-of-stock cells hatched grey with "Out".

- [ ] **Step 1: Create `src/components/PriceStrip.tsx`**

```tsx
import React from 'react';
import { Product } from '../types';

interface PriceStripProps {
  offers: Product['offers'];
  size?: 'sm' | 'lg';
}

export const PriceStrip: React.FC<PriceStripProps> = ({ offers, size = 'sm' }) => {
  const inStock = offers.filter((o) => o.inStock);
  const lowest = inStock.length ? Math.min(...inStock.map((o) => o.price)) : null;
  const pad = size === 'lg' ? 'px-3 py-3' : 'px-2 py-2';
  const priceCls = size === 'lg' ? 'text-lg' : 'text-sm';

  return (
    <ul
      className="grid gap-px overflow-hidden rounded-lg bg-stone-300 border border-stone-300"
      style={{ gridTemplateColumns: `repeat(${Math.min(offers.length, 4)}, minmax(0, 1fr))` }}
      aria-label="Price at each store"
    >
      {offers.map((o) => {
        const isLowest = o.inStock && o.price === lowest;
        return (
          <li
            key={o.storeName}
            className={`${pad} flex flex-col gap-0.5 min-w-0 ${
              isLowest
                ? 'bg-emerald-400 text-stone-950 strip-pop'
                : o.inStock
                ? 'bg-white text-stone-700'
                : 'bg-stone-100 text-stone-400'
            }`}
          >
            <span className="text-[11px] font-medium truncate">{o.storeName}</span>
            <span className={`font-mono tabular-nums font-semibold ${priceCls} ${o.inStock ? '' : 'line-through'}`}>
              {o.inStock ? `₹${o.price}` : 'Out'}
            </span>
            {isLowest && <span className="text-[10px] font-semibold uppercase tracking-wide">Lowest</span>}
          </li>
        );
      })}
    </ul>
  );
};
```

- [ ] **Step 2: Rewrite `ProductCard.tsx`**

Keep the same imports of `Product`, props interface, lowest/highest/maxSavings computation and handlers. New structure, top to bottom:
1. Image area: `bg-stone-100`, `aspect-4/3`, image `object-contain mix-blend-multiply`, no scale-on-hover. Wishlist heart top-right (white `bg-white` circle, `border border-stone-200`, filled `rose-600` when wishlisted). Remove the pulsing "Best" badge and the top-left floating "Try On" pill entirely.
2. Body: brand in `text-xs font-semibold text-rose-700` (not uppercase-tracked), title `font-serif text-base font-semibold text-stone-900 line-clamp-2` as a real `<button>` calling `onSelect`, then one line: rating (`Star` icon `fill-emerald-400 text-emerald-400`), skin-type text separated by `·`, volume in `font-mono text-xs text-stone-500` right-aligned.
3. `<PriceStrip offers={product.offers} />`, followed by a line `Save up to ₹{maxSavings} vs the dearest store` in `text-xs text-emerald-800` only when `maxSavings > 0`.
4. Footer row: primary `Compare details` button `bg-rose-700 text-white hover:bg-rose-800 rounded-lg`; when try-on applies (same condition as before) an outline `Try on` button `border border-stone-300 text-stone-800 hover:bg-stone-100` with the `Camera` icon.
Card container: `bg-white rounded-xl border border-stone-200 hover:border-rose-400 transition-colors`, no shadow.

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit` and `npx vite build`. Expected: both pass.

---

### Task 3: Header

**Files:**
- Modify: `src/components/Header.tsx` (full rewrite, same `HeaderProps`)

**Interfaces:**
- Consumes: existing `HeaderProps` unchanged.

- [ ] **Step 1: Rewrite**

Structure: `<header className="sticky top-0 z-40 bg-rose-950 text-rose-50">`, no gradient bar, no announcement strip. One row `h-14`, `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`:
- Left: wordmark `Skinora` in `font-serif text-xl font-bold text-white`, preceded by a 24px inline SVG of a 3-cell strip (three rounded squares, the middle one `fill="#f7b414"`, others `fill="none" stroke="currentColor"`). Click handler identical to before (`setActiveNav('catalog'); onSelectCategory('All')`).
- Center nav (`hidden md:flex gap-6 text-sm`): All products, Skincare, Lipsticks, Serums (same handlers), then `Compare a product` (calls `onOpenPriceScanner`, `text-emerald-300 font-semibold`, `TrendingDown` icon). Active item `text-white` with a 2px `emerald-400` underline offset 6px; others `text-rose-200 hover:text-white`.
- Right: `Try-on` (Camera icon, ghost button `text-rose-100 hover:bg-rose-900`), `Skin match` (Sparkles icon, solid `bg-emerald-400 text-stone-950 hover:bg-emerald-300 font-semibold rounded-lg px-3 py-1.5`; calls `onOpenAiAssistant`), wishlist heart with count badge (`bg-emerald-400 text-stone-950`), bell with `unreadAlerts` badge (same colours). All icon buttons `p-2 rounded-lg`, `aria-label`s preserved.
- Mobile: nav hidden below `md`; the right cluster keeps only icons (text labels `hidden sm:inline`).
- Remove the "6 Stores / Live / Lowest Cost / AR" micro-badges entirely.

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit`. Expected: pass. (`triggeredWishlistCount` may be dropped if unused; remove the unused variable.)

---

### Task 4: Hero

**Files:**
- Modify: `src/components/Hero.tsx` (full rewrite, keep the existing exported name and props interface exactly; read the file first to copy them)

**Interfaces:**
- Consumes: Hero's current props (read from file), `PriceStrip` from Task 2, `INITIAL_PRODUCTS` from `src/data/mockProducts.ts`.

- [ ] **Step 1: Read `Hero.tsx`** and list its props and every callback it invokes (search, scanner, try-on, AI, category/skin-type selection). All must still be wired.

- [ ] **Step 2: Rewrite** as a two-column section on `bg-stone-50`, `max-w-7xl`, `py-12 lg:py-16`, `lg:grid-cols-[1.1fr_1fr] gap-10 items-center`:
- Left: `h1` `font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-rose-950 leading-[1.05]` reading `Pay the lowest price for skin you care about.`; one paragraph `max-w-[52ch] text-stone-600` : `Compare Nykaa, Sephora, Dot & Key and Myntra side by side, see the price history, and get told when it drops.` Then a single form input row (the existing search/scanner entry, `rounded-lg border border-stone-300 bg-white`, submit button `bg-rose-700 text-white`, label `Compare a product name or link`). Below it, skin-type quick chips (`Oily`, `Dry`, `Combination`, `Sensitive`, wired to the existing skin-type filter callback) as small `rounded-md border border-stone-300 bg-white` toggles.
- Right: a white panel (`rounded-xl border border-stone-200 p-5`) showing the first product of `INITIAL_PRODUCTS` that has ≥3 in-stock offers: its title (font-serif), volume in mono, `<PriceStrip offers={…} size="lg" />`, and a line `Cheapest today: ₹X at <store>` computed from the data; a button `See price history` that opens that product (use the existing select callback if present, otherwise omit the button).
- Remove all stock imagery constants usage if unused; remove floating cards, badges, gradients, and the feature-icon trio.

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit` and `npx vite build`. Expected: pass.

---

### Task 5: Catalog layout and FilterSidebar

**Files:**
- Modify: `src/components/FilterSidebar.tsx`, `src/App.tsx` (class-level changes only; no logic changes)

- [ ] **Step 1: Read both files.** Restyle only: sidebar becomes a ruled list (`bg-white rounded-xl border border-stone-200`, sections separated by `border-t border-stone-200`, group headings `text-sm font-semibold text-stone-900`, no uppercase-tracked micro labels). Selected options: `bg-rose-700 text-white`; unselected: `border border-stone-300 bg-white text-stone-700 hover:border-rose-400`. Price slider accent `accent-rose-600`. Sort control becomes a standard select styled `border-stone-300 rounded-lg`.
- [ ] **Step 2: In `App.tsx`**, restyle the results header (result count in `font-serif text-2xl`, active-filter chips, empty state with a clear `Reset filters` button `bg-rose-700 text-white`), grid `gap-4 sm:grid-cols-2 xl:grid-cols-3`. Replace any `from-*/to-*` gradients with flat fills.
- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit` and `npx vite build`. Expected: pass.

---

### Task 6: Footer

**Files:**
- Modify: `src/components/Footer.tsx`

- [ ] **Step 1: Read, then restyle**: `bg-rose-950 text-rose-100`, headings `font-serif text-white`, links `text-rose-200 hover:text-white`, dividers `border-rose-900`. Keep all existing links and text content; remove gradients, decorative glows, emoji. Wordmark matches the header (reuse the 3-cell strip SVG inline).
- [ ] **Step 2: Verify** with `npx tsc --noEmit`.

---

### Task 7: Modal, drawer and chart sweep

**Files:**
- Modify: `src/components/ProductDetailModal.tsx`, `WishlistDrawer.tsx`, `AiBeautyAssistant.tsx`, `PriceComparisonScannerModal.tsx`, `VirtualTryOnModal.tsx`, `PriceHistoryChart.tsx`, `NotificationToast.tsx`

Split into three parallel subagents (disjoint files): A = ProductDetailModal + PriceHistoryChart; B = WishlistDrawer + NotificationToast + PriceComparisonScannerModal; C = AiBeautyAssistant + VirtualTryOnModal.

- [ ] **Step 1: In each file**, grep for `#[0-9A-Fa-f]{3,8}`, `bg-gradient`, `from-`, `to-`, `via-`, `backdrop-blur`, `shadow-`, `font-serif italic`, `uppercase tracking`. Fix in place:
  - Hardcoded pinks/creams (`#FFF…`, `#FDF8F7`, `#F43F5E`, etc.) → palette tokens (`stone-50`, `stone-100`, `rose-600`).
  - Gradient backgrounds/buttons → flat `bg-rose-700` / `bg-emerald-400 text-stone-950`.
  - Recharts strokes/fills → `#14795e` (line), `#f7b414` (lowest-price markers/reference), grid `#d9dfde`, axis text `#66736f`.
  - Modal/drawer panels: `rounded-xl`, one elevation (shadow only), overlay `bg-stone-950/50` without blur.
  - In `ProductDetailModal`, replace the per-store offer list with `<PriceStrip size="lg" />` above the existing detailed rows.
  - Do not change logic, state, camera/MediaPipe or Gemini code.
- [ ] **Step 2: Verify** with `npx tsc --noEmit` and `npx vite build`.

---

### Task 8: Verify, detect, review, document

- [ ] **Step 1:** `npx tsc --noEmit && npx vite build` — both pass.
- [ ] **Step 2:** `C:/Users/DeLL/.claude/skills/impeccable/scripts/impeccable detect --json` on `src/`; fix mechanical findings.
- [ ] **Step 3:** Start `npm run dev`, capture desktop (1440) and mobile (390) screenshots of: home, a product modal, wishlist drawer, AI assistant, scanner modal. Check: no overflow/clipping, saffron only marks lowest price, focus rings visible, contrast.
- [ ] **Step 4:** Spawn `impeccable-finish-reviewer` fresh with the request, this plan's Direction contract, and screenshot paths; apply its fixes once.
- [ ] **Step 5:** Run impeccable `document` to write `DESIGN.md`, and report what was skipped.
