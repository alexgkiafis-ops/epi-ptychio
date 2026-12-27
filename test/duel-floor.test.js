/* The duel on the test floor (src/trials/duel/index.js), played in Node with the real pigeon and the keys it takes: he steps on, gives words, gets up in the middle, walks off, leaves the place, chooses another level,
   and hammers E. The game itself is held in duel.test.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from './kit/place.js';
import * as floor from '../src/trials/index.js';
import { TRIALS } from '../src/trials/list.js';
import { lay } from '../src/trials/look.js';
import { PLACES } from '../src/trials/duel/floor.js';
import { CALL, TASK, THERE } from '../src/trials/duel/words.js';
const { tie } = await import('../src/trials/duel/screen.js');   /* after place.js, which knows what to do with a style sheet */

const DUEL = TRIALS.find(t => t.id === 'duel'), LINE = { ...DUEL, ...lay(0) };
async function visit(size) {
  const g = await enter({ createPlace: game => { game.keys = map => { g_.keys = map; }; const { writing } = game; game.writing = o => { const w = writing(o); for (const k of ['set', 'tint', 'draw', 'show']) w[k] = () => w; return w; }; return floor.createPlace(game, { trials: [DUEL] }); } }, { course: 'campus', name: 'trials', from: 'yard', size }); g.keysOf = g_;
  assert.ok(await g.until(() => g.probe.all[0].trial, 8), 'it arrives on his way'); await g.read(); const d = g.duel = g.probe.all[0].trial.probe;
  g.key = async (code, hold = 0) => { const k = g_.keys?.[code]; assert.ok(k, `${code} is his now`); (k.down ?? k)(); if (hold) await g.run(hold); k.up?.(); await g.run(.05); };
  g.type = async w => { for (const c of w) await g.key({ a: 'KeyA', b: 'KeyB', '^': 'KeyW' }[c]); };
  g.sit = async () => { const p = PLACES[d.match.side]; await g.go(LINE.x + p.x, LINE.z + p.z + Math.sign(p.z) * .8, { near: .3 }); g.face({ x: LINE.x + p.x, z: LINE.z + p.z }); assert.equal(g.offered(), 'duel-stand'); await g.act(); assert.ok(await g.until(() => d.busy, 8), 'he is there, and it goes on'); };
  /** Until it is the player's turn again: what is said is read. */
  g.on = async () => { assert.ok(await g.run(90, () => { if (g.game.ui.saying) g.game.ui.hush(); if (d.beat === 'turn') g_.keys.KeyE(); return !d.busy; }) || !d.busy, `stuck at ${d.beat}`); await g.run(.4); };
  /** Onto the slab of a level, and what E offers there. */
  g.over = async k => { const l = slab(k - 1); await g.go(l.x, l.z + .3, { near: .3 }); g.face(l); return g.offered(); };
  /** To this level as a player gets there: down on his square, and every level before it won with the keys. */
  g.reach = async k => {
    await g.sit(); await g.on(); for (const [list, i] of [[['aabb', 'ab', 'a^b^'], 2], [['aaaabbbb', 'a^b^'], 0], [['aa^b^'], 0]].slice(0, k - 1)) { for (const w of list) { await g.type(w); await g.key('KeyE'); await g.on(); if (d.match.phase === 'times') { await g.say(i); await g.on(); } } assert.equal(d.match.phase, 'over'); await g.key('KeyE'); await g.on(); }
    assert.equal(d.match.level, k); assert.ok(d.match.phase === 'word' && d.seated);
  };
  g.say = async i => { for (let k = 1; k !== i; k += Math.sign(i - 1)) await g.key(i > 1 ? 'KeyD' : 'KeyA'); await g.key('KeyE'); };
  return g;
}
const slab = k => ({ x: LINE.x + PLACES.levels[k].x, z: LINE.z + PLACES.levels[k].z }), g_ = { keys: null }, on = (g, p) => Math.hypot(g.hero.x - LINE.x - p.x, g.hero.z - LINE.z - p.z) < .1, maker = (g, p) => Math.hypot(g.probe.maker.x - LINE.x - p.x, g.probe.maker.z - LINE.z - p.z) < .3;

