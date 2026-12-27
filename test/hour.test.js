/* From the paper to the whistle, including both banks, his grip on the plate and room to turn in town. The real places and E, without a browser.
   Cut both conversations and the throw, then come back for what was missing. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { enter } from './kit/place.js';
import { before } from '../src/courses/k25/plain/play.js';
import { HOUR, EXIT, LOOKS, GOALS } from '../src/courses/k25/plain/lines.js';
import { PLATE, LINES, GOALS as TOWN } from '../src/courses/k25/town/lines.js';
import { HELD, plate, TOP } from '../src/courses/k25/town/plate.js';
import { drive, motor, put } from '../src/player/motor.js';
import { nearby, floorAt, overlap } from '../src/engine/physics.js';
import { PIGEON_SCALE as S } from '../src/config.js';
import { avatar } from '../src/player/avatar.js';
import * as THREE from 'three';

const plain = await import('../src/courses/k25/plain/index.js'), town = await import('../src/courses/k25/town/index.js');
const home = (shared, mem = before('hour')) => enter(plain, { name: 'k25/plain', shared, mem, bird: avatar() });
const visit = (shared, together = true, mem = {}) => enter(town, { name: 'k25/town', shared, mem, bird: avatar(), met: { places: { 'k25/coast': { bridge: together } } } });
const lines = g => g.said.map(([, text]) => text);
async function use(g, id, x, z, y, expected) {
  const spot = g.place.spots.find(s => s.id === id);
  g.stand(x, z, Math.PI, y); g.face(spot.who ?? spot); await g.run(.1);
  assert.equal(g.offered(), id);
  const was = g.said.length;
  await g.act(); if (id === 'pile') await g.run(.55); await g.read(); await g.run(1.2);
  assert.deepEqual(lines(g).slice(was), expected);
}
const master = (g, expected) => use(g, 'master', 11.03, -11.35, 14, expected);
const pile = (g, expected) => use(g, 'pile', 12.57, -11.48, 14, expected);
const train = (g, i) => use(g, 'train', g.probe.room.train.door().x, 7.7, 1.2, [HOUR.driver[i]]);

test('the first talk, two refusals and only then the clock and the whistle', async () => {
  const shared = {}, g = await home(shared);
  assert.equal(g.probe.P.bridge.z, 57.6); assert.equal(g.probe.P.townBridge.z, -61.9);
  assert.equal(shared.plate, undefined); assert.equal(g.probe.station, 'hour');
  for (const [, line] of HOUR.first.slice(0, -1)) { assert.equal(g.talking.text, line); await g.act(); }
  assert.equal(g.talking.text, HOUR.first.at(-1)[1]); assert.equal(shared.plate, 1);
  await g.read(); await g.run(2);
  assert.deepEqual(lines(g), HOUR.first.map(pair => pair[1])); assert.equal(shared.plate, 1);
  await train(g, 0); assert.ok(!g.probe.bench.on);
  await use(g, 'departure', 51.3, 10.1, 1, [LOOKS.board[0]]);
  assert.equal(g.goal.at.z, 4);
  g.stand(50, -19, Math.PI, 1); await g.run(.35); assert.equal(g.goal.at.z, -61.9);
  g.leave();
  const t = await visit(shared);
  await master(t, PLATE.first.map(pair => pair[1])); assert.equal(t.mem.master, 1);
  await master(t, [PLATE.again]); assert.equal(t.goal.text, TOWN.take.text);
  await t.until(() => t.probe.granny.near(4), 15); assert.ok(t.probe.granny.near(4));
  t.watch = () => { if (t.talking) assert.ok(t.mem.old); };
  await pile(t, [...PLATE.old.map(pair => pair[1]), PLATE.ate[0]]);
  t.watch = null; assert.ok(t.mem.old); assert.equal(shared.plate, 2); assert.equal(t.hero.carrying, t.place.sign);
  await master(t, [PLATE.back]); assert.equal(t.goal.text, TOWN.back.text);
  t.leave(); await g.back(); assert.equal(g.hero.carrying, g.probe.room.sign);
  await train(g, 1); assert.ok(!g.probe.bench.on); assert.equal(g.goal.text, GOALS.hour.hang.text);
  g.stand(52.6, 10.25, Math.PI, 1); await g.run(.1); assert.equal(g.offered(), 'hang');
  const { position, uv } = g.place.scene.getObjectByName('still').getObjectByName('plain sheet').geometry.attributes;
  const blue = uv.array.slice();
  const marks = [];
  g.game.sound = name => { if (name === 'mark') marks.push(g.time); };
  g.stand(51.24, 10.25, Math.PI, 1); await g.run(.1); assert.equal(g.offered(), 'hang');
  const start = g.time;
  await g.act(); await g.run(.72);
  assert.equal(shared.plate, 2); assert.deepEqual(uv.array, blue); assert.deepEqual(marks, []);
  assert.ok(await g.until(() => marks.length, .4)); assert.deepEqual(marks, [g.time]);
  assert.ok(g.time - start > .87 && g.time - start < 1.1); assert.ok(!g.talking);
  assert.equal(shared.plate, 3); assert.ok(g.mem.hung); assert.equal(g.hero.carrying, null);
  /* Only the hour changes, four corners on each face. Neither the word nor a neighbouring sign borrows those pixels. */
  const changed = [];
  for (let i = 0; i < uv.count; i++) if (blue[i * 2] !== uv.getX(i) || blue[i * 2 + 1] !== uv.getY(i)) changed.push(position.getZ(i) > 9.4);
  assert.equal(changed.length, 8); assert.equal(changed.filter(Boolean).length, 4);
  await g.run(1.6); assert.equal(g.talking.text, HOUR.ready);
  await g.read(); assert.equal(lines(g).at(-1), EXIT.whistle[0]);
  await g.until(() => !!shared.whistle, 2); assert.ok(shared.whistle);
  await g.run(.7); await g.read(); assert.deepEqual(lines(g).slice(-2), EXIT.whistle); assert.equal(g.probe.station, 'exit');
  /* He stands below the board: the E that closed her line, pressed once more, must not show it to him again. */
  assert.equal(g.offered(), null); await g.act(); await g.run(.2); assert.equal(lines(g).at(-1), EXIT.whistle[1]);
  await g.run(1); await use(g, 'departure', 51.3, 10.1, 1, [LOOKS.board[1]]);
  g.leave();
});

