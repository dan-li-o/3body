// Still of The Pressure Gauge, for PDF and EPUB and until the figure starts: the same box twice, with 3
// molecules and with 10,000, each after a few seconds through the real engine.
import { rng } from '../core/core.js';
import { Gauge, FEW, MANY } from './model.js';
import { RATIO, drawGauge } from './draw.js';
const W = 280, H1 = Math.round(W * RATIO), GAP = 14;
export const size = { width: W, height: 2 * H1 + GAP };
export function drawPoster(ctx, c) {
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, size.height);
  [FEW, MANY].forEach((n, k) => {
    const m = new Gauge(rng(5), n); for (let i = 0; i < 300; i++) m.advance(1 / 60);
    ctx.save(); ctx.translate(0, k * (H1 + GAP)); drawGauge(ctx, c, W, H1, { g: m.g, N: n, f: m.f, range: m.range(), words: { molecules: 'molecules' } }); ctx.restore();
  });
}
