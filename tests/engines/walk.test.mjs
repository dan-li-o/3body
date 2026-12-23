// Every sentence the Walk Straight widget says rests on a test here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, follow } from '../../widgets/engines/walk.js';
const FLAT = world(0), BALL = world(4), BIG = world(8);
const routes = (n) => { let r = ['W'], all = ['W']; for (let i = 1; i < n; i++) { r = r.flatMap((s) => [s + 'W', s + 'L']); all.push(...r); } return all; };

test('ball: three legs, three square corners, and you are home', () => {
  const { me, ground, map } = follow(BALL, 'WLWLW'); assert.ok(ground); assert.ok(!map);
  // the third corner: arriving, the way she first left is a square left turn from straight back
  const back = me.f.map((v) => -v), out = BALL.start().f;
  assert.ok(Math.abs(back.reduce((s, v, i) => s + v * out[i], 0)) < 1e-9);
});
test('flat: three legs are not enough; four make a square', () => { assert.ok(!follow(FLAT, 'WLWLW').ground); assert.ok(follow(FLAT, 'WLWLWLW').ground); });
test('flat: the map is always right (every route up to 11 moves)', () => { for (const r of routes(11)) { const c = follow(FLAT, r); assert.equal(c.ground, c.map, r); } });
test('ball: never turn, and you come home; on flat ground, never', () => {
  assert.ok(follow(BALL, 'WWWW').ground); assert.ok(follow(BIG, 'WWWWWWWW').ground);
  for (let n = 1; n < 40; n++) assert.ok(!follow(FLAT, 'W'.repeat(n)).ground);
});
test('bigger ball: the square does not close, though the map says it does', () => { const c = follow(BIG, 'WLWLWLW'); assert.ok(c.map); assert.ok(!c.ground); assert.ok(BIG.see(c.me, BIG.start().p)[2] > 0.3); });
test('small trips look flat: a square a tenth the size misses by under 1% of a leg', () => {
  let me = BIG.start(); for (let i = 0; i < 4; i++) me = BIG.left(BIG.ahead(me, 0.1));
  assert.ok(BIG.see(me, BIG.start().p)[2] < 0.01);
});
test('left is left: after a turn, the way she was facing is on her right', () => {
  for (const w of [FLAT, BALL]) { const s = w.start(), q = w.ahead(s, 0.3).p, [x, y] = w.see(w.left(s), q); assert.ok(Math.abs(x - 1) < 1e-9 && Math.abs(y) < 1e-9); }
});
