import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from './app';
import { INITIAL_PRODUCTS } from '../src/data/mockProducts';

const U = '11111111-1111-1111-1111-111111111111';
const realId = INITIAL_PRODUCTS[0].id;

async function withApp(gemini: { generate(p: string): Promise<string> } | null, fn: (post: (path: string, body: unknown) => Promise<Response>) => Promise<void>) {
  const server = createApp({ dbPath: join(mkdtempSync(join(tmpdir(), 'skinora-')), 'db.json'), gemini }).listen(0);
  const base = `http://localhost:${(server.address() as { port: number }).port}`;
  try {
    await fn((path, body) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', 'x-user-id': U }, body: JSON.stringify(body) }));
  } finally { server.close(); server.closeAllConnections(); }
}
const adv = { skinType: 'Oily', concerns: ['Acne'] };
const fake = (s: string) => ({ generate: async () => s });

test('scan returns offers; validates query', () => withApp(null, async (post) => {
  const r = await post('/api/scan', { query: 'Minimalist 10% Vitamin C Serum' });
  assert.equal(r.status, 200);
  assert.ok(((await r.json()) as { scannedOffers: unknown[] }).scannedOffers.length > 0);
  assert.equal((await post('/api/scan', { query: '' })).status, 400);
  assert.equal((await post('/api/scan', { query: 'x'.repeat(600) })).status, 400);
}));

test('advisor 503 without model', () => withApp(null, async (post) => {
  assert.equal((await post('/api/advisor', adv)).status, 503);
}));

test('advisor drops unknown ids, strips fences', () => withApp(fake('```json\n' + JSON.stringify({ summary: 'x', productIds: [realId, 'fake-id'] }) + '\n```'), async (post) => {
  const r = await post('/api/advisor', adv);
  assert.deepEqual(await r.json(), { summary: 'x', productIds: [realId] });
}));

test('advisor 502 on non-JSON', () => withApp(fake('sorry'), async (post) => {
  const r = await post('/api/advisor', adv);
  assert.equal(r.status, 502);
  assert.ok(((await r.json()) as { error: string }).error);
}));

test('advisor rejects bad input', () => withApp(fake('{}'), async (post) => {
  assert.equal((await post('/api/advisor', { skinType: 'Oily', concerns: 'x' })).status, 400);
  assert.equal((await post('/api/advisor', { ...adv, prompt: 'x'.repeat(501) })).status, 400);
}));

test('31st request is rate limited', () => withApp(null, async (post) => {
  for (let i = 0; i < 30; i++) assert.equal((await post('/api/advisor', adv)).status, 503);
  assert.equal((await post('/api/advisor', adv)).status, 429);
}));
