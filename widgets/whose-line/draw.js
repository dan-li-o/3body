// Whose Straight Line?: drawing. Canvas 2D, CSS pixels.
import { shrink, ours, theirs, ticks, angles, through, fan, along } from '../engines/disko.js';
const TAU = 2 * Math.PI, N = 48;
const alpha = (hex, a) => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
export const layout = (w, h) => { const R = Math.min(w / 2 - 8, h / 2 - 8); return { w, h, R, x: w / 2, y: h / 2, fs: Math.max(14, Math.min(17, w / 40)) }; };
const blend = (A, B, t) => A.map((p, i) => [p[0] + (B[i][0] - p[0]) * t, p[1] + (B[i][1] - p[1]) * t]);

// t: 0 = our ruler, 1 = theirs (in between while the lines swing over)
export function drawDisk(ctx, c, G, { P, t, mode, held = -1, hint = '' }) {
  const at = (z) => [G.x + z[0] * G.R, G.y - z[1] * G.R], whose = t > 0.5 ? 'theirs' : 'ours', still = t === 0 || t === 1;
  const path = (L) => { ctx.beginPath(); L.forEach((z, i) => ctx[i ? 'lineTo' : 'moveTo'](...at(z))); };
  const line = (L, col, w, dash = []) => { path(L); ctx.setLineDash(dash); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); ctx.setLineDash([]); };
  const rulers = (L, col) => { for (const { p, u } of ticks(L, whose)) { const k = whose === 'theirs' ? shrink(p) : 1, s = Math.max(1.6, 5 * k), [x, y] = at(p); if (whose === 'theirs' && k * G.R / 8 < 2.2) continue; ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.7, c.line * 0.7 * Math.min(1, k * 1.6)); ctx.beginPath(); ctx.moveTo(x - u[1] * s, y - u[0] * s); ctx.lineTo(x + u[1] * s, y + u[0] * s); ctx.stroke(); } };
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  const g = ctx.createRadialGradient(G.x, G.y, 0, G.x, G.y, G.R); g.addColorStop(0, alpha(c.accent, 0.12)); g.addColorStop(0.8, alpha(c.accent, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(G.x, G.y, G.R, 0, TAU); ctx.fill();
  ctx.strokeStyle = c.ink; ctx.lineWidth = c.line; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(G.x, G.y, G.R - c.line / 2, 0, TAU); ctx.clip();
  let names = [];
  if (mode === 'triangle') {
    const sides = [0, 1, 2].map((i) => [ours(P[i], P[(i + 1) % 3], N), theirs(P[i], P[(i + 1) % 3], N)]), now = sides.map(([a, b]) => blend(a, b, t));
    path(now.flat()); ctx.closePath(); ctx.fillStyle = alpha(c.accent, 0.13); ctx.fill();
    sides.forEach(([a, b], i) => { line(whose === 'ours' ? b : a, c.ghost, c.line * 0.8, [4, 5]); line(now[i], c.ink, c.line * 1.4); if (still) rulers(now[i], c.ink); });
    if (still) names = angles(P, whose).map((a) => `${Math.round(a)}°`);
  } else {
    const [a, b, p] = P, chord = (p, u) => { const m = p[0] * u[0] + p[1] * u[1], q = Math.sqrt(Math.max(0, m * m + shrink(p))); return [-m - q, -m + q].map((s) => [p[0] + u[0] * s, p[1] + u[1] * s]); };
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], full = (p) => { const [e, f] = chord(p, u); return ours(e, f, 96); };
    const [f0, f1] = fan(p, a, b), K = 7, mid = along(p, (f0 + f1) / 2);
    if (t > 0) {
      ctx.globalAlpha = t; const A = along(p, f0), B = along(p, f1), h = 48;   // the two halves of the fan, shaded
      const rim = Array.from({ length: 25 }, (_, i) => along(p, f0 + (f1 - f0) * i / 24, 2));
      for (const [q, r, k] of [[A.slice(0, h + 1).reverse(), B.slice(0, h + 1), 0], [A.slice(h), B.slice(h).reverse(), 2]]) { path([...q, ...rim.map((l) => l[k]), ...r]); ctx.closePath(); ctx.fillStyle = alpha(c.accent, 0.1); ctx.fill(); }
      for (let i = 0; i < K; i++) line(along(p, f0 + (f1 - f0) * (i + 0.5) / K), c.accent, c.line * 0.9);
      ctx.globalAlpha = 1;
    }
    if (t < 1) { const L = full(p), M = Math.hypot(L[0][0] - mid[0][0], L[0][1] - mid[0][1]) < Math.hypot(L[0][0] - mid[96][0], L[0][1] - mid[96][1]) ? mid : [...mid].reverse(); line(blend(L, M, t), c.accent, c.line * 1.3); }
    line(blend(full(a), through(a, b), t), c.ink, c.line * 1.5);
  }
  ctx.restore();
  // the points, and the angles beside them
  const V = P.map(at), m = [0, 1].map((k) => (V[0][k] + V[1][k] + V[2][k]) / 3);
  V.forEach(([x, y], k) => {
    const other = mode === 'parallels' && k < 2; ctx.fillStyle = other ? c.ink : c.accent; ctx.beginPath(); ctx.arc(x, y, c.bob * (held === k ? 1.35 : 1.1), 0, TAU); ctx.fill();
    if (!names[k]) return; const d = Math.hypot(x - m[0], y - m[1]) || 1, X = Math.max(16, Math.min(G.w - 16, x + (x - m[0]) / d * 23)), Y = Math.max(12, Math.min(G.h - 12, y + (y - m[1]) / d * 20));
    ctx.font = '600 14.5px "Source Sans 3", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = c.paper; ctx.lineWidth = 4; ctx.strokeText(names[k], X, Y); ctx.fillStyle = c.ink; ctx.fillText(names[k], X, Y);
  });
  if (hint) { ctx.font = `italic ${G.fs + 1}px "EB Garamond", serif`; ctx.fillStyle = c.accent; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(hint, 0, G.h - 10); }
  ctx.restore();
}
