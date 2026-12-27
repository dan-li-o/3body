// Diskoland, drawn: shared by Reach the Edge (2.4) and Whose Straight Line? (2.5). Canvas 2D, CSS pixels.
// The disk from outside, and what somebody standing in it sees.
import { norm, shrink, seen, sight, horizon, to, town, scatter, RULER } from '../engines/disko.js';
export const TAU = 2 * Math.PI, clamp = (v) => Math.max(0, Math.min(1, v));
export const alpha = (hex, a) => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
export const blend = (p, q, t) => { const n = (h) => { const v = parseInt(h.replace('#', '').slice(0, 6), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }, A = n(p), B = n(q); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
export const italic = (ctx, px) => { ctx.font = `italic ${px}px "EB Garamond", serif`; };
export const sans = (ctx, px) => { ctx.font = `${px * 0.92}px "Source Sans 3", system-ui, sans-serif`; };   // live numbers
// Heights and lengths by their rulers, in units.
export const HOME = [0.2, -0.17];   // where in the town the middle of the disk is: in the open, not on a doorstep
export const TALL = 0.056, HOUSE = 0.085, TREE = 0.06, EYE = { up: 0.125, behind: 0.27 };

// Everything stands upright; u is a unit of its own size, in pixels.
function house(ctx, c, x, y, u) {   // 2u tall
  if (u < 0.6) return;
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
export function person(ctx, c, x, y, u, stride, dance = null) {   // 10.5u tall
  u = Math.max(u, 0.16); ctx.strokeStyle = ctx.fillStyle = c.accent; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(0.8, (dance === null ? 1.5 : 1.15) * u);
  const go = (...P) => { P.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](x + a * u, y - b * u)); };
  ctx.beginPath();
  if (dance === null) { const s = Math.sin(stride * Math.PI) * 2.1; go([-s, 0], [0, 4], [s, 0]); go([0, 4], [0, 7]); go([-2, 4.6], [0, 6.4], [2, 4.6]); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - 9 * u, 1.55 * u, 0, TAU); ctx.fill(); return; }
  const p = pose(dance), n = [p.hip * 0.25, 6.9];
  go([-1.7, 0], p.lk, [p.hip, 3.9], p.rk, [1.7, 0]); go([p.hip, 3.9], n); go(p.lh, p.le, n, p.re, p.rh); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + p.hip * 0.1 * u, y - 8.9 * u, 1.55 * u, 0, TAU); ctx.fill();
}
// The town in the disk: houses only, so that nothing competes with their shrinking. Drawn once, and again only when the
// size, the theme or the roads change. clear: paths in the disk that no house may stand on.
const sheets = new Map();
export function map(c, G, far, dpr, clear = []) {
  const key = [G.R, dpr, c.ink, ...clear.map((L) => [L[0], L[L.length >> 1], L.at(-1)].flat().map((v) => v.toFixed(3)))].join(); if (sheets.has(key)) return sheets.get(key);
  const cv = document.createElement('canvas'), S = 2 * G.R + 4; cv.width = cv.height = Math.round(S * dpr); const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  const m = S / 2, R = G.R, g = ctx.createRadialGradient(m, m, 0, m, m, R); g.addColorStop(0, alpha(c.accent, 0.13)); g.addColorStop(0.8, alpha(c.accent, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m, m, R, 0, TAU); ctx.fill();
  const inTheWay = (z, u) => clear.some((L) => L.some((p, i) => i % 4 === 0 && Math.hypot((p[0] - z[0]) * R, (p[1] - z[1]) * R - u) < u * 1.3 + 19));
  for (const z of [...far.houses].sort((p, q) => q[1] - p[1])) { const u = R * 0.072 * shrink(z); if (!inTheWay(z, u)) house(ctx, c, m + z[0] * R, m - z[1] * R, u); }   // signs, as on any map: drawn larger than life
  ctx.strokeStyle = c.ink; ctx.lineWidth = c.line; ctx.beginPath(); ctx.arc(m, m, R, 0, TAU); ctx.stroke();
  if (sheets.size > 5) sheets.clear(); sheets.set(key, cv); return cv;
}


// The town, worked out once per page: as signs on the map, and as things to walk past.
let far, near;
export function theTown() {
  if (!far) {
    const T = town(5.8), slid = (L) => L.map((z) => to(HOME, z)), N = town(5);
    far = { houses: slid(T.houses) };
    near = { houses: N.houses, trees: [...N.trees, ...scatter([0.17, 0.06], N.tiles.slice(0, 260), 4.4)].filter((_, i) => i % 2) };
  }
  return { far, near };
}
export function drawMap(ctx, c, { x, y, R }, dpr, clear) { const S = 2 * R + 4; ctx.drawImage(map(c, { R }, theTown().far, dpr, clear), x - S / 2, y - S / 2, S, S); }

// What the walker w sees over a shoulder, facing `way`: a plain with no end. roads: [{ L, R, planks, fill, line }], as
// places in the whole disk; more: other people and things, [{ z (as the walker sees it), high, draw(x, y, tall) }].
export function drawGround(ctx, c, V, { w, way, dance = null, eye: E = EYE, roads = [], more = [], ruler = true }) {
  const near = theTown().near, stride = w.units / 0.13;
  ctx.save(); ctx.beginPath(); ctx.rect(V.x, V.y, V.w, V.h); ctx.clip();
  const eye = { ...E, way }, level = V.sky + horizon(0, eye) * V.F, at = (s) => [V.cx + s.x * V.F, level - s.y * V.F];
  const line = Array.from({ length: 25 }, (_, i) => { const x = (i / 24 - 0.5) * V.w / V.F; return at({ x, y: horizon(x, eye) }); });
  ctx.strokeStyle = c.ghost; ctx.lineWidth = c.line * 0.5; ctx.beginPath(); line.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...p)); ctx.stroke();
  for (const r of roads) {
    const see = (p) => sight(seen(w.disk, p), 0, eye), Ls = r.L.map(see), Rs = r.R.map(see); ctx.fillStyle = r.fill; ctx.beginPath();
    for (let i = 1; i < Ls.length; i++) { const q = [Ls[i - 1], Rs[i - 1], Rs[i], Ls[i]]; if (q.some((s) => !(s.far > 0.04))) continue; q.map(at).forEach((p, k) => ctx[k ? 'lineTo' : 'moveTo'](...p)); ctx.closePath(); }
    ctx.fill(); ctx.strokeStyle = r.line; ctx.lineWidth = 1;
    ctx.beginPath(); for (const [l, q] of r.planks) { const a = see(l), b = see(q); if (a.far > 0.06 && b.far > 0.06 && Math.abs(at(a)[1] - level + horizon(a.x, eye) * V.F) > 1.2) { ctx.moveTo(...at(a)); ctx.lineTo(...at(b)); } } ctx.stroke();
  }
  const pale = blend(c.ghost, c.paper, 0.45), items = [], add = (z, kind, high) => { const s = sight(z, 0, eye); if (s.far < 0.1) return; const [x, y] = at(s), tall = (sight(z, high, eye).y - s.y) * V.F; if (tall < 0.5 || x < V.x - tall * 2 || x > V.x + V.w + tall * 2) return; items.push({ x, y, tall, kind, far: s.far }); };
  for (const z of near.trees) add(seen(w.tile, z), 'tree', TREE);
  for (const z of near.houses) add(seen(w.tile, z), 'house', HOUSE);
  for (const z of w.trail) add(z, 'print', 0.013);
  for (const m of more) { const s = sight(m.z, 0, eye); if (s.far > 0.1) { const [x, y] = at(s); items.push({ x, y, tall: (sight(m.z, m.high, eye).y - s.y) * V.F, kind: 'more', far: s.far, draw: m.draw }); } }
  add([0, 0], 'her', TALL);
  items.sort((p, q) => q.far - p.far);
  const hers = Math.sinh(E.behind);
  for (const { x, y, tall, kind, far: f, draw } of items) {
    // nothing comes between her and us: a house or a tree fades out as she passes it
    ctx.globalAlpha = kind === 'her' || kind === 'more' ? 1 : clamp((f - 0.1) / 0.1) * clamp(tall / 2.2) * (kind === 'print' ? 1 : clamp((f - hers) / 0.12));
    if (kind === 'more') draw(x, y, tall); else if (kind === 'house') house(ctx, c, x, y, tall / 2); else if (kind === 'tree') tree(ctx, c, x, y, tall / 2, pale);
    else if (kind === 'print') { ctx.fillStyle = alpha(c.accent, 0.55); ctx.beginPath(); ctx.ellipse(x, y, tall * 0.42, tall * 0.18, 0, 0, TAU); ctx.fill(); }
    else if (!ruler) person(ctx, c, x, y, tall / 10.5, stride, dance);
    else {   // she, and beside her on the ground the ruler, one step long
      const spot = (f, d) => at(sight([Math.cos(way) * f / 2 + Math.sin(way) * d / 2, Math.sin(way) * f / 2 - Math.cos(way) * d / 2], 0, eye)), [x0, y0] = spot(0, 0.022), [x1, y1] = spot(RULER, 0.022), t = tall * 0.08;
      ctx.strokeStyle = c.ink; ctx.lineWidth = c.line * 1.3; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.moveTo(x1 - t * 0.8, y1); ctx.lineTo(x1 + t * 0.8, y1); ctx.moveTo(x0 - t, y0); ctx.lineTo(x0 + t, y0); ctx.stroke();
      person(ctx, c, x, y, tall / 10.5, stride, dance);
    }
  }
  ctx.globalAlpha = 1; ctx.restore();
  return { at: (z, high = 0) => at(sight(z, high, eye)), sees: (z) => sight(z, 0, eye) };
}
