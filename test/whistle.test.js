/* One whistle for the whole journey. Listen on the frame where it reaches his beak and watch the wheels, and read his message on an older page. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { enter } from './kit/place.js';
import { before } from '../src/courses/k25/plain/play.js';
import { pack, unpack, DOING } from '../src/online/line.js';
import * as old from './kit/old/line.js';
import { mime } from '../src/online/others.js';
import { motor } from '../src/player/motor.js';
import { MOVES, figure } from '../src/player/moves.js';
import { pigeon } from '../src/player/pigeon.js';

const plain = await import('../src/courses/k25/plain/index.js');

for (const stop of ['exit', 'switch', 'leave']) test('sitting, breath, steam, wheels at ' + stop, async () => {
  const first = stop === 'exit', shared = { plate: 3 }, g = await enter(plain, { name: 'k25/plain', shared, mem: before(stop) });
  const { train } = g.probe.room, { game } = g;
  await g.run(.3); await g.read();
  if (first) {
    assert.ok(await g.until(() => shared.whistle, 2));
    await g.run(.8); await g.read();
  }
  assert.equal(shared.whistle, true);
  await g.run(1);
  g.stand(train.door().x, train.door().z + .9, Math.PI, train.door().y); await g.run(.1);
  assert.equal(g.offered(), 'train');
  await g.act(); await g.run(1); await g.read();
  assert.ok(await g.until(() => g.offered() === 'whistle', 7));
  const when = g.time, from = train.x, sounds = [], poses = new Set();
  game.sound = what => {
    if (what === 'whistle-lena' || what === 'engine') sounds.push([what, game.motor.doing.pose, g.time - when]);
  };
  g.watch = () => {
    const m = game.motor, q = figure(m);
    assert.ok(['seat', 'sat', 'blow'].includes(g.hero.doing));
    assert.equal(q.hips, .24);
    if (g.hero.doing !== 'blow') return;
    const i = m.doing.pose;
    poses.add(i);
    assert.equal(!!q.puff, i >= 5 && i < 17);
    if (q.puff) assert.equal(q.lift, 1);
  };
  await g.act();
  assert.ok(await g.until(() => train.x !== from, 3));
  assert.equal(poses.size, 29);
  assert.deepEqual(sounds.map(([what]) => what), ['whistle-lena', 'engine']);
  assert.equal(sounds[0][1], MOVES.blow.hit);
  assert.equal(sounds[1][1], MOVES.blow.hit + 12);
  assert.ok(Math.abs(sounds[0][2] - .31) < .07);
  assert.ok(Math.abs(sounds[1][2] - sounds[0][2] - .75) < .04);
  assert.ok(Math.abs(g.time - when - (first ? 2.5 : 2.1)) < .1);
  assert.equal(g.hero.doing, 'sat');
  g.leave();
});

test('the mouthpiece stays in the beak and the far wing cups the barrel through the whole breath', () => {
  const bird = pigeon(), m = motor(0, 0), { head, wingL, brass } = bird.joints;
  bird.whistle(true);
  for (let pose = 4; pose <= 16; pose++) {
    m.doing = { name: 'blow', part: 0, pose };
    bird.strike(figure(m));
    const beak = head.localToWorld(new Vector3(0, -.104, .468)), tip = wingL.localToWorld(new Vector3(0, -.98, -.27));
    assert.ok(brass.worldToLocal(beak).distanceTo(new Vector3(.043, -.165, 0)) < .001);
    const { x, y, z } = brass.worldToLocal(tip);
    assert.ok(Math.hypot(x, y) < .079 && Math.abs(z + .056) < .015, 'wing at pose ' + pose);
  }
});

test('one breath across the line, sitting on an older page', () => {
  assert.deepEqual(DOING.slice(0, -1), old.DOING);
  assert.deepEqual(DOING.slice(1), Object.keys(MOVES));
  const m = motor(3, 5), there = motor(0, 0), bird = pigeon();
  const triangles = () => (bird.body.geometry.drawRange.count + bird.line.geometry.drawRange.count) / 3;
  bird.bag(true);
  const bare = triangles();
  m.whistle = true; m.doing = { name: 'blow', part: 0 };
  const word = pack(m, { bag: true }), says = unpack(word);
  assert.equal(old.unpack(word).doing, 'sat');
  for (let i = 0; i < 40; i++) {
    mime(there, says, 0, 1 / 16);
    assert.equal(there.whistle, true); assert.equal(there.doing.name, 'blow');
    bird.whistle(there.whistle); bird.strike(figure(there));
    assert.ok(triangles() > bare && triangles() <= bare + 347);
  }
  assert.equal(there.doing.pose, 28);
  m.doing = { name: 'sat', part: 0 };
  mime(there, unpack(old.pack(m)), 0, .1);
  assert.equal(there.whistle, false); assert.equal(there.doing.name, 'sat');
});
