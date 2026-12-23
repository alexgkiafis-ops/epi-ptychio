/* The thumb stick: which way it walks, and that turning back always answers at once. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { STICK } from '../src/config.js';
import { push } from '../src/engine/touch.js';

const near = (a, b) => Math.abs(a - b) < 1e-9;

test('a resting thumb does not walk, a pushed one walks at full speed whichever way it points', () => {
  for (const [dx, dy] of [[0, 0], [3, -4], [-6, 2]]) { const p = push({ x: 100, y: 300 }, 100 + dx, 300 + dy); assert.ok(!p.right && !p.ahead); }
  for (let a = 0; a < 6.28; a += .1) for (const d of [STICK * .3, STICK * .9, STICK * 4]) {
    const p = push({ x: 100, y: 300 }, 100 + Math.sin(a) * d, 300 - Math.cos(a) * d);
    assert.ok(near(p.right, Math.sin(a)) && near(p.ahead, Math.cos(a)), `${a.toFixed(1)} at ${d}: ${p.right}, ${p.ahead}`);
  }
});

test('the knob never leaves the stick, and the stick follows a thumb that goes too far', () => {
  const at = { x: 100, y: 300 };
  let p = push(at, 300, 300);
  assert.ok(near(p.dx, STICK) && near(p.dy, 0) && near(at.x, 300 - STICK) && near(at.y, 300));
  /* Coming back: past the middle after one STICK and a little, however far out the thumb had gone. */
  p = push(at, 300 - STICK * 1.3, 300);
  assert.equal(Math.sign(p.right), -1);
});
