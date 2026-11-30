// Every sentence "Make a world that can survive" (widgets/three-suns) says
// about suns, Earth and its civilization rests on one of these tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  build, advance, energy, merge, lum, star, sun, added, startRun, stepRun, play, age, earthTemp, light,
  centerOfMass, solution, shape, ADDED_MASS, WIN_YEARS, GRACE, DEAD_ZONE, FRAME,
} from '../../widgets/engines/world.js';

const at = (d, a) => [d * Math.cos(a), d * Math.sin(a)];
const ANGLES = Array.from({ length: 8 }, (_, k) => k * Math.PI / 4 + 0.3);
const round1 = (d, a) => play([sun(), added(...at(d, a))]);

test('our Sun alone: Earth at 15 °C, one orbit per year, a civilization reaches space', () => {
  const w = build([sun()]);
  assert.ok(Math.abs(earthTemp(w) - 15) < 0.01);
  advance(w, 1);
  assert.ok(Math.hypot(w.E.x, w.E.y - 1) < 0.001, 'back where it started after one year');
  const run = play([sun()]);
  assert.equal(run.outcome, 'won');
  assert.equal(age(run), 'Space');
});

test('the integrator keeps energy: a close pair over 10 years', () => {
  const w = build([sun(), added(0.2, 0)]);
  const e0 = energy(w); advance(w, 10);
  assert.ok(Math.abs((energy(w) - e0) / e0) < 1e-6);
});

test('an added sun has half the Sun\'s mass and gives one sixteenth of its light', () => {
  assert.equal(ADDED_MASS, 0.5);
  assert.ok(Math.abs(lum(ADDED_MASS) - 1 / 16) < 1e-12);
});

test('stars merge, keeping mass and momentum; kinetic energy goes to heat; the new star is far brighter', () => {
  const a = star(0, 0, 1, 'sun'), b = star(0.001, 0, 0.5, 'new');
  a.vx = 1; b.vx = -3; b.vy = 2;
  const ke = (s) => 0.5 * s.m * (s.vx ** 2 + s.vy ** 2);
  const [c] = merge([a, b], 0, 1);
  assert.equal(c.m, 1.5);
  assert.ok(Math.abs(c.m * c.vx - (a.m * a.vx + b.m * b.vx)) < 1e-12);
  assert.ok(Math.abs(c.m * c.vy - (a.m * a.vy + b.m * b.vy)) < 1e-12);
  assert.ok(ke(c) < ke(a) + ke(b));
  assert.ok(c.L > 4 * a.L, `merged star gives ${c.L.toFixed(2)}x the Sun's light`);
  assert.equal(c.id, 'sun', 'the merged star keeps the heavier one\'s name');
});

test('suns that touch never bounce: two falling straight together become one', () => {
  const w = { S: [star(-0.05, 0, 1, 'sun'), star(0.05, 0, 0.5, 'new')], E: { x: 0, y: 50, vx: 0, vy: 0 } };
  const ev = advance(w, 0.1);
  assert.ok(ev.includes('merged'));
  assert.equal(w.S.length, 1);
});

test('round 1: a second sun hugging the Sun (≤ 0.3 AU) lets Earth survive, at every angle', () => {
  for (const d of [0.05, 0.15, 0.3]) for (const a of ANGLES) assert.equal(round1(d, a).outcome, 'won', `d=${d} a=${a.toFixed(2)}`);
});

test('round 1: a second sun far away (≥ 4 AU) lets Earth survive, at every angle', () => {
  for (const d of [4, 5, 6]) for (const a of ANGLES) assert.equal(round1(d, a).outcome, 'won', `d=${d} a=${a.toFixed(2)}`);
});

test('round 1: in between (the dead zone, about Mercury\'s orbit to past the asteroid belt) Earth almost always dies', () => {
  assert.ok(DEAD_ZONE[0] <= 0.39 && DEAD_ZONE[1] >= 3.3, 'zone spans Mercury (0.39 AU) to the outer asteroid belt (about 3.3 AU)');
  for (const d of [0.5, 1, 1.5, 2, 2.5, 3]) {
    const dead = ANGLES.filter((a) => round1(d, a).outcome !== 'won').length;
    assert.ok(dead >= 7, `d=${d}: only ${dead}/8 died`);
  }
});

