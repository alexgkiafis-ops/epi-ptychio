/* «Όλοι οι χαρακτήρες έχουν τις ίδιες πόζες, περπατάνε γύρω από τα εμπόδια και χωράνε στο όριο.» */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { body, box, circle, move } from '../src/engine/physics.js';
import { NAMES, POSE, RATE, blank, gait } from '../src/people/poses.js';
import { LEDGE, clear, footing, free, glide, pace, route, stand } from '../src/people/steer.js';
import { createActor } from '../src/people/actor.js';
import { SPAWN, door, world as yard } from '../src/world/layout.js';

const S = { phase: .3, ...gait(.58), bounce: 1, swagger: 1, swing: 1 };
const numbers = q => Object.values(q).flat();

test('every pose of docs/engine.md exists, and gives a whole body at any moment', () => {
  assert.deepEqual(NAMES, ['idle', 'walk', 'run', 'talk', 'sit', 'sleep', 'cheer', 'sad', 'angry', 'point', 'hold', 'think', 'wave', 'stuck', 'knit', 'give', 'teach', 'write', 'show', 'mow', 'wipe', 'stoop', 'push', 'puff', 'hop']);
  const q = blank();
  for (const name of NAMES) for (let p = 0; p < 200; p++) {
    POSE[name](q, p / RATE, S);
    assert.ok(numbers(q).every(Number.isFinite), `${name} at pose ${p}`);
    assert.ok(q.fL[1] >= 0 && q.fR[1] >= 0, `${name}: a foot under the floor at pose ${p}`);
    assert.ok(q.squash > .7 && q.squash < 1.3 && q.hy > .5, `${name}: crushed at pose ${p}`);
  }
});

test('feet do not skate: a foot on the ground goes back exactly as fast as the body goes forward', () => {
  for (const leg of [.05, .3, .58, .9, 1.2]) {
    const g = gait(leg), q = blank(), style = { ...S, ...g };
    for (const [name, loop, stance] of [['walk', g.walk, .5], ['run', g.run, .36]]) {
      assert.equal(Math.round(loop * RATE), loop * RATE, 'a stride is a whole number of poses');
      const at = u => { POSE[name](q, u * loop, style); return q.fL[2] * leg; }, a = .1 * stance, b = .9 * stance;
      const speed = (at(a) - at(b)) / ((b - a) * loop);
      assert.ok(Math.abs(speed - g.speed[name]) < 1e-6 * (1 + speed), `${name} with legs of ${leg} m: ${speed} against ${g.speed[name]}`);
    }
    assert.ok(g.speed.run > g.speed.walk * 1.5);
  }
});

test('a way is found round a wall, and no way through a closed room', () => {
  const walls = { solids: [box(-.2, .2, -3, 3, 0, 2), circle(1.5, 0, .4, 0, 1)] }, from = { x: -2, z: 0 }, to = { x: 3, z: 0 };
  assert.ok(!clear(walls, from.x, from.z, to.x, to.z, .3));
  const way = route(walls, from, to, .3);
  assert.ok(way.whole && way.points.length >= 2, 'round the end of the wall');
  let here = from, length = 0;
  for (const p of way.points) { assert.ok(clear(walls, here.x, here.z, p.x, p.z, .3), 'every stretch is free'); length += Math.hypot(p.x - here.x, p.z - here.z); here = p; }
  assert.deepEqual(here, { ...to, y: 0 });
  assert.ok(length < 10.5, `no detour: ${length.toFixed(1)} m`);

  const cell = { solids: [box(-1, 1, -1, -.8, 0, 2), box(-1, 1, .8, 1, 0, 2), box(-1, -.8, -1, 1, 0, 2), box(.8, 1, -1, 1, 0, 2)] };
  const none = route(cell, { x: -4, z: 0 }, { x: 0, z: 0 }, .3);
  assert.ok(!none.whole, 'nobody gets into a closed room');
  assert.ok(none.points.length && Math.hypot(none.points.at(-1).x, none.points.at(-1).z) < 2.2, 'but they go as near as they can');
  assert.ok(free(cell, 0, 0, .3) && !free(cell, .9, 0, .3));
});

test('a place right before a wall is found from everywhere, however the squares fall that the way is thought in', () => {
  /* the window of the tolls: grandma stood before it and was told that there is no way, because the middle of a square was in the shelf */
  const shelf = { solids: [box(-1, 1, -1, 0, 0, 1.1), box(-.9, -.5, 1.2, 1.6, 0, 1)] };
  for (const r of [.17, .32]) for (const spare of [.02, .05]) for (let x = -4; x < 4; x += .53) for (let z = 1.9; z < 5; z += .47) {
    const to = { x: .1, z: r + spare }, way = route(shelf, { x, y: 0, z }, to, r); let here = { x, z };
    assert.ok(way.whole && Math.hypot(way.points.at(-1).x - to.x, way.points.at(-1).z - to.z) < 1e-9, `from ${x.toFixed(2)}, ${z.toFixed(2)}, ${r} m round`);
    for (const p of way.points) { assert.ok(clear(shelf, here.x, here.z, p.x, p.z, r), 'every stretch is free'); here = p; }
  }
  assert.ok(!route(shelf, { x: 3, y: 0, z: 3 }, { x: .1, z: .2 }, .32).whole, 'and into the shelf there is none');
});

test('in the yard: from the start to the door of Κ25, in no time', () => {
  const k25 = door('k25'), began = performance.now(), way = route(yard, SPAWN, { x: k25.x, z: k25.z + 1.4 }, .3);
  assert.ok(way.whole, 'the door can be reached');
  assert.ok(performance.now() - began < 750, 'worked out at once');
});

/* A stand-in for a model: the actor only needs its size, its speed and something to move. look: where it was last told to look. */
const model = () => ({ root: new THREE.Group(), hold: new THREE.Group(), strike(pose, t, extra) { this.strikes = (this.strikes ?? 0) + 1; this.look = extra.look && [...extra.look]; }, tall: 1.6, eye: 1.3, r: .28, gait: { speed: { walk: 1.2, run: 2.6 } } });
const play = (actors, secs, who, each) => { for (let t = 0; t < secs; t += 1 / 60) { const w = typeof who === 'function' ? who(t) : who; for (const a of actors) a.update(1 / 60, t, w); each?.(t); } };
/** What the console was told while `run` ran. */
function warnings(run) {
  const said = [], warn = console.warn;
  console.warn = (...a) => said.push(a.join(' '));
  try { run(); } finally { console.warn = warn; }
  return said;
}

/* A cistern: a floor with a pit of 3 m to the north and three islands in it, a balcony 1.2 high with six steps of .2 up to it,
   and a plank that can be laid to the first island. The tops of the steps are worked out as a place does it, 1.2 - .2 * n: one
   of them comes out a hair more than a step above the one before. */
function cistern() {
  const W = 9, D = 6, EDGE = -.6, PIT = -3, HIGH = 1.2, island = x => box(x - 1.5, x + 1.5, -5.1, -2.1, PIT, 0);
  const solids = [box(-W, W, EDGE, D, PIT, 0), box(-W - 2, W + 2, -D - 2, -D, PIT, 6), box(-W - 2, -W, -D, D + 2, PIT, 6), box(W, W + 2, -D, D + 2, PIT, 6), box(-W, W, D, D + 2, PIT, 6),
    box(-W, -5.8, 3, D, 0, HIGH), ...[0, 1, 2, 3, 4, 5].map(i => box(-5.8 + i * .4, -5.4 + i * .4, 4.2, D, 0, HIGH - .2 * (i + 1))), island(-5.4), island(0), island(5.4)];
  return { world: { floor: PIT, solids }, plank: box(-6, -4.8, -2.15, EDGE, -.12, 0), EDGE, PIT, HIGH };
}
/** Sends it and plays until it has an answer. low, high: how far down and up its feet went meanwhile. */
function send(a, x, z, o, secs = 30) {
  const walk = { there: null, secs: 0, low: a.y, high: a.y };
  a.walk(x, z, o).then(v => { walk.there = v; });
  /* the answer comes by a promise, so the frames are played in one go, and what they show is what it did until it stopped */
  for (; walk.secs < secs && a.walking; walk.secs += 1 / 60) { a.update(1 / 60, walk.secs, null); walk.low = Math.min(walk.low, a.y); walk.high = Math.max(walk.high, a.y); }
  return walk;
}
const near = (a, x, y, z, by = .02) => Math.hypot(a.x - x, a.z - z) < by && Math.abs(a.y - y) < 1e-6;
const where = a => [a.x, a.y, a.z].map(v => +v.toFixed(2)).join(', ');

test('stairs: the way follows the floor up and down steps of .2, and so do the feet', async () => {
  const { world, HIGH } = cistern(), r = .28 * .8;
  const up = route(world, { x: -3, z: 5 }, { x: -7.4, z: 4.4 }, r);
  assert.ok(up.whole && up.points.at(-1).y === HIGH, 'from the foot of the stairs to the balcony');
  assert.equal(glide(world, -3, 5, -7.4, 5, r), HIGH, 'straight up them');
  assert.ok(Number.isNaN(glide(world, -3, 3.5, -7.4, 3.5, r)), 'but not through the side of the balcony');
  const round = route(world, { x: -3, z: 2 }, { x: -7.4, z: 4.4 }, r);
  assert.ok(round.whole && round.points.length > 1 && round.points.some(p => p.z > 4 && p.x > -5.8 && p.y > 0), 'from beside it: round to the steps');
  const down = route(world, { x: -7.4, z: 3.4, y: HIGH }, { x: -7.4, z: 2 }, r);
  assert.ok(down.whole && down.points.at(-1).y === 0 && down.points.some(p => p.x > -5.8), 'and down by the steps, not over the rail');

  /* every step of the body is one of move(), which takes a stair of exactly .2 for a wall when the sum is rounded down */
  const b = body(-3, 0, 5, r, 1.4);
  for (let t = 0; t < 5; t += 1 / 60) { b.vx = -1.2; b.vz = 0; pace(world, b, 1 / 60, 20); }
  assert.ok(b.y === HIGH && b.x < -8, `feet climb all six: ${b.x.toFixed(2)}, ${b.y}`);

  const a = createActor({ id: 'owl', name: 'Η Κουκουβάγια', model: model(), x: -7.4, z: 4.4, y: HIGH, scene: new THREE.Group(), world, shadow: false });
  let w = send(a, -2, 5, { run: true });
  await null;
  assert.ok(w.there === true && near(a, -2, 0, 5), `down: ${where(a)}`);
  w = send(a, -7.4, 4.4, { run: true });
  await null;
  assert.ok(w.there === true && near(a, -7.4, HIGH, 4.4) && w.low === 0, `and up again: ${where(a)}`);
  assert.ok(w.secs < 3, `as fast as on the flat: ${w.secs.toFixed(1)} s`);
});

test('a pit: nobody walks into it. A way round is taken, and without one the walk says false from the edge', async () => {
  const { world, plank, EDGE } = cistern(), mouse = () => createActor({ id: 'mouse', name: 'Το Ποντίκι', model: { ...model(), tall: .9, r: .2 }, x: 3.4, z: 2.2, scene: new THREE.Group(), world, shadow: false });
  const none = route(world, { x: 3.4, z: 2.2 }, { x: 0, z: -3.6 }, .16);
  assert.ok(!none.whole && none.points.at(-1).z > EDGE - .1 && none.points.at(-1).y === 0, 'the way ends on the edge');
  assert.ok(free(world, 0, EDGE + .1, .16) && !free(world, 0, EDGE - .3, .16) && free(world, 0, -3.6, .16), 'the edge is floor, the gap is not, the island is');
  assert.ok(!free(world, 0, EDGE - .1, .16), 'and nobody plans to stand on a rim with the side of one foot');

  const a = mouse();
  let w, said = warnings(() => { w = send(a, 0, -3.6, { run: true }); });
  await null;
  assert.ok(w.there === false && w.secs < 4, `false, and soon: ${w.there} after ${w.secs.toFixed(1)} s`);
  assert.ok(w.low === 0 && a.y === 0 && a.z > EDGE - .1 && a.z < 0 && Math.abs(a.x) < .5, `it waits on the edge: ${where(a)}`);
  assert.ok(said.length === 1 && said[0].includes('Το Ποντίκι finds no way') && said[0].includes('0, -3.6'), `and the console knows: ${said}`);
  said = warnings(() => { w = send(a, 0, -3.6); });
  await null;
  assert.ok(w.there === false && w.secs === 0 && said.length === 0, 'asked again from there: false at once, and no second word about it');

  /* what a scene does with whoever found no way: there he is, on the island */
  a.place(0, -3.6);
  assert.ok(near(a, 0, 0, -3.6), `put on the island: ${where(a)}`);
  warnings(() => { w = send(a, 3, 2); });
  await null;
  assert.ok(w.there === false && w.low === 0 && a.y === 0 && Math.abs(a.x) < 1.5 && a.z < -2.1, `and from an island there is no way back either: ${where(a)}`);

  world.solids.push(plank); world.grid = null;
  const b = mouse();
  w = send(b, -5.4, -3.6, { run: true });
  await null;
  assert.ok(w.there === true && near(b, -5.4, 0, -3.6) && w.low === 0, `over the plank to the first island: ${where(b)}`);
  b.remove();

  /* walked into by the player at the very edge, it gives no more way than there is floor */
  const c = mouse();
  c.place(0, EDGE + .1);
  play([c], 3, t => ({ x: 0, y: 0, z: EDGE + .75 - Math.min(.6, t), moving: true }));
  assert.ok(c.y === 0 && c.z < EDGE - .05 && c.z > EDGE - .16, `shoved, it stops with a foot still on the edge: ${where(c)}`);
  /* and the player in its way along the edge does not send it round him through the air */
  c.place(3, EDGE + .25);
  let there = null, low = 0;
  c.walk(-3, EDGE + .25, { run: true }).then(v => { there = v; });
  play([c], 12, { x: 0, y: 0, z: EDGE + .35, moving: false }, () => { low = Math.min(low, c.y); });
  await null;
  assert.ok(low === 0 && there !== null && c.z > EDGE - .16, `it stays on the floor: ${there}, ${where(c)}`);
  /* nor does he push it over, walking into its side as it goes along the edge */
  c.place(1, EDGE + .15); there = null;
  c.walk(-3, EDGE + .15).then(v => { there = v; });
  play([c], 6, () => ({ x: c.x, y: 0, z: EDGE + .3, moving: true }), () => { low = Math.min(low, c.y); });
  await null;
  assert.ok(low === 0 && there === true, `it goes on along the edge: ${there}, ${where(c)}`);
  /* but if it is the floor that goes, it falls like anybody */
  const d = mouse();
  d.place(-5.4, -1.4);
  assert.ok(near(d, -5.4, 0, -1.4), 'on the plank');
  d.walk(-5.4, -3.6);
  play([d], .2);
  world.solids.splice(world.solids.indexOf(plank), 1); world.grid = null;
  play([d], 2);
  assert.ok(d.y === -3, `the plank is taken away: ${where(d)}`);
});

