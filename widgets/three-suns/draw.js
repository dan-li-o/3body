// Drawing for "Make a world that can survive", shared by the widget, its
// poster and the share card. Ink on paper; grey trails that fade; one accent
// for the reader's newest sun (design.md).
import { drawTrail, drawBall } from '../trisolaran-sky/draw.js';

export const VIEW = 6;   // AU from the centre to the edge of the drawn sky

// Distances from the centre are drawn on a compressed (square-root) scale, so a
// sun hugging the Sun at 0.15 AU and one far out at 5 AU both fit and both show.
// cx, cy: screen centre; R: screen radius of VIEW; (x0, y0): world point at the centre.
export function skyView(cx, cy, R, x0 = 0, y0 = 0) {
  const px = (x, y) => {
    const dx = x - x0, dy = y - y0, r = Math.hypot(dx, dy);
    if (!r) return [cx, cy];
    const k = R * Math.sqrt(Math.min(r, VIEW * 1.4) / VIEW) / r;
    return [cx + dx * k, cy - dy * k];
  };
  const world = (sx, sy) => {
    const dx = sx - cx, dy = -(sy - cy), q = Math.hypot(dx, dy);
    if (!q) return { x: x0, y: y0 };
    const r = VIEW * (q / R) ** 2;
    return { x: x0 + dx / q * r, y: y0 + dy / q * r };
  };
  return { px, world };
}

// Radius on screen: area grows with mass. Not to scale (real stars would be specks).
export const starRadius = (m, c, k = 1) => 1.2 * c.bob * Math.sqrt(m) * k;

// sky: { S: stars, E: Earth, trails: Map(key -> [x, y, t, ...]), now, mine: id of the accent star }
export function drawSky(ctx, sky, v, c, { k = 1, starLife, earthLife, alpha = c.trail } = {}) {
  for (const [key, tr] of sky.trails) {
    if (key === 'E') continue;
    drawTrail(ctx, tr, { now: sky.now, life: starLife, v, color: key === sky.mine ? c.accent : c.ghost, alpha, line: c.line * 0.75 * k });
  }
  const te = sky.trails.get('E');
  if (te) drawTrail(ctx, te, { now: sky.now, life: earthLife, v, color: c.grey, alpha, line: c.line * k });
  for (const s of sky.S) { const [x, y] = v.px(s.x, s.y); drawBall(ctx, x, y, starRadius(s.m, c, k), s.id === sky.mine ? c.accent : c.ink); }
  if (sky.E && !sky.E.gone) {
    const [x, y] = v.px(sky.E.x, sky.E.y);
    drawBall(ctx, x, y, 3.5 * k, c.ink);
    ctx.fillStyle = c.grey; ctx.font = `italic ${15 * k}px "EB Garamond", Garamond, Georgia, serif`; ctx.textAlign = 'left';
    ctx.fillText('Earth', x + 8 * k, y - 6 * k);
  }
}
