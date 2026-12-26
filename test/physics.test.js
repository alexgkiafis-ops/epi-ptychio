import test from 'node:test';
import assert from 'node:assert/strict';
import { body, box, cast, circle, floorAt, move, poly, raft, turned } from '../src/engine/physics.js';

const near = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const run = (world, b, vx, vz, seconds, g = 20) => { for (let i = 0; i < seconds * 60; i++) { b.vx = vx; b.vz = vz; move(world, b, 1 / 60, g); } return b; };

test('a wall stops you at your own radius and lets you slide along it', () => {
  const world = { solids: [box(2, 4, -10, 10, 0, 3)] };
  const b = run(world, body(), 5, 1, 1);
  near(b.x, 2 - b.r); near(b.z, 1, .02);
  assert.equal(b.touching.length, 1); near(b.touching[0].nx, -1);
});

test('polygons work in either winding, and turned boxes match three.js rotation', () => {
  const cw = [[0, 0], [0, 2], [2, 2], [2, 0]], ccw = [...cw].reverse();
  for (const pts of [cw, ccw]) near(run({ solids: [poly(pts, 0, 2)] }, body(-2, 0, 1), 5, 0, 1).x, -.34);
  const s = turned(0, 0, 1, 4, Math.PI / 2, 0, 1); /* long side now along x */
  near(s.x1, 2); near(s.z1, .5);
  const q = turned(0, 0, 0, 2, Math.PI / 4, 0, 1); /* rotation.y = 45° sends +z towards +x */
  assert.ok(q.points.some(([x, z]) => x > .7 && z > .7));
});

test('corners and circles push along the shortest way out', () => {
  const b = run({ solids: [box(0, 2, 0, 2, 0, 2)] }, body(-.1, 0, -.1), 0, 0, .1);
  near(Math.hypot(b.x, b.z), b.r); near(b.x, b.z);
  const c = run({ solids: [circle(0, 0, 1, 0, 2)] }, body(-3, 0, .01), 5, 0, 1);
  near(Math.hypot(c.x, c.z), 1 + c.r, .01);
});

test('small ledges are climbed, taller ones need a jump, and you land on top', () => {
  const world = { solids: [box(1, 5, -2, 2, 0, .14)] };
  near(run(world, body(), 3, 0, 1).y, .14);
  const tall = { solids: [box(1, 5, -2, 2, 0, .4)] };
  near(run(tall, body(), 3, 0, 1).x, 1 - .34);
  const b = body(); b.vy = 6; b.grounded = false;
  run(tall, b, 3, 0, 1); near(b.y, .4); assert.ok(b.grounded);
});

test('walking off a ledge falls, stepping off a kerb does not', () => {
  const kerb = { solids: [box(-5, 1, -2, 2, 0, .14)] }, b = body(0, .14, 0);
  let air = 0;
  for (let i = 0; i < 40; i++) { b.vx = 3; move(kerb, b, 1 / 60, 20); air += !b.grounded; }
  assert.equal(air, 0); near(b.y, 0);
  const high = { solids: [box(-5, 1, -2, 2, 0, 1)] }, c = body(0, 1, 0);
  for (let i = 0; i < 60; i++) { c.vx = 3; move(high, c, 1 / 60, 20); air += !c.grounded; }
  assert.ok(air > 5); near(c.y, 0);
});

test('a stair of steps exactly one step high is walked up and down without a jump and without leaving the ground', () => {
  /* Heights as a lane from y 5 to y 1 has them: many of these sums round down. */
  const steps = Array.from({ length: 20 }, (_, i) => box(1 + i, 30, -2, 2, 0, 1 + (i + 1) * .2)), world = { floor: 1, solids: steps };
  const b = run(world, body(0, 1, 0), 3, 0, 8);
  near(b.y, 5);
  let air = 0;
  for (let i = 0; i < 60 * 9 && b.x > 0; i++) { b.vx = -3; move(world, b, 1 / 60, 20); air += !b.grounded; }
  near(b.y, 1); assert.equal(air, 0);
});

test('fast movement and long frames do not tunnel through walls', () => {
  const world = { solids: [box(2, 2.2, -10, 10, 0, 3)] };
  for (const dt of [1 / 240, 1 / 60, 1 / 10, .25]) {
    const b = body();
    for (let i = 0; i < 40; i++) { b.vx = 12; move(world, b, dt, 20); assert.ok(b.x < 2, `x ${b.x} at dt ${dt}`); }
  }
});

