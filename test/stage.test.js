/* Scenes, played without a screen: their order, their clock, the task they belong to, skipping them, and leaving in the middle. */
import { createStory } from '../src/courses/k25/story.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStage } from '../src/game/stage.js';

const complaints = [];
process.on('unhandledRejection', e => complaints.push(e));

/** A crew that writes down what it is told. Words take .4 s to appear and leave after 1 s, and everybody walks 2 metres a second. */
function theatre({ seen = [], stuck = false } = {}) {
  const log = [], known = new Set(seen), going = [], answers = [];
  let left = 0;
  const crew = {
    line: 0, seen: id => known.has(id), saw: id => known.add(id),
    get saying() { return left > 0; }, get typing() { return left > .6; }, finish() { left = .6; }, hush() { left = 0; },
    say(who, text) { log.push(`${who}: ${text}`); left = 1; return ++crew.line; },
    ask(who, text, options) { log.push(`${who}? ${options.join('/')}`); crew.line++; left = 0; return new Promise(r => answers.push(r)); },
    look(target, o) { log.push(`look ${target?.name ?? target}`); return o.secs ?? .7; },
    limit: () => 5, walk: (who, x) => new Promise(done => { if (!stuck) going.push({ who, x, done }); }), put(who, x) { who.x = x; log.push(`put ${x}`); },
    pose(who, pose) { who.pose = pose; }, hold(yes, skip) { log.push(yes ? skip ? 'bars, skip' : 'bars' : 'no bars'); },
    fail(id, e) { log.push(`failed ${id}: ${e.message}`); }
  };
  const stage = createStage(crew), turn = () => new Promise(r => setImmediate(r));
  return {
    crew, stage, log, known, turn,
    answer: async i => { answers.shift()(i); await turn(); },
    press: async () => { stage.next(); await turn(); },
    async run(secs) {
      for (let t = 0; t < secs; t += .05) {
        left -= .05;
        for (const w of [...going]) { w.who.x = Math.min(w.x, w.who.x + .1); if (w.who.x >= w.x) { going.splice(going.indexOf(w), 1); w.done(); } }
        stage.update(.05); stage.expire(); await turn();
      }
    }
  };
}

test('a scene goes in order, on the clock of the game', async () => {
  const t = theatre(), porter = { name: 'porter', x: 0 };
  let end = null;
  t.stage.play('a', async s => {
    await s.look(porter); await s.say('P', 'one'); await s.wait(.5); t.log.push('gate');
    await s.walk(porter, 1, 0); s.pose(porter, 'sad'); t.log.push(porter.x);
    return 'done';
  }).then(v => { end = v; });
  assert.ok(t.stage.holds);
  await t.turn(); await t.turn();
  assert.deepEqual(t.log, ['bars', 'look porter'], 'nothing moves while the clock stands still');
  await t.run(.8);
  assert.equal(t.log.at(-1), 'P: one');
  await t.press();
  assert.ok(t.crew.saying && !t.crew.typing, 'the first press shows the rest of the words');
  await t.press();
  assert.ok(!t.crew.saying, 'the second goes on');
  await t.run(.4); assert.ok(!t.log.includes('gate')); await t.run(.2); assert.ok(t.log.includes('gate'));
  await t.run(1);
  assert.deepEqual(t.log.slice(-3), [1, 'no bars', 'look null']);
  assert.deepEqual([porter.pose, end, t.stage.holds, t.known.has('a')], ['sad', 'done', false, true]);
});

test('words leave by themselves once they have been read', async () => {
  const t = theatre();
  t.stage.play('a', async s => { await s.say('P', 'one'); await s.say('P', 'two'); });
  await t.run(.8); assert.ok(!t.log.includes('P: two')); await t.run(.4); assert.ok(t.log.includes('P: two'));
});

test('once is once, and it counts only when the end was reached', async () => {
  const t = theatre();
  let played = 0;
  const go = () => t.stage.play('a', async s => { await s.wait(.2); played++; }, { once: true });
  const first = go();
  /* A trigger on the ground calls it on every frame. */
  let again = 0;
  for (let i = 0; i < 5; i++) go().then(() => again++);
  await t.run(.4); await first;
  assert.deepEqual([played, again], [1, 0]);
  assert.equal(await go(), null);
  assert.equal(played, 1);
});

