import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from './app';
import { fetchCatalogPage, clearCatalogCache } from './catalog/obf';
import { sampleOffers } from './catalog/sampleOffers';

const U = '11111111-1111-1111-1111-111111111111';
const canned = { products: [
  { code: '111', product_name: ' Rose Serum ', brands: 'Acme, Other', image_front_url: 'https://img/1.jpg', categories: 'Serums', ingredients_text: 'Aqua, Glycerin', quantity: '30 ml' },
  { code: '222', product_name: 'No Image', brands: 'Acme' },
  { code: '111', product_name: 'Rose Serum dup', brands: 'Acme', image_front_url: 'https://img/1.jpg' },
  { code: '333', product_name: 'Plain Cream', image_front_url: 'https://img/3.jpg' },
] };
const okFetch = (calls: string[] = []) => (async (url: string, init?: RequestInit) => {
  calls.push(String(url));
  assert.equal((init?.headers as Record<string, string>)['User-Agent'], 'SkinoraStudentProject/1.0');
  return new Response(JSON.stringify(canned), { status: 200 });
}) as unknown as typeof fetch;

test('maps, filters and de-duplicates', async () => {
  clearCatalogCache();
  const r = await fetchCatalogPage({ page: 1, category: 'Serums', fetchImpl: okFetch() });
  assert.deepEqual(r.items.map((p) => p.id), ['obf-111', 'obf-333']);
  assert.equal(r.items[0].title, 'Rose Serum');
  assert.equal(r.items[0].brand, 'Acme');
  assert.equal(r.items[1].brand, 'Unknown');
  assert.equal(r.items[0].source, 'openbeautyfacts');
  assert.equal(r.hasMore, false);
});

test('sample offers are deterministic with one cheapest in-stock', () => {
  const p = { title: 'Rose Serum', brand: 'Acme' };
  const a = sampleOffers('111', 'Serums', p);
  assert.deepEqual(a, sampleOffers('111', 'Serums', p));
  assert.ok(a.length >= 3 && a.length <= 4);
  assert.ok(a.some((o) => o.storeName === 'Nykaa'));
  const lowest = a.filter((o) => o.isLowest);
  assert.equal(lowest.length, 1);
  assert.ok(lowest[0].inStock);
  assert.ok(a.every((o) => o.priceSource === 'sample' && o.mrp >= o.price));
  assert.equal(Math.min(...a.filter((o) => o.inStock).map((o) => o.price)), lowest[0].price);
});

test('caches identical calls', async () => {
  clearCatalogCache();
  const calls: string[] = [];
  const f = okFetch(calls);
  await fetchCatalogPage({ page: 2, q: 'x', fetchImpl: f });
  await fetchCatalogPage({ page: 2, q: 'x', fetchImpl: f });
  assert.equal(calls.length, 1);
});

test('upstream failure degrades', async () => {
  const bad = [
    (async () => { throw new Error('down'); }) as unknown as typeof fetch,
    (async () => { throw new DOMException('t', 'TimeoutError'); }) as unknown as typeof fetch,
    (async () => new Response('x', { status: 500 })) as unknown as typeof fetch,
  ];
  for (const f of bad) {
    clearCatalogCache();
    assert.deepEqual(await fetchCatalogPage({ page: 1, fetchImpl: f }), { items: [], hasMore: false, degraded: true });
  }
});

test('route validates and serves', async () => {
  clearCatalogCache();
  const server = createApp({ dbPath: join(mkdtempSync(join(tmpdir(), 'skinora-')), 'db.json'), gemini: null, fetchImpl: okFetch() }).listen(0);
  const base = `http://localhost:${(server.address() as { port: number }).port}`;
  const get = (qs: string) => fetch(`${base}/api/catalog${qs}`, { headers: { 'x-user-id': U } });
  try {
    for (const qs of ['?page=0', '?page=51', '?page=1.5', '?category=Nope', '?q=' + 'x'.repeat(61)]) assert.equal((await get(qs)).status, 400, qs);
    const r = await get('?page=1&category=Serums');
    assert.equal(r.status, 200);
    const j = (await r.json()) as { items: unknown[]; page: number; hasMore: boolean };
    assert.equal(j.page, 1);
    assert.equal(j.items.length, 2);
  } finally { server.close(); server.closeAllConnections(); }
});
