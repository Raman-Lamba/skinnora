# Skinora

Compare beauty and skincare prices across Nykaa, Sephora, Dot & Key and Myntra, track price history, and get alerts when a price reaches your target.

## Run locally

Prerequisites: Node.js.

1. `npm install --legacy-peer-deps`
2. Optional, for the AI advisor: put `GEMINI_API_KEY=your-key` in `.env.local`. The key is read only by the server and is never sent to the browser. Without it the advisor falls back to rule-based picks.
3. `npm run dev` starts one server on http://localhost:3000 that serves both the site and the `/api` routes.

Other scripts: `npm test` (API tests), `npm run lint` (type check), `npm run build`, `npm start` (serves the built `dist/`).

Environment: `PORT` (default 3000), `SKINORA_DB_PATH` (default `server/data/db.json`).

## API

`GET /api/health`, `GET /api/products`, `GET /api/products/:id`, wishlist (`GET`, `PUT`, `DELETE /api/wishlist/...`), notifications (`GET`, `POST /simulate`, `DELETE`), `POST /api/scan`, `POST /api/advisor`. Every user route needs an `x-user-id` header (a UUID the browser creates and keeps).

## Limits

- `x-user-id` only separates one browser's data from another's. It is not login.
- Data is saved in a JSON file, so run a single server instance only.
- Products and prices are mock data in `src/data/mockProducts.ts`, not live store prices.
- If the API is unreachable the site keeps working from localStorage on that device.

## Data and links

- **Catalog:** the 12 curated products are in `src/data/mockProducts.ts`. More load as you scroll from [Open Beauty Facts](https://world.openbeautyfacts.org) (free open data, ODbL licence) through `GET /api/catalog`, cached for an hour.
- **Prices are samples.** Open Beauty Facts has no prices, and Nykaa, Dot & Key and Minimalist block automated requests, so the app does not scrape them. Sample prices are generated per product and are always the same for the same product. They are labelled as samples in the UI.
- **Store links** open a search for the product on that store (`src/utils/storeLinks.ts`). Sephora links go through a Google `site:sephora.in` search because I could not confirm a stable Sephora search URL. Store sites block bots, so these links were not checked automatically; try them in a browser.
- **Real prices later:** a licensed shopping-search API (for example SerpApi) could replace `server/catalog/sampleOffers.ts`. It needs your own key, kept server-side like `GEMINI_API_KEY`.
