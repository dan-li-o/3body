// Walk Straight: drawing. Canvas 2D, CSS pixels. Above, the walker's map; below, the ground near her.
import { rng } from '../core/core.js';
import { spin } from '../engines/walk.js';
const TAU = 2 * Math.PI;
const alpha = (hex, a) => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
const italic = (ctx, px) => { ctx.font = `italic ${px}px "EB Garamond", serif`; };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.max(0, Math.min(1, v));
export const SIGHT = 0.46;   // how far she sees, in legs
const CELL = 0.15;           // one pebble per cell of this size

export function layout(w, h) {
  const top = Math.round(Math.max(88, h * 0.27)), gh = h - top;
  return { w, h, top, gh, cx: w / 2, cy: top + gh / 2, r: gh / 2 - 6, fs: Math.max(14, Math.min(17, w / 40)) };
}
// Pebbles, so that walking shows. The same number per area on every world.
export function pebbles(w) {
  const r = rng(7);
  if (!w.around) return null;   // flat: made on the fly, without end
  const n = Math.round(4 * Math.PI * w.R ** 2 / CELL ** 2);
  return Array.from({ length: n }, () => { const z = 2 * r() - 1, a = r() * TAU, s = Math.sqrt(1 - z * z); return { q: [s * Math.cos(a), s * Math.sin(a), z], size: r() }; });
}
const hash = (i, j, k) => { let t = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177); t = Math.imul(t ^ (t >>> 13), 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
const flatPebbles = (p, reach) => {
  const out = [], [i0, j0] = p.map((v) => Math.round(v / CELL)), n = Math.ceil(reach / CELL);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const a = i0 + i, b = j0 + j; out.push({ q: [(a + hash(a, b, 1) - 0.5) * CELL, (b + hash(a, b, 2) - 0.5) * CELL], size: hash(a, b, 3), keep: hash(a, b, 4) }); }
  return out;
};

// Her map: every leg straight, every corner square, as on flat paper.
export function drawMap(ctx, c, G, pts, me, word) {
  const H = G.top - 8, xs = [0, ...pts.map((p) => p[0]), me.p[0]], ys = [0, ...pts.map((p) => p[1]), me.p[1]];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(44, (H - 30) / Math.max(1, y1 - y0), (G.w * 0.5) / Math.max(1, x1 - x0));
  const at = ([x, y]) => [G.cx + (x - (x0 + x1) / 2) * k, H / 2 + 4 - (y - (y0 + y1) / 2) * k];
  ctx.save(); italic(ctx, G.fs); ctx.fillStyle = c.grey; ctx.textBaseline = 'top'; ctx.fillText(word, 0, 2);
  ctx.strokeStyle = c.ink; ctx.lineWidth = c.line; ctx.lineJoin = ctx.lineCap = 'round';
  ctx.beginPath(); [[0, 0], ...pts, me.p].forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...at(p))); ctx.stroke();
  ring(ctx, c, ...at([0, 0]), 5); arrow(ctx, c, ...at(me.p), Math.atan2(me.f[0], me.f[1]), 5.5);
  ctx.strokeStyle = c.rule; ctx.lineWidth = c.line * 0.7; ctx.beginPath(); ctx.moveTo(0, G.top - 3); ctx.lineTo(G.w, G.top - 3); ctx.stroke();
  ctx.restore();
}
function ring(ctx, c, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = c.paper; ctx.fill(); ctx.strokeStyle = c.ink; ctx.lineWidth = c.line; ctx.stroke(); }
function arrow(ctx, c, x, y, a, r) {   // the walker, and the way she faces
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, -r * 1.7); ctx.lineTo(r, r); ctx.lineTo(0, r * 0.45); ctx.lineTo(-r, r); ctx.closePath(); ctx.fillStyle = c.accent; ctx.fill(); ctx.restore();
}

// The camera hangs over the walker (e = 0) and pulls back once the reader has guessed (e = 1).
// Near the ground a point is drawn at its true distance and direction; from afar a ball is a ball.
export function camera(G, w, me, trail, e, turn = [0, 0]) {
  const k0 = G.r / SIGHT;
  if (!w.around) {
    const all = [...trail, me.p, w.start().p].map((q) => w.see(me, q)).map(([x, y, d]) => [x * d, y * d]);
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2;
    const span = Math.max(1.4, (Math.max(...ys) - Math.min(...ys)) * 1.35, (Math.max(...xs) - Math.min(...xs)) * 1.35 * G.gh / G.w), k = Math.exp(lerp(Math.log(k0), Math.log(G.gh / span), e));
    const px = mx * e, py = my * e;
    return { k, at: (q) => { const [x, y, d] = w.see(me, q); return { x: G.cx + (x * d - px) * k, y: G.cy - (y * d - py) * k, near: d, front: 1 }; }, reach: G.r / k0 + e * (Math.hypot(G.w, G.gh) / 2 / k + Math.hypot(mx, my)) };
  }
  // turn the ball so that the trail faces us
  let m = trail.reduce((s, p) => s.map((v, i) => v + p[i]), [0, 0, 0]).map((v) => v / Math.max(1, trail.length)), cam = me;
  const L = [me.p[1] * me.f[2] - me.p[2] * me.f[1], me.p[2] * me.f[0] - me.p[0] * me.f[2], me.p[0] * me.f[1] - me.p[1] * me.f[0]];
  if (Math.hypot(...m) < 0.25) m = me.p.map((v, i) => v * 0.6 + L[i] * 0.8);
  const ax = [me.p[1] * m[2] - me.p[2] * m[1], me.p[2] * m[0] - me.p[0] * m[2], me.p[0] * m[1] - me.p[1] * m[0]], la = Math.hypot(...ax);
  if (la > 1e-6) { const k = ax.map((v) => v / la), a = Math.atan2(la, me.p.reduce((s, v, i) => s + v * m[i], 0)) * e; cam = { p: spin(me.p, k, a), f: spin(me.f, k, a) }; }
  if (turn[0] || turn[1]) {
    cam = { p: spin(cam.p, cam.f, turn[0]), f: cam.f };
    const r = [cam.f[1] * cam.p[2] - cam.f[2] * cam.p[1], cam.f[2] * cam.p[0] - cam.f[0] * cam.p[2], cam.f[0] * cam.p[1] - cam.f[1] * cam.p[0]];
    cam = { p: spin(cam.p, r, turn[1]), f: spin(cam.f, r, turn[1]) };
  }
  const k = Math.exp(lerp(Math.log(k0), Math.log(G.r * 0.94 / w.R), e));
  return { k, cam, at: (q) => { const [x, y, d] = w.see(cam, q), a = d / w.R, r = w.R * lerp(a, Math.sin(a), e) * k; return { x: G.cx + x * r, y: G.cy - y * r, near: d, front: a <= Math.PI / 2 ? 1 : 0 }; } };
}

