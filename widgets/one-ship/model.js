// One ship, two addresses. The lighthouse is at (0, 0); east is +x, north is +y; unit = one mile.
export const START = [Math.SQRT2, Math.SQRT2];   // two miles, northeast: the keeper's own words
export const NEAR = 0.4;                         // the ship keeps this far from the lighthouse
const DEG = 180 / Math.PI, NAMES = ['east', 'northeast', 'north', 'northwest', 'west', 'southwest', 'south', 'southeast'];

export function polar([x, y]) { const a = Math.atan2(y, x) * DEG; return { r: Math.hypot(x, y), deg: a < -1e-9 ? a + 360 : Math.max(0, a) }; }
// Keep the ship inside the picture (half-width X, half-height Y) and off the lighthouse.
export function keep([x, y], X, Y) {
  const r = Math.hypot(x, y); if (r < NEAR) { const k = r < 1e-6 ? [1, 0] : [x / r, y / r]; x = k[0] * NEAR; y = k[1] * NEAR; }
  return [Math.max(-X, Math.min(X, x)), Math.max(-Y, Math.min(Y, y))];
}
const n = (v) => Math.abs(v).toFixed(1);
export const street = ([x, y]) => `${n(x)} miles ${x < -0.05 ? 'west' : 'east'}, ${n(y)} ${y < -0.05 ? 'south' : 'north'}`;
export const keeper = (p) => { const { r, deg } = polar(p); return `${n(r)} miles, ${NAMES[Math.round(deg / 45) % 8]}, ${Math.round(deg) % 360}°`; };
