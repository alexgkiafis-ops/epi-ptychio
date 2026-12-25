/* The cable car (src/courses/k25/mountain/cable.js, cable-text.js), played in the real place and without a picture (test/kit/place.js): the real pigeon hangs weights and cabins, both machines read them, Μήτσος says
   what he sees, and the board of the ladder shows the word it is wrong on. The way as the script has it, every row of its tables, and whoever does things early, twice, in the middle or not at all, goes away and
   comes back. In the browser the same is played by tools/play/mountain/cable.mjs. */
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { enter } from './kit/place.js';

/* index.js finds its stations with Vite: here they are named one by one. The paper is a page of its own, with its own tests (mountain-papers.test.js): here it is written, or put away, at once. */
registerHooks({ load(url, context, next) {
  if (url.endsWith('/src/ui/answer.js')) return { format: 'module', source: 'export const createAnswer = (game, sheet) => globalThis.paper(sheet);', shortCircuit: true };
  const r = next(url, context); if (!url.endsWith('/k25/mountain/index.js')) return r;
  return { ...r, source: String(r.source).replace(/import\.meta\.glob\(\[(.*?)\], \{ eager: true \}\)/, (_, list) => `{ ${list.split(', ').map(f => `${f}: await import(${f})`).join(', ')} }`) };
} });
const { createPlace } = await import('../src/courses/k25/mountain/index.js'), { BOTH, GOALS, IDLE, LATER, ROPE, RULE } = await import('../src/courses/k25/mountain/lines.js'), { CARGO, LADDER, before, turn } = await import('../src/courses/k25/mountain/play.js');
const { MOST: LONG, SIGNS, add, back, due, fits, lanterns, may, next, signs, sketch } = await import('../src/courses/k25/mountain/cable-text.js'), { ROWS, rope: sees, stairs } = await import('../src/courses/k25/mountain/check.js');
const { accepts } = await import('../src/theory/automata.js'), pushdown = await import('../src/theory/pushdown.js');

const ANY = SIGNS[2], RIGHT = `${ANY}*a${ANY}${ANY}`, bare = m => ({ ...m, states: m.states.map(q => q.id) }), words = n => { let last = [''], all = ['']; for (let i = 0; i < n; i++) all.push(...last = last.flatMap(w => ['a', 'b'].map(l => w + l))); return all; };

/* ================ What there is to know without a picture ================ */
test('a lantern stands wherever the word may have led it, and one on the double circle means a cabin at the ladder', () => {
  for (const w of words(7)) { const at = lanterns(w); assert.equal(new Set(at).size, at.length); assert.ok(at.includes('q0')); assert.equal(at.includes('q3'), w.at(-3) === 'a', w); assert.equal(at.includes('q3'), accepts(bare(LADDER), w), w); }
  assert.deepEqual(lanterns(''), ['q0']); assert.deepEqual(lanterns('bbba').sort(), ['q0', 'q1']);
});

test('whoever follows the arrow over the shelves gets there, whatever hangs on the rope', () => {
  for (const even of [false, true]) for (const from of words(8)) {
    let w = from, n = 0; for (let to; (to = next(w, even)); n++) { assert.ok(n < 20, `${from}: goes round`); w = to === 'unhook' ? w.slice(0, -1) : w + (to === 'shelfB' ? 'b' : 'a'); assert.ok(w.length <= 8, `${from}: more than the rope holds`); }
    const { row, balance } = sees(w, false); assert.ok(balance && w, `${from} → ${w}`); if (even) assert.equal(row, 'ready', `${from} → ${w}`);
  }
  assert.equal(next('', false), 'shelfB'); assert.equal(next('bb', false), 'shelfA'); assert.equal(next('bbaa', true), 'unhook'); assert.equal(next('bbb', true), 'shelfA'); assert.equal(next('bbbaaa', true), null);
});

