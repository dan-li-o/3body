// Still of Reach the Edge: thirty rulers out. A speck near the rim from outside; to her, the same open plain as ever.
import { RULER, walker, walk, outside } from '../engines/disko.js';
import { HOME } from '../diskoland/scene.js';
import { layout, drawScene } from './draw.js';
const W = 800, H = 420, LOOK = 0.45;
export const size = { width: W, height: H };
export function drawPoster(ctx, c) {
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, H);
  const w = walker(HOME), u = [Math.cos(LOOK), Math.sin(LOOK)]; w.path = [];
  for (let i = 0; i < Math.ceil(30.2 * RULER / 0.06); i++) { walk(w, u, 0.06); w.trail.push([0, 0]); const o = outside(w); if (o.gap > 0.002) w.path.push(o.at); }
  drawScene(ctx, c, layout(W, H), { w, way: LOOK, hint: '', dpr: 2, words: { outside: 'from outside', beside: 'what she sees', way: '{p} of the way', steps: '{n} rulers walked' } });
}
