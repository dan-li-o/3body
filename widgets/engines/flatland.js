// Flatland: what a creature inside a flat sheet can see. Pure math, no drawing.
// Ground coordinates: x east, y south (as on the page), z up. Unit = about one shape radius.
//   SOLIDS            solids, as triangle meshes; cut(solid, turn, z) gives the loops left in the sheet
//   look(eye, loops)  the Flatlander's one-dimensional view: for each ray, the distance to the nearest edge

const TAU = 2 * Math.PI;
const around = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU));

// ----- solids: { v: vertices, f: triangles }, centred near the origin
function surface(nu, nv, at) {   // a grid closed in u; the rows run from v = 0 to 1
  const v = [], f = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) v.push(at(i / nu * TAU, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * nu + i, b = j * nu + (i + 1) % nu, c = a + nu, d = b + nu;
    f.push([a, b, d], [a, d, c]);
  }
  return { v, f };
}
function cone(n, r, z0, z1, top) {   // base circle at z0; an apex (top = 0) or a second circle at z1
  const v = [...around(n, (a) => [r * Math.cos(a), r * Math.sin(a), z0]), [0, 0, z0]], f = [];
  for (let i = 0; i < n; i++) f.push([(i + 1) % n, i, n]);
  if (!top) { v.push([0, 0, z1]); for (let i = 0; i < n; i++) f.push([i, (i + 1) % n, n + 1]); return { v, f }; }
  const o = v.length; v.push(...around(n, (a) => [r * Math.cos(a), r * Math.sin(a), z1]), [0, 0, z1]);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([i, j, o + j], [i, o + j, o + i], [o + i, o + j, o + n]); }
  return { v, f };
}
const ring = (R, r, nu = 40, nv = 18) => {
  const v = [], f = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i / nu * TAU, b = j / nv * TAU, q = R + r * Math.cos(b); v.push([q * Math.cos(a), q * Math.sin(a), r * Math.sin(b)]); }
  const at = (i, j) => (i % nu) * nv + (j % nv);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) f.push([at(i, j), at(i + 1, j), at(i + 1, j + 1)], [at(i, j), at(i + 1, j + 1), at(i, j + 1)]);
  return { v, f };
};
const S4 = Math.PI / 4, turn45 = (m) => ({ ...m, v: m.v.map(([x, y, z]) => [x * Math.cos(S4) - y * Math.sin(S4), x * Math.sin(S4) + y * Math.cos(S4), z]) });
export const SOLIDS = {
  ball: surface(40, 24, (a, t) => { const s = Math.sin(t * Math.PI), z = -Math.cos(t * Math.PI); return [1.2 * s * Math.cos(a), 1.2 * s * Math.sin(a), 1.2 * z]; }),
  cube: turn45(cone(4, 0.85 * Math.SQRT2, -0.85, 0.85, true)),
  can: cone(48, 0.8, -1.05, 1.05, true),
  cone: cone(48, 1.1, 1.0, -1.2, false),          // tip down: the tip arrives first
  pyramid: turn45(cone(4, 1.25, 0.8, -1.1, false)),
  ring: ring(0.95, 0.32),
};
// cone() with the base above the tip is inside out; make every solid face outward
for (const m of Object.values(SOLIDS)) {
  let vol = 0;
  for (const [a, b, c] of m.f) { const [p, q, r] = [m.v[a], m.v[b], m.v[c]]; vol += p[0] * (q[1] * r[2] - q[2] * r[1]) - p[1] * (q[0] * r[2] - q[2] * r[0]) + p[2] * (q[0] * r[1] - q[1] * r[0]); }
  if (vol < 0) m.f = m.f.map(([a, b, c]) => [a, c, b]);
}

// Tilt by `tilt` about the x-axis, after spinning by `spin` about z; then `face` turns the result about z.
export function pose(solid, { tilt = 0, spin = 0, face = 0 } = {}) {
  const [cs, ss, ct, st, cf, sf] = [Math.cos(spin), Math.sin(spin), Math.cos(tilt), Math.sin(tilt), Math.cos(face), Math.sin(face)];
  const v = solid.v.map(([x, y, z]) => {
    const x1 = x * cs - y * ss, y1 = x * ss + y * cs, y2 = y1 * ct - z * st, z2 = y1 * st + z * ct;
    return [x1 * cf - y2 * sf, x1 * sf + y2 * cf, z2];
  });
  const zs = v.map((p) => p[2]);
  return { v, f: solid.f, lo: Math.min(...zs), hi: Math.max(...zs) };
}