test('a ledge is stepped off, an edge is not, and where one floor is above another the walk says which', () => {
  /* ten steps going north up to a deck at 2 that has room under it, a ledge of .4, one of .7, and stairs as steep as a ladder */
  const solids = [box(-1, 1, -3, 3.6, 1.8, 2), ...Array.from({ length: 10 }, (_, i) => box(-1, 1, 6 - i * .3, 6.3 - i * .3, 0, .2 * (i + 1))),
    box(-9, -7, -1, 1, 0, .4), box(-9, -7, 3, 5, 0, .7), ...Array.from({ length: 8 }, (_, i) => box(12 + i * .1, 15, -1, 1, 0, .2 * (i + 1)))], world = { solids }, r = .22;
  const under = route(world, { x: 4, z: 8 }, { x: 0, z: 0 }, r), on = route(world, { x: 4, z: 8 }, { x: 0, z: 0, y: 2 }, r);
  assert.ok(under.whole && under.points.length === 1 && under.points[0].y === 0, 'without a height: the floor the straight way comes to');
  assert.ok(on.whole && Math.abs(on.points.at(-1).y - 2) < 1e-9 && on.points.some(p => p.z > 5), 'with one: up the steps and along the deck');
  const back = route(world, { x: 0, z: 0, y: 2 }, { x: 0, z: 1, y: 0 }, r);
  assert.ok(back.whole && back.points.at(-1).y === 0 && back.points.length > 2, 'and from the deck to the spot under it, all the way round');
  assert.ok(!route(world, { x: 4, z: 8 }, { x: 0, z: 0, y: 4 }, r).whole, 'a floor that is not there is not reached');

  assert.equal(LEDGE, .5);
  assert.equal(glide(world, -8, 0, -5, 0, r, .4), 0, 'off a ledge of .4');
  assert.ok(Number.isNaN(glide(world, -5, 0, -8, 0, r)), 'but not up it');
  assert.ok(Number.isNaN(glide(world, -8, 4, -5, 4, r, .7)), 'and not off one of .7');
  assert.ok(Math.abs(glide(world, 10, 0, 14, 0, r) - 1.6) < 1e-9 && glide(world, 14, 0, 10, 0, r, 1.6) === 0, 'treads of .1 are climbed, as the body climbs them');
  assert.equal(stand(world, -6.5, 0, r, 0), 0); assert.ok(Number.isNaN(stand(world, -7.1, 0, r, 0)) && stand(world, -7.1, 0, r, .4) === .4, 'what is a wall from below is a floor from above');

  /* where to put somebody who was at some height */
  assert.equal(footing(world, 0, 0, r, 0), 0, 'under the deck'); assert.equal(footing(world, 0, 0, r, 2), 2, 'on it'); assert.equal(footing(world, 0, 0, r, 6), 2, 'not in the air above it');
  assert.equal(footing(world, 0, 0, r, 1.5), 2, 'inside the deck: on it, where there is room');
  assert.equal(footing(world, -8, 0, r, 0), .4, 'inside a ledge: on top'); assert.equal(footing(world, -8, 4, r, 0), .7);
  assert.equal(footing({ floor: -3, solids: [box(-1, 1, -1, 1, -3, 0)] }, 0, 0, r, -3), 0, 'at the bottom of a pit, where an island stands: on the island');
  assert.equal(footing({ floor: -3, solids: [box(-1, 1, -1, 1, -3, 0)] }, 2, 0, r, 0), -3, 'and beside the island, the bottom');
});

test('place(x, z, yaw) is the floor that is there. With a height it is the word of the place, as it always was', () => {
  const { world, HIGH } = cistern(), a = createActor({ id: 'owl', name: 'Η Κουκουβάγια', model: model(), x: -2, z: 5, scene: new THREE.Group(), world, shadow: false });
  assert.deepEqual(warnings(() => {
    a.place(-7.4, 4.4); assert.ok(near(a, -7.4, HIGH, 4.4), `from the ground to a spot on the balcony: on it, ${where(a)}`);
    a.place(-2, 5, Math.PI); assert.ok(near(a, -2, 0, 5) && a.yaw === Math.PI, `and from the balcony to the ground: not in the air, ${where(a)}`);
    a.place(-4.4, 5); assert.ok(near(a, -4.4, HIGH - .2 * 4, 5), `on a step: ${where(a)}`);
    a.place(0, -3.6); assert.ok(near(a, 0, 0, -3.6), 'on an island');
    a.place(0, 0, 0, 2); assert.equal(a.y, 2); play([a], 1); assert.equal(a.y, 0, 'put in the air, it falls');
  }), [], 'nothing to tell about any of that');
  /* the doorman who sits behind his desk: the desk is solid, he is put in the middle of it with his feet on the ground */
  world.solids.push(box(4.72, 5.28, -.42, .82, 0, .78)); world.grid = null;
  let said = warnings(() => { a.place(5, .2, 0, 0); a.place(5, .2, 0, 0); });
  assert.ok(a.y === 0 && Math.abs(a.x - 5) > .28 + a.r * .7 && Math.abs(a.z - .2) < 1e-9, `pushed out beside it, on the ground: ${where(a)}`);
  assert.ok(said.length === 1 && said[0].includes('Η Κουκουβάγια was put at 5, 0.2, height 0') && said[0].includes(`at ${+a.x.toFixed(2)}, 0.2`), `and the console says so, once: ${said}`);
  said = warnings(() => a.place(5, .2));
  assert.ok(near(a, 5, .78, .2) && said.length === 0, `without a height he would stand on it: ${where(a)}`);
});

test('an actor walks round what is in the way, turns as it goes, and says if it could not get there', async () => {
  const world = { solids: [box(-.2, .2, -3, 3, 0, 2), box(8, 12, -1, -.8, 0, 2), box(8, 12, .8, 1, 0, 2), box(8, 8.2, -1, 1, 0, 2), box(11.8, 12, -1, 1, 0, 2)] }, scene = new THREE.Group();
  const a = createActor({ id: 'a', name: 'Α', model: model(), x: -2, z: 0, yaw: 0, scene, world, shadow: false });
  assert.equal(world.solids.length, 6, 'others cannot walk through it');
  let there = null, worst = 1;
  a.walk(3, 0).then(v => { there = v; });
  play([a], 12, null, () => { if (Math.abs(a.x) < .2 + a.r * .8 - .02 && Math.abs(a.z) < 3) worst = 0; });
  await null;
  assert.equal(there, true); assert.ok(worst, 'never inside the wall');
  assert.ok(Math.hypot(a.x - 3, a.z) < .01 && !a.walking);
  assert.ok(a.model.strikes > 100 && a.model.strikes < 12 * RATE + 2, `a pose ${RATE} times a second, not in every frame`);

  const said = warnings(() => { a.walk(10, 0).then(v => { there = v; }); });
  play([a], 20);
  await null;
  assert.ok(there === false && said.length === 1, 'the room is closed');
  assert.ok(!a.walking && (Math.abs(a.z) > 1 || a.x < 8 || a.x > 12) && Math.hypot(a.x - 10, a.z) < 2.3, `it waits outside, as near as it can: ${a.x.toFixed(1)}, ${a.z.toFixed(1)}`);

  /* a door shuts in its face while it is on its way */
  a.place(3, 0); there = null;
  a.walk(6, 0).then(v => { there = v; });
  play([a], .5);
  world.solids.push(box(4.4, 4.6, -30, 30, 0, 2)); world.grid = null;
  play([a], 6);
  await null;
  assert.ok(there === false && !a.walking && a.x < 4.4, `it stops before it, and says so: ${there}, ${a.x.toFixed(1)}`);
  world.solids.pop(); world.grid = null;
  a.remove();
  assert.equal(world.solids.length, 5); assert.equal(scene.children.length, 0);
});

test('the player who stands in the way is gone round, and if there is no way round him he is waited for: nobody treads on the spot, and nobody gives up', async () => {
  /* a passage nine tenths wide between two long walls, and he stands in the middle of it */
  const world = { solids: [box(-3, 3, .45, .75, 0, 2), box(-3, 3, -.75, -.45, 0, 2), box(-3.3, -3, -9, -.45, 0, 2), box(-3.3, -3, .45, 9, 0, 2), box(3, 3.3, -9, -.45, 0, 2), box(3, 3.3, .45, 9, 0, 2)] }, scene = new THREE.Group();
  const acts = [], m = model(), strike = m.strike; m.strike = function (pose, t, extra) { acts.push(pose); strike.call(this, pose, t, extra); };
  const a = createActor({ id: 'a', name: 'Α', model: m, x: -5, z: 0, yaw: 0, scene, world, shadow: false }), him = { x: 0, y: 0, z: 0, moving: false };
  let there = null, near2 = Infinity;
  a.walk(5, 0).then(v => { there = v; });
  play([a], 12, him, () => { near2 = Math.min(near2, Math.hypot(a.x - him.x, a.z - him.z)); });
  await null;
  assert.ok(there === null && a.walking && a.x < -.4 && a.x > -1.4, `it waits before him: ${there}, ${where(a)}`);
  assert.ok(near2 > a.r * .8 + .33, `and is never in him: ${near2.toFixed(2)}`);
  acts.length = 0; const at = [a.x, a.z]; play([a], 4, him);
  assert.ok(acts.every(p => p === 'idle') && Math.hypot(a.x - at[0], a.z - at[1]) < 1e-9, `it stands, and does not tread: ${[...new Set(acts)]}`);
  const to = a.yaw - Math.atan2(him.x - a.x, him.z - a.z); assert.ok(Math.abs(Math.atan2(Math.sin(to), Math.cos(to))) < .05 && m.look, `and looks at him: ${to.toFixed(2)} aside, ${m.look}`);
  play([a], 6, t => ({ x: Math.min(4.2, t * 2), y: 0, z: t > 2.1 ? Math.min(2, (t - 2.1) * 2) : 0, moving: true }));
  await null;
  assert.ok(there === true && near(a, 5, 0, 0), `he has made room, and it is there: ${there}, ${where(a)}`);
  /* but where there is room beside him it does not wait: a post on one side, the wall on the other, and the way that is left goes round the post */
  const yard2 = { solids: [box(-1, 1, .5, .8, 0, 2), box(-3, 3, -1.3, -1, 0, 2)] }, b = createActor({ id: 'b', name: 'Β', model: model(), x: -3, z: 0, scene, world: yard2, shadow: false });
  there = null; b.walk(3, 0).then(v => { there = v; });
  play([b], 14, { x: 0, y: 0, z: -.2, moving: false });
  await null;
  assert.ok(there === true && near(b, 3, 0, 0), `round the post: ${there}, ${where(b)}`);
});

test('through: whoever has to arrive goes straight there, through walls and over a pit, on the floor that is there, and never through the player', async () => {
  /* a closed room, a step up, a pit two metres wide, and behind it the floor again */
  const world = { floor: -3, solids: [box(-9, 4, -4, 4, -3, 0), box(6, 14, -4, 4, -3, 0), box(-1, 1, -1, -.8, 0, 2), box(-1, 1, .8, 1, 0, 2), box(-1, -.8, -1, 1, 0, 2), box(.8, 1, -1, 1, 0, 2), box(2, 3, -1, 1, 0, .2)] }, scene = new THREE.Group();
  const a = createActor({ id: 'a', name: 'Α', model: model(), x: -4, z: 0, scene, world, shadow: false }), high = {}, go = (x, o, who, each) => { let there = null; a.walk(x, 0, o).then(v => { there = v; }); play([a], 14, who, each); return () => there; };
  const no = go(0, {}, null); await null; assert.equal(no(), false, 'there is no way into the room');
  const yes = go(0, { through: true }, null); await null; assert.ok(yes() === true && near(a, 0, 0, 0), `straight in: ${where(a)}`);
  const over = go(9, { through: true, run: true }, null, () => { high[Math.round(a.x)] = Math.max(high[Math.round(a.x)] ?? -9, a.y); }); await null;
  assert.ok(over() === true && near(a, 9, 0, 0), `out again and over the pit: ${where(a)}`); assert.ok(Math.abs(high[3] - .2) < .02 && high[5] > -.01, `up on the step (${high[3]}), and she does not fall into the pit (${high[5]})`);
  /* he stands on the line in a passage: she waits before him as always, and goes on when he has gone */
  a.place(-8, 0, 0, 0); let there = null, least = 9; const him = { x: -4, y: 0, z: 0, moving: false }; a.walk(-1.5, 0, { through: true }).then(v => { there = v; });
  play([a], 6, him, () => { least = Math.min(least, Math.hypot(a.x - him.x, a.z - him.z)); }); assert.ok(least > a.r * .8 + .33, `never in him: ${least.toFixed(2)}`); play([a], 6, { ...him, z: 3 }); await null; assert.ok(there === true && near(a, -1.5, 0, 0), where(a));
  a.remove();
});

