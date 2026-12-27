/* The duel on the test floor (src/trials/duel/index.js), played in Node with the real pigeon and the keys it takes: he steps on, gives words, gets up in the middle, walks off, leaves the place, chooses another level,
   and hammers E. The game itself is held in duel.test.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from './kit/place.js';
import * as floor from '../src/trials/index.js';
import { TRIALS } from '../src/trials/list.js';
import { lay } from '../src/trials/look.js';
import { PLACES } from '../src/trials/duel/floor.js';
import { BIG, BANNER, CALL, STARTING, TASK, NO, SPOTS } from '../src/trials/duel/words.js';


const DUEL = TRIALS.find(t => t.id === 'duel'), LINE = { ...DUEL, ...lay(0) };
async function visit(size, trials = [DUEL]) {
  const g = await enter({ createPlace: game => { game.keys = map => { g_.keys = map; }; const { writing } = game; game.writing = o => { const w = writing(o); for (const k of ['set', 'tint', 'draw', 'show']) w[k] = () => w; return w; }; return floor.createPlace(game, { trials }); } }, { course: 'campus', name: 'trials', from: 'yard', size }); g.keysOf = g_;
  assert.ok(await g.until(() => g.probe.all[0].trial, 8), 'it arrives on his way'); await g.read(); const d = g.duel = g.probe.all[0].trial.probe;
  g.key = async (code, hold = 0) => { if (code === 'KeyE') g.panel?.pressed?.({ dataset: { key: code } });
    const k = g_.keys?.[code]; assert.ok(k, `${code} is his now`); (k.down ?? k)(); if (hold) await g.run(hold); k.up?.(); await g.run(.05); };
  g.type = async w => { for (const c of w) await g.key({ a: 'KeyA', b: 'KeyB', '^': 'KeyW' }[c]); };
  g.sit = async () => {
    const p = PLACES[d.match.side]; await g.go(LINE.x + p.x, LINE.z + p.z + Math.sign(p.z) * .35, { near: .2 });
    assert.ok(await g.until(() => d.seated && g.hero.frozen, 8), 'the footprints take the keys');
  };
  g.listen = async () => {
    assert.ok(await g.until(() => d.opening.scene === 'intro' && g.goal.text === STARTING.watch, 9));
    for (const text of STARTING.intro) {
      assert.ok(await g.until(() => g.talking, 6), text); assert.equal(g.talking.text, text); assert.equal(g.goal.text, STARTING.watch);
      await g.key('KeyE');
    }
    assert.equal(d.opening.scene, 'turn');
  };
  /** Until it is the player's turn again: what is said is read. */
  g.on = async () => { assert.ok(await g.run(90, () => { if (g.game.ui.saying) g.game.ui.hush(); if (d.opening?.scene === 'gold') d.keys.KeyE(); return !d.busy; }) || !d.busy, `stuck at ${d.beat}`); await g.run(.4); };
  /** Onto the slab of a level, and what E offers there. */
  g.over = async k => { const l = slab(k - 1); await g.go(l.x, l.z + .3, { near: .3 }); g.face(l); return g.offered(); };
  /** To this level as a player gets there: down on his square, and every level before it won with the keys. */
  g.bare = async () => {
    await g.sit(); await g.on();
    for (const w of ['aaab', 'aaaaab']) {
      await g.type(w); await g.key('KeyE'); await g.on();
    }
    assert.equal(d.opening, null); assert.equal(d.floor.now.marks.you, 2);
    assert.deepEqual(g.game.card.parts.map(x => x.text), STARTING.parts.slice(0, 2));
  };
  g.reach = async k => {
    await g.bare();
    for (const [list, i] of [[['aabb', 'ab', 'a^b^'], 2], [['a^ab^'], 0], [['', 'a^ba^'], 0]].slice(0, k - 1)) {
      for (const w of list) {
        await g.type(w); await g.key('KeyE'); await g.on();
        if (d.match.phase === 'times') { await g.say(i); await g.on(); }
        if (w === 'a^b^') for (const n of [5, 6]) { assert.equal(d.match.number, n); await g.say(0); await g.on(); }
      }
      assert.equal(d.match.phase, 'over'); await g.key('KeyE'); await g.on();
    }
    assert.equal(d.match.level, k); assert.ok(d.match.phase === 'word' && d.seated);
  };
  g.say = async i => { for (let k = 1; k !== i; k += Math.sign(i - 1)) await g.key(i > 1 ? 'KeyD' : 'KeyA'); if (g.talking) await g.on(); await g.key('KeyE'); };
  return g;
}
const slab = k => ({ x: LINE.x + PLACES.levels[k].x, z: LINE.z + PLACES.levels[k].z }), g_ = { keys: null }, on = (g, p) => Math.hypot(g.hero.x - LINE.x - p.x, g.hero.z - LINE.z - p.z) < .1, maker = (g, p) => Math.hypot(g.probe.maker.x - LINE.x - p.x, g.probe.maker.z - LINE.z - p.z) < .3;

