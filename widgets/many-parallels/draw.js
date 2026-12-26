// Many Parallels: drawing, for the margin. Canvas 2D, CSS pixels. Above, our ruler; below, theirs.
import { shrink, ours, through, fan, along } from '../engines/disko.js';
const TAU = 2 * Math.PI;
const alpha = (hex, a) => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
export const RATIO = 1.77, LINE = [[-0.55, -0.4], [0.55, -0.4]], START = [0.08, 0.2];
export function layout(w) { const R = w * 0.375, cap = w * 0.11, d = 2 * R + cap; return { w, R, fs: Math.max(13, w / 15.5), cap, disks: [{ x: w / 2, y: R + 2 }, { x: w / 2, y: R + 2 + d + 4 }] }; }
export function draw(ctx, c, G, p, { hint = '', words }) {
  const [a, b] = LINE, u = [1, 0], chord = (q) => { const m = q[0] * u[0] + q[1] * u[1], s = Math.sqrt(Math.max(0, m * m + shrink(q))); return ours([q[0] + u[0] * (-m - s), q[1] + u[1] * (-m - s)], [q[0] + u[0] * (-m + s), q[1] + u[1] * (-m + s)], 2); };
  G.disks.forEach((D, k) => {
    const path = (L) => L.forEach((z, i) => ctx[i ? 'lineTo' : 'moveTo'](D.x + z[0] * G.R, D.y - z[1] * G.R)), line = (L, col, w) => { ctx.beginPath(); path(L); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
    ctx.save(); ctx.beginPath(); ctx.arc(D.x, D.y, G.R, 0, TAU); ctx.clip();
    if (k) {
      const [f0, f1] = fan(p, a, b), A = along(p, f0), B = along(p, f1), rim = Array.from({ length: 25 }, (_, i) => along(p, f0 + (f1 - f0) * i / 24, 2)); ctx.fillStyle = alpha(c.accent, 0.11);
      for (const [q, r, e] of [[A.slice(0, 49).reverse(), B.slice(0, 49), 0], [A.slice(48), B.slice(48).reverse(), 2]]) { ctx.beginPath(); path([...q, ...rim.map((l) => l[e]), ...r]); ctx.closePath(); ctx.fill(); }
      for (let i = 0; i < 7; i++) line(along(p, f0 + (f1 - f0) * (i + 0.5) / 7), c.accent, c.line * 0.75); line(through(a, b), c.ink, c.line * 1.3);
    } else { line(chord(p), c.accent, c.line * 1.1); line(chord(a), c.ink, c.line * 1.3); }
    ctx.restore(); ctx.strokeStyle = c.grey; ctx.lineWidth = c.line * 0.8; ctx.beginPath(); ctx.arc(D.x, D.y, G.R, 0, TAU); ctx.stroke();
    ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(D.x + p[0] * G.R, D.y - p[1] * G.R, c.bob * 0.9, 0, TAU); ctx.fill();
    ctx.font = `italic ${G.fs}px "EB Garamond", serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillStyle = c.grey; ctx.fillText(k ? words.theirs : words.ours, D.x, D.y + G.R + G.cap * 0.55);
    if (hint && !k) { ctx.fillStyle = c.accent; ctx.textAlign = 'right'; ctx.fillText(hint, G.w, D.y - G.R + 8); }
  });
}
