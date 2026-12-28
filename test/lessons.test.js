/* A reply belongs to a speaker and a task for one visit. Whoever has begun says it to the end, also while he walks or jumps (28/12/2026). What he did not hear, out of earshot, only E asks for. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { enter } from './kit/place.js';
import { LINES } from '../src/courses/k25/hall/lines.js';
import { before } from '../src/courses/k25/plain/play.js';
import { ENTRY, GOALS } from '../src/courses/k25/plain/lines.js';

test('ask the proctor, or sit down, or leave during her rules', async () => {
  const g = await enter(await import('../src/courses/k25/hall/index.js'), { name: 'k25/hall', mem: { met: true } });
  const spot = id => g.place.spots.find(s => s.id === id), chat = spot('chat');
  const ask = async () => {
    g.stand(chat.x, chat.z, 0); await g.run(.3); assert.ok(!g.talking);
    assert.equal(g.offered(), chat.id); await g.act(); await g.until(() => g.talking, 2);
  };
  g.stand(0, -5); spot('stack-1').do(); assert.ok(await g.until(() => g.talking));
  await g.act(); await g.run(.2); const here = g.talking?.text;
  assert.ok(here && LINES.rules.includes(here));
  await g.push(0, 0, .6, true); assert.equal(g.talking?.text, here, 'a jump takes no words away'); await g.push(0, 1, 1.2); assert.equal(g.talking?.text, here, 'and walking neither');
  g.stand(0, 60); assert.ok(await g.until(() => !g.talking, 30), 'far away it goes once there was time to read it'); await g.run(1); assert.ok(!g.talking);
  await ask(); assert.ok(LINES.rules.indexOf(g.talking.text) > LINES.rules.indexOf(here), `the rest of it: ${g.talking.text}`);
  g.stand(0, 60); assert.ok(await g.until(() => !g.talking, 30)); await g.run(.5);
  g.place.spots.find(s => s.id.startsWith('seat-') && s.when()).do(); await g.run(.5);
  assert.ok(g.probe.seat); assert.ok(!g.game.stage.again('proctor'));
  g.leave(); await g.back(); await ask(); assert.ok(!LINES.rules.includes(g.talking?.text)); g.leave();
});

test('the first wrong train, the fifth right one and the trip away from the lever', async () => {
  const plain = await import('../src/courses/k25/plain/index.js');
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('entry'), judged: 4, owed: ['platform', 'judge'] } });
  const p = g.probe.P.lever, j = g.probe.S.entry.probe;
  for (const right of [false, true]) {
    g.stand(p.x, p.z); assert.ok(await g.until(() => { if (g.talking) g.game.stage.next(); return j.small?.asking; }, 25));
    await g.run(1); j.answers(!right); assert.ok(await g.until(() => g.talking, 20)); const text = g.talking.text;
    await g.push(-1, 0, 2); await g.run(2);
    assert.ok(!g.panel && !g.probe.shown && !g.probe.doing, [right, !!g.panel, g.talking?.text, !!g.probe.shown, !!g.probe.doing, g.hero.x, g.hero.z].join()); await g.until(() => !g.talking, 25);
    assert.equal(g.said.filter(l => l[1] === text).length, 1);
    assert.equal(g.mem.judged, right ? 5 : 4);
  }
  g.leave(); await g.back(); await g.run(1);
  assert.ok(!g.said.some(l => ENTRY.hello.some(([, t]) => t === l[1]))); g.leave();
});

test('a telegram without a reply cannot be a mistake', async () => {
  const plain = await import('../src/courses/k25/plain/index.js');
  const g = await enter(plain, { mem: { ...before('wire'), lena: 2, known: true, board: { n: 1, text: 'b*a*' } } });
  const { P, S } = g.probe;
  g.stand(P.telegraph.x, P.telegraph.z); await g.run(1); await g.act(); await g.run(1);
  assert.ok(S.wire.probe.writing); S.wire.probe.send(); await g.run(.55); g.leave(); await g.back(); await g.run(3);
  assert.ok(!g.mem.tries && !g.mem.lastTry && !g.mem.sent); assert.equal(g.goal.text, GOALS.wire.write.text); g.leave();
});

test('at the classroom walls and the approach to the tolls the lens still sees him', async () => {
  const { W, D } = await import('../src/courses/k25/class/room.js');
  const c = await enter(await import('../src/courses/k25/class/index.js'), { name: 'k25', from: 'yard', mem: { slept: true } });
  const check = async (g, x, z, yaw) => {
    g.stand(x, z, yaw); await g.run(.3);
    const v = new Vector3(g.hero.x, g.hero.y + .8, g.hero.z).project(g.game.view.camera);
    assert.ok(Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) < 1, [x, z, yaw, v.toArray()].join());
  };
  for (let x = -4.8; x <= 4.8; x += .4) if (Math.abs(x) > 1) await check(c, x, D - .3, Math.PI);
  for (const d of [-1, 1]) for (let z = -3; z < 4; z += .4) await check(c, d * (W - .3), z, -d * Math.PI / 2);
  c.leave();
  const g = await enter(await import('../src/courses/k25/coast/index.js'), { size: [844, 390], mem: { seen: true, met: true, hill: 'told', walked: 6, called: true, lamp: true, wish: true, told: true } });
  for (let z = -31; z > -37; z -= .4) await check(g, 5, z, Math.PI);
  g.leave();
});

test('leaving during the first wrong arrow cancels the rolling wagon and its reply', async () => {
  const g = await enter(await import('../src/courses/k25/plain/index.js'), { mem: { ...before('entry'), judged: 5 } });
  const d = g.probe.things.entry, onto = async id => {
    const p = d.plan.state(id), { x, z } = d.plan.world(p.x, p.y); g.stand(x, z); await g.run(.7); await g.read();
  };
  await onto('p0'); await g.run(1); await g.read(); await onto('p0'); await g.act(); assert.ok(d.held);
  await onto(d.down[0]); await g.act(); await g.run(.35); assert.ok(!d.held && !g.mem.fails);
  g.leave(); await g.back(); g.said.length = 0; await g.run(4);
  assert.ok(!g.mem.fails && !g.said.length); g.leave();
});
