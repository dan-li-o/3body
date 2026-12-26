// Still of Many Parallels: the point where it starts. Shown until the figure starts, and in PDF and EPUB.
import { RATIO, START, layout, draw } from './draw.js';
const W = 280, H = Math.round(W * RATIO);
export const size = { width: W, height: H };
export function drawPoster(ctx, c) { ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, H); draw(ctx, c, layout(W), START, { words: { ours: 'our ruler: one line misses', theirs: 'their ruler: all of these miss' } }); }