test('skipping leaves the world as watching does', async () => {
  const world = () => ({ gate: 0, x: 0, pose: '', door: false });
  const script = w => async s => { await s.look(w); await s.say('P', 'one'); await s.walk(w, 3, 0); s.pose(w, 'sad'); await s.wait(2, k => { w.gate = k; }); w.door = true; await s.say('P', 'two'); };
  const t = theatre(), a = world(), b = world();
  t.stage.play('a', script(a));
  assert.equal(t.stage.skip(), false, 'not before it has been seen');
  await t.run(12);
  assert.ok(!t.stage.holds);
  t.log.length = 0;
  t.stage.play('a', script(b));
  assert.equal(t.log[0], 'bars, skip');
  assert.ok(t.stage.skip());
  assert.ok(t.stage.rushing);
  await t.turn();
  assert.deepEqual(b, a);
  assert.ok(!t.stage.holds && !t.stage.rushing && !t.crew.saying && !t.log.some(l => /^P:/.test(l)));
});

test('what one does again and again is never skipped as a whole', async () => {
  const t = theatre({ seen: ['telescope', 'letter'] }), look = async s => { await s.say('a', 'the lighthouse'); await s.say('a', 'the bridge'); await s.say('a', 'the tower'); };
  t.stage.play('telescope', look, { always: true }); await t.turn();
  for (let i = 0; i < 3; i++) { assert.equal(t.stage.skip(), false); await t.run(.5); await t.press(); }
  assert.deepEqual(t.log.filter(l => l.startsWith('a: ')), ['a: the lighthouse', 'a: the bridge', 'a: the tower'], 'one press of E for each');
  t.stage.play('letter', look); await t.turn();
  assert.equal(t.stage.skip(), true, 'a story that has been seen can still be skipped');
});

test('nobody answers in place of the player', async () => {
  const t = theatre({ seen: ['a'] });
  let picked = null;
  t.stage.play('a', async s => { await s.say('P', 'one'); picked = await s.ask('P', 'who?', ['x', 'y']); await s.say('P', 'two'); });
  t.stage.skip(); await t.turn();
  assert.ok(t.stage.asking && picked === null);
  assert.equal(t.stage.skip(), false);
  await t.run(20);
  assert.ok(t.stage.asking, 'and nobody hurries him');
  await t.answer(1);
  assert.deepEqual([picked, t.stage.asking, t.log.at(-1)], [1, false, 'P: two'], 'after it the scene is worth watching again');
  assert.ok(t.stage.skip()); await t.turn(); assert.ok(!t.stage.holds);
});

test('whoever leaves takes the scene along', async () => {
  const t = theatre(), porter = { name: 'porter', x: 0 };
  let after = false, tidy = 0, outer = false;
  t.stage.play('a', async s => { s.walk(porter, 9, 0); s.wait(9); try { await s.say('P', 'one'); after = true; } finally { tidy++; } }, { free: true }).then(() => { outer = true; });
  t.stage.play('b', async s => { try { await s.ask('P', 'who?', ['x']); after = true; } catch { await s.wait(1); after = true; } finally { tidy++; } }, { free: true });
  await t.run(.3);
  t.stage.cut(); await t.turn(); await t.turn();
  assert.deepEqual([after, outer, tidy, t.stage.holds, t.stage.asking, t.known.size], [false, false, 2, false, false, 0]);
  const said = t.log.length;
  await t.run(3);
  assert.equal(t.log.length, said);
  assert.deepEqual(complaints, []);
});

test('a scene that sends the player elsewhere has been seen', async () => {
  const t = theatre();
  t.stage.play('a', async s => { await s.wait(.1); t.stage.cut(); await s.say('P', 'too late'); }, { once: true });
  await t.run(.3);
  assert.ok(t.known.has('a') && !t.log.includes('P: too late') && !t.stage.holds);
});

test('a script that breaks gives the player back', async () => {
  const t = theatre();
  t.stage.play('a', async s => { await s.wait(.1); null.x; });
  await t.run(.3);
  assert.ok(!t.stage.holds && !t.known.has('a'));
  assert.match(t.log.find(l => /failed/.test(l)), /^failed a: /);
});

