import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Db } from './db';

const tmp = () => join(mkdtempSync(join(tmpdir(), 'skinora-')), 'db.json');
const U = '00000000-0000-0000-0000-000000000001';

test('get on unknown user returns empty state', async () => {
  const s = await new Db(tmp()).get(U);
  assert.deepEqual(s, { wishlist: [], notifications: [], seeded: false });
});

test('update persists across instances', async () => {
  const p = tmp();
  await new Db(p).update(U, (s) => { s.seeded = true; });
  assert.equal((await new Db(p).get(U)).seeded, true);
});

test('concurrent updates both apply', async () => {
  const db = new Db(tmp());
  const add = (id: string) => db.update(U, (s) => { s.wishlist.push({ productId: id, addedAt: '', targetAlertPrice: 1, alertTriggered: false }); });
  await Promise.all([add('a'), add('b')]);
  assert.equal((await db.get(U)).wishlist.length, 2);
});