test('he writes signs and not letters, as many as the board holds, and the sign that blinks leads to the right answer', () => {
  assert.deepEqual(signs(RIGHT), [ANY, '*', 'a', ANY, ANY]); assert.equal(back(RIGHT), `${ANY}*a${ANY}`); assert.equal(back(''), '');
  let long = ''; for (let i = 0; i < 20; i++) long = add(long, ANY); assert.equal(signs(long).length, LONG); assert.equal(may(long, 'a'), false); assert.equal(add('a', '('), 'a'); assert.equal(fits(`${long}${ANY}`), long); assert.equal(fits(undefined), ''); assert.equal(fits('a + b*'), 'ab*');
  for (const from of ['', 'a', `${ANY}a`, `${ANY}*a${ANY}*`, `${RIGHT}b`, long]) { let t = from; for (let i = 0; due(t) !== 'send'; i++) { assert.ok(i < 20, from); t = due(t) === 'back' ? back(t) : add(t, due(t)); } assert.equal(stairs(t).ok, true); }
});

test('the word he is wrong on is a drawing of what would hang there: its last letter at 1, and the ladder at 3', () => {
  for (const word of [null, '', 'a', 'aa', 'aab', 'aaaa', 'babaab']) {
    const { w, h, shapes, letters } = sketch(word), at = k => letters.find(l => l.text === String(k)).x, things = letters.filter(l => /^[ab?…]$/.test(l.text));
    for (const [x, y] of [...shapes.flatMap(s => s.d), ...letters.map(l => [l.x, l.y])]) assert.ok(x >= 0 && x <= w && y >= 0 && y <= h, `${word}: ${x}, ${y}`);
    assert.ok(at(1) > at(2) && at(2) > at(3)); assert.equal(things.map(l => l.text).join(''), word ?? '…a??'); if (word) assert.equal(things.at(-1).x, at(1)); if (word?.length > 2) assert.equal(things.at(-3).x, at(3)); if (word === null) assert.equal(things[1].x, at(3), 'what is asked for: a cabin at the ladder');
  }
});

/* ================ The three stations ================ */
const asked = {}, paper = { done: true }, sheets = [];
globalThis.paper = sheet => { sheets.push(sheet.id); return { goal: null, remove() {}, async write() { return { done: paper.done, wrong: [], kept: {} }; } }; };
const place = { createPlace(game) {
  const { travel } = game; Object.assign(game, { won: (skills, o) => asked.won.push([skills, o]), lost: (skills, o) => asked.lost.push([skills, o]), panel: e => { asked.panel = e; }, keys: k => { asked.keys = k; }, sound: s => { asked.sounds.push(s); }, travel });
  return createPlace(game);
} };
const clean = () => { Object.assign(asked, { won: [], lost: [], panel: null, keys: null, sounds: [] }); paper.done = true; sheets.length = 0; }; clean();
const warn = console.warn; console.warn = (...a) => { if (!/A goat of|where something solid is/.test(a[0])) warn(...a); };
const g = await enter(place, { name: 'k25/mountain', mem: before('rope', 1) }), { probe, hero: h } = g, { room, P, WHO, things } = probe, R = probe.S.rope.probe, B = probe.S.rule.probe, C = things.cargo, D = things.stairs;

