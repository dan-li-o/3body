// Every sentence the Flatland widget says about what was seen rests on a test here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOLIDS, POSES, pose, cut, look, measure, corners } from '../../widgets/engines/flatland.js';

const circle = [Array.from({ length: 120 }, (_, i) => [1.05 * Math.cos(i / 60 * Math.PI), 1.05 * Math.sin(i / 60 * Math.PI)])];
const passes = (name, how, k = 41) => { const s = pose(SOLIDS[name], POSES[how][name]); return Array.from({ length: k }, (_, i) => cut(s, -(s.lo + (s.hi - s.lo) * (i + 0.5) / k))); };
const area = (L) => Math.abs(L.reduce((a, p, i) => { const q = L[(i + 1) % L.length]; return a + p[0] * q[1] - p[1] * q[0]; }, 0)) / 2;

test('look: a circle fills the right angle', () => {
  const w = measure(look([0, 3], circle, { n: 4000, half: 1 })).width;
  assert.ok(Math.abs(w - Math.tan(Math.asin(1.05 / 3))) < 2e-3);
});
test('ball: circles that grow, then shrink', () => {
  const a = passes('ball', 'upright').map((l) => area(l[0]));
  for (let i = 1; i < 41; i++) assert.ok(i <= 20 ? a[i] > a[i - 1] : a[i] < a[i - 1]);
  assert.ok(Math.abs(a[20] - Math.PI * 1.44) < 0.05);
});
test('upright cube: one square, never changing', () => { const a = passes('cube', 'upright'); for (const l of a) { assert.equal(corners(l[0]), 4); assert.ok(Math.abs(area(l[0]) - 1.7 ** 2) < 1e-6); } });
test('upright cone: a circle that only grows, until it is gone', () => { const a = passes('cone', 'upright').map((l) => area(l[0])); for (let i = 1; i < a.length; i++) assert.ok(a[i] > a[i - 1]); });
test('cube, corner first: three sides, then six, then three', () => {
  const c = passes('cube', 'tilted', 45).map((l) => corners(l[0], 5)).filter((n, i, a) => n !== a[i - 1]);
  assert.deepEqual(c, [3, 6, 3]);
});
test('ring: one piece, then two, then one', () => { assert.deepEqual(passes('ring', 'tilted', 61).map((l) => l.length).filter((n, i, a) => n !== a[i - 1]), [1, 2, 1]); });
test('tilted can: in the middle, an oval', () => { const l = passes('can', 'tilted')[20][0]; const r = l.map((p) => Math.hypot(...p)); assert.equal(corners(l), 0); assert.ok(Math.max(...r) / Math.min(...r) > 1.25); });
test('tilted cone starts at a point and has a curved side; pyramid has straight sides only', () => {
  assert.ok(area(passes('cone', 'tilted')[0][0]) < 0.05);
  assert.ok(passes('cone', 'tilted').some((l) => l[0].length > 20 && corners(l[0]) <= 2));
  for (const l of passes('pyramid', 'tilted')) assert.ok(corners(l[0], 3) >= 3 && corners(l[0], 3) <= 5);
});
test('nothing pokes out of the hidden patch (radius 1.6)', () => {
  for (const how in POSES) for (const n in POSES[how]) for (const ls of passes(n, how)) for (const l of ls) for (const p of l) assert.ok(Math.hypot(...p) < 1.6, `${n} ${how} ${Math.hypot(...p)}`);
});
