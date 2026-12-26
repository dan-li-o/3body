// Every sentence the two Diskoland widgets say rests on a test here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULER, norm, shrink, to, back, apart, theirs, ours, measure, ticks, angles, through, fan, along, cross, town, walker, walk, outside, seen } from '../../widgets/engines/disko.js';
import { rng } from './rng.mjs';
const r = rng(11), any = (m = 0.93) => { const a = 2 * Math.PI * r(), d = m * Math.sqrt(r()); return [d * Math.cos(a), d * Math.sin(a)]; };
const area = (P) => Math.abs((P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]));
const tri = () => { let P; do P = [any(), any(), any()]; while (area(P) < 0.08); return P; };
const sum = (a) => a.reduce((x, y) => x + y, 0), near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);

test('sliding the world and back changes nothing; distances by their rulers do not change', () => { for (let i = 0; i < 50; i++) { const [a, p, q] = [any(), any(), any()]; near(norm(to(p, back(a, to(a, p)))), 0); near(apart(p, q), apart(to(a, p), to(a, q)), 1e-8); } });
test('the walker: every step the same by her ruler, smaller and smaller from outside, never at the edge', () => {
  const w = walker(); let last = outside(w), step = 1;
  for (let i = 1; i <= 400; i++) { walk(w, [1, 0], RULER); const o = outside(w); assert.ok(o.gap > 0 && o.gap < last.gap); const s = last.gap - o.gap; assert.ok(s < step); step = s; near(o.units, i * RULER, 1e-6); last = o; }
});
test('near the edge each step covers the same share of what is left (a tenth, say, in the prose; 22% here)', () => { const w = walker(); for (let i = 0; i < 40; i++) walk(w, [0, 1], RULER); const a = outside(w).gap; walk(w, [0, 1], RULER); near(1 - outside(w).gap / a, 1 - Math.exp(-RULER), 1e-4); });
test('beside her nothing changes: after any walk she finds the same town, the nearest house within a tile, at full size', () => {
  const T = town(3.2); for (let k = 0; k < 6; k++) { const w = walker(), a = r() * 6.28; for (let i = 0; i < 300; i++) walk(w, [Math.cos(a + i * 0.01), Math.sin(a + i * 0.01)], RULER);
    const d = T.houses.map((h) => 2 * Math.atanh(norm(seen(w.tile, h)))).sort((x, y) => x - y); assert.ok(d[0] < 0.6207 + 1e-6, `${d[0]}`); near(norm(w.tile.a) ** 2 - norm(w.tile.b) ** 2, 1, 1e-9); }
});
test('the two pictures show the same town: a house beside her is a house in the disk', () => {
  const T = town(3), G = town(5), H = [0.2, -0.17], w = walker(H); for (let i = 0; i < 9; i++) walk(w, [0.6, 0.8], RULER);
  for (const h of T.houses.map((z) => seen(w.tile, z)).filter((z) => norm(z) < 0.6)) assert.ok(G.houses.some((g) => norm(to(h, seen(w.disk, to(H, g)))) < 1e-6));
});
test('town: seven neighbours, all as far away by their rulers', () => { const d = town(1.3).houses.map((h) => apart([0, 0], h)).filter((x) => x > 0.01); assert.equal(d.length, 7); for (const x of d) near(x, d[0], 1e-9); });
test('each path is the shortest by its own ruler', () => { for (let i = 0; i < 60; i++) { const p = any(), q = any(); if (apart(p, q) < 0.5) continue; const A = ours(p, q, 600), B = theirs(p, q, 600); assert.ok(measure(A, 'ours') <= measure(B, 'ours') + 1e-9); assert.ok(measure(B, 'theirs') <= measure(A, 'theirs') + 1e-3); near(measure(B, 'theirs') * RULER, apart(p, q), 1e-3); } });
test('angles: ours always 180; theirs always less', () => { for (let i = 0; i < 200; i++) { const P = tri(); near(sum(angles(P, 'ours')), 180, 1e-6); assert.ok(sum(angles(P, 'theirs')) < 180); } });
test('small triangles in the middle: nearly 180 for them too', () => assert.ok(sum(angles([[0, 0.05], [0.06, -0.04], [-0.05, -0.03]], 'theirs')) > 178));
test('their lines bow towards the middle', () => { for (let i = 0; i < 100; i++) { const p = any(), q = any(); const least = (L) => Math.min(...L.map(norm)); assert.ok(least(theirs(p, q, 800)) <= least(ours(p, q, 800)) + 1e-4); } });
test('parallels: every line in the fan misses the other line, every line outside it meets it', () => {
  for (let i = 0; i < 40; i++) { const [a, b, p] = [any(0.8), any(0.8), any(0.8)], L = through(a, b, 300); if (Math.min(...L.map((z) => apart(z, p))) < 0.3 || apart(a, b) < 0.4) continue;
    const [f0, f1] = fan(p, a, b); assert.ok(f1 > f0 && f1 - f0 < Math.PI);
    for (const t of [0.05, 0.3, 0.6, 0.95]) { assert.ok(!cross(along(p, f0 + (f1 - f0) * t, 300), L), 'fan'); assert.ok(cross(along(p, f1 + (Math.PI - f1 + f0) * t, 300), L), 'outside'); } }
});
test('ticks: rulers laid end to end, as many as the path is long', () => { const p = [-0.5, -0.3], q = [0.8, 0.2]; for (const k of ['ours', 'theirs']) { const L = theirs(p, q, 400); assert.equal(ticks(L, k).length, Math.floor(measure(L, k))); } });
