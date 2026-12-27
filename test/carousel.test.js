/* The carousel of Ρολογάδες goes round, and its keeper is the one who turns it. The user saw him instead of the horses going round, sitting on the ground.
   The timetable is asked at every tenth of a second, with the shapes of the horses as they are built. */
import { createWriting } from '../src/engine/writing.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { body, circle, floorAt, move } from '../src/engine/physics.js';
import { GRAVITY, drive, motor } from '../src/player/motor.js';
import { LENS, follow, track } from '../src/engine/camera.js';
import { POSE, blank } from '../src/people/poses.js';
import { BOB, CAN, CRATE, DECK, EDGE, FAIR, HORSES, PERIOD, POLE, REST, RING, TAU, TURN, WHOLE, gone, keeper, onRing, seat, turned } from '../src/courses/k25/town/carousel.js';

function canvas() {
  const c = { width: 1, height: 1, style: {} };
  const g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 9 }) : k === 'canvas' ? c : k in o ? o[k] : () => g });
  c.getContext = () => g; return c;
}
await import('../src/game/save.js');   /* the player's own pigeon asks it for his scarf, and it wants a whole page where there is a document */
globalThis.document ??= { createElement: canvas };
globalThis.matchMedia ??= () => ({ matches: false });
const { createPlace } = await import('../src/courses/k25/town/index.js'), { createActor } = await import('../src/people/actor.js'), { person } = await import('../src/people/people.js'), { avatar } = await import('../src/player/avatar.js');
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), out = p => Math.hypot(p.x - FAIR[0], p.z - FAIR[2]);

/* What a horse takes of the ground, along it and across: its trunk with the blanket, its head, its legs, its tail (fair.js). */
const SHAPES = [[-.6, .6, .29], [.6, 1.21, .18], [-.81, .81, .24], [0, .4, .3], [-1.01, -.6, .1]];
function toHorses(p, angle) {
  let least = Infinity;
  for (const { at } of HORSES) {
    const q = onRing(angle + at), s = Math.sin(angle + at), c = Math.cos(angle + at), dx = p.x - q.x, dz = p.z - q.z, u = dx * c - dz * s, v = dx * s + dz * c;
    for (const [a, b, w] of SHAPES) least = Math.min(least, Math.hypot(Math.max(a - u, 0, u - b), Math.max(Math.abs(v) - w, 0)));
    const pole = onRing(angle + at, POLE); least = Math.min(least, Math.hypot(p.x - pole.x, p.z - pole.z) - .06);
  }
  return least;
}

test('all of it repeats, and after his two rounds every horse stands where a horse was', () => {
  assert.ok(PERIOD >= 38 && PERIOD <= 46 && REST < PERIOD - 3);
  for (const from of [0, 1.7e9 - 1.7e9 % WHOLE]) for (let t = .05; t < WHOLE; t += .1) {
    assert.ok(Math.abs(wrap(turned(from + t + WHOLE) - turned(from + t))) < 1e-5);
    const p = keeper(from + t), q = keeper(from + t + PERIOD);
    for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(p[k] - q[k]) < 1e-5); assert.ok(Math.abs(wrap(p.yaw - q.yaw)) < 1e-4); assert.equal(p.pose, q.pose);
  }
  assert.ok(Math.abs(wrap(TURN * 6)) < 1e-9 && TURN > 2 * TAU, 'a whole number of horses, and more than two rounds');
  for (const t of [0, REST + .01, PERIOD - .01]) assert.ok(Math.abs(wrap(turned(t) * 6)) < 1e-6);
  const pushed = Array.from({ length: PERIOD * 10 }, (_, i) => i / 10).filter(t => keeper(t).pose === 'push'), rounds = (gone(pushed.at(-1)) - gone(pushed[0])) / TAU;
  assert.ok(rounds > 1.9 && rounds < 2.1, `he takes it twice round: ${rounds.toFixed(2)}`);
  assert.ok(gone(REST) - gone(pushed.at(-1)) > .8, 'and it rolls on by itself');
});