test('the pile is there before he needs it, and he can take one without grandma', async () => {
  const shared = {}, t = await visit(shared, false);
  assert.equal(t.goal?.at?.x, 64); await master(t, LINES.master); await pile(t, [PLATE.look]); assert.ok(!t.mem.master && !shared.plate);
  t.leave(); shared.plate = 1; await t.back();
  await pile(t, [PLATE.look]); await master(t, PLATE.first.map(pair => pair[1]));
  t.leave(); await t.back(); assert.equal(t.goal.text, TOWN.take.text);
  await pile(t, []); assert.ok(!t.mem.old && !t.probe.granny.here); assert.equal(shared.plate, 2);
  t.leave(); shared.plate = 3; await t.back(); await master(t, LINES.master); assert.equal(t.goal?.at?.x, 64); t.leave();
  /* She came to town this time, but he got to the painter long before her. */
  const fast = await visit({ plate: 1 }, true, { master: 1 });
  await pile(fast, []); assert.ok(fast.probe.granny.here && !fast.mem.old); fast.leave();
});

test('he may start again on either bank, before, during and after, or long after his first whistle', async () => {
  const shared = {}, t = await visit(shared), g = await home(shared);
  t.leave(); g.leave();
  for (const plate of [undefined, 1, 2, 3]) {
    shared.plate = plate;
    await t.back();
    if (plate === 1 || plate === 2) assert.equal(t.goal.text, (plate === 1 ? TOWN.ask : TOWN.back).text);
    else assert.equal(t.goal?.at?.x, 64);
    assert.equal(!!t.hero.carrying, plate === 2);
    if (plate === 2) {
      const o = t.hero.carrying; o.updateWorldMatrix(true, false);
      assert.ok(o.matrixWorld.elements[5] > .94, 'he comes back with the board upright even if it last lay on the pile');
    }
    t.leave(); await g.back({ mem: before(plate === 3 ? 'exit' : 'hour') });
    assert.equal(g.probe.station, plate === 3 ? 'exit' : 'hour');
    assert.equal(!!g.hero.carrying, plate === 2);
    if (!plate) assert.equal(g.talking.text, HOUR.first[0][1]);
    else if (plate < 3) assert.equal(g.goal.text, (plate === 1 ? GOALS.hour.go : GOALS.hour.hang).text);
    g.leave();
  }
  delete shared.plate; await g.back({ mem: { ...before('hour'), red: true } });
  assert.equal(shared.plate, 3); assert.equal(g.probe.station, 'exit'); assert.ok(!lines(g).includes(HOUR.first[0][1])); g.leave();
});

