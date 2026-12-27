// Diskoland: Poincaré's cold disk. Pure math, no drawing. The disk has radius 1 by our ruler.
// The cold: at distance r from the middle a ruler shrinks to (1 - r²) of its length there.
// Points are [x, y]. By the Diskolanders' rulers, lengths are |dz| · 2/(1 - r²), in "units";
// one ruler is RULER units, and at the middle it is RULER/2 of the disk's radius by our ruler.
// This ruler is chosen so that near the edge each step covers a tenth of what is left.
export const RULER = -Math.log(0.9);
const mul = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c];
const div = ([a, b], [c, d]) => { const m = c * c + d * d; return [(a * c + b * d) / m, (b * c - a * d) / m]; };
export const norm = ([x, y]) => Math.hypot(x, y);
export const shrink = (z) => 1 - z[0] * z[0] - z[1] * z[1];
// Slide the world so that the place a comes to the middle; back() undoes it.
export const to = (a, z) => div([z[0] - a[0], z[1] - a[1]], [1 - (a[0] * z[0] + a[1] * z[1]), -(a[0] * z[1] - a[1] * z[0])]);
export const back = (a, z) => to([-a[0], -a[1]], z);
export const apart = (p, q) => 2 * Math.atanh(Math.min(1 - 1e-16, norm(to(p, q))));   // in units
export const rulers = (units) => units / RULER;
const toward = (u, d) => { const r = Math.tanh(d / 2); return [u[0] * r, u[1] * r]; };
const unit = (z) => { const l = norm(z) || 1; return [z[0] / l, z[1] / l]; };

// ----- lines
// Their straight line from p to q: an even walk, n + 1 points. Ours: the plain segment.
export function theirs(p, q, n = 48) { const w = to(p, q), d = 2 * Math.atanh(norm(w)), u = unit(w); return Array.from({ length: n + 1 }, (_, i) => back(p, toward(u, d * i / n))); }
export function ours(p, q, n = 48) { return Array.from({ length: n + 1 }, (_, i) => [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]); }
// A path's length by either ruler, in rulers.
export function measure(path, whose) {
  let s = 0;
  for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); s += whose === 'ours' ? 2 * d : 2 * d / shrink([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); }
  return s / RULER;
}
// The places where rulers laid end to end along a path meet.
export function ticks(path, whose) {
  const out = []; let left = RULER;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = whose === 'ours' ? 2 : 2 / shrink([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    let at = 0; const len = d * k;
    while (len - at >= left) { at += left; const t = at / len; out.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], u: unit([b[0] - a[0], b[1] - a[1]]) }); left = RULER; }
    left -= len - at;
  }
  return out;
}
export function angles(P, whose) {
  const dir = (p, q) => (whose === 'ours' ? unit([q[0] - p[0], q[1] - p[1]]) : unit(to(p, q)));
  return P.map((p, i) => { const a = dir(p, P[(i + 1) % 3]), b = dir(p, P[(i + 2) % 3]); return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) * 180 / Math.PI; });
}
// Their whole line through p and q, rim to rim.
export function through(p, q, n = 96) { const u = unit(to(p, q)); return Array.from({ length: n + 1 }, (_, i) => back(p, [u[0] * (2 * i / n - 1) * 0.99999, u[1] * (2 * i / n - 1) * 0.99999])); }
// The fan of their lines through p that never meet the line through a and b: [first, last] direction at p.
export function fan(p, a, b) {
  const u = unit(to(a, b)), e = [back(a, u), back(a, [-u[0], -u[1]])].map((z) => { const w = to(p, unit(z)); return Math.atan2(w[1], w[0]); });
  let w = e[1] - e[0]; w = Math.atan2(Math.sin(w), Math.cos(w));   // the side the line is on, less than half a turn
  return w > 0 ? [e[0] + w, e[0] + Math.PI] : [e[0], e[0] + w + Math.PI];
}
export function along(p, a, n = 96) { const u = [Math.cos(a), Math.sin(a)]; return Array.from({ length: n + 1 }, (_, i) => back(p, [u[0] * (2 * i / n - 1) * 0.99999, u[1] * (2 * i / n - 1) * 0.99999])); }
export function cross(P, Q) {   // do two drawn paths cross?
  const s = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  for (let i = 1; i < P.length; i++) for (let j = 1; j < Q.length; j++) { const [a, b, c, d] = [P[i - 1], P[i], Q[j - 1], Q[j]]; if (s(a, b, c) !== s(a, b, d) && s(c, d, a) !== s(c, d, b)) return true; }
  return false;
}

