// Still of One Top, One Mirror: the image already turned over, which carries the point.
import { RATIO, layout, draw } from './draw.js';
const W = 280, H = Math.round(W * RATIO);
export const size = { width: W, height: H };
export function drawPoster(ctx, c) {
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, H);
  draw(ctx, c, layout(W), { t: 0.75, turn: Math.PI, words: { here: 'our top', there: 'its image, turned over', line: 'same spin, other end' } });
}
