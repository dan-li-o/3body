// One Ship: drawing, for the margin. Canvas 2D, CSS pixels.
import { polar, street, keeper } from './model.js';
const TAU = 2 * Math.PI;
export const RATIO = { synced: 1.7, overlaid: 1.04 };   // height : width

export function layout(w, overlaid) {
  const U = w / 6.1, ph = overlaid ? w * 0.84 : w * 0.7, line = w * 0.18;
  const box = (top) => ({ top, h: ph, x: w / 2, y: top + ph / 2 });
  return { w, U, X: 2.75, Y: ph / 2 / U - (overlaid ? 0.6 : 0.28), boxes: overlaid ? [box(0)] : [box(0), box(ph + line)], fs: Math.max(13, w / 15.5), big: w / 12.2, line };
}
function lighthouse(ctx, c, x, y, s) {
  const p = (pts, f) => { ctx.beginPath(); pts.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](x + a * s, y + b * s)); ctx.closePath(); ctx.fillStyle = f; ctx.fill(); };
  p([[-4.5, 4], [-2.6, -9], [2.6, -9], [4.5, 4]], c.ink); p([[-2.4, -14], [2.4, -14], [2.4, -10.4], [-2.4, -10.4]], c.accent); p([[-3.6, -14.6], [0, -18], [3.6, -14.6]], c.ink);
}
export function draw(ctx, c, G, ship, { overlaid = false, hint = '', moved = false, words }) {
  const { U, w } = G, [sx, sy] = ship, { r, deg } = polar(ship), a = deg * Math.PI / 180, s = w / 224;
  const italic = (px) => { ctx.font = `italic ${px}px "EB Garamond", serif`; };
  const label = (t, x, y, col, align = 'center') => {
    italic(G.big); ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.strokeStyle = c.paper; ctx.lineWidth = 5; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y);
  };
  const seg = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  G.boxes.forEach((B, k) => {
    const grid = overlaid || k === 0, rings = overlaid || k === 1, px = B.x + sx * U, py = B.y - sy * U;
    ctx.save(); ctx.beginPath(); ctx.rect(0, B.top, w, B.h); ctx.clip(); ctx.strokeStyle = c.rule; ctx.lineWidth = 1.1;
    if (grid) { for (let i = -3; i <= 3; i++) seg(B.x + i * U, B.top, B.x + i * U, B.top + B.h); for (let j = -3; j <= 3; j++) seg(0, B.y + j * U, w, B.y + j * U); }
    if (rings) {
      for (let i = 1; i <= 4; i++) { ctx.beginPath(); ctx.arc(B.x, B.y, i * U, 0, TAU); ctx.stroke(); }
      if (!overlaid) for (let i = 0; i < 8; i++) seg(B.x, B.y, B.x + 9 * U * Math.cos(i * Math.PI / 4), B.y + 9 * U * Math.sin(i * Math.PI / 4));
    }
    ctx.restore();
    ctx.strokeStyle = c.ink; ctx.lineWidth = c.line; ctx.lineCap = 'round';
    const q = Math.min(20 * s, r * U * 0.6);
    if (grid) { seg(B.x, B.y, px, B.y); seg(px, B.y, px, py); }
    if (rings) { seg(B.x, B.y, px, py); if (!overlaid) seg(B.x, B.y, B.x + 28 * s, B.y); ctx.beginPath(); ctx.arc(B.x, B.y, q, 0, -a, true); ctx.stroke(); }
    lighthouse(ctx, c, B.x, B.y, s * 0.95);
    if (grid) {
      if (Math.abs(sx) > 0.15) label('x', (B.x + px) / 2, B.y + (sy >= 0 ? 12 : -12) * s, c.ink);
      if (Math.abs(sy) > 0.15) label('y', px + (sx >= 0 ? 11 : -11) * s, (B.y + py) / 2, c.ink);
    }
    if (rings) {
      const m = overlaid ? 0.55 : 0.62, side = overlaid && sx * sy < 0 ? -1 : 1;   // r sits on the open side of its line
      label('r', B.x + (sx * m) * U - Math.sin(a) * 11 * s * side, B.y - (sy * m) * U - Math.cos(a) * 11 * s * side, c.ink);
      label('θ', B.x + (q + 11 * s) * Math.cos(a / 2), B.y - (q + 11 * s) * Math.sin(a / 2), c.ink);
    }
    ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(px, py, c.bob * 0.95, 0, TAU); ctx.fill();
    // the ship's address, on whichever side has room
    const name = overlaid ? '(x, y) or (r, θ)' : grid ? '(x, y)' : '(r, θ)'; italic(G.big);
    const tw = ctx.measureText(name).width, right = overlaid ? px + tw / 2 + 4 < w : px + 11 * s + tw < w - 2;
    const inside = (y) => Math.max(B.top + 11 * s, Math.min(B.top + B.h - 11 * s, y));
    if (overlaid) label(name, Math.max(tw / 2 + 2, Math.min(w - tw / 2 - 2, px)), py + (sy >= 0 ? -15 : 15) * s, c.accent);
    else label(name, px + (right ? 11 : -11) * s, inside(py + (sy >= 0 ? -9 : 9) * s), c.accent, right ? 'left' : 'right');
    if (hint && k === 0) { italic(G.fs); ctx.fillStyle = c.accent; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(hint, w - 2, B.top + B.h - 10); }
    // underneath: what the two numbers say
    italic(G.fs); ctx.fillStyle = c.grey; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const y = B.top + B.h + G.line * 0.36;
    if (overlaid) { ctx.fillText(moved ? street(ship) : words.street, w / 2, y); ctx.fillText(moved ? keeper(ship) : words.keeper, w / 2, y + G.fs * 1.3); }
    else ctx.fillText(moved ? (grid ? street(ship) : keeper(ship)) : grid ? words.street : words.keeper, w / 2, y);
  });
}
