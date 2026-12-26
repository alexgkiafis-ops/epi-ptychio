/* From the paper to the whistle, including a return to either bank with every memory. The real places and E, without a browser. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { enter } from './kit/place.js';
import { before } from '../src/courses/k25/plain/play.js';
import { HOUR, EXIT, LOOKS, GOALS } from '../src/courses/k25/plain/lines.js';
import { PLATE, LINES, GOALS as TOWN } from '../src/courses/k25/town/lines.js';
import { HELD, plate } from '../src/courses/k25/town/plate.js';
import { avatar } from '../src/player/avatar.js';
import * as THREE from 'three';

const plain = await import('../src/courses/k25/plain/index.js'), town = await import('../src/courses/k25/town/index.js');
const home = (shared, mem = before('hour')) => enter(plain, { name: 'k25/plain', shared, mem });
const visit = (shared, together = true, mem = {}) => enter(town, { name: 'k25/town', shared, mem, met: { places: { 'k25/coast': { bridge: together } } } });
const lines = g => g.said.map(([, text]) => text);
async function use(g, id, x, z, y, expected) {
  const spot = g.place.spots.find(s => s.id === id);
  g.stand(x, z, Math.PI, y); g.face(spot.who ?? spot); await g.run(.1);
  assert.equal(g.offered(), id);
  const was = g.said.length;
  await g.act(); await g.read(); await g.run(1.2);
  assert.deepEqual(lines(g).slice(was), expected);
}
const master = (g, expected) => use(g, 'master', 11.03, -11.35, 14, expected);
const pile = (g, expected) => use(g, 'pile', 12.57, -11.48, 14, expected);
const train = (g, i) => use(g, 'train', g.probe.room.train.door().x, 7.7, 1.2, [HOUR.driver[i]]);

test('the first talk, two refusals and only then the clock and the whistle', async () => {
  const shared = {}, g = await home(shared);
  assert.equal(g.probe.P.bridge.z, 57.6); assert.equal(g.probe.P.townBridge.z, -61.9);
  assert.equal(shared.plate, undefined); assert.equal(g.probe.station, 'hour');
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
  await pile(t, [...PLATE.old.map(pair => pair[1]), PLATE.ate[0]]);
  assert.ok(t.mem.old); assert.equal(shared.plate, 2); assert.equal(t.hero.carrying, t.place.sign);
  await master(t, [PLATE.back]); assert.equal(t.goal.text, TOWN.back.text);
  t.leave(); await g.back(); assert.equal(g.hero.carrying, g.probe.room.sign);
  await train(g, 1); assert.ok(!g.probe.bench.on); assert.equal(g.goal.text, GOALS.hour.hang.text);
  g.stand(52.6, 10.25, Math.PI, 1); await g.run(.1); assert.equal(g.offered(), 'hang');
  const { position, uv } = g.place.scene.getObjectByName('still').getObjectByName('plain sheet').geometry.attributes;
  const blue = uv.array.slice();
  g.stand(51.24, 10.25, Math.PI, 1); await g.run(.1); assert.equal(g.offered(), 'hang'); await g.act();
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
  assert.equal(t.goal, null); await master(t, LINES.master); await pile(t, [PLATE.look]); assert.ok(!t.mem.master && !shared.plate);
  t.leave(); shared.plate = 1; await t.back();
  await pile(t, [PLATE.look]); await master(t, PLATE.first.map(pair => pair[1]));
  t.leave(); await t.back(); assert.equal(t.goal.text, TOWN.take.text);
  await pile(t, []); assert.ok(!t.mem.old && !t.probe.granny.here); assert.equal(shared.plate, 2);
  t.leave(); shared.plate = 3; await t.back(); await master(t, LINES.master); assert.equal(t.goal, null); t.leave();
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
    assert.equal(t.goal?.text, [undefined, TOWN.ask.text, TOWN.back.text, undefined][plate]);
    assert.equal(!!t.hero.carrying, plate === 2);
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

test('leaving halfway through a conversation gives neither the errand nor permission to take a plate', async () => {
  const shared = {}, g = await home(shared);
  await g.act(); await g.run(.3); assert.ok(g.probe.talking); g.leave();
  assert.ok(!shared.plate); await g.back(); assert.equal(g.talking.text, HOUR.first[0][1]);
  await g.read(); assert.equal(shared.plate, 1); g.leave();
  const t = await visit(shared, false);
  t.stand(11.04, -11.35, Math.PI, 14); await t.run(.1); await t.act();
  assert.equal(t.talking.text, PLATE.first[0][1]); await t.run(.1); assert.equal(t.goal, null);
  const { pop } = t.probe, fox = pop.all.find(q => q.id === 'boxes');
  pop.tick(.1, t.hero, fox.p); assert.ok(!fox.greeted);
  t.leave(); await t.back();
  assert.ok(!t.mem.master); await pile(t, [PLATE.look]); await master(t, PLATE.first.map(pair => pair[1]));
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

test('the board on his head does not go into the wall he runs into, however he sways', async () => {
  const t = await visit({ plate: 2 }, false), a = avatar(0), scene = new THREE.Scene(), board = plate(new THREE.MeshBasicMaterial(), [0, 0, 1, 1]), box = new THREE.Box3(), m = t.game.motor;
  a.enter(scene); a.carry(board, HELD); t.stand(7.6, 22.5, 0, 3); let far = -9;   /* before the door across from the bakery */
  for (let i = 0; i < 150; i++) { await t.push(0, i < 60 ? 1 : 0, 1 / 30); a.show(m, 1 / 30); scene.updateMatrixWorld(true); if (i > 40) far = Math.max(far, box.setFromObject(board).min.z - m.body.z); }
  assert.ok(m.body.z > 24.2, 'he is at the wall'); assert.ok(far > .1 && far < m.body.r, `its face is ${far.toFixed(3)} m before him, and the wall ${m.body.r}`); t.leave();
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