const said = () => g.said.map(l => l[1]), last = n => said().slice(-n), row = () => room.rope.row;
/** He comes in with this memory. Twice, because where he comes in follows from the memory he had before. */
async function begins(mem, at = null) { for (let i = 0; i < 2; i++) { g.leave(); clean(); await g.back({ from: 'k25', mem: structuredClone(mem) }); } if (at) { g.stand(at.x, at.z, at.yaw, at.y); const { x, y, z } = P.granny[at === P.rule ? 'rule' : 'deck']; WHO.granny.place(x, z, 0, y); } await g.run(.3); }
/** He goes away and comes back. What is remembered went through a file. */
async function again() { const mem = JSON.parse(JSON.stringify(g.mem)); g.leave(); await g.run(.5); await g.back({ from: 'k25', mem }); await g.run(.2); }
const SPOT = { b: ['shelf-b', 'shelfB'], a: ['shelf-a', 'shelfA'], '-': ['unhook', 'unhook'] };
/** At the handle he presses E. '-': the lever. walks: he goes there on his own feet. */
async function hangs(what, { wait = true, walks = false } = {}) { for (const c of what) { const [id, at] = SPOT[c], p = P[at]; if (Math.hypot(h.x - p.x, h.z - p.z - .75) > .3) if (walks) await g.go(p.x, p.z + .75, { near: .2, secs: 8 }); else g.stand(p.x, p.z + .75, Math.PI, P.stand.y); g.face(p); await g.run(.07); assert.equal(g.offered(), id, `${what}: ${row()}`); await g.act(); } if (wait) await g.until(() => R.still, 12); }
/** Until nothing is said, shown or on its way any more. */
async function settles() { for (let i = 0; i < 90; i++) { await g.read(); if (!probe.busy && !probe.talking && R.still) return; await g.run(.2); } assert.fail(`still busy: ${last(2).join(' | ')}`); }
/** Both machines, the lamps and the memory say what hangs there. */
function agree(what = row()) {
  assert.equal(R.read, what); assert.equal(C.fed.word, what); assert.equal(C.fed.yes, pushdown.accepts(bare(CARGO), what), what); if (g.mem.lamp) assert.deepEqual([...D.lights].sort(), lanterns(what).sort(), what); else assert.deepEqual(D.lights, []);
  const lit = Object.fromEntries(['balance', 'stairs'].map(n => [n, lamp[n]])), is = sees(what, !!g.mem.lamp); assert.deepEqual(lit, { balance: is.balance, stairs: is.stairs }, `the lamps for ${what || 'ε'}`);
}
const lamp = {}, { lamp: turns } = room; room.lamp = (name, on) => { lamp[name] = !!on; return turns(name, on); };
const writes = async text => { for (const s of signs(text)) B.type(s); await g.run(.05); }, wipes = () => { while (B.text) B.erase(); }, sits = async () => { await g.go(P.rule.x, P.rule.z, { near: .4 }); await settles(); if (!B.writing) { await g.act(); await g.run(.6); } assert.equal(B.writing, true, 'he writes'); };
const goal = () => g.goal.text;

test('he hangs first and is told afterwards: from the stairs to the dusty drawing', async () => {
  await begins(before('rope'), P.stairs2Top); await g.run(2.2); assert.equal(goal(), GOALS.rope.talk.text); assert.ok(g.goal.at && Math.hypot(g.goal.at.x - WHO.mitsos.x, g.goal.at.z - WHO.mitsos.z) < 1);
  await g.go(WHO.mitsos.x - .6, WHO.mitsos.z + 2, { near: 1 }); await settles(); assert.deepEqual(last(4), ROPE.hello); assert.equal(g.mem.mitsos, 1);
  await g.run(2.2); assert.equal(goal(), GOALS.rope.hang.text); assert.ok(Math.hypot(g.goal.at.x - P.shelfB.x, g.goal.at.z - P.shelfB.z) < .1, 'the arrow stands over the weights');
  await hangs('b', { walks: true }); agree('b'); assert.equal(g.mem.row.text, 'b'); await g.run(2.6); assert.equal(last(1)[0], ROPE.sees.weights); await settles(); await hangs('b'); await g.run(3); assert.equal(said().filter(t => t === ROPE.sees.weights).length, 1, 'not the same thing twice in a row');
  await hangs('aa'); agree('bbaa'); assert.equal(g.mem.even, true); await g.run(2.6); assert.equal(last(1)[0], ROPE.sees.weightAtLadder); await settles(); await g.run(2.2); assert.equal(goal(), GOALS.rope.ladder.text);
  await hangs('--baaa', { walks: true }); agree('bbbaaa'); await g.run(.4); assert.equal(last(1)[0], ROPE.sees.ready, 'at once, he need not stand still'); await settles(); assert.deepEqual(last(3), [ROPE.sees.ready, ...ROPE.why]); assert.equal(g.mem.mitsos, 2); assert.equal(probe.station, 'rule'); assert.equal(room.rope.open, false);
});

test('Μήτσος has a word for whatever hangs there, and it is that of the script', async () => {
  await begins(before('rope', 1), P.stand); const heard = new Set();
  for (const w of words(5).filter(w => w.length > 2 || /^(b?a?|bb|aa)$/.test(w))) { const { row: r } = sees(w, false); if (r === 'ready' || heard.has(r)) continue; heard.add(r); await begins({ ...before('rope', 1), row: { n: 1, text: w } }, P.stand); agree(w); probe.S.rope.talk.mitsos(); await settles(); assert.ok(said().includes(w ? ROPE.sees[r] : ROPE.again), `${w}: ${said()}`); }
  assert.deepEqual([...heard].sort(), ROWS.rope.filter(r => !['ready', 'both'].includes(r)).sort());
});

