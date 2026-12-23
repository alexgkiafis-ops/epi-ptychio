/* «Όλοι οι χαρακτήρες έχουν τις ίδιες πόζες, περπατάνε γύρω από τα εμπόδια και χωράνε στο όριο.» */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { box, circle } from '../src/engine/physics.js';
import { NAMES, POSE, RATE, blank, gait } from '../src/people/poses.js';
import { clear, free, route } from '../src/people/steer.js';
import { createActor } from '../src/people/actor.js';
import { SPAWN, door, world as yard } from '../src/world/layout.js';

const S = { phase: .3, ...gait(.58), bounce: 1, swagger: 1, swing: 1 };
const numbers = q => Object.values(q).flat();

test('every pose of docs/engine.md exists, and gives a whole body at any moment', () => {
  assert.deepEqual(NAMES, ['idle', 'walk', 'run', 'talk', 'sit', 'sleep', 'cheer', 'sad', 'angry', 'point', 'hold', 'think', 'wave', 'stuck']);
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
  assert.deepEqual(here, to);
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

  a.walk(10, 0).then(v => { there = v; });
  play([a], 20);
  await null;
  assert.equal(there, false, 'the room is closed');
  assert.ok(!a.walking && (Math.abs(a.z) > 1 || a.x < 8 || a.x > 12) && Math.hypot(a.x - 10, a.z) < 2.3, `it waits outside, as near as it can: ${a.x.toFixed(1)}, ${a.z.toFixed(1)}`);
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
/** What the console was told while `run` ran. */
function warnings(run) {
  const said = [], warn = console.warn;
  console.warn = (...a) => said.push(a.join(' '));
  try { run(); } finally { console.warn = warn; }
  return said;
}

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
  assert.deepEqual(long.sort(), ['crow', 'donkey', 'goat', 'gull', 'sheep']);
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
