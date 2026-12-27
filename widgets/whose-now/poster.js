// Still of Whose Now?: for her the light has reached both ends; for you it has reached the back, and is still on its way to the front.
import { layout, drawScene } from './draw.js';
const W = 800, H = 520;
export const size = { width: W, height: H };
export function drawPoster(ctx, c) {
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, H);
  drawScene(ctx, c, layout(W, H), { v: 0.6, t: 1.35, words: { car: 'in the car, with her', platform: 'from the platform, with you', you: 'you', hers: 'her clocks', yours: 'your clocks', back: 'back', front: 'front', both: 'back and front', backFront: 'back, front' } });
}