test('the sign goes with him until the throw lands', async () => {
  const shared = { plate: 1 }, t = await visit(shared, false, { master: 1 });
  t.stand(12.54, -11.42, Math.PI, 14); await t.run(.1);
  const sign = t.place.sign; sign.updateWorldMatrix(true, false);
  const pile = sign.matrixWorld.clone();
  await t.act(); await t.run(.17); sign.updateWorldMatrix(true, false);
  assert.ok(pile.elements.every((x, i) => Math.abs(x - sign.matrixWorld.elements[i]) < .001), 'the top one stays put until his wings arrive');
  t.leave(); await t.back(); assert.equal(t.hero.carrying, sign); t.leave();
  const g = await home(shared); g.stand(51.24, 10.25, Math.PI, 1); await g.run(.1); await g.act(); await g.run(.44);
  assert.ok(!g.hero.carrying); g.leave(); await g.back();
  assert.equal(shared.plate, 2); assert.ok(g.hero.carrying === g.probe.room.sign);
  g.stand(51.24, 10.25, Math.PI, 1); await g.run(.1); await g.act(); await g.run(1.1);
  assert.equal(shared.plate, 3); assert.ok(g.mem.hung && !g.hero.carrying);
  g.leave(); await g.back();
  await g.read(); assert.ok(await g.until(() => shared.whistle, 3)); g.leave();
});

test('nobody calls across the border, and whoever stands by her turns just once per visit', async () => {
  const shared = {}, t = await visit(shared, false), { pop } = t.probe;
  t.leave(); shared.plate = 2;
  t.place.dress();
  const near = { x: 8, y: 14, z: -11 };
  for (let i = 0; i < 60; i++) t.place.alive(1 / 30, i / 30, near);
  assert.ok(!t.hero.carrying && !t.goal && !t.said.length && !pop.all.some(q => q.greeted));
  const q = pop.all.find(q => q.id === 'master'), step = () => pop.tick(.1, near, near);
  pop.hold('master', () => ({ ...q.p })); step(); assert.ok(!q.greeted);
  pop.hold('master', null); pop.tick(.1, near, { ...near, y: 8.5 }); assert.ok(!q.greeted);
  for (let i = 0; i < 2; i++) {
    pop.visit(); step(); assert.equal(q.p.pose, 'wave'); assert.ok(!q.carry);
    for (let j = 0; j < 11; j++) step();
    assert.ok(Math.abs(q.p.yaw - Math.atan2(near.x - q.p.x, near.z - q.p.z)) < .01);
    assert.equal(q.p.pose, 'wave');
    for (let j = 0; j < 25; j++) step();
    assert.notEqual(q.p.pose, 'wave'); assert.ok(q.greeted);
    pop.tick(.1, near, null); step(); assert.notEqual(q.p.pose, 'wave');
  }
});

test('the last line of the errand cannot take a fetched plate back', async () => {
  const shared = { plate: 2 }, g = await home(shared, { ...before('hour'), owed: ['hour#errand'] });
  await g.run(2); assert.equal(shared.plate, 2); assert.ok(g.hero.carrying); assert.equal(g.goal.text, GOALS.hour.hang.text); g.leave();
});

test('whoever leaves halfway through the talk about the errand hears it again, and the permission to take a plate survives', async () => {
  const shared = {}, g = await home(shared);
  await g.act(); await g.run(.3); assert.ok(g.probe.talking); g.leave();
  assert.ok(!shared.plate); await g.back(); assert.equal(g.talking.text, HOUR.first.parts.sign[1]); await g.read(); assert.equal(shared.plate, 1); assert.equal(g.goal.text, GOALS.hour.go.text); g.leave();
  const t = await visit(shared, false);
  t.stand(11.04, -11.35, Math.PI, 14); await t.run(.1); await t.act();
  assert.equal(t.talking.text, PLATE.first[0][1]); await t.run(.1); assert.ok(t.goal?.text);
  const { pop } = t.probe, fox = pop.all.find(q => q.id === 'boxes');
  pop.tick(.1, t.hero, fox.p); assert.ok(!fox.greeted);
  t.leave(); await t.back();
  assert.equal(t.talking, null); t.stand(11.04, -11.35, Math.PI, 14); await t.run(.2);
  assert.ok(t.mem.master); assert.equal(t.talking.text, PLATE.first.parts.clock[1]); await t.read(); await t.run(1); assert.equal(t.goal.text, TOWN.take.text); await pile(t, []); assert.equal(shared.plate, 2);
  t.leave();
});

