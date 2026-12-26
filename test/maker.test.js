/* The one who makes the game, in the yard (src/world/maker.js): he is there for everybody, stands in nobody's way or picture, asks for nothing, and takes whoever wants to the test floor and back. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from './kit/place.js';
import { explore } from '../tools/reach.mjs';
import { MAKER as SAYS } from '../src/content/talk.js';
import { DOORS, GRANNY, MAKER, SPAWN, door, world } from '../src/world/layout.js';
import { circle } from '../src/engine/physics.js';
import { route } from '../src/people/steer.js';

/* The yard is there once, as in the game: whoever comes later is somebody else who remembers something else. */
const g = await enter(await import('../src/world/spots.js'), { course: 'campus', name: 'yard', from: null, bag: false }); await g.place.whole;
const visit = async ({ mem = {}, bag = false } = {}) => { g.leave(); g.game.log.length = 0; await g.back({ mem, bag, from: null }); return g; };
const up = async (g, near = .3) => { await g.go(MAKER.x + .9, MAKER.z - .9, { near }); g.face(g.probe.maker); await g.run(.05); };

test('he stands aside: behind whoever starts, off the way to granny and to the door of Κ25, and nobody is caught between him, his easel and the wall', () => {
  const at = Math.atan2(MAKER.x - SPAWN.x, MAKER.z - SPAWN.z), off = a => Math.abs(Math.atan2(Math.sin(a - at), Math.cos(a - at))) * 180 / Math.PI, k25 = door('k25');
  assert.ok(off(SPAWN.look) > 90, 'behind the first picture'); assert.ok(off(Math.atan2(GRANNY.x - SPAWN.x, GRANNY.z - SPAWN.z) + .12) > 60, 'and beside the narrow one of a phone');
  for (const [a, b] of [[SPAWN, { x: GRANNY.x - 1.4, z: GRANNY.z }], [{ x: GRANNY.x - 1.4, z: GRANNY.z }, { x: k25.x, z: k25.z + 1.4 }], [SPAWN, { x: k25.x, z: k25.z + 1.4 }]]) {
    const way = [a, ...route(world, { y: 0, ...a }, b, .34).points]; for (const [i, q] of way.slice(1).entries()) { const p = way[i], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, t = Math.max(0, Math.min(1, ((MAKER.x - p.x) * (q.x - p.x) + (MAKER.z - p.z) * (q.z - p.z)) / l ** 2)); assert.ok(Math.hypot(p.x + (q.x - p.x) * t - MAKER.x, p.z + (q.z - p.z) * t - MAKER.z) > 3); }
  }
  for (const d of DOORS) assert.ok(Math.hypot(d.x - MAKER.x, d.z - MAKER.z) > 3, `${d.id} is not his`);
  /* With his own circle too, which the yard as plain data does not have. */
  const { start, seen, back, leaks } = explore({ world: { ...world, grid: null, solids: [...world.solids, circle(MAKER.x, MAKER.z, .34, 0, 1.6)] } }), ok = new Set([start]), q = [start];
  while (q.length) for (const k of back.get(q.pop()) ?? []) if (!ok.has(k)) { ok.add(k); q.push(k); }
  assert.deepEqual([leaks, [...seen.keys()].filter(k => !ok.has(k))], [[], []]);
});

test('he draws and looks up, asks for nothing, and the goal of the yard is never his', async () => {
  const g = await visit({ bag: false }), { maker } = g.probe, goal = g.goal.text, yaws = new Set(), draws = []; g.game.sound = (name, o) => { if (name === 'pencil') draws.push(o); };
  assert.ok(Math.hypot(maker.x - MAKER.x, maker.z - MAKER.z) < .12, `he is where he was put: ${maker.x.toFixed(2)}, ${maker.z.toFixed(2)}`);
  await g.run(20, () => { yaws.add(maker.yaw.toFixed(1)); }); assert.ok(yaws.has(MAKER.draws.toFixed(1)) && yaws.has(MAKER.looks.toFixed(1))); assert.deepEqual([g.said, g.goal.text], [[], goal]); assert.equal(draws.length, 0, 'nobody hears a pencil from the place where he starts');
  g.stand(MAKER.x + 1.4, MAKER.z - 1.5); await g.run(12); assert.ok(draws.length > 4 && draws.every(o => o.far === 2.5)); assert.deepEqual(g.said, [], 'nor does he call whoever stands beside him');
  /* pushed, he stays */
  await g.push(-1, .8, 3); assert.ok(Math.hypot(maker.x - MAKER.x, maker.z - MAKER.z) < .12);
});

test('three lines and a question, no, and the next time only the question, yes', async () => {
  const g = await visit({ bag: true }), goal = g.goal.text; await up(g); assert.equal(g.offered(), 'maker'); await g.act(); await g.read();
  assert.deepEqual(g.said.map(l => l[1]), [...SAYS.first, SAYS.ask]); assert.ok(g.said.map(l => l[1]).join(' ').split(/\s+/).length <= 45); assert.deepEqual(g.asked.options, SAYS.answers);
  g.answer(1); await g.run(.4); assert.equal(g.said.at(-1)[1], SAYS.no); assert.equal(g.goal.text, goal); await g.read(); assert.deepEqual(g.game.log, []);
  await g.run(2); await up(g); g.said.length = 0; await g.act(); await g.read(); assert.deepEqual(g.said.map(l => l[1]), [SAYS.again]); g.answer(0); await g.run(.4); assert.deepEqual(g.game.log, ['trials']);
  /* and back, beside him, with the yard before one */
  g.leave(); g.said.length = 0; await g.back({ from: 'trials' }); assert.ok(Math.hypot(g.hero.x - MAKER.back.x, g.hero.z - MAKER.back.z) < .2); await g.read(); assert.deepEqual(g.said.map(l => l[1]), [SAYS.back[0]]); assert.equal(g.goal.text, goal);
  g.leave(); g.said.length = 0; await g.back({ from: 'trials' }); await g.read(); assert.deepEqual(g.said.map(l => l[1]), [SAYS.back[1]]);
  g.leave(); g.said.length = 0; await g.back({ from: 'k25' }); await g.run(1); assert.deepEqual(g.said, []);
});

test('whoever walks off in the middle of his «no» finds him at his board again', async () => {
  const g = await visit({ mem: { maker: true } }), { maker } = g.probe; await up(g); await g.act(); await g.read(); g.answer(1); await g.run(.4); await g.go(0, 0); await g.read(); await g.run(12);
  assert.ok(Math.hypot(maker.x - MAKER.x, maker.z - MAKER.z) < .12); await up(g); assert.equal(g.offered(), 'maker');
});
