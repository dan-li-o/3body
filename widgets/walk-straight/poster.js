// Still of Walk Straight: after the guess. Three legs, three square corners, home on a ball; the map above says otherwise.
import { world } from '../engines/walk.js';
import { layout, drawMap, drawGround } from './draw.js';
const W = 800, H = 500, PRINTS = 22;
export const size = { width: W, height: H };
export function drawPoster(ctx, c) {
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, H);
  const w = world(4), flat = world(0), trail = [], stops = [], corners = []; let me = w.start(), map = flat.start();
  for (let leg = 0; leg < 3; leg++) {
    if (leg) { me = w.left(me, Math.PI / 2); map = flat.left(map, Math.PI / 2); }
    for (let i = 0; i < PRINTS; i++) trail.push(w.ahead(me, (i + 0.5) / PRINTS).p);
    me = w.ahead(me, 1); map = flat.ahead(map, 1); stops.push(me.p); corners.push(map.p);
  }
  const G = layout(W, H);
  drawGround(ctx, c, G, w, { me, trail, stops, stones: [], e: 1, turn: [0, 0], words: { start: 'start' } }); drawMap(ctx, c, G, corners, map, 'your map');
}
