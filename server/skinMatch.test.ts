import test from 'node:test';
import assert from 'node:assert/strict';
import { skinMatch } from '../src/utils/skinMatch';
import { INITIAL_PRODUCTS } from '../src/data/mockProducts';

const base = { skinType: 'Oily' as const, concerns: ['Acne & Blemishes'], climate: 'Humid coastal' as const, undertone: 'Warm' as const };

test('skinMatch is stable for the same answers and fills every section', () => {
  const a = skinMatch(base, INITIAL_PRODUCTS);
  assert.deepEqual(a, skinMatch(base, INITIAL_PRODUCTS));
  assert.ok(a.picks.length > 0 && a.picks.length <= 6);
  assert.equal(a.heroIngredients.length, 3);
  assert.equal(a.tips.length, 3);
  assert.ok(a.stats.every((s) => s.value >= 0 && s.value <= 100));
});

test('skinMatch respects a budget and survives an empty catalog', () => {
  const r = skinMatch({ ...base, prompt: 'under ₹300' }, INITIAL_PRODUCTS);
  const cheap = INITIAL_PRODUCTS.filter((p) => Math.min(...p.offers.map((o) => o.price)) <= 300);
  if (cheap.length) assert.ok(cheap.some((p) => p.id === r.picks[0].product.id));
  assert.deepEqual(skinMatch(base, []).picks, []);
});