test('a parade goes on behind a talk without repeating displaced words', async () => {
  const t = theatre();
  let marched = 0;
  t.stage.play('parade', async s => { await s.say('W', 'left'); for (let i = 0; i < 4; i++) { await s.wait(.5); marched++; } await s.say('W', 'right'); }, { free: true });
  assert.ok(!t.stage.holds);
  await t.run(.2);
  t.stage.play('talk', async s => { await s.say('P', 'one'); await s.wait(3); await s.say('P', 'two'); });
  await t.run(.1);
  assert.equal(t.log.at(-1), 'P: one', 'who has the player speaks at once');
  await t.run(4);
  assert.equal(marched, 4);
  await t.run(1.2);
  assert.deepEqual(t.log.filter(l => /^[WP]:/.test(l)), ['W: left', 'P: one', 'P: two']);
  await t.run(4);
  assert.deepEqual(t.log.filter(l => /^W:/.test(l)), ['W: left']);
  assert.ok(t.stage.again('W')); await t.run(4); assert.equal(t.log.at(-1), 'W: right');
});

test('what somebody else says is heard out, not talked over', async () => {
  const t = theatre();
  t.stage.play('a', async s => { await s.wait(.5); await s.say('P', 'one'); }, { free: true });
  await t.run(.3); t.crew.say('door', 'locked');
  await t.run(.6); assert.equal(t.log.at(-1), 'door: locked');
  await t.run(.6); assert.equal(t.log.at(-1), 'P: one');
});

test('scenes inside scenes', async () => {
  const t = theatre({ seen: ['outer', 'known'] }), order = [];
  const outer = kind => async s => { s.wait(9); order.push('in'); order.push(await t.stage.play(kind, async q => { await q.wait(1); return kind; })); await s.wait(1); order.push('out'); };
  t.stage.play('outer', outer('known'));
  await t.run(2.2);
  assert.deepEqual(order.splice(0), ['in', 'known', 'out']);
  t.stage.play('outer', outer('known')); t.stage.skip(); await t.turn();
  assert.deepEqual(order.splice(0), ['in', 'known', 'out'], 'skipped as one');
  t.stage.play('outer', outer('new')); t.stage.skip(); await t.turn();
  assert.deepEqual([order.splice(0), t.stage.holds, t.stage.skip()], [['in'], true, false], 'something new in it is worth watching');
});

test('a loop that never ends cannot freeze the browser', async () => {
  const t = theatre({ seen: ['a'] });
  let rounds = 0;
  t.stage.play('a', async s => { for (;;) { await s.wait(1); rounds++; } });
  assert.ok(t.stage.skip());
  await t.turn(); await t.turn();
  assert.ok(rounds > 100 && !t.stage.holds);
});

test('nobody waits for ever for somebody who is stuck', async () => {
  const t = theatre({ stuck: true }), porter = { name: 'porter', x: 0 };
  t.stage.play('a', async s => { await s.walk(porter, 4, 0); t.log.push('there'); });
  await t.run(4.8); assert.ok(!t.log.includes('there'));
  await t.run(.4); assert.deepEqual([porter.x, t.log.includes('there')], [4, true]);
});

test('what a script starts and does not wait for goes on after its end', async () => {
  const t = theatre();
  let k = 0;
  t.stage.play('a', async s => { s.wait(1, v => { k = v; }); });
  await t.run(.5); assert.ok(!t.stage.holds && k > .3 && k < 1);
  await t.run(.7); assert.equal(k, 1);
});

test('after a cut a failed walk cannot put the speaker at the previous window', async () => {
  const { crew, stage, turn } = theatre(), granny = { x: 0 };
  let fail;
  crew.walk = () => new Promise(done => { fail = done; });
  stage.play('window', s => s.walk(granny, 6, 0)); await turn(); stage.cut();
  granny.x = 2; fail(false); await turn(); assert.equal(granny.x, 2);
});

/* 28/12/2026, «I noticed lot of dialuge cut offs that I did not intend to happen», «her dialuges stop when we get away from her»: for a day three metres, a jump or the next task took the words away in the middle. */
test('whoever has begun to speak says it to the end while he walks on, jumps or finishes his task; only the picture lets go of him, once', async () => {
  const { crew, stage, run, log } = theatre(), A = { id: 'A', model: {}, x: 0, z: 0, toString: () => 'A' };
  let task = 'one', dark = 0, over = 0;
  crew.task = () => task; crew.feet = { x: 2, z: 0 };
  stage.play('talk', async s => { s.picture(() => over++, task, { talk: true, unframe: () => dark++ }); await s.say(A, 'first'); await s.say(A, 'second'); await s.say(A, 'last'); }, { free: true });
  const step = (x, jump) => { crew.feet.x = x; stage.update(.05, crew.feet, jump); };
  step(4.99); assert.equal(dark, 0); step(5); assert.equal(dark, 1); assert.ok(crew.saying && !stage.reading, 'she goes on, and the goal is there again');
  step(9, true); task = 'two'; stage.expire(); assert.ok(crew.saying); await run(4);
  assert.deepEqual(log, ['A: first', 'A: second', 'A: last']); assert.deepEqual([dark, over], [1, 1], 'and whatever held him there lets go of him, once');
});

