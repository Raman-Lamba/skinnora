import test from 'node:test';
import assert from 'node:assert/strict';
import { readTone, readFace, DEFAULT_RGB } from '../src/utils/faceRead';

test('readTone maps pixel colour to depth and undertone', () => {
  assert.deepEqual(readTone(176, 128, 98), { hex: '#b08062', depth: 'Medium', undertone: 'Warm' });
  assert.equal(readTone(70, 45, 35).depth, 'Deep');
  assert.equal(readTone(230, 215, 205).depth, 'Fair');
  assert.equal(readTone(120, 120, 140).undertone, 'Cool');
});

test('readFace is stable and gender-aware', () => {
  const w = readFace(DEFAULT_RGB, 'women', 4);
  assert.deepEqual(w, readFace(DEFAULT_RGB, 'women', 4));
  assert.ok(w.bestLook >= 0 && w.bestLook < 4);
  assert.equal(w.shades.length, 3);
  assert.match(readFace(DEFAULT_RGB, 'men', 4).shapeTip, /beard|stubble|chin|sides/i);
  assert.equal(readFace(DEFAULT_RGB, 'men', 0).bestLook, 0);
});
