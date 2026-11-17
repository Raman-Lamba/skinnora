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