test('rays stop at walls, pillars and roofs, and ignore cam: false', () => {
  const world = { solids: [box(2, 4, -1, 1, 0, 3), circle(0, 5, 1, 0, 3), box(-3, -2, -1, 1, 0, 3, { cam: false }), box(-9, 9, -9, 9, 3.5, 4)] };
  near(cast(world, 0, 1, 0, 1, 0, 0, 10, .25), 1.75);
  near(cast(world, 0, 1, 0, 0, 0, 1, 10, .25), 3.75);
  near(cast(world, 0, 1, 0, -1, 0, 0, 10, .25), 10);
  near(cast(world, 0, 1, 0, 0, 1, 0, 10, .25), 2.25);
  near(cast(world, 0, 5, 0, 1, 0, 0, 10, .25), 10);
});

test('a world without a floor lets you fall as far as it says', () => {
  const w = { solids: [box(-1, 1, -1, 1, -.5, 0)], floor: -30 }, b = body(0, 0, 0);
  for (let i = 0; i < 30; i++) move(w, b, 1 / 60, 20);
  assert.equal(b.y, 0, 'on the platform');
  b.x = 5;
  for (let i = 0; i < 30; i++) move(w, b, 1 / 60, 20);
  assert.ok(b.y < -1 && !b.grounded);
  for (let i = 0; i < 300; i++) move(w, b, 1 / 60, 20);
  assert.equal(b.y, -30); assert.ok(b.grounded);
});

test('the floor is the highest top you could step onto', () => {
  const world = { solids: [box(0, 2, 0, 2, 0, .1), box(0, 2, 0, 2, 0, 1)] };
  near(floorAt(world, 1, 1, .3, 0), .1); near(floorAt(world, 1, 1, .3, 1), 1); near(floorAt(world, 5, 5, .3, 1), 0);
});

test('two riders share a moving floor, including on the way down, and take its speed into a jump', () => {
  const s = raft(0, 5, 0, 3, 1.8, .7), w = { floor: -10, solids: [], rafts: [s] }, riders = [body(0, 5), body(.5, 5)];
  for (let i = 1; i <= 20; i++) {
    s.to(i * .15, 5 - i * .26, i * .05);
    for (const [j, b] of riders.entries()) {
      move(w, b, .05, 20); assert.equal(b.floor, s); assert.ok(b.grounded);
      near(b.x, s.x + j * .5); near(b.z, s.z); near(b.y, s.y);
    }
  }
  const b = riders[0]; b.vy = 7; b.grounded = false;
  s.to(3.15, s.y + .1, 1.05); move(w, b, .05, 20);
  near(b.vx, 3); near(b.vz, 1); near(b.vy, 8); assert.ok(!b.grounded);
  move(w, b, .05, 20); near(b.vy, 7); near(b.vx, 3);
});

test('a raft catches falling feet between frames, never a head, a flank or the camera', () => {
  const s = raft(0, 2, 0, 3, 2), w = { solids: [], rafts: [s] };
  const b = body(0, 2.4); b.grounded = false; b.vy = -18;
  s.to(.12, 2.8, 0); move(w, b, .05, 20); near(b.y, 2.8); assert.equal(b.floor, s);
  near(floorAt(w, 0, 0, .3, 3), 2.8); near(cast(w, 0, 5, 0, 0, -1, 0, 8, .2), 8);
  s.to(.12, 2.8, 0);
  const c = body(0, 1); c.grounded = false; c.vy = 5; move(w, c, .05, 20); assert.ok(c.vy > 0);
  const d = body(-2, 2); d.vx = 20; move(w, d, .05, 20); near(d.x, -1); assert.ok(d.y < 2);
});

test('a current carries feet up to a wall, but you can walk off the end', () => {
  const s = raft(0, 1, 0, 2, 2); s.flowX = 2;
  const w = { solids: [box(1, 2, -2, 2, 0, 3)], rafts: [s] }, b = body(0, 1);
  run(w, b, 0, 0, 1); near(b.x, 1 - b.r);
  run(w, b, 0, 4, 1); near(b.y, 0); assert.equal(b.floor, null);
});
