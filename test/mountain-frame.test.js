/* The frame of the Βουνό (src/courses/k25/mountain/index.js) as one plays it, in Node: the true land with all its pieces, everybody at his place in every state of the memory, what is said on the way, what
   answers when he pushes against something that is shut, and the way out with the cabin. What the stations do is theirs to test: nothing here depends on whether they are built. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from './kit/place.js';
const warned = []; console.warn = (...a) => warned.push(a.join(' '));
const place = await import('../src/courses/k25/mountain/index.js'), L = await import('../src/courses/k25/mountain/lines.js'), { FOLK, STATIONS, STEPS, before, says } = await import('../src/courses/k25/mountain/play.js');

const g = await enter(place, { course: 'k25', name: 'k25/mountain' }), { probe, hero } = g, { P, WHO } = probe, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/* What the cabin needs of the game, and the kit has not: somebody who sits in it goes with it (game.board), and E is what the cabin offers him. */
let way = null; g.game.board = w => { const was = way; way = w; if (!w) return; was?.lost?.(); }; g.watch = () => { const p = way?.tick(1 / 30); if (p) hero.place(p.x, p.z, p.yaw ?? hero.yaw, p.y); };
/** In again as somebody who remembers that. */
async function as(mem, secs = .6) { way = null; await g.back({ mem: structuredClone(mem) }); g.said.length = 0; await g.run(secs); }
const heard = line => g.said.some(([, t]) => t === line), first = lines => [lines].flat(2).find(t => /[α-ω]/.test(t));

test('off the train the driver comes to them, and says how it is; what grandma means one sees', async () => {
  await g.until(() => g.said.length > 0, 12); assert.ok(near(WHO.driver, hero) < 4.6, `he talks from ${near(WHO.driver, hero).toFixed(1)} m`); assert.ok(near(WHO.granny, hero) < 4); await g.read(9);
  for (const [, line] of L.ARRIVE) assert.ok(heard(line), line); assert.ok(g.mem.met); await g.run(.4); assert.deepEqual([g.goal.text, g.goal.want, g.goal.why], [L.GOALS.pile.out.text, L.GOALS.pile.out.want, L.GOALS.pile.out.why]); assert.ok(near(g.goal.at, P.gate) < .1);
});

test('wherever he goes on, there is a goal, everybody is at his place, and nobody stands in something', async () => {
  for (const s of STATIONS) for (const [n] of STEPS[s].entries()) {
    warned.length = 0; const mem = before(s, n), what = `${s}, ${n}`; await as(mem); const bad = warned.filter(w => /solid|finds no way/.test(w)); assert.deepEqual(bad, [], what);
    assert.ok(g.goal?.text && g.goal.want && g.goal.why, `${what}: ${g.goal?.text}`); assert.ok(hero.y > -.1, `${what}: he stands at ${hero.y}`); assert.ok(near(WHO.granny, hero) < 16, `${what}: grandma is ${near(WHO.granny, hero).toFixed(1)} m away`);
    const over = mem.step > 2; assert.equal(WHO.stavros.y > 2, !mem.step, `${what}: Σταύρος hangs in the air as long as the crane does not work`); assert.equal(WHO.stavros.x < 10, over, `${what}: and is over there as soon as there is a bridge`); assert.ok(near(WHO.eleftheria, P.bench) < .3 && WHO.eleftheria.y > 23, what);
  }
});

test('whoever can be seen answers, also the six who work', async () => {
  await as(before('pile', 1));
  for (const who of ['despo', 'mitsos', 'eleftheria', ...FOLK]) {
    const a = WHO[who]; g.said.length = 0; await g.run(1.2); g.stand(a.x + Math.sin(a.yaw) * 1.3, a.z + Math.cos(a.yaw) * 1.3, a.yaw + Math.PI, a.y + .1); g.face(a); await g.run(.5); const spot = g.place.spots.find(s => s.id === who); assert.ok(spot && (!spot.when || spot.when()), `${who} can be spoken to`);
    spot.do(); await g.run(.4); assert.deepEqual(g.said.map(([, t]) => t), [says(who, g.mem)], who); await g.read(3);
  }
  /* he who sits in the air is called from the edge */
  g.said.length = 0; await g.run(1.2); g.stand(P.edge.x, P.edge.z, -Math.PI / 2); await g.run(.4); g.place.spots.find(s => s.id === 'stavros-up').do(); await g.run(.3); assert.ok(heard(L.PEOPLE.stavros[0])); await g.read(3);
});

