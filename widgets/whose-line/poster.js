// Still of Whose Straight Line?: halfway through the race. Hers bows, and runs straight ahead of her; his is straight, and bends away.
import { theirs, ours, road, pacer, standing, back } from '../engines/disko.js';
import { HOME } from '../diskoland/scene.js';
import { layout, drawScene } from './draw.js';
const W = 800, H = 480, A = [-0.73, -0.6], B = [0.73, -0.58], GONE = 3.1;
export const size = { width: W, height: H };
export function drawPoster(ctx, c) {
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, H);
  const L = [theirs(A, B, 260), ours(A, B, 260)], paths = L.map(pacer), u = paths[0].at(paths[0].total).u;
  const [her, him] = paths.map((p) => { const { p: z, u: d } = p.at(GONE); return { w: standing(z, HOME), p: z, way: Math.atan2(d[1], d[0]), gone: GONE, left: p.total - GONE, dance: null }; });
  drawScene(ctx, c, layout(W, H), { A, B, roads: L.map((l) => road(l, 0.075, 2)), her, him, dpr: 2, disco: back(B, [u[0] * 0.085 + u[1] * 0.05, u[1] * 0.085 - u[0] * 0.05]),
    words: { she: 'what she sees', he: 'what he sees', outside: 'from outside', left: '{n} rulers to go', there: 'there!' } });
}
