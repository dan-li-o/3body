// Poster: the table before the first strike. It gives nothing away.
import { layout, drawFrame, drawBall, RATIO } from './draw.js';
const W = 800, H = Math.round(W * RATIO);
export const size = { width: W, height: H };
export function drawPoster(ctx, c) { ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, H); const L = layout(W, H); drawFrame(ctx, c, L); drawBall(ctx, c, L, 0.45, 0.66); }