test('the player is stopped further off from a bird than anybody else, so that no beak is in a face, and he is never pushed', async () => {
  painted();
  const { cast } = await import('../src/people/cast.js'), { person } = await import('../src/people/people.js');
  const world = { solids: [] }, scene = new THREE.Group(), stand2 = (id, model, o) => createActor({ id, model, scene, world, shadow: false, give: 0, ...o });
  const g = cast('granny'), f = cast('fani'), dog = person({ species: 'dog' }), stork = person({ species: 'stork', build: 'tall' });
  assert.ok(g.berth > .65 && f.berth > f.girth + .2 && stork.berth > f.berth && dog.berth === undefined && person({ species: 'crow', build: 'mite' }).berth === undefined, `${g.berth} ${f.berth} ${stork.berth}`);
  const a = stand2('granny', g, { x: 0, z: 0 }), solid = world.solids[0], own = solid.r;
  play([a], .5, { x: 0, y: 0, z: 4, moving: false });
  assert.ok(Math.abs(solid.r - g.berth) < 1e-9 && solid.x1 - solid.x0 > 2 * g.berth - 1e-9, 'he is far away: as wide as she needs');
  /* somebody else walks by as close as ever */
  const m = stand2('mouse', { ...model(), tall: .9, r: .2 }, { x: -2, z: .55 }); let there = null, least = Infinity;
  m.walk(2, .55).then(v => { there = v; }); play([a, m], 6, { x: 0, y: 0, z: 6, moving: false }, () => { least = Math.min(least, Math.hypot(m.x - a.x, m.z - a.z)); }); await null;
  assert.ok(there === true && least < g.berth && least > own, `a mouse goes past her at ${least.toFixed(2)}`);
  /* she comes up to him and stops: the circle ends before him, and grows only when he goes */
  const him = { x: 0, y: 0, z: 3, moving: false }; a.walk(0, 2.25); play([a], .4, him); assert.equal(solid.r, own, 'on her way she is narrow'); play([a], 5, him);
  assert.ok(near(a, 0, 0, 2.25) && solid.r + .34 < .75 && solid.r >= own, `three quarters of a metre before him, and ${solid.r.toFixed(2)} round`);
  play([a], 1, { ...him, z: 3.2 }); assert.ok(solid.r > .5 && solid.r + .34 < .95, `he goes back a little: ${solid.r.toFixed(2)}`); play([a], 1, { ...him, z: 5 }); assert.ok(Math.abs(solid.r - g.berth) < 1e-9);
  a.remove(); m.remove(); assert.equal(world.solids.length, 0);
});

test('walk into somebody and they give way a little, then go back to their post', () => {
  const world = { solids: [] }, bumps = [];
  const a = createActor({ id: 'a', model: model(), x: 0, z: 0, scene: new THREE.Group(), world, shadow: false, bump: who => bumps.push(who.id) });
  play([a], 3, t => ({ x: 0, y: 0, z: 1.5 - Math.min(1, t), moving: true }));
  assert.ok(a.z < -.1 && a.z > -.46, `pushed ${(-a.z).toFixed(2)} m, never further than it gives`);
  assert.deepEqual(bumps, ['a']);
  play([a], 6, { x: 5, y: 0, z: 5, moving: false });
  assert.ok(Math.hypot(a.x, a.z) < .02, 'back where it stood');
});

test('whoever he goes on walking against steps out of his line, at its post or on its way, and is back where it belongs when he has gone. With give 0 it stays', async () => {
  /* he walks towards x1, z1 as long as he is not there, and is stopped as the physics stops him */
  const walks = (world, x, z, x1, z1) => { const b = body(x, 0, z), who = { x, y: 0, z }; return Object.assign(() => { const l = Math.hypot(x1 - b.x, z1 - b.z), go = l > .1 ? 1 / l : 0; who.wx = (x1 - b.x) * go; who.wz = (z1 - b.z) * go; b.vx = who.wx * 3; b.vz = who.wz * 3; move(world, b, 1 / 60, 20); return Object.assign(who, { moving: Math.hypot(b.x - who.x, b.z - who.z) * 60 > 1, x: b.x, z: b.z }); }, { b }); };
  for (const [give, gets] of [[.1, true], [0, false]]) {
    const world = { solids: [] }, a = createActor({ id: 'a', model: model(), x: 0, z: 0, scene: new THREE.Group(), world, shadow: false, give }), him = walks(world, 0, 1.6, 0, -9);
    play([a], .9, him); assert.ok(him.b.z > .4 && Math.abs(a.x) < .02, `at first it stands: ${where(a)}, he is at ${him.b.z.toFixed(2)}`);
    play([a], 2.6, him); assert.equal(him.b.z < -1.4, gets, `give ${give}: he is at ${him.b.z.toFixed(2)}, and it at ${where(a)}`); if (!gets) continue;
    assert.ok(Math.abs(him.b.x) < .7, `and he has walked straight on, nearly: ${him.b.x.toFixed(2)}`); play([a], 5, { x: 0, y: 0, z: -6, moving: false }); assert.ok(near(a, 0, 0, 0, .05), `at its post again: ${where(a)}`);
  }
  /* she tells him something before the box that he has to get to, and cannot step back from him, because the box is behind her */
  const world = { solids: [box(-.76, .76, -.32, .32, 0, 1)] }, g = createActor({ id: 'g', model: { ...model(), r: .4 }, x: .1, z: .66, scene: new THREE.Group(), world, shadow: false, give: .2 }), him = walks(world, 0, 2.4, 0, .7);
  g.talk(true); play([g], 4, him); assert.ok(him.b.z < .85 && Math.abs(him.b.x) < .6, `he is at the box: ${him.b.x.toFixed(2)}, ${him.b.z.toFixed(2)}, and she at ${where(g)}`);
  /* a passage nine tenths wide, and each of them wants to come out where the other came in */
  const narrow = { solids: [box(-3, 3, .45, .75, 0, 2), box(-3, 3, -.75, -.45, 0, 2), box(-3.3, -3, -9, -.45, 0, 2), box(-3.3, -3, .45, 9, 0, 2), box(3, 3.3, -9, -.45, 0, 2), box(3, 3.3, .45, 9, 0, 2)] }, w = createActor({ id: 'w', model: model(), x: -5, z: 0, scene: new THREE.Group(), world: narrow, shadow: false, give: .2 }), he = walks(narrow, 2.4, 0, -9, 0);
  let there = null; w.walk(5, 0).then(v => { there = v; }); play([w], 24, he); await null; assert.ok(he.b.x < -5, `he is out: ${he.b.x.toFixed(1)}`); assert.ok(there === true && near(w, 5, 0, 0), `and so is she: ${there}, ${where(w)}`);
});

test('two who talk stand 1.4 m apart: a step back and no jump. Whoever has a wall behind stays, and its circle keeps him off', () => {
  const him = { x: 0, y: 0, z: 1, moving: false }, gap = a => Math.hypot(a.x - him.x, a.z - him.z), open = { solids: [] };
  const a = createActor({ id: 'a', model: model(), x: 0, z: 0, scene: new THREE.Group(), world: open, shadow: false });
  let was = 0, most = 0;
  play([a], .5, him); assert.ok(near(a, 0, 0, 0), 'nobody talks: it stays where it is');
  a.talk(true); play([a], 1.5, him, () => { most = Math.max(most, Math.abs(a.z - was)); was = a.z; });
  assert.ok(gap(a) > 1.37 && gap(a) < 1.45 && most < .03, `${gap(a).toFixed(2)} m apart, at most ${most.toFixed(3)} in a picture`);
  a.talk(false); play([a], 9, { x: 9, y: 0, z: 9, moving: false }); assert.ok(near(a, 0, 0, 0, .05), `and at its post again when he has gone: ${where(a)}`);
  const walled = { solids: [box(-2, 2, -.6, -.3, 0, 2)] }, b = createActor({ id: 'b', model: model(), x: 0, z: 0, scene: new THREE.Group(), world: walled, shadow: false }), solid = walled.solids[1];
  b.talk(true); play([b], 1.5, him); assert.ok(b.z > -.12 && solid.r + .34 > gap(b) - .02 && solid.r + .34 < gap(b) + .1, `in front of the wall, ${b.z.toFixed(2)}, ${solid.r.toFixed(2)} round`);
});

test('whoever is carried may lean, and stands straight again on his own feet', () => {
  const m = model(), a = createActor({ id: 'a', model: m, x: 0, z: 0, scene: new THREE.Group(), world: { solids: [] }, shadow: false }), on = { x: 1, y: 1.4, z: 2, yaw: 0, ground: 1, lean: 0 };
  a.aboard(on); on.lean = .4; play([a], .1, null); assert.ok(Math.abs(m.root.rotation.x - .4) < 1e-6 && a.y === 1.4);
  a.place(0, 0, 0, 0); play([a], .1, null); assert.ok(Math.abs(m.root.rotation.x) < 1e-6);
  a.haste = 2; a.walk(9, 0); play([a], 2, null); const fast = a.x; a.place(0, 0, 0, 0); a.haste = 1; a.walk(9, 0); play([a], 2, null); assert.ok(fast > a.x * 1.7, 'whoever is left behind walks faster');
});

test('whoever talks turns to the player by itself, stays turned while he listens, and then stands as it stood', () => {
  const behind = { x: 0, y: 0, z: -2, moving: false }, gone = { x: 0, y: 0, z: -12, moving: false };
  const make = () => createActor({ id: 'a', model: model(), x: 0, z: 0, yaw: 0, scene: new THREE.Group(), world: { solids: [] }, shadow: false, give: 0 });
  const off = (a, yaw) => Math.abs(Math.atan2(Math.sin(a.yaw - yaw), Math.cos(a.yaw - yaw)));

  const a = make();
  play([a], 2, behind);
  assert.ok(a.yaw === 0 && a.model.look === null, 'nobody spoke: its back to the player');
  a.talk(true); play([a], 1, behind);
  assert.ok(off(a, Math.PI) < .05 && Math.abs(a.model.look[0]) < .05, `it turned round to speak: ${a.yaw.toFixed(2)}`);
  a.talk(false); play([a], 9, behind);
  assert.ok(off(a, Math.PI) < .05 && a.model.look, 'a question may wait for its answer as long as it likes: he is still there, and so are its eyes');
  play([a], 4, gone);
  assert.ok(off(a, 0) < .05 && a.model.look === null, `he has gone: it stands as it stood. ${a.yaw.toFixed(2)}`);

  const tidy = make();   /* a place that says look(null) when the talk is over, to be on the safe side */
  tidy.talk(true); play([tidy], 1, behind); tidy.talk(false); tidy.look(null); play([tidy], 4, gone);
  assert.ok(off(tidy, 0) < .05, 'look(null) is its own judgement again, not an order to stay as it is');

  const far = make();   /* called from across the room */
  far.talk(true); play([far], 1, gone); far.talk(false); play([far], 1, gone);
  assert.ok(off(far, Math.PI) < .05, 'it turns to whoever it calls');
  play([far], 3, gone);
  assert.ok(off(far, 0) < .05, 'and does not stare after him for ever');

  const told = make();
  told.look({ x: 5, z: 0 }); told.talk(true); play([told], 2, behind);
  assert.ok(off(told, Math.PI / 2) < .05, 'told to look elsewhere, it does');
  told.talk(false); told.look(null); play([told], 1, behind);
  assert.ok(off(told, Math.PI) < .05, 'left to itself again, it minds the player it was talking to');
  told.face(0, 5); play([told], 4, behind);
  assert.ok(off(told, 0) < .05 && told.model.look === null, 'turned some way, it stays so: it has other things to do than to listen');
  told.talk(true); play([told], 1, behind);
  assert.ok(off(told, Math.PI) < .05, 'until it speaks again');

  const clerk = make();
  clerk.look('ahead'); clerk.talk(true); play([clerk], 2, behind);
  assert.ok(clerk.yaw === 0 && clerk.model.look === null, 'ahead: it does not lift its eyes');

  const seated = make(), asleep = make(), beside = { x: 2, y: 0, z: .5, moving: false };
  seated.pose('sit'); seated.talk(true); asleep.pose('sleep'); asleep.talk(true);
  play([seated, asleep], 2, beside);
  assert.ok(seated.yaw === 0 && seated.model.look[0] > 1, 'on a chair only the head turns');
  assert.ok(asleep.yaw === 0 && asleep.model.look === null, 'and whoever talks in its sleep looks at nobody');
});

/* The real people need a canvas to be painted on. A blank one will do to count their triangles. */
const blankCanvas = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'canvas' ? c : (() => g), set: () => true }); c.getContext = () => g; return c; };
const painted = () => { globalThis.document ??= { createElement: blankCanvas }; };

test('a wrong name is never silent: the console gets it once, with the names that exist', async () => {
  painted();
  const { person, BUILDS, EXTRAS, POSES, SPECIES, TOPS } = await import('../src/people/people.js'), { CAST, role } = await import('../src/people/cast.js');
  const one = (said, wrong, right, what) => { const hits = said.filter(t => t.includes(`«${wrong}»`)); assert.equal(hits.length, 1, `${what}: ${JSON.stringify(said)}`); for (const name of right) assert.ok(hits[0].includes(name), `${what}: «${name}» is missing from «${hits[0]}»`); };

  assert.deepEqual(warnings(() => { person(); person({ species: 'cat', extras: 'glasses', marks: 'blush', shoes: 'bare', build: ['short', { tall: 1 }], eye: '#d6dc4a', tail: 'bushy' }); }), [], 'nothing to say about a look that is right');
  let said = warnings(() => { person({ species: 'dragon' }); person({ species: 'dragon' }); });
  one(said, 'dragon', SPECIES, 'an animal');
  said = warnings(() => person({ species: 'cat', top: 'cape', bottom: ['kilt', '#3d4f7a'], shoes: 'clogs', extras: ['monocle', 'glasses'], marks: ['mole'], build: 'huge', tail: 'forked' }));
  one(said, 'cape', TOPS, 'a top'); one(said, 'kilt', ['jeans', 'skirt'], 'a bottom'); one(said, 'clogs', ['sneakers', 'bare'], 'shoes'); one(said, 'monocle', EXTRAS, 'an extra');
  one(said, 'mole', ['freckles'], 'a mark'); one(said, 'huge', Object.keys(BUILDS), 'a build'); one(said, 'forked', ['bushy'], 'a tail');
  assert.equal(said.length, 7, 'and nothing about what was right');
  said = warnings(() => person({ specie: 'cat', build: { height: 2 }, fur: 'grey' }));
  one(said, 'specie', ['species', 'extras', 'frames'], 'a part of a look'); one(said, 'height', ['tall', 'round'], 'a measure'); one(said, 'grey', ['#'], 'a colour');

  let nobody;
  said = warnings(() => { nobody = role('nobody'); });
  one(said, 'nobody', Object.keys(CAST), 'a role');
  assert.ok(nobody.name === 'nobody' && nobody.voice && nobody.model.triangles > 300, 'and somebody comes all the same, so that the place does not fall');

  const a = createActor({ ...role('porter'), scene: new THREE.Group(), world: { solids: [] }, shadow: false });
  said = warnings(() => { a.pose('dance'); a.pose('dance'); a.pose('think'); a.look('heroo'); a.look('hero'); a.look('ahead'); a.model.strike('jig', 0); });
  one(said, 'dance', POSES, 'a pose'); one(said, 'jig', POSES, 'a pose struck'); one(said, 'heroo', ['hero', 'ahead'], 'a place to look');
  assert.equal(said.length, 3);
});

