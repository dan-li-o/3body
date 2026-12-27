// Every sentence the Rubber Sheet widget says rests on a test here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EDGE, DEEP, place, line, triangle, verdict } from '../../widgets/engines/sheet.js';
import { rng } from './rng.mjs';
const r = rng(5), any = () => { const a = 2 * Math.PI * r(), d = EDGE * Math.sqrt(r()); return [d * Math.cos(a), d * Math.sin(a)]; };
const D = 180 / Math.PI, big = (P) => Math.abs((P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1])) > 0.15;
const some = (n) => { const o = []; while (o.length < n) { const P = [any(), any(), any()]; if (big(P)) o.push(P); } return o; };

test('flat: 180, whatever triangle you draw', () => { for (const P of some(300)) assert.ok(Math.abs(triangle(0, P).sum - 180) < 1e-6); });
test('ball: always more than 180; saddle: always less', () => {
  for (const P of some(300)) for (const t of [0.2, 0.6, 1]) { assert.ok(triangle(t, P).sum > 180); assert.ok(triangle(-t, P).sum < 180); }
});
test('the bigger the triangle, the bigger the gap (cut a smaller triangle out of any triangle, along its own sides)', () => {
  const back = (t, [x, y, z]) => { if (t < 0) return [x, y]; const q = Math.hypot(x, y) || 1e-12, w = Math.atan2(q, z + 1 / t) / t; return [x / q * w, y / q * w]; };
  for (const P of some(60)) for (const t of [1, -1]) {
    const T = triangle(t, P), AB = T.sides[0].pts, CA = T.sides[2].pts, n = AB.length - 1;   // corner P[0] is shared
    const gap = [n, 30, 20, 10, 3].map((k) => Math.abs(triangle(t, [P[0], back(t, AB[k]), back(t, CA[n - k])]).sum - 180));
    for (let i = 1; i < gap.length; i++) assert.ok(gap[i] < gap[i - 1], `t ${t} ${gap}`);
    assert.ok(gap.at(-1) < 2, `from up close, nearly 180: ${gap}`);
  }
});
test('saddle: the missing angle is exactly the curvature inside the triangle (Gauss-Bonnet)', () => {
  const P = [[-0.8, -0.6], [0.9, -0.5], [0.1, 0.9]], T = triangle(-1, P), poly = T.sides.flatMap((s) => s.pts.slice(0, -1)), N = 700; let k = 0;
  const inside = (x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (i + 0.5) / N * 2.4 - 1.2, y = (j + 0.5) / N * 2.4 - 1.2; if (inside(x, y)) k += DEEP ** 2 / (1 + DEEP ** 2 * (x * x + y * y)) ** 1.5; }
  assert.ok(Math.abs(180 - T.sum - k * (2.4 / N) ** 2 * D) < 0.1);
});
test('ball: the middle of the sheet and two places a quarter of the way round its rim make three square corners, 270', () => {
  const T = triangle(1, [[0, 0], [EDGE, 0], [0, EDGE]]); assert.ok(Math.abs(T.sum - 270) < 0.5); assert.equal(verdict(1, T), 'square');
});
test('three square corners happen on a ball only', () => { for (const P of some(300)) { assert.notEqual(verdict(-1, triangle(-1, P)), 'square'); assert.equal(verdict(0, triangle(0, P)), 'flat'); } });
test('sides are the shortest way: shorter than the path straight across the labels, and they land', () => {
  for (const P of some(40)) for (const t of [-1, -0.5, 0.5, 1]) {
    const L = line(t, P[0], P[1]), n = 400; let len = 0, last = place(t, P[0]);
    for (let i = 1; i <= n; i++) { const q = place(t, P[0].map((x, k) => x + (P[1][k] - x) * i / n)); len += Math.hypot(...q.map((x, k) => x - last[k])); last = q; }
    assert.ok(L.length <= len + 1e-4); assert.ok(Math.hypot(...L.pts.at(-1).map((x, k) => x - place(t, P[1])[k])) < 1e-6);
  }
});
test('no straight side leaves the sheet, even from rim to rim', () => {
  for (let i = 0; i < 24; i++) for (let j = i + 1; j < 24; j++) { if (j - i === 12) continue; const at = (k) => [EDGE * Math.cos(k * Math.PI / 12), EDGE * Math.sin(k * Math.PI / 12)];
    for (const p of line(-1, at(i), at(j)).pts) assert.ok(Math.hypot(p[0], p[1]) < EDGE + 1e-6, `saddle ${i} ${j} ${Math.hypot(p[0], p[1])}`);
    for (const p of line(1, at(i), at(j)).pts) assert.ok(p[2] >= place(1, [EDGE, 0])[2] - 1e-2, `ball ${i} ${j}`); }
});
test('stretching is smooth: a barely curved sheet is barely off 180', () => { const P = [[-0.8, -0.6], [0.9, -0.5], [0.1, 0.9]]; for (const t of [0.02, -0.02]) assert.ok(Math.abs(triangle(t, P).sum - 180) < 0.2); });
