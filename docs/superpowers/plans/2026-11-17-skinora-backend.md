# Skinora Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a real Express API with file persistence and a server-side Gemini proxy, and move the client off simulated/localStorage-only data, without changing the UI.

**Architecture:** One Express process (`server.ts`) serves `/api/*`, mounts Vite in middleware mode in dev, and serves `dist/` in prod. State per anonymous user (random UUID the browser keeps) lives in a JSON file written atomically. Product data stays `src/data/mockProducts.ts` (server imports it; no duplicate). Gemini key stays on the server. The client keeps localStorage as an offline fallback.

**Tech Stack:** Express 4 (installed), `@google/genai` (installed), tsx (installed), `node:test` + `fetch` for tests. NO new dependencies.

## Global Constraints

- No new npm dependencies. Do not run `npm install`.
- Server code lives under `server/` plus the root `server.ts`; import shared types from `src/types` and data from `src/data/mockProducts`. Do not duplicate types.
- `GEMINI_API_KEY` is read from env only on the server and never sent to or bundled for the browser. Never log it. `.env*` is already git-ignored.
- Every route validates input (types, lengths, ranges) and returns JSON errors `{ "error": string }` with correct status (400 bad input, 404 unknown id, 413 body too large, 429 rate limited, 503 Gemini unavailable). No stack traces in responses.
- User identity: header `x-user-id` must match `/^[0-9a-f-]{36}$/`; otherwise 400. This is not authentication; it only scopes data. Say so in a code comment.
- JSON body limit 100kb. `/api/advisor` and `/api/scan`: in-memory rate limit 30 requests/minute per user id + IP.
- Persistence file path from env `SKINORA_DB_PATH`, default `server/data/db.json` (git-ignored). Writes are atomic (write temp file, rename) and serialised through a promise queue.
- Security headers on all responses: `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`.
- Tests use `node:test`; run with `node --import tsx --test server/**/*.test.ts` (path may need quoting; use `npm test`).
- Keep all existing exported client function names working (components import them).

## API Contract

| Method + path | Body / query | Response |
|---|---|---|
| GET `/api/health` | - | `{ ok: true, gemini: boolean }` |
| GET `/api/products` | optional `q`, `category`, `brand` | `Product[]` |
| GET `/api/products/:id` | - | `Product` or 404 |
| GET `/api/wishlist` | header x-user-id | `WishlistItem[]` (seeds the two sample items on first use) |
| PUT `/api/wishlist/:productId` | `{ targetAlertPrice?: number }` | `WishlistItem[]` (adds with default target = 90% of lowest in-stock price, or updates target; recomputes `alertTriggered`) |
| DELETE `/api/wishlist/:productId` | - | `WishlistItem[]` |
| GET `/api/notifications` | - | `NotificationAlert[]` (seeds one on first use) |
| POST `/api/notifications/simulate` | `{ productId?: string }` | `NotificationAlert` (same logic as `simulatePriceDropAlert`) |
| DELETE `/api/notifications/:id` | - | `NotificationAlert[]` |
| POST `/api/scan` | `{ query: string (1..500 chars) }` | `ScannedProductComparison` from `compareProductPrices` |
| POST `/api/advisor` | `{ skinType, concerns: string[], prompt?: string (<=500) }` | `{ summary: string, productIds: string[] }` (Gemini picks from real catalog ids; ids not in catalog dropped) or 503 `{ error }` when no key |

---

### Task 1: Server core, persistence, products, wishlist, notifications

**Files:**
- Create: `server.ts`, `server/app.ts`, `server/db.ts`, `server/routes/products.ts`, `server/routes/wishlist.ts`, `server/routes/notifications.ts`, `server/middleware.ts`
- Create tests: `server/db.test.ts`, `server/api.test.ts`
- Modify: `package.json` (scripts only), `.gitignore` (add `server/data/`)

**Interfaces:**
- Produces: `createApp(opts?: { dbPath?: string }): express.Express` in `server/app.ts` (no listen, no Vite); `server.ts` listens on `PORT` (default 3000) and mounts Vite middleware when `NODE_ENV !== 'production'`.
- Produces: `server/db.ts`: `class Db { constructor(path: string); get(userId: string): Promise<UserState>; update(userId: string, fn: (s: UserState) => UserState | void): Promise<UserState> }`, `interface UserState { wishlist: WishlistItem[]; notifications: NotificationAlert[]; seeded: boolean }`.
- Produces: `server/middleware.ts`: `requireUser`, `securityHeaders`, `rateLimit(max, windowMs)`, `errorHandler`.

