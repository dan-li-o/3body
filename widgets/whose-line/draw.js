// Whose Straight Line?: drawing. The disk and the plain themselves are in ../diskoland/scene.js.
import { shrink, seen, RULER } from '../engines/disko.js';
import { TAU, alpha, blend, italic, TALL, person, drawMap, drawGround } from '../diskoland/scene.js';
const EYE = { up: 0.2, behind: 0.3 };   // a little higher than in 2.4, to see down the road

export function layout(w, h) {
  const fs = Math.max(14, Math.min(17, w / 40)), view = (x, y, W, H) => ({ x, y, w: W, h: H, F: Math.min(W * 0.95, H * 1.55), cx: x + W / 2, sky: y + H * 0.2 });
  if (w > h) { const R = Math.min(w * 0.27, h / 2 - fs * 1.6), x0 = 2 * R + 30, W = w - x0, cap = fs * 1.7, H = (h - 2 * cap) / 2; return { w, h, fs, disk: { x: R + 3, y: h / 2 + fs * 0.6, R }, views: [view(x0, cap, W, H - 2), view(x0, 2 * cap + H, W, H - 2)] }; }
  const R = Math.min(w / 2 - 6, h * 0.31), top = 2 * R + 12 + fs * 1.7, gap = 8, W = (w - gap) / 2; return { w, h, fs, side: true, disk: { x: w / 2, y: R + 4, R }, views: [view(0, top, W, h - top - fs * 1.5), view(W + gap, top, W, h - top - fs * 1.5)] };
}
// The place they are both going to: a mirror ball on a pole.
function ball(ctx, c, x, y, tall) {
  const r = tall * 0.2; if (r < 0.7) return; ctx.strokeStyle = c.ink; ctx.lineWidth = Math.max(0.8, Math.min(2, tall * 0.03)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - tall + 2 * r); ctx.stroke();
  ctx.fillStyle = c.paper; ctx.beginPath(); ctx.arc(x, y - tall + r, r, 0, TAU); ctx.fill(); ctx.stroke(); if (r < 4) return;
  ctx.save(); ctx.clip(); ctx.lineWidth *= 0.6; ctx.beginPath(); for (const k of [-0.6, -0.2, 0.2, 0.6]) { ctx.moveTo(x - r, y - tall + r + k * r); ctx.lineTo(x + r, y - tall + r + k * r); } for (const k of [0.3, 0.75]) { ctx.moveTo(x + k * r, y - tall + r); ctx.ellipse(x, y - tall + r, k * r, r, 0, 0, TAU); } ctx.stroke(); ctx.restore();
}

