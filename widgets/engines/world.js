// World engine for the Welcome page's "Make a world that can survive"
// (widgets/three-suns). Pure math: no DOM, no drawing. Every claim the
// widget's words make is tested in tests/engines/world.test.mjs.
//
// Same integrator as nbody.js (velocity Verlet; the step shrinks in close
// encounters), but in astronomers' units, so the numbers mean something:
//   length: AU (the Earth–Sun distance)   time: years   mass: Suns
//   G = 4π², so Earth around the Sun takes exactly one year.
// Stars have mass, radius and brightness. Earth is a test particle: its mass,
// three millionths of the Sun's, is too small to move a star.
// Stars that touch MERGE, keeping momentum, as real stars do (V1309 Scorpii,
// 2008). Earth touching a star is swallowed (ZTF SLRN-2020, seen in 2020).
// They never bounce: stars are gas, not rubber.

export const G = 4 * Math.PI * Math.PI;
export const R_SUN = 0.00465;        // the Sun's radius in AU
const EPS2 = 1e-8;                   // softening of 0.0001 AU: only guards against division by zero

// Main-sequence rules of thumb (textbook approximations):
//   brightness L ≈ M^4 for 0.43–2 Suns, L ≈ 0.23 M^2.3 below that
//   radius     R ≈ M^0.8 Sun radii
export const lum = (M) => (M >= 0.43 ? M ** 4 : 0.23 * M ** 2.3);
export const rad = (M) => R_SUN * M ** 0.8;
export function star(x, y, m, id) { return { x, y, vx: 0, vy: 0, m, L: lum(m), r: rad(m), id }; }

// The rules of the game.
export const ADDED_MASS = 0.5;       // every added sun: half the Sun's mass, 1/16 of its light
export const WIN_YEARS = 4;          // years of good weather to reach the Space Age
export const COMFORT = [0, 40];      // °C
export const GRACE = 0.1;            // years outside the comfort range before the end (about five weeks)
export const AGES = [[0, 'Stone'], [1, 'Bronze'], [2, 'Iron'], [3, 'Industrial'], [4, 'Space']];

// A settled system: every body on a round orbit around the bodies nearer
// the Sun than itself. Earth starts at 1 AU, straight "up" from the Sun.
// Total momentum is zero, so the centre of mass stays put.
export function build(stars, earthAt = [0, 1]) {
  const S = stars.map((s) => ({ ...s, vx: 0, vy: 0 }));
  const E = { x: earthAt[0], y: earthAt[1], vx: 0, vy: 0, m: 0 };
  const all = [...S, E].sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
  for (let i = 1; i < all.length; i++) {
    const inner = all.slice(0, i);
    let M = 0, cx = 0, cy = 0, vx = 0, vy = 0;
    for (const b of inner) { M += b.m; cx += b.m * b.x; cy += b.m * b.y; vx += b.m * b.vx; vy += b.m * b.vy; }
    if (!M) continue;
    cx /= M; cy /= M; vx /= M; vy /= M;
    const b = all[i], dx = b.x - cx, dy = b.y - cy, r = Math.hypot(dx, dy);
    const v = Math.sqrt(G * (M + b.m) / r), ux = -dy / r, uy = dx / r, f = b.m / (M + b.m);
    b.vx = vx + ux * v * (1 - f); b.vy = vy + uy * v * (1 - f);
    for (const q of inner) { q.vx -= ux * v * f; q.vy -= uy * v * f; }
  }
  return { S, E };
}

