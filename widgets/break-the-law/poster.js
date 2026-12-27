// Poster for Try to Break the Law: one hard push on a table with felt and soft cushions, a few seconds in,
// computed through the real engine: the felt track, the dents and the record come from the energy actually lost.
import { push } from '../engines/pool-table.js';
import { layout, drawTable, RATIO } from './draw.js';
import { createState, setSurface, advance, note } from './model.js';

const W = 800, H = Math.round(W * RATIO.wide);
export const size = { width: W, height: H };

export function drawPoster(ctx, c) {
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, H);
  const st = createState();
  setSurface(st, { felt: true, soft: true });
  push(st.T, st.ball, 2.3, -1.6); note(st);
  for (let i = 0; i < 60 * 5; i++) advance(st, 1 / 60);
  drawTable(ctx, c, { L: layout(W, H), ...st, scale: 0.5 * 9 * 1.15, showTotal: true, aim: null,
    words: { motion: 'motion', felt: 'felt', cushions: 'cushions', total: 'total', energy: 'its energy, moment by moment' } });
}