test('stand still on the footprints, leave in the middle of counting, resume the same machine', async () => {
  const g = await visit(), { duel: d } = g;
  assert.ok(!g.spots?.some(s => s.id === 'duel-stand'));
  await g.bare(); assert.ok(g.panel); assert.ok(on(g, PLACES.south)); assert.equal(g.goal.text, TASK.bare);
  await g.type('aab'); await g.key('KeyE'); await g.on();
  assert.equal(g.goal.text, TASK.accepted); assert.equal(d.floor.now.machine.banner.text, BANNER.no);
  assert.deepEqual(g.game.card.parts.map(x => x.text), STARTING.parts.slice(0, 2).concat(STARTING.parts[3]));
  for (const text of [NO.not(1, 'aab', {}), 'Η aab είναι λάθος, γιατί έχει 2 a και 1 b.', '']) {
    await g.key('KeyE'); assert.equal(d.bubble, text);
  }
  await g.key('KeyS', .8); assert.equal(d.match.word, '');
  await g.type('aabb'); await g.key('KeyE'); await g.on(); assert.equal(g.game.card.why, TASK.reason); await g.key('KeyE'); assert.equal(d.bubble, NO.one);
  await g.key('KeyD'); assert.ok(g.talking); await g.run(1); assert.ok(d.floor.now.machine.tracing); await g.run(4); await g.key('KeyE'); const waited = structuredClone(d.floor.now);
  await g.key('KeyQ'); assert.equal(g_.keys, null); assert.equal(g.panel, null); assert.ok(!g.hero.frozen); assert.equal(g.goal.text, TASK.resume);
  await g.run(1); assert.ok(!d.seated);
  await g.go(7, 2); await g.run(3); assert.equal(g.probe.on, null); await g.sit(); await g.on();
  assert.deepEqual(d.floor.now, waited); await g.key('KeyE'); await g.on(); assert.equal(d.bubble, CALL.write);
});

test('a held round leaves the slabs available, leaving the place keeps only the word, restart changes the number', async () => {
  const g = await visit(), { duel: d } = g; await g.reach(2);
  await g.type('a^ab^'); await g.key('KeyE'); await g.on(); await g.key('KeyQ');
  for (const k of [1, 2, 3, 4]) assert.equal(await g.over(k), 'duel-level-' + k);
  g.leave(); await g.back({ from: 'yard' }); await g.run(1);
  assert.deepEqual([d.match.level, d.match.phase, d.match.word], [2, 'idle', 'AaB']);
  assert.equal(await g.over(1), 'duel-level-1'); assert.equal(await g.over(3), 'duel-level-3');
  g.leave(); g.place.restart(); await g.back({ from: 'yard' }); await g.run(.5);
  assert.equal(g.place.begun(), null); await g.sit(); await g.on();
  assert.deepEqual([d.match.level, d.match.word, d.floor.now.n], [1, '', 4]);
});

test('he says what each thing is before it moves, lights it up as he says it, and waits for E, even if the player leaves in the middle', async () => {
  const g = await visit([390, 844]), { duel: d } = g;
  assert.equal(d.floor.now.machine.circles.length, 4); assert.equal(d.floor.now.cells.length, 0);
  await g.go(7, -8.05, { near: .25 });
  for (let i = 0; i < 20; i++) {
    await g.run(.5); assert.equal(d.floor.now.cells.length, 0); assert.equal(d.floor.now.machine.circles.length, 4);
  }
  await g.sit(); assert.ok(await g.until(() => g.talking, 8));
  assert.ok(maker(g, PLACES.north)); assert.equal(g.probe.maker.posed, 'point');
  /* What is lit, and what stands on the row, while he says each line. */
  const lines = [['circles', ''], ['board', ''], ['circles', ''], ['row', ''], ['light', ''], ['light', 'a'], ['light', 'ab'], ['light', 'abb'], ['', 'abb'], ['light', 'aa'], ['', 'aab']];
  const row = () => d.floor.now.cells.map(c => c.c).join('');
  for (const [i, [topic, word]] of lines.entries()) {
    assert.ok(await g.until(() => g.talking, 6)); assert.equal(g.talking.text, STARTING.intro[i]); assert.deepEqual([g.panel.dataset.topic, row()], [topic, word], STARTING.intro[i]);
    if (i === 3) {
      await g.run(1.3); assert.equal(g.panel.dataset.topic, 'keys');
      await g.key('KeyQ'); assert.ok(!g.talking && !g.panel && !g.hero.frozen);
      await g.go(7, -8.05, { near: .25 }); g.leave(); await g.back({ from: 'yard' }); await g.sit();
      assert.ok(await g.until(() => g.talking, 8)); assert.equal(g.talking.text, STARTING.intro[i]);
    }
    await g.run(6); await g.type('ab'); assert.equal(row(), word);
    assert.equal(g.goal.text, STARTING.watch); assert.equal(g.talking.text, STARTING.intro[i]);
    await g.key('KeyE');
    /* Up in the middle of what he does, and back: it goes on from there. */
    if (i === 6) { assert.equal(row(), 'abb'); await g.key('KeyQ'); await g.run(3); assert.ok(!g.talking); await g.act(); }
  }
  assert.equal(d.opening.scene, 'turn'); assert.equal(row(), ''); assert.equal(g.panel.dataset.topic, '');
  g.leave(); g.place.restart(); await g.back({ from: 'yard' }); await g.sit(); await g.listen();
});