test('the keeper is in no horse, pole or column, on the floor there is, and nothing about him jumps', async () => {
  const wide = .388, speed = person({ species: 'bear', build: 'broad' }).gait.speed.walk;
  const STEP = .01; let last = keeper(0), quick = 0;
  for (let t = 0; t <= PERIOD + .1; t += STEP) {
    const p = keeper(t), angle = turned(t), r = out(p), d = Math.hypot(p.x - last.x, p.z - last.z), say = `at ${t.toFixed(2)}`;
    assert.ok(toHorses(p, angle) >= wide, `${say} he is ${toHorses(p, angle).toFixed(2)} m from a horse`);
    assert.ok(r > 1.68 + wide, `${say} in the column`);
    if (r < EDGE) assert.ok(Math.abs(p.y - FAIR[1] - DECK) < 1e-6, `${say} on the platform`); else if (r > EDGE + .24) assert.ok(Math.abs(p.y - FAIR[1]) < 1e-6, `${say} on the square`);
    if (!p.seat) assert.ok(Math.hypot(p.x - FAIR[0] - Math.sin(CRATE.a) * CRATE.r, p.z - FAIR[2] - Math.cos(CRATE.a) * CRATE.r) > .3, `${say} in his crate`);
    assert.ok(d / STEP < 2.3, `${say} he goes ${(d / STEP).toFixed(1)} m a second`); quick = Math.max(quick, d / STEP);
    assert.ok(Math.abs(p.y - last.y) < .02 && Math.abs(wrap(p.yaw - last.yaw)) < .075, `${say} he jumps`);
    if (p.pose !== 'walk' && p.pose !== 'push' && !p.seat && r < CRATE.r - .5) assert.ok(d < .002, `${say} he slides`);
    if (p.pose === 'push') {
      /* his hands on the rump of the horse before him */
      const ends = HORSES.map(h => onRing(angle + h.at, -.6)).map(q => [Math.hypot(q.x - p.x, q.z - p.z), Math.atan2(q.x - p.x, q.z - p.z)]).sort((a, b) => a[0] - b[0])[0];
      if (t > 7.3) assert.ok(ends[0] > .7 && ends[0] < .95 && Math.abs(wrap(ends[1] - p.yaw)) < .3, `${say} a horse ${ends[0].toFixed(2)} m before his hands`);
    }
    last = p;
  }
  assert.ok(quick > speed, 'a good pace');
  const sits = keeper(38); assert.equal(sits.pose, 'puff'); assert.ok(sits.seat && out(sits) > 4.6 && out(sits) < 5.5);
  assert.ok(Math.abs(out(CAN) - 3.75) < .1);
});

test('he leans on the horse with both feet on the floor until it gives, begins no walk with one in the air, and rests with his hands on his knees', () => {
  const model = person({ species: 'bear', build: 'broad' }), g = model.gait, S = { phase: .3, ...g, bounce: 1, swagger: 1, swing: 1 }, q = blank();
  /* His real steps, including the pictures while he pushes. The path knows nothing of his legs. */
  const a = createActor({ model, scene: new THREE.Group(), world: { solids: [] }, shadow: false, ...keeper(0) });
  const strike = model.strike;
  model.strike = (pose, t, more) => { POSE[pose](q, t, S); strike(pose, t, more); };
  for (let i = 0; i < PERIOD * 60; i++) {
    const t = i / 60, p = keeper(t), d = Math.hypot(p.x - a.x, p.z - a.z), last = a.stride;
    a.aboard(p); a.pose(p.pose === 'walk' ? 'idle' : p.pose); a.update(1 / 60, t);
    if (last && a.stride) {
      const kind = a.posed === 'run' ? 'run' : 'walk';
      assert.ok(Math.abs((a.stride - last) * g[kind] * g.speed[kind] - d) < 1e-5, `at ${t} his feet go as fast as he does`);
    }
    if (!last && a.stride || t >= 7.1 && t <= 7.65) assert.ok(Math.max(q.fL[1], q.fR[1]) < .03, `at ${t} one foot is in the air`);
  }
  const at = (name, down = 0) => new THREE.Vector3(0, -down, 0).applyMatrix4(model.joints[name].matrixWorld);
  for (let i = 0; i < 40; i++) {
    model.strike('puff', i / 16, { seat: CRATE.high }); model.root.updateMatrixWorld(true); if (i < 2) continue;
    for (const s of 'LR') { const hand = at('hand' + s, model.measures.hand * .5), d = hand.distanceTo(at('shin' + s)); assert.ok(d < .24 && hand.y > at('shin' + s).y + .05, `his hand is ${d.toFixed(2)} m from his knee`); }
  }
});