test('all eight who stand can greet her, the two on the bench and the runners cannot', async () => {
  const g = await visit({}), { pop, room } = g.probe;
  room.fair.at = .3;   /* before he has the can in his hands: with it he waits, as the baker does with her tray */
  for (const q of pop.all) {
    pop.visit(); q.time = 0;
    for (let i = 0; i < 40; i++) { pop.tick(.02, g.hero, null); q.time = 0; }   /* the turn from where the one before left him */
    const by = { x: q.p.x + 1, y: q.p.y, z: q.p.z + 2 };
    const stands = !['donkey', 'tortoise', 'gold', 'grey'].includes(q.id);
    const had = q.carry, turned = () => Math.abs(Math.atan2(Math.sin(q.p.yaw - was), Math.cos(q.p.yaw - was))); let was = q.p.yaw;
    pop.tick(.02, by, by); assert.equal(q.greeted, stands, q.id);
    if (!stands) continue;
    assert.equal(q.p.pose, 'wave', q.id); assert.ok(q.full && !q.carry, q.id);
    /* He turns to her and back on his feet, not in one frame, and what he had in his hands is somewhere all the while: it was gone until he had it again. */
    for (let i = 0; i < 120; i++) {
      assert.ok(turned() < .6, `${q.id} spins ${turned()}`); assert.ok(!had || q.carry || q.laid.visible, `${q.id} has lost it`);
      if (i === 30) assert.ok(Math.abs(Math.atan2(Math.sin(q.p.yaw - Math.atan2(by.x - q.p.x, by.z - q.p.z)), Math.cos(q.p.yaw - Math.atan2(by.x - q.p.x, by.z - q.p.z)))) < .05, q.id);
      was = q.p.yaw; pop.tick(.02, by, by);
    }
    for (let i = 0; i < 6; i++) pop.tick(.1, by, by);
    assert.equal(q.wave, 0, q.id);
    pop.tick(.1, by, null); pop.tick(.1, by, by); assert.equal(q.wave, 0, q.id);
  }
  g.leave();
});

test('as long as the picture is somewhere else he stands, and with the key held down he does not run on blindly', async () => {
  const shared = { plate: 1 }, t = await visit(shared, false);
  t.stand(11.04, -11.35, Math.PI, 14); await t.run(.1); await t.act();
  const moved = async () => { const { x, z } = t.hero; await t.push(1, 1, .8); return Math.hypot(t.hero.x - x, t.hero.z - z); };
  assert.equal(t.talking.text, PLATE.first[0][1]);
  while (t.talking.text !== PLATE.first[2][1]) { await t.act(); await t.run(.1); }
  assert.ok(t.probe.shown); assert.ok(await moved() < .05, 'the pile is in the picture, and he walks');
  await t.act(); await t.run(.1); assert.equal(t.talking.text, PLATE.first[3][1]); assert.ok(await moved() > 1, 'his own picture again, and he may go');
  await t.read(); await t.run(1.2); t.leave();
  const g = await home(shared); await g.run(.5);
  g.stand(51.3, 10.1, Math.PI, 1); g.face(g.place.spots.find(s => s.id === 'departure')); await g.run(.1); assert.equal(g.offered(), 'departure'); await g.act(); await g.run(.1);
  const { x, z } = g.hero; assert.ok(g.probe.shown); await g.push(0, 1, .8); assert.ok(Math.hypot(g.hero.x - x, g.hero.z - z) < .05);
  g.leave(); await g.back(); await g.run(.2); assert.ok(!g.game.motor.frozen, 'whoever leaves in the middle can walk when he is back'); g.leave();
});

