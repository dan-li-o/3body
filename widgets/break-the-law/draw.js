// Drawing for Try to Break the Law, shared by the widget and its poster.
// On top, the table: four grey cushion lines (no panel); one ink ball with a fading trail, as on the
// Welcome page. Felt leaves a faint permanent track; soft cushions dent where the ball lost energy.
// Below, its energy, moment by moment: motion (dark), and the warmth in the felt and the cushions
// (light) stacked on it. The accent line on top is the total: flat, unless a push comes from outside.
import { SERIF, name, hint } from '../core/labels.js';

export const TABLE = { W: 2, H: 1, R: 0.032 };
export const TRAIL_LIFE = 1.6;     // seconds a trail point takes to fade
export const BOOK_S = 12;          // seconds of record on show
export const RATIO = { wide: 0.76, phone: 0.95 };   // stage height for its width
const PAD = 6, WORDS_W = 72;

// Where everything goes on a stage of w × h (CSS px): the table fills the width, the record takes the rest.
export function layout(w, h) {
  const s = Math.max(1, (w - 2 * PAD) / TABLE.W), th = TABLE.H * s, ox = PAD, oy = PAD;
  return { s, ox, oy, th, w, h, nameY: oy + th + 18, top: oy + th + 44, bot: h - 4, x0: PAD, x1: w - WORDS_W };
}
export const toScreen = (L, x, y) => [L.ox + x * L.s, L.oy + y * L.s];
export const ballRadius = (L, c) => Math.max(c.bob, TABLE.R * L.s);

// s: { L, ball, trail [x,y,t…], clock, scars [x0,y0,x1,y1…], dents [{side,s,amt}], book [t,k,f,c…], warmF, warmC,
//      scale, showTotal, hint, aim: { tip: [x,y] (world), preview (total after the push) } | null, words }
export function drawTable(ctx, c, s) {
  const { L } = s, line = c.line;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // felt marks: permanent and faint; overlapping passes darken (friction takes the same energy per distance)
  if (s.scars.length) {
    ctx.save(); ctx.strokeStyle = c.ghost; ctx.lineWidth = line; ctx.globalAlpha = 0.35;
    for (let i = 0; i < s.scars.length; i += 4) {
      const [a, b] = toScreen(L, s.scars[i], s.scars[i + 1]), [p, q] = toScreen(L, s.scars[i + 2], s.scars[i + 3]);
      ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(p, q); ctx.stroke();
    }
    ctx.restore();
  }
  // cushions: four lines, dented where energy was lost
  ctx.strokeStyle = c.grey; ctx.lineWidth = line;
  const { W, H } = TABLE;
  cushion(ctx, L, s.dents, 'y0', W, (u, o) => [u, -o]);
  cushion(ctx, L, s.dents, 'y1', W, (u, o) => [u, H + o]);
  cushion(ctx, L, s.dents, 'x0', H, (u, o) => [-o, u]);
  cushion(ctx, L, s.dents, 'x1', H, (u, o) => [W + o, u]);
  // the fading trail
  const tr = s.trail;
  ctx.save(); ctx.strokeStyle = c.grey; ctx.lineWidth = line;
  for (let k = 3; k < tr.length; k += 3) {
    const fade = Math.max(0, 1 - (s.clock - tr[k + 2]) / TRAIL_LIFE); ctx.globalAlpha = c.trail * fade * fade;
    const [a, b] = toScreen(L, tr[k - 3], tr[k - 2]), [p, q] = toScreen(L, tr[k], tr[k + 1]);
    ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(p, q); ctx.stroke();
  }
  ctx.restore();
  // the ball, and the aiming arrow
  const [x, y] = toScreen(L, s.ball.x, s.ball.y);
  if (s.aim) { const [ex, ey] = toScreen(L, ...s.aim.tip); arrow(ctx, x, y, ex, ey, c.grey, line); }
  ctx.fillStyle = c.ink; ctx.beginPath(); ctx.arc(x, y, ballRadius(L, c), 0, 7); ctx.fill();
  if (s.hint) hint(ctx, c, s.hint, x + ballRadius(L, c) + 10, y, { align: 'left' });
  drawBook(ctx, c, s);
}