// ----- the town: one house and trees, repeated the same by their rulers for ever (the {7,3} pattern)
const TAU = 2 * Math.PI, HALF = 0.5452748, CORNER = 0.6206717;   // units: middle of a tile to the middle of a side, to a corner
export const SIDES = Array.from({ length: 7 }, (_, i) => toward([Math.cos(i * TAU / 7), Math.sin(i * TAU / 7)], HALF));
export const flip = (m, z) => { const w = to(m, z); return back(m, [-w[0], -w[1]]); };   // half a turn about m: carries the town onto itself
export function town(reach) {   // houses and trees within `reach` units of a house at the middle
  const houses = [], trees = [], tiles = [{ moves: [] }], seen = new Set(), key = ([x, y]) => `${Math.round(x * 1e5)},${Math.round(y * 1e5)}`;
  const queue = [[]], at = (moves, z) => moves.reduceRight((w, i) => flip(SIDES[i], w), z);
  const add = (list, z) => { const k = key(z); if (seen.has(k) || 2 * Math.atanh(Math.min(norm(z), 1 - 1e-12)) > reach) return false; seen.add(k); list.push(z); return true; };
  add(houses, [0, 0]);
  for (let q = 0; q < queue.length; q++) {
    for (let i = 0; i < 7; i++) add(trees, at(queue[q], toward([Math.cos((i + 0.5) * TAU / 7), Math.sin((i + 0.5) * TAU / 7)], CORNER)));
    for (let i = 0; i < 7; i++) { const m = [...queue[q], i]; if (add(houses, at(m, [0, 0]))) { queue.push(m); tiles.push({ moves: m }); } }
  }
  return { houses, trees, tiles };
}

// ----- the walker
// A view of the world is a pair { a, b }: it sends z to (a z + b) / (b* z + a*). Two are kept:
//   tile   from the tile she is standing on, renewed whenever she crosses into another, so what she
//          finds around her is exact however far she goes;
//   disk   from the whole disk, for the picture from outside.
const conj = ([x, y]) => [x, -y], sum = ([a, b], [c, d]) => [a + c, b + d];
const then = (g, h) => ({ a: sum(mul(g.a, h.a), mul(g.b, conj(h.b))), b: sum(mul(g.a, h.b), mul(g.b, conj(h.a))) });   // h first, then g
export const seen = (g, z) => div(sum(mul(g.a, z), g.b), sum(mul(conj(g.b), z), conj(g.a)));
const slide = (v) => { const k = 1 / Math.sqrt(shrink(v)); return { a: [k, 0], b: [-v[0] * k, -v[1] * k] }; };   // the place v comes to the middle
const FLIPS = SIDES.map((m) => then(slide([-m[0], -m[1]]), then({ a: [0, 1], b: [0, 0] }, slide(m))));
const NEXT = SIDES.map((m) => flip(m, [0, 0]));
// `home`: where in the town the middle of the disk is.
export const walker = (home = [0, 0]) => ({ tile: slide(home), disk: slide([0, 0]), units: 0, trail: [] });
export function walk(w, u, d) {   // d units in direction u, as she sees it
  const s = slide(toward(u, d));
  w.tile = then(s, w.tile); w.disk = then(s, w.disk); w.units += d;
  w.trail = w.trail.map((z) => seen(s, z)).filter((z) => norm(z) < 0.985);
  for (let guard = 0; guard < 8; guard++) {
    const near = NEXT.map((z) => norm(seen(w.tile, z))), i = near.indexOf(Math.min(...near));
    if (near[i] >= norm(seen(w.tile, [0, 0])) - 1e-9) break;
    w.tile = then(w.tile, FLIPS[i]);
    const k = Math.sqrt(norm(w.tile.a) ** 2 - norm(w.tile.b) ** 2); w.tile = { a: w.tile.a.map((v) => v / k), b: w.tile.b.map((v) => v / k) };
  }
}
// Where she is by our ruler: her place in the disk, the gap left to the edge, her size (1 at the middle).
export function outside(w) {
  const m = norm(w.disk.a) ** 2, q = div([-w.disk.b[0], -w.disk.b[1]], w.disk.a), size = 1 / m;
  return { at: q, size, gap: size / (1 + norm(q)), units: 2 * Math.acosh(Math.sqrt(Math.max(1, m))) };
}

// ----- what she sees
// Poincaré's world is a ball; the disk is its floor, and light in it runs along the shortest paths.
// So the picture in an eye can be worked out exactly. An eye floats `up` units above the floor,
// `behind` units behind her, looking level, the way she faces (angle `way`, in her view of the floor).
// A thing at the place z, `high` units above the floor, appears at { x, y } (tangents: right, up); far = depth.
export function sight(z, high, { way, up, behind }) {
  const s = shrink(z), c = Math.cos(way), n = Math.sin(way), H = Math.cosh(high);
  let t = (2 / s - 1) * H, f = 2 * (z[0] * c + z[1] * n) / s * H; const side = 2 * (z[0] * n - z[1] * c) / s * H; let y = Math.sinh(high);
  [t, f] = [t * Math.cosh(behind) + f * Math.sinh(behind), f * Math.cosh(behind) + t * Math.sinh(behind)];
  [t, y] = [t * Math.cosh(up) - y * Math.sinh(up), y * Math.cosh(up) - t * Math.sinh(up)];
  return { x: side / f, y: y / f, far: f };
}
// Where the floor ends in that picture: it never does. This is the line the floor sinks towards.
export const horizon = (x, { up }) => -Math.sinh(up) * Math.hypot(1, x);
// More things for the town: seven of each round every house, the same everywhere.
export function scatter(seed, houses, reach) {
  const out = [], step = TAU / 7;
  for (const { moves } of houses) for (let i = 0; i < 7; i++) { const a = i * step, z = moves.reduceRight((w, k) => flip(SIDES[k], w), [seed[0] * Math.cos(a) - seed[1] * Math.sin(a), seed[0] * Math.sin(a) + seed[1] * Math.cos(a)]); if (2 * Math.atanh(Math.min(norm(z), 1 - 1e-12)) < reach) out.push(z); }
  return out;
}

