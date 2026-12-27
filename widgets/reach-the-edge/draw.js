// Reach the Edge: drawing. The disk and the plain themselves are in ../diskoland/scene.js.
import { shrink, outside, RULER } from '../engines/disko.js';
import { TAU, alpha, italic, sans, TALL, person, drawMap, drawGround } from '../diskoland/scene.js';

export function layout(w, h) {
  const fs = Math.max(14, Math.min(17, w / 40));
  if (w > h) { const R = Math.min(w * 0.23, h / 2 - fs * 1.8), x0 = 2 * R + 34, y0 = fs * 1.7, W = w - x0; return { w, h, fs, R, disk: { x: R + 3, y: h / 2 }, view: { x: x0, y: y0, w: W, h: h - 2 * y0, F: W, cx: x0 + W / 2, sky: y0 + (h - 2 * y0) * 0.26 } }; }
  const R = Math.min(w / 2 - 6, h * 0.28), top = 2 * R + 14, H = h - top; return { w, h, fs, R, side: true, disk: { x: w / 2, y: R + 4 }, view: { x: 0, y: top, w, h: H, F: w, cx: w / 2, sky: top + H * 0.26 } };
}
// How far, by our ruler: as many nines as it takes to be true.
export function share(gap) { const left = gap * 100; if (left >= 1) return `${(100 - left).toFixed(0)}%`; const n = Math.ceil(-Math.log10(left)); return n > 11 ? '99.99999999999…%' : `${(Math.floor((100 - left) * 10 ** n) / 10 ** n).toFixed(n)}%`; }

export function drawScene(ctx, c, G, { w, way, hint, words, dance = null, dpr = 1 }) {
  const o = outside(w), { R, disk: A, view: V } = G, stride = w.units / 0.13;
  ctx.save();
  // ----- from outside
  drawMap(ctx, c, { ...A, R }, dpr);
  ctx.fillStyle = alpha(c.accent, 0.6); for (const z of w.path ?? []) { ctx.beginPath(); ctx.arc(A.x + z[0] * R, A.y - z[1] * R, Math.max(0.5, 1.7 * shrink(z)), 0, TAU); ctx.fill(); }
  person(ctx, c, A.x + o.at[0] * R, A.y - o.at[1] * R, R * 0.022 * o.size, stride, dance);
  // ----- what she sees
  const seenAt = drawGround(ctx, c, V, { w, way, dance });
  // ----- words: whose picture it is, and what each ruler says
  const steps = Math.floor(w.units / RULER + 1e-6), P = words.way.replace('{p}', share(o.gap)), Q = words.steps.replace('{n}', steps); ctx.textBaseline = 'middle'; ctx.fillStyle = c.grey;
  const put = (t, x, y, face, align) => { face(ctx, G.fs); ctx.textAlign = align; ctx.fillText(t, x, y); };
  if (G.side) { put(words.outside, 0, 10, italic, 'left'); put(P, G.w, A.y + R - 6, sans, 'right'); put(words.beside, 0, V.y + 10, italic, 'left'); put(Q, G.w, V.y + 10, sans, 'right'); }
  else { const top = A.y - R - G.fs * 0.9, low = A.y + R + G.fs; put(words.outside, 0, top, italic, 'left'); put(P, A.x, low, sans, 'center'); put(words.beside, V.x, top, italic, 'left'); put(Q, V.x + V.w, top, sans, 'right'); }
  if (hint) { italic(ctx, G.fs + 1); ctx.fillStyle = c.accent; ctx.textAlign = 'left'; const [x, y] = seenAt.at([0, 0], TALL / 2); ctx.strokeStyle = c.paper; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeText(hint, x + 24, y); ctx.fillText(hint, x + 24, y); }
  ctx.restore();
}
