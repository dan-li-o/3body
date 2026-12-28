// The Demon's Table: what must hold however the pictures change.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { createRabbit, stepRabbit, poseRabbit, SAYS } from '../../widgets/demons-table/rabbit.js';
import { createTable, addBall, push, step, total } from '../../widgets/engines/pool-table.js';
const src = (f) => readFileSync(new URL(`../../widgets/demons-table/${f}.js`, import.meta.url), 'utf8');
test('the first shot is ordinary: it stays on the table, stops, and its energy is kept', () => {
  const T = createTable(2, 1, 0.032); T.mu = 0.5; const b = addBall(T, 0.45, 0.66); push(T, b, 1.55, -0.62); const E = total(T);
  for (let i = 0; i < 60 * 6; i++) step(T, 1 / 60); assert.ok(!b.vx && !b.vy); assert.ok(b.x > 0 && b.x < 2 && b.y > 0 && b.y < 1); assert.ok(Math.abs(total(T) - E) < 1e-9);
});
test('the rabbit never leaves the table until it is told to, and says each of its lines', () => {
  const R = createRabbit(1.2, 0.4), said = new Set();
  for (let i = 0; i < 60 * 40; i++) { stepRabbit(R, 1 / 60); const q = poseRabbit(R); assert.ok(q.x > 0.1 && q.x < 1.9 && q.y > 0 && q.y <= 1); if (q.say) said.add(q.say); }
  assert.deepEqual([...said].sort(), SAYS.filter(Boolean).sort()); R.leave = true; for (let i = 0; i < 60 * 6; i++) stepRabbit(R, 1 / 60); assert.ok(R.gone);
});
test('the pretend error boxes cannot do anything real', () => {
  const s = src('haunt').replace(/\/\/.*$/gm, ''); for (const bad of ['alert(', 'confirm(', 'prompt(', 'window.open', 'location', 'download', 'href', 'fetch(', 'requestFullscreen', 'beforeunload', 'localStorage']) assert.ok(!s.includes(bad), bad);
});