test('grandma helps when it has balanced twice and nobody could get in, and then once more', async () => {
  await begins({ ...before('rope', 1), row: { n: 1, text: 'b' } }, P.stand);
  await hangs('a'); await g.run(2.6); await settles(); assert.equal(last(1)[0], ROPE.sees.short); await hangs('-ba'); await hangs('a'); await g.run(2.6); await settles(); assert.deepEqual(last(2), [ROPE.sees.weightAtLadder, ROPE.help[0]]);
  await hangs('a'); await g.run(2.6); await settles(); assert.equal(last(1)[0], ROPE.sees.onlyLadder); await hangs('-'); await g.run(2.6); await settles(); assert.deepEqual(last(2), [ROPE.sees.weightAtLadder, ROPE.help[1]]);
});

test('eight hang there, and for the ninth it is full', async () => {
  await begins(before('rope', 1), P.stand); await hangs('bbbbbbb', { wait: false }); await settles(); await hangs('b'); assert.equal(row(), 'b'.repeat(8)); agree(); await settles(); await hangs('b'); await g.run(.2); assert.equal(row(), 'b'.repeat(8)); await settles(); assert.equal(last(1)[0], ROPE.full);
  await g.run(2.2); assert.ok(Math.hypot(g.goal.at.x - P.unhook.x, g.goal.at.z - P.unhook.z) < .1, 'and the arrow says which lever'); await hangs('----'); agree('bbbb');
});

test('whoever goes to the shelves first is called, and hangs nothing before he knows what it is', async () => {
  await begins(before('rope'), P.stand); assert.equal(g.mem.mitsos, undefined); g.face(P.shelfB); await g.go(P.shelfB.x, P.shelfB.z + .75, { near: .2 }); g.face(P.shelfB); await g.run(.1); assert.equal(g.offered(), 'shelf-b'); await g.act(); await g.run(.3);
  assert.equal(row(), ''); assert.equal(last(1)[0], ROPE.hello[0]); assert.ok(probe.shown, 'and one sees who calls'); await g.act(); await settles(); assert.equal(g.mem.mitsos, 1); assert.equal(said().filter(t => t === ROPE.hello[0]).length, 1);
});

test('he presses as fast as he can: everything he has hung is read, one letter after the other', async () => {
  await begins(before('rope', 1), P.stand); await hangs('bbb', { wait: false }); await hangs('aa', { wait: false }); assert.equal(row(), 'bbbaa'); await g.until(() => R.still, 12); agree('bbbaa');
  await hangs('--', { wait: false }); await hangs('a', { wait: false }); await g.until(() => R.still, 12); agree('bbba');
});

const WRONG = { last: `${ANY}*a`, second: `${ANY}*a${ANY}`, fourth: `${ANY}*a${ANY}${ANY}${ANY}`, anywhere: `${ANY}*a${ANY}*`, fromStart: `${ANY}${ANY}a${ANY}*`, three: `a${ANY}${ANY}`, otherShort: `${ANY}*`, otherWeight: `${ANY}*${ANY}${ANY}${ANY}`, otherMissing: `${ANY}*aa${ANY}` };
test('every wrong expression hangs its word on the rope, Μήτσος says what is wrong with it, and then what he had hung is back', async () => {
  for (const r of ROWS.stairs) assert.ok(r in WRONG || r === 'blank' || r === 'unread', r);
  await begins(before('rule'), P.rule); await sits(); assert.deepEqual(said().slice(-3), RULE.hello); let n = 0;
  for (const [name, text] of Object.entries(WRONG)) if (ROWS.stairs.includes(name)) {
    const { row: r, word } = stairs(text); assert.equal(r, name, text); wipes(); await writes(text); assert.equal(B.text, text); assert.equal(g.mem.stairs.text, text); B.send(); n++;
    await g.until(() => last(1)[0] === [RULE.wrong[name]].flat()[0], 6); await g.until(() => row() === word && R.read === word, 4); assert.equal(row(), word, name); assert.equal(B.fault, word); assert.ok(probe.shown, 'one sees the three places'); assert.equal(lamp.balance, sees(word, false).balance); assert.equal(lamp.stairs, false);
    await settles(); assert.equal(row(), 'bbbaaa'); agree(); assert.equal(g.mem.row.text, 'bbbaaa'); assert.equal(B.fault, word, 'the board still shows it'); assert.equal(B.writing, true);
    const say = [RULE.wrong[name]].flat(), help = n === 1 ? [] : [RULE.help[n === 2 ? 'second' : 'third']]; assert.deepEqual(last(say.length + help.length), [...say, ...help]);
  }
  assert.equal(asked.lost.length, n); assert.equal(g.mem.fails.ladder, n); wipes(); assert.equal(B.fault, null);
});