test('the first tile waits for him, and he checks the win from his own keyboard, even after Q', async () => {
  const g = await visit(), { duel: d } = g;
  await g.sit(); await g.listen();
  assert.ok(maker(g, PLACES.north));
  await g.on(); await g.type('aab'); await g.run(.6); await g.key('KeyE'); assert.equal(d.bubble, STARTING.mine); await g.key('KeyS', .8); await g.type('aaab'); await g.key('KeyE');
  await g.run(.5); assert.equal(d.bubble, STARTING.chalk);
  await g.run(8); assert.equal(d.opening.scene, 'gold'); assert.equal(g.goal.text, STARTING.score(1));
  await g.key('KeyE');
  assert.ok(await g.until(() => d.opening.scene === 'check' && d.floor.now.cells.length === 1, 10));
  assert.ok(maker(g, PLACES.keys)); await g.key('KeyQ'); await g.run(1);
  assert.equal(d.floor.now.cells.length, 1); await g.act();
  assert.ok(await g.until(() => d.floor.now.machine.banner, 7));
  await g.run(2.15); assert.equal(d.floor.now.machine.banner.text, BANNER.kept);   /* aaab beats the six as well, so he tries aabb */
  await g.on(); assert.ok(maker(g, PLACES.north));
  await g.key('KeyE'); await g.run(41); await g.type('aaab'); await g.key('KeyE'); await g.run(1);
  assert.equal(d.bubble, STARTING.used); assert.equal(d.floor.now.marks.you, 1);
  await g.key('KeyS'); await g.type('aab'); await g.key('KeyE'); await g.on();
  assert.equal(d.opening, null); assert.equal(d.floor.now.marks.you, 2);
});

test('a rushed game still shows the return, the count cannot be one, and typed letters wait for his turn', async () => {
  const g = await visit(), { duel: d } = g; await g.sit();
  await g.listen();
  assert.equal(g.goal.want, STARTING.want);
  await g.key('KeyS'); await g.type('aaa'); await g.on(); await g.key('KeyS', .8);
  assert.equal(d.floor.now.machine.at, 1); assert.equal(d.floor.now.cells.length, 0);
  for (const [i, w] of ['aaab','aaaaab'].entries()) {
    await g.type(w); await g.key('KeyE');
    if (!i) await g.on(); else { await g.run(1); await g.key('KeyE'); }
  }
  assert.ok(await g.until(() => d.beat === 'line', 8));
  await g.type('aabb'); await g.on(); assert.equal(d.match.word, 'aabb'); await g.key('KeyE');
  for (let i = 0; i < 12; i++) await g.key('KeyE');
  assert.equal(d.match.phase, 'times'); assert.equal(d.floor.now.machine.at, 2); assert.equal(d.bubble, '');
  await g.say(0); await g.on(); assert.equal(d.match.phase, 'times'); assert.equal(d.match.count, 1); assert.equal(g.goal.text, TASK.again);
});

