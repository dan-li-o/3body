// Reach the Edge: drawing. Canvas 2D, CSS pixels. The disk from outside, and the town beside her.
import { norm, shrink, seen, outside, RULER } from '../engines/disko.js';
const TAU = 2 * Math.PI, clamp = (v) => Math.max(0, Math.min(1, v));
const alpha = (hex, a) => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
const italic = (ctx, px) => { ctx.font = `italic ${px}px "EB Garamond", serif`; };

export function layout(w, h) {
  const fs = Math.max(14, Math.min(17, w / 40)), cap = fs * 1.7;
  if (w > h) { const R = Math.min(w / 4 - 10, h / 2 - cap - 4); return { w, h, R, fs, cap, views: [{ x: w / 4, y: h / 2 }, { x: w * 3 / 4, y: h / 2 }] }; }
  const R = Math.min(w / 2 - 6, h / 4 - 6); return { w, h, R, fs, cap, side: true, views: [{ x: w / 2, y: R + 5 }, { x: w / 2, y: h - R - 5 }] };
}
// Everything is drawn upright. `s` is its size there: 1 at the middle of the disk.
function house(ctx, c, x, y, u) {
  if (u < 0.35) return;
  ctx.fillStyle = c.paper; ctx.strokeStyle = c.grey; ctx.lineWidth = Math.min(1.2, u * 0.16); ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x - 5 * u / 5, y); ctx.lineTo(x - u, y - 1.1 * u); ctx.lineTo(x, y - 2 * u); ctx.lineTo(x + u, y - 1.1 * u); ctx.lineTo(x + u, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (u > 3) { ctx.beginPath(); ctx.moveTo(x - 0.25 * u, y); ctx.lineTo(x - 0.25 * u, y - 0.7 * u); ctx.lineTo(x + 0.25 * u, y - 0.7 * u); ctx.lineTo(x + 0.25 * u, y); ctx.stroke(); }
}
function tree(ctx, c, x, y, u) {
  if (u < 0.35) return;
  ctx.strokeStyle = c.ghost; ctx.fillStyle = c.ghost; ctx.lineWidth = Math.min(1.2, u * 0.16);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - u); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - 1.45 * u, 0.62 * u, 0, TAU); ctx.fill();
}
function person(ctx, c, x, y, u, stride) {   // u = a tenth of her height
  u = Math.max(u, 0.16); ctx.strokeStyle = ctx.fillStyle = c.accent; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(0.8, 1.7 * u);
  const s = Math.sin(stride * Math.PI) * 2.1 * u;
  ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x, y - 4 * u); ctx.lineTo(x + s, y); ctx.moveTo(x, y - 4 * u); ctx.lineTo(x, y - 7 * u); ctx.moveTo(x - 2 * u, y - 4.6 * u); ctx.lineTo(x, y - 6.4 * u); ctx.lineTo(x + 2 * u, y - 4.6 * u); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y - 9 * u, 1.55 * u, 0, TAU); ctx.fill();
}
function ruler(ctx, c, x, y, u, L) {   // the ruler she carries, one step long
  if (L < 1.5) return;
  ctx.strokeStyle = c.ink; ctx.lineWidth = Math.min(c.line, L / 6); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + u[0] * L, y - u[1] * L); ctx.stroke();
  for (const k of [0, 1]) { const px = x + u[0] * L * k, py = y - u[1] * L * k, t = Math.min(4, L / 3); ctx.beginPath(); ctx.moveTo(px - u[1] * t, py - u[0] * t); ctx.lineTo(px + u[1] * t, py + u[0] * t); ctx.stroke(); }
}
const put = (V, R, z) => [V.x + z[0] * R, V.y - z[1] * R];

// How far, by our ruler: as many nines as it takes to be true.
export function share(gap) { const left = gap * 100; if (left >= 1) return `${(100 - left).toFixed(0)}%`; const n = Math.ceil(-Math.log10(left)); return n > 11 ? '99.99999999999…%' : `${(Math.floor((100 - left) * 10 ** n) / 10 ** n).toFixed(n)}%`; }

