// Drawing for The Pressure Gauge (margin figure), shared by the widget and its poster.
// A box of gas; its right wall is the accent piston, held by a spring. The shade is where the piston
// has been in the last few seconds: wide for a few molecules, a sliver for thousands.
import { SHADE, live } from '../core/labels.js';
export const RATIO = 0.56;

// s: { g (the simulated molecules), N, f, range: [lo, hi], words: { molecules } }
export function drawGauge(ctx, c, w, h, s) {
  const top = 24, bot = h - 4, left = 1, wall = w * 0.42, V = (f) => wall + f * w * 0.4, post = w - 2, pp = V(s.f);
  const [a, b] = s.range.map(V);
  ctx.save(); ctx.fillStyle = c.accent; ctx.globalAlpha = SHADE; ctx.fillRect(a, top, Math.max(0, b - a), bot - top); ctx.restore();
  ctx.lineCap = 'round'; ctx.strokeStyle = c.grey; ctx.lineWidth = c.line; ctx.beginPath();
  ctx.moveTo(V(1) + 3, top); ctx.lineTo(left, top); ctx.lineTo(left, bot); ctx.lineTo(V(1) + 3, bot); ctx.stroke();
  const g = s.g, sx = (pp - left - 5) / g.x0, sy = (bot - top - 6) / g.H, r = g.n > 100 ? 1.1 : 2.4;
  ctx.fillStyle = c.ink;
  for (let i = 0; i < g.n; i++) { ctx.beginPath(); ctx.arc(left + 3 + Math.min(g.x[i], g.x0) * sx, bot - 3 - g.y[i] * sy, r, 0, 7); ctx.fill(); }
  const mid = (top + bot) / 2, n = 10, amp = 5; ctx.strokeStyle = c.grey; ctx.lineWidth = 1.25; ctx.beginPath(); ctx.moveTo(pp, mid);
  for (let i = 1; i <= n; i++) ctx.lineTo(pp + (post - pp) * i / (n + 1), mid + (i % 2 ? -amp : amp));
  ctx.lineTo(post, mid); ctx.moveTo(post, mid - 16); ctx.lineTo(post, mid + 16); ctx.stroke();
  ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(pp, top + 2); ctx.lineTo(pp, bot - 2); ctx.stroke();
  live(ctx, c, `${s.N.toLocaleString('en')} ${s.words.molecules}`, w, 2);
}
