import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HALF, LINE, POINT, START, settle, missesFlat, missesThere, meetsFlat, meetsThere } from '../../widgets/many-parallels/model.js';
import { through, along, cross, shrink } from '../../widgets/engines/disko.js';
const all = Array.from({ length: 179 }, (_, i) => (i - 89) * Math.PI / 180);
test('flat: one direction never meets the black line, every other one does', () => { assert.equal(all.filter(missesFlat).length, 1); for (const a of all) assert.equal(meetsFlat(a, 1) === null, missesFlat(a)); assert.equal(settle(0.02), 0); });
test('Diskoland: a whole range never meets it (checked against the lines themselves, not the formula)', () => {
  const L = through(...LINE, 1500); let n = 0;
  for (const a of all) { if (Math.abs(Math.abs(a) - HALF) < 0.03) continue; const hit = cross(along(POINT, a, 1500), L); assert.equal(!hit, missesThere(a), `${a}`); assert.equal(meetsThere(a) !== null, hit); if (!hit) n++; }
  assert.ok(n > 60, `${n}`);
});
test('these are their straight lines: each arrives square to the rim, as Poincaré says', () => {
  for (const L of [through(...LINE, 4000), along(POINT, 0.5, 4000)]) { const a = L.at(-1), b = L.at(-2), d = [a[0] - b[0], a[1] - b[1]], l = Math.hypot(...d); assert.ok(shrink(a) < 1e-3); assert.ok(Math.abs(d[0] * a[1] - d[1] * a[0]) / l < 0.02); }
});
test('the opening picture makes the point: the same turn meets on the page and misses in Diskoland', () => { assert.ok(!missesFlat(START)); assert.ok(missesThere(START)); });
