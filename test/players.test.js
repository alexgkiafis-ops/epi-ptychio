/* Random play. Kept apart from yard.test.js so the two run at the same time. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { drive, motor } from '../src/player/motor.js';
import { NORTH, SOUTH, SPAWN, WEST, world } from '../src/world/layout.js';

const DIRS = Array.from({ length: 12 }, (_, i) => [Math.sin(i / 12 * Math.PI * 2), Math.cos(i / 12 * Math.PI * 2)]);
function go(from, dx, dz, seconds) {
  const m = motor(from.x, from.z);
  Object.assign(m.body, { x: from.x, y: from.y, z: from.z });
  for (let t = 0; t < seconds; t += 1 / 60) drive(m, world, { x: dx, z: dz }, 1 / 60);
  return m.body;
}

test('forty clumsy players for a minute each never get stuck or thrown', () => {
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let n = 0; n < 40; n++) {
    const m = motor(SPAWN.x, SPAWN.z);
    let dir = [0, 1], dt = [1 / 144, 1 / 60, 1 / 30, 1 / 15][n % 4];
    for (let t = 0, next = 0; t < 60; t += dt) {
      if (t > next) { const a = rnd() * 7, on = rnd() > .1; dir = on ? [Math.sin(a), Math.cos(a)] : [0, 0]; next = t + .2 + rnd() * 1.6; }
      const x = m.body.x, z = m.body.z;
      drive(m, world, { x: dir[0], z: dir[1], jump: rnd() < dt * 1.2 }, dt);
      const hop = Math.hypot(m.body.x - x, m.body.z - z);
      assert.ok(hop < 6 * dt + .36, `thrown ${hop.toFixed(2)} m at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      assert.ok(m.body.x > WEST - 1 && m.body.x < 21 && m.body.z > NORTH - 1 && m.body.z < SOUTH && m.body.y > -.01, 'outside');
    }
    const best = Math.max(...DIRS.map(([dx, dz]) => { const b = go(m.body, dx, dz, .6); return Math.hypot(b.x - m.body.x, b.z - m.body.z); }));
    assert.ok(best > .5, `stuck at ${m.body.x.toFixed(2)}, ${m.body.z.toFixed(2)}`);
  }
});
