// The Pressure Gauge (margin figure): a few molecules jerk the piston, thousands hold it nearly still.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../engines/rng.mjs';
import { Gauge, FEW, MANY, YMAX, countAt } from '../../widgets/pressure-gauge/model.js';
import { MEAN } from '../../widgets/engines/gas.js';
const run = (n, seed, s = 6) => { const m = new Gauge(rng(seed), n); for (let i = 0; i < s * 60; i++) m.advance(1 / 60); return m; };
const width = (n) => Array.from({ length: 20 }, (_, k) => { const [a, b] = run(n, k + 1).range(); return b - a; }).sort((a, b) => a - b);
test('the slider runs from 3 to 10,000', () => { assert.equal(countAt(0), FEW); assert.equal(countAt(100), MANY); });
test('three molecules: the piston jerks over a wide range; ten thousand: it only trembles', () => {
  const few = width(FEW), many = width(MANY);
  assert.ok(few[2] > 0.3, `few: ${few[2]}`); assert.ok(many[19] < 0.12, `many: ${many[19]}`); assert.ok(few[10] > 6 * many[10]);
});
test('with thousands the piston sits at the average push', () => { for (let s = 1; s < 8; s++) assert.ok(Math.abs(run(MANY, s).f * YMAX / MEAN - 1) < 0.08); });
