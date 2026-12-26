// Still of Many Parallels: one turn that meets on the page and misses in Diskoland, among all the others that miss.
import { START, STEP, missesThere } from './model.js';
import { RATIO, layout, draw } from './draw.js';
const W = 280, H = Math.round(W * RATIO);
export const size = { width: W, height: H };
export function drawPoster(ctx, c) { ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, H); draw(ctx, c, layout(W), { a: START, found: [[0], Array.from({ length: 24 }, (_, i) => (i - 12) * STEP).filter(missesThere)], words: { page: 'on a flat page', there: 'in Diskoland', meets: 'meets the black line', off: 'meets it, off the page', never: 'never meets it', nor: 'never meets it, nor do these' } }); }
