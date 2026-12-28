// The words and shades inside a picture, the same in every figure (README, "The same everywhere"):
//   name   what a picture shows: grey serif italic, at its top left
//   live   a number that changes: small grey sans
//   hint   how to start: orange serif italic, gone after the first use
//   SHADE  a region of possibilities: the accent at 17%
export const SERIF = '"EB Garamond", Garamond, Georgia, serif';
export const SANS = '"Source Sans 3", system-ui, sans-serif';
export const SHADE = 0.17;
export const alpha = (hex, a) => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };

function put(ctx, text, x, y, font, color, align, baseline) {
  ctx.save(); ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = baseline;
  ctx.fillText(text, x, y); ctx.restore();
}
export const name = (ctx, c, text, x = 0, y = 2, { align = 'left', baseline = 'top', px = 15 } = {}) => put(ctx, text, x, y, `italic ${px}px ${SERIF}`, c.grey, align, baseline);
export const live = (ctx, c, text, x, y, { align = 'right', baseline = 'top', px = 13, weight = 400, color = c.grey } = {}) => put(ctx, text, x, y, `${weight} ${px}px ${SANS}`, color, align, baseline);
export const hint = (ctx, c, text, x, y, { align = 'right', baseline = 'middle', px = 16 } = {}) => put(ctx, text, x, y, `italic ${px}px ${SERIF}`, c.accent, align, baseline);