test('out of earshot it is over: the line is read, the rest waits for E, and only as long as the task is the same', async () => {
  for (const later of ['one', 'two']) {
    const { crew, stage, run, log } = theatre(), A = { id: 'A', model: {}, x: 0, z: 0, toString: () => 'A' };
    let task = 'one'; crew.task = () => task; crew.feet = { x: 0, z: 0 };
    stage.play('talk', async s => { s.picture(null, task, { talk: true }); await s.say(A, 'first'); await s.say(A, 'last'); }, { free: true });
    crew.feet.x = 25; stage.update(.05, crew.feet); assert.ok(crew.saying); await run(3); assert.deepEqual(log, ['A: first']);
    crew.feet.x = 1; task = later; assert.equal(!!stage.again(A), later === 'one'); await run(3); assert.deepEqual(log, later === 'one' ? ['A: first', 'A: last'] : ['A: first']);
  }
  /* Whoever walks beside him he never gets away from. */
  const { crew, stage, run, log } = theatre(), G = { id: 'G', model: {}, x: 0, z: 1, toString: () => 'G' }; crew.task = () => 'one'; crew.feet = { x: 0, z: 0 };
  stage.play('talk', async s => { s.picture(null, 'one', { talk: true }); for (const l of ['a', 'b', 'c']) await s.say(G, l); }, { free: true });
  for (let i = 0; i < 12; i++) { crew.feet.x += 5; G.x = crew.feet.x; stage.update(.05, crew.feet); await run(.3); } await run(3); assert.deepEqual(log, ['G: a', 'G: b', 'G: c']);
});

/* The same stage and course queue used by the frame watchers. Neither words nor
   lengths identify a task. Hold the first line for as many frames as we want. */
function conversation() {
  const t = theatre(), { crew, stage } = t, feet = crew.feet = { x: 0, z: 0 };
  const game = { mem: {}, keep() {}, scene: stage.play, panel() {}, goal(text) { game.card = text; },
    place: { task: () => 'same' }, hero: { freeze(on) { game.held = !!on; } } };
  crew.task = game.place.task;
  const [A, B] = ['A', 'B'].map(id => ({ id, model: {}, x: 0, z: 0, toString: () => id })), story = createStory(game, { A, B }, { camera() {}, point() {} });
  async function frames(n = 10, jump = false) {
    for (let i = 0; i < n; i++) {
      stage.update(.05, feet, jump && !i); stage.expire(); await t.turn();
      story.goal(.05, () => ({ text: 'next' }));
    }
  }
  async function read() { for (let i = 0; i < 10 && stage.playing; i++) { stage.next(); await frames(2); } assert.ok(!stage.playing); }
  return { ...t, story, game, feet, frames, read };
}

test('one E does the offered action even with an unfinished reply and no second to spare', async () => {
  for (const [verb, due] of [['Πάρε', false], ['Γράψε', false], ['Δείξε', false], ['Μίλα', true], ['Μίλα', false]]) {
    const { story, frames, stage, read, feet, log } = conversation();
    story.tell('A', ['old', 'rest']); await frames(2); feet.x = 25; await frames(); await read(); feet.x = 0;
    stage.use({ id: 'A', verb: () => verb, due: () => due, when: () => false, do: () => log.push('acted') });
    const talk = verb === 'Μίλα' && !due;
    if (!talk) assert.equal(log.at(-1), 'acted');
    await read(); assert.deepEqual(log, ['A: old', talk ? 'A: rest' : 'acted', ...talk ? ['acted'] : []]);
  }
});

