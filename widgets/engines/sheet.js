// A round rubber sheet, stretched over a ball or into a saddle, and straight lines on it.
// Pure math, no drawing. A place on the sheet keeps its labels (u, v), at most EDGE from the middle.
//   t = 0   flat
//   t > 0   on a ball of radius 1/t (t = 1: the sheet covers half the ball, so no straight line leaves it)
//   t < 0   the saddle z = a(u² - v²)/2, a = DEEP·|t|
// "Straight" means a geodesic: the shortest path on the surface between two places.
export const EDGE = Math.PI / 2 - 0.004, DEEP = 1.15;
const FLAT = 1e-4;
export const kind = (t) => (Math.abs(t) < FLAT ? 'flat' : t > 0 ? 'ball' : 'saddle');

// Where the place (u, v) is in space.
export function place(t, [u, v]) {
  const k = kind(t);
  if (k === 'flat') return [u, v, 0];
  if (k === 'saddle') return [u, v, -t * DEEP * (u * u - v * v) / 2];
  const r = Math.hypot(u, v), s = r < 1e-9 ? 1 : Math.sin(r * t) / (r * t);
  return [u * s, v * s, (Math.cos(r * t) - 1) / t];
}
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };

// The straight line from p to q: points in space, the directions in which it leaves p and q, its length.
export function line(t, p, q, n = 40) {
  const k = kind(t);
  if (k === 'saddle') return saddleLine(-t * DEEP, p, q, n);
  const A = place(t, p), B = place(t, q);
  if (k === 'flat') { const d = sub(B, A); return { pts: Array.from({ length: n + 1 }, (_, i) => A.map((x, j) => x + d[j] * i / n)), out: unit(d), back: unit(d.map((x) => -x)), length: Math.hypot(...d) }; }
  // on the ball: the great circle, about the ball's centre (0, 0, -R)
  const R = 1 / t, C = [0, 0, -R], a = unit(sub(A, C)), b = unit(sub(B, C)), c = Math.max(-1, Math.min(1, dot(a, b))), w = Math.acos(c), s = Math.sin(w) || 1e-12;
  const at = (x) => a.map((v, i) => C[i] + R * (v * Math.sin((1 - x) * w) + b[i] * Math.sin(x * w)) / s);
  return { pts: w < 1e-9 ? [A, B] : Array.from({ length: n + 1 }, (_, i) => at(i / n)), out: unit(b.map((v, i) => v - c * a[i])), back: unit(a.map((v, i) => v - c * b[i])), length: R * w };
}
// On the saddle there is no formula: shoot from p, correct the aim until the path lands on q.
// The saddle curves away from itself everywhere, so there is exactly one straight line to find.
function shoot(a, [u, v], [du, dv], n) {
  const acc = (x, y, p, q) => { const g = a * (p * p - q * q) / (1 + a * a * (x * x + y * y)); return [-a * x * g, a * y * g]; };
  const out = [[u, v, du, dv]], h = 1 / n;
  for (let i = 0; i < n; i++) {
    const f = ([x, y, p, q]) => [p, q, ...acc(x, y, p, q)], s = out[i], add = (k, m) => s.map((x, j) => x + k[j] * m);
    const k1 = f(s), k2 = f(add(k1, h / 2)), k3 = f(add(k2, h / 2)), k4 = f(add(k3, h));
    out.push(s.map((x, j) => x + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j])));
  }
  return out;
}
function saddleLine(a, p, q, n) {
  let w = [q[0] - p[0], q[1] - p[1]], path;
  // deepen the saddle in stages, so that the first aim is always close
  for (const f of [0.35, 0.7, 1]) for (let i = 0; i < 12; i++) {
    path = shoot(a * f, p, w, n); const e = path[n], x = e[0] - q[0], y = e[1] - q[1];
    if (Math.hypot(x, y) < 1e-10) break;
    const h = 1e-5, A = shoot(a * f, p, [w[0] + h, w[1]], n)[n], B = shoot(a * f, p, [w[0], w[1] + h], n)[n];
    const j = [(A[0] - e[0]) / h, (B[0] - e[0]) / h, (A[1] - e[1]) / h, (B[1] - e[1]) / h], d = j[0] * j[3] - j[1] * j[2];
    w = [w[0] - (j[3] * x - j[1] * y) / d, w[1] - (j[0] * y - j[2] * x) / d];
  }
  const lift = ([x, y, dx, dy]) => [dx, dy, a * (x * dx - y * dy)], first = lift(path[0]), last = lift(path[n]);
  return { pts: path.map(([x, y]) => [x, y, a * (x * x - y * y) / 2]), out: unit(first), back: unit(last.map((x) => -x)), length: Math.hypot(...first) };
}
// A triangle: its three sides, its three angles and their sum, in degrees.
export function triangle(t, P) {
  const L = [0, 1, 2].map((i) => line(t, P[i], P[(i + 1) % 3]));
  const angles = [0, 1, 2].map((i) => Math.acos(Math.max(-1, Math.min(1, dot(L[i].out, L[(i + 2) % 3].back)))) * 180 / Math.PI);
  return { sides: L, angles, sum: angles[0] + angles[1] + angles[2] };
}
// What the numbers mean, for the status line.
export function verdict(t, { angles, sum }) {
  if (kind(t) === 'flat') return 'flat';
  if (angles.every((a) => Math.abs(a - 90) < 3)) return 'square';
  if (Math.abs(sum - 180) < 2) return 'small';
  return kind(t);
}
