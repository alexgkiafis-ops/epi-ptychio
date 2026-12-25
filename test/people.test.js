/* «Όλοι οι χαρακτήρες έχουν τις ίδιες πόζες, περπατάνε γύρω από τα εμπόδια και χωράνε στο όριο.» */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { body, box, circle } from '../src/engine/physics.js';
import { NAMES, POSE, RATE, blank, gait } from '../src/people/poses.js';
import { LEDGE, clear, footing, free, glide, pace, route, stand } from '../src/people/steer.js';
import { createActor } from '../src/people/actor.js';
import { SPAWN, door, world as yard } from '../src/world/layout.js';

const S = { phase: .3, ...gait(.58), bounce: 1, swagger: 1, swing: 1 };
const numbers = q => Object.values(q).flat();

test('every pose of docs/engine.md exists, and gives a whole body at any moment', () => {
  assert.deepEqual(NAMES, ['idle', 'walk', 'run', 'talk', 'sit', 'sleep', 'cheer', 'sad', 'angry', 'point', 'hold', 'think', 'wave', 'stuck', 'knit', 'give', 'teach', 'write', 'show']);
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
const blankCanvas = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'canvas' ? c : k === 'measureText' ? t => ({ width: String(t).length * 6 }) : (() => g), set: () => true }); c.getContext = () => g; return c; };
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

