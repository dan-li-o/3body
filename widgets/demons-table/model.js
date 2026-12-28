// The Demon's Table: what each strike does, as geometry. No drawing here; tested in tests/widgets/demons-table.test.mjs.
// The table is 2 × 1. The number is written with straight strokes, the way a ball runs. Every shot after the
// first runs along a few strokes of the first number, joined by ordinary banks off the cushions, so the
// scribble on the felt already holds the number: when the other lines fade, it is what is left.
export const W = 2, H = 1;
export const WHITE = [0.12, 0.5], BLACK = [0.62, 0.5], R = 0.036;
export const POCKETS = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]];
export const FIRST = 1199;           // the first number
export const LAST = 1;               // it never reaches zero
export const HAND = 8;               // the numbers come after this many strikes, even if Run is never pressed
export const RUN = 12;               // shots in all when Run is pressed

const GLYPHS = {
  0: [.5, 0, 0, .25, 0, .75, .5, 1, 1, .75, 1, .25, .5, 0],
  1: [.15, .24, .6, 0, .6, 1],
  2: [0, .22, .5, 0, 1, .26, 0, 1, 1, 1],
  3: [0, 0, 1, 0, .4, .4, 1, .68, .55, 1, 0, .86],
  4: [.7, 1, .7, 0, 0, .68, 1, .68],
  5: [.95, 0, .1, 0, .05, .45, .6, .38, 1, .68, .55, 1, 0, .88],
  6: [.8, 0, 0, .6, .25, 1, .8, 1, 1, .7, .7, .45, .05, .6],
  7: [0, 0, 1, 0, .3, 1],
  8: [.5, .46, .05, .23, .5, 0, .95, .23, .5, .46, 0, .73, .5, 1, 1, .73, .5, .46],
  9: [.2, 1, 1, .4, .75, 0, .2, 0, 0, .3, .3, .55, .95, .4],
};
const BOX = { x: 0.27, y: 0.19, w: 0.32, h: 0.62, step: 0.43 };
export const digits = (n) => String(n).padStart(4, '0').split('').map(Number);
// The points of digit d in place i (0 to 3), on the table.
export function glyph(d, i) {
  const g = GLYPHS[d], out = [];
  for (let k = 0; k < g.length; k += 2) out.push([BOX.x + i * BOX.step + g[k] * BOX.w, BOX.y + g[k + 1] * BOX.h]);
  return out;
}
export function strokes(n) {
  return digits(n).flatMap((d, i) => { const g = glyph(d, i); return g.slice(1).map((p, k) => [g[k], p]); });
}

// What may happen. `mover`: which ball leaves the track. `out`: how it ends.
export const KINDS = {
  pocket: { out: 'pocket' },
  away: { out: 'stay' }, ceiling: { out: 'ceiling' }, sparrow: { out: 'you', shape: 'bird' }, light: { out: 'through' },
  rabbit: { out: 'leave', shape: 'rabbit' }, split: { out: 'stay' }, ghost: { out: 'stay', mover: 'white' },
  early: { out: 'stay' }, moved: { out: 'stay' }, cube: { out: 'stay', shape: 'cube' }, fish: { out: 'leave', shape: 'fish' }, grow: { out: 'stay' },
};
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// A fresh table: the order of results, different for every reader. The first is the ordinary one; the rabbit comes early.
export function createDemon(rnd) {
  const rest = shuffle(Object.keys(KINDS).filter((k) => k !== 'pocket' && k !== 'rabbit'), rnd);
  rest.splice(1 + Math.floor(rnd() * 2), 0, 'rabbit');
  return { rnd, deck: ['pocket', ...rest], struck: 0, left: shuffle(strokes(FIRST), rnd) };
}

// The next shot. `after`: how many more shots come after this one before the numbers do.
export function nextShot(D, after) {
  const { rnd } = D, kind = D.deck[D.struck % D.deck.length] ?? 'away'; D.struck++;
  const spec = KINDS[kind], from = spec.mover === 'white' ? WHITE : BLACK;
  if (kind === 'pocket') return { kind, spec, pts: [from, [2, 1]], keys: [false], aside: [] };
  const pts = [from], keys = [], add = (p, key = false) => { pts.push(p); keys.push(key); };
  if (kind === 'ghost') add([0.9, 0.5]);
  if (kind === 'moved') add([2 - R, 1 - R]);
  const take = D.left.splice(0, Math.ceil(D.left.length / (after + 1)));
  for (const [a, b] of take) {
    const [p, q] = rnd() < 0.5 ? [a, b] : [b, a];
    if (rnd() < 0.6) add(bank(pts[pts.length - 1], p, rnd));
    add(p); add(q, true);
  }
  const last = pts[pts.length - 1];
  if (spec.out === 'leave' || spec.out === 'through') { const up = rnd() < 0.5; add([0.5 + rnd(), up ? -0.35 : 1.35]); }
  else if (spec.out === 'you') add([0.6 + rnd() * 0.8, 1.6]);
  else { add(bank(last, [1, 0.5], rnd)); add([0.3 + rnd() * 1.4, 0.2 + rnd() * 0.6]); }
  const aside = kind === 'split' ? [0, 1, 2].map(() => [BLACK, bank(BLACK, [rnd() * 2, 0.5], rnd), [0.3 + rnd() * 1.5, 0.15 + rnd() * 0.7]]) : [];
  return { kind, spec, pts, keys, aside };
}
// Where a ball touches a long cushion on its way from p to q (equal angles, as on any table).
function bank(p, q, rnd) {
  const y = rnd() < 0.5 ? R : H - R, a = Math.abs(p[1] - y), b = Math.abs(q[1] - y);
  return [p[0] + (q[0] - p[0]) * (a / Math.max(1e-6, a + b)), y];
}

// The point a fraction u of the way along a path, and the direction there.
export function along(pts, u) {
  const L = lengths(pts); let s = Math.min(1, Math.max(0, u)) * L[L.length - 1], i = 1;
  while (i < pts.length - 1 && L[i] < s) i++;
  const d = L[i] - L[i - 1] || 1e-6, f = (s - L[i - 1]) / d, [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
  return { x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f, dx: (x1 - x0) / d, dy: (y1 - y0) / d, leg: i - 1, f };
}
export function lengths(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return L; }

// The number after n, and the places that change.
export function tick(n) {
  const to = Math.max(LAST, n - 1), a = digits(n), b = digits(to);
  const ch = b.map((_, i) => i).filter((i) => a[i] !== b[i]);
  return { to, changed: ch.length ? ch : [3] };
}
