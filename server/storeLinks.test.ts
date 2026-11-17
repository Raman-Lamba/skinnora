import test from 'node:test';
import assert from 'node:assert/strict';
import { buildStoreLink } from '../src/utils/storeLinks';

const p = { brand: 'Minimalist', title: 'Minimalist 10% Vitamin C Serum' };
const q = encodeURIComponent('Minimalist 10% Vitamin C Serum');

test('each store has the documented URL shape', () => {
  assert.equal(buildStoreLink('Nykaa', p), `https://www.nykaa.com/search/result/?q=${q}`);
  assert.equal(buildStoreLink('Sephora', p), `https://www.google.com/search?q=${encodeURIComponent('site:sephora.in Minimalist 10% Vitamin C Serum')}`);
  assert.equal(buildStoreLink('Myntra', p), 'https://www.myntra.com/minimalist-10-vitamin-c-serum');
  assert.equal(buildStoreLink('Dot & Key', p), `https://www.dotandkey.com/search?q=${q}`);
  assert.equal(buildStoreLink('Amazon', p), `https://www.amazon.in/s?k=${q}`);
  assert.equal(buildStoreLink('Tira', p), `https://www.tirabeauty.com/search?q=${q}`);
  assert.equal(buildStoreLink('Official Store', p), `https://www.google.com/search?q=${encodeURIComponent('Minimalist official site')}`);
});

test('brand is not doubled, URLs are https and parse', () => {
  const stores = ['Nykaa', 'Sephora', 'Myntra', 'Dot & Key', 'Amazon', 'Tira', 'Official Store'] as const;
  for (const s of stores) {
    const u = new URL(buildStoreLink(s, p));
    assert.equal(u.protocol, 'https:');
    assert.ok(!/Minimalist(%20|-| )+Minimalist/i.test(u.href), s);
  }
  assert.ok(buildStoreLink('Nykaa', { brand: 'Lakme', title: 'Absolute Gloss' }).endsWith(encodeURIComponent('Lakme Absolute Gloss')));
});

test('special characters are encoded', () => {
  const u = new URL(buildStoreLink('Amazon', { brand: 'A&B', title: 'Crème 5% & more' }));
  assert.equal(u.searchParams.get('k'), 'A&B Crème 5% & more');
  assert.ok(!u.search.includes('&more'));
});

test('long titles are trimmed to 80 chars', () => {
  const u = new URL(buildStoreLink('Amazon', { brand: 'B', title: 'x'.repeat(200) }));
  assert.ok(u.searchParams.get('k')!.length <= 80);
});
