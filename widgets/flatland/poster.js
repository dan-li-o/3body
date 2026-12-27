// Still of What Passed Through?: something is here, the walker has gone part of the way round it, and only a line shows.
import { SOLIDS, POSES, pose, cut, look } from '../engines/flatland.js';
import { layout, drawEye, camera, drawGround, drawPatch } from './draw.js';
const W = 800, H = 500, HALF = 0.9, R = 2.75;
export const size = { width: W, height: H };
export function drawPoster(ctx, c) {
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, H);
  const G = layout(W, H), solid = pose(SOLIDS.can, POSES.tilted.can), at = (a) => [R * Math.cos(a), R * Math.sin(a)];
  const trail = Array.from({ length: 16 }, (_, i) => at(1.75 - i * 0.075)), eye = at(0.55), loops = cut(solid, -(solid.lo + solid.hi) / 2);
  drawGround(ctx, c, G, camera(G), { eye, trail, half: HALF }); drawPatch(ctx, c, G, 1);
  drawEye(ctx, c, G, look(eye, loops, { n: 240, half: HALF }), 'what a Flatlander sees');
}