test('onto the square, a round of each kind, up in the middle and on again', async () => {
  const g = await visit(), { duel: d } = g; await g.sit(); assert.ok(g.hero.frozen); assert.ok(g.panel); await g.on(); assert.ok(on(g, PLACES.south)); assert.equal(d.match.phase, 'word'); assert.equal(d.bubble, CALL.say(3)); assert.ok(await g.until(() => maker(g, PLACES.north), 6)); assert.match(g.goal.text, /τουλάχιστον 3/); assert.equal(g.goal.at, null);
  await g.type('aab'); await g.key('KeyE'); assert.match(d.bubble, /δεν ανήκει στη γλώσσα/); await g.key('KeyS'); assert.equal(d.bubble, CALL.say(3), 'the word is another, so what he said of the old one is gone'); await g.key('KeyS', .8); assert.equal(d.match.word, '', 'held, all of it goes'); await g.type('aabb'); await g.key('KeyE'); await g.on(); assert.equal(d.match.phase, 'times');
  await g.key('KeyE'); assert.match(d.bubble, /Μία φορά/); await g.key('KeyQ'); assert.equal(g_.keys, null); assert.equal(g.panel, null); assert.ok(!g.hero.frozen); assert.equal(d.bubble, 'Σε περιμένω.'); assert.ok(g.goal.at); assert.match(g.goal.text, /περιμένει/);
  /* Far off, the maker goes home. Back again it is the same move. */
  await g.go(7, 2); await g.run(3); assert.equal(g.probe.on, null); await g.sit(); await g.on(); assert.deepEqual([d.match.phase, d.match.word], ['times', 'aabb']); await g.say(2); await g.on(); assert.equal(d.match.show.marks.you, 1); assert.equal(d.bubble, CALL.next(3)); assert.ok(on(g, PLACES.south));
});

test('E without end: it ends his movements, reads his lines and never gives a number or the old word by accident', async () => {
  const g = await visit(), { duel: d } = g; await g.sit(); for (let i = 0; i < 60 && d.busy; i++) await g.key('KeyE'); assert.equal(d.match.phase, 'word'); await g.run(.5);
  await g.type('aabb'); await g.key('KeyE'); for (let i = 0; i < 40; i++) await g.key('KeyE'); assert.equal(d.match.phase, 'times', 'at 1 it is refused'); assert.equal(d.match.show.marks.him + d.match.show.marks.you, 0);
  await g.say(0); for (let i = 0; i < 40 && d.busy; i++) await g.key('KeyE'); await g.key('KeyE'); assert.equal(d.match.phase, 'word', 'and the press that sent off his last line does not give the word again'); assert.equal(d.match.show.marks.him, 1);
});

test('what is pressed while he speaks is not lost: it sends him on, and comes onto the row when it is the player\u2019s turn', async () => {
  const g = await visit(), { duel: d } = g, speaks = () => g.until(() => g.game.ui.saying, 9); await g.sit(); await speaks(); assert.equal(g.goal.text, TASK.hear, 'while he explains there is nothing to do but listen'); const first = g.said.length;
  /* Three letters into his two lines, as the stranger did it: «aba became a». Here the first two are for the lines, and all three count. */
  await g.type('aab'); assert.ok(await g.until(() => !d.busy, 9)); await g.run(.6); assert.equal(d.match.word, 'aab'); assert.equal(g.said.length, first + 1, 'and both of his lines have been there'); assert.match(g.goal.text, /τουλάχιστον 3/);
  await g.type('b'); await g.key('KeyE'); assert.equal(d.match.plain, 'aabb'); await speaks(); await g.key('KeyD'); await g.key('KeyD'); assert.ok(await g.until(() => !d.busy, 9)); await g.run(.5); assert.equal(d.match.show.times, 3, 'the same for how often');
  await g.key('KeyA'); await g.key('KeyE'); await speaks(); await g.key('KeyW'); assert.equal(d.match.word, '', 'there is no n yet, so that key has nothing to say'); await g.type('aabb'); await g.on(); await g.run(.6); assert.equal(d.match.word, 'aabb', 'and none of it is given by the press that sent him on'); assert.equal(d.match.phase, 'word');
  /* E while they are still coming: all of them first, and nothing is given that is only half there. */
  await g.key('KeyE'); await speaks(); for (const c of ['KeyA', 'KeyA', 'KeyB', 'KeyB', 'KeyE']) { const k = g_.keys[c]; (k.down ?? k)(); } assert.ok(await g.until(() => !d.busy, 9)); await g.run(.6); assert.equal(d.match.phase, 'word'); assert.ok(d.match.word.endsWith('aabb'), d.match.word);
  /* Up in the middle of it: nothing is waiting for him when he sits down again. */
  await g.key('KeyQ'); await g.sit(); await g.on(); const w = d.match.word; await g.run(1); assert.equal(d.match.word, w);
});