test('nothing on the board, or a star before anything else, is no mistake that counts', async () => {
  await begins(before('rule'), P.rule); await sits(); B.send(); await settles(); assert.equal(last(1)[0], RULE.wrong.blank); await writes('*a'); B.send(); await settles(); assert.equal(last(1)[0], RULE.wrong.unread); assert.equal(g.mem.fails, undefined); assert.equal(row(), 'bbbaaa'); assert.equal(B.writing, true);
});

test('the right expression: the dust flies away, everything is taken down, and he hangs it again until both lamps burn', async () => {
  await begins(before('rule'), P.rule); await sits(); await writes(RIGHT); B.send(); await g.run(.3); assert.equal(g.mem.lamp, true); assert.equal(g.mem.row.text, ''); await g.until(() => g.goal, 6); assert.equal(goal(), GOALS.rule.write.text, 'and nothing new is asked of him while he looks on');
  await settles(); assert.deepEqual(last(3), RULE.done.map(l => l[1])); assert.equal(row(), ''); agree(''); assert.equal(probe.station, 'both'); assert.deepEqual(asked.won, [[['regex-write'], { spot: 'ladder', hard: 2 }]]); assert.equal(asked.keys, null); assert.equal(asked.panel, null);
  await g.go(P.stand.x, P.stand.z, { near: .4 }); await hangs('bbb'); await hangs('a'); await g.run(.4); assert.equal(last(1)[0], BOTH.two[0]); await settles(); assert.equal(g.mem.two, true); agree('bbba'); await hangs('a'); agree('bbbaa'); assert.equal(room.rope.open, false);
  await hangs('a'); await g.run(.8); assert.equal(last(1)[0], ROPE.sees.both); await settles(); assert.deepEqual(last(4), [ROPE.sees.both, ...BOTH.done]); assert.equal(said().filter(t => t === BOTH.two[0]).length, 1); assert.equal(g.mem.both, true); assert.equal(room.rope.open, true); await g.run(2.2); assert.equal(goal(), GOALS.both.paper.text);
  const e = WHO.eleftheria; await g.go(e.x + 1, e.z + .4, { near: .5 }); g.face(e); await g.run(1.1); probe.S.both.talk.eleftheria(); await settles(); assert.deepEqual(sheets, ['june-2b']); assert.equal(last(1)[0], BOTH.written); assert.equal(g.mem.sheets.eleftheria, true); assert.equal(probe.station, 'leave');
});

test('her paper holds nobody: put away it stays with her, and the cabin takes him all the same', async () => {
  await begins(before('both', 1), P.stand); paper.done = false; probe.S.both.talk.eleftheria(); await settles(); assert.equal(last(1)[0], LATER); assert.equal(probe.station, 'leave'); assert.ok(!g.mem.sheets?.eleftheria);
  paper.done = true; probe.S.both.talk.eleftheria(); await settles(); assert.equal(g.mem.sheets.eleftheria, true);
});

test('whoever helps himself with both machines is told the way when he does not find it', async () => {
  await begins({ ...before('both'), two: true, row: { n: 9, text: 'b' } }, P.stand); await hangs('a'); await g.run(2.6); await settles(); assert.equal(last(1)[0], ROPE.sees.short); await hangs('-ba'); await hangs('a'); await g.run(2.6); await settles(); assert.deepEqual(last(2), [ROPE.sees.weightAtLadder, BOTH.help]);
  await hangs('a'); await g.run(2.6); await settles(); assert.equal(last(1)[0], ROPE.sees.onlyLadder); assert.equal(lamp.stairs, true, 'and the lamp of the ladder burns all the same');
});