test('remove() gives back what the model held on the graphics card, but not what it carried', async () => {
  painted();
  const { role } = await import('../src/people/cast.js'), r = role('porter'), m = r.model, freed = new Set();
  const hung = new THREE.Mesh(new THREE.BufferGeometry()), carried = new THREE.Mesh(new THREE.BufferGeometry());
  const own = { body: m.body.geometry, line: m.line.geometry, paint: m.body.material, ink: m.line.material, picture: m.body.material.map, hung: hung.geometry }, steps = m.body.material.gradientMap;
  for (const [name, o] of [...Object.entries(own), ['carried', carried.geometry], ['steps', steps]]) o.addEventListener('dispose', () => freed.add(name));
  m.joints.head.add(hung);   /* as a place hangs a pencil behind an ear */
  const scene = new THREE.Group(), a = createActor({ ...r, scene, world: { solids: [] }, shadow: false });
  a.carry(carried);
  a.remove();
  assert.deepEqual([...freed].sort(), Object.keys(own).sort());
  assert.equal(scene.children.length, 0);
  m.free();   /* twice does no harm */
});

test('glasses and shades are one pair on every animal: down the nose of a long face, before the eyes of the others', async () => {
  painted();
  const { person, SPECIES } = await import('../src/people/people.js'), { coat, head } = await import('../src/people/heads.js'), long = SPECIES.filter(s => coat(s).perch);
  assert.deepEqual(long.sort(), ['bull', 'crow', 'donkey', 'goat', 'gull', 'sheep']);
  /* What a person has more than another: shapes are added in order, so it is the end of the list. */
  const added = (p, to) => { const at = p.body.geometry.getAttribute('position'), box = new THREE.Box3(), v = new THREE.Vector3(); for (let k = to.body.geometry.getAttribute('position').count; k < at.count; k++) box.expandByPoint(v.fromBufferAttribute(at, k)); return box; };
  const grey = ['#000000', '#000000', '#000000', '#000000'], middle = new THREE.Vector3();
  for (const species of SPECIES) {
    const bare = person({ species }), worn = person({ species, extras: ['glasses'] }), dark = person({ species, extras: ['shades'] }), { S, hipY, headY } = worn.measures;
    const eye = head(species, { S, C: { fur: grey, alt: grey }, look: {}, add() {}, base: [0, 0, 0] }).eyes[0].c[1] + hipY + headY;
    for (const [name, p] of [['glasses', worn], ['shades', dark]]) {
      assert.ok(p.triangles >= bare.triangles + 16 && p.triangles <= bare.triangles + 60 && p.triangles <= 700, `${species} with ${name}: ${p.triangles - bare.triangles} triangles more, ${p.triangles} in all`);
      assert.equal(p.root.children.filter(o => o.isMesh).length, 2, 'and no draw call more');
      const box = added(p, bare), drop = (eye - box.getCenter(middle).y) / S;
      assert.ok(Math.abs(box.max.x + box.min.x) < 1e-4 * S && box.max.x - box.min.x > .4 * S, `${species} with ${name}: one pair, the same on both sides, from ear to ear`);
      if (name === 'glasses' && long.includes(species)) assert.ok(drop > .1 && drop < .3, `${species}: it looks over its glasses, ${drop.toFixed(2)} heads under its eyes`);
      else assert.ok(Math.abs(drop) < .06, `${species} with ${name}: before its eyes, ${drop.toFixed(2)} heads off`);
    }
  }
});

test('the whole cast: two draw calls and at most 700 triangles each, 900 the one human, every pose without a crack', async () => {
  painted();
  const { CAST, cast, role } = await import('../src/people/cast.js'), { coat } = await import('../src/people/heads.js'), ids = Object.keys(CAST), kinds = new Set(), m = new THREE.Matrix4();
  assert.ok(ids.length >= 20, `${ids.length} characters`);
  assert.deepEqual(ids.filter(id => coat(CAST[id].look.species).most !== 700), ['maker']); assert.equal(coat('human').most, 900);
  for (const id of ids) {
    const c = CAST[id], p = cast(id);
    assert.ok(c.name && c.voice && c.line && c.line.split(/\s+/).length <= 45, id);
    assert.ok(p.triangles <= coat(c.look.species).most, `${id}: ${p.triangles} triangles`);
    assert.equal(p.root.children.filter(o => o.isMesh).length, 2, `${id}: body and outline`);
    for (const name of NAMES) for (const t of [.19, 1.31]) {
      p.strike(name, t, { look: [.8, -.2], talk: true, seat: t > 1 ? .45 : undefined });
      p.root.updateMatrixWorld(true);
      for (const b of Object.values(p.joints)) assert.ok(b.matrixWorld.elements.every(Number.isFinite), `${id} ${name} ${t}`);
    }
    p.strike('idle', 0); p.strike('idle', 0); p.root.updateMatrixWorld(true);
    for (const s of ['L', 'R']) { const y = m.copy(p.joints['foot' + s].matrixWorld).elements[13]; assert.ok(Math.abs(y - p.measures.ankle) < .012 * p.tall, `${id}: its feet are on the ground`); }
    kinds.add([c.look.species, JSON.stringify(c.look.build), JSON.stringify(c.look.top)].join());
  }
  assert.equal(kinds.size, ids.length, 'no two of them are the same animal in the same clothes');
  const r = role('porter');
  assert.deepEqual(Object.keys(r), ['id', 'name', 'voice', 'model']); assert.equal(r.name, 'Ο Πορτιέρης');
});