test('no line ends inside n + 1, nor between it and its letter', () => {
  const flat = t => tie(t).replaceAll('\u00a0', '~');
  assert.equal(flat('Ανήκει στην L, γιατί έχει n + 1 a και μετά n b. Και |w| = 2n + 1 ≥ n.'), 'Ανήκει στην L, γιατί έχει n~+~1~a και μετά n~b. Και |w|~=~2n~+~1~≥~n.');
  assert.equal(flat('ανήκει για κάθε n · a: n + 1, b: n'), 'ανήκει για κάθε n · a: n~+~1, b: n'); assert.equal(flat('Τα a είναι λιγότερα από τα b, άρα δεν ανήκει στην L.'), 'Τα a είναι λιγότερα από τα b, άρα δεν ανήκει στην L.');
});

test('what he says of a word is said while that word lies there, and the proof waits for E at every move', async () => {
  const g = await visit(), { duel: d } = g, lines = async f => { for (let i = 0; i < 400 && d.busy; i++) { if (g.game.ui.saying) { f(d); g.game.ui.hush(); } await g.run(.1); } }; await g.reach(2); await g.type('abab'); await g.key('KeyE'); await g.on(); for (const k of ['KeyA', 'KeyE']) await g.key(k);
  const last = () => d.floor.now; let n = 0; await lines(() => { n++; if (n < 3) assert.deepEqual([last().frame, last().cells.length, last().times, last().had, last().slabs[3]], ['in', 2, 0, false, 'i = 0'], 'he said 0, and that is what lies there and stands on his slab when he hears why'); }); assert.ok(n >= 2); assert.equal(last().cells.length, 0);
  await g.type('aaaabbbb'); await g.key('KeyE'); await g.on(); await g.key('KeyA'); await g.key('KeyE'); n = 0; await lines(() => { if (!n++) assert.equal(last().frame, 'out'); }); assert.ok(n); await g.type('ab'); await g.key('KeyE'); await g.on(); await g.say(0); await g.on(); await g.type('a^b^'); await g.key('KeyE'); await g.on(); await g.key('KeyA'); await g.key('KeyE');
  for (let i = 0; i < 100 && d.beat !== 'turn'; i++) { if (g.game.ui.saying) g.game.ui.hush(); await g.run(.2); } for (const k of [1, 2, 3, 4]) { await g.run(3); assert.deepEqual([d.beat, last().turned], ['turn', k]); await g.key('KeyD'); assert.equal(last().turned, k, 'another key is not E'); await g.key('KeyE'); } await g.run(.6); assert.equal(d.match.phase, 'over');
});

