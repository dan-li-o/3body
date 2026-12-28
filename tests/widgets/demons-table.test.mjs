import test from 'node:test'; import assert from 'node:assert/strict';
const rng = (a) => () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 2 ** 32; };
import { createDemon, nextShot, strokes, tick, FIRST, HAND, RUN, LAST, KINDS } from '../../widgets/demons-table/model.js';
const id = ([a, b]) => [a, b].map((p) => p.map((v) => v.toFixed(4)).join()).sort().join('|');
for (const [name, shots] of [['by hand', HAND], ['with Run', RUN]]) test(`${name}: the tracks hold every stroke of the first number, once`, () => {
  for (let seed = 1; seed < 60; seed++) {
    const D = createDemon(rng(seed)), got = [];
    for (let i = shots - 1; i >= 0; i--) { const s = nextShot(D, i); s.keys.forEach((k, j) => k && got.push(id([s.pts[j], s.pts[j + 1]]))); }
    assert.deepEqual(got.sort(), strokes(FIRST).map(id).sort());
  }
});
test('the first shot is ordinary, the rabbit is among the first four, no result repeats by hand', () => {
  for (let seed = 1; seed < 60; seed++) { const d = createDemon(rng(seed)).deck; assert.equal(d[0], 'pocket'); assert.ok(d.indexOf('rabbit') < 4); assert.equal(new Set(d).size, Object.keys(KINDS).length); }
});
test('each number is one less, and it never reaches zero', () => {
  let n = FIRST; for (let i = 0; i < 3000; i++) { const { to } = tick(n); assert.ok(to === n - 1 || (n === LAST && to === LAST)); n = to; } assert.equal(n, LAST);
});