test('whoever has wings is a bird all over: an egg on thin legs with one wing from each shoulder, and no arm, hand or trousers', async () => {
  painted();
  const { person, SPECIES } = await import('../src/people/people.js'), { coat } = await import('../src/people/heads.js'), { BIRDS } = await import('../src/people/bird.js'), { cast } = await import('../src/people/cast.js');
  const birds = SPECIES.filter(s => coat(s).hands === 'wing').sort();
  assert.deepEqual(birds, ['crow', 'gull', 'owl', 'pigeon', 'stork']);
  assert.deepEqual(Object.keys(BIRDS).sort(), birds, 'each of them has an outline of its own');
  /* How many triangles follow a joint, and where a joint is. */
  const on = (p, name) => { const g = p.body.geometry, skin = g.getAttribute('skinIndex'), bone = Object.keys(p.joints).indexOf(name); let n = 0; for (let i = 0; i < g.index.count; i += 3) if (skin.getX(g.index.getX(i)) === bone) n++; return n; };
  const at = (p, n) => { p.root.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(p.joints[n].matrixWorld); };
  const struck = (p, pose, t, extra) => { for (let i = 0; i < 6; i++) p.strike(pose, t, extra); return p; };
  /* Which way a wing goes, from its shoulder along its own length: [to its left, up, forwards], each -1 to 1. */
  const way = (p, s) => { p.root.updateMatrixWorld(true); return new THREE.Vector3(0, -1, 0).transformDirection(p.joints['wing' + s].matrixWorld); };
  /* The same, built by the places of others: the class and the plateau, the tower. */
  const others = [{ species: 'owl', build: 'round', top: ['shirt', '#5f9a6a'], extras: ['papers'] }, { species: 'stork', build: 'tall', top: ['shirt', '#4a86b8'] },
    { species: 'gull', build: { tall: 1.5, round: .6 }, top: ['sweater', '#2f5d8a', '#f1ede2'], bottom: ['trousers', '#3a3a44'], shoes: ['boots', '#e8b21e'], extras: ['beanie'], hat: '#c8322a', hat2: '#f1ede2' }];
  const all = [...birds.map(species => person({ species })), ...['fani', 'crow', 'nerd', 'official', 'gull'].map(id => cast(id)), ...others.map(look => person(look))];

  for (const p of all) {
    const kind = p.look.species, M = p.measures, j = p.joints;
    assert.ok(p.triangles <= 700 && p.root.children.filter(o => o.isMesh).length === 2, `${kind}: ${p.triangles} triangles in two draw calls`);
    /* a foot is closed underneath: seen from below, as when it sits on the ground or lifts a foot, it has a sole and no hole */
    assert.ok(on(p, 'footL') === 30 && on(p, 'footR') === 30, `${kind}: a foot of two rings of five with both its ends`);
    /* whoever walks into it is stopped at its feathers and its wings, not inside them */
    assert.ok(p.girth >= M.armX && p.girth >= M.rz * .9 && p.girth > p.r * .78, `${kind}: its girth ${p.girth.toFixed(2)} holds the egg and the wings`);
    for (const s of ['L', 'R']) {
      for (const n of ['arm', 'fore', 'hand']) assert.ok(j[n + s] && on(p, n + s) === 0, `${kind}: nothing is drawn on its ${n}, but the joint is there for whoever moves it`);
      assert.ok(on(p, 'wing' + s) >= 20 && on(p, 'wing' + s) === on(p, 'wingL'), `${kind}: a wing is one piece, the same on both sides`);
      assert.ok(on(p, 'leg' + s) > 0 && on(p, 'shin' + s) > 0 && on(p, 'foot' + s) > 0, `${kind}: and it stands on legs`);
    }
    assert.ok(on(p, 'tail') > 0 && j.tail.parent === j.chest, `${kind}: a tail behind, on the egg`);
    /* an egg: wider and deeper than a body of that build, and deepest in front. A stork is slender, and its egg stands */
    const dog = person({ ...p.look, species: 'dog', extras: [], tail: undefined, pattern: undefined, ears: undefined });
    assert.ok(M.rx > dog.measures.rx * (kind === 'stork' ? .9 : 1) && M.rz > dog.measures.rz * 1.1 && M.bulge > 0, `${kind}: a round body with a breast`);
    assert.deepEqual([p.tall, p.eye, p.r, p.gait], [dog.tall, dog.eye, dog.r, dog.gait], `${kind}: as tall, as wide for the others and as fast as anybody of its build`);
    for (const n in dog.joints) if (/^(hips|chest|head|(arm|fore|hand|prop|leg|shin|foot)[LR])$/.test(n)) assert.ok(j[n], `${kind}: the joint ${n} of everybody`);

    /* at rest a wing lies down along the body and a little back. Pointing it is stretched out ahead, waving it is up */
    const held = p.look.extras?.some(e => ['papers', 'clipboard', 'phone', 'frappe', 'tupper', 'chalk'].includes(e));
    struck(p, 'idle', .4);
    if (!held) for (const s of ['L', 'R']) { const w = way(p, s); assert.ok(w.y < -.85 && w.z < .1, `${kind}: its ${s} wing hangs along its body, ${w.toArray().map(v => v.toFixed(2))}`); }
    struck(p, 'point', .4); assert.ok(way(p, 'R').z > .8, `${kind} points with a stretched wing`);
    struck(p, 'wave', .4); assert.ok(way(p, 'R').y > .6, `${kind} waves with a raised one`);
    /* what it presses to its breast with both wings is never left in the air: the left one keeps it, whatever the pose asks */
    const hugs = p.look.extras?.some(e => ['papers', 'tupper'].includes(e)), onChest = n => j.chest.worldToLocal(at(p, n)), kept = hugs && onChest('propL', struck(p, 'idle', .4));
    struck(p, 'cheer', .4); assert.ok(way(p, 'R').y > .4 && (hugs ? onChest('propL').distanceTo(kept) < .01 : way(p, 'L').y > .4), `${kind} cheers with both up, or with one if the other holds its papers`);
    if (hugs) for (const name of ['think', 'angry', 'hold', 'point', 'wave', 'teach']) assert.ok(onChest('propL', struck(p, name, .4)).distanceTo(kept) < .01, `${kind} ${name}: its left wing stays at the papers`);
    /* and what a wing holds is in the wing: in the middle of the blade, which is swept back from the line to its tip */
    for (const name of ['idle', 'point', 'wave', 'talk']) { struck(p, name, .4); for (const s of ['L', 'R']) { const q = j['wing' + s].worldToLocal(at(p, 'prop' + s)); assert.ok(Math.abs(q.x) < 1e-3 && q.y < 0 && q.z < -.02, `${kind} ${name}: the place where its ${s} wing holds is in the blade, ${q.toArray().map(v => v.toFixed(2))}`); } }
    struck(p, 'write', .4); assert.ok(way(p, 'R').z > .7 && way(p, 'R').y > 0, `${kind} writes with the tip of its wing, up at the board`);
    if (!held) { struck(p, 'show', .4); assert.ok(way(p, 'L').x > .7, `${kind} shows with its left wing held out`); }
    /* what it carries is in front of its breast with a wing at each side of it, and what it holds in one wing is at the end of that wing */
    const box = new THREE.Group(); p.hold.add(box); struck(p, 'idle', .4, { carry: true });
    const l = at(p, 'propL'), r = at(p, 'propR'), mid = p.hold.position, chest = at(p, 'chest');
    assert.ok(l.x > mid.x && r.x < mid.x && l.x - r.x < 2 * M.rx && mid.z - chest.z > M.rz * .9 && Math.abs(mid.y - l.y) < .15, `${kind}: both wings round what it carries, before its breast`);
    p.hold.remove(box);

    /* a wing grows out of the shoulder, in every pose: the ring at its upper end is in what the bird wears there, and what hangs on it is one piece with it */
    { const g = p.body.geometry, pos = g.getAttribute('position'), skin = g.getAttribute('skinIndex'), bones = Object.keys(j), v = new THREE.Vector3(), trunk = [], out = new THREE.Vector3();
      for (const name of ['idle', 'walk', 'talk', 'wave', 'cheer', 'point', 'sit']) {
        struck(p, name, .4, name === 'sit' ? { seat: .45 } : {}); p.root.updateMatrixWorld(true); p.body.skeleton.update();
        const there = k => p.body.getVertexPosition(k, new THREE.Vector3()), on2 = (n, k) => bones[skin.getX(k)] === n; trunk.length = 0;
        for (let i = 0; i < g.index.count; i += 3) { const q = [0, 1, 2].map(k => g.index.getX(i + k)); if (q.every(k => on2('chest', k))) trunk.push(new THREE.Triangle(...q.map(there))); }
        for (const s of ['L', 'R']) { let least = Infinity, n = 0; for (let k = 0; k < pos.count; k++) if (on2('root' + s, k)) { n++; v.copy(there(k)); for (const t of trunk) least = Math.min(least, t.closestPointToPoint(v, out).distanceTo(v)); } assert.ok(n >= 6 && least < .02, `${kind} ${name}: the upper end of its ${s} wing is ${(100 * least).toFixed(1)} cm beside it`); }
      } }

    /* in no pose a wing goes through the egg or what is worn on it: its middle line stays outside */
    const full = at(struck(p, 'point', .4), 'wingR').distanceTo(at(p, 'propR'));
    for (const name of NAMES) for (const [t, extra] of [[.3, {}], [1.1, { seat: .45 }], [.8, { carry: true }], [.5, { seat: .45, doze: { arms: 'crossed', nod: 30 } }], [.6, { seat: .45, doze: { arms: 'hang' } }]]) {
      struck(p, name, t, extra);
      for (const s of ['L', 'R']) for (const k of [.45, .7, 1]) {
        const a = j.chest.worldToLocal(at(p, 'wing' + s)), b = j.chest.worldToLocal(at(p, 'prop' + s)), c = a.lerp(b, k);
        if (c.y < 0 || c.y > M.T * .55) continue;
        assert.ok((c.x / M.rx) ** 2 + (c.z / M.rz) ** 2 > .6, `${kind} ${name}: its ${s} wing is in its body at ${c.toArray().map(v => v.toFixed(2))}`);
      }
      for (const s of ['L', 'R']) { const long = at(p, 'wing' + s).distanceTo(at(p, 'prop' + s)) / full; assert.ok(long < 1.1 && long > .6, `${kind} ${name}: a wing folds a little, it never grows: ${long.toFixed(2)}`); }
    }

    /* on a seat: the egg on it, the wings at its sides, the legs hanging in front */
    struck(p, 'sit', .4, { seat: .45 });
    const hips = at(p, 'hips');
    assert.ok(hips.y > .45 && hips.y < .45 + M.thigh && at(p, 'footL').z > hips.z + M.thigh * .5 && at(p, 'footL').y < .45, `${kind} sits on a chair as a bird does`);
    if (!held) for (const s of ['L', 'R']) assert.ok(way(p, s).y < -.8, `${kind}: with its wings at its sides`);
    /* a chair is made for somebody thin: the egg sits forwards on it, out of the backrest, and the tail is short and level under it */
    const rump = j.chest.worldToLocal(at(p, 'tail')).z, tip = new THREE.Vector3(0, -1, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), BIRDS[kind].tail[2] * Math.PI / 180).transformDirection(j.tail.matrixWorld);
    assert.ok(hips.z > 0 && hips.z <= .13 + 1e-9 && j.tail.scale.y === .5 && tip.y > -.3 && tip.y < .1 && tip.z < -.9, `${kind} on a chair: ${hips.z.toFixed(2)} forwards, its tail drawn in and level, ${tip.toArray().map(v => v.toFixed(2))}`);
    struck(p, 'sit', .4, { seat: .45, doze: { nod: 20, lean: 50 } });
    const slumped = new THREE.Vector3(0, -1, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), BIRDS[kind].tail[2] * Math.PI / 180).transformDirection(j.tail.matrixWorld);
    assert.ok(slumped.y < .1 && slumped.z < -.9, `${kind} asleep over a desk: its tail does not rise into the backrest, ${slumped.toArray().map(v => v.toFixed(2))}`);
    if (!held) for (const s of ['L', 'R']) assert.ok(way(p, s).y < -.75, `${kind} asleep over a desk: its wings hang from its shoulders, ${way(p, s).y.toFixed(2)}`);
    struck(p, 'idle', .4); assert.equal(j.tail.scale.y, 1, `${kind}: on its feet the tail is whole again`);
    void rump;

    /* a place that moves an arm by itself, as the hall does for whoever writes, takes the wing along */
    j.armR.rotation.set(-1.2, 0, 0); j.foreR.rotation.set(-.3, 0, 0);
    assert.ok(way(p, 'R').z > .8, `${kind}: the wing goes where the arm is put`);
  }

  /* clothes go round the breast, and there are no trousers: a top is a piece more, a bottom is nothing, shoes come with socks */
  for (const species of birds) {
    const bare = person({ species }), top = person({ species, top: ['hoodie', '#e8b43a'] }), legs = person({ species, top: ['hoodie', '#e8b43a'], bottom: ['jeans', '#3d4f7a'] }), shod = person({ species, shoes: 'sneakers' }), coat = person({ species, top: 'coat' });
    assert.ok(top.triangles > bare.triangles + 40, `${species}: a hoodie over its feathers, and its hood`);
    assert.equal(legs.triangles, top.triangles, `${species}: no trousers on thin legs`);
    assert.ok(shod.triangles > bare.triangles, `${species}: socks in its shoes`);
    assert.ok(coat.triangles > top.triangles - 12, `${species}: a coat is longer`);
    assert.ok(person({ species, tail: 'bushy' }).joints.tail.parent !== bare.joints.chest, `${species}: another tail if somebody asks for one`);
  }
  /* A stork's neck is its body's, not its head's: when the head drops, the neck stays in the shoulders. Nothing that turns with the head
     reaches further under its joint than a chin does, and the chest goes up to where the head begins. */
  for (const look of [{ species: 'stork' }, { species: 'stork', build: 'tall', top: ['shirt', '#4a86b8'] }, cast('official').look]) {
    const p = person(look), M = p.measures, g = p.body.geometry, pos = g.getAttribute('position'), skin = g.getAttribute('skinIndex'), names = Object.keys(p.joints), v = new THREE.Vector3();
    const headY = p.joints.head.position.y + M.hipY; let low = Infinity, high = -Infinity;
    for (let k = 0; k < pos.count; k++) { v.fromBufferAttribute(pos, k); if (names[skin.getX(k)] === 'head') low = Math.min(low, v.y); if (names[skin.getX(k)] === 'chest') high = Math.max(high, v.y); }
    assert.ok(low > headY - M.S * .2 && high >= headY && headY - M.hipY - M.T > M.S * .3, `a ${look.build ?? 'plain'} stork: its head ends ${(headY - low).toFixed(2)} under its joint, and its neck comes up to it from the egg`);
    assert.ok(M.T + M.thigh * .5 > M.rx * 1.6, `a ${look.build ?? 'plain'} stork: an egg that stands, ${(M.T).toFixed(2)} high on ${(M.rx * 2).toFixed(2)}`);
  }
  /* on a bird a bag has a strap of its own that lies on what it wears, and glasses have depth, to be seen from the side */
  const tri = look => person(look).triangles;
  assert.ok(tri({ species: 'gull', top: 'tracksuit', extras: ['bag'] }) >= tri({ species: 'gull', top: 'tracksuit' }) + 12 + 24, 'a bag and the strap it hangs from');
  assert.ok(tri({ species: 'owl', extras: ['glasses'] }) - tri({ species: 'owl' }) > tri({ species: 'dog', extras: ['glasses'] }) - tri({ species: 'dog' }), 'rims with a wall behind them');
  /* a scarf goes round the neck of a bird outside its coat: no corner of it is inside the egg in its clothes */
  {
    const { girth } = await import('../src/people/bird.js'), bare = person({ species: 'crow', build: 'thin', top: ['coat', '#3a3048'] }), p = person({ species: 'crow', build: 'thin', top: ['coat', '#3a3048'], extras: ['scarf'] });
    const pos = p.body.geometry.getAttribute('position'), v = new THREE.Vector3(), M = p.measures; let n = 0;
    /* the wings are made the same in both, so what is new are the corners of the scarf */
    const old = new Set(); { const q = bare.body.geometry.getAttribute('position'); for (let k = 0; k < q.count; k++) old.add(v.fromBufferAttribute(q, k).toArray().map(c => c.toFixed(4)).join()); }
    const solid = y => girth({ solid: [[0, M.rx * .4, M.rz * .4, 0, 0], [M.T * .56, M.rx * .95, M.rz * .92, 0, M.bulge], [M.T * 1.02, M.rx * .38, M.rz * .38, 0, 0]] }, y);
    for (let k = 0; k < pos.count; k++) { v.fromBufferAttribute(pos, k); if (old.has(v.toArray().map(c => c.toFixed(4)).join())) continue; n++; const y = v.y - M.hipY, [rx, rz, cz] = solid(y); assert.ok((v.x / rx) ** 2 + ((v.z - cz) / rz) ** 2 > .98, `a corner of the scarf is in the coat at ${v.toArray().map(c => c.toFixed(2))}`); }
    assert.ok(n >= 24, `the scarf has corners of its own: ${n}`);
  }
  /* what is held is at the end of a wing */
  for (const [thing, s] of [['phone', 'R'], ['clipboard', 'L'], ['frappe', 'R'], ['chalk', 'R']]) {
    const p = struck(person({ species: 'crow', extras: [thing] }), 'idle', .4), tip = at(p, 'prop' + s), shoulder = at(p, 'wing' + s);
    assert.ok(on(p, 'prop' + s) > 0 && tip.z > shoulder.z + .05, `${thing}: in its ${s} wing, held up before it`);
  }
  /* and what takes both is on its breast, in the middle, with the end of a wing at each side of it, however broad the bird is */
  for (const thing of ['papers', 'tupper']) for (const build of ['thin', 'student', 'round', 'official']) for (const species of birds) {
    const bare = person({ species, build }), p = struck(person({ species, build, extras: [thing] }), 'idle', .4), M = p.measures, g = p.body.geometry, v = new THREE.Vector3(), box = new THREE.Box3();
    for (let k = bare.body.geometry.getAttribute('position').count; k < g.getAttribute('position').count; k++) box.expandByPoint(v.fromBufferAttribute(g.getAttribute('position'), k));
    const l = p.joints.chest.worldToLocal(at(p, 'propL')), r = p.joints.chest.worldToLocal(at(p, 'propR')), size = box.getSize(new THREE.Vector3());
    assert.ok(Math.abs(box.min.x + box.max.x) < 1e-3 && box.min.z > M.rz * .8, `${species} ${build} with ${thing}: in the middle, before its breast`);
    assert.ok(Math.abs(l.x - size.x / 2) < .06 && Math.abs(r.x + size.x / 2) < .06 && l.z > box.min.z - .06 && l.z < box.max.z && l.y > box.min.y - M.hipY - .04 && l.y < box.max.y - M.hipY + .04, `${species} ${build} with ${thing}: a wing at each side of it, ${l.toArray().map(n => n.toFixed(2))} beside ${size.toArray().map(n => n.toFixed(2))}`);
  }
});

test('a bird stops whoever walks into it at its feathers, and a stork looks at somebody near with one eye, its beak beside him', async () => {
  painted();
  const { person } = await import('../src/people/people.js');
  const stand = model => { const world = { solids: [] }, a = createActor({ id: 'a', model, x: 0, z: 0, yaw: 0, scene: new THREE.Group(), world, shadow: false, give: 0 }); return { a, solid: world.solids[0] }; };
  const dog = person({ species: 'dog' }), owl = person({ species: 'owl', build: 'round', top: ['shirt', '#5f9a6a'], extras: ['papers'] }), bare = person({ species: 'owl', build: 'round' });
  assert.equal(stand(dog).solid.r, dog.r * .78, 'whoever is not a bird is as wide as he was');
  assert.equal(stand(owl).solid.r, owl.girth);
  assert.ok(bare.girth >= bare.measures.armX && owl.girth > bare.girth + .03 && owl.girth < owl.r * 2, `an owl is ${bare.girth.toFixed(2)} round, and ${owl.girth.toFixed(2)} with papers before it`);
  /* the tip of the beak, seen from the bird: [to its left, forwards] */
  const tip = m => { m.root.updateMatrixWorld(true); const h = new THREE.Vector3().setFromMatrixPosition(m.joints.head.matrixWorld), f = new THREE.Vector3(0, 0, 1).transformDirection(m.joints.head.matrixWorld); return [h.x + f.x * m.nose, h.z + f.z * m.nose]; };
  const stork = person({ species: 'stork', build: 'tall', top: ['shirt', '#4a86b8'] }), s = stand(stork).a, far = { x: 0, y: 0, z: 4, moving: false }, near = { x: 0, y: 0, z: 1, moving: false };
  s.look('hero');
  play([s], 2, far);
  assert.ok(stork.nose > .55 && Math.abs(tip(stork)[0]) < .08, `from four metres it looks straight at him: ${tip(stork).map(v => v.toFixed(2))}`);
  play([s], 2, near);
  assert.ok(Math.abs(tip(stork)[0]) > .3 && tip(stork)[1] < .62, `from one metre its beak is beside him, not in his face: ${tip(stork).map(v => v.toFixed(2))}`);
  const d = stand(dog).a; d.look('hero'); play([d], 2, near);
  assert.ok(Math.abs(dog.joints.head.rotation.y) < .02, 'and a dog looks at him as it always did');
});

