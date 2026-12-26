/* From the paper to the whistle, including a return to either bank with every memory. The real places and E, without a browser. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { enter } from './kit/place.js';
import { before } from '../src/courses/k25/plain/play.js';
import { HOUR, EXIT, LOOKS, GOALS } from '../src/courses/k25/plain/lines.js';
import { PLATE, LINES, GOALS as TOWN } from '../src/courses/k25/town/lines.js';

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
  await g.read(); assert.equal(lines(g).at(-1), EXIT.whistle); assert.equal(g.probe.station, 'exit');
  await use(g, 'departure', 51.3, 10.1, 1, [LOOKS.board[1]]);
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
    assert.equal(q.p.yaw, Math.atan2(near.x - q.p.x, near.z - q.p.z));
    for (let j = 0; j < 11; j++) step();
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
  room.fair.at = 1;
  for (const q of pop.all) {
    pop.visit(); q.time = 0;
    pop.tick(.02, g.hero, null);
    const by = { x: q.p.x + 1, y: q.p.y, z: q.p.z + 2 };
    const stands = !['donkey', 'tortoise', 'gold', 'grey'].includes(q.id);
    pop.tick(.02, by, by); assert.equal(q.greeted, stands, q.id);
    if (!stands) continue;
    assert.equal(q.p.pose, 'wave', q.id); assert.ok(q.full && !q.carry, q.id);
    assert.equal(q.p.yaw, Math.atan2(by.x - q.p.x, by.z - q.p.z));
    for (let i = 0; i < 30; i++) pop.tick(.1, by, by);
    assert.equal(q.wave, 0, q.id);
    pop.tick(.1, by, null); pop.tick(.1, by, by); assert.equal(q.wave, 0, q.id);
  }
  g.leave();
});
