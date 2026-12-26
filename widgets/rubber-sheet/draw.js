// The Rubber Sheet: drawing. Canvas 2D, CSS pixels. Above, the sum on a scale; below, the sheet.
import { EDGE, place, kind } from '../engines/sheet.js';
const TAU = 2 * Math.PI, RINGS = 12, SPOKES = 48;
const rgb = (hex) => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const alpha = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`;
const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join(',')})`; };
const italic = (ctx, px) => { ctx.font = `italic ${px}px "EB Garamond", serif`; };
const sans = (ctx, px, w = 400) => { ctx.font = `${w} ${px}px "Source Sans 3", system-ui, sans-serif`; };

export function layout(w, h) {
  const top = Math.round(Math.max(88, h * 0.26)), gh = h - top;
  return { w, h, top, gh, cx: w / 2, cy: top + gh / 2, U: Math.min(gh / 2.55, w / 3.5), fs: Math.max(14, Math.min(17, w / 40)) };
}
// The sum of the angles, on a line from 0 to 540 (no triangle can have more).
export function drawScale(ctx, c, G, sum, words) {
  const x0 = 12, x1 = G.w - 16, y = G.top * 0.68, at = (d) => x0 + (x1 - x0) * d / 540;
  ctx.save(); italic(ctx, G.fs); ctx.fillStyle = c.grey; ctx.textBaseline = 'top'; ctx.fillText(words.sum, 0, 2);
  ctx.strokeStyle = c.rule; ctx.lineWidth = c.line; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  sans(ctx, 12.5); ctx.textAlign = 'center';
  for (const d of [0, 180, 360, 540]) {
    const on = d === 180; ctx.strokeStyle = on ? c.ink : c.ghost; ctx.lineWidth = c.line; ctx.beginPath(); ctx.moveTo(at(d), y - (on ? 9 : 5)); ctx.lineTo(at(d), y + (on ? 9 : 5)); ctx.stroke();
    ctx.fillStyle = on ? c.ink : c.grey; ctx.fillText(`${d}°`, at(d), y + 12);
  }
  ctx.strokeStyle = c.accent; ctx.lineWidth = c.line * 2; ctx.beginPath(); ctx.moveTo(at(180), y); ctx.lineTo(at(sum), y); ctx.stroke();
  ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(at(sum), y, c.bob, 0, TAU); ctx.fill();
  sans(ctx, 19, 600); ctx.textBaseline = 'alphabetic'; ctx.fillText(`${Math.round(sum)}°`, Math.max(24, at(sum)), y - 14);
  ctx.restore();
}

export function camera(G, t, yaw, el) {
  const [cy, sy, ce, se] = [Math.cos(yaw), Math.sin(yaw), Math.cos(el), Math.sin(el)];
  const flat = ([x, y, z]) => [x * cy - y * sy, (x * sy + y * cy) * se - z * ce];
  // keep the whole sheet in the picture: centre it, and step back only when it would not fit
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < SPOKES; i++) for (const r of [EDGE, EDGE / 2, 0]) { const a = i / SPOKES * TAU, [x, y] = flat(place(t, [r * Math.cos(a), r * Math.sin(a)])); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const U = Math.min(G.U, (G.gh - 44) / (y1 - y0), (G.w - 60) / (x1 - x0)), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  return {
    U, at: (p) => { const [x, y] = flat(p); return [G.cx + (x - mx) * U, G.cy - 4 + (y - my) * U]; },
    deep: ([x, y, z]) => (x * sy + y * cy) * ce + z * se,   // larger = nearer
  };
}
// The place on the sheet under a point of the screen (the nearest layer, if the sheet folds over itself).
export function pick(cam, t, [px, py]) {
  const U = cam.U;
  let best = null, cost = Infinity; const M = 60;
  const look = (u, v) => { if (Math.hypot(u, v) > EDGE) return; const p = place(t, [u, v]), [x, y] = cam.at(p), k = Math.hypot(x - px, y - py) / U - cam.deep(p) * 0.12; if (k < cost) { cost = k; best = [u, v]; } };
  for (let i = 0; i <= M; i++) for (let j = 0; j <= M; j++) look((i / M * 2 - 1) * EDGE, (j / M * 2 - 1) * EDGE);
  for (let s = EDGE / M; s > 1e-4; s *= 0.6) { const [u, v] = best; for (const [a, b] of [[s, 0], [-s, 0], [0, s], [0, -s], [s, s], [-s, -s], [s, -s], [-s, s]]) { look(u + a, v + b); } }
  return best;
}

