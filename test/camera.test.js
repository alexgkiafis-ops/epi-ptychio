/* The camera must stay inside the yard, whatever the player does with it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PITCH, follow, look, swing, track } from '../src/engine/camera.js';
import { box } from '../src/engine/physics.js';
import { drive, motor } from '../src/player/motor.js';
import { EAST, NORTH, ROOF_EAST, SOUTH, SPAWN, WEST, world } from '../src/world/layout.js';

const inside = (s, x, y, z) => y > s.y0 && y < s.y1 && (s.edges ? s.edges.every(e => (x - e.x) * e.nx + (z - e.z) * e.nz < 0) : Math.hypot(x - s.x, z - s.z) < s.r);
const solid = world.solids.filter(s => s.cam !== false && !s.veil);

function check(c, m, where) {
  const hit = solid.find(s => inside(s, c.x, c.y, c.z));
  assert.ok(!hit, `${where}: camera inside ${hit?.tag} at ${[c.x, c.y, c.z].map(v => v.toFixed(2))}`);
  assert.ok(c.x > WEST - 3 && c.x < 26 && c.z > NORTH - 1 && c.z < SOUTH, `${where}: camera outside at ${[c.x, c.y, c.z].map(v => v.toFixed(2))}`);
  assert.ok(c.y > .2 && c.y < ROOF_EAST + .4, `${where}: camera height ${c.y.toFixed(2)}`);
}

test('standing anywhere, looking anywhere', () => {
  let closest = 9, tight = 0, n = 0;
  /* Every .8 m, and also leaning on each wall, as close as the body gets. */
  const line = (a, b) => [a + .351, ...Array.from({ length: Math.ceil((b - a - .4) / .8) }, (_, i) => a + .4 + i * .8), b - .351];
  for (const x of line(WEST, EAST)) for (const z of line(NORTH, SOUTH)) {
    if (world.solids.some(s => s.y1 > .5 && x > s.x0 - .35 && x < s.x1 + .35 && z > s.z0 - .35 && z < s.z1 + .35)) continue;
    for (let yaw = 0; yaw < 6.28; yaw += .4) for (const pitch of [PITCH.min, 0, PITCH.start, .6, PITCH.max]) {
      const c = follow(yaw); c.pitch = pitch;
      track(c, world, { x, y: 0, z, yaw, moving: false }, 1 / 60, true);
      check(c, null, `at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      const d = Math.hypot(c.x - x, c.y - 1.38, c.z - z);
      closest = Math.min(closest, d); tight += d < 1.3; n++;
    }
  }
  console.log(`# ${n} views, closest ${closest.toFixed(2)} m, nearer than 1.3 m in ${(tight / n * 100).toFixed(2)}%`);
  assert.ok(tight / n < .01);
});

test('a minute of running and swinging the mouse and the arrows', () => {
  let seed = 3;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let n = 0; n < 12; n++) {
    const m = motor(SPAWN.x, SPAWN.z, SPAWN.yaw), c = follow(SPAWN.yaw), dt = [1 / 60, 1 / 25][n % 2];
    let a = 0, spin = 0, keys = [0, 0];
    for (let t = 0; t < 60; t += dt) {
      if (rnd() < dt) a = rnd() * 7;
      if (rnd() < dt) spin = (rnd() - .5) * 8;
      if (rnd() < dt * 2) spin = 0;
      if (rnd() < dt * 2) keys = [Math.floor(rnd() * 3) - 1, Math.floor(rnd() * 3) - 1];
      swing(c, ...keys, dt, 3);
      if (spin) { c.yaw += spin * dt; c.idle = 0; c.pitch = Math.max(PITCH.min, Math.min(PITCH.max, c.pitch + (rnd() - .5) * dt * 6)); }
      drive(m, world, { x: Math.sin(a), z: Math.cos(a), jump: rnd() < dt }, dt);
      track(c, world, { x: m.body.x + m.soft.x, y: m.body.y + m.soft.y, z: m.body.z + m.soft.z, yaw: m.yaw, moving: m.speed > 1 }, dt);
      check(c, m, `run ${n}, ${t.toFixed(1)} s`);
    }
  }
});

test('with his back to the wall of a small room he looks into it, and not at the floor', () => {
  const room = { solids: [box(-5, 5, .5, .8, 0, 3)] }, him = { x: 0, y: 0, z: 0, yaw: Math.PI, moving: false }, stands = narrow => { const c = follow(Math.PI); track(c, { ...room, narrow }, him, 1 / 60, true); return c; };
  assert.ok(stands().tilt > 1.1, 'as everywhere: it rises, and he sees his own head');
  const c = stands(() => .12); assert.ok(c.tilt < PITCH.start + .05 && c.y > 1.7 && c.z < .5, `level, over his head and before the wall: ${c.tilt.toFixed(2)}, ${c.y.toFixed(2)}`);
});

test('the arrow keys turn the same way as the mouse, and as far on a slow computer as on a fast one', () => {
  const far = c => [c.yaw, c.pitch - PITCH.start], close = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const mouse = follow(0); look(mouse, x * .1, y * .1);
    /* A quarter of a second on the key and then let go, at 60, 20 and 10 pictures a second */
    const turned = [60, 20, 10].map(fps => {
      const c = follow(0), hold = fps === 10 ? [.1, .1, .05] : Array(fps / 4).fill(1 / fps);
      for (const dt of hold) swing(c, x, y, dt);
      for (let i = 0; i < fps; i++) swing(c, 0, 0, 1 / fps);
      const at = far(c);
      c.idle = 5; swing(c, 0, 0, 1 / fps);
      assert.ok(close(far(c), at) && c.idle === 5, 'it stops, and then leaves the camera to itself');
      return at;
    });
    assert.deepEqual(turned[0].map(v => Math.sign(+v.toFixed(3))), far(mouse).map(v => Math.sign(+v.toFixed(3))), `${x}, ${y}: same way as the mouse`);
    for (const t of turned) assert.ok(t.every((v, i) => Math.abs(v - turned[0][i]) < .004), `${x}, ${y}: ${turned.map(t => t.map(v => v.toFixed(4)))}`);
  }
});