function accel(S, E) {
  const a = S.map(() => [0, 0]);
  let rmin = Infinity;
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
    const dx = S[j].x - S[i].x, dy = S[j].y - S[i].y, r2 = dx * dx + dy * dy;
    rmin = Math.min(rmin, Math.sqrt(r2));
    const f = G / Math.pow(r2 + EPS2, 1.5);
    a[i][0] += S[j].m * dx * f; a[i][1] += S[j].m * dy * f;
    a[j][0] -= S[i].m * dx * f; a[j][1] -= S[i].m * dy * f;
  }
  const ae = [0, 0];
  if (!E.gone) for (const s of S) {
    const dx = s.x - E.x, dy = s.y - E.y, r2 = dx * dx + dy * dy;
    rmin = Math.min(rmin, Math.sqrt(r2));
    const f = G * s.m / Math.pow(r2 + EPS2, 1.5);
    ae[0] += dx * f; ae[1] += dy * f;
  }
  return { a, ae, rmin };
}

// Perfectly inelastic merger of stars i and j: mass adds, momentum is kept,
// the new star sits at their centre of mass and shines and swells by its new
// mass. Kinetic energy is not kept: in nature it becomes the outburst called
// a luminous red nova. (Real mergers also throw off a few percent of their
// mass; ignored here.) The merged star keeps the heavier one's id.
export function merge(S, i, j) {
  const A = S[i], B = S[j], M = A.m + B.m;
  const C = star((A.m * A.x + B.m * B.x) / M, (A.m * A.y + B.m * B.y) / M, M, A.m >= B.m ? A.id : B.id);
  C.vx = (A.m * A.vx + B.m * B.vx) / M; C.vy = (A.m * A.vy + B.m * B.vy) / M;
  return S.filter((_, k) => k !== i && k !== j).concat(C);
}

// Advance the world by T years. Returns what happened: 'merged', 'engulfed'.
export function advance(w, T, maxStep = 1 / 2000) {
  const events = [];
  let t = 0, { a, ae, rmin } = accel(w.S, w.E);
  while (t < T) {
    const dt = Math.min(T - t, maxStep, 0.0016 * Math.pow(Math.max(rmin, 1e-4), 1.5) + 1e-7);
    const { S, E } = w;
    for (let i = 0; i < S.length; i++) {
      S[i].vx += 0.5 * dt * a[i][0]; S[i].vy += 0.5 * dt * a[i][1];
      S[i].x += dt * S[i].vx; S[i].y += dt * S[i].vy;
    }
    if (!E.gone) { E.vx += 0.5 * dt * ae[0]; E.vy += 0.5 * dt * ae[1]; E.x += dt * E.vx; E.y += dt * E.vy; }
    ({ a, ae, rmin } = accel(S, E));
    for (let i = 0; i < S.length; i++) { S[i].vx += 0.5 * dt * a[i][0]; S[i].vy += 0.5 * dt * a[i][1]; }
    if (!E.gone) { E.vx += 0.5 * dt * ae[0]; E.vy += 0.5 * dt * ae[1]; }
    t += dt;
    if (!E.gone) for (const s of w.S) if (Math.hypot(s.x - E.x, s.y - E.y) < s.r) { E.gone = true; events.push('engulfed'); }
    outer: for (let i = 0; i < w.S.length; i++) for (let j = i + 1; j < w.S.length; j++) {
      const p = w.S[i], q = w.S[j];
      if (Math.hypot(p.x - q.x, p.y - q.y) < p.r + q.r) {
        w.S = merge(w.S, i, j); events.push('merged');
        ({ a, ae, rmin } = accel(w.S, w.E));
        break outer;
      }
    }
  }
  return events;
}

// Light reaching Earth, in units of what Earth gets from the Sun today.
export function light(w) {
  let F = 0;
  for (const s of w.S) F += s.L / ((s.x - w.E.x) ** 2 + (s.y - w.E.y) ** 2);
  return F;
}
// Earth's temperature in °C. T ∝ light^(1/4) is the standard equilibrium rule,
// calibrated so that today's light gives today's average, 15 °C.
export const earthTemp = (w) => 288 * Math.pow(light(w), 0.25) - 273;

export function centerOfMass(S) {
  let M = 0, x = 0, y = 0, vx = 0, vy = 0;
  for (const s of S) { M += s.m; x += s.m * s.x; y += s.m * s.y; vx += s.m * s.vx; vy += s.m * s.vy; }
  return { M, x: x / M, y: y / M, vx: vx / M, vy: vy / M };
}

