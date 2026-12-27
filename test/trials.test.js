/* The test floor (src/trials/index.js), walked over in Node with the real pigeon: the tests arrive as one comes near, are entered and left from every side, and nothing of them hangs on whoever has gone.
   The maker's words there, the three ways back, and that it belongs to nothing: no course, no award, no place on the start screen. The way over from the yard: test/maker.test.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { enter } from './kit/place.js';
import * as floor from '../src/trials/index.js';
import { TRIALS } from '../src/trials/list.js';
import { LEAVE } from '../src/trials/lines.js';
import { SIZE, bounds, lay, rows } from '../src/trials/look.js';
import { MAKER } from '../src/content/talk.js';
import { box } from '../src/engine/physics.js';
import { COURSES, PLACES, recalled, resumeAt, ways } from '../src/game/places.js';

const { outside } = floor, SAYS = MAKER.floor, visit = (trials, o) => enter(trials ? { createPlace: game => floor.createPlace(game, { trials }) } : floor, { course: 'campus', name: 'trials', from: 'yard', ...o });
const home = g => Math.hypot(g.probe.maker.x - g.probe.home.x, g.probe.maker.z - g.probe.home.z) < .4, START = [7, 2], ONE = lay(0);
/** The stand-in, there to be copied: the default list has the real ones. */
const EMPTY = [{ id: 'empty', name: 'Άδεια δοκιμή', levels: 1, load: () => import('../src/trials/empty/index.js') }];
/** A test that writes down what happens to it. */
const spy = (id, make = () => ({}), levels = 1) => { const t = { id, name: id, levels, log: [], loads: 0, load: async () => { t.loads++; return { createTrial: async ctx => { t.ctx = ctx; await ctx.rest(); return t.made = { spots: [], solids: [], enter: () => t.log.push('enter'), leave: () => t.log.push('leave'), ...make(ctx, t) }; } }; } }; return t; };

test('every line of the list has its folder, and every frame its own ground, however many there are', () => {
  assert.equal(new Set(TRIALS.map(t => t.id)).size, TRIALS.length);
  for (const t of TRIALS) assert.ok(existsSync(new URL(`../src/trials/${t.id}/index.js`, import.meta.url)) && t.name && typeof t.load === 'function' && Number.isInteger(t.levels), t.id);
  assert.deepEqual([0, 1, 3, 4, 7].map(rows), [1, 1, 1, 2, 3]);
  for (const n of [0, 1, 4, 9]) {
    const b = bounds(n), all = Array.from({ length: rows(n) * 3 }, (_, i) => lay(i));
    for (const [i, f] of all.entries()) {
      assert.ok(f.x - SIZE / 2 > b.x0 + 1 && f.x + SIZE / 2 < b.x1 - 1 && f.z - SIZE / 2 > b.z0 + 1 && f.z + SIZE / 2 < b.z1 - 1, `frame ${i} of ${n} is on the sheet`); assert.ok(outside(f, ...START) > 1, 'one comes in outside of it');
      for (const o of all) if (o !== f) assert.ok(Math.abs(f.x - o.x) >= SIZE + 4 || Math.abs(f.z - o.z) >= SIZE + 4, 'and four metres lie between two of them');
    }
  }
});

test('it belongs to no course: nothing of a course, its awards or the start screen knows of it', () => {
  const p = PLACES.trials; assert.equal(p.name, 'Δοκιμές'); assert.equal(p.course, undefined);
  assert.equal(resumeAt('k25', 'trials'), COURSES.k25.first); assert.ok(!Object.values(COURSES).some(c => c.first === 'trials'));
  assert.deepEqual([recalled('trials'), recalled('yard'), recalled('k25/coast'), recalled('nowhere')], [false, true, true, false], 'whoever closes the game there goes on from the yard');
  assert.deepEqual(ways('trials', { leave: { to: 'yard', sub: LEAVE }, restart() {}, begun: () => null }), { restart: false, leave: { to: 'yard', with: undefined, sub: LEAVE } });
});