test('Γιαγιά on her feet is the one of the yard: the same pieces at the same size, her knitting out only while she knits, and legs that reach the ground', async () => {
  painted();
  const { cast, role } = await import('../src/people/cast.js'), { art } = await import('../src/world/granny.js'), g = cast('granny'), yard = art();
  const drawn = () => g.body.geometry.drawRange.count / 3, at = n => { g.root.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(g.joints[n].matrixWorld); };
  assert.deepEqual(Object.keys(yard), ['body', 'shawl', 'neck', 'head', 'bun', 'beak', 'cere', 'glass', 'wing', 'leg', 'ring', 'slipper', 'needle', 'knitting'], 'what the yard draws her with');
  /* every piece of the yard is on her, corner for corner. Left out is only what is inside another piece and never seen: the top of the egg in her shawl, and the
     ends of neck, bun and beak in her head. Her leg has a ring more for the knee and her wing one for its bow, and her own are two lids and a tail */
  const of = name => yard[name][0].pos.length / 9, inside = (name, hidden) => { const p = yard[name][0].pos; let n = 0; for (let i = 0; i < p.length; i += 9) if ([1, 4, 7].every(k => hidden(p[i + k]))) n++; return n; };
  const gone = inside('body', y => y > .15) + inside('neck', y => y > .15) + inside('bun', y => y < -.09) + inside('beak', y => y < .01), KNEE = 2 * 5, BOW = 2 * 6, LIDS = 2 * 8, TAIL = 36;
  assert.equal(gone, 27 + 7 + 6 + 5);
  assert.equal(g.triangles, of('body') + of('shawl') + of('neck') + of('head') + of('bun') + of('beak') + of('cere') + 2 * of('glass') + 2 * (of('wing') + BOW) + 2 * (of('leg') + KNEE) + of('ring') + 2 * of('slipper') - gone + LIDS + TAIL, 'her body is the yard\'s, piece for piece');
  assert.ok(g.triangles <= 700, `${g.triangles} triangles`);
  assert.equal(g.root.children.filter(o => o.isMesh).length, 2, 'two draw calls');
  g.strike('idle', 0); g.strike('idle', 0);
  assert.equal(drawn(), g.triangles, 'on her feet the needles are put away');
  /* as large as on the kerb: there the middle of the egg is .5 of her units over the seat and her head 1.36, at .85 m a unit */
  const egg = at('chest').y, head = at('head').y;
  assert.ok(Math.abs(head - egg - .86 * .85) < .02, `from her middle to her head: ${(head - egg).toFixed(2)} m`);
  assert.ok(Math.abs(g.tall - 1.67) < .03 && g.eye < g.tall && g.eye > g.tall - .2 && g.r > .3, `${g.tall.toFixed(2)} m tall`);
  for (const s of ['L', 'R']) assert.ok(Math.abs(at('foot' + s).y - g.measures.ankle) < .02 && at('leg' + s).distanceTo(at('foot' + s)) > (g.measures.thigh + g.measures.shin) * .975, 'her legs stand straight under her, as they hang on the kerb');
  g.strike('walk', .2); g.strike('walk', .25);
  assert.ok(Math.max(at('footL').y, at('footR').y) > g.measures.ankle + .03, 'and one of them is lifted when she walks');
  g.strike('knit', 0, { seat: .42 }); g.strike('knit', .1, { seat: .42 });
  assert.equal(drawn(), g.triangles + 2 * of('needle') + of('knitting'), 'knitting: two needles and the cloth of the yard');
  assert.equal(g.line.geometry.drawRange.count, g.body.geometry.drawRange.count, 'and their outline');
  assert.ok(Math.abs(at('chest').y - (.42 + .5 * .85)) < .01, 'she sits on what she is given, as on the kerb');
  assert.ok(at('footL').y < .42 && at('footL').y > 0 && at('footL').z > .2, 'with her legs hanging in front of it');
  const uv = () => [...g.body.geometry.attributes.uv.array], before = uv();
  g.work(3); g.strike('knit', .2, { seat: .42 });
  assert.ok(drawn() > g.triangles + 2 * of('needle') + of('knitting') && drawn() <= g.triangles + 70, 'three regions done: three stripes at the end of it');
  assert.ok(uv().some((v, i) => v !== before[i]) && Math.abs(g.joints.stripes.scale.y - .6) < 1e-9);
  g.work(0); assert.deepEqual(uv(), before, 'none again');
  g.strike('talk', 0); assert.equal(drawn(), g.triangles, 'and when she gets up it is put away');
  const r = role('granny');
  assert.deepEqual([r.name, r.voice, typeof r.model.work, typeof r.model.free, r.model.hold.isGroup], ['Γιαγιά', 'peristera', 'function', 'function', true]);
});

/* How far a point is outside a piece made of rings with the same number of corners (loft): negative inside it, Infinity above and below it. */
const outside = piece => {
  const rings = new Map(); for (let i = 0; i < piece.pos.length; i += 3) { const [x, y, z] = piece.pos.slice(i, i + 3), k = y.toFixed(4), r = rings.get(k) ?? rings.set(k, { y, at: new Map() }).get(k); if (Math.hypot(x, z) > 1e-6) r.at.set(Math.round(Math.atan2(x, z) * 100), [x, z]); }
  const R = [...rings.values()].sort((a, b) => a.y - b.y).map(r => ({ y: r.y, at: [...r.at].sort((a, b) => a[0] - b[0]).map(e => e[1]) }));
  return p => {
    if (p.y < R[0].y || p.y > R.at(-1).y) return Infinity;
    let i = 1; while (i + 1 < R.length && R[i].y < p.y) i++;
    const a = R[i - 1], b = R[i], k = (p.y - a.y) / (b.y - a.y), c = a.at.map(([x, z], n) => [x + (b.at[n][0] - x) * k, z + (b.at[n][1] - z) * k]);
    return Math.max(...c.map(([x, z], n) => { const [u, w] = c[(n + 1) % c.length], l = Math.hypot(u - x, w - z), nx = (w - z) / l, nz = (x - u) / l, s = nx * (x + u) + nz * (z + w) < 0 ? -1 : 1; return s * ((p.x - x) * nx + (p.z - z) * nz); }));
  };
};

test('Γιαγιά: her wings grow out of the shawl at her shoulder and lie round her, never in the air and never in the wool, and she has a tail on her feet', async () => {
  painted();
  const { cast } = await import('../src/people/cast.js'), { art } = await import('../src/world/granny.js'), g = cast('granny'), yard = art(), U = .85, V = () => new THREE.Vector3();
  const shawl = outside(yard.shawl[0]), egg = outside(yard.body[0]), off = p => Math.min(shawl(p), egg(p));
  const names = Object.keys(g.joints), { position, skinIndex } = g.body.geometry.attributes, bones = g.body.skeleton.boneInverses, rest = V().setFromMatrixPosition(bones[names.indexOf('chest')].clone().invert());
  /* the corners of a wing by their place on the wing of the yard: how far down it, and which way from its middle: -1 its back edge, 1 its front edge */
  const wing = s => { const root = V().setFromMatrixPosition(bones[names.indexOf('wing' + s)].clone().invert()), own = names.map((n, i) => ['wing' + s, 'bend' + s, 'bow' + s, 'tip' + s].includes(n) ? i : -1);
    const all = []; for (let k = 0; k < position.count; k++) if (own.includes(skinIndex.getX(k))) all.push({ k, p: V().fromBufferAttribute(position, k).sub(root).divideScalar(U) });
    return [.02, -.25, -.425, -.6, -.86].map(y => { const ring = all.filter(c => Math.abs(c.p.y - y) < .001), z = ring.map(c => c.p.z), x = ring.map(c => c.p.x * (s === 'L' ? 1 : -1)); return { front: ring[z.indexOf(Math.max(...z))].k, back: ring[z.indexOf(Math.min(...z))].k, face: ring[x.indexOf(Math.max(...x))].k }; }); };
  const W = { L: wing('L'), R: wing('R') }, at = k => g.joints.chest.worldToLocal(g.body.getVertexPosition(k, V())).divideScalar(U);
  assert.ok(rest.y > .5);
  const FEET = NAMES.filter(n => !['sit', 'knit', 'give', 'puff'].includes(n));
  for (const name of FEET) for (let t = 0; t < 8; t += .25) {
    for (let i = 0; i < 4; i++) g.strike(name, t + i / 100);
    g.root.updateMatrixWorld(true); g.body.skeleton.update();
    for (const s of ['L', 'R']) {
      const R = W[s].map(r => ({ front: at(r.front), back: at(r.back) })), root = off(R[0].front.clone().lerp(R[0].back, .5));
      assert.ok(root < .04, `${name} at ${t}: the root of her ${s} wing is ${(root * U * 100).toFixed(1)} cm beside the shawl`);
      /* from its widest place on, both edges are over the wool and the egg, all the way to the tip: no hem goes through it */
      for (const edge of ['front', 'back']) for (let i = 1; i < 4; i++) for (let k = 0; k <= 8; k++) { const d = off(R[i][edge].clone().lerp(R[i + 1][edge], k / 8)); assert.ok(d > -.03, `${name} at ${t}: the ${edge} edge of her ${s} wing is ${(-d * U * 100).toFixed(1)} cm in the wool`); }
      if (['idle', 'walk', 'stuck', 'sleep', 'sad'].includes(name)) { const tip = R[4].front; assert.ok(off(tip) < .27, `${name}: a hanging wing lies along her, its tip is ${(off(tip) * U * 100).toFixed(0)} cm off`); }
    }
    assert.ok(Math.abs(g.joints.tail.scale.x - 1) < 1e-9, `${name}: her tail is there`);
  }
  g.strike('idle', 0); g.strike('idle', 0); g.root.updateMatrixWorld(true); g.body.skeleton.update();
  /* seen from in front a hanging wing is a bow round her: it turns a little at each of its rings and nowhere much, as an elbow would */
  for (const [s, side] of [['L', 1], ['R', -1]]) {
    const line = W[s].map(r => at(r.face)), way = line.slice(1).map((p, i) => Math.atan2(side * (p.x - line[i].x), line[i].y - p.y) * 180 / Math.PI), bends = way.slice(1).map((a, i) => way[i] - a);
    assert.ok(bends.every(b => b > 5 && b < 32), `the bends of her ${s} wing, from the shoulder down: ${bends.map(b => b.toFixed(0))} degrees`);
  }
  const tail = []; for (let k = 0; k < position.count; k++) if (names[skinIndex.getX(k)] === 'tail') tail.push(at(k));
  const end = tail.reduce((a, b) => b.z < a.z ? b : a);
  assert.ok(end.z < -.62 && end.y < -.1 && end.y > -.6 && egg(end) > .1, `it points back from under the knit, ${end.toArray().map(v => v.toFixed(2))}`);
  assert.ok(tail.some(p => egg(p) < 0), 'and grows out of the egg');

  /* on a seat she is the one of the kerb: no tail, and her wings straight, each corner where the yard has it */
  g.strike('knit', 0, { seat: .45 }); for (let i = 0; i < 8; i++) g.strike('knit', 0, { seat: .45 });
  g.root.updateMatrixWorld(true); g.body.skeleton.update();
  assert.ok(g.joints.tail.scale.x < .01, 'no tail to sit on');
  for (const [s, side] of [['L', 1], ['R', -1]]) {
    const stitch = g.joints['wing' + s].rotation.x + 64 * Math.PI / 180, m = new THREE.Matrix4().compose(V().set(side * .42, .42, .14), new THREE.Quaternion().setFromEuler(new THREE.Euler(-64 * Math.PI / 180 + stitch, 0, -side * 22 * Math.PI / 180)), V().set(1, 1, 1));
    assert.ok(Math.abs(stitch) < .11);
    const want = []; for (let i = 0; i < yard.wing[0].pos.length; i += 3) want.push(V().fromArray(yard.wing[0].pos, i).applyMatrix4(m));
    for (const [i, r] of W[s].entries()) for (const k of ['front', 'back']) {
      const p = at(r[k]), flat = i === 2 && at(W[s][1][k]).lerp(at(W[s][3][k]), .5);   /* the ring she has more lies in the straight line between its neighbours */
      assert.ok(flat ? flat.distanceTo(p) < 1e-4 : want.some(q => q.distanceTo(p) < 1e-4), `her ${s} wing at her needles is not the wing of the yard`);
    }
  }
});

test('an eye of a crow or an owl lies flat on the side of its head: seen from in front and from the side, and nothing of it from behind', async () => {
  painted();
  const { head } = await import('../src/people/heads.js'), { person } = await import('../src/people/people.js'), grey = ['#000000', '#000000', '#000000', '#000000'];
  for (const species of ['crow', 'owl']) {
    const parts = [], k = head(species, { S: 1, C: { fur: grey, alt: grey }, look: {}, add: (joint, s, picture, m) => parts.push([joint, s, m]), base: [0, 0, 0] }), [eye] = k.eyes, turn = Math.atan2(eye.Z[0], eye.Z[2]) * 180 / Math.PI;
    assert.ok(turn > 35 && turn < 60, `${species}: its eye looks ${turn.toFixed(0)} degrees to the side`);
    assert.equal(eye.side, 1);
    /* the skull by its outline, for whoever is behind it, straight or half to one side: the furthest it reaches there at each height */
    const skull = parts.find(q => q[1] === k.skin)[1].pos, reach = (list, a, y0, y1) => { let far = -Infinity; for (let i = 0; i < list.length; i += 3) if (list[i + 1] >= y0 && list[i + 1] <= y1) far = Math.max(far, list[i] * Math.cos(a) + list[i + 2] * Math.sin(a)); return far; };
    for (const [joint, s, m] of parts) if (joint === 'lidL' || joint === 'pupL' || joint === 'head' && s.pos.length === 8 * 9 && m && m.elements[12] > .1) {
      const c = joint === 'head' ? [0, 0, 0] : eye.c, pos = []; for (let i = 0; i < s.pos.length; i += 3) { const v = new THREE.Vector3().fromArray(s.pos, i).applyMatrix4(m); pos.push(v.x + c[0], v.y + c[1], v.z + c[2]); }
      for (const deg of [0, 20, 40]) assert.ok(reach(pos, deg * Math.PI / 180, -1, 2) < reach(skull, deg * Math.PI / 180, .1, .7) + .035, `${species}: from behind, ${deg} degrees aside, its ${joint} sticks out of its head`);
    }
    assert.ok(person({ species }).triangles <= 700);
  }
});

test('a stork that sleeps has no black round its eyes: from some metres away a pale lid in a black patch is an eye wide open', async () => {
  /* what a canvas is told to paint, colour by colour */
  const used = []; const own = globalThis.document; globalThis.document = { createElement: () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'canvas' ? c : k === 'ellipse' ? () => used.push(o.fillStyle) : (() => g), set: (o, k, v) => { o[k] = v; return true; } }); c.getContext = () => g; return c; } };
  try {
    const { head } = await import('../src/people/heads.js'), grey = ['#111111', '#222222', '#333333', '#444444'], made = look => { used.length = 0; const parts = [], k = head('stork', { S: 1, C: { fur: grey, alt: grey }, look, add: (joint, s) => parts.push([joint, s]), base: [0, 0, 0] }); return { k, parts, black: used.includes('#2a2a34') }; };
    const awake = made({}), nods = made({ face: { lids: .5 } }), asleep = made({ face: { lids: 1 } });
    assert.ok(awake.black && nods.black && !asleep.black, 'the patch is there as long as the eye is');
    assert.ok(awake.parts.some(([n]) => n === 'pupL') && !asleep.parts.some(([n]) => n === 'pupL') && asleep.parts.some(([n]) => n === 'lidL'), 'asleep: a lid, and nothing that looks');
  } finally { globalThis.document = own; }
});

