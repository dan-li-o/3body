// One black line, one point beside it, and a straight line through the point that the reader turns.
// The turn is the same angle on a flat page and in Diskoland; 0 = along the black line.
import { to, along, fan } from '../engines/disko.js';
export const POINT = [0, 0.22], LINE = [[-0.55, -0.4], [0.55, -0.4]], START = 22 * Math.PI / 180, STEP = Math.PI / 24;
const SNAP = 2.5 * Math.PI / 180, FAN = fan(POINT, ...LINE);
export const wrap = (a) => a - Math.PI * Math.round(a / Math.PI);            // a line has no front: half a turn brings it back
export const settle = (a) => (Math.abs(wrap(a)) < SNAP ? 0 : wrap(a));       // the one flat parallel is easy to land on
export const HALF = (FAN[1] - FAN[0]) / 2;                                   // the fan is even on both sides of 0
export const missesFlat = (a) => Math.abs(wrap(a)) < 1e-9;
export const missesThere = (a) => Math.abs(wrap(a)) < HALF;
// Where the line meets the black one: on the page, `high` above it; and in the disk (null: never).
export const meetsFlat = (a, high) => (missesFlat(a) ? null : -high / Math.tan(wrap(a)));
export function meetsThere(a) {
  if (missesThere(a)) return null;
  const [p, q] = LINE, u = to(p, q), side = (z) => { const w = to(p, z); return u[0] * w[1] - u[1] * w[0]; }, L = along(POINT, a, 2000);
  for (let i = 1; i < L.length; i++) if (side(L[i - 1]) * side(L[i]) <= 0) return L[i];
  return null;
}
