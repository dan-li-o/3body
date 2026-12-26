// Reach the Edge: drawing. Canvas 2D, CSS pixels. The disk from outside, and what she sees on the ground.
import { norm, shrink, seen, outside, sight, horizon, RULER } from '../engines/disko.js';
const TAU = 2 * Math.PI, clamp = (v) => Math.max(0, Math.min(1, v));
const alpha = (hex, a) => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
const blend = (p, q, t) => { const n = (h) => { const v = parseInt(h.replace('#', '').slice(0, 6), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }, A = n(p), B = n(q); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
const italic = (ctx, px) => { ctx.font = `italic ${px}px "EB Garamond", serif`; };
// Heights and lengths by their rulers, in units.
export const TALL = 0.056, HOUSE = 0.085, TREE = 0.06, EYE = { up: 0.125, behind: 0.27 };

export function layout(w, h) {
  const fs = Math.max(14, Math.min(17, w / 40));
  if (w > h) { const R = Math.min(w * 0.23, h / 2 - fs * 1.8), x0 = 2 * R + 34, y0 = fs * 1.7, W = w - x0; return { w, h, fs, R, disk: { x: R + 3, y: h / 2 }, view: { x: x0, y: y0, w: W, h: h - 2 * y0, F: W, cx: x0 + W / 2, sky: y0 + (h - 2 * y0) * 0.26 } }; }
  const R = Math.min(w / 2 - 6, h * 0.28), top = 2 * R + 14, H = h - top; return { w, h, fs, R, side: true, disk: { x: w / 2, y: R + 4 }, view: { x: 0, y: top, w, h: H, F: w, cx: w / 2, sky: top + H * 0.26 } };
}
// Everything stands upright; u is a unit of its own size, in pixels.
function house(ctx, c, x, y, u) {   // 2u tall
  if (u < 0.35) return;
  ctx.fillStyle = c.paper; ctx.strokeStyle = c.grey; ctx.lineWidth = Math.min(1.5, u * 0.16); ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x - u, y); ctx.lineTo(x - u, y - 1.1 * u); ctx.lineTo(x, y - 2 * u); ctx.lineTo(x + u, y - 1.1 * u); ctx.lineTo(x + u, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (u > 3) { ctx.beginPath(); ctx.moveTo(x - 0.25 * u, y); ctx.lineTo(x - 0.25 * u, y - 0.7 * u); ctx.lineTo(x + 0.25 * u, y - 0.7 * u); ctx.lineTo(x + 0.25 * u, y); ctx.stroke(); }
}
function tree(ctx, c, x, y, u, col = c.ghost) {   // 2u tall
  if (u < 0.35) return;
  ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = Math.min(3, u * 0.16);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - u); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - 1.4 * u, 0.6 * u, 0, TAU); ctx.fill();
}
// Her joints, in tenths of her height: [x, y] with y up. Walking, or a beat of the dance.
const DANCE = [   // left hand, left elbow, right elbow, right hand, hips, left knee, right knee
  { lh: [-2.2, 4.4], le: [-2.5, 5.9], re: [1.9, 7.6], rh: [3.4, 10], hip: 0.7, lk: [-1.5, 2], rk: [1.5, 2.3] },
  { lh: [-1.2, 5.2], le: [-2.4, 5.8], re: [2.4, 5.8], rh: [1.2, 5.2], hip: 0, lk: [-1.3, 1.7], rk: [1.3, 1.7] },
  { lh: [-3.4, 10], le: [-1.9, 7.6], re: [2.5, 5.9], rh: [2.2, 4.4], hip: -0.7, lk: [-1.5, 2.3], rk: [1.5, 2] },
  { lh: [-1.2, 5.2], le: [-2.4, 5.8], re: [2.4, 5.8], rh: [1.2, 5.2], hip: 0, lk: [-1.3, 1.7], rk: [1.3, 1.7] },
];
function pose(dance) {
  const i = Math.floor(dance), t = Math.min(1, (dance - i) * 2.2), e = t * t * (3 - 2 * t), A = DANCE[i % 4], B = DANCE[(i + 1) % 4], mix = (p, q) => (Array.isArray(p) ? p.map((v, k) => v + (q[k] - v) * e) : p + (q - p) * e);
  return Object.fromEntries(Object.keys(A).map((k) => [k, mix(A[k], B[k])]));
}
function person(ctx, c, x, y, u, stride, dance = null) {   // 10.5u tall
  u = Math.max(u, 0.16); ctx.strokeStyle = ctx.fillStyle = c.accent; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(0.8, (dance === null ? 1.5 : 1.15) * u);
  const go = (...P) => { P.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](x + a * u, y - b * u)); };
  ctx.beginPath();
  if (dance === null) { const s = Math.sin(stride * Math.PI) * 2.1; go([-s, 0], [0, 4], [s, 0]); go([0, 4], [0, 7]); go([-2, 4.6], [0, 6.4], [2, 4.6]); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - 9 * u, 1.55 * u, 0, TAU); ctx.fill(); return; }
  const p = pose(dance), n = [p.hip * 0.25, 6.9];
  go([-1.7, 0], p.lk, [p.hip, 3.9], p.rk, [1.7, 0]); go([p.hip, 3.9], n); go(p.lh, p.le, n, p.re, p.rh); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + p.hip * 0.1 * u, y - 8.9 * u, 1.55 * u, 0, TAU); ctx.fill();
}
// How far, by our ruler: as many nines as it takes to be true.
export function share(gap) { const left = gap * 100; if (left >= 1) return `${(100 - left).toFixed(0)}%`; const n = Math.ceil(-Math.log10(left)); return n > 11 ? '99.99999999999…%' : `${(Math.floor((100 - left) * 10 ** n) / 10 ** n).toFixed(n)}%`; }