test('up after the last level: the row is empty, everybody goes to his own square, and E begins again', async () => {
  const g = await visit(), { duel: d } = g; await g.reach(4); await g.key('KeyC'); await g.on(); await g.key('KeyE'); await g.on(); await g.key('KeyD'); await g.key('KeyE');
  /* While he tries the cut on his other words the task line speaks of that, and asks for the beginning only when E is the beginning. */
  const told = new Set(); assert.ok(await g.until(() => { told.add(g.goal.text); return d.beat === 'line'; }, 30)); assert.deepEqual([...told].sort(), [TASK.holds, TASK.see.you].sort()); await g.on(); assert.equal(g.goal.text, TASK.again); assert.equal(d.match.phase, 'over'); assert.ok(on(g, PLACES.north));
  await g.key('KeyQ'); await g.run(.3); assert.equal(d.floor.now.cells.length, 0); assert.equal(d.floor.now.bar, null); await g.go(LINE.x + 5.8, LINE.z - 1.8); await g.go(LINE.x + 5.8, LINE.z + 3); await g.go(LINE.x, LINE.z + 3.5, { near: .3 }); g.face({ x: LINE.x, z: LINE.z + 2.7 }); assert.equal(g.offered(), 'duel-stand'); await g.act(); await g.run(3); assert.ok(on(g, PLACES.south)); assert.ok(await g.until(() => maker(g, PLACES.north), 12)); await g.key('KeyE'); await g.on(); assert.deepEqual([d.match.level, d.match.phase], [1, 'word']);
});

test('on the last level the two change squares and back, on their feet or at once, and with the keys one cuts where only one letter may be cut', async () => {
  const g = await visit(), { duel: d } = g; await g.sit(); await g.on(); await g.key('KeyC'); assert.equal(d.match.side, 'south', 'not on the first level'); await g.key('KeyQ'); await g.reach(4); await g.type('aba'); await g.key('KeyE'); await g.on(); await g.say(0); await g.on();
  await g.key('KeyC'); assert.equal(d.beat, 'walk'); let west = LINE.x; assert.ok(await g.run(9, () => { west = Math.min(west, g.hero.x); return d.beat !== 'walk'; })); assert.ok(west < LINE.x - 5, 'round the row, not over it'); await g.on(); assert.ok(on(g, PLACES.north)); assert.ok(maker(g, PLACES.south)); assert.equal(d.match.phase, 'number');
  await g.key('KeyE'); await g.on(); assert.equal(d.match.phase, 'cut'); await g.key('KeyE'); assert.equal(d.match.phase, 'cut'); await g.key('KeyW'); await g.key('KeyE'); await g.on(); assert.equal(d.match.phase, 'number');
  /* The number 1: the piece lies on the only letter it may have, no key moves it, and E cuts. */
  await g.key('KeyA'); await g.key('KeyA'); await g.key('KeyE'); await g.on(); assert.deepEqual([d.match.phase, d.match.number, d.match.move().big], ['cut', 1, 'Κόβω εδώ']); for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS']) await g.key(k); assert.deepEqual(d.match.cut, { p: 0, q: 1 }); g.said.length = 0; await g.key('KeyE'); await g.on(); assert.ok(g.said.some(l => l[1] === THERE.one)); assert.equal(d.match.phase, 'number');
  await g.key('KeyC'); await g.run(.5); await g.key('KeyC'); assert.notEqual(d.beat, 'walk', 'a second press is the walk at once'); await g.on(); assert.ok(on(g, PLACES.south) && maker(g, PLACES.north));
  /* Up on that side: the round waits there, so the slabs on this one offer nothing. */
  await g.key('KeyC'); await g.on(); assert.ok(on(g, PLACES.north)); await g.key('KeyQ'); await g.go(LINE.x - 5.8, LINE.z - 1.8); await g.go(LINE.x - 5.8, LINE.z + 3); for (const k of [1, 2, 3, 4]) assert.equal(await g.over(k), null, `slab ${k}`); assert.equal(g.goal.text, TASK.back); assert.ok(g.goal.at.z < LINE.z);
});

