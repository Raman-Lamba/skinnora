// Vercel entry: the same Express app as server.ts, exported as one serverless function.
// Bundled to api/index.js by `npm run build:api` so Vercel runs a single self-contained file.
import { createApp } from './app';

// shortcut: Vercel's filesystem is read-only except /tmp, and /tmp is per-instance, so server-side
// wishlist/alerts can reset between visits (the app keeps a copy on the device). Use a real DB to persist.
process.env.SKINORA_DB_PATH ??= '/tmp/skinora-db.json';

export default createApp();
