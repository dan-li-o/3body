// Every sentence the two Diskoland widgets say rests on a test here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULER, norm, shrink, to, back, apart, theirs, ours, measure, ticks, angles, through, fan, along, cross, town, walker, walk, outside, seen, sight, horizon, scatter } from '../../widgets/engines/disko.js';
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
test('near the edge each step covers the same share of what is left (a tenth, as in the prose)', () => { const w = walker(); for (let i = 0; i < 90; i++) walk(w, [0, 1], RULER); const a = outside(w).gap; walk(w, [0, 1], RULER); near(1 - outside(w).gap / a, 0.1, 1e-3); });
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

// ----- what she sees
const EYE = { way: 0.7, up: 0.17, behind: 0.5 }, ahead = (d, a = 0) => { const r = Math.tanh(d / 2); return [r * Math.cos(EYE.way + a), r * Math.sin(EYE.way + a)]; };
test('sight: their straight lines look straight, wherever they run; ours do not', () => {
  const bend = (L) => { const s = L.map((z) => sight(z, 0, EYE)), a = s[0], b = s.at(-1), l = Math.hypot(b.x - a.x, b.y - a.y); return Math.max(...s.map((q) => Math.abs((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x)) / l)); };
  for (const [d, a, e, b] of [[0.6, 0.5, 3, -0.3], [1, -0.6, 2.5, 0.4], [0.3, 0.2, 4, 0.5]]) { const p = ahead(d, a), q = ahead(e, b); assert.ok(bend(theirs(p, q)) < 1e-9); assert.ok(bend(ours(p, q)) > 1e-3); }
});
test('sight: the floor goes on and on and never reaches the horizon line', () => { let last = -9; for (let d = 0; d < 14; d += 0.5) { const s = sight(ahead(d), 0, EYE); assert.ok(s.y > last && s.y < horizon(s.x, EYE)); last = s.y; } });
test('sight: the horizon stays put however far she walks (it does not depend on where she is)', () => { const w = walker(); for (let i = 0; i < 200; i++) walk(w, [1, 0], RULER); const T = town(5).houses.map((h) => sight(seen(w.tile, h), 0, EYE)).filter((s) => s.far > 0.3); assert.ok(T.length > 60); for (const s of T) assert.ok(s.y < horizon(s.x, EYE)); });
test('sight: she herself is straight ahead, and things dwindle with distance', () => { const h = (d) => sight(ahead(d), 0.1, EYE).y - sight(ahead(d), 0, EYE).y; assert.ok(Math.abs(sight([0, 0], 0, EYE).x) < 1e-12); assert.ok(h(0) > h(1) && h(1) > h(2) && h(2) > h(4)); });
test('scattered things look the same round every house', () => { const T = town(3.4), S = scatter([0.12, 0.05], T.tiles, 3.4), round = (h) => S.map((z) => norm(to(h, z))).filter((d) => d < 0.4).sort((a, b) => a - b), A = round(T.houses[0]); for (const h of T.houses.slice(1, 8)) { const B = round(h); assert.equal(A.length, B.length); A.forEach((d, i) => near(d, B[i], 1e-6)); } });

// ----- two roads
import { road, pacer, standing } from '../../widgets/engines/disko.js';
const pair = () => { let a, b; do { a = any(); b = any(); } while (apart(a, b) < 2 || Math.abs(a[0] * b[1] - a[1] * b[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.12); return [a, b]; };
test('two roads: hers never bends to her, and points at the same spot all the way; his always bends to the same side', () => {
  for (let i = 0; i < 12; i++) { const [a, b] = pair(), H = pacer(theirs(a, b, 600)), S = pacer(ours(a, b, 600)); let side = 0;
    for (const f of [0.1, 0.4, 0.7]) {
      const h = H.at(H.total * f), w = standing(h.p), q = seen(w.disk, b); near(Math.atan2(h.u[0] * q[1] - h.u[1] * q[0], h.u[0] * q[0] + h.u[1] * q[1]), 0, 0.01);
      const s = S.at(S.total * f), v = standing(s.p), z = seen(v.disk, S.at(S.total * f + 0.6).p), t = Math.sign(s.u[0] * z[1] - s.u[1] * z[0]); assert.ok(!side || t === side); side = t; }
  }
});
test('the race: at the same pace she is always there first', () => { for (let i = 0; i < 40; i++) { const [a, b] = pair(); assert.ok(pacer(theirs(a, b, 400)).total < pacer(ours(a, b, 400)).total); } });
test('through the middle the two roads are the same', () => { const a = [0.6, 0.3], b = [-0.8, -0.4]; near(pacer(theirs(a, b, 300)).total, pacer(ours(a, b, 300)).total, 1e-3); assert.ok(theirs(a, b, 60).every((z) => Math.abs(z[0] * a[1] - z[1] * a[0]) < 1e-9)); });
test('standing at p: p is at her feet, and an even road has even planks', () => { const p = [0.7, -0.5]; near(norm(seen(standing(p).disk, p)), 0, 1e-9); const R = road(theirs([-0.7, -0.6], [0.7, -0.6], 500), 0.05, 4).planks; for (let i = 1; i < R.length; i++) near(apart(R[i - 1][2], R[i][2]), 4 * RULER, 2e-3); });

import { grid } from '../../widgets/engines/disko.js';
test('their grid: the black line is one of its lines, and lines that cross always cross square', () => {
  const G = grid([-0.55, -0.4], [0.55, -0.4], 2), B = through([-0.55, -0.4], [0.55, -0.4], 60); assert.ok(G.length > 12, `${G.length}`);
  assert.ok(G.some(([p, q]) => B.filter((z) => norm(z) < 0.9).every((z) => { const u = to(p, q), w = to(p, z); return Math.abs(u[0] * w[1] - u[1] * w[0]) < 1e-3; })));
  let n = 0;
  for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) {   // two lines as normals; |product| < 1: they cross, and 0 means square
    const nrm = ([p, q]) => { const h = (z) => { const s = shrink(z); return [2 * z[0] / s, 2 * z[1] / s, 2 / s - 1]; }, [a, b, c] = h(p), [d, e, f] = h(q), v = [b * f - c * e, c * d - a * f, -(a * e - b * d)], l = Math.sqrt(v[0] ** 2 + v[1] ** 2 - v[2] ** 2); return v.map((x) => x / l); };
    const a = nrm(G[i]), b = nrm(G[j]), k = Math.abs(a[0] * b[0] + a[1] * b[1] - a[2] * b[2]); if (k < 0.999) { n++; assert.ok(k < 1e-6, `${k}`); } }
  assert.ok(n > 10);
});