- [ ] **Step 1: Write failing tests** `server/db.test.ts` (get on unknown user returns empty state; update persists across a new `Db` instance on the same file; two concurrent `update`s both apply) and `server/api.test.ts` (start `createApp({dbPath: tmp})` on port 0; assert: health 200; products list non-empty and filter by `category`; `/api/products/nope` 404; wishlist without header 400; wishlist first GET returns 2 seeded items; PUT adds item with default target; PUT with `targetAlertPrice: -5` 400; DELETE removes; notifications simulate returns alert with `newPrice < oldPrice`; oversized body 413; security headers present).
- [ ] **Step 2: Run** `npm test` and confirm failures (modules missing).
- [ ] **Step 3: Implement** the files so tests pass. Port the seed data and logic from `src/services/storageService.ts` (seed items, default target, `alertTriggered` recomputation, `simulatePriceDropAlert`) to the server unchanged in behaviour. `package.json` scripts: `"dev": "tsx server.ts"`, `"start": "NODE_ENV=production tsx server.ts"` (use `cross-env`-free syntax: set the env inside `server.ts` via `process.env.NODE_ENV ??= 'development'` and have `start` be `tsx server.ts --prod`), `"test": "node --import tsx --test server/db.test.ts server/api.test.ts"`. Keep `build`, `lint`, `preview`.
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit`, and start `npm run dev` briefly to confirm `GET /api/health` and the site both load on port 3000, then stop it.
- [ ] **Step 5: Commit** `feat(server): express api with persisted wishlist and notifications`.

---

### Task 2: Scan endpoint and Gemini advisor proxy

**Files:**
- Create: `server/routes/scan.ts`, `server/routes/advisor.ts`, `server/gemini.ts`, `server/advisor.test.ts`
- Modify: `server/app.ts` (register routes), `package.json` (`test` script includes the new test file)

**Interfaces:**
- Consumes: `createApp`, `rateLimit`, `requireUser` from Task 1; `compareProductPrices` from `src/services/priceComparisonService.ts` (read its signature first).
- Produces: `server/gemini.ts`: `getModel(): { generate(prompt: string): Promise<string> } | null` (null when `GEMINI_API_KEY` missing or equals the placeholder `MY_GEMINI_API_KEY`); tests inject a fake via `createApp({ gemini })` (add optional `gemini` to opts).

- [ ] **Step 1: Failing tests** (`server/advisor.test.ts`): scan with `{query:"Minimalist 10% Vitamin C Serum"}` returns `scannedOffers.length > 0`; scan with empty query 400; scan with 600-char query 400; advisor with no model returns 503; advisor with a fake model returning `{"summary":"x","productIds":["real-id","fake-id"]}` returns only `real-id`; advisor with fake model returning non-JSON text returns 502 `{error}`; 31st request in a minute returns 429.
- [ ] **Step 2: Run** `npm test`; confirm the new tests fail.
- [ ] **Step 3: Implement.** The advisor prompt is built server-side from a compact catalog (id, title, brand, category, skinType, concerns, lowest in-stock price) and instructs: answer as JSON only `{summary, productIds}` choosing ids only from the list, max 6, prefer lowest price among equally suitable. Extract JSON defensively (strip code fences) and validate against the catalog. Use `@google/genai` with model id `gemini-2.5-flash` (read the installed package README/types for the exact call shape; do not guess).
- [ ] **Step 4: Run** `npm test` and `npx tsc --noEmit`; both pass.
- [ ] **Step 5: Commit** `feat(server): scan endpoint and gemini advisor proxy`.

---

### Task 3: Client integration

**Files:**
- Create: `src/services/api.ts`
- Modify: `src/services/storageService.ts`, `src/App.tsx`, `src/components/AiBeautyAssistant.tsx`, `src/components/PriceComparisonScannerModal.tsx`, `src/services/priceComparisonService.ts` (only if needed)

**Interfaces:**
- Consumes: the API Contract above.
- Produces: `src/services/api.ts`: `getUserId(): string` (UUID in `localStorage['skinora_user_id']`, created with `crypto.randomUUID()`), `api<T>(path: string, init?: RequestInit): Promise<T>` (adds `x-user-id`, JSON, throws `Error(body.error)` on non-2xx), and typed wrappers `fetchWishlist`, `putWishlist(productId, targetAlertPrice?)`, `deleteWishlist(productId)`, `fetchNotifications`, `simulateAlert(productId?)`, `dismissAlert(id)`, `scanProduct(query)`, `askAdvisor(input)`.

- [ ] **Step 1:** Read App.tsx wishlist/notification handlers, AiBeautyAssistant's `setTimeout` generation (~line 140), and the scanner's call to `compareProductPrices`.
- [ ] **Step 2:** Implement `api.ts`. Rewire App.tsx handlers to call the API and keep React state as before; on network failure, fall back to the existing `storageService` localStorage functions so the app still works offline (show the existing `NotificationToast` style message "Working offline: changes saved on this device"). Keep all exported names in storageService.
- [ ] **Step 3:** AiBeautyAssistant: replace the simulated `setTimeout` with `askAdvisor`; on 503 or any error, fall back to the existing local recommendation logic and show the note "AI advisor offline: showing rule-based picks". Scanner: call `scanProduct`; on failure fall back to local `compareProductPrices`.
- [ ] **Step 4:** Verify: `npx tsc --noEmit`, `npm test`, `npx vite build` (delete `dist/`), and run `npm run dev`; with `curl` exercise wishlist PUT/GET and scan through port 3000 to confirm the browser-facing path works. Stop the server.
- [ ] **Step 5: Commit** `feat: client uses backend api with offline fallback`.

---

### Task 4: Docs and final check

- [ ] Update `README.md` run section: `npm run dev` (single server, port 3000), `GEMINI_API_KEY` in `.env.local` (server-side only), `npm test`, `SKINORA_DB_PATH`, and the honest limits: identity is an anonymous id (not auth), JSON-file storage (single instance only), product data and prices are still mock data, not live store prices.
- [ ] Run `npm test`, `npx tsc --noEmit`, `npx vite build`; commit `docs: backend run instructions`.