test('his trials finish before the next task, and every earned sheet opens and closes without changing the game', async () => {
  const g = await visit([390, 844]), { duel: d } = g; await g.reach(2);
  await g.type('a^ab^'); await g.key('KeyE'); await g.on(); await g.say(0);
  assert.ok(await g.until(() => { if (g.game.ui.saying) g.game.ui.hush(); return d.beat === 'grow'; }, 16)); assert.equal(g.goal.text, TASK.wait);
  await g.key('KeyE'); await g.on(); assert.equal(d.floor.now.n, 4);
  const old = structuredClone(d.floor.now); await g.key('KeyC'); assert.equal(d.page, 1);
  await g.key('KeyE'); assert.equal(d.page, 2); await g.key('KeyQ'); assert.equal(d.page, 0); assert.deepEqual(d.floor.now, old);
  const papers = g.place.papers(); assert.equal(papers.length, 2); papers[0].open(); assert.equal(d.page, 1); await g.key('KeyQ');
});

test('the long way round, back again, and the five circles with an empty word', async () => {
  const g = await visit(), { duel: d } = g; await g.reach(4);
  await g.key('KeyC'); assert.equal(d.match.side, 'south');
  await g.type('abba'); await g.key('KeyE'); await g.on(); await g.say(2); await g.on();
  for (const p of [PLACES.north, PLACES.south, PLACES.north]) {
    await g.key('KeyC'); await g.on(); assert.ok(on(g, p)); assert.ok(maker(g, p === PLACES.north ? PLACES.south : PLACES.north)); assert.equal(d.floor.now.both, false);
  }
  await g.type('ab'); await g.key('KeyE'); await g.on(); assert.equal(d.floor.now.machine.arrows.length, 10);
  await g.key('KeyE'); await g.on(); await g.key('KeyE'); await g.on(); assert.equal(d.match.phase, 'free');
  await g.type('bb'); await g.key('KeyE'); await g.on(); await g.key('KeyS'); await g.on(); assert.equal(d.match.phase, 'over');
  await g.key('KeyE'); await g.on(); assert.equal(d.match.level, 5); assert.ok(on(g, PLACES.south)); assert.equal(d.floor.now.n, null);
});

test('the first word belongs to him, even after standing up, until it has been counted', async () => {
  const g = await visit([390, 844]), { duel: d } = g;
  await g.reach(3);
  assert.equal(d.match.word, 'abba'); assert.equal(d.match.move().intro, true);
  await g.key('KeyS', .9); assert.equal(d.bubble, NO.first);
  await g.key('KeyQ'); await g.go(7, -7.5); await g.sit(); await g.on();
  assert.equal(d.match.word, 'abba'); await g.key('KeyE'); await g.on();
  assert.deepEqual(d.match.cut, { p: 2, q: 2, immune: true, wins: [] });
  await g.key('KeyE'); await g.on(); assert.equal(d.bubble, NO.one);
  await g.say(3); await g.on(); assert.equal(g.goal.text, TASK.middle); assert.equal(d.match.number, null);
  await g.type('a^ba^'); await g.key('KeyE'); await g.on(); await g.say(3); await g.on();
  assert.equal(d.match.sheet(3).picture.final.times, 3); assert.equal(d.floor.now.n, 3);
});

test('parity needs two different words from the north, one wrong, and accepts a wide tile and an empty row', async () => {
  const g = await visit(), { duel: d } = g; await g.reach(4);
  const give = async text => { await g.type(text); await g.key('KeyE'); await g.on(); };
  await give('a'); await g.key('KeyC'); await g.on(); await give('ab');
  await give('a'); await give('ab'); await give('');
  assert.equal(d.match.level, 5);
  await give('a^'); assert.equal(d.match.plain, 'aa'); await g.say(0); await g.on();
  assert.equal(d.bubble, CALL.zero); assert.equal(d.match.can, false);
  await give(''); assert.equal(d.match.can, true);
  await g.key('KeyC'); await g.on(); await give('a^'); await give('aa');
  assert.equal(d.bubble, CALL.tried); assert.equal(g.goal.text, TASK.wrong);
  await give(''); assert.equal(d.match.phase, 'free');
  await give('a'); assert.equal(d.match.phase, 'over');
  assert.deepEqual(d.floor.now.machine.circles.map(c => c.says), ['yes', 'no']);
  await give(''); await give('b^a^'); await g.say(2); await g.on();
  assert.equal(d.match.level, 6); assert.equal(d.match.phase, 'over'); assert.equal(d.match.number, 4);
  assert.ok(d.match.all); assert.equal(g.place.papers().length, 6);
  await give(''); assert.equal(d.match.level, 1); assert.equal(d.match.number, 4);
});