/* ---------- In the place ---------- */
let now = 0;
const cast = new THREE.Group(), actors = [], m = motor(-13, -4.6, Math.PI, 14), cam = follow(Math.PI), said = [];
const hero = { get x() { return m.body.x; }, get y() { return m.body.y; }, get z() { return m.body.z; }, get yaw() { return m.yaw; }, act() {}, freeze(on) { m.frozen = on; }, push() {}, place(x, z, yaw, y) { Object.assign(m.body, { x, z, y, ground: y, vx: 0, vy: 0, vz: 0, grounded: true, floor: null }); m.yaw = yaw; } };
const game = { mem: {}, motor: {}, writing({ on = cast, ...o }) { const w = createWriting(o); on.add(w.mesh); return w; }, hero, shared: {}, camera: cam, input: { ahead: 0, right: 0 }, frame(f) { game.framed = f; }, sound() {}, trip: null, board(way) { game.trip = way; },
  scene(id, fn) { return fn({ picture() {}, wait() {}, say: (a, line) => new Promise(done => said.push({ a, line, done })) }); }, actor(o) { const a = createActor({ ...o, scene: cast, world: town(), lightAt: null }); actors.push(a); return a; } };
const hold = { solids: [], floor: 1 }; const town = () => hold;
const place = await createPlace(game, { now: () => now }), { world, spots, fair } = place, bear = actors.find(a => a.id === 'bear');
place.scene.add(cast); place.dress(); place.start();
/** One picture, in the order of main.js. */
function step(dt, want = { x: 0, z: 0 }) {
  now += dt;
  const on = game.trip?.tick(dt), b = m.body;
  if (on) { Object.assign(b, { x: on.x, y: on.y, z: on.z, ground: on.y, vx: 0, vy: 0, vz: 0, grounded: true }); m.yaw = on.yaw; } else drive(m, world, want, dt);
  m.events.length = 0;
  track(cam, on ? game.trip?.around ?? world : world, { x: b.x, y: b.y, z: b.z, yaw: m.yaw, moving: false }, dt);
  place.update(dt, now, hero); for (const a of actors) a.update(dt, now, hero);
}

test('the solids go with the horses, their bounds hold for the whole round, and the picture is turned as far', () => {
  const mine = world.solids.filter(s => s.carousel); assert.equal(mine.length, 18); assert.equal(world.rafts.length, 6);
  for (let t = 0; t < PERIOD; t += .37) {
    now = 9000 + t; place.alive(.37, now, hero);
    const angle = turned(now); assert.ok(Math.abs(wrap(fair.angle - angle)) < 1e-9);
    const drawn = Math.atan2(fair.group.matrix.elements[8], fair.group.matrix.elements[0]); assert.ok(Math.abs(wrap(drawn - angle)) < 1e-6);
    for (const s of mine) {
      assert.ok(toHorses(s, angle) < 1e-6, 'in a horse'); assert.equal(s.cam, false);
      assert.ok(s.x - s.r >= s.x0 && s.x + s.r <= s.x1 && s.z - s.r >= s.z0 && s.z + s.r <= s.z1);
    }
    for (const { at, high } of HORSES) { const q = onRing(angle + at); assert.ok(floorAt(world, q.x, q.z, .2, 16) >= 14 + high + .22 - BOB - .021); }
  }
  /* two to four things to draw, and none of them is still in the mesh of the town */
  assert.ok(fair.group.children.length <= 4); let tris = 0; for (const o of fair.group.children) tris += o.geometry.index.count / 3; assert.ok(tris < 3000, String(tris));
});