// The record. Time runs to the right; the latest moment is at x1, or part-way until the page is full.
function drawBook(ctx, c, s) {
  const { L, words, book } = s, k = 0.5 * (s.ball.vx ** 2 + s.ball.vy ** 2), tot = k + s.warmF + s.warmC;
  const Y = (v) => L.bot - v / s.scale * (L.bot - L.top);
  const t1 = Math.max(s.clock, BOOK_S), X = (t) => L.x0 + (t - t1 + BOOK_S) / BOOK_S * (L.x1 - L.x0);
  name(ctx, c, words.energy, L.ox, L.nameY);
  ctx.strokeStyle = c.rule; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L.x0, L.bot); ctx.lineTo(L.x1, L.bot); ctx.stroke();
  const n = book.length, now = X(s.clock);
  const parts = [[1, k, c.ink, 0.62, words.motion], [2, s.warmF, c.ghost, 0.6, words.felt], [3, s.warmC, c.ghost, 0.32, words.cushions]];
  if (n >= 8) {
    const sum = (i, upTo) => { let v = 0; for (let j = 1; j <= upTo; j++) v += book[i + j]; return v; };
    for (const [j, , col, a] of parts) {
      ctx.fillStyle = col; ctx.globalAlpha = a; ctx.beginPath();
      for (let i = 0; i < n; i += 4) ctx.lineTo(X(book[i]), Y(sum(i, j)));
      for (let i = n - 4; i >= 0; i -= 4) ctx.lineTo(X(book[i]), Y(sum(i, j - 1)));
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i < n; i += 4) { const q = [X(book[i]), Y(sum(i, 3))]; i ? ctx.lineTo(...q) : ctx.moveTo(...q); }
    ctx.stroke();
  }
  if (s.showTotal) { ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(now, Y(tot), 4.5, 0, 7); ctx.fill(); }
  // a dashed mark previews the total after this push
  if (s.aim) {
    ctx.save(); ctx.strokeStyle = c.accent; ctx.globalAlpha = 0.6; ctx.lineWidth = c.line; ctx.setLineDash([4, 4]);
    const y = Y(Math.min(s.aim.preview, s.scale)); ctx.beginPath(); ctx.moveTo(now, y); ctx.lineTo(Math.min(L.x1, now + 60), y); ctx.stroke(); ctx.restore();
  }
  if (!s.showTotal) return;
  // the parts, named where the record ends; words are kept apart, the total always on top
  let base = 0; const labs = [];
  for (const [, v, , , word] of parts) { if (v > s.scale * 0.03) labs.push({ word, y: Y(base + v / 2) }); base += v; }
  ctx.font = `italic 15px ${SERIF}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  let floor = L.bot - 2;
  for (const l of labs) { l.y = Math.min(l.y, floor); floor = l.y - 15; }
  ctx.fillStyle = c.accent; ctx.fillText(words.total, now + 10, Math.min(Y(tot), floor));
  ctx.fillStyle = c.grey; for (const l of labs) ctx.fillText(l.word, now + 10, l.y);
}

// A cushion line, pushed outward by a smooth dent wherever the ball lost energy (deeper for more).
function cushion(ctx, L, dents, side, len, at) {
  const sig = 0.018, n = Math.max(40, Math.round(len * L.s / 2)), ds = dents.filter((d) => d.side === side);
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const u = len * i / n;
    let o = 0;
    for (const d of ds) o += Math.min(0.018, 0.014 * Math.sqrt(d.amt)) * Math.exp(-((u - d.s) ** 2) / (2 * sig * sig));
    const [px, py] = toScreen(L, ...at(u, o + TABLE.R * 0.35));
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.stroke();
}

function arrow(ctx, x0, y0, x1, y1, col, line) {
  const dx = x1 - x0, dy = y1 - y0; if (Math.hypot(dx, dy) < 8) return;
  const g = Math.atan2(dy, dx), h = 9;
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = line; ctx.globalAlpha = 0.6; ctx.beginPath();
  ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  ctx.moveTo(x1, y1); ctx.lineTo(x1 - h * Math.cos(g - 0.45), y1 - h * Math.sin(g - 0.45));
  ctx.moveTo(x1, y1); ctx.lineTo(x1 - h * Math.cos(g + 0.45), y1 - h * Math.sin(g + 0.45));
  ctx.stroke(); ctx.restore();
}

// A dent where the ball hit, deeper for more energy lost; nearby hits deepen the same dent.
export function addDent(dents, ev) {
  const s = ev.side[0] === 'x' ? ev.y : ev.x;
  const near = dents.find((d) => d.side === ev.side && Math.abs(d.s - s) < 0.03);
  if (near) near.amt += ev.amt; else dents.push({ side: ev.side, s, amt: ev.amt });
}