test('aboard: whoever is carried stands exactly there, over no floor and through a wall, and then goes on by himself', async () => {
  const world = { floor: -3, solids: [box(-20, 20, 2, 2.3, -3, 4), box(-20, 20, 2.3, 9, -3, 1)] }, a = createActor({ id: 'fani', name: 'Η Φανή', model: model(), x: -5, z: 6, y: 1, scene: new THREE.Group(), world, shadow: false });
  const at = { x: 0, y: .56, z: 0, yaw: 1 };
  a.aboard(at);
  let worst = 0;
  /* a tenth of a second for each frame, as on a very slow computer: she does not sink into the deck in between */
  for (let t = 0; t < 3; t += .1) { at.x = t; at.y = .56 + .04 * Math.sin(t); at.z = Math.max(0, t - 1) * 1.6; a.update(.1, t, { x: at.x + .3, y: at.y, z: at.z, moving: true }); worst = Math.max(worst, Math.hypot(a.x - at.x, a.y - at.y, a.z - at.z), Math.abs(a.yaw - 1), Math.abs(a.model.root.position.y - at.y)); }
  assert.ok(worst < 1e-9, `never beside it, not even by a push or a wall: ${worst}`);
  a.place(3, 4, Math.PI, 1); at.x = 50; play([a], .5);
  assert.ok(near(a, 3, 1, 4), `off it, on the quay: ${where(a)}`);
  a.aboard(at); a.update(1 / 60, 9, null); assert.equal(a.x, 50);
  /* in the air between a boat and a pier its shadow is on the water, and not under its feet */
  { painted(); const scene = new THREE.Group(), e = createActor({ id: 'e', model: model(), x: 0, z: 0, scene, world: { solids: [] } }), on = { x: 1, y: 1.4, z: 2, yaw: 0, ground: 0 }, m = new THREE.Matrix4(), low = () => { scene.getObjectByName('shadows').getMatrixAt(0, m); return m.elements[13]; };
    e.aboard(on); e.update(1 / 60, 0, null); assert.ok(Math.abs(low() - .015) < 1e-6 && e.model.root.position.y === 1.4, `${low()}`);
    on.ground = undefined; e.update(1 / 60, .1, null); assert.ok(Math.abs(low() - 1.415) < 1e-6, 'and without a word about it at its feet'); e.remove(); }
  at.x = 3; at.y = 1; at.z = 5; a.update(1 / 60, 9.1, null);
  const w = send(a, 6, 5, { run: true });
  await null;
  assert.ok(w.there === true && near(a, 6, 1, 5), `sent away, she walks from where she was: ${where(a)}`);
});

/* ---------- The scythe (wear.js), the pose that goes with it, and whoever carries the sheaves ---------- */
test('who mows goes on with every stroke, and a foot on the ground stays where it is: the right one steps while the blade goes back, the left one before it comes', () => {
  for (const leg of [.3, .58, .9]) {
    const g = gait(leg), q = blank(), style = { ...S, ...g }, n = Math.round(g.mow * RATE), step = g.speed.mow * g.mow; let lifts = { fL: 0, fR: 0 };
    assert.equal(n, g.mow * RATE, 'a stroke is a whole number of poses'); assert.ok(g.mow >= 1 && g.mow <= 3 && step > .08 && step < .4, `legs of ${leg} m: ${g.mow} s, ${step} m`);
    for (let i = 0; i < n * 4; i++) {
      const t = i / RATE / 4, at = {}; POSE.mow(q, t, style); const up = { fL: q.fL[1], fR: q.fR[1] }, tool = [...q.tool]; for (const f of ['fL', 'fR']) at[f] = q[f][2] * leg + g.speed.mow * t;
      assert.ok(!(up.fL > 0 && up.fR > 0), `both feet in the air at ${t}`); assert.equal(tool[5], 1); assert.ok(tool[1] > .015 && tool[1] < .15, `the blade is ${tool[1]} of its length over the ground`);
      POSE.mow(q, t + 1 / RATE / 4, style);
      for (const f of ['fL', 'fR']) { if (up[f] > 0) lifts[f]++; else if (q[f][1] === 0) assert.ok(Math.abs(q[f][2] * leg + g.speed.mow * (t + 1 / RATE / 4) - at[f]) < 1e-9, `${f} skates at ${t}`); }
      /* the blade goes round from his right to his left while he pulls, and back the other way, higher */
      const next = q.tool; if (Math.atan2(next[0], next[2]) > Math.atan2(tool[0], tool[2]) + .05) assert.ok(tool[1] < .04, `it cuts at ${tool[1]} of its length over the ground`);
    }
    for (const f of ['fL', 'fR']) assert.ok(lifts[f] > 0 && lifts[f] < n * 4 * .25, `${f} is in the air for ${lifts[f]} of ${n * 4}`);
    POSE.idle(q, 1, style); assert.equal(q.tool[5], 0, 'no other pose says where it is');
  }
});

test('a scythe: both hands at its two grips, the blade flat over the ground and far from his legs. On his shoulder when he walks, beside him on its blade when he stands', async () => {
  painted();
  const { person } = await import('../src/people/people.js'), V = () => new THREE.Vector3();
  for (const build of ['student', 'thin', 'round', 'short', 'broad']) {
    const p = person({ species: 'dog', build, extras: ['straw', 'scythe'], seed: 3 }), j = p.joints, at = n => j[n].getWorldPosition(V()), grip = s => j.tool.localToWorld(V().fromArray(p.tool.grips[s]));
    const blade = () => [0, .5, 1].map(k => j.tool.localToWorld(V().set(p.tool.far * k, 0, -.16 * p.tool.far * k * k)));
    assert.ok(p.triangles <= 700, `${build}: ${p.triangles} triangles`); assert.equal(p.root.children.filter(o => o.isMesh).length, 2); assert.ok(p.tool.long > .5 * p.tall && p.tool.long < .8 * p.tall, 'made to his measure');
    assert.ok(grip('L').distanceTo(grip('R')) > .15 * p.tall, 'two grips');
    for (let i = 0; i < 6 * RATE; i++) {
      p.strike('mow', i / RATE); p.root.updateMatrixWorld(true); if (i < 4) continue;
      for (const s of ['L', 'R']) assert.ok(at('prop' + s).distanceTo(grip(s)) < .012, `${build}: his ${s} hand is ${(at('prop' + s).distanceTo(grip(s)) * 100).toFixed(1)} cm from its grip at pose ${i}`);
      for (const b of blade()) { assert.ok(b.y > .012 && b.y < .2, `${build}: the blade is ${(b.y * 100).toFixed(1)} cm over the ground at pose ${i}`); for (const f of ['footL', 'footR', 'shinL', 'shinR', 'hips']) assert.ok(Math.hypot(b.x - at(f).x, b.z - at(f).z) > .45, `${build}: the blade is at his ${f} at pose ${i}`); }
      assert.ok(at('propL').y > at('propR').y, 'the left hand has the upper grip');
    }
    /* its heel goes round him: to his right, before him, to his left */
    const sides = new Set(); for (let i = 0; i < 3 * RATE; i++) { p.strike('mow', i / RATE); const h = j.tool.position; assert.ok(h.z > 0, 'never behind him'); sides.add(Math.sign(Math.round(h.x * 2))); } assert.equal(sides.size, 3);
    /* and from one thing to the next it never goes through the ground: he stops, talks, wipes his brow, walks back and begins again */
    let t = 0; for (const [pose, secs] of [['idle', 1], ['talk', 2], ['wipe', 3], ['walk', 2], ['idle', .5], ['mow', 2], ['walk', 1], ['mow', 1], ['idle', 1]]) for (let i = 0; i < secs * RATE; i++, t++) {
      p.strike(pose, i / RATE); p.root.updateMatrixWorld(true);
      for (const b of blade()) assert.ok(b.y > -.01, `${build}, ${pose}: the blade is ${(-b.y * 100).toFixed(1)} cm in the ground at pose ${i}`);
      if (i > 5) assert.ok(at('propR').distanceTo(grip('R')) < .012, `${build}, ${pose}: his right hand let go of it at pose ${i}`);
      if (i > 6 && pose === 'walk') assert.ok(j.tool.position.y > p.tall * .5, 'on his shoulder'); if (i > 10 && pose === 'idle') assert.ok(j.tool.position.y < .05 && j.tool.position.x < 0, `on the ground at his right: ${j.tool.position.toArray().map(v => v.toFixed(2))}`);
    }
  }
  /* a bird has no hands for it, and nobody without one has the joint */
  assert.equal(person({ species: 'crow', extras: ['scythe'] }).tool, null); assert.equal(person({ species: 'dog' }).joints.tool, undefined);
});

test('who stoops with something in his arms takes it down to the ground and up again, and who wipes his brow has his own wrist at it', async () => {
  painted();
  const { person } = await import('../src/people/people.js'), V = () => new THREE.Vector3();
  for (const build of ['student', 'thin', 'round', 'short', 'broad']) {
    const p = person({ species: 'rabbit', build, extras: ['straw'] }), load = new THREE.Object3D(), y = t => { for (let i = 0; i <= t * RATE; i++) p.strike('stoop', i / RATE, { carry: true }); return p.hold.position.y; }; p.hold.add(load);
    const up = y(0), down = y(.75), again = y(1.7); assert.ok(down < up * .45 && down > 0, `${build}: from ${up.toFixed(2)} m to ${down.toFixed(2)}`); assert.ok(Math.abs(again - up) < .03, 'and up again');
    p.hold.remove(load); for (let i = 0; i <= 1.2 * RATE; i++) p.strike('wipe', i / RATE); p.root.updateMatrixWorld(true);
    const hand = p.joints.handL.getWorldPosition(V()), head = p.joints.head.getWorldPosition(V()); assert.ok(hand.y > head.y + p.measures.S * .3 && hand.y < head.y + p.measures.S, `${build}: his wrist is ${(hand.y - head.y).toFixed(2)} m over his chin`); assert.ok(Math.abs(hand.x) < p.measures.S * .5 && hand.z > 0, 'before his face');
    for (let i = 0; i <= 2 * RATE; i++) p.strike('wipe', 3 + i / RATE); p.root.updateMatrixWorld(true); assert.ok(p.joints.handL.getWorldPosition(V()).y < head.y, 'and down again');
  }
});

test('the same feet through conversation, changes of pace, a halt, a moving floor and a leap', () => {
  for (const hz of [15, 30, 60, 120]) {
    const m = model(), marks = [], dt = 1 / hz;
    m.gait = gait(.6);
    m.strike = (pose, t, extra) => marks.push({ pose, t, talk: extra.talk });
    const a = createActor({ model: m, scene: new THREE.Group(), world: { solids: [] }, shadow: false });
    let x = 0, time = 0;
    const frame = (dx, more) => { a.aboard({ x: x += dx, y: 0, z: 0, yaw: time, ...more }); a.update(dt, time += dt); };
    a.pose('wave');
    for (let i = 0; i < hz; i++) { frame(i % 2 ? -.015 : .015); assert.equal(a.posed, 'wave'); }
    a.talk(true);
    for (const [speed, pose] of [[.06, 'walk'], [m.gait.speed.walk, 'walk'], [m.gait.speed.run, 'run'], [.005, 'walk']]) {
      for (let i = 0; i < hz * 2; i++) {
        const last = a.stride;
        a.pose('point'); frame(speed * dt);
        if (last) assert.ok(a.stride > last && a.stride - last < .4, 'each step goes on through a change of speed');
        if (i >= hz) assert.equal(a.posed, pose);
      }
    }
    assert.ok(marks.some(p => p.pose === 'run' && p.talk && p.t > 0));
    a.talk(false);
    for (let i = 0; i < hz; i++) frame(i % 2 ? -.002 : .002);
    assert.equal(a.posed, 'point'); assert.equal(a.stride, 0);
    for (let i = 0; i < hz; i++) frame(m.gait.speed.run * dt);
    assert.equal(a.posed, 'run');
    for (let i = 0; i < hz; i++) { frame(0); assert.notEqual(a.posed, 'walk', 'no change of pace after the last step'); }
    assert.equal(a.posed, 'point');
    a.pose('sit');
    for (let i = 0; i < hz; i++) frame(.25, { ride: true });
    assert.equal(marks.at(-1).pose, 'sit'); assert.equal(a.stride, 0);
    for (let i = 0; i <= hz; i++) { a.pose('talk'); frame(.2, { hop: i / hz }); assert.equal(a.posed, 'hop'); }
    assert.ok(marks.some(p => p.pose === 'hop' && p.t > .4 && p.t < .6));
    for (let i = 0; i < hz; i++) frame(0);
    assert.equal(marks.at(-1).pose, 'talk');
  }
});

/* ---------- The one human (heads.js), and what only he wears (wear.js) ---------- */
test('the one who makes the game is the only human: tall beside the pigeons, in black, with glasses that catch the light, a pencil, and nothing that says who he is', async () => {
  painted();
  const { person, SPECIES } = await import('../src/people/people.js'), { CAST, cast } = await import('../src/people/cast.js'), { coat } = await import('../src/people/heads.js'), { voice } = await import('../src/audio/voice.js');
  const c = CAST.maker, V = () => new THREE.Vector3(); let m;
  assert.deepEqual(warnings(() => { m = cast('maker'); }), [], 'nothing to say about his look, his pictures or his triangles');
  assert.ok(SPECIES.includes('human') && Object.keys(CAST).filter(id => CAST[id].look.species === 'human').join() === 'maker' && coat('human').hands === 'hand' && !coat('human').tail);
  assert.ok(m.triangles > 700 && m.triangles <= 900 && m.root.children.filter(o => o.isMesh).length === 2, `${m.triangles} triangles in two draw calls`);
  const { image } = m.body.material.map; assert.ok(image.width <= 256 && image.height <= 1024, 'one sheet of pictures');
  assert.ok(m.tall > cast('granny').tall * 1.15 && m.tall > person({ species: 'pigeon' }).tall * 1.15 && m.measures.round < .2 && m.measures.hipY > m.tall * .45, 'tall and lean, on long legs');
  /* he walks and runs as fast as he did when he was a goat: whatever a test asks of him takes as long as it took */
  assert.ok(Math.abs(m.gait.speed.walk - 1.21) < .02 && Math.abs(m.gait.speed.run - 2.79) < .06 && Number.isInteger(m.gait.walk * RATE) && Number.isInteger(m.gait.run * RATE), JSON.stringify(m.gait));
  /* black is black: no blue in what he wears, and its tones lie close together, so that no fold of it is a grey patch (the first look at him: «navy with grey rectangles») */
  const { TOP, BOTTOM } = await import('../src/people/wear.js'), rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  for (const [kind, colour] of [c.look.top, c.look.bottom]) {
    const [r, g, b] = rgb(colour), tones = (TOP[kind] ?? BOTTOM[kind]).tones(colour).map(rgb); assert.ok(Math.max(r, g, b) < 56 && Math.max(r, g, b) - Math.min(r, g, b) < 10, `${kind} in ${colour}`);
    assert.ok(tones[3][0] - tones[0][0] < 24 && tones[3][0] - tones[2][0] < 14, `${kind}: its tones are ${tones.map(t => t[0])}`);
  }
  /* glasses: a pair before his eyes, and with look.glass each has something that shines */
  const plain = person({ ...c.look, glass: undefined }); assert.equal(m.triangles, plain.triangles + 2, 'one pale face on each glass');
  assert.ok(c.look.extras.includes('glasses') && c.look.extras.includes('pencil') && m.joints.propR.children.length === 0 && !c.trim && !c.make, 'all of him is one body: nothing is hung on it afterwards');
  /* what he says with: the pitch of a man, even, in no hurry, and nothing that bleats */
  const v = voice(c.voice); assert.ok(v.f > 100 && v.f < 150 && v.speed < 1 && v.melody < 1 && !v.shake && !v.gravel && !c.voice.like, JSON.stringify(v));
  assert.ok(!/[A-ZΑ-Ω][a-zα-ω]+ [A-ZΑ-Ω]/.test(c.name) && c.name === 'Ο Δημιουργός', 'what he is, and no name');
  /* a look over the rim of his glasses: his head is bowed a little while he stands, and he stands on one leg, with the other foot before him */
  for (let i = 0; i < 12; i++) m.strike('idle', i / RATE, { look: [0, 0, 0] }); m.root.updateMatrixWorld(true);
  const at = n => m.joints[n].getWorldPosition(V());
  assert.ok(m.joints.head.rotation.x > .05 && m.joints.head.rotation.x < .2, `bowed by ${m.joints.head.rotation.x.toFixed(2)}`);
  assert.ok(at('hips').x < -.05 && at('footL').z > at('footR').z + .05 && Math.abs(at('footR').y - m.measures.ankle) < .01, 'his weight on his right leg, the left foot set out');
  const knee = at('shinR'), bent = Math.acos(Math.min(1, at('hips').distanceTo(at('footR')) / (m.measures.thigh + m.measures.shin))) * 2 * 180 / Math.PI; assert.ok(knee.y > .3 && bent < 20, `the leg he stands on is straight: bent by ${bent.toFixed(0)} degrees`);
});

