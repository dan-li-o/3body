// Every sentence the Whose Now? widget says rests on a test here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gamma, half, arrivals, gap, toPlatform, car } from '../../widgets/engines/train.js';
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} ${b}`), speeds = Array.from({ length: 80 }, (_, i) => (i + 1) / 100);
test('at rest, both agree: the two ends at the same moment', () => { near(gap(0), 0); });
test('moving: for her both at once, at every speed; for you the back always first', () => { for (const v of speeds) { const a = arrivals(v); assert.equal(a.hers.back, a.hers.front); assert.ok(a.yours.back < a.yours.front); } });
test('the faster the train, the bigger the gap', () => { for (let i = 1; i < speeds.length; i++) assert.ok(gap(speeds[i]) > gap(speeds[i - 1])); });
test('the light goes at one speed for you: it is where each wall is, when it gets there', () => { for (const v of speeds) { const { back, front } = arrivals(v).yours; near(car(v, back).back, -back); near(car(v, front).front, front); } });
test('one story, told twice: her two arrivals, put into your terms, are your two arrivals (Lorentz)', () => { for (const v of speeds) { const a = arrivals(v).yours; const [xb, tb] = toPlatform(v, -1, 1), [xf, tf] = toPlatform(v, 1, 1); near(tb, a.back); near(tf, a.front); near(xb, -a.back); near(xf, a.front); } });
test('what both agree on: the interval between the two arrivals', () => { for (const v of speeds) { const [xb, tb] = toPlatform(v, -1, 1), [xf, tf] = toPlatform(v, 1, 1); near((xf - xb) ** 2 - (tf - tb) ** 2, 4); } });
test('a real train: at 300 km/h, in a car 25 m long, the gap is under a tenth of a millionth of a millionth of a second', () => { const c = 299792458, v = 300 / 3.6 / c; assert.ok(gap(v) * 12.5 / c < 1e-13); });
test('to you the moving car is shorter, and why: her clocks say you marked the front first, then the back, a moment later', () => { for (const v of speeds) { assert.ok(half(v) < 1); const hers = (x, t) => gamma(v) * (t - v * x), c = car(v, 2); assert.ok(hers(c.front, 2) < hers(c.back, 2)); } });
