// One Top, One Mirror: "other spin, same end" and "same spin, other end" rest on these.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ring, mirror, phaseAt, exit, seen } from '../../widgets/one-top/model.js';
const close = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
test('the drawn image really is the mirror image of our top, at every moment', () => {
  for (let t = 0; t < 6; t += 0.37) for (const off of [0, 1, 2.5]) {
    const ours = mirror(ring(phaseAt(t, 1) + off, 0)), image = ring(phaseAt(t, -1) + Math.PI - off, 0);
    assert.ok(close(ours, image));
  }
  assert.ok(close(mirror(exit(0)), exit(0)));
});
test('upright: other spin, same end', () => { assert.equal(seen(1, 0), 1); assert.equal(seen(-1, 0), -1); assert.ok(exit(0)[2] < 0); });
test('turned over: same spin, other end', () => { assert.equal(seen(-1, Math.PI), seen(1, 0)); assert.ok(exit(Math.PI)[2] > 0 && exit(0)[2] < 0); });
test('our top spins counterclockwise from above and favors the lower end: opposite the spin, as Wu found', () => { assert.equal(seen(1, 0), 1); assert.ok(close(exit(0), [0, 0, -1])); });