test('over the slabs of the levels: E offers what the task line asks for, a level only when the one before it is won, and never while a round waits', async () => {
  const g = await visit(), { duel: d } = g, all = async () => { const l = []; for (const k of [1, 2, 3, 4]) l.push(await g.over(k)); return l; }, HERE = 'duel-stand';
  /* On the way in, straight ahead, one walks between the second and the third. */
  await g.go(LINE.x, LINE.z + 6.9, { near: .2 }); g.face({ x: LINE.x, z: LINE.z }); const offered = new Set(); g.watch = () => { offered.add(g.offered()); }; await g.push(0, -1, 1); g.watch = null; assert.ok(on(g, { x: 0, z: g.hero.z - LINE.z })); assert.deepEqual([...offered].sort(), [HERE, null].sort()); assert.equal(g.goal.text, TASK.stand);
  assert.deepEqual(await all(), ['duel-level-1', HERE, HERE, HERE]); await g.over(3); await g.act(); assert.ok(await g.until(() => d.busy, 8)); await g.on(); assert.ok(on(g, PLACES.south)); assert.equal(d.match.level, 1, 'and E there is his place, where the first level begins');
  /* Up in the middle of a word. On each of them E is the way back, to the same word. */
  await g.type('aab'); await g.key('KeyQ'); assert.equal(g.goal.text, TASK.back); assert.deepEqual(await all(), [HERE, HERE, HERE, HERE]); await g.act(); assert.ok(await g.until(() => d.busy, 8)); await g.on(); assert.deepEqual([d.match.level, d.match.word, d.seated], [1, 'aab', true]); assert.ok(on(g, PLACES.south));
  /* The first is won: the second is there now, and the first once more. */
  await g.key('KeyS', .8); await g.type('aabb'); await g.key('KeyE'); await g.on(); await g.say(2); await g.on(); await g.type('ab'); await g.key('KeyE'); await g.on(); await g.type('a^b^'); await g.key('KeyE'); await g.on(); await g.say(2); await g.on(); assert.equal(d.match.phase, 'over'); await g.key('KeyQ');
  assert.match(g.goal.text, /^Για το επίπεδο 2/); assert.deepEqual(await all(), ['duel-level-1', 'duel-level-2', HERE, HERE]); await g.over(2); await g.act(); assert.ok(await g.until(() => d.busy, 8)); await g.on(); assert.deepEqual([d.match.level, d.match.phase], [2, 'word']); assert.ok(on(g, PLACES.south));
});

test('out of the place in the middle: the round is dropped, the level and the word stay. And from the beginning by the menu', async () => {
  const g = await visit(), { duel: d } = g; await g.reach(3); await g.type('aaaab'); await g.key('KeyE'); await g.on();
  g.leave(); assert.equal(g_.keys, null); await g.back({ from: 'yard' }); await g.read(); await g.go(7, -4); await g.sit(); await g.on(); assert.deepEqual([d.match.level, d.match.phase, d.match.word], [3, 'word', 'aaaab']); assert.deepEqual(d.match.show.marks, { you: 0, him: 0 });
  assert.ok(g.place.begun().name); g.leave(); g.place.restart(); await g.back({ from: 'yard' }); assert.equal(g.probe.on, 'duel'); assert.deepEqual([d.match.level, d.match.phase, d.match.word, d.seated], [1, 'idle', '', false]); assert.equal(g.place.begun(), null); await g.sit(); await g.on(); assert.equal(d.bubble, CALL.say(3));
});

test('talking to him beside the squares, and walking over all of it, starts nothing', async () => {
  const g = await visit([390, 844]), { duel: d } = g; for (const p of [[-5, 0], [5, 0], [0, 1.6]]) await g.go(LINE.x + p[0], LINE.z + p[1]); await g.run(5); assert.equal(d.match.phase, 'idle'); await g.go(LINE.x + .9, LINE.z - 1.8, { near: .3 }); g.face(g.probe.maker); assert.equal(g.offered(), 'duel-maker'); await g.act(); assert.match(g.said.at(-1)[1], /το τετράγωνο με τις πατημασιές/); assert.equal(d.match.phase, 'idle');
});