test('the whole cast: two draw calls and at most 700 triangles each, 1,000 for the one who travels with the player, every pose without a crack', async () => {
  painted();
  const { CAST, cast, role } = await import('../src/people/cast.js'), ids = Object.keys(CAST), kinds = new Set(), m = new THREE.Matrix4();
  assert.ok(ids.length >= 20, `${ids.length} characters`);
  for (const id of ids) {
    const c = CAST[id], p = cast(id);
    assert.ok(c.name && c.voice && c.line && c.line.split(/\s+/).length <= 45, id);
    assert.ok(p.triangles <= (id === 'pantelis' ? 1000 : 700), `${id}: ${p.triangles} triangles`);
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
  const FEET = NAMES.filter(n => !['sit', 'knit', 'give'].includes(n));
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

/* Where things are on Παντελής: at(joint, [x, y, z] in it) → over the ground and ahead of him. on(…) the same from his hips, as his own measures are.
   strike(pose, t) as if it had been there for a while. */
async function magpie() {
  painted();
  const { cast } = await import('../src/people/cast.js'), own = await import('../src/people/pantelis.js'), p = cast('pantelis'), j = p.joints;
  const at = (n, v = [0, 0, 0]) => { p.root.updateMatrixWorld(true); return new THREE.Vector3(...v).applyMatrix4(j[n].matrixWorld); }, on = (n, v) => { const w = at(n, v); return j.chest.worldToLocal(w); };
  const strike = (name, t, extra) => { for (let i = 0; i < 8; i++) p.strike(name, t, extra); return p; };
  /* how far a point is outside his feathers, in metres: negative inside, Infinity over his head and under him */
  const off = v => { const o = own.across(v.y); return o ? (Math.hypot(v.x / o[0], (v.z - o[2]) / o[1]) - 1) * Math.min(o[0], o[1]) : Infinity; };
  /* the middle line of a wing, from under its shoulder to its end */
  const wing = s => [['wing', [0, -.12, -.01]], ['bend'], ['bend', [0, -.11, -.01]], ['bow'], ['bow', [0, -.11, -.01]], ['tip'], ['tip', [0, -.1, -.02]]].map(([n, v]) => on(n + s, v));
  return { ...own, p, j, at, on, strike, off, wing, end: s => on('tip' + s, [0, -.12, -.03]), tail: () => at('tip', [0, -.4, 0]), beak: () => at('head', [0, -.068, .42]) };
}

test('Παντελής is a magpie all over: up to 1,000 triangles in two draw calls, one wing from each shoulder that curls and has no elbow, and never an arm', async () => {
  const { OWN, p, j, on, strike, off, wing, tail } = await magpie(), { role, cast } = await import('../src/people/cast.js'), g = cast('granny'), r = role('pantelis');
  assert.deepEqual([r.name, r.voice, typeof r.model.tail, typeof r.model.free, r.model.hold.isGroup], ['Παντελής', 'pantelis', 'function', 'function', true]);
  const all = p.body.geometry.index.count / 3;
  assert.ok(all <= 1000 && p.triangles < all && p.root.children.filter(o => o.isMesh).length === 2, `${all} triangles with all he can take out`);
  assert.deepEqual(p.poses, [...NAMES, ...OWN]); assert.deepEqual(OWN, ['bow', 'card', 'paste', 'watch']);
  assert.ok(!Object.keys(j).some(n => /^(arm|fore|hand)/.test(n)), 'he has no joint of an arm');
  assert.ok(p.tall > g.tall + .2 && p.tall < 2 && p.measures.rx < g.measures.rx * .55, `tall and thin beside grandma: ${p.tall.toFixed(2)} m, ${(2 * p.measures.rx).toFixed(2)} wide`);
  let last = 0;
  for (const name of p.poses) for (let t = 0; t < 3.6; t += .15) {
    const seat = ['sit', 'knit'].includes(name) ? .45 : undefined; strike(name, t, { seat });
    for (const s of ['L', 'R']) {
      const bends = ['bend', 'bow', 'tip'].map(n => Math.abs(j[n + s].rotation.z) * 180 / Math.PI), long = j['wing' + s].scale.y;
      assert.ok(Math.max(...bends) - Math.min(...bends) < 1e-6 && bends[0] < 40, `${name} at ${t.toFixed(2)}: his ${s} wing bends the same at each of its joints, ${bends.map(b => b.toFixed(0))}: no elbow`);
      assert.ok(long > .59 && long < 1.04, `${name} at ${t.toFixed(2)}: a wing folds a little, it never grows: ${long.toFixed(2)}`);
      const line = wing(s), least = Math.min(...line.map(off)); last = Math.min(last, least);
      assert.ok(least > -.03, `${name} at ${t.toFixed(2)}: his ${s} wing is ${(-100 * least).toFixed(1)} cm in his body`);
      assert.ok(off(on('wing' + s, [0, .03, 0])) < .03, `${name} at ${t.toFixed(2)}: his ${s} wing grows out of his shoulder`);
    }
    assert.ok(tail().y > .02, `${name} at ${t.toFixed(2)}: the end of his tail is ${tail().y.toFixed(2)} over the ground`);
  }
  assert.ok(last < 0, 'the test sees what is inside him');
  /* at rest each wing hangs along him, and the case is between the left one and his feathers */
  strike('idle', 1); const inner = on('case'), end = wing('L').at(-1);
  assert.ok(wing('R').at(-1).y < -.02 && end.y < 0 && inner.x > .2 && inner.x < wing('L')[3].x && off(inner) > .02, `the case is under his wing: ${inner.toArray().map(v => v.toFixed(2))}`);
});

test('Παντελής: his gestures. He bows and is straight again, gives a card, pastes a strip on a sign and never puts his wing through it, points, looks at his watch, and sits with the case on his knees', async () => {
  const { BOW, CARD, PASTE, REACH, p, j, at, on, strike, end, tail, beak } = await magpie(), out = n => j[n].scale.x > .5, drawn = () => p.body.geometry.drawRange.count / 3, lean = () => j.chest.rotation.x * 180 / Math.PI;
  strike('idle', 1); const still = [lean(), beak().y];
  assert.ok(Math.abs(lean()) < 5 && at('footL').distanceTo(at('footR')) < .2 && tail().y > 1.2 && drawn() === p.triangles, 'he stands straight, his feet together, his tail high and nothing in his wing');
  { const open = [], shut = []; for (let i = 0; i < 20; i++) { p.strike('idle', 1 + i / RATE, { talk: true }); open.push(j.jaw.rotation.x); } for (let i = 0; i < 20; i++) { p.strike('idle', 1 + i / RATE); shut.push(j.jaw.rotation.x); } assert.ok(Math.max(...open) > .2 && Math.max(...open) < .35 && open.filter(v => v < .01).length > 3 && Math.max(...shut) === 0, 'his beak opens a little as he speaks, and is shut when he is silent'); }
  strike('bow', .8); assert.ok(lean() > 18 && lean() < 28 && j.lids.scale.x === 1 && end('R').z > .25 && Math.abs(end('R').x) < .2, `a little, from the hips, his wing across his waist and his eyes shut: ${lean().toFixed(0)} degrees`);
  strike('bow', BOW + .1); assert.ok(Math.abs(lean() - still[0]) < 1 && Math.abs(beak().y - still[1]) < .02, 'and up again');

  strike('card', .3); assert.ok(!out('card') && drawn() === p.triangles, 'his wing is on its way to the case');
  strike('card', .45); { const c = j.case.worldToLocal(at('card')), far = Math.hypot(Math.max(0, Math.abs(c.x) - .03), Math.max(0, Math.abs(c.y) - .14), Math.max(0, Math.abs(c.z) - .2)); assert.ok(out('card') && far < .12, `there it takes a card: ${(100 * far).toFixed(0)} cm from the case`); }
  strike('card', CARD + .05); const given = at('card'), looks = new THREE.Vector3(0, 0, 1).transformDirection(j.card.matrixWorld);
  assert.ok(given.z > .7 && given.y > 1.1 && given.y < 1.5 && looks.z > .9 && drawn() > p.triangles && drawn() <= 1000, `and holds it out, its face to whoever stands before him: ${given.toArray().map(v => v.toFixed(2))}`);
  assert.equal(p.line.geometry.drawRange.count, p.body.geometry.drawRange.count, 'with its outline');
  strike('give', 2); assert.ok(out('card') && at('card').distanceTo(given) < .05, 'give is the same');

  for (const high of [1.1, 1.45, 1.7]) {
    p.sign(high); strike('paste', PASTE.on - .1); assert.ok(out('slip') && !out('card'), 'a strip');
    let left = 9, right = -9, near = 9;
    for (let t = PASTE.on; t < 2.4; t += .05) {
      strike('paste', t); const e = at('tipR', [0, -.12, -.03]); left = Math.min(left, e.x); right = Math.max(right, e.x); near = Math.min(near, REACH - e.z);
      assert.ok(!out('slip') || t < PASTE.on + .01, 'from then on the strip is on the sign'); assert.ok(e.z < REACH && beak().z < REACH - .05, `at ${t.toFixed(2)} nothing of him is in the sign: ${e.z.toFixed(2)}, ${beak().z.toFixed(2)}`); assert.ok(Math.abs(e.y - high) < .12, `his wing is where the strip is, ${e.y.toFixed(2)} and ${high}`);
    }
    assert.ok(near < .06 && right - left > .25, `it lies on the sign and goes across it: ${near.toFixed(2)} before it, ${left.toFixed(2)} to ${right.toFixed(2)}`);
  }
  p.sign(); strike('paste', PASTE.done + .1); assert.ok(drawn() === p.triangles && end('R').y < 0, 'done, and his wing hangs again');

  strike('point', 1); assert.ok(end('R').z > .75 && end('R').y > .6, 'he points with a stretched wing');
  strike('show', 1); assert.ok(end('R').x < -.6 && end('R').y > .6, 'he shows what is at his right with an open wing');
  strike('think', 1); { const from = at('tipR', [0, -.12, -.03]).distanceTo(beak()); assert.ok(from < .3 && from > .05, `he thinks with the end of his wing under his beak: ${(100 * from).toFixed(0)} cm`); }
  strike('watch', 2); assert.ok(out('watch') && at('watch').z > .45 && at('watch').y > 1.2 && beak().y < still[1] - .1, 'he looks down at his watch');
  const chain = new THREE.Vector3(.13, .32, .39), hangs = j.chest.worldToLocal(at('chain', chain.toArray())); assert.ok(hangs.distanceTo(on('watch')) < .05 && Math.abs(on('chain').z) < .3, 'and its chain goes from his waistcoat to it');

  strike('sit', 1, { seat: .45 }); const knees = at('case');
  assert.ok(at('hips').y > .45 && at('hips').y < .6 && Math.abs(at('footL').y - p.measures.ankle) < .02 && at('footL').z > .3, 'he sits at the front of the seat, his feet on the floor');
  assert.ok(knees.z > .3 && knees.y > at('hips').y && Math.abs(new THREE.Vector3(1, 0, 0).transformDirection(j.case.matrixWorld).y) > .99, 'the case lies flat on his knees');
  for (const s of ['L', 'R']) { const e = j.case.worldToLocal(at('tip' + s, [0, -.12, -.03])); assert.ok(Math.abs(e.x) < .09 && Math.abs(e.y) < .15 && Math.abs(e.z) < .21, `with the end of his ${s} wing on it: ${e.toArray().map(v => v.toFixed(2))}`); }
  assert.ok(tail().y > 1.4 && tail().z > -.2 && at('tail').z > -.17, `and his tail is up between his back and the wall: ${tail().toArray().map(v => v.toFixed(2))}`);
});

test('Παντελής walks with small quick steps and his feet do not skate, carries his tail high whatever he does, and lets it down once: then his eyes are wide open', async () => {
  const { p, j, at, strike, tail, beak } = await magpie();
  for (const name of ['walk', 'run']) {
    const loop = p.gait[name], a = .1 * loop, b = .3 * loop; assert.equal(loop * RATE, Math.round(loop * RATE), 'a stride is a whole number of poses');
    strike(name, a); const from = at('footL').z; strike(name, b); const speed = (from - at('footL').z) / (b - a);
    assert.ok(Math.abs(speed - p.gait.speed[name]) < .03, `${name}: a foot on the ground goes back at ${speed.toFixed(2)} and he goes forward at ${p.gait.speed[name].toFixed(2)}`);
  }
  assert.ok(p.gait.walk < gait(p.measures.hipY).walk * .6 && p.gait.speed.walk > 1, 'quicker steps than anybody with such legs');
  for (const name of ['idle', 'walk', 'talk', 'bow', 'card', 'paste', 'point', 'watch']) for (let t = 0; t < 3; t += .25) { strike(name, t); assert.ok(tail().y > 1.15 && j.wide.scale.x < .01, `${name}: the end of his tail is ${tail().y.toFixed(2)} high`); }
  strike('idle', 1); const proud = beak().y;
  p.tail(0); strike('idle', 1); assert.ok(tail().y > .3 && tail().y < 1.3, 'it goes down slowly'); for (let i = 0; i < 40; i++) p.strike('idle', 1);
  assert.ok(tail().y < .15 && tail().y > .02 && tail().z < -.9, `its end is just over the ground: ${tail().y.toFixed(2)}`);
  assert.ok(beak().y < proud - .03 && beak().y > proud - .2, 'he sinks a little');
  let wide = 0; for (let i = 0; i < 67; i++) { p.strike('idle', 1 + i / RATE); if (j.wide.scale.x === 1) wide++; assert.ok(j.wide.scale.x + j.lids.scale.x < 1.01, 'shut or wide, not both'); } assert.ok(wide > 60, 'his eyes are wide, and he still blinks');
  for (const name of ['walk', 'point', 'talk']) { for (let i = 0; i < 6; i++) p.strike(name, .5); assert.ok(tail().y < .2 && tail().y > 0, `${name}: it stays down`); }
  p.tail(1); for (let i = 0; i < 60; i++) p.strike('idle', 1); assert.ok(tail().y > 1.2);
});

test('what Παντελής leaves behind: his card, and a strip of paper as high as its letters need, with one corner off', async () => {
  const { card, strip, LIFT } = await magpie(), size = o => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); };
  const c = card(), more = card({ line: 'Ο Παντογνώστης απαντάει σωστά σε όλα.', w: .5 });
  assert.deepEqual(c.words.map(t => t.text), ['Παντελής', 'Διευθυντής του Πύργου']); assert.equal(more.words.length, 3);
  assert.ok(Math.abs(size(c).x - .34) < .03 && Math.abs(size(more).x - .5) < .03 && c.children.length === 2);
  const short = strip('ΚΛΕΙΣΤΟ', 1.2), long = strip('ΣΥΝΤΗΡΗΣΗ. ΕΠΙΣΤΡΕΦΟΥΜΕ ΣΤΙΣ 7:13.', 1.2), two = strip('ΣΥΝΤΗΡΗΣΗ.\nΕΠΙΣΤΡΕΦΟΥΜΕ ΣΤΙΣ 7:13.', 1.2);
  assert.ok(short.h < short.w / 4 && long.h < short.h && two.h > long.h * 1.3, `a strip, and thinner for more letters: ${[short, long, two].map(s => s.h.toFixed(2))}`);
  assert.equal(long.words[0].text, 'ΣΥΝΤΗΡΗΣΗ. ΕΠΙΣΤΡΕΦΟΥΜΕ ΣΤΙΣ 7:13.'); assert.ok(Math.abs(short.rotation.z) < .02, 'he pastes it nearly straight');
  for (const corner of ['tr', 'tl', 'br', 'bl']) {
    const s = strip('ΚΛΕΙΣΤΟ', 1, { corner, turn: 0, high: .2 }), pos = s.children.find(m => m.geometry.getAttribute('color')).geometry.getAttribute('position'); let top = 0, x = 0, y = 0, back = 0;
    for (let i = 0; i < pos.count; i++) { if (pos.getZ(i) > top) { top = pos.getZ(i); x = pos.getX(i); y = pos.getY(i); } back = Math.min(back, pos.getZ(i)); }
    assert.ok(top > .02 && top < .15 && (x > 0) === (corner[1] === 'r') && (y > 0) === (corner[0] === 't'), `the ${corner} corner stands ${top.toFixed(3)} off the sign`); assert.ok(-back < LIFT, 'and nothing of the paper is in the sign');
    assert.equal(s.h, .2); assert.equal(s.rotation.z, 0);
  }
  /* in a place it is a writing of the place, and off() takes it away and gives everything back */
  const written = [], freed = [], scene = new THREE.Group(), { createWriting } = await import('../src/engine/writing.js');
  const s = strip('ΚΛΕΙΣΤΟ', 1, { game: { writing(o) { const { on, ...rest } = o, w = createWriting(rest); on.add(w.mesh); written.push(w); return w; } } }); scene.add(s);
  assert.ok(written.length === 1 && s.writing === written[0] && s.children.length === 2); s.tint('#c08070'); assert.equal(written[0].tinted, '#c08070');
  s.children.forEach(m => m.geometry.addEventListener('dispose', () => freed.push(m))); s.off(); assert.ok(scene.children.length === 0 && freed.length === 2);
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