export function drawScene(ctx, c, G, { w, near, far, dir, hint, words }) {
  const o = outside(w), { R } = G, [A, B] = G.views, stride = w.units / RULER, tall = R * 0.022, unit = R * 0.072;
  ctx.save();
  // ----- from outside: the whole disk, warm in the middle, with a rim
  const g = ctx.createRadialGradient(A.x, A.y, 0, A.x, A.y, R); g.addColorStop(0, alpha(c.accent, 0.13)); g.addColorStop(0.8, alpha(c.accent, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(A.x, A.y, R, 0, TAU); ctx.fill();
  const things = [...far.trees.map((z) => [z, tree, 0.62]), ...far.houses.map((z) => [z, house, 1])].sort((p, q) => q[0][1] - p[0][1]);
  for (const [z, f, k] of things) { const [x, y] = put(A, R, z); f(ctx, c, x, y, unit * k * shrink(z)); }
  ctx.strokeStyle = c.ink; ctx.lineWidth = c.line; ctx.beginPath(); ctx.arc(A.x, A.y, R, 0, TAU); ctx.stroke();
  ctx.fillStyle = alpha(c.accent, 0.55); for (const z of w.path ?? []) { ctx.beginPath(); ctx.arc(...put(A, R, z), Math.max(0.5, 1.7 * shrink(z)), 0, TAU); ctx.fill(); }
  const [ax, ay] = put(A, R, o.at); person(ctx, c, ax, ay, tall * o.size, stride);
  // ----- beside her: she is always in the middle, at full size; what is far looks small, and fades
  const fade = (z) => clamp((0.93 - norm(z)) / 0.12);
  ctx.fillStyle = c.accent; for (const z of w.trail) { ctx.globalAlpha = 0.5 * fade(z); ctx.beginPath(); ctx.arc(...put(B, R, z), 2.2 * shrink(z), 0, TAU); ctx.fill(); }
  const local = [...near.trees.map((z) => [seen(w.tile, z), tree, 0.62]), ...near.houses.map((z) => [seen(w.tile, z), house, 1]), [[0, 0], null]].filter(([z]) => norm(z) < 0.93).sort((p, q) => q[0][1] - p[0][1]);
  for (const [z, f, k] of local) {
    ctx.globalAlpha = f ? fade(z) : 1; const [x, y] = put(B, R, z);
    if (f) f(ctx, c, x, y, unit * k * shrink(z)); else { ruler(ctx, c, x, y, dir, R * RULER / 2); person(ctx, c, x, y, tall, stride); }
  }
  ctx.globalAlpha = 1; ctx.setLineDash([5, 5]); ctx.strokeStyle = c.ghost; ctx.lineWidth = c.line * 0.7; ctx.beginPath(); ctx.arc(B.x, B.y, R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  // ----- words: whose picture it is, and what each ruler says
  const steps = Math.floor(stride + 1e-6), told = [[words.outside, words.way.replace('{p}', share(o.gap))], [words.beside, words.steps.replace('{n}', steps)]];
  G.views.forEach((V, k) => {
    italic(ctx, G.fs); ctx.textBaseline = 'middle'; const [name, read] = told[k];
    if (G.side) { const y = k ? V.y - R - 4 : V.y + R + 4; const up = k ? 1 : -1; ctx.fillStyle = c.grey; ctx.textAlign = 'left'; ctx.fillText(name, 0, V.y + (k ? R - 6 : -R + 6)); ctx.fillStyle = c.ink; ctx.textAlign = 'right'; ctx.fillText(read, G.w, V.y + (k ? R - 6 : R - 6)); }
    else { ctx.textAlign = 'center'; ctx.fillStyle = c.grey; ctx.fillText(name, V.x, V.y - R - G.cap * 0.55); ctx.fillStyle = c.ink; ctx.fillText(read, V.x, V.y + R + G.cap * 0.6); }
  });
  if (hint) { italic(ctx, G.fs + 1); ctx.fillStyle = c.accent; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = c.paper; ctx.lineJoin = 'round'; ctx.strokeText(hint, B.x, B.y + R * 0.3); ctx.fillText(hint, B.x, B.y + R * 0.3); }
  ctx.restore();
}