test('the real feathers meet the rim, with the beak above it and even the scarf and feet outside', () => {
  const a = avatar(0, { scarf: () => true }), b = plate(new THREE.MeshBasicMaterial(), [0, 0, 1, 1]), m = motor(0, 0);
  a.enter(new THREE.Scene()); a.bag(true); a.carry(b, HELD);
  const { body, joints } = a.model, { position, skinIndex } = body.geometry.attributes, { bones, boneInverses } = body.skeleton;
  const { index } = body.geometry, pts = Array.from({ length: position.count }, () => new THREE.Vector3());
  const inverse = new THREE.Matrix4(), skin = new THREE.Matrix4(), tri = new THREE.Triangle();
  const box = new THREE.Box3(new THREE.Vector3(-.42, 0, -.038), new THREE.Vector3(.42, .46, .038));
  const inside = box.clone().expandByScalar(-.0004), close = box.clone().expandByScalar(.0004);
  function check(name) {
    a.root.updateMatrixWorld(true); inverse.copy(b.matrixWorld).invert();
    let chin = Infinity;
    /* Each vertex belongs to one bone. Compare the drawn skin, in the board's own axes, to within .4 mm. */
    for (let i = 0; i < pts.length; i++) {
      const j = skinIndex.getX(i), p = pts[i].fromBufferAttribute(position, i).applyMatrix4(skin.multiplyMatrices(bones[j].matrixWorld, boneInverses[j]));
      if (bones[j] === joints.head) chin = Math.min(chin, p.y);
      p.applyMatrix4(inverse);
    }
    assert.ok(chin > box.clone().applyMatrix4(b.matrixWorld).max.y, name + ' face');
    const on = new Set();
    for (let i = 0; i < index.count; i += 3) {
      const j = index.getX(i), bone = bones[skinIndex.getX(j)];
      tri.set(pts[j], pts[index.getX(i + 1)], pts[index.getX(i + 2)]);
      if (!close.intersectsTriangle(tri)) continue;
      assert.ok(bone === joints.wingL || bone === joints.wingR, name + ' body');
      assert.ok(!inside.intersectsTriangle(tri), name + ' feather through board');
      on.add(bone);
    }
    assert.equal(on.size, 2, name + ' grip');
  }
  for (const [act, ...parts] of [['idle', 16], ['run', 8], ['jump', 9], ['land', 4], ['seat', 5, 16, 2], ['sit', 5, 16, 5],
    ['peck', 6], ['hurt', 2, 4, 4, 8, 5], ['throw', 3], ['take', 8]]) {
    for (const [part, count] of parts.entries()) for (let pose = 0; pose < count; pose++) {
      const move = ['seat', 'sit', 'peck', 'hurt', 'throw'].includes(act);
      Object.assign(m, { act: move || act === 'take' ? 'idle' : act, pose, stride: pose / 8, doing: move ? { name: act, part, pose, room: 1.2 } : null });
      if (act === 'take') a.load.from = { pose, y: TOP.high / S, z: TOP.away / S };
      for (const k of [0, 1, -1]) {
        Object.assign(a.load, { x: .12 * k, y: .045 * k, z: -.065 * k });
        m.fresh = true; a.show(m, 0);
        const name = [act, part, pose, k].join(' ');
        if (act !== 'take' || pose >= 2) check(name);
      }
    }
  }
  a.free();
});

