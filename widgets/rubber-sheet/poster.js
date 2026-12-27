// Still of The Rubber Sheet: stretched over a ball, a big triangle, and a sum far past 180.
import { triangle } from '../engines/sheet.js';
import { layout, camera, drawSheet, drawScale } from './draw.js';
const W = 800, H = 500, BEND = 0.8, P = [[-0.95, 0.6], [0.85, 0.75], [0.05, -1]];
export const size = { width: W, height: H };
export function drawPoster(ctx, c) {
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, H);
  const G = layout(W, H), tri = triangle(BEND, P);
  drawSheet(ctx, c, G, camera(G, BEND, 0.42, 0.88), BEND, tri); drawScale(ctx, c, G, tri.sum, { sum: 'sum of the angles' });
}