test('whoever stands between the horses is pushed along gently, wherever he stands and however slow the computer is', () => {
  for (const dt of [1 / 60, 1 / 20]) for (const a of [0, .3, .52, .8]) for (const r of [2.1, 2.87, 3.3, 3.8]) {
    now = PERIOD * 40 + 6; fair.step(); fair.step();
    let x = FAIR[0] + Math.sin(a) * r, z = FAIR[2] + Math.cos(a) * r;
    const b = body(x, 14.19, z);
    for (let t = 0; t < 36; t += dt) {
      now += dt; world.beforeDrive(m, null); place.alive(dt, now, hero);
      for (const q of actors) if (q.id === 'bear') q.update(dt, now, null);
      x = b.x; z = b.z; b.vx = b.vz = 0; move(world, b, dt, GRAVITY);
      /* the first step may put him out of a horse that he was set down in */
      if (t > dt) assert.ok(Math.hypot(b.x - x, b.z - z) < 4.2 * dt + .02, `thrown ${(Math.hypot(b.x - x, b.z - z) / dt).toFixed(1)} m/s at ${t.toFixed(2)} from ${a}, ${r}`);
      assert.ok(b.y > 13.99 && b.y < 14.2 && out(b) > 1.7, 'on the platform or on the square');
      for (const s of world.solids) if (s.carousel) assert.ok(Math.hypot(b.x - s.x, b.z - s.z) > s.r + b.r - .06, 'crushed');
    }
  }
});

test('one sits on the horse that is before him, goes round with it, and gets off on firm ground while it turns', () => {
  const spot = spots.find(s => s.id === 'horse');
  for (let n = 0; n < 10; n++) {
    const dt = 1 / [60, 24][n % 2], t = .5 + n * 4.3;   /* all through his round, on a quick computer and on a slow one */
    now = PERIOD * 60 + t; fair.step(); fair.step();
    const from = 3.75, a = 2 + t; hero.place(FAIR[0] + Math.sin(a) * from, FAIR[2] + Math.cos(a) * from, a + Math.PI, 14.19); step(dt);
    const i = fair.nearest(hero.x + Math.sin(hero.yaw) * .6, hero.z + Math.cos(hero.yaw) * .6); cam.yaw = 1; cam.idle = 0;
    assert.ok(Math.hypot(spot.x - fair.seat(i).x, spot.z - fair.seat(i).z) < 1e-9 && Math.hypot(spot.x - hero.x, spot.z - hero.z) < 2.4);
    game.input.ahead = 1; spot.do(); assert.ok(game.trip);
    let last = { x: hero.x, z: hero.z, yaw: hero.yaw };
    for (let s = 0; s < 3; s += dt) {
      cam.idle = 0; const was = cam.yaw - fair.angle; step(dt);
      assert.ok(Math.abs(wrap(cam.yaw - fair.angle - was)) < 1e-6, 'the lens goes round with him');
      assert.ok(Math.hypot(hero.x - last.x, hero.z - last.z) < 12 * dt, 'he hops, and is not simply there');
      if (s > .5) { const q = seat(i, turned(now)); assert.ok(Math.hypot(hero.x - q.x, hero.y - q.y, hero.z - q.z) < 1e-6 && Math.abs(wrap(hero.yaw - q.yaw)) < 1e-6, 'on his horse, and he looks where it goes'); }
      last = { x: hero.x, z: hero.z };
    }
    game.input.ahead = 0; cam.idle = 9; for (let s = 0; s < 2.5; s += dt) step(dt); assert.ok(Math.abs(wrap(cam.yaw - hero.yaw)) < .5, 'left alone, the lens comes behind him');
    game.input.ahead = 1; step(dt); game.input.ahead = 0; for (let s = 0; s < .6; s += dt) step(dt);
    assert.equal(game.trip, null); assert.equal(m.frozen, false);
    assert.ok(toHorses(hero, fair.angle) > .3 && Math.abs(hero.y - 14.19) < 1e-6 && out(hero) < EDGE + .1 && m.body.grounded, `off at ${out(hero).toFixed(2)}, ${hero.y}`);
    let x = hero.x, z = hero.z; for (let s = 0; s < 1.6; s += dt) { step(dt); assert.ok(Math.hypot(hero.x - x, hero.z - z) < 3 * dt + .02 && m.body.vy === 0, 'nobody throws him'); x = hero.x; z = hero.z; }
  }
  /* he thinks better of it while he is still on his way up: back from where he is, and not from the saddle */
  hero.place(FAIR[0] + 3.75, FAIR[2], -Math.PI / 2, 14.19); for (let i = 0; i < 3; i++) step(1 / 60);
  spot.do(); for (let i = 0; i < 6; i++) step(1 / 60); let last = { x: hero.x, y: hero.y, z: hero.z }; game.trip.spot.do();
  for (let i = 0; i < 40; i++) { step(1 / 60); assert.ok(Math.hypot(hero.x - last.x, hero.y - last.y, hero.z - last.z) < .3, 'he is somewhere else at once'); last = { x: hero.x, y: hero.y, z: hero.z }; }
  assert.equal(game.trip, null);
  /* he leaves the place in the middle of it */
  spot.do(); step(1 / 60); place.stop(); assert.equal(game.trip, null);
});