// Has Earth left for good? Unbound (positive energy against all the stars'
// mass) and already beyond 8 AU.
export function earthFlung(w) {
  const c = centerOfMass(w.S), r = Math.hypot(w.E.x - c.x, w.E.y - c.y);
  const v2 = (w.E.vx - c.vx) ** 2 + (w.E.vy - c.vy) ** 2;
  return r > 8 && 0.5 * v2 - G * c.M / r > 0;
}

export function energy(w) {
  let E = 0;
  for (const s of w.S) E += 0.5 * s.m * (s.vx ** 2 + s.vy ** 2);
  for (let i = 0; i < w.S.length; i++) for (let j = i + 1; j < w.S.length; j++)
    E -= G * w.S[i].m * w.S[j].m / Math.hypot(w.S[j].x - w.S[i].x, w.S[j].y - w.S[i].y);
  return E;
}

// ----- one civilization ------------------------------------------------------
// The widget and the tests both play the game through these two functions,
// so what the tests check is exactly what the reader sees.
export function startRun(stars) {
  return { w: build(stars), alive: 0, out: 0, time: 0, merges: 0, outcome: null };
}
// Advance by dt years (the widget calls it once per frame). Sets run.outcome to
// 'won' | 'burned' | 'froze' | 'engulfed' | 'flung' when the run is decided.
export function stepRun(run, dt) {
  const ev = advance(run.w, dt);
  run.time += dt;
  run.merges += ev.filter((e) => e === 'merged').length;
  if (run.outcome) return ev;
  if (run.w.E.gone) { run.outcome = 'engulfed'; return ev; }
  if (earthFlung(run.w)) { run.outcome = 'flung'; return ev; }
  const T = earthTemp(run.w);
  if (T >= COMFORT[0] && T <= COMFORT[1]) { run.alive += dt; run.out = 0; if (run.alive >= WIN_YEARS) run.outcome = 'won'; }
  else { run.out += dt; if (run.out > GRACE) run.outcome = T > COMFORT[1] ? 'burned' : 'froze'; }
  return ev;
}
export function age(run) { let n = AGES[0][1]; for (const [t, a] of AGES) if (run.alive >= t) n = a; return n; }

// Play a whole run (tests, posters). The frame step matches the widget's.
export const FRAME = 1 / 200;
export function play(stars, { limit = 40 } = {}) {
  const run = startRun(stars);
  while (!run.outcome && run.time < limit) stepRun(run, FRAME);
  return run;
}

// ----- the reader's choices --------------------------------------------------
export const sun = () => star(0, 0, 1, 'sun');
export const added = (x, y, id = 'new') => star(x, y, ADDED_MASS, id);

// The answers "Show me one that works" plays (all tested):
// round 1 alternates a close companion and a far one; round 2 puts the third
// sun far away if the reader's second sun is close, and close if it is far.
export function solution(round, k = 0, kept = null) {
  if (round === 1) return k % 2 === 0 ? [0.15, 0.05] : [-3.2, 3.2];
  const a = Math.atan2(kept[1], kept[0]) + 2.2, r = Math.hypot(kept[0], kept[1]) < 1 ? 4.5 : 0.15;
  return [r * Math.cos(a), r * Math.sin(a)];
}

// What kind of three-sun system the reader built: 'pair' (one added sun
// inside Earth's orbit, the other outside: a tight pair and a distant third),
// or 'wide' (both added suns outside Earth's orbit), or 'close' (both inside).
export function shape(places) {
  const inside = places.filter(([x, y]) => Math.hypot(x, y) < 1).length;
  return inside === 1 ? 'pair' : inside === 0 ? 'wide' : 'close';
}

// The dead zone of round 1, as the Did-you-know line describes it: roughly
// from Mercury's orbit (0.39 AU) to just past the asteroid belt (about 3.3 AU).
export const DEAD_ZONE = [0.35, 3.5];
