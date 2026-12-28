// One Top, One Mirror (margin figure): drawing, shared by the widget and its poster. Canvas 2D, CSS px.
// A nucleus is a ball with a ring round it, as in Wu's Cobalt; the ring's far side passes behind the ball.
import { ring, project, phaseAt, exit } from './model.js';
import { name, hint, SERIF } from '../core/labels.js';
export const RATIO = 0.86;
export const layout = (w) => { const h = w * RATIO, r = w * 0.078; return { w, h, r, mid: w / 2, y: h * 0.49, x: [w * 0.24, w * 0.76], reach: h * 0.27, fs: Math.max(12.5, w * 0.054) }; };

function top(ctx, c, G, x, turn, hand, t) {
  const { r, y } = G, R = r * 1.85, lw = c.line, at = (p) => { const q = project(ring(p, turn)); return { x: x + q.x * R, y: y + q.y * R, near: q.near }; };
  const arc = (near) => { ctx.beginPath(); let pen = false; for (let i = 0; i <= 90; i++) { const q = at(i / 90 * 2 * Math.PI); if ((q.near > 0) === near) { ctx[pen ? 'lineTo' : 'moveTo'](q.x, q.y); pen = true; } else pen = false; } ctx.stroke(); };
  const p = phaseAt(t, hand) + (hand < 0 ? Math.PI : 0), head = () => {
    const a = at(p), b = at(p - hand * 0.12), g = Math.atan2(b.y - a.y, b.x - a.x), q = Math.max(4.5, r * 0.55);
    ctx.fillStyle = c.ink; ctx.beginPath(); for (const [d, s] of [[0, 1], [2.45, 0.9], [-2.45, 0.9]]) ctx.lineTo(a.x + Math.cos(g + d) * q * s, a.y + Math.sin(g + d) * q * s); ctx.closePath(); ctx.fill();
  }, near = at(p).near > 0;
  ctx.lineCap = 'round'; ctx.lineWidth = lw;
  // the electrons: a steady stream out of the favored end
  const u = project(exit(turn)), len = Math.hypot(u.x, u.y) || 1, ux = u.x / len, uy = u.y / len;
  for (let k = 0; k < 2; k++) {
    const s = ((t * 0.5 + k / 2) % 1), d = r * 1.3 + s * G.reach, a = Math.min(1, 4 * (1 - s)) * Math.min(1, 5 * s);
    ctx.globalAlpha = a; ctx.strokeStyle = ctx.fillStyle = c.accent; const ex = x + ux * d, ey = y + uy * d;
    ctx.beginPath(); ctx.moveTo(ex - ux * Math.min(d - r, r * 0.8), ey - uy * Math.min(d - r, r * 0.8)); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.beginPath(); ctx.arc(ex, ey, 2.8, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = c.ghost; arc(false); if (!near) head();
  ctx.fillStyle = c.paper; ctx.strokeStyle = c.ink; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
  arc(true); if (near) head();
}
// o: { t, turn (of the image, radians), hint, words: { here, there, line } }
export function draw(ctx, c, G, o) {
  name(ctx, c, o.words.here, 0, 2, { px: G.fs }); name(ctx, c, o.words.there, G.mid + 8, 2, { px: G.fs });
  ctx.strokeStyle = c.grey; ctx.lineWidth = c.line; ctx.beginPath(); ctx.moveTo(G.mid, 2); ctx.lineTo(G.mid, G.h - G.fs * 2); ctx.stroke();
  top(ctx, c, G, G.x[0], 0, 1, o.t); top(ctx, c, G, G.x[1], o.turn, -1, o.t);
  if (o.hint) hint(ctx, c, o.hint, G.w, G.h - G.fs * 0.6, { px: G.fs + 1 });
  else { ctx.font = `italic ${G.fs}px ${SERIF}`; ctx.fillStyle = c.grey; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(o.words.line, G.w, G.h - G.fs * 0.6); }
}
