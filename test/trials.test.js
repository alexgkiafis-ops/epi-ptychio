/* The test floor (src/trials/index.js), walked over in Node with the real pigeon: the tests arrive as one comes near, are entered and left from every side, and nothing of them hangs on whoever has gone.
   And that it belongs to nothing: no course, no award, no place on the start screen. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { enter } from './kit/place.js';
import * as floor from '../src/trials/index.js';
import { TRIALS } from '../src/trials/list.js';
import { box } from '../src/engine/physics.js';
import { COURSES, PLACES, recalled, resumeAt, ways } from '../src/game/places.js';

const { HALF, outside } = floor, visit = (trials, o) => enter(trials ? { createPlace: game => floor.createPlace(game, { trials }) } : floor, { course: 'campus', name: 'trials', from: 'yard', ...o });
const home = g => Math.hypot(g.probe.maker.x - g.probe.home.x, g.probe.maker.z - g.probe.home.z) < .4;
/** The stand-in, there to be copied: the default list has the real ones. */
const EMPTY = [{ id: 'empty', name: 'Άδεια δοκιμή', x: 0, z: 0, size: [14, 14], load: () => import('../src/trials/empty/index.js') }];
/** A test that writes down what happens to it. */
const spy = (id, x, z, make = () => ({})) => { const t = { id, name: id, x, z, size: [10, 10], log: [], loads: 0, load: async () => { t.loads++; return { createTrial: async ctx => { t.ctx = ctx; await ctx.rest(); return t.made = { spots: [], solids: [], enter: () => t.log.push('enter'), leave: () => t.log.push('leave'), ...make(ctx, t) }; } }; } }; return t; };

test('every line of the list has its folder, a square of its own on the floor, and nobody comes in on top of one', () => {
  assert.equal(new Set(TRIALS.map(t => t.id)).size, TRIALS.length);
  for (const t of TRIALS) {
    assert.ok(existsSync(new URL(`../src/trials/${t.id}/index.js`, import.meta.url)), t.id); assert.ok(t.name && typeof t.load === 'function', t.id);
    assert.ok(Math.abs(t.x) + t.size[0] / 2 <= HALF - 1 && Math.abs(t.z) + t.size[1] / 2 <= HALF - 1, `${t.id} is on the floor`); assert.ok(outside(t, 0, 22) > 1, `one comes in beside ${t.id}`);
    for (const o of TRIALS) if (o !== t) assert.ok(Math.abs(t.x - o.x) >= (t.size[0] + o.size[0]) / 2 + 2 || Math.abs(t.z - o.z) >= (t.size[1] + o.size[1]) / 2 + 2, `${t.id} and ${o.id} keep two metres between them`);
  }
});

test('it belongs to no course: nothing of a course, its awards or the start screen knows of it', () => {
  const p = PLACES.trials; assert.equal(p.name, 'Δοκιμές'); assert.equal(p.course, undefined);
  assert.equal(resumeAt('k25', 'trials'), COURSES.k25.first); assert.ok(!Object.values(COURSES).some(c => c.first === 'trials'));
  assert.deepEqual([recalled('trials'), recalled('yard'), recalled('k25/coast'), recalled('nowhere')], [false, true, true, false], 'whoever closes the game there goes on from the yard');
  assert.deepEqual(ways('trials', { leave: { to: 'yard' }, restart() {}, begun: () => null }), { restart: false, leave: { to: 'yard', with: undefined } });
});

test('in, to the stand-in, used, begun again, out, and back', async () => {
  const g = await visit(EMPTY), { probe } = g, [t] = probe.all;
  assert.ok(g.goal.at, 'one is told where to go'); assert.ok(await g.until(() => t.trial, 5), 'it arrives while he is on his way');
  assert.equal(g.place.begun(), null);
  assert.ok(await g.go(0, 1.1, { near: .2 })); assert.equal(probe.on, 'empty'); assert.equal(g.goal.text, 'Πάτα το κουμπί στη μέση');
  g.face({ x: 0, z: 0 }); assert.equal(g.offered(), 'empty-button'); await g.act();
  assert.deepEqual(g.said.at(-1), [null, 'Άναψε. Αυτό ήταν όλο.'], 'the maker is still too far away to say it'); assert.equal(g.goal, null); assert.ok(ways('trials', g.place).restart.name);
  assert.ok(await g.until(() => Math.hypot(probe.maker.x - 2, probe.maker.z - .6) < .5, 12), 'the maker has come along'); g.face({ x: 0, z: 0 }); await g.act(); assert.deepEqual(g.said.at(-1), [probe.maker.name, 'Έσβησε.']);
  /* «Από την αρχή» of the menu, as src/main.js does it. */
  g.leave(); g.place.restart(); assert.ok(home(g));
  await g.back({ from: 'yard' }); assert.ok(Math.abs(g.hero.z - 6.2) < .3, `on the front edge of it, at ${g.hero.z}`); assert.equal(probe.on, 'empty'); assert.equal(g.place.begun(), null); assert.equal(g.goal.text, 'Πάτα το κουμπί στη μέση');
  /* Out by foot: the maker goes home by himself. */
  assert.ok(await g.go(0, 14)); assert.equal(probe.on, null); assert.ok(await g.until(() => home(g), 20)); assert.ok(g.goal.at);
  /* Out of the place through what stands there, and in again: at the entrance, and everything as it was. */
  assert.ok(await g.go(-4, 24.8)); g.face({ x: -4, z: 26 }); assert.equal(g.offered(), 'back'); await g.act(); assert.equal(g.game.log.at(-1), 'yard');
  g.leave(); await g.back({ from: 'yard' }); assert.ok(Math.abs(g.hero.z - 22) < .3); assert.ok(t.trial && home(g));
  assert.equal(g.place.spots.filter(s => s.id === 'empty-button').length, 1, 'and nothing is there twice');
});

