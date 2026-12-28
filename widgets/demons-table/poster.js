// Poster: seven shots at the same table, played through the real model. The number is in there, unmarked.
import { createDemon, nextShot, WHITE, HAND } from './model.js';
import { layout, drawScene, RATIO } from './draw.js';
const W = 800, H = Math.round(W * RATIO);
export const size = { width: W, height: H };
export function drawPoster(ctx, c) {
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, H);
  let a = 7; const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 2 ** 32; };
  const D = createDemon(rnd), marks = [];
  for (let i = HAND - 1; i > 0; i--) { const s = nextShot(D, i); s.pts.slice(1).forEach((q, k) => marks.push({ p: s.pts[k], q, key: false })); }
  drawScene(ctx, c, { L: layout(W, H), marks, fade: 0, balls: [{ x: 1.5, y: 0.42, shape: 'rabbit', size: 1.6 }, { x: WHITE[0], y: WHITE[1], white: true }], cue: 0, breaks: [], number: [], hint: '' });
}