// A yardstick sign: how many rulers from the start.
function sign(ctx, c, x, y, tall, n, col) {
  if (tall < 5) { ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - tall); ctx.stroke(); return; }
  const w = tall * 0.66, h = tall * 0.48; ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.9, Math.min(1.8, tall * 0.05)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - tall + h); ctx.stroke();
  ctx.fillStyle = c.paper; ctx.beginPath(); ctx.rect(x - w / 2, y - tall, w, h); ctx.fill(); ctx.stroke(); if (tall < 13) return;
  ctx.font = `600 ${h * 0.86}px "Source Sans 3", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(n, x, y - tall + h * 0.55);
}
// him / her: { w (what they see), p (place in the disk), way, gone (units walked), left, dance }
export function drawScene(ctx, c, G, { A, B, disco, roads, her, him, held = -1, hint = '', words, same = false, dpr = 1 }) {
  const D = G.disk, put = (z) => [D.x + z[0] * D.R, D.y - z[1] * D.R], inkMan = { ...c, accent: c.ink };
  ctx.save(); drawMap(ctx, c, D, dpr);
  // ----- from outside: hers bows, his is straight; the planks are as far apart as their rulers say
  const col = [c.accent, c.ink];
  roads.forEach((r, k) => {
    ctx.strokeStyle = col[k]; ctx.lineWidth = c.line * 1.3; ctx.lineJoin = ctx.lineCap = 'round'; ctx.beginPath(); r.path.forEach((z, i) => ctx[i ? 'lineTo' : 'moveTo'](...put(z))); ctx.stroke();
    for (const [, , p, u] of r.planks) { const s = shrink(p); if (s * D.R < 9) continue; const t = Math.max(1.5, 5.5 * s), [x, y] = put(p); ctx.lineWidth = Math.max(0.7, c.line * Math.min(1, s * 1.5)); ctx.beginPath(); ctx.moveTo(x - u[1] * t, y - u[0] * t); ctx.lineTo(x + u[1] * t, y + u[0] * t); ctx.stroke(); }
  });
  // yardsticks on the map: a long tick every ten rulers, numbered where there is room
  roads.forEach((r, k) => { for (const { n, p, u } of r.signs(0)) {
    const s = shrink(p), [x, y] = put(p), t = Math.max(3, 9 * s), out = (k ? 1 : -1) * Math.sign(-u[0] || 1); ctx.strokeStyle = col[k]; ctx.lineWidth = c.line * Math.max(0.8, s); ctx.beginPath(); ctx.moveTo(x - u[1] * t, y - u[0] * t); ctx.lineTo(x + u[1] * t, y + u[0] * t); ctx.stroke();
    if (s < 0.2 || same) continue; const px = Math.round(7 + 6 * s), q = (t + px * 0.75) * -out; ctx.font = `600 ${px}px "Source Sans 3", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = c.paper; ctx.lineWidth = 3; ctx.strokeText(n, x + u[1] * q, y + u[0] * q); ctx.fillStyle = col[k]; ctx.fillText(n, x + u[1] * q, y + u[0] * q);
  } });
  const [ax, ay] = put(A), [bx, by] = put(B);
  ctx.fillStyle = c.paper; ctx.strokeStyle = c.ink; ctx.lineWidth = c.line; ctx.beginPath(); ctx.arc(ax, ay, c.bob * (held === 0 ? 1.2 : 0.95), 0, TAU); ctx.fill(); ctx.stroke();
  ball(ctx, c, bx, by + 4, held === 1 ? 34 : 28);
  for (const [k, q] of [[1, him], [0, her]]) { const [x, y] = put(q.p); person(ctx, k ? inkMan : c, x + (q.gone ? 0 : k ? 5 : -5), y + 2, Math.max(D.R * 0.022 * shrink(q.p), 1.05), q.gone / 0.13, q.dance); }
  // ----- what each of them sees, looking down the road
  [her, him].forEach((q, k) => {
    const V = G.views[k], o = k ? her : him, paint = (i) => ({ ...roads[i], fill: alpha(col[i], 0.28), line: alpha(col[i], 0.75) });
    const there = seen(q.w.disk, B), other = seen(q.w.disk, o.p), more = [{ z: seen(q.w.disk, disco), high: 0.14, draw: (x, y, t) => ball(ctx, c, x, y, t) }];
    for (const [i, off] of [[k, k ? -0.075 : 0.075], ...(same ? [] : [[1 - k, k ? 0.075 : -0.075]])]) for (const m of roads[i].signs(off)) more.push({ z: seen(q.w.disk, m.at), high: 0.062, draw: (x, y, t) => { if (t > 1.5) sign(ctx, c, x, y, t, m.n, col[i]); } });
    const beside = o.left <= 0 && q.left <= 0 ? (k ? -1 : 1) : 0;   // at the disco they stand next to each other
    if (q.gone || o.gone) more.push({ z: other, high: TALL, draw: (x, y, t) => person(ctx, k ? c : inkMan, x + beside * t * 0.85, y, t / 10.5, o.gone / 0.13, o.dance) });
    q.w.units = q.gone; const at = drawGround(ctx, k ? inkMan : c, V, { w: q.w, way: q.way, dance: q.dance, eye: EYE, roads: k ? [paint(0), paint(1)] : [paint(1), paint(0)], more, ruler: false });
    // the disco is too far to see at first: a small pointer shows where it is
    const s = at.sees(there); if (q.left > 1 && s.far > 0) { const x = Math.max(V.x + 8, Math.min(V.x + V.w - 8, at.at(there)[0])), y = V.sky - 3; ctx.fillStyle = c.accent; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y - 8); ctx.lineTo(x + 4, y - 8); ctx.closePath(); ctx.fill(); }
    const n = Math.ceil(q.left / RULER - 1e-6), told = n > 0 ? words.left.replace('{n}', n) : words.there; italic(ctx, G.fs);
    const say = (t, x, y, col, al) => { ctx.fillStyle = col; ctx.textAlign = al; ctx.fillText(t, x, y); }; ctx.textBaseline = 'middle';
    if (G.side) { say(k ? words.he : words.she, V.x + V.w / 2, V.y - G.fs * 0.7, k ? c.ink : c.accent, 'center'); say(told, V.x + V.w / 2, V.y + V.h + G.fs * 0.8, c.grey, 'center'); }
    else { say(k ? words.he : words.she, V.x, V.y - G.fs * 0.8, k ? c.ink : c.accent, 'left'); say(told, V.x + V.w, V.y - G.fs * 0.8, c.grey, 'right'); }
  });
  italic(ctx, G.fs); ctx.textBaseline = 'middle'; ctx.fillStyle = c.grey; ctx.textAlign = G.side ? 'left' : 'center'; ctx.fillText(words.outside, G.side ? 0 : D.x, G.side ? 10 : D.y - D.R - G.fs * 0.9);
  if (hint) { ctx.fillStyle = c.accent; ctx.textAlign = 'left'; ctx.fillText(hint, 0, G.side ? D.y + D.R - 6 : G.h - 10); }
  ctx.restore();
}