test('in, to the stand-in, used, begun again, out, and back', async () => {
  const g = await visit(EMPTY), { probe } = g, [t] = probe.all;
  assert.equal(g.goal, null); await g.read();
  assert.equal(g.goal.text, 'Πάτα στο τετράγωνο, δίπλα στην πινακίδα «Άδεια δοκιμή»'); assert.ok(g.goal.want && g.goal.why && outside(ONE, g.goal.at.x, g.goal.at.z) < 2, 'one is told where to go'); assert.ok(await g.until(() => t.trial, 5), 'it arrives while he is on his way');
  assert.equal(g.place.begun(), null); g.said.length = 0;
  assert.ok(await g.go(7, ONE.z + 1.1, { near: .2 })); assert.equal(probe.on, 'empty'); assert.equal(g.goal.text, 'Πάτα το κουμπί στη μέση');
  g.face(ONE); assert.equal(g.offered(), 'empty-button'); await g.act(); assert.match(g.said.at(-1)[1], /^Άναψε/); assert.equal(g.goal, null); assert.ok(ways('trials', g.place).restart.name); assert.deepEqual(t.won, [true]);
  assert.ok(await g.until(() => Math.hypot(probe.maker.x - 9, probe.maker.z - ONE.z - .6) < .5, 12), 'the maker has come along'); g.face(ONE); await g.act(); assert.deepEqual(g.said.at(-1), [probe.maker.name, 'Έσβησε.']);
  /* «Από την αρχή» of the menu, as src/main.js does it. */
  g.leave(); g.place.restart(); assert.ok(home(g)); const said = g.said.length;
  await g.back({ from: 'yard' }); assert.ok(Math.abs(g.hero.z + 6.8) < .3, `on the front edge of it, at ${g.hero.z}`); assert.equal(probe.on, 'empty'); assert.equal(g.place.begun(), null); assert.equal(g.goal.text, 'Πάτα το κουμπί στη μέση');
  await g.run(1); assert.equal(g.said.length, said, 'he has not come in anew, so nobody greets him'); assert.deepEqual(t.won, [true], 'and what was won in this visit stays on the sign');
  /* Out by foot: the maker goes home by himself. */
  assert.ok(await g.go(...START)); assert.equal(probe.on, null); assert.ok(await g.until(() => home(g), 20)); assert.ok(g.goal.at);
  /* In the middle of it out of the place, and in again: at the entrance, and the test is as he left it. */
  await g.go(7, ONE.z + 1.1, { near: .2 }); g.face(ONE); await g.act(); g.leave(); await g.back({ from: 'yard' }); assert.ok(Math.hypot(g.hero.x - 7, g.hero.z - 2) < .3); assert.ok(t.trial && home(g));
  await g.go(7, ONE.z + 1.1, { near: .2 }); assert.equal(g.goal, null); assert.equal(g.place.spots.filter(s => s.id === 'empty-button').length, 1, 'and nothing is there twice');
});

test('he greets whoever comes, and takes him back when he says yes', async () => {
  const g = await visit([]), { maker } = g.probe, ask = async i => { await g.go(maker.x + .45, maker.z + .95, { near: .3 }); g.face(maker); await g.run(.05); assert.equal(g.offered(), maker.spot({}).id); await g.act(); await g.read(); assert.equal(g.asked.text, SAYS.ask); g.answer(i); await g.run(.5); await g.read(); };
  await g.read(); assert.deepEqual(g.said, SAYS.comes[0].map(t => [maker.name, t])); g.said.length = 0;
  await ask(1); assert.deepEqual(g.game.log, []); assert.deepEqual(g.said.map(l => l[1]), [SAYS.ask, SAYS.no]); assert.equal(g.goal, null, 'here there is no test, so no task');
  g.said.length = 0; await ask(0); assert.deepEqual(g.game.log, ['yard']); assert.deepEqual(g.said.map(l => l[1]), [SAYS.ask]);
  g.leave(); g.said.length = 0; await g.back({ from: 'yard' }); await g.read(); assert.deepEqual(g.said, [], 'whoever knows the way is told nothing');
});

