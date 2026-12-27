// Still of One Ship: the ship where the keeper says, two miles northeast, with both addresses.
// Shown until the figure starts, and in PDF and EPUB.
import { START } from './model.js';
import { RATIO, layout, draw } from './draw.js';
const W = 280, H = Math.round(W * RATIO.synced);
export const size = { width: W, height: H };
export function drawPoster(ctx, c) {
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, H);
  draw(ctx, c, layout(W, false), START, { words: { street: 'how far east, how far north', keeper: 'how far, and which way' } });
}