test('a friend who rides is on the horse of this picture, and one who walks is where he says', () => {
  now = PERIOD * 80 + 20; fair.step(); const then = fair.seat(2); now += .45; fair.step();
  const s = { ...then, act: 'idle', doing: 'seat' }, q = world.passenger(s), at = fair.seat(2);
  assert.ok(q.riding && Math.hypot(q.x - at.x, q.y - at.y, q.z - at.z) < 1e-9 && q.act === 'idle'); assert.equal(s.x, then.x);
  assert.equal(world.passenger({ ...s, y: 14.19, doing: null }).riding, undefined); assert.equal(world.passenger({ ...s, x: 7, z: 3.3, y: 14.47 }).riding, undefined);
});

test('spoken to he goes on with his round, and where he sits he turns to whoever speaks', async () => {
  const talk = spots.find(s => s.who === bear), dt = 1 / 30;
  hero.place(-13, -5.2, Math.PI, 14); now = PERIOD * 90 + 14; for (let i = 0; i < 5; i++) step(dt);
  const over = talk.do(); let last = { x: bear.x, z: bear.z };
  for (let t = 0; t < 24; t += dt) {
    step(dt); const p = keeper(now);
    assert.ok(Math.hypot(bear.x - p.x, bear.z - p.z) < 1e-6, 'his own watch goes on'); assert.ok(Math.hypot(bear.x - last.x, bear.z - last.z) < 2.4 * dt); last = { x: bear.x, z: bear.z };
    if (p.pose === 'push') assert.ok(Math.abs(wrap(bear.yaw - p.yaw)) < 1e-3, 'his face at his work');
  }
  assert.equal(keeper(now).pose, 'puff'); assert.ok(Math.abs(wrap(Math.atan2(hero.x - bear.x, hero.z - bear.z) - bear.yaw)) < .3, 'he looks at him');
  let read = false; over.then(() => { read = true; }); while (!read) { said.at(-1).done(); await new Promise(setImmediate); }   /* all that he has to say */
  for (let i = 0; i < 60; i++) step(dt); assert.ok(Math.abs(wrap(bear.yaw - keeper(now).yaw)) < .1);
});

