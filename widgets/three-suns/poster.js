// Poster for "Make a world that can survive": shown before the widget loads,
// if it fails, and in PDF/EPUB. Also the book's social-media preview
// (assets/social-card.png: tools/social-card.mjs draws it with `socialSize`).
// A winning sky, run through the real engine so it never goes stale:
// the Sun with a close partner, a third sun far out, Earth circling the pair.
import * as W from '../engines/world.js';
import { skyView, drawSky } from './draw.js';

export const size = { width: 1600, height: 1200 };
export const socialSize = { width: 1200, height: 630 };

const STAR_LIFE = 8, EARTH_LIFE = 4;

function winningSky() {
  const close = W.solution(1, 0), far = W.solution(2, 0, close);
  const run = W.startRun([W.sun(), W.added(...close, 'kept'), W.added(...far, 'new')]);
  const trails = new Map();
  while (run.time < W.WIN_YEARS) {
    W.stepRun(run, W.FRAME);
    for (const s of run.w.S) { if (!trails.has(s.id)) trails.set(s.id, []); trails.get(s.id).push(s.x, s.y, run.time); }
    if (!trails.has('E')) trails.set('E', []); trails.get('E').push(run.w.E.x, run.w.E.y, run.time);
  }
  return { S: run.w.S, E: run.w.E, trails, now: run.time, mine: 'new' };
}

export function drawPoster(ctx, c, { width: Wd, height: H } = size) {
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, Wd, H);
  const sky = winningSky(), m = W.centerOfMass(sky.S);
  const italic = (px) => `italic ${px}px "EB Garamond", Garamond, Georgia, serif`;
  if (Wd / H > 1.6) {   // social card: the sky on the left, the words on the right
    drawSky(ctx, sky, skyView(H / 2 + 20, H / 2, H / 2 - 40, m.x, m.y), c, { k: 1.4, starLife: STAR_LIFE, earthLife: EARTH_LIFE, alpha: Math.min(1, c.trail * 1.5) });
    const x = H + 40;
    ctx.textAlign = 'left'; ctx.fillStyle = c.ink;
    ctx.font = `600 64px "EB Garamond", Garamond, Georgia, serif`; ctx.fillText('Unlawful Laws', x, 210);
    ctx.font = italic(38);
    ['Can your civilization', 'survive three suns?'].forEach((t, i) => ctx.fillText(t, x, 300 + i * 48));
    ctx.fillStyle = c.grey; ctx.font = '26px "Source Sans 3", system-ui, sans-serif';
    ctx.fillText('dan-li-o.github.io/3body', x, 470);
    return;
  }
  drawSky(ctx, sky, skyView(Wd / 2, H * 0.46, H * 0.4, m.x, m.y), c, { k: 2, starLife: STAR_LIFE, earthLife: EARTH_LIFE, alpha: Math.min(1, c.trail * 1.4) });
  ctx.fillStyle = c.ink; ctx.textAlign = 'center'; ctx.font = italic(40);
  ctx.fillText('Two suns close together, a third far out: a world that survives.', Wd / 2, H - 70);
}
