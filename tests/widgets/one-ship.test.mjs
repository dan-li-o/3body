import { test } from 'node:test';
import assert from 'node:assert/strict';
import { START, NEAR, polar, keep, street, keeper } from '../../widgets/one-ship/model.js';
test('it starts where the keeper says: two miles, northeast', () => { assert.equal(keeper(START), '2.0 miles, northeast, 45°'); assert.equal(street(START), '1.4 miles east, 1.4 north'); });
test('all eight directions', () => {
  ['east', 'northeast', 'north', 'northwest', 'west', 'southwest', 'south', 'southeast'].forEach((w, i) => { const a = i * Math.PI / 4; assert.equal(keeper([2 * Math.cos(a), 2 * Math.sin(a)]), `2.0 miles, ${w}, ${i * 45}°`); });
  assert.equal(street([-1, -0.5]), '1.0 miles west, 0.5 south'); assert.equal(street([0, 2]), '0.0 miles east, 2.0 north');
});
test('the two addresses name the same spot', () => { for (const p of [[1.3, -0.7], [-2, 0.4], [-0.5, -1.9]]) { const { r, deg } = polar(p), a = deg * Math.PI / 180; assert.ok(Math.hypot(r * Math.cos(a) - p[0], r * Math.sin(a) - p[1]) < 1e-12); } });
test('the ship stays in the picture and off the lighthouse', () => { assert.deepEqual(keep([9, -9], 2.7, 1.9), [2.7, -1.9]); for (const p of [[0, 0], [0.1, -0.1]]) assert.ok(Math.abs(Math.hypot(...keep(p, 2.7, 1.9)) - NEAR) < 1e-9); });
