// Drawing for The Demon's Table. It begins as the table of Widget 1.1: four grey lines, one ink ball, its track.
export const TABLE = { W: 2, H: 1, R: 0.032 };
const M = 0.1;                       // room around the table, in table units
export const RATIO = (TABLE.H + 2 * M) / (TABLE.W + 2 * M);
export function layout(w, h) { const s = w / (TABLE.W + 2 * M); return { s, ox: M * s, oy: M * s, w, h }; }
export const at = (L, x, y) => [L.ox + x * L.s, L.oy + y * L.s];

export function drawFrame(ctx, c, L) {
  ctx.strokeStyle = c.grey; ctx.lineWidth = c.line; ctx.lineJoin = 'round';
  ctx.strokeRect(L.ox - 1, L.oy - 1, TABLE.W * L.s + 2, TABLE.H * L.s + 2);
}
// pts: [x, y, …]; life: how many of the last points show, fading (0 = all, even)
export function drawTrack(ctx, c, L, pts, { life = 0, a = 0.55, col = c.ghost } = {}) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = c.line; ctx.lineCap = ctx.lineJoin = 'round'; const n = pts.length / 2;
  if (!life) { ctx.globalAlpha = a; ctx.beginPath(); for (let i = 0; i < n; i++) ctx[i ? 'lineTo' : 'moveTo'](...at(L, pts[2 * i], pts[2 * i + 1])); ctx.stroke(); }
  else for (let i = Math.max(1, n - life); i < n; i++) { ctx.globalAlpha = a * ((i - n + life) / life) ** 1.5; ctx.beginPath(); ctx.moveTo(...at(L, pts[2 * i - 2], pts[2 * i - 1])); ctx.lineTo(...at(L, pts[2 * i], pts[2 * i + 1])); ctx.stroke(); }
  ctx.restore();
}
export function drawBall(ctx, c, L, x, y, k = 1) {
  if (k <= 0) return; ctx.fillStyle = c.ink; ctx.beginPath(); ctx.arc(...at(L, x, y), Math.max(c.bob, TABLE.R * L.s) * k, 0, 7); ctx.fill();
}