test('the paper opens on the request, while the first line is still up', async () => {
  const { game, crew, frames } = conversation();
  let open = 0;
  const other = createStory(game, { A: 'A' }, { camera() {}, point() {}, createExam() {
    return { write: s => { open++; return s.wait(2); }, remove() {} };
  } });
  other.exam('A', { machine: {} }, { give: ['give', 'explain'] });
  await frames(2); assert.equal(open, 1); assert.ok(crew.saying && other.paper);
  await frames(2, true); assert.equal(open, 1); assert.ok(other.paper);
});

test('the new card waits for the last line or his departure', async () => {
  for (const leave of [true, false]) {
    const { story, frames, game, read, feet } = conversation();
    story.tell('A', ['first', 'second']); await frames(); assert.equal(game.card, null);
    if (leave) feet.x += 3; else await read();
    await frames(); assert.equal(game.card, 'next');
  }
});

test('the game clock and a pause cannot consume a line', async () => {
  const { story, frames, crew, turn, log, read } = conversation();
  story.tell('A', ['first', 'second']); await frames(500);
  await turn(); await turn(); assert.deepEqual(log, ['A: first']); assert.ok(crew.saying);
  await read(); assert.deepEqual(log, ['A: first', 'A: second']);
});

test('what he did not hear any more waits with each speaker, only while their account is true', async () => {
  for (const valid of [false, true]) {
    const { story, stage, feet, frames, read, log } = conversation(); let here = true;
    story.act(null, async () => {
      await story.tell('A', ['one', 'more'], { keep: () => here });
      await story.tell('B', ['two', 'three']);
    });
    await frames(2); feet.x = 25; await frames(); assert.ok(!story.doing, 'what he looked on at is over for him at once'); await read(); assert.deepEqual(log, ['A: one']);
    feet.x = 0; here = valid; stage.expire(); here = true;
    assert.equal(!!stage.again('A'), valid); await read(); assert.ok(stage.again('B')); await read();
    assert.deepEqual(log, ['A: one', ...valid ? ['A: more'] : [], 'B: two', 'B: three']);
    assert.ok(!stage.again('B'));
  }
});

test('a close shot can always be left by walking or jumping, and the words go on', async () => {
  for (const jump of [false, true]) {
    const { story, game, frames, feet, crew, read, log } = conversation();
    story.tell('A', ['first', 'last'], { shows: ['shot'] }); await frames();
    assert.ok(!game.held); assert.equal(story.shown, 'shot');
    feet.z = 2.99; await frames(); assert.ok(crew.saying && story.shown);
    if (!jump) feet.z = 3;
    await frames(4, jump); assert.ok(crew.saying && !story.shown); await read(); assert.deepEqual(log, ['A: first', 'A: last']);
  }
});

test('whoever has walked off is asked nothing, and the question is there again when he comes back', async () => {
  const { story, feet, stage, frames, log, answer: choose } = conversation();
  story.tell('A', 'one');
  const answer = story.ask('A', 'choose', ['yes', 'no']);
  feet.z = 6; await frames(); for (let i = 0; i < 2; i++) { stage.next(); await frames(4); }
  assert.ok(!stage.asking && !stage.playing); assert.equal(await answer, undefined);
  assert.deepEqual(log, ['A: one']);
  feet.z = 0;
  stage.use({ id: 'A', verb: 'Μίλα', do: () => log.push('start'), resume: () => story.ask('A', 'choose', ['yes', 'no']) });
  await frames(); if (!stage.asking) { stage.next(); await frames(); }
  assert.ok(stage.asking || log.at(-1) === 'start', log.join());
  if (stage.asking) await choose(1); await frames(); assert.ok(!stage.playing);
  /* Beside the one who asks he may walk about as he likes. */
  const near = conversation(); near.story.tell('A', 'one'); near.story.ask('A', 'choose', ['yes', 'no']); near.feet.z = 4; await near.frames(); for (let i = 0; i < 2; i++) { near.stage.next(); await near.frames(4); } assert.ok(near.stage.asking); await near.answer(0);
});

test('a fresh walking press drops the insert, and nothing drops the words', async () => {
  const { story, feet, stage, frames, crew } = conversation();
  story.tell('A', 'one', { shows: ['tower'] }); await frames();
  assert.equal(story.shown, 'tower');
  stage.walk(); feet.z = .2; await frames();
  assert.equal(story.shown, null); assert.ok(crew.saying);
  feet.z = 9; await frames(4, true); assert.ok(crew.saying);
});
