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

test('in the yard: from the start to the door of Κ25, in no time', () => {
  const k25 = door('k25'), began = performance.now(), way = route(yard, SPAWN, { x: k25.x, z: k25.z + 1.4 }, .3);
  assert.ok(way.whole, 'the door can be reached');
  assert.ok(performance.now() - began < 250, 'worked out at once');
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

test('walk into somebody and they give way a little, then go back to their post', () => {
  const world = { solids: [] }, bumps = [];
  const a = createActor({ id: 'a', model: model(), x: 0, z: 0, scene: new THREE.Group(), world, shadow: false, bump: who => bumps.push(who.id) });
  play([a], 3, t => ({ x: 0, y: 0, z: 1.5 - Math.min(1, t), moving: true }));
  assert.ok(a.z < -.1 && a.z > -.46, `pushed ${(-a.z).toFixed(2)} m, never further than it gives`);
  assert.deepEqual(bumps, ['a']);
  play([a], 6, { x: 5, y: 0, z: 5, moving: false });
  assert.ok(Math.hypot(a.x, a.z) < .02, 'back where it stood');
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

test('the whole cast: two draw calls and at most 700 triangles each, every pose without a crack', async () => {
  painted();
  const { CAST, cast, role } = await import('../src/people/cast.js'), ids = Object.keys(CAST), kinds = new Set(), m = new THREE.Matrix4();
  assert.ok(ids.length >= 20, `${ids.length} characters`);
  for (const id of ids) {
    const c = CAST[id], p = cast(id);
    assert.ok(c.name && c.voice && c.line && c.line.split(/\s+/).length <= 45, id);
    assert.ok(p.triangles <= 700, `${id}: ${p.triangles} triangles`);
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

test('Γιαγιά on her feet is the one of the yard: the same pieces at the same size, her knitting out only while she knits, and legs that reach the ground', async () => {
  painted();
  const { cast, role } = await import('../src/people/cast.js'), { art } = await import('../src/world/granny.js'), g = cast('granny'), yard = art();
  const drawn = () => g.body.geometry.drawRange.count / 3, at = n => { g.root.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(g.joints[n].matrixWorld); };
  assert.deepEqual(Object.keys(yard), ['body', 'shawl', 'neck', 'head', 'bun', 'beak', 'cere', 'glass', 'wing', 'leg', 'ring', 'slipper', 'needle', 'knitting'], 'what the yard draws her with');
  /* every piece of the yard is on her, corner for corner: its triangles, and only the leg is in two halves */
  const of = name => yard[name][0].pos.length / 9, cut = 2 * of('leg');
  assert.equal(g.triangles, of('body') + of('shawl') + of('neck') + of('head') + of('bun') + of('beak') + of('cere') + 2 * of('glass') + 2 * of('wing') + 2 * cut + of('ring') + 2 * of('slipper'), 'her body is the yard\'s, piece for piece');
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
