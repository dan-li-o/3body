// Many Parallels: drawing, for the margin. Canvas 2D, CSS pixels. Above, a flat page (no edge); below, Diskoland.
import { back, through, along, grid } from '../engines/disko.js';
import { POINT, LINE, missesFlat, missesThere, HALF, meetsFlat, meetsThere } from './model.js';
const TAU = 2 * Math.PI, REACH = Math.tanh(0.62);   // how far along the line its handle sits, in Diskoland
// The shade: everywhere a line that never meets the black one can go. Two wedges, edged by the two limiting lines and the rim.
const SHADE = [1, -1].map((s) => {
  const arm = (t) => { const L = along(POINT, t, 128), m = L.length >> 1; return s > 0 ? L.slice(m) : L.slice(0, m + 1).reverse(); };
  const rim = Array.from({ length: 31 }, (_, i) => arm(-HALF + 2 * HALF * i / 30).at(-1));
  return [...arm(-HALF), ...rim, ...arm(HALF).reverse()];
});
const THEIRS = grid(...LINE).map(([p, q]) => through(p, q, 64));
export const RATIO = 1.52;
export function layout(w) {
  const fs = Math.max(13, w / 15.5), cap = w * 0.2, H = w * 0.36, R = w * 0.37;
  return { w, fs, R, page: { top: fs * 1.4, h: H, x: w / 2, y: fs * 1.4 + H * 0.36, high: H * 0.42, arm: w * 0.2 }, disk: { x: w / 2, y: fs * 1.4 + H + cap + R } };
}
// (when the line is steep the handle slides in, so that it never leaves the page)
export const handles = (G, a) => { const arm = Math.min(G.page.arm, G.page.h * 0.3 / Math.max(0.01, Math.sin(a)), G.page.h * 0.58 / Math.max(0.01, -Math.sin(a))); const z = back(POINT, [Math.cos(a) * REACH, Math.sin(a) * REACH]); return [[G.page.x + Math.cos(a) * arm, G.page.y - Math.sin(a) * arm], [G.disk.x + z[0] * G.R, G.disk.y - z[1] * G.R]]; };
// a: the turn; found: the flat page's one parallel has been found (it stays, faintly); shade: show every turn that works in Diskoland
export function draw(ctx, c, G, { a, found = false, shade = false, hint = '', words }) {
  const { page: P, disk: D, R, w } = G, say = (t, x, y, col, al = 'center') => { ctx.font = `italic ${G.fs}px "EB Garamond", serif`; ctx.textBaseline = 'middle'; ctx.textAlign = al; ctx.fillStyle = col; ctx.fillText(t, x, y); };
  const dot = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }, stroke = (col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); };
  const [h0, h1] = handles(G, a), freeA = missesFlat(a), freeB = missesThere(a);
  // ----- a flat page: the lines run off it on both sides
  ctx.save(); ctx.beginPath(); ctx.rect(0, P.top, w, P.h); ctx.clip();
  const flat = (t, col, lw) => { const l = 2 * w; ctx.beginPath(); ctx.moveTo(P.x - Math.cos(t) * l, P.y + Math.sin(t) * l); ctx.lineTo(P.x + Math.cos(t) * l, P.y - Math.sin(t) * l); stroke(col, lw); };
  const s = P.high; ctx.beginPath(); for (let i = -9; i <= 9; i++) { ctx.moveTo(P.x + (i + 0.5) * s, P.top); ctx.lineTo(P.x + (i + 0.5) * s, P.top + P.h); ctx.moveTo(0, P.y + (i + 1) * s); ctx.lineTo(w, P.y + (i + 1) * s); } stroke(c.rule, c.line * 0.55);   // the grid: four square corners at every crossing
  if (found) { ctx.globalAlpha = 0.45; flat(0, c.accent, c.line * 0.7); ctx.globalAlpha = 1; }
  flat(a, freeA ? c.accent : c.grey, c.line * (freeA ? 1.6 : 1.1)); ctx.beginPath(); ctx.moveTo(0, P.y + P.high); ctx.lineTo(w, P.y + P.high); stroke(c.ink, c.line * 1.4);
  const x = meetsFlat(a, P.high), on = x !== null && Math.abs(x) < w / 2 - 3; if (on) dot(P.x + x, P.y + P.high, c.bob * 0.62, c.ink);
  ctx.restore();
  // ----- Diskoland: the same turn, with their straight lines
  const path = (L) => { ctx.beginPath(); L.forEach((z, i) => ctx[i ? 'lineTo' : 'moveTo'](D.x + z[0] * R, D.y - z[1] * R)); };
  if (shade) { ctx.fillStyle = c.accent; ctx.globalAlpha = 0.17; for (const L of SHADE) { path(L); ctx.fill(); } ctx.globalAlpha = 1; }
  for (const L of THEIRS) { path(L); stroke(c.rule, c.line * 0.55); }
  path(along(POINT, a)); stroke(freeB ? c.accent : c.grey, c.line * (freeB ? 1.6 : 1.1)); path(through(...LINE)); stroke(c.ink, c.line * 1.4);
  ctx.beginPath(); ctx.arc(D.x, D.y, R, 0, TAU); stroke(c.grey, c.line * 0.8);
  const z = meetsThere(a); if (z) dot(D.x + z[0] * R, D.y - z[1] * R, c.bob * 0.62, c.ink);
  // ----- the point the line turns about, the handle, the words
  for (const [px, py, h] of [[P.x, P.y, h0], [D.x + POINT[0] * R, D.y - POINT[1] * R, h1]]) { dot(px, py, c.bob * 0.62, c.ink); dot(...h, c.bob * 0.95, c.accent); }
  say(words.page, 0, G.fs * 0.6, c.grey, 'left'); if (hint) say(hint, w, G.fs * 0.6, c.accent, 'right');
  say(freeA ? words.never : on ? words.meets : words.off, w / 2, P.top + P.h + G.fs * 0.8, freeA ? c.accent : c.grey);
  say(words.there, 0, D.y - R - G.fs * 0.25, c.grey, 'left'); say(freeB ? (shade ? words.nor : words.never) : words.meets, w / 2, D.y + R + G.fs * 0.9, freeB ? c.accent : c.grey);
}