test('"Hugging the Sun, the new sun acts as part of it": Earth circles the pair as if it were one star', () => {
  const run = startRun([sun(), added(0.15, 0.05)]);
  let lo = Infinity, hi = 0;
  while (!run.outcome) {
    stepRun(run, FRAME);
    const c = centerOfMass(run.w.S), r = Math.hypot(run.w.E.x - c.x, run.w.E.y - c.y);
    lo = Math.min(lo, r); hi = Math.max(hi, r);
  }
  assert.equal(run.outcome, 'won');
  assert.ok(lo > 0.9 && hi < 1.15, `Earth stays ${lo.toFixed(2)}–${hi.toFixed(2)} AU from the pair`);
});

test('"The far sun barely bends Earth’s orbit": under 1% of Earth’s light, and Earth stays 0.9–1.1 AU from the Sun', () => {
  const run = startRun([sun(), added(-3.2, 3.2)]);
  let share = 0, lo = Infinity, hi = 0;
  while (!run.outcome) {
    stepRun(run, FRAME);
    const far = run.w.S.find((s) => s.id === 'new'), s0 = run.w.S.find((s) => s.id === 'sun');
    share = Math.max(share, far.L / ((far.x - run.w.E.x) ** 2 + (far.y - run.w.E.y) ** 2) / light(run.w));
    const r = Math.hypot(run.w.E.x - s0.x, run.w.E.y - s0.y); lo = Math.min(lo, r); hi = Math.max(hi, r);
  }
  assert.equal(run.outcome, 'won');
  assert.ok(share < 0.01, `far sun's share of Earth's light peaked at ${(100 * share).toFixed(2)}%`);
  assert.ok(lo > 0.9 && hi < 1.1, `Earth stays ${lo.toFixed(2)}–${hi.toFixed(2)} AU from the Sun`);
});

test('round 2: a third sun crowding a close pair can make two suns merge, and the brighter star burns Earth', () => {
  const run = play([sun(), added(0.2, 0, 'kept'), added(...at(0.1, 1.1))]);
  assert.ok(run.merges >= 1);
  assert.equal(run.outcome, 'burned');
});

test('"Show me one that works" only ever shows a winner', () => {
  for (const k of [0, 1]) assert.equal(play([sun(), added(...solution(1, k))]).outcome, 'won', `round 1, answer ${k}`);
  const kept = [];
  for (const r of [0.05, 0.1, 0.2, 0.3, 3.5, 4, 5, 6]) for (const a of [0.4, 1.97, 3.54, 5.11]) kept.push(at(r, a));
  for (const p of kept) {
    const run = play([sun(), added(...p, 'kept'), added(...solution(2, 0, p))]);
    assert.equal(run.outcome, 'won', `round 2 after a second sun at ${Math.hypot(...p).toFixed(2)} AU`);
  }
});

test('the closing line names the shape the reader built', () => {
  assert.equal(shape([[0.15, 0], [4.5, 0]]), 'pair');
  assert.equal(shape([[4.5, 0], [0.15, 0]]), 'pair');
  assert.equal(shape([[4.5, 0], [6, 0]]), 'wide');
  assert.equal(shape([[0.1, 0], [0.3, 0]]), 'close');
});

test('a civilization ends after about five weeks out of the comfort range, and ages run Stone to Space over the win', () => {
  assert.ok(Math.abs(GRACE * 365.25 / 7 - 5) < 0.3, 'GRACE is about five weeks');
  const run = startRun([sun()]);
  const seen = new Set();
  while (!run.outcome) { stepRun(run, FRAME); seen.add(age(run)); }
  assert.deepEqual([...seen], ['Stone', 'Bronze', 'Iron', 'Industrial', 'Space']);
  assert.ok(Math.abs(run.alive - WIN_YEARS) < 2 * FRAME);
});