// The town in the disk never changes: drawn once, and again only when the size or the theme changes.
let sheet = null;
function map(c, G, far, dpr) {
  const key = [G.R, dpr, c.ink].join(); if (sheet?.key === key) return sheet.cv;
  const cv = document.createElement('canvas'), S = 2 * G.R + 4; cv.width = cv.height = Math.round(S * dpr); const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  const m = S / 2, R = G.R, g = ctx.createRadialGradient(m, m, 0, m, m, R); g.addColorStop(0, alpha(c.accent, 0.13)); g.addColorStop(0.8, alpha(c.accent, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m, m, R, 0, TAU); ctx.fill();
  const things = [...far.trees.map((z) => [z, tree, 0.75]), ...far.houses.map((z) => [z, house, 1])].sort((p, q) => q[0][1] - p[0][1]);
  for (const [z, f, k] of things) f(ctx, c, m + z[0] * R, m - z[1] * R, R * 0.072 * k * shrink(z));   // signs, as on any map: drawn larger than life
  ctx.strokeStyle = c.ink; ctx.lineWidth = c.line; ctx.beginPath(); ctx.arc(m, m, R, 0, TAU); ctx.stroke();
  sheet = { key, cv, S }; return cv;
}

export function drawScene(ctx, c, G, { w, near, far, way, hint, words, dance = null, dpr = 1 }) {
  const o = outside(w), { R, disk: A, view: V } = G, stride = w.units / 0.13;
  ctx.save();
  // ----- from outside
  const cv = map(c, G, far, dpr), S = 2 * R + 4; ctx.drawImage(cv, A.x - S / 2, A.y - S / 2, S, S);
  ctx.fillStyle = alpha(c.accent, 0.6); for (const z of w.path ?? []) { ctx.beginPath(); ctx.arc(A.x + z[0] * R, A.y - z[1] * R, Math.max(0.5, 1.7 * shrink(z)), 0, TAU); ctx.fill(); }
  person(ctx, c, A.x + o.at[0] * R, A.y - o.at[1] * R, R * 0.022 * o.size, stride, dance);
  // ----- what she sees, over her shoulder: a plain with no end
  ctx.save(); ctx.beginPath(); ctx.rect(V.x, V.y, V.w, V.h); ctx.clip();
  const eye = { ...EYE, way }, level = V.sky + horizon(0, eye) * V.F, at = (s) => [V.cx + s.x * V.F, level - s.y * V.F];
  const line = Array.from({ length: 25 }, (_, i) => { const x = (i / 24 - 0.5) * V.w / V.F; return at({ x, y: horizon(x, eye) }); });
  const g = ctx.createLinearGradient(0, V.sky, 0, V.y + V.h); g.addColorStop(0, alpha(c.ink, 0.015)); g.addColorStop(1, alpha(c.ink, 0.075)); ctx.fillStyle = g;
  ctx.beginPath(); line.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...p)); ctx.lineTo(V.x + V.w, V.y + V.h); ctx.lineTo(V.x, V.y + V.h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = c.ghost; ctx.lineWidth = c.line * 0.5; ctx.beginPath(); line.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...p)); ctx.stroke();
  const pale = blend(c.ghost, c.paper, 0.45), items = [], add = (z, kind, high) => { const s = sight(z, 0, eye); if (s.far < 0.1) return; const [x, y] = at(s), tall = (sight(z, high, eye).y - s.y) * V.F; if (tall < 0.5 || x < V.x - tall * 2 || x > V.x + V.w + tall * 2) return; items.push({ x, y, tall, kind, far: s.far }); };
  for (const z of near.tufts) add(seen(w.tile, z), 'tuft', 0.014);
  for (const z of near.trees) add(seen(w.tile, z), 'tree', TREE);
  for (const z of near.houses) add(seen(w.tile, z), 'house', HOUSE);
  for (const z of w.trail) add(z, 'print', 0.013);
  add([0, 0], 'her', TALL);
  items.sort((p, q) => q.far - p.far);
  for (const { x, y, tall, kind, far: f } of items) {
    ctx.globalAlpha = kind === 'her' ? 1 : clamp((f - 0.1) / 0.1) * clamp(tall / 2.2) * (f < 0.27 && kind !== 'print' ? 0.45 : 1);   // what passes between her and us turns faint
    if (kind === 'house') house(ctx, c, x, y, tall / 2); else if (kind === 'tree') tree(ctx, c, x, y, tall / 2, pale);
    else if (kind === 'tuft') { ctx.strokeStyle = c.ghost; ctx.lineWidth = Math.min(1.4, tall * 0.2); ctx.beginPath(); for (const k of [-0.5, 0, 0.5]) { ctx.moveTo(x, y); ctx.lineTo(x + k * tall, y - tall * (k ? 0.8 : 1)); } ctx.stroke(); }
    else if (kind === 'print') { ctx.fillStyle = alpha(c.accent, 0.55); ctx.beginPath(); ctx.ellipse(x, y, tall * 0.42, tall * 0.18, 0, 0, TAU); ctx.fill(); }
    else {   // she, and beside her on the ground the ruler, one step long
      const spot = (f, d) => at(sight([Math.cos(way) * f / 2 + Math.sin(way) * d / 2, Math.sin(way) * f / 2 - Math.cos(way) * d / 2], 0, eye)), [x0, y0] = spot(0, 0.022), [x1, y1] = spot(RULER, 0.022), t = tall * 0.08;
      ctx.strokeStyle = c.ink; ctx.lineWidth = c.line * 1.3; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.moveTo(x1 - t * 0.8, y1); ctx.lineTo(x1 + t * 0.8, y1); ctx.moveTo(x0 - t, y0); ctx.lineTo(x0 + t, y0); ctx.stroke();
      person(ctx, c, x, y, tall / 10.5, stride, dance);
    }
  }
  ctx.globalAlpha = 1; ctx.restore();
  // ----- words: whose picture it is, and what each ruler says
  const steps = Math.floor(w.units / RULER + 1e-6), P = words.way.replace('{p}', share(o.gap)), Q = words.steps.replace('{n}', steps); italic(ctx, G.fs); ctx.textBaseline = 'middle';
  const put = (t, x, y, col, align) => { ctx.fillStyle = col; ctx.textAlign = align; ctx.fillText(t, x, y); };
  if (G.side) { put(words.outside, 0, 10, c.grey, 'left'); put(P, G.w, A.y + R - 6, c.ink, 'right'); put(words.beside, 0, V.y + 10, c.grey, 'left'); put(Q, G.w, V.y + 10, c.ink, 'right'); }
  else { put(words.outside, A.x, A.y - R - G.fs * 0.9, c.grey, 'center'); put(P, A.x, A.y + R + G.fs, c.ink, 'center'); put(words.beside, V.cx, A.y - R - G.fs * 0.9, c.grey, 'center'); put(Q, V.cx, A.y + R + G.fs, c.ink, 'center'); }
  if (hint) { italic(ctx, G.fs + 1); ctx.fillStyle = c.accent; ctx.textAlign = 'left'; const [x, y] = at(sight([0, 0], TALL / 2, eye)); ctx.strokeStyle = c.paper; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeText(hint, x + 24, y); ctx.fillText(hint, x + 24, y); }
  ctx.restore();
}