test('the slabs wait for the first win, the current one warns and wipes, the square resumes', async () => {
  const g = await visit(), { duel: d } = g;
  for (const k of [1, 2, 3, 4]) assert.notEqual(await g.over(k), 'duel-level-' + k);
  await g.reach(2); await g.type('aa'); await g.key('KeyQ');
  assert.equal(g.offered(), 'duel-resume'); assert.equal(d.bubble, '');
  await g.act(); await g.on(); assert.equal(d.match.word, 'aa');
  await g.key('KeyQ'); await g.over(2);
  assert.equal(g.here().verb, SPOTS.wipe); assert.equal(g.here().title, SPOTS.reset(2));
  await g.over(3); await g.act(); assert.equal(d.bubble, CALL.closed(2));
  await g.over(1); assert.equal(g.here().title, BIG.level(1));
  await g.act(); await g.on(); assert.equal(d.match.word, ''); assert.equal(d.match.level, 1);
  assert.deepEqual(g.said.map(([, text]) => text).filter(text => STARTING.intro.includes(text)), STARTING.intro);
});

test('the exam paper and the maker belong to the duel, and a wagon in his hands to the station', async () => {
  const g = await visit(undefined, [DUEL, TRIALS.find(t => t.id === 'station')]), { duel: d } = g;
  const trial = g.probe.all[0].trial;
  await g.reach(2); await g.key('KeyQ'); const [paper] = g.place.papers();
  paper.open(); assert.equal(d.page, 1); const close = g_.keys.KeyQ;
  g.stand(7, 2, Math.PI); await g.run(.25);
  assert.equal(d.page, 0); assert.equal(g_.keys, null); assert.equal(d.bubble, ''); assert.deepEqual(g.place.papers(), []);
  const { x, z } = lay(1);
  g.stand(x, z + 5.8, Math.PI);
  assert.ok(await g.until(() => g.probe.on === 'station', 8)); await g.run(.5);
  assert.ok(!trial.spots.find(s => s.id === 'duel-maker').when());
  const station = g.probe.all[1].trial;
  assert.ok(await g.until(() => station.probe.speaking, 9)); await g.read(); await g.run(.3);   /* he always speaks first */
  const push = async (x, z, t) => { await g.push(x, z, t); await g.run(.15); };
  await push(1, 0, .43); await push(0, -1, 2);
  assert.equal(g.offered(), 'station-grip'); await g.act(); assert.ok(station.probe.play.hand);
  const wagon = g_.keys;
  paper.open(); close(); trial.leave(); assert.equal(d.page, 0); assert.equal(g_.keys, wagon);
  assert.deepEqual(g.place.papers(), []); assert.ok(station.probe.play.hand); await g.act(); assert.ok(!station.probe.play.hand);
});

test('leaving the place with a paper open and restarting release even a standing reader', async () => {
  const g = await visit(), { duel: d } = g;
  await g.reach(2); await g.key('KeyQ'); const [paper] = g.place.papers();
  paper.open(); await g.key('KeyE'); g.leave();
  assert.equal(d.page, 0); assert.equal(g_.keys, null); assert.deepEqual(g.place.papers(), []);
  g.place.restart(); paper.open(); assert.equal(d.page, 0); assert.ok(!d.match.begun);
});

test('the idle clock cannot use up a walk, and the next two brackets each need a new press', async () => {
  const g = await visit(), { duel: d } = g;
  await g.bare();
  for (const w of ['aabb','ab']) {
    await g.type(w); await g.key('KeyE'); await g.on();
    if (w === 'aabb') { await g.say(2); await g.on(); }
  }
  await g.type('a^b^'); await g.run(18); await g.key('KeyE');
  for (const n of [1,2,3,4]) {
    assert.ok(await g.until(() => d.beat === 'expand' && d.floor.now.n === n, 2));
    assert.equal(d.floor.now.cells.length, n * 2);
  }
  await g.on(); await g.say(2);
  for (const n of [5,6]) {
    assert.ok(await g.until(() => d.beat === 'step' && d.floor.now.n === n, 12));
    await g.key('KeyD'); await g.key('KeyA'); await g.key('KeyE'); await g.on();
    for (let j = 0; j < 5; j++) await g.key('KeyE');
    assert.equal(d.match.count, 1); assert.equal(d.match.number, n); assert.equal(d.match.sheet(1), undefined);
    const marks = structuredClone(d.floor.now.marks);
    await g.key('KeyQ'); await g.act(); await g.on();
    assert.equal(d.match.word, 'AB'); assert.equal(d.floor.now.n, null);
    await g.key('KeyE'); await g.on();
    assert.equal(d.match.number, n); assert.deepEqual(d.floor.now.marks, marks);
    await g.say(0);
  }
  await g.on();
  assert.equal(d.match.sheet(1).picture.final.times, 2);
  assert.equal(d.floor.now.n, null); assert.equal(d.floor.now.line, null);
});