test('whoever walks up to the drawing gets the yard, and whoever walks up to him gets him', async () => {
  const g = await visit([]), { maker } = g.probe; await g.read();
  for (const [from, to, id] of [[START, { x: 4.5, z: -1.3 }, 'back'], [[4, 2], { x: 4.5, z: -1.3 }, 'back'], [START, maker, 'maker'], [[9, -1], maker, 'maker'], [[5.5, -5], maker, 'maker']]) {
    g.stand(...from); const d = Math.hypot(to.x - from[0], to.z - from[1]); await g.push(to.x - from[0], to.z - from[1], d / 4.6 + .3); assert.equal(g.offered(), id, `from ${from} at ${g.hero.x.toFixed(2)}, ${g.hero.z.toFixed(2)}`);
  }
  g.stand(...START); await g.push(-2.5, -3.3, 1); await g.act(); assert.deepEqual(g.game.log, ['yard'], 'at once, and without a question');
});

test('nobody gets off the sheet, and whoever pushes hears that it ends there; a faint frame is empty, and that is said once', async () => {
  const g = await visit([]), b = bounds(0); await g.read();
  for (const [x, z, at] of [[1, 0, [b.x1 - 2, 0]], [-1, 0, [b.x0 + 2, 0]], [0, 1, [20, b.z1 - 2]], [0, -1, [20, b.z0 + 2]]]) { g.stand(...at); g.said.length = 0; g.game.ui.hush(); await g.push(x, z, 4, true); assert.ok(g.hero.x > b.x0 && g.hero.x < b.x1 && g.hero.z > b.z0 && g.hero.z < b.z1); assert.deepEqual(g.said.at(-1), [null, 'Εδώ τελειώνει το χαρτί.'], `${x}, ${z}`); }
  g.leave(); await g.back({ from: 'yard' }); await g.read(); g.said.length = 0; await g.go(21, -8); await g.read(); await g.go(21, 0); await g.go(35, -8); await g.read(); assert.deepEqual(g.said, [[null, 'Άδειο. Εδώ δεν έχει μπει τίποτα ακόμα.']]);
});

test('a test is fetched when one comes near, entered and left once from any side, and may change what is on it at any time', async () => {
  const wall = box(5, 9, -40, -39, 0, 2), spot = { id: 'far-thing', x: 7, z: -36, do() {} };
  const near = spy('near'), far = spy('far', () => ({ spots: [spot], solids: [wall] })), g = await visit([near, ...[1, 2, 3, 4, 5].map(i => spy('t' + i)), far]), { world } = g.place;
  await g.run(.5); assert.deepEqual([near.loads, far.loads], [1, 0]);
  g.stand(7, -22); await g.run(.5); assert.equal(far.loads, 1); assert.ok(world.solids.includes(wall) && !g.place.spots.includes(spot));
  g.stand(lay(6).x,lay(6).z); await g.run(.15); assert.ok(g.place.spots.includes(spot));
  far.made.solids = []; far.made.spots.length = 0; await g.run(.1); assert.ok(!world.solids.includes(wall) && !g.place.spots.includes(spot));
  near.log.length = 0; for (const [x, z] of [[7, -21], [7, -3.2], [-1, ONE.z], [15, ONE.z]]) { g.stand(x, z); await g.run(.2); await g.go(7, ONE.z); await g.go(x, z); }
  assert.deepEqual(near.log, Array.from({ length: 4 }, () => ['enter', 'leave']).flat());
  /* Along the edge it does not flicker. */
  near.log.length = 0; g.stand(3, -5.5); for (let i = 0; i < 6; i++) { await g.push(1, i % 2 ? .35 : -.35, .3); } assert.ok(near.log.length <= 1, near.log.join());
  g.stand(7, ONE.z); await g.run(.1); near.log.length = 0; g.leave(); assert.deepEqual(near.log, ['leave'], 'gone from the place in the middle of it');
});

test('what a test has taken it gives back, whatever it forgot: the panel, the frame, the maker and his word', async () => {
  const t = spy('greedy', ctx => ({ spots: [ctx.maker.spot({ id: 'duel', do() {} })], view: (w, h) => ({ pitch: .9, reach: w > h ? 9 : 12 }), enter() { ctx.game.panel({}); ctx.maker.walk(ctx.at(0, 0).x, ctx.at(0, 0).z); ctx.maker.pose('think'); } })), g = await visit([t]), frames = [], { frame } = g.game;
  g.game.frame = (f, s) => { frames.push(f); frame(f, s); };
  await g.run(.3); assert.equal(g.place.goalOptional, false);
  g.stand(7, ONE.z + 2); await g.run(8); assert.ok(g.place.goalOptional && !g.goal); assert.ok(g.panel); assert.deepEqual(frames, [{ pitch: .9, reach: 9 }], 'the same view is asked for once');
  g.face(g.probe.maker); assert.equal(g.offered(), 'duel', 'before his usual question');
  g.stand(...START); await g.run(.1); assert.equal(g.panel, null); assert.equal(frames.at(-1), null); assert.ok(await g.until(() => home(g), 20));
  assert.ok(!g.place.goalOptional && g.goal.at);
});