test('a friend whose menu is open stays on his horse, while the next ones come past the spot of his last word', () => {
  now = PERIOD * 100 + 16; fair.step(); const word = { ...fair.seat(4), act: 'idle', doing: null, part: 0 };   /* line.js sends nobody's chair while his game stands */
  for (let t = 0; t < 27; t += 1 / 30) {
    now += 1 / 30; fair.step(); const q = world.passenger({ ...word }), at = fair.seat(4);
    assert.ok(q.riding && Math.hypot(q.x - at.x, q.y - at.y, q.z - at.z) < 1e-9, `after ${t.toFixed(1)} s he is not on his horse`);
  }
  /* long after, somebody else says the very same */
  now += 5; fair.step(); fair.step(); const i = fair.nearest(word.x, word.z), q = world.passenger({ ...word, y: fair.seat(i).y }); if (q.riding) assert.ok(Math.abs(wrap(q.yaw - fair.seat(i).yaw)) < 1e-9);
});

test('whoever rides throws his shadow on the platform, and not on the air beside his horse', () => {
  const deck = 14 + DECK, spot = spots.find(s => s.id === 'horse'); now = PERIOD * 110 + 20; hero.place(FAIR[0], FAIR[2] + 3.75, Math.PI, 14.19); step(1 / 60); spot.do();
  for (let i = 0; i < 60; i++) { now += 1 / 60; const on = game.trip.tick(1 / 60); assert.ok(on.under <= deck + 1e-9 && on.under >= 13.99 && on.y >= on.under - 1e-9); Object.assign(m.body, { x: on.x, y: on.y, z: on.z, ground: on.y, under: on.under }); }
  const a = avatar(0); a.enter(new THREE.Scene()); a.show(m, 1 / 60); assert.ok(m.body.y > deck + 1 && Math.abs(a.shadow.position.y - deck) < .03);
  m.body.under = undefined; a.show(m, 1 / 60); assert.ok(Math.abs(a.shadow.position.y - m.body.y) < .03, 'everybody else on what he stands on');
  assert.ok(Math.abs(world.passenger({ ...fair.seat(1), act: 'idle', doing: 'seat' }).under - deck) < 1e-9); place.stop();
});

test('from the saddle the head of the horse behind is not in the picture, on a low horse and on a high one', () => {
  const spot = spots.find(s => s.id === 'horse'), half = LENS.fov * Math.PI / 360;
  for (let i = 0; i < 6; i++) {
    const a = fair.angle + HORSES[i].at; hero.place(FAIR[0] + Math.sin(a) * 3.75, FAIR[2] + Math.cos(a) * 3.75, a + Math.PI, 14.19); spot.do(); const { reach, pitch, up } = game.framed; place.stop();
    const s = fair.seat(i), back = Math.cos(pitch) * reach, eye = { x: s.x - Math.sin(s.yaw) * back, y: s.y + up + Math.sin(pitch) * reach, z: s.z - Math.cos(s.yaw) * back }, h = HORSES[(i + 5) % 6];
    for (const u of [.61, 1.21]) for (const v of [-.17, .17]) {
      const q = onRing(fair.angle + h.at, u, v), y = 14 + h.high + BOB + .8, ahead = (q.x - eye.x) * Math.sin(s.yaw) + (q.z - eye.z) * Math.cos(s.yaw);
      assert.ok(ahead < .1 || Math.atan2(eye.y - y, ahead) - pitch > half - .03, `horse ${h.i} before the lens of ${i}: ${(Math.atan2(eye.y - y, ahead) - pitch).toFixed(2)}`);
    }
  }
});

test('no shadow lies on a side of the roof that is turned away from the sun', () => {
  for (const o of fair.group.children.filter(o => o.material.street)) {
    const s = { uniforms: {}, vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader }; o.material.onBeforeCompile(s, {});
    assert.match(s.vertexShader, /faces = horse < -\.5 \? smoothstep\(0\., \.3, dot\(/); assert.match(s.fragmentShader, /mix\(vec3\(1\.\), vec3\(\.56, \.57, \.81\), faces\)/);
  }
});