test('beside walls, in corners, on stairs and past people he makes room for the board without a jump, and never looks away from where he goes', async t => {
  const a = avatar(0, { scarf: () => true }), g = await enter(town, { name: 'k25/town', shared: { plate: 2 }, bird: a });
  const { world, sign } = g.place, m = g.game.motor, seen = new Set(), kinds = new Set();
  const corners = Array.from({ length: 4 }, (_, i) => new THREE.Vector3(i & 1 ? .42 : -.42, i & 2 ? .46 : 0, .038)), pt = new THREE.Vector3(), dt = 1 / 60;
  let frames = 0, wide = 0, x0, z0;
  /* deep: how far the worst corner is in something */
  const deep = () => corners.reduce((worst, corner) => {
    const { x, y, z } = pt.copy(corner).applyMatrix4(sign.matrixWorld);
    for (const s of nearby(world, x, z)) if (y > s.y0 && y < s.y1 && !s.air) worst = Math.max(worst, Math.min(overlap(s, x, z, .0001)?.depth ?? 0, y - s.y0, s.y1 - y));
    return worst;
  }, 0);
  function step(x, z) {
    drive(m, world, { x, z, dash: true }, dt); m.events.length = 0;
    a.show(m, dt); sign.updateWorldMatrix(true, false); frames++;
    for (const { solid: s } of m.body.touching) { seen.add(s); kinds.add(s.tag ?? (s.carousel ? 'horse' : !s.edges ? 'post' : s.edges[0].nx && s.edges[0].nz ? 'turned' : 'box')); }
    const { position: p, rotation } = a.root, dx = p.x - m.body.x - m.soft.x, dz = p.z - m.body.z - m.soft.z;
    assert.equal(rotation.y, m.yaw);
    assert.ok(Math.hypot(dx, dz) < .75, `he stands ${Math.hypot(dx, dz)} m from his feet`);
    if (x0 !== undefined) assert.ok(Math.hypot(dx - x0, dz - z0) < .05, `he jumps ${Math.hypot(dx - x0, dz - z0)} m at ${m.body.x}, ${m.body.y}, ${m.body.z}`);
    x0 = dx; z0 = dz; if (deep() > .1) wide++;
  }
  /* Up to every solid, upper storeys and single treads too, round on the spot, along it and away. */
  for (const [i, s] of world.solids.entries()) {
    if (s.veil || s.y1 <= 1.2) continue;
    const e = s.edges?.[i % s.edges.length], dx = e?.nx ?? Math.sin(i * 2.7), dz = e?.nz ?? Math.cos(i * 2.7);
    const x = e ? e.x + .5 * e.dx * e.l : s.x + dx * s.r, z = e ? e.z + .5 * e.dz * e.l : s.z + dz * s.r;
    const y = floorAt(world, x + .75 * dx, z + .75 * dz, .32, s.y1 - .5), u = x + dx * .8, v = z + dz * .8;
    if (y + .2 >= s.y1 || s.y0 >= y + 1.6 || nearby(world, u, v).some(o => o.y1 > y + .2 && o.y0 < y + 1.65 && overlap(o, u, v, .34))) continue;
    put(m, u, v, Math.atan2(-dx, -dz), y); x0 = undefined;
    for (let j = 0; j < 20; j++) step(-dx, -dz);
    for (let j = 0; j < 24; j++) { m.yaw += Math.PI / 12; step(0, 0); }
    for (let j = 0; j < 14; j++) step(dz - .35 * dx, -dx - .35 * dz);
    for (let j = 0; j < 8; j++) step(dx, dz);
  }
  /* And where he falls past the treads of the high stair. */
  put(m, 1.66, -61.26, 2.27, 32.85); Object.assign(m.body, { vy: -5.65, ground: 15.3, grounded: false }); x0 = undefined;
  for (let j = 0; j < 60; j++) { m.yaw += Math.PI / 18; step(0, 0); }
  t.diagnostic(`${frames} frames, ${seen.size} solids touched, a corner in one for ${(100 * wide / frames).toFixed(1)}%`);
  /* Before a plain wall he comes to rest with the whole board outside. */
  for (const [x, z, yaw, y] of [[18.9, 29.3, Math.PI, 3], [18.9, 29.3, 2.4, 3], [16, 29.3, 1.9, 3], [-18.9, 29.3, -2.2, 3]]) {
    put(m, x, z, yaw, y); x0 = undefined;
    for (let j = 0; j < 42; j++) step(Math.sin(yaw), Math.cos(yaw));
    assert.ok(m.body.touching.length, 'a wall'); assert.ok(deep() < .01, `at the wall, looking ${yaw.toFixed(1)}: ${deep()}`);
  }
  for (const kind of ['actor', 'post', 'horse', 'turned', 'box']) assert.ok(kinds.has(kind), kind);
  assert.ok(seen.size > 800); assert.ok(wide / frames < .08); g.leave();
});

test('grandma does not tell him on the square that the painter is on the square, and no wheat is said to be where he sees the town', async () => {
  const t = await visit({ plate: 1 }), she = t.probe.granny.spot;
  t.stand(0, 22, Math.PI, 3); await t.run(.2); she.do(); await t.run(.2); assert.equal(t.talking.text, PLATE.granny[0]); await t.read();
  t.stand(8, -9, Math.PI, 14); await t.run(.2); she.do(); await t.run(.2); assert.ok(LINES.granny.includes(t.talking.text)); await t.read(); t.leave();
  const g = await home({ plate: 2 }), n = g.said.length;
  g.stand(54.5, -59, Math.PI, 1); await g.run(.2); g.place.on.insist({ barrier: 'ditch' }); await g.run(.2); assert.equal(g.said.length, n);
  g.stand(67, 10, Math.PI / 2, 1); await g.run(.2); g.place.on.insist({ barrier: 'ditch' }); await g.run(.2); assert.equal(g.talking.text, LOOKS.ditch); await g.read(); g.leave();
});

