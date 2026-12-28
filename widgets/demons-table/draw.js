// Drawing for The Demon's Table, shared by the widget and its poster. The same table as Widget 1.1 (grey
// cushion lines, no panel), with pockets. Orange is for one thing: the number.
import { hint } from '../core/labels.js';
import { W, H, R, POCKETS, WHITE, along } from './model.js';

const M = 0.1, PR = 0.05;            // room around the table, in table units; pocket radius
export const RATIO = (H + 2 * M) / (W + 2 * M);
export function layout(w, h) { const s = w / (W + 2 * M); return { s, ox: M * s, oy: M * s, w, h }; }
const X = (L, x) => L.ox + x * L.s, Y = (L, y) => L.oy + y * L.s;

// s: { L, marks [{p,q,key,dash}], fade (0 scribble … 1 only the number), balls [], cue, breaks [x,y…], pockets, number [{pts,upto,a}], hint }
export function drawScene(ctx, c, s) {
  const { L } = s; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // tracks in the felt
  ctx.save(); ctx.beginPath(); ctx.rect(X(L, 0), Y(L, 0), W * L.s, H * L.s); ctx.clip();
  for (const m of s.marks) {
    const seg = (col, a, lw) => { if (a <= 0) return; ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(X(L, m.p[0]), Y(L, m.p[1])); ctx.lineTo(X(L, m.q[0]), Y(L, m.q[1])); ctx.stroke(); };
    ctx.setLineDash(m.dash ? [2, 9] : []);
    seg(c.ghost, 0.75 * (1 - s.fade), c.line);
    ctx.setLineDash([]);
    if (m.key && s.fade > 0) seg(c.accent, s.fade, c.line + 1.5 * s.fade);
  }
  ctx.restore();
  // the number, stroke by stroke
  ctx.strokeStyle = c.accent; ctx.lineWidth = c.line + 1.5;
  for (const g of s.number) {
    if (g.a <= 0 || g.upto <= 0) continue;
    const tip = along(g.pts, g.upto); ctx.globalAlpha = g.a; ctx.beginPath(); ctx.moveTo(X(L, g.pts[0][0]), Y(L, g.pts[0][1]));
    for (let i = 1; i <= tip.leg; i++) ctx.lineTo(X(L, g.pts[i][0]), Y(L, g.pts[i][1]));
    ctx.lineTo(X(L, tip.x), Y(L, tip.y)); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  rails(ctx, c, s);
  if (s.cue != null) {               // the cue: always the same aim
    const x = WHITE[0] - R - 0.015 - s.cue; ctx.strokeStyle = c.grey; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(X(L, x), Y(L, WHITE[1])); ctx.lineTo(X(L, x - 0.5), Y(L, WHITE[1])); ctx.stroke();
  }
  for (const b of s.balls) body(ctx, c, L, b);
  if (s.hint) hint(ctx, c, s.hint, X(L, W) - 12, Y(L, H) - 20);
}

function rails(ctx, c, { L, breaks, pockets = POCKETS }) {
  ctx.strokeStyle = c.grey; ctx.lineWidth = c.line;
  const line = (len, at, holes) => {
    let a = PR; const cut = [...holes, [len, PR]].sort((p, q) => p[0] - q[0]);
    for (const [u, r] of cut) { if (u - r > a) { ctx.beginPath(); ctx.moveTo(...at(a)); ctx.lineTo(...at(u - r)); ctx.stroke(); } a = Math.max(a, u + r); }
  };
  const br = (y) => breaks.filter((b) => b[1] === y).map((b) => [b[0], 0.06]);
  line(W, (u) => [X(L, u), Y(L, 0)], [[1, PR], ...br(0)]); line(W, (u) => [X(L, u), Y(L, H)], [[1, PR], ...br(1)]);
  line(H, (u) => [X(L, 0), Y(L, u)], []); line(H, (u) => [X(L, W), Y(L, u)], []);
  for (const [x, y] of pockets) { ctx.beginPath(); ctx.arc(X(L, x), Y(L, y), PR * L.s, 0, 7); ctx.stroke(); }
  for (const [x, y] of breaks) for (const k of [-1, 1]) {      // splinters where something went through
    const o = y ? 1 : -1; ctx.beginPath(); ctx.moveTo(X(L, x + k * 0.06), Y(L, y)); ctx.lineTo(X(L, x + k * 0.045), Y(L, y + o * 0.05)); ctx.stroke();
  }
}

// b: { x, y, white, shape, size (1 = a ball), dir (±1), turn, beat, a, high (0 table … 1 ceiling) }
// "White" is the lighter of paper and ink, "black" the darker, so the words stay true in dark mode.
function body(ctx, c, L, b) {
  const light = c.ink > c.paper ? c.ink : c.paper, dark = c.ink > c.paper ? c.paper : c.ink;
  const r = Math.max(R * L.s, 6) * (b.size ?? 1);
  ctx.save(); ctx.globalAlpha = b.a ?? 1;
  if (b.high) { ctx.save(); ctx.globalAlpha *= 0.17; ctx.fillStyle = c.ink; ctx.beginPath(); ctx.arc(X(L, b.x), Y(L, b.y), r * 0.8, 0, 7); ctx.fill(); ctx.restore(); }
  ctx.translate(X(L, b.x) - (b.high ?? 0) * 0.08 * L.s, Y(L, b.y) - (b.high ?? 0) * 0.12 * L.s); ctx.scale(b.dir ?? 1, 1); if (b.turn) ctx.rotate(b.turn);
  const p = new Path2D(), e = (x, y, rx, ry, t = 0) => { const q = new Path2D(); q.ellipse(x * r, y * r, rx * r, ry * r, t, 0, 7); p.addPath(q); };
  const poly = (...v) => { const q = new Path2D(); q.moveTo(v[0] * r, v[1] * r); for (let i = 2; i < v.length; i += 2) q.lineTo(v[i] * r, v[i + 1] * r); q.closePath(); p.addPath(q); };
  const k = b.beat ?? 0;
  if (b.shape === 'rabbit') {
    e(-0.3, 0.2, 1.7, 1.15, -0.15); e(1.35, -0.75, 0.8, 0.68); e(1.0, -2.0, 0.26, 1.0, -0.2 - 0.25 * k); e(1.45, -2.0, 0.26, 1.0, 0.1 - 0.25 * k);
    e(-2.0, -0.05, 0.42, 0.42); e(-1.0, 1.15 + 0.2 * k, 0.95, 0.3, 0.2 + 0.5 * k); e(1.0, 1.15 - 0.1 * k, 0.6, 0.24, -0.4 * k);
  } else if (b.shape === 'bird') {
    e(0, 0, 1.4, 0.75); e(1.25, -0.35, 0.6, 0.55); poly(1.75, -0.5, 2.4, -0.25, 1.75, -0.1); poly(-1.1, -0.2, -2.5, -0.5, -2.3, 0.4);
    poly(0.7, -0.2, -0.7, -0.2, -0.9, -0.3 - 2.3 * k);
  } else if (b.shape === 'fish') { e(0, 0, 1.8, 0.8); poly(-1.4, 0, -2.7, -0.9 + 0.5 * k, -2.5, 0.8 + 0.5 * k); }
  else if (b.shape === 'cube') poly(-1, -1, 1, -1, 1, 1, -1, 1);
  else e(0, 0, 1, 1);
  ctx.strokeStyle = c.ink; ctx.lineWidth = 2 * c.line; ctx.stroke(p); ctx.fillStyle = b.white ? light : dark; ctx.fill(p);
  if (b.shape === 'rabbit' || b.shape === 'bird' || b.shape === 'fish') { ctx.fillStyle = b.white ? dark : light; ctx.beginPath(); ctx.arc((b.shape === 'rabbit' ? 1.6 : b.shape === 'bird' ? 1.4 : 1.1) * r, (b.shape === 'rabbit' ? -0.9 : b.shape === 'bird' ? -0.45 : -0.2) * r, 0.14 * r, 0, 7); ctx.fill(); }
  ctx.restore();
}