export function drawGround(ctx, c, G, w, { me, trail, stops, stones, e, turn, words }) {
  const C = camera(G, w, me, trail, e, turn), ball = w.around > 0;
  ctx.save(); ctx.beginPath(); ctx.rect(0, G.top, G.w, G.gh); ctx.clip();
  // she sees only so far: everything fades towards the edge of sight, until the camera pulls back
  const seen = (p) => (p.front ? Math.max(e, clamp((SIGHT - p.near) / 0.12)) : e > 0.6 ? 0.28 * (e - 0.6) / 0.4 : 0);
  if (ball && e > 0) {
    const R = w.R * C.k; ctx.globalAlpha = e; ctx.beginPath(); ctx.arc(G.cx, G.cy, R, 0, TAU);
    ctx.fillStyle = alpha(c.ink, 0.06); ctx.fill(); ctx.strokeStyle = c.ink; ctx.lineWidth = c.line; ctx.stroke();
    ctx.strokeStyle = c.ghost; ctx.lineWidth = c.line * 0.5;   // a net of lines from the start, to show the roundness
    for (let i = 0; i < 9; i++) {
      ctx.beginPath(); let on = false;
      for (let s = 0; s <= 72; s++) {
        const t = s / 72 * TAU, q = i < 6 ? [Math.sin(t) * Math.cos(i * Math.PI / 6), Math.sin(t) * Math.sin(i * Math.PI / 6), Math.cos(t)] : [Math.sin((i - 5) * Math.PI / 4) * Math.cos(t), Math.sin((i - 5) * Math.PI / 4) * Math.sin(t), Math.cos((i - 5) * Math.PI / 4)];
        const p = C.at(q); if (p.front) { ctx[on ? 'lineTo' : 'moveTo'](p.x, p.y); on = true; } else on = false;
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (e < 1) { ctx.globalAlpha = 1 - e; ctx.setLineDash([5, 5]); ctx.strokeStyle = c.ghost; ctx.lineWidth = c.line * 0.7; ctx.beginPath(); ctx.arc(G.cx, G.cy, G.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  ctx.fillStyle = c.ghost;
  for (const s of stones ?? flatPebbles(me.p, Math.min(9, C.reach))) {
    if (s.keep !== undefined && s.keep > lerp(1, 0.12, e)) continue;
    const p = C.at(s.q), a = p.front * seen(p) * (ball ? 1 - e : lerp(1, 0.7, e)); if (a <= 0.01) continue;
    ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(p.x, p.y, (0.9 + 1.9 * s.size) * lerp(1, 0.6, e), 0, TAU); ctx.fill();
  }
  ctx.fillStyle = c.accent;
  for (const q of trail) { const p = C.at(q), a = seen(p); if (a <= 0.01) continue; ctx.globalAlpha = a * lerp(c.trail, 0.9, e); ctx.beginPath(); ctx.arc(p.x, p.y, lerp(2, 1.7, e), 0, TAU); ctx.fill(); }
  italic(ctx, G.fs); ctx.textBaseline = 'middle';
  const o = C.at(w.start().p), ao = seen(o);
  stops.forEach((q) => { const p = C.at(q), a = seen(p); if (a <= 0.01) return; ctx.globalAlpha = a; ctx.fillStyle = c.ink; ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, TAU); ctx.fill(); });
  if (ao > 0.01) { ctx.globalAlpha = ao; ring(ctx, c, o.x, o.y, 9); ctx.fillStyle = c.ink; ctx.textAlign = 'left'; ctx.fillText(words.start, o.x + 13, o.y + 13); }
  const m = C.at(me.p), ahead = C.at(w.ahead(me, 0.02).p); ctx.globalAlpha = m.front ? 1 : 0.3;
  arrow(ctx, c, m.x, m.y, Math.atan2(ahead.x - m.x, m.y - ahead.y), 7.5);
  ctx.globalAlpha = 1; ctx.fillStyle = c.accent; italic(ctx, G.fs + 1);
  if (words.walk) { ctx.textAlign = 'left'; ctx.fillText(words.walk, m.x + 18, m.y - 16); }
  if (words.turn) { ctx.textAlign = 'right'; ctx.fillText(words.turn, G.w - 2, G.h - 14); }
  ctx.restore();
}