test('a tail of hair hangs on joints of its own: it stands up from its band and falls to his left shoulder, where one sees it from in front, stays behind when he turns, sways when he walks, streams back when he runs, and is never in him', async () => {
  painted();
  const { person } = await import('../src/people/people.js'), { cast } = await import('../src/people/cast.js'), { TAIL } = await import('../src/people/wear.js'), V = () => new THREE.Vector3();
  const m = cast('maker'), j = m.joints, B = m.measures, H = B.S, still = { look: [0, 0, 0] }, run = (pose, secs, extra = still, each) => { for (let i = 0; i < secs * RATE; i++) { m.strike(pose, i / RATE, extra); each?.(i); } m.root.updateMatrixWorld(true); };
  assert.ok(j.hair.parent === j.head && j.hairEnd.parent === j.hair && !j.tail, 'from his head, and no tail at his hips');
  /* the piece that falls, as wear.js makes it: where the middle of it is at each of its rings, as his chest and his head see it, and how thick it is there */
  const fall = () => TAIL.DOWN.slice(1).map(([x, y, z, r]) => { const p = j.hairEnd.localToWorld(V().set(x * H, y * H, z * H)); return { p, chest: j.chest.worldToLocal(p.clone()), head: j.head.worldToLocal(p.clone()), r: r * H }; });
  const knot = () => j.hair.getWorldPosition(V()), bend = () => j.hairEnd.getWorldPosition(V());
  run('idle', 3); assert.ok(Math.abs(j.hair.rotation.z) < .08 && Math.abs(j.hair.rotation.x - -j.head.rotation.x) < .12, 'he stands: it hangs');
  /* one curve: up out of the band, over, and down past his neck. Its end is behind his left shoulder and outside his collar, so whoever stands before him sees it beside his neck */
  const end = fall().at(-1);
  assert.ok(bend().y > knot().y && bend().z < knot().z - H * .2 && end.p.y < knot().y - H * .7, 'up, and then down');
  assert.ok(end.chest.x > H * .235 + .05 && end.chest.x < B.armX + B.ar && end.chest.z < -B.br * .76 - .03 && end.chest.y > B.T * .94, `its end is at ${end.chest.toArray().map(v => v.toFixed(2))} of his chest`);
  assert.ok(Math.abs(TAIL.DOWN[0][3] - TAIL.UP.at(-1)[3]) < .02 && Math.hypot(...TAIL.DOWN[0].slice(0, 3)) < .03 && TAIL.DOWN[0][3] > TAIL.UP.at(-1)[3], 'the piece that falls begins where the other ends, round it: no corner and no gap between them');
  /* he turns to his left by a quarter in half a second: it is to his left of where it hangs, as his head sees it, and half a second later it has come after him and gone on to the other side */
  const sides = []; for (let i = 0; i < 2.5 * RATE; i++) { if (i < 8) m.root.rotation.y += Math.PI / 16; m.strike('idle', 3 + i / RATE, still); sides.push(j.hair.rotation.z); }
  assert.ok(Math.max(...sides.slice(0, 10)) > .15 && Math.max(...sides) < .65, `it stays behind by ${Math.max(...sides).toFixed(2)}`); assert.ok(Math.min(...sides.slice(8, 24)) < -.03, 'and swings out'); assert.ok(Math.abs(sides.at(-1)) < .08 && Math.abs(sides.at(-2)) < .08, 'and hangs again');
  /* walking: from side to side with his steps, a little. Running: back, and up and down */
  let wide = [], high = []; run('walk', 4, still, i => { if (i > 20) wide.push(j.hair.rotation.z); });
  assert.ok(Math.max(...wide) > .03 && Math.min(...wide) < -.03 && Math.max(...wide.map(Math.abs)) < .3, `between ${Math.min(...wide).toFixed(2)} and ${Math.max(...wide).toFixed(2)}`);
  run('run', 3, still, i => { if (i > 16) high.push(j.hair.rotation.x); }); assert.ok(Math.min(...high) > .15 && Math.max(...high) - Math.min(...high) > .05, `it streams back by ${Math.min(...high).toFixed(2)} to ${Math.max(...high).toFixed(2)}`);
  /* in no pose is the middle of it in his trunk, his shoulders, his collar or his skull: it lies behind them, or over them when he bends down. His trunk is as wide as his shoulders with his arms and as
     deep as his back, and narrows to his neck above them. Hair may lie on hair, so its own thickness counts only at his collar */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const trunk = c => { const up = clamp((c.y - B.T * .9) / (B.T * .13), 0, 1), w = (B.armX + B.ar) * (1 - up) + B.br * .5 * up, d = B.br * (.76 - .31 * up); return c.y < B.T * 1.03 && Math.hypot(c.x / w, c.z / d) < 1; };
  const collar = (c, r) => c.y < B.headY + H * .1 && Math.hypot(c.x, c.z + H * .02) < H * .235 + r * .6, skull = h => Math.hypot(h.x / (H * .445), (h.y - H * .5) / (H * .52), h.z / (H * .44)) < 1;
  m.root.rotation.y = 0;
  for (const pose of NAMES) for (const seat of pose === 'puff' || pose === 'knit' || pose === 'give' ? [.45] : pose === 'sit' ? [undefined, .45] : [undefined]) {
    run(pose, 3, { ...still, seat }, i => {
      if (i < 8) return; m.root.updateMatrixWorld(true);
      fall().forEach(({ chest, head, r }, n) => {
        const at = `at pose ${i}, ring ${n + 1}: ${chest.toArray().map(v => v.toFixed(2))}`;
        assert.ok(!trunk(chest), `${pose}: it is in his back ${at}`); assert.ok(!collar(chest, r), `${pose}: it is in his collar ${at}`); assert.ok(!skull(head), `${pose}: it is in his head ${at}`);
      });
      assert.ok(j.head.worldToLocal(bend()).z < -H * .4, `${pose}: its bend is in his head at pose ${i}`);
    });
  }
  /* on anybody: a dog with its hair tied has the two joints too, and whoever has none of it has none of them */
  const dog = person({ species: 'dog', extras: ['ponytail', 'brush'] }); assert.ok(dog.joints.hair && dog.joints.hairEnd && dog.triangles <= 700); assert.equal(person({ species: 'human' }).joints.hair, undefined);
  for (let i = 0; i < 20; i++) dog.strike('walk', i / RATE); assert.ok(Number.isFinite(dog.joints.hair.rotation.z));
});

test('a hand in a pocket: it is at his hip under what he wears while he stands, talks, walks and draws, and comes out for what needs that arm or all of him', async () => {
  painted();
  const { cast } = await import('../src/people/cast.js'), m = cast('maker'), j = m.joints, B = m.measures, V = () => new THREE.Vector3();
  const hand = pose => { for (let i = 0; i < 24; i++) m.strike(pose, i / RATE, { look: [0, 0, 0] }); m.root.updateMatrixWorld(true); return [j.hips.worldToLocal(j.handL.getWorldPosition(V())), j.hips.worldToLocal(j.propL.getWorldPosition(V()))]; };
  /* under the hem: inside the ring that hangs from his hips, which is rx × rz × 1.12 wide and B.thigh × .3 deep (wear.js, blouson) */
  const inside = p => (p.x / (B.rx * 1.12)) ** 2 + (p.z / (B.rz * 1.12)) ** 2 < 1 && p.y > -B.thigh * .3 - .02 && p.y < B.T * .25;
  /* and the hand itself is not drawn there: one that only lay under the cloth came out of it as a point of skin (the first look at him: «a hand that is not in a pocket») */
  for (const pose of ['idle', 'talk', 'walk', 'write', 'point', 'teach', 'wave', 'stuck']) { const [wrist, palm] = hand(pose); assert.ok(wrist.x > B.rx * .4 && inside(palm), `${pose}: his hand is at ${palm.toArray().map(v => v.toFixed(2))}, his wrist at ${wrist.toArray().map(v => v.toFixed(2))}`); assert.ok(j.armL.rotation.x > .3, `${pose}: the elbow behind him`); assert.ok(j.handL.scale.x < .01 && j.handR.scale.x === 1, `${pose}: the hand in the pocket is seen`); }
  for (const pose of ['run', 'show', 'sit', 'sleep', 'sad', 'cheer', 'think', 'hold', 'wipe', 'stoop', 'push']) { assert.ok(!inside(hand(pose)[1]), `${pose}: his hand is still in his pocket`); assert.equal(j.handL.scale.x, 1, `${pose}: his hand is out and is not there`); }
  /* and with something in his arms both of them are under it */
  for (let i = 0; i < 8; i++) m.strike('idle', i / RATE, { carry: true }); m.root.updateMatrixWorld(true); assert.ok(!inside(j.hips.worldToLocal(j.propL.getWorldPosition(V()))) && j.handL.scale.x === 1);
});

test('he thinks with a forearm before his belly and not in it, takes his head in his hand where a mower wipes his brow, and is not glad when he is sorry', async () => {
  painted();
  const { person } = await import('../src/people/people.js'), { cast } = await import('../src/people/cast.js'), { ACROSS } = await import('../src/people/poses.js'), m = cast('maker'), j = m.joints, B = m.measures, V = () => new THREE.Vector3();
  const strike = (p, pose, secs, from = 0) => { for (let i = 0; i <= secs * RATE; i++) p.strike(pose, from + i / RATE, { look: [0, 0, 0] }); p.root.updateMatrixWorld(true); }, chest = n => j.chest.worldToLocal(j[n].getWorldPosition(V())), head = p => j.head.worldToLocal(p);
  /* thinking: the left elbow is out beside him, the forearm goes across before his belly, and its hand ends beyond his middle, under the elbow of the hand at his chin */
  strike(m, 'think', 2);
  const elbow = chest('foreL'), wrist = chest('handL'), tips = j.chest.worldToLocal(j.handL.localToWorld(V().set(0, -B.hand, 0)));
  assert.ok(elbow.x > B.rx && wrist.x < B.rx * .3 && tips.x < -B.rx * .3, `from ${elbow.x.toFixed(2)} across to ${tips.x.toFixed(2)}`);
  for (let k = 0; k <= 10; k++) { const p = elbow.clone().lerp(tips, k / 10); assert.ok(Math.hypot(p.x / (B.rx + B.ar * .5), p.z / (B.rz + B.ar * .5)) > 1, `his forearm is in his belly ${(k * 10)}% of the way along: ${p.toArray().map(v => v.toFixed(2))}`); }
  assert.ok(chest('handR').y > B.T * .95 && chest('foreR').y < chest('handR').y && Math.abs(tips.y - chest('foreR').y) < B.T * .3, 'and the other hand is at his chin, its elbow over that hand');
  /* whoever is round keeps the arm the pose is written with */
  const rabbit = person({ species: 'rabbit' }); strike(rabbit, 'think', 2); assert.ok(Math.abs(rabbit.joints.armL.rotation.x - -ACROSS[0] * Math.PI / 180) < 1e-9 && Math.abs(rabbit.joints.foreL.rotation.x - -ACROSS[2] * Math.PI / 180) < 1e-9);
  /* his head in his hand: it comes down, the wrist is before his nose, and the hand lies up his face to his brow, a glass off it. Then all of it is over */
  strike(m, 'idle', 1); const up = j.head.rotation.x; strike(m, 'wipe', 1.2);
  const at = head(j.handL.getWorldPosition(V())), far = head(j.handL.localToWorld(V().set(0, -B.hand, 0))), S = B.S;
  assert.ok(j.head.rotation.x > up + .3, `his head comes down by ${(j.head.rotation.x - up).toFixed(2)}`);
  assert.ok(Math.abs(at.x) < S * .25 && at.y > S * .1 && at.y < S * .45 && at.z > S * .42 && at.z < S * .75, `his wrist is at ${at.toArray().map(v => (v / S).toFixed(2))} heads of his face`);
  assert.ok(far.y > at.y + B.hand * .8 && far.y > S * .45 && far.y < S * .85 && far.z > S * .4 && far.z < S * .7 && Math.abs(far.x) < S * .3, `and his fingers at ${far.toArray().map(v => (v / S).toFixed(2))}`);
  strike(m, 'wipe', 2, 3); assert.ok(j.handL.getWorldPosition(V()).y < j.head.getWorldPosition(V()).y && Math.abs(j.handL.quaternion.w) > .9999 && Math.abs(j.head.rotation.x - up) < .1, 'and down again');
  /* the corner of his mouth goes when he is sorry, and his brows go as the lids of everybody do: their inner ends down when he is cross, their outer ones when he is sorry */
  strike(m, 'idle', 1); assert.equal(j.smirk.scale.x, 1); const rest = j.browL.rotation.z;
  strike(m, 'sad', 1); assert.ok(j.smirk.scale.x < .01 && j.browL.rotation.z < rest - .2 && j.browR.rotation.z > -rest + .2, 'sorry');
  strike(m, 'angry', 1); assert.ok(j.smirk.scale.x === 1 && j.browL.rotation.z > rest + .2 && j.browR.rotation.z < -rest - .2, 'cross');
});