test('the maker takes him back too, and only when he says yes', async () => {
  const g = await visit([]), { maker } = g.probe, ask = async i => { await g.go(maker.x - .9, maker.z + .9, { near: .3 }); g.face(maker); assert.equal(g.offered(), maker.spot({}).id); await g.act(); assert.ok(await g.until(() => g.asked, 5)); g.answer(i); await g.run(.5); };
  await ask(1); assert.deepEqual(g.game.log, []); await ask(0); assert.deepEqual(g.game.log, ['yard']);
});

test('nobody gets off the floor, and whoever pushes hears that there is nothing', async () => {
  const g = await visit([]);
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.stand(x * 27, z * 27); g.said.length = 0; g.game.ui.hush(); await g.push(x, z, 4, true); assert.ok(Math.max(Math.abs(g.hero.x), Math.abs(g.hero.z)) < HALF); assert.ok(g.said.length, `${x}, ${z}`); }
});

test('a test is fetched when one comes near, entered and left once from any side, and may change what is on it at any time', async () => {
  const wall = box(-20, -16, -16, -15, 0, 2), spot = { id: 'far-thing', x: -20, z: -12, do() {} };
  const near = spy('near', 0, 8), far = spy('far', -20, -20, () => ({ spots: [spot], solids: [wall] })), g = await visit([near, far]), { world } = g.place;
  await g.run(.5); assert.deepEqual([near.loads, far.loads], [1, 0]);
  g.stand(-20, 6); await g.run(.5); assert.equal(far.loads, 1); assert.ok(world.solids.includes(wall) && g.place.spots.includes(spot));
  far.made.solids = []; far.made.spots.length = 0; await g.run(.1); assert.ok(!world.solids.includes(wall) && !g.place.spots.includes(spot));
  near.log.length = 0; for (const [x, z] of [[0, 2], [0, 14], [-6, 8], [6, 8]]) { g.stand(x, z < 8 ? -1 : z > 8 ? 16 : z); if (z === 8) g.stand(x * 1.5, z); await g.run(.2); await g.go(0, 8); await g.go(x * 1.5, z === 2 ? -1 : z === 14 ? 16 : z); }
  assert.deepEqual(near.log, Array.from({ length: 4 }, () => ['enter', 'leave']).flat());
  /* Along the edge it does not flicker. */
  near.log.length = 0; g.stand(-4, 13.5); for (let i = 0; i < 6; i++) { await g.push(1, i % 2 ? .35 : -.35, .3); } assert.ok(near.log.length <= 1, near.log.join());
  g.stand(0, 8); await g.run(.1); near.log.length = 0; g.leave(); assert.deepEqual(near.log, ['leave'], 'gone from the place in the middle of it');
});

test('what a test has taken it gives back, whatever it forgot: the panel, the frame, the maker and his word', async () => {
  const t = spy('greedy', 0, 8, ctx => ({ spots: [ctx.maker.spot({ id: 'duel', do() {} })], view: (w, h) => ({ pitch: .9, reach: w > h ? 9 : 12 }), enter() { ctx.game.panel({}); ctx.maker.walk(ctx.at(0, 0).x, ctx.at(0, 0).z); ctx.maker.pose('think'); } })), g = await visit([t]), frames = [], { frame } = g.game;
  g.game.frame = (f, s) => { frames.push(f); frame(f, s); };
  await g.run(.3); g.stand(0, 10); await g.run(8); assert.ok(g.panel); assert.deepEqual(frames, [{ pitch: .9, reach: 9 }], 'the same view is asked for once');
  g.face(g.probe.maker); assert.equal(g.offered(), 'duel', 'before his usual question');
  g.stand(0, 20); await g.run(.1); assert.equal(g.panel, null); assert.equal(frames.at(-1), null); assert.ok(await g.until(() => home(g), 20));
});

test('one that does not arrive says so, is asked for again, and keeps nobody else waiting', async t => {
  const wrong = t.mock.method(console, 'error', () => {}), broken = spy('broken', 0, 8), fine = spy('fine', 14, 8), { load } = broken; broken.load = async () => { broken.loads++; throw new Error('no net'); };
  const g = await visit([broken, fine]); await g.run(1); assert.ok(fine.made); assert.equal(wrong.mock.callCount(), 1);
  g.stand(0, 8); await g.run(.2); assert.equal(g.said.length, 1); broken.load = load; assert.ok(await g.until(() => broken.log.includes('enter'), 6), 'and then he is on it'); assert.equal(g.said.length, 1);
});
