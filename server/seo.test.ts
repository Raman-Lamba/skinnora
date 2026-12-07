import test from 'node:test';
import assert from 'node:assert/strict';
import { SEO_PAGES, GUIDES, productPath, productSeo, productSlug, slugFromProductPath } from '../src/seo';
import { INITIAL_PRODUCTS } from '../src/data/mockProducts';

test('every page and product has a unique title and a description within 160 characters', () => {
  const all = [...SEO_PAGES, ...INITIAL_PRODUCTS.map(productSeo)];
  assert.equal(new Set(all.map((p) => p.title)).size, all.length);
  for (const p of all) assert.ok(p.description.length <= 160, `${p.title}: ${p.description.length} chars`);
});

test('product URLs round-trip and every category has a guide', () => {
  for (const p of INITIAL_PRODUCTS) assert.equal(slugFromProductPath(productPath(p.id)), productSlug(p.id));
  assert.equal(slugFromProductPath('/product/a/b'), undefined);
  for (const pg of SEO_PAGES.slice(1)) assert.ok(GUIDES[pg.slug], pg.slug);
});