// The loops where a posed solid, lifted by dz, meets the sheet z = 0.
export function cut(solid, dz) {
  const z = solid.v.map((p) => { const h = p[2] + dz; return Math.abs(h) < 1e-9 ? 1e-9 : h; });
  const pt = new Map(), next = new Map();
  const cross = (i, j) => {
    const k = i < j ? `${i},${j}` : `${j},${i}`;
    if (!pt.has(k)) { const t = z[i] / (z[i] - z[j]), a = solid.v[i], b = solid.v[j]; pt.set(k, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
    return k;
  };
  for (const t of solid.f) {
    let from, to;
    for (let e = 0; e < 3; e++) { const i = t[e], j = t[(e + 1) % 3]; if (z[i] > 0 && z[j] < 0) from = cross(i, j); else if (z[i] < 0 && z[j] > 0) to = cross(i, j); }
    if (from && to) next.set(from, to);
  }
  const loops = [];
  while (next.size) {
    const loop = []; let k = next.keys().next().value;
    while (next.has(k)) { loop.push(pt.get(k)); const n = next.get(k); next.delete(k); k = n; }
    if (loop.length > 2) loops.push(loop);
  }
  return loops;
}

// The view from inside the sheet. The eye at (x, y) faces the origin; the picture is a line,
// `half` wide on each side (as a tangent). Returns n distances, left to right; Infinity = nothing there.
export function look([x, y], loops, { n = 200, half = 0.9 } = {}) {
  const D = Math.hypot(x, y), hx = -x / D, hy = -y / D, out = new Float64Array(n).fill(Infinity);
  for (const L of loops) for (let i = 0; i < L.length; i++) {
    const a = L[i], b = L[(i + 1) % L.length];
    // eye coordinates: u along the line of sight, w to the right
    const ax = a[0] - x, ay = a[1] - y, bx = b[0] - x, by = b[1] - y;
    const ua = ax * hx + ay * hy, wa = -ax * hy + ay * hx, ub = bx * hx + by * hy, wb = -bx * hy + by * hx;
    if (ua <= 0 || ub <= 0) continue;   // the walker is kept outside, so nothing is ever behind it
    const px = (w, u) => (w / u / half + 1) / 2 * n;
    const p0 = px(wa, ua), p1 = px(wb, ub);
    for (let k = Math.max(0, Math.ceil(Math.min(p0, p1) - 0.5)); k <= Math.min(n - 1, Math.floor(Math.max(p0, p1) - 0.5)); k++) {
      const s = ((k + 0.5) / n * 2 - 1) * half, den = (wb - wa) - s * (ub - ua);
      if (Math.abs(den) < 1e-12) continue;
      const t = (s * ua - wa) / den, d = (ua + t * (ub - ua)) * Math.hypot(1, s);
      if (d < out[k]) out[k] = d;
    }
  }
  return out;
}
// How much of the picture the thing fills (0 to 1), and in how many separate pieces.
export function measure(view) {
  let seen = 0, pieces = 0, on = false;
  for (const d of view) { const hit = d < Infinity; if (hit) { seen++; if (!on) pieces++; } on = hit; }
  return { width: seen / view.length, pieces };
}
// Corners of a loop: places where its direction turns by more than `deg`.
export function corners(loop, deg = 20) {
  const P = loop.filter((p, i) => { const q = loop[(i + 1) % loop.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
  let n = 0;
  P.forEach((p, i) => {
    const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length];
    let t = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]);
    t = Math.abs(((t + Math.PI * 3) % TAU) - Math.PI); if (t > deg * Math.PI / 180) n++;
  });
  return n;
}
// The rounds of the passing-through game: which way up each solid comes.
export const POSES = {
  upright: { ball: {}, cube: { spin: 0.3 }, cone: {} },
  tilted: { cube: { tilt: Math.atan(Math.SQRT2), spin: S4, face: 0.4 }, can: { tilt: 0.7, face: 0.5 }, ring: { tilt: 1.3, face: 0.35 }, cone: { tilt: 0.6, face: -0.4 }, pyramid: { tilt: 0.5, spin: 0.35, face: 0.3 } },
};