test('she steps out of the line to whoever talks to him, and not only out of the line to himself', async () => {
  const t = await visit({ plate: 1 }), { granny, pop, WHO } = t.probe, { camera } = t.game.view;
  for (const [id, x, z, y] of [['boxes', 5.6, 7.6, 8.5], ['post', 38.4, 82.3, 1]]) {
    const who = WHO[id], q = pop.all.find(q => q.id === id); if (id === 'post') q.time = 0;
    t.stand(x, z, Math.atan2(who.x - x, who.z - z), y); await t.run(.6); t.face(who); await t.run(.3);
    /* right before the one he talks to, seen from the lens, and beside him */
    const e = camera.position, dx = who.x - e.x, dz = who.z - e.z, d = Math.hypot(dx, dz), k = (d - 1.5) / d, off = g => Math.abs((dz * (g.x - e.x) - dx * (g.z - e.z)) / d);
    granny.walks.halt(granny.who); granny.who.place(e.x + dx * k, e.z + dz * k, 0, y); granny.walks.beside(granny.who); assert.ok(off(granny.who) < .9);
    t.place.spots.find(s => s.id === id).do(); await t.run(3); assert.ok(t.talking, id);
    const { x: gx, z: gz } = granny.who, on = ((gx - e.x) * (who.x - e.x) + (gz - e.z) * (who.z - e.z)) / Math.hypot(who.x - e.x, who.z - e.z);
    const ex = who.x - e.x, ez = who.z - e.z, far = Math.hypot(ex, ez), aside = Math.abs((ez * (gx - e.x) - ex * (gz - e.z)) / far);
    assert.ok(aside > .8 || on > far, `she stands ${aside.toFixed(2)} m beside the line to ${id}`);
    await t.read(); await t.run(1.2);
  }
  t.leave();
});

test('while he reads, the plate lies beside him, flat and face up, and then he has it again exactly as before', async () => {
  const t = await visit({ plate: 2 }, false), a = avatar(0), scene = new THREE.Scene(), board = plate(new THREE.MeshBasicMaterial(), [0, 0, 1, 1]), m = t.game.motor, box = new THREE.Box3(), show = n => { for (let i = 0; i < n; i++) { a.show(m, 1 / 30); scene.updateMatrixWorld(true); } };
  a.enter(scene); a.carry(board, HELD); show(20); const p = board.position.clone(), q = board.quaternion.clone(), { x, y, z } = m.body, at = { x: x + .9, y, z, yaw: .4 };
  assert.ok(a.lay(at)); assert.equal(a.carrying, null); assert.equal(board.parent, scene); let last = Infinity;
  for (let i = 0; i < 12; i++) { a.settle(1 / 30); scene.updateMatrixWorld(true); const d = Math.hypot(board.position.x - at.x, board.position.z - at.z); last = d; }
  assert.equal(a.settle(1 / 30), false, 'it lies still'); box.setFromObject(board); assert.ok(box.min.y > y && box.max.y < y + .12, `it lies flat, ${(box.min.y - y).toFixed(3)} to ${(box.max.y - y).toFixed(3)} m over the ground`); const c = box.getCenter(new THREE.Vector3()); assert.ok(Math.hypot(c.x - at.x, c.z - at.z) < .02 && last < .5);
  a.lift(); assert.equal(a.carrying, board); show(1); assert.ok(board.position.distanceTo(p) > .3, 'it comes up from where it lay'); show(14); assert.ok(board.position.distanceTo(p) < 1e-6 && board.quaternion.angleTo(q) < 1e-6); a.lift(); assert.equal(a.carrying, board);
  /* whoever leaves meanwhile leaves nothing behind, and a throw in the middle of it takes the right thing */
  a.lay(at); a.enter(new THREE.Scene()); assert.equal(board.parent, null); a.lift(); assert.equal(a.carrying, null); a.carry(board, HELD); show(3); a.lay(at); a.settle(1); a.lift(); a.launch(m, { x: x + 3, y, z }, () => {}); assert.equal(a.carrying, null); t.leave();
});
