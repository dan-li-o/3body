// Whose Now?: drawing. Canvas 2D, CSS pixels. Two views of one flash; under each, a clock line with two marks.
import { half, arrivals, car } from '../engines/train.js';
import { person } from '../diskoland/scene.js';
const TAU = 2 * Math.PI, LAST = 3.25;   // the clock lines run to this many units of time
const alpha = (hex, a) => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
const italic = (ctx, px) => { ctx.font = `italic ${px}px "EB Garamond", serif`; };

export function layout(w, h) {
  const fs = Math.max(14, Math.min(17, w / 40)), H = h / 2, U = w * 0.262, tall = Math.min(H * 0.4, w * 0.2);
  return { w, h, fs, U, tall, views: [0, 1].map((k) => { const top = k * H + (k ? 6 : 0), track = top + fs * 1.5 + tall + 12; return { top, track, line: track + fs * 1.9 }; }) };
}
// v: speed; t: time since the flash (null = not yet); both views run on the same t, each by its own clocks.
export function drawScene(ctx, c, G, { v, t, words }) {
  const { w, U, tall, fs } = G, a = arrivals(v), T = t ?? 0;
  G.views.forEach((V, k) => {
    const mine = k === 0, C = mine ? { mid: 0, back: -1, front: 1 } : car(v, T), x0 = mine ? w / 2 : 6 + half(v) * U, X = (x) => x0 + x * U, hit = mine ? a.hers : a.yours, y = V.track, col = mine ? c.accent : c.ink;
    ctx.save(); ctx.beginPath(); ctx.rect(0, V.top, w, y + 8 - V.top); ctx.clip();
    // ----- the world outside: it stands still for you, and slides back past her
    const slide = mine ? -v * T * U : 0; ctx.strokeStyle = c.ghost; ctx.lineWidth = c.line * 0.7;
    ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); for (let i = -12; i < 40; i++) { const x = (i + 0.5) * w / 14 + slide; ctx.moveTo(x, y + 0.5); ctx.lineTo(x - 4, y + 6); } ctx.stroke();
    for (const [f, s] of [[0.06, 0.8], [0.3, 0.55], [0.63, 0.7], [0.93, 0.9], [1.25, 0.6], [1.6, 0.8]]) { const x = f * w + slide, h = tall * s * 0.62; ctx.strokeStyle = ctx.fillStyle = c.rule; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - h, h * 0.3, 0, TAU); ctx.fill(); }
    // ----- the car, with her in it beside the lamp
    const l = X(C.back), r = X(C.front), m = X(C.mid), floor = y - 7, roof = floor - tall, lampY = roof + tall * 0.24;
    ctx.fillStyle = alpha(c.paper, 0.86); ctx.strokeStyle = c.ink; ctx.lineWidth = c.line; ctx.beginPath(); ctx.roundRect(l, roof, r - l, tall, 5); ctx.fill(); ctx.stroke();
    for (const f of [0.2, 0.8]) { ctx.fillStyle = c.paper; ctx.beginPath(); ctx.arc(l + (r - l) * f, y - 5, 5, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.lineWidth = c.line * 0.8; ctx.beginPath(); ctx.moveTo(m, roof); ctx.lineTo(m, lampY - 4); ctx.stroke(); ctx.fillStyle = t === null ? c.paper : c.accent; ctx.beginPath(); ctx.arc(m, lampY, 4, 0, TAU); ctx.fill(); ctx.strokeStyle = c.ink; ctx.stroke();
    person(ctx, c, m + (r - l) * 0.075, floor, tall * 0.052, 0);
    // ----- the light: two pulses from where the flash went off, at one speed for both of you
    if (t !== null) {
      const sB = Math.min(T, hit.back), sF = Math.min(T, hit.front);
      if (!mine) { ctx.setLineDash([2, 4]); ctx.strokeStyle = c.accent; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(0), lampY + 5); ctx.lineTo(X(0), y); ctx.stroke(); ctx.setLineDash([]); }
      for (const [s, g, wall] of [[sB, -1, l], [sF, 1, r]]) {
        if (T >= (g < 0 ? hit.back : hit.front)) { ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(wall, lampY, 4.2, 0, TAU); ctx.fill(); continue; }   // it has arrived: the wall has it
        const x = X(g * s), from = X(g * Math.max(0, s - 0.5)), gr = ctx.createLinearGradient(from, 0, x, 0); gr.addColorStop(0, alpha(c.accent, 0)); gr.addColorStop(1, alpha(c.accent, 0.9));
        ctx.strokeStyle = gr; ctx.lineWidth = 3; ctx.lineCap = 'round'; if (Math.abs(x - from) > 0.5) { ctx.beginPath(); ctx.moveTo(from, lampY); ctx.lineTo(x, lampY); ctx.stroke(); } ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(x, lampY, 4.2, 0, TAU); ctx.fill();
      }
      // a wall glows once the light has reached it
      ctx.strokeStyle = c.accent; ctx.lineWidth = c.line * 2.6; for (const [h, x] of [[hit.back, l], [hit.front, r]]) if (T >= h - 1e-9) { ctx.beginPath(); ctx.moveTo(x, roof + 5); ctx.lineTo(x, floor - 5); ctx.stroke(); }
    }
    if (!mine) person(ctx, { ...c, accent: c.ink }, w - 16, y, tall * 0.052, 0);
    ctx.restore();
    // ----- whose view, and the line of time by that person's clocks
    italic(ctx, fs); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = c.grey; ctx.fillText(mine ? words.car : words.platform, 0, V.top + 9);
    if (!mine) { ctx.textAlign = 'right'; ctx.fillStyle = c.ink; ctx.fillText(words.you, w, V.top + fs * 1.5 + tall * 0.18); }
    const L = V.line, z0 = fs * 5.4, Z = (s) => z0 + s * (w - z0 - 10) / LAST; ctx.textAlign = 'left'; ctx.fillStyle = col; ctx.fillText(mine ? words.hers : words.yours, 0, L);
    ctx.strokeStyle = c.rule; ctx.lineWidth = c.line; ctx.beginPath(); ctx.moveTo(Z(0), L); ctx.lineTo(Z(LAST), L); ctx.stroke(); ctx.strokeStyle = c.ghost; ctx.beginPath(); ctx.moveTo(Z(0), L - 5); ctx.lineTo(Z(0), L + 5); ctx.stroke();
    if (t === null) return;
    ctx.strokeStyle = c.ghost; ctx.lineWidth = c.line * 1.4; ctx.beginPath(); ctx.moveTo(Z(0), L); ctx.lineTo(Z(Math.min(T, LAST)), L); ctx.stroke();
    const b = Z(hit.back), f = Z(hit.front), gotB = T >= hit.back - 1e-9, gotF = T >= hit.front - 1e-9;
    if (gotB && f - b > 1) { ctx.strokeStyle = c.accent; ctx.lineWidth = c.line * 2.6; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(b, L); ctx.lineTo(Math.min(f, Z(T)), L); ctx.stroke(); }
    const mark = (x) => { ctx.strokeStyle = c.accent; ctx.lineWidth = c.line * 1.4; ctx.beginPath(); ctx.moveTo(x, L - 8); ctx.lineTo(x, L + 8); ctx.stroke(); }, say = (s, x, al = 'center') => { italic(ctx, fs * 0.95); ctx.fillStyle = c.ink; ctx.textAlign = al; ctx.fillText(s, x, L + fs * 1.15); };
    if (gotB) mark(b); if (gotF) mark(f);
    const close = f - b < fs * 3.6; if (close) { if (gotF) say(f - b < 1 ? words.both : words.backFront, (b + f) / 2); } else { if (gotB) say(words.back, b); if (gotF) say(words.front, Math.min(f, w - fs * 1.2)); }
  });
}
