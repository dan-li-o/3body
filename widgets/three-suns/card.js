// The share card: the reader's own sky, one line, the book's address.
// 1080 × 1350 (portrait, the shape most social feeds show in full).
import { skyView, drawSky } from './draw.js';
import { centerOfMass } from '../engines/world.js';

export const CARD = { width: 1080, height: 1350 };

export function makeCard(sky, c, { line, ask, foot, starLife, earthLife }) {
  const cv = document.createElement('canvas');
  cv.width = CARD.width; cv.height = CARD.height;
  const g = cv.getContext('2d');
  g.fillStyle = c.paper; g.fillRect(0, 0, CARD.width, CARD.height);
  const m = centerOfMass(sky.S);
  drawSky(g, sky, skyView(540, 520, 440, m.x, m.y), c, { k: 2.2, starLife, earthLife, alpha: Math.min(1, c.trail * 1.6) });
  writeLines(g, c, line, ask, foot);
  return cv;
}

// Wrapped italic line + question, and the address in small sans at the foot.
export function writeLines(g, c, line, ask, foot, { x = 60, y = 1100, width = 960, size = 46, footY = 1305 } = {}) {
  g.fillStyle = c.ink; g.textAlign = 'left';
  g.font = `italic ${size}px "EB Garamond", Garamond, Georgia, serif`;
  let cur = '', yy = y;
  for (const w of line.split(' ')) {
    const t = cur ? `${cur} ${w}` : w;
    if (g.measureText(t).width > width) { g.fillText(cur, x, yy); cur = w; yy += size * 1.22; } else cur = t;
  }
  g.fillText(cur, x, yy);
  if (ask) g.fillText(ask, x, yy + size * 1.22);
  g.fillStyle = c.grey; g.font = `${Math.round(size * 0.6)}px "Source Sans 3", system-ui, sans-serif`;
  g.fillText(foot, x, footY);
}