test('against whatever is shut he pushes in vain, and each has its thought', async () => {
  const pushes = async (name, from, [x, z]) => { g.said.length = 0; await g.run(1.2); g.stand(from.x, from.z, Math.atan2(x, z), from.y); await g.push(x, z, 1.6); await g.run(.3); assert.ok(heard(first(L.BARRIERS[name])), `${name}: ${g.said.map(([, t]) => t).join(' | ') || 'nothing'}`); await g.read(5); };
  await as(before('pile', 1)); await pushes('gate', { x: 42.8, z: 0 }, [-1, 0]); await pushes('wall', { x: 52, z: 18 }, [0, 1]); await pushes('gap.water', P.edge, [-1, 0]); await pushes('lift', { x: -.6, z: 1.9, y: 0 }, [-1, 0]);
  await pushes('crank', { x: P.crank.x - 1.9, z: P.crank.z - .5, y: P.mitsos.y }, [1, 0]); assert.ok(heard(L.BARRIERS.crank[1][1]), 'and Μήτσος has an answer to that');
  for (const [n, name] of [[2, 'gap.middle'], [3, 'gap.pier']]) { await as(before('crane', n)); await pushes(name, P.edge, [-1, 0]); }
  for (const [text, name] of [['', 'cabin.empty'], ['bbaa', 'cabin.weight'], ['bbbaaa', 'cabin.shut']]) { await as({ ...before('rope', 1), row: { n: 1, text } }); g.said.length = 0; await g.run(1.2); g.place.spots.find(s => s.id === 'cabin').do(); await g.run(.3); assert.ok(heard(L.BARRIERS[name]), name); await g.read(3); }
});

test('up the stairs he goes without the paper, and it stays with whoever has it; from the first terrace he looks back once', async () => {
  await as(before('crossing', 1)); assert.equal(probe.station, 'crossing'); g.stand(P.stairsTop.x, P.stairsTop.z, -Math.PI / 2, P.stairsTop.y); await g.run(.6); assert.ok(g.mem.over?.stavros && !g.mem.sheets?.stavros); assert.equal(probe.station, 'rope');
  await g.until(() => g.said.length > 0, 12); await g.read(9); for (const line of L.ROPE.down) assert.ok(heard(line), line); assert.ok(g.mem.terrace); g.said.length = 0; await g.run(3); assert.ok(!heard(L.ROPE.down[0]), 'once');
});

test('into the cabin without her paper, out of it again, and away: he falls asleep on the way and wakes up in class', async () => {
  await as(before('both', 1)); assert.equal(probe.station, 'both'); g.stand(P.ladder.x, P.ladder.z, Math.PI, P.ladder.y); await g.run(1.2); g.place.spots.find(s => s.id === 'cabin').do(); await g.run(4.5);
  assert.ok(g.mem.over?.eleftheria); assert.equal(probe.station, 'leave'); assert.ok(probe.bench.on && way, 'he sits'); assert.ok(near(WHO.granny, hero) < 1.6 && WHO.granny.y > P.ladder.y, `grandma beside him, ${near(WHO.granny, hero).toFixed(1)} m`); assert.equal(g.goal.text, L.GOALS.leave.ring.text);
  hero.input = null; way.spot.do(); await g.run(.2); assert.ok(way.spot === null || way.spot.id !== 'bell'); const from = { x: hero.x, y: hero.y }; await g.run(2); assert.equal(g.goal.text, L.GOALS.leave.ride.text);
  for (let i = 0; i < 40 && !g.game.log.includes('k25'); i++) { await g.read(4); await g.run(.5); } for (const line of [...L.LEAVING.ride, ...L.LEAVING.high, L.LEAVING.sleep]) assert.ok(heard(line), line); assert.ok(g.mem.gone); assert.ok(hero.x < from.x - 3 && hero.y > from.y, 'the cabin has gone up with him'); assert.ok(g.game.log.includes('k25'));
  await as(before('leave', 1)); assert.equal(g.goal.text, L.SOFAR.goal); assert.deepEqual([g.goal.want, g.goal.why], [L.SOFAR.want, L.SOFAR.why]);
});
