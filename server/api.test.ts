import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Server } from 'node:http';
import { createApp } from './app';

const U = '11111111-1111-1111-1111-111111111111';
let server: Server;
let base: string;

before(async () => {
  const app = createApp({ dbPath: join(mkdtempSync(join(tmpdir(), 'skinora-')), 'db.json') });
  server = app.listen(0);
  base = `http://localhost:${(server.address() as { port: number }).port}`;
});
after(() => { server.close(); server.closeAllConnections(); });

const call = (path: string, init: RequestInit = {}, user: string | null = U) =>
  fetch(base + path, {
    ...init,
    headers: { 'content-type': 'application/json', ...(user ? { 'x-user-id': user } : {}), ...init.headers },
  });

test('health and security headers', async () => {
  const r = await call('/api/health', {}, null);
  assert.equal(r.status, 200);
  assert.equal((await r.json() as { ok: boolean }).ok, true);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
});

test('products list, filter, 404', async () => {
  const all = await (await call('/api/products', {}, null)).json() as { category: string }[];
  assert.ok(all.length > 0);
  const cat = all[0].category;
  const f = await (await call('/api/products?category=' + encodeURIComponent(cat), {}, null)).json() as { category: string }[];
  assert.ok(f.length > 0 && f.every((p) => p.category === cat));
  assert.equal((await call('/api/products/nope', {}, null)).status, 404);
});

test('wishlist requires user id', async () => {
  assert.equal((await call('/api/wishlist', {}, null)).status, 400);
  assert.equal((await call('/api/wishlist', {}, 'bad')).status, 400);
});

test('wishlist seed, add, validate, delete', async () => {
  const u = '22222222-2222-2222-2222-222222222222';
  const seeded = await (await call('/api/wishlist', {}, u)).json() as unknown[];
  assert.equal(seeded.length, 2);
  const id = 'prod-dot-key-cica-serum';
  const products = await (await call('/api/products', {}, null)).json() as { id: string }[];
  const other = products.find((p) => p.id !== id && p.id !== 'prod-maybelline-superstay')!.id;
  const added = await (await call('/api/wishlist/' + other, { method: 'PUT', body: '{}' }, u)).json() as { productId: string; targetAlertPrice: number }[];
  assert.equal(added.length, 3);
  assert.ok(added.find((i) => i.productId === other)!.targetAlertPrice > 0);
  assert.equal((await call('/api/wishlist/' + other, { method: 'PUT', body: JSON.stringify({ targetAlertPrice: -5 }) }, u)).status, 400);
  assert.equal((await call('/api/wishlist/nope', { method: 'PUT', body: '{}' }, u)).status, 404);
  const rest = await (await call('/api/wishlist/' + other, { method: 'DELETE' }, u)).json() as unknown[];
  assert.equal(rest.length, 2);
});

test('notifications simulate and dismiss', async () => {
  const u = '33333333-3333-3333-3333-333333333333';
  const list = await (await call('/api/notifications', {}, u)).json() as { id: string }[];
  assert.equal(list.length, 1);
  const a = await (await call('/api/notifications/simulate', { method: 'POST', body: '{}' }, u)).json() as { newPrice: number; oldPrice: number; id: string };
  assert.ok(a.newPrice < a.oldPrice);
  const left = await (await call('/api/notifications/' + a.id, { method: 'DELETE' }, u)).json() as unknown[];
  assert.equal(left.length, 1);
});

test('oversized body is 413', async () => {
  const r = await call('/api/notifications/simulate', { method: 'POST', body: JSON.stringify({ productId: 'x'.repeat(200_000) }) });
  assert.equal(r.status, 413);
  assert.ok((await r.json() as { error: string }).error);
});