test('whoever leaves in the middle of anything finds it as he left it, and nothing is lost or stuck', async () => {
  /* while something is on its way */
  await begins(before('rope', 1), P.stand); await hangs('bbb', { wait: false }); await g.run(.2); await again(); assert.equal(row(), 'bbb'); agree(); await g.run(1); await hangs('aa'); agree('bbbaa');
  /* in the middle of what Μήτσος has to say to it */
  await hangs('a'); await g.run(.6); assert.equal(last(1)[0], ROPE.sees.ready); await again(); assert.equal(g.mem.mitsos, 1); await g.run(1); assert.equal(last(1)[0], ROPE.sees.ready, 'he hears it again'); await settles(); assert.equal(g.mem.mitsos, 2);
  /* half an expression, and one that is just being read */
  await sits(); await writes(`${ANY}*a`); await again(); assert.equal(B.text, `${ANY}*a`); assert.equal(B.writing, false); await sits(); B.send(); await g.run(1.6); await again(); assert.equal(row(), 'bbbaaa'); agree(); assert.equal(g.mem.fails.ladder, 1); assert.equal(B.sending, false);
  /* while the dust flies, and while everything is taken down */
  await sits(); await writes(ANY + ANY); B.send(); await g.run(1); await again(); assert.equal(probe.station, 'both'); assert.equal(row(), ''); agree(''); await g.run(1); assert.equal(goal(), GOALS.both.hang.text);
  await begins(before('rule'), P.rule); await sits(); await writes(RIGHT); B.send(); await g.until(() => row().length === 4, 12); await again(); assert.equal(row(), ''); agree('');
  /* both lamps burn, and he goes before anybody has said so */
  await hangs('bbbaaa'); await settles(); if (!g.mem.both) { await begins({ ...before('both'), two: true, row: { n: 9, text: 'bbbaaa' } }, P.stand); await g.run(1.2); } await settles(); assert.equal(g.mem.both, true); await again(); assert.equal(room.rope.open, true); agree('bbbaaa'); assert.equal(lamp.stairs, true);
});

test('whoever walks away from the board, or begins it anew, is let go', async () => {
  await begins(before('rule'), P.rule); await sits(); await writes(`${ANY}a`); const { KeyW, KeyA, KeyE } = asked.keys; assert.equal(typeof KeyA, 'function'); KeyA(); assert.equal(B.text, `${ANY}aa`); assert.equal(KeyW(), false); assert.equal(B.writing, false); assert.equal(asked.keys, null); assert.equal(asked.panel, null); assert.equal(typeof KeyE, 'function');
  assert.equal(g.place.begun().name.length > 0, true); g.place.restart(); assert.equal(B.text, ''); assert.equal(g.mem.stairs.text, ''); assert.equal(g.place.begun(), null); assert.equal(g.mem.mitsos, 2);
  await begins({ ...before('rope', 1), row: { n: 1, text: 'bab' } }, P.stand); g.place.restart(); assert.equal(row(), ''); agree(''); await hangs('b'); agree('b');
});

test('there is a goal at every moment, and whoever goes down the stairs again is led back up', async () => {
  for (const s of ['rope', 'rule', 'both']) for (let n = 0; n < 3; n++) { const mem = before(s, n); if (turn(mem) !== s) continue; await begins(mem, P.stairs2Foot); await g.run(.2); assert.ok(g.goal?.text && g.goal.want && g.goal.why, `${s} ${n}`); }
  await begins(before('rope', 1), P.stairsFoot); const ways = []; for (const p of [P.stairsFoot, P.stairsTop, P.stairs2Foot]) { g.stand(p.x, p.z, p.yaw, p.y); await g.run(2.4); ways.push([g.goal.at.x, g.goal.at.z]); } assert.deepEqual(ways, [P.stairsTop, P.stairs2Foot, P.stairs2Top].map(p => [p.x, p.z]));
  assert.ok(IDLE.rule && IDLE.both && IDLE.hang);
});