export function drawSheet(ctx, c, G, cam, t, tri, { held = -1, hint = '', turn = '' } = {}) {
  const grid = Array.from({ length: RINGS + 1 }, (_, i) => Array.from({ length: SPOKES }, (_, j) => { const r = i / RINGS * EDGE, a = j / SPOKES * TAU; return place(t, [r * Math.cos(a), r * Math.sin(a)]); }));
  const items = [];
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SPOKES; j++) {
    const j1 = (j + 1) % SPOKES;
    const q = [grid[i][j], grid[i + 1][j], grid[i + 1][j1], grid[i][j1]], a = q[2].map((v, k) => v - q[0][k]), b = q[3].map((v, k) => v - q[1][k]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n), top = cam.deep(n) > 0;
    const light = Math.abs(n[0] * -0.4 + n[1] * 0.3 + n[2] * 0.87) / l;
    items.push({ d: q.reduce((s, p) => s + cam.deep(p), 0) / 4, q, tone: mix(c.paper, c.ink, 0.045 + 0.3 * (1 - light) + (top ? 0 : 0.1)) });
  }
  // rings and spokes printed on the rubber, and the sheet's own edge
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SPOKES; j++) {
    const p = grid[i][j], q = grid[i + 1][j], r = grid[i + 1][(j + 1) % SPOKES], put = (a, b, edge) => items.push({ d: (cam.deep(a) + cam.deep(b)) / 2 + 0.08, a, b, edge, print: true });
    if (j % 4 === 0 && (i > 1 || j % 12 === 0)) put(p, q);
    if ((i + 1) % 3 === 0) put(q, r, i === RINGS - 1);
  }
  const segs = tri.sides.flatMap((s) => s.pts.slice(1).map((p, k) => [s.pts[k], p]));
  for (const [a, b] of segs) items.push({ d: (cam.deep(a) + cam.deep(b)) / 2 + 0.13, a, b });
  items.sort((p, q) => p.d - q.d);
  ctx.save(); ctx.beginPath(); ctx.rect(0, G.top, G.w, G.gh); ctx.clip(); ctx.lineJoin = ctx.lineCap = 'round';
  const stroke = (p, q, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(...cam.at(p)); ctx.lineTo(...cam.at(q)); ctx.stroke(); };
  for (const o of items) {
    if (o.print) { stroke(o.a, o.b, o.edge ? c.grey : alpha(c.ghost, 0.8), c.line * (o.edge ? 0.8 : 0.5)); continue; }
    if (o.a) { stroke(o.a, o.b, c.ink, c.line * 1.4); continue; }
    const P = o.q.map(cam.at); ctx.beginPath(); P.forEach((p, k) => ctx[k ? 'lineTo' : 'moveTo'](...p)); ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = o.tone; ctx.lineWidth = 0.8; ctx.fill(); ctx.stroke();
  }
  // the triangle, through the sheet where it is hidden
  ctx.beginPath(); segs.forEach(([a], k) => ctx[k ? 'lineTo' : 'moveTo'](...cam.at(a))); ctx.closePath(); ctx.fillStyle = alpha(c.accent, 0.13); ctx.fill(); ctx.strokeStyle = alpha(c.ink, 0.3); ctx.lineWidth = c.line; ctx.stroke();
  const V = tri.sides.map((s) => cam.at(s.pts[0])), m = [0, 1].map((k) => (V[0][k] + V[1][k] + V[2][k]) / 3);
  V.forEach(([x, y], k) => {
    ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(x, y, c.bob * (held === k ? 1.35 : 1.1), 0, TAU); ctx.fill();
    const d = Math.hypot(x - m[0], y - m[1]) || 1, X = Math.max(18, Math.min(G.w - 18, x + (x - m[0]) / d * 24)), Y = Math.max(G.top + 12, Math.min(G.h - 10, y + (y - m[1]) / d * 20));
    sans(ctx, 14.5, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = c.paper; ctx.lineWidth = 4; const s = `${Math.round(tri.angles[k])}°`; ctx.strokeText(s, X, Y); ctx.fillStyle = c.ink; ctx.fillText(s, X, Y);
  });
  ctx.fillStyle = c.accent; italic(ctx, G.fs + 1); ctx.textBaseline = 'middle';
  if (hint) { ctx.textAlign = 'left'; ctx.fillText(hint, 0, G.h - 14); }
  if (turn) { ctx.textAlign = 'right'; ctx.fillText(turn, G.w - 2, G.h - 14); }
  ctx.restore();
}
