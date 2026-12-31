// A page's social-media preview card (Open Graph / Twitter), 1200 × 630.
// Drawn by widgets/gallery/card.html for tools/social-cards.mjs; the art is a widget's own
// poster (poster.js, run through its real engine), so a card never goes stale with the widget.
//
//   framed: the poster on the left, the book's name and the page's title on the right
//           (readable as a small thumbnail in a feed)
//   bare:   the poster alone, centred on paper (like a screenshot of the widget's first frame)
//   text:   no widget: the book's name, the page's title and one line, for pages without one
import { SERIF, SANS } from '../core/labels.js';

export const size = { width: 1200, height: 630 };
const M = 48;                        // margin all round
const URL_TEXT = 'dan-li-o.github.io/3body';

// Wrap `text` to lines no wider than `max` in the current font.
function wrap(ctx, text, max) {
  const out = []; let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) { out.push(line); line = word; } else line = next;
  }
  if (line) out.push(line);
  return out;
}

// The largest font size (from `px` down) at which `text` fits in `maxLines` lines of width `max`.
function fit(ctx, text, max, maxLines, px, font) {
  for (; px > 24; px -= 2) {
    ctx.font = font(px);
    const lines = wrap(ctx, text, max);
    if (lines.length <= maxLines) return { px, lines };
  }
  ctx.font = font(px); return { px, lines: wrap(ctx, text, max) };
}

// Draw the poster into the box (x, y, w, h), scaled to fit and centred.
function art(ctx, c, poster, x, y, w, h) {
  const ps = poster.size, k = Math.min(w / ps.width, h / ps.height);
  const dw = ps.width * k, dh = ps.height * k;
  ctx.save();
  ctx.translate(x + (w - dw) / 2, y + (h - dh) / 2); ctx.scale(k, k);
  ctx.beginPath(); ctx.rect(0, 0, ps.width, ps.height); ctx.clip();
  poster.drawPoster(ctx, c, ps);
  ctx.restore();
}

// The words column: the book's name, a small label ("Chapter 1"), the title, an optional line, the address.
function words(ctx, c, { label, title, line }, x, w) {
  const { height: H } = size;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = c.grey; ctx.font = `600 22px ${SANS}`;
  ctx.fillText('UNLAWFUL LAWS', x, M + 40);
  let y = M + 40;
  if (label) { ctx.font = `italic 30px ${SERIF}`; y += 56; ctx.fillText(label, x, y); }
  const t = fit(ctx, title, w, line ? 3 : 4, 64, (px) => `500 ${px}px ${SERIF}`);
  ctx.fillStyle = c.ink; ctx.font = `500 ${t.px}px ${SERIF}`;
  y += label ? 24 : 40;
  for (const l of t.lines) { y += t.px * 1.12; ctx.fillText(l, x, y); }
  if (line) {
    const s = fit(ctx, line, w, 3, 34, (px) => `italic ${px}px ${SERIF}`);
    ctx.fillStyle = c.grey; ctx.font = `italic ${s.px}px ${SERIF}`;
    y += 22;
    for (const l of s.lines) { y += s.px * 1.2; ctx.fillText(l, x, y); }
  }
  ctx.fillStyle = c.grey; ctx.font = `24px ${SANS}`;
  ctx.fillText(URL_TEXT, x, H - M);
  ctx.textAlign = 'start';
}

// card: { style: 'framed' | 'bare' | 'text', label, title, line }; poster: a poster.js module (or null)
export function drawCard(ctx, c, card, poster) {
  const { width: W, height: H } = size;
  ctx.fillStyle = c.paper; ctx.fillRect(0, 0, W, H);
  if (card.style === 'bare' && poster) { art(ctx, c, poster, M, M, W - 2 * M, H - 2 * M); return; }
  if (card.style === 'text' || !poster) {
    // a thin accent rule where the art would be: the one orange thing on the card
    ctx.fillStyle = c.accent; ctx.fillRect(M + 24, M + 18, 6, H - 2 * M - 36);
    words(ctx, c, card, M + 72, W - 2 * M - 120);
    return;
  }
  const split = 690;                 // art on the left, words on the right
  art(ctx, c, poster, M, M, split - 2 * M, H - 2 * M);
  words(ctx, c, card, split + 8, W - split - M - 8);
}
