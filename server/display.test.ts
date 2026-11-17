import test from 'node:test';
import assert from 'node:assert/strict';
import { displayTitle, displayBrand } from '../src/utils/display';

test('displayTitle re-cases only all-caps titles', () => {
  assert.equal(displayTitle('NIVEA SOFT CREAM 200ML'), 'Nivea Soft Cream 200ml');
  assert.equal(displayTitle('Vitamin C Serum'), 'Vitamin C Serum');
  assert.equal(displayTitle('1234'), '1234');
});

test('displayBrand hides Unknown', () => {
  assert.equal(displayBrand({ brand: 'Unknown' }), '');
  assert.equal(displayBrand({ brand: 'Lakme' }), 'Lakme');
});