test('the arrow goes on to the first test that is not won, and what was won stays won while he is here', async () => {
  let won = [false, false]; const a = spy('a', () => ({ won: () => won, restart() { won = [false, false]; } }), 2), b = spy('b', () => ({}), 1), g = await visit([a, b]), at = () => g.goal.at.x;
  await g.read(); assert.ok(at() < 12); g.stand(7, ONE.z); await g.run(.2); won = [true, false]; await g.run(.1); won = [false, true]; await g.run(.1); assert.deepEqual(g.probe.all[0].won, [true, true]);
  g.stand(...START); await g.run(.1); assert.ok(at() > 16, 'on to the second'); g.stand(7, ONE.z); await g.run(.1); g.leave(); assert.deepEqual(won, [false, true], 'and nobody asks a test to forget because he goes'); await g.back({ from: 'yard' }); assert.ok(at() > 16);
});

test('one that does not arrive says so, is asked for again, and keeps nobody else waiting', async t => {
  const wrong = t.mock.method(console, 'error', () => {}), broken = spy('broken'), fine = spy('fine'), { load } = broken; let net = false; broken.load = async () => { if (net) return load(); throw new Error('no net'); };
  const g = await visit([broken, fine]); await g.read(); assert.ok(fine.made); assert.ok(wrong.mock.callCount() >= 1); g.said.length = 0;
  g.stand(7, ONE.z); await g.run(.2); assert.equal(g.said.length, 1); net = true; assert.ok(await g.until(() => broken.log.includes('enter'), 6), 'and then he is on it'); assert.equal(g.said.length, 1);
});

test('the nearest sign, the last unfinished game, and no empty message over a square', async () => {
  const games = ['one','two'].map(name => spy(name,() => ({ begun:() => true })));
  const g = await visit(games); await g.read();
  const stand = async (x,z) => { g.stand(x,z); await g.run(.35); };
  const b = lay(1), gap = lay(2);
  await stand(b.x,2); assert.match(g.goal.text,/two/);
  await stand(b.x,b.z); await stand(...START); assert.match(g.goal.text,/two/);
  await stand(7,ONE.z + 8); assert.match(g.goal.text,/one/);
  await stand(gap.x,gap.z); assert.ok(g.game.ui.saying);
  await stand(b.x,b.z); assert.equal(g.probe.on,'two'); assert.ok(!g.game.ui.saying);
});

test('only the current square borrows the maker, labels and keys, and every loaded test hears the end', async () => {
  const a = spy('a',({ game,maker }) => ({ spots:[maker.spot({ id:'foreign',do() {} })],
    papers:() => [{ open() { game.keys({ KeyQ:() => game.keys(null) }); } }] }));
  let back = false, keys;
  const b = spy('b',({ game }) => ({ enter() { game.keys({ KeyQ:() => { back = true; } }); } }));
  const g = await visit([a,b]); g.game.keys = k => { keys = k; };
  await g.read(); g.stand(lay(1).x,lay(1).z); await g.run(.7);
  assert.equal(g.probe.on,'b'); assert.ok(!g.place.spots.some(s => s.id === 'foreign'));
  const other = a.ctx.game;
  g.game.label = o => o.when;
  const here = b.ctx.game.label({}), away = other.label({});
  assert.ok(here() && !away());
  other.say({ text:'foreign' }); other.panel({}); other.keys(null);
  assert.ok(!g.game.ui.saying && !g.panel);
  g.place.papers()[0].open(); assert.ok(!here()); keys.KeyQ(); keys.KeyQ(); assert.ok(back && here());
  g.place.papers()[0].open(); g.leave();
  assert.equal(keys,null); assert.ok(!here() && !away());
  for (const t of [a,b]) assert.equal(t.log.filter(k => k === 'leave').length,1);
});
