// Walking straight on a flat world or a ball. Pure math, no drawing. Unit of length = one leg.
// world(0): flat. world(n): a ball that is n legs around (n = 4: one leg is a quarter of the way).
// A walker is { p, f }: where it stands and which way it faces. On the ball both are unit vectors.
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const comb = (a, s, b, t) => a.map((v, i) => v * s + b[i] * t);
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
// Turn vector v about the unit axis k by angle a.
export const spin = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), x = cross(k, v), d = dot(k, v) * (1 - c); return v.map((q, i) => q * c + x[i] * s + k[i] * d); };

export function world(around) {
  if (!around) return {
    around: 0, R: Infinity,
    start: () => ({ p: [0, 0], f: [0, 1] }),
    ahead: ({ p, f }, d) => ({ p: [p[0] + f[0] * d, p[1] + f[1] * d], f }),
    left: ({ p, f }, a = Math.PI / 2) => ({ p, f: [f[0] * Math.cos(a) - f[1] * Math.sin(a), f[0] * Math.sin(a) + f[1] * Math.cos(a)] }),
    // how far away q is, and in which direction (right, forward), as the walker finds it
    see: ({ p, f }, q) => { const x = q[0] - p[0], y = q[1] - p[1], d = Math.hypot(x, y); return d < 1e-12 ? [0, 0, 0] : [(x * f[1] - y * f[0]) / d, (x * f[0] + y * f[1]) / d, d]; },
  };
  const R = around / (2 * Math.PI);
  return {
    around, R,
    start: () => ({ p: [0, 0, 1], f: [0, 1, 0] }),
    ahead: ({ p, f }, d) => { const a = d / R, c = Math.cos(a), s = Math.sin(a), q = unit(comb(p, c, f, s)), g = comb(f, c, p, -s); return { p: q, f: unit(comb(g, 1, q, -dot(g, q))) }; },
    left: ({ p, f }, a = Math.PI / 2) => ({ p, f: unit(spin(f, p, a)) }),
    see: ({ p, f }, q) => {
      const r = cross(f, p), x = dot(q, r), y = dot(q, f), h = Math.hypot(x, y), d = Math.atan2(h, dot(q, p)) * R;
      return h < 1e-12 ? [0, 0, d] : [x / h, y / h, d];
    },
  };
}
// Is the walker home? By the ground, and by a map that assumes the ground is flat.
export const HOME = 1e-6;
export function check(w, me, map) {
  const o = w.start().p, m = world(0);
  return { ground: w.see(me, o)[2] < HOME, map: m.see(map, [0, 0])[2] < HOME };
}
// Walk a route such as 'WLWLW' (W: one leg ahead, L: a square left turn).
export function follow(w, route) {
  const m = world(0); let me = w.start(), map = m.start();
  for (const k of route) if (k === 'W') { me = w.ahead(me, 1); map = m.ahead(map, 1); } else { me = w.left(me); map = m.left(map); }
  return { me, map, ...check(w, me, map) };
}