// ----- two roads to the same place
// A road along a path: its two edges, `wide` units apart, and planks across it, every `gap` rulers by their count.
export function road(path, wide, gap) {
  const edge = (p, u) => { const k = wide / 2 * shrink(p) / 2; return [[p[0] - u[1] * k, p[1] + u[0] * k], [p[0] + u[1] * k, p[1] - u[0] * k]]; };
  const way = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)]; return unit([b[0] - a[0], b[1] - a[1]]); });
  const E = path.map((p, i) => edge(p, way[i]));
  const marks = ticks(path, 'theirs'), side = (p, u, k) => { const m = k * shrink(p) / 2; return [p[0] - u[1] * m, p[1] + u[0] * m]; };
  return { path, L: E.map((e) => e[0]), R: E.map((e) => e[1]), planks: marks.filter((_, i) => (i + 1) % gap === 0).map(({ p, u }) => [...edge(p, u), p, u]),
    // a numbered sign every ten rulers, just off the road: `off` units to its left (or right, if negative)
    signs: (off) => marks.flatMap(({ p, u }, i) => ((i + 1) % 10 ? [] : [{ n: i + 1, p, u, at: side(p, u, off) }])) };
}
// Somebody walking along a path at an even pace, by their rulers. at(d): the place d units from its start, and the way ahead.
export function pacer(path) {
  const sum = [0]; for (let i = 1; i < path.length; i++) sum.push(sum[i - 1] + measure([path[i - 1], path[i]], 'theirs') * RULER);
  const total = sum.at(-1);
  return { total, at: (d) => { d = Math.max(0, Math.min(total, d)); let lo = 0, hi = sum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (sum[m] <= d) lo = m; else hi = m; } const t = (d - sum[lo]) / (sum[hi] - sum[lo] || 1), a = path[lo], b = path[hi]; return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], u: unit([b[0] - a[0], b[1] - a[1]]) }; } };
}
// The view of somebody standing at p. Directions there are the same as in the disk (the cold shrinks all ways alike).
export function standing(p, home) { const w = walker(home), d = 2 * Math.atanh(norm(p)); if (d > 1e-9) { const u = unit(p), n = Math.ceil(d / 0.2); for (let i = 0; i < n; i++) walk(w, u, d / n); } w.units = 0; w.trail = []; return w; }

// ----- their grid
// On a flat page straight lines can cross four square corners at a time and leave squares between them. In Diskoland
// they can do that too, but what they leave between them has five sides (the {5,4} pattern). The grid that has the
// line through a and b as one of its lines, with a five-sided tile's side centred at the line's point nearest the middle.
const mirror = ([a, b], z) => { const u = unit(to(a, b)), w = to(a, z), d = 2 * (w[0] * u[0] + w[1] * u[1]); return back(a, [d * u[0] - w[0], d * u[1] - w[1]]); };
export function grid(a, b, reach = 2.6) {
  const L = through(a, b, 2000), foot = L.reduce((p, z) => (norm(z) < norm(p) ? z : p)), v = unit(to(foot, b)), r = Math.acosh(Math.cos(Math.PI / 4) / Math.sin(Math.PI / 5));
  let up = [-v[1], v[0]]; if (norm(back(foot, toward(up, r))) > norm(back(foot, toward([-up[0], -up[1]], r)))) up = [-up[0], -up[1]];
  const mid = back(foot, toward(up, r)), down = Math.atan2(...to(mid, foot).reverse());
  const side = (i) => { const t = down + i * TAU / 5, f = toward([Math.cos(t), Math.sin(t)], r), n = [-Math.sin(t), Math.cos(t)]; return [back(mid, back(f, toward(n, 0.3))), back(mid, back(f, toward([-n[0], -n[1]], 0.3)))]; };
  const near = ([p, q]) => { const u = unit(to(p, q)), o = to(p, [0, 0]), s = 2 * (o[0] * u[1] - o[1] * u[0]) / shrink(o); return Math.asinh(Math.abs(s)); };
  const ends = ([p, q]) => { const u = unit(to(p, q)); return [back(p, u), back(p, [-u[0], -u[1]])].map((z) => `${Math.round(Math.atan2(z[1], z[0]) * 1e4)}`).map((s) => (s === '-31416' ? '31416' : s)).sort().join(); };
  const sides = [0, 1, 2, 3, 4].map(side), out = [...sides], seenBefore = new Set(out.map(ends));
  for (let i = 0; i < out.length && out.length < 400; i++) for (const m of sides) { const l = out[i].map((z) => mirror(m, z)); if (near(l) > reach) continue; const k = ends(l); if (!seenBefore.has(k)) { seenBefore.add(k); out.push(l); } }
  return out;
}
