/* What stands on the ground of the Βουνό (src/courses/k25/land): a stack machine that is walked, and the board of the crane with its rules. No picture. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPlan } from '../src/courses/k25/land/plan.js';
import { MOST, capital, createRules, spell } from '../src/courses/k25/land/rules.js';
import { cellplan, createStackHands, key } from '../src/courses/k25/land/stackhands.js';
import { differ, parse } from '../src/theory/grammar.js';
import { accepts } from '../src/theory/pushdown.js';

const HOIST = { alphabet: ['a', 'b'], stack: ['a'], start: 'q_0', finals: ['q_0', 'q_1'], face: Math.PI, states: [{ id: 'q_0', x: 0, y: 0, loop: 0 }, { id: 'q_1', x: 6.5, y: 0, loop: 0 }], moves: [['q_0', 'a', '', 'q_0', 'a'], ['q_0', 'b', 'a', 'q_1', ''], ['q_1', 'b', 'a', 'q_1', '']] };
/** Somebody who walks over the plates of these arrows, one after the other, always as far as the disc. */
function stand(m) {
  const log = [], plan = createPlan({ ...m, alphabet: m.moves.map((_, i) => key(i)), miss: [], post: null }), plates = cellplan(plan, m.moves, { w: 1.5, h: .66 });
  const hands = createStackHands(m, { plan, tread: plates.tread, on: Object.fromEntries(['ready', 'press', 'back', 'step', 'end', 'wrong', 'stuck', 'stack', 'cell', 'write', 'laid'].map(k => [k, (...a) => log.push([k, ...a])])) });
  const disc = id => { const q = plan.state(id), w = plan.world(q.x, q.y); hands.feel(w.x, w.z); }, plate = i => { const p = plates.at(i), w = plan.world(p.x, p.y); hands.feel(w.x, w.z); };
  return { hands, log, plan, plates, disc, plate, go(...list) { for (const i of list) { plate(i); disc(m.moves[i][3]); } }, last: k => log.findLast(e => e[0] === k)?.[1], names: () => log.map(e => e[0]) };
}

test('aabb is walked: two weights in, two out, ΝΑΙ', () => {
  const s = stand(HOIST);
  s.hands.walk('aabb'); s.disc('q_0'); assert.equal(s.names().at(-1), 'ready');
  s.go(0, 0); assert.deepEqual(s.hands.reading.stack, ['a', 'a']); assert.equal(s.hands.reading.letter, 'b');
  s.go(1, 2);
  assert.deepEqual(s.last('end'), { word: 'aabb', left: '', at: 'q_1', stack: [], final: true, empty: true, yes: true });
});

test('aab ends on a double ring with a weight left, abb finds no weight to take', () => {
  const s = stand(HOIST);
  s.hands.walk('aab'); s.disc('q_0'); s.go(0, 0, 1);
  assert.deepEqual(s.last('end'), { word: 'aab', left: '', at: 'q_1', stack: ['a'], final: true, empty: false, yes: false });
  s.hands.walk('abb'); s.disc('q_0'); s.go(0, 1); s.plate(2); s.plate(2);
  const w = s.log.filter(e => e[0] === 'wrong'); assert.equal(w.length, 1); assert.equal(w[0][1].kind, 'stack'); assert.equal(w[0][1].top, null); assert.equal(w[0][1].arrow.i, 2);
  assert.deepEqual(s.last('stuck').left, 'b'); assert.equal(s.hands.reading.over, false);
  assert.deepEqual(s.hands.end(), { word: 'abb', left: 'b', at: 'q_1', stack: [], final: true, empty: true, yes: false });
});

test('going back takes the weight out again, and other plates only say so', () => {
  const s = stand(HOIST);
  s.hands.walk('ab'); s.disc('q_0');
  s.plate(1); assert.equal(s.last('wrong').kind, 'letter'); s.disc('q_0');
  s.go(0); s.plate(1); assert.deepEqual(s.hands.reading.stack, []); s.disc('q_0'); assert.equal(s.names().at(-1), 'back'); assert.deepEqual(s.hands.reading.stack, ['a']);
  s.plate(2); assert.equal(s.last('wrong').kind, 'away'); s.disc('q_0'); s.go(1); assert.equal(s.last('end').yes, true);
});

test('the empty word is over at once', () => { const s = stand(HOIST); s.hands.walk(''); s.disc('q_0'); assert.equal(s.last('end').yes, true); });

test('arrows with ε: the machine of j = i + k says what the theory says', () => {
  const q = ['q_0', 'q_1', 'q_2', 'q_3'], M = { alphabet: ['a', 'b', 'c'], stack: ['a', 'b'], start: 'q_0', finals: q, face: Math.PI, states: q.map((id, i) => ({ id, x: i * 6.5, y: 0, loop: 0 })), moves: [['q_0', 'a', '', 'q_0', 'a'], ['q_0', '', '', 'q_1', ''], ['q_1', 'b', 'a', 'q_1', ''], ['q_1', '', '', 'q_2', ''], ['q_2', 'b', '', 'q_2', 'b'], ['q_2', '', '', 'q_3', ''], ['q_3', 'c', 'b', 'q_3', '']] };
  const s = stand(M);
  s.hands.walk('abbc'); s.disc('q_0'); s.go(0, 1, 2, 3, 4, 5, 6);
  assert.equal(s.last('end').yes, true); assert.equal(accepts(s.hands.machine, 'abbc'), true); assert.equal(accepts(s.hands.machine, 'abc'), false);
});

test('cells that the player writes, as text and back', () => {
  const M = { ...HOIST, moves: [HOIST.moves[0], HOIST.moves[1], ['q_1', null, null, 'q_1', null]] }, s = stand(M);
  assert.equal(accepts(s.hands.machine, 'aabb'), false);
  s.hands.walk('aabb'); s.disc('q_0'); s.go(0, 0, 1); s.plate(2); assert.equal(s.last('wrong').kind, 'unwritten');
  assert.equal(s.hands.write(0), false); assert.equal(s.hands.write(2), true);
  assert.deepEqual(s.hands.signs(0), ['a', 'b', 'ε']); assert.deepEqual(s.hands.signs(1), ['a', 'ε']);
  s.hands.choose('b'); s.hands.choose('a'); assert.equal(s.hands.choose('b'), false); s.hands.choose('ε');
  assert.deepEqual(s.last('write'), { i: 2, cells: ['b', 'a', ''] }); assert.equal(s.hands.pen, null); assert.equal(accepts(s.hands.machine, 'aabb'), true);
  const t = s.hands.text(); s.hands.clear(); assert.equal(accepts(s.hands.machine, 'aabb'), false); s.hands.load(t); assert.deepEqual(s.hands.cells(2), ['b', 'a', '']);
  for (const bad of ['', '{', 'null', '[[2,["z","a",""]]]', '[[0,["b","a","a"]]]']) s.hands.load(bad);
  assert.deepEqual(s.hands.cells(0), ['a', '', 'a']);
});

test('two plates of one arrow do not lie on each other, nor on a disc', () => {
  const M = { ...HOIST, stack: ['a', 'b'], moves: [['q_0', 'a', '', 'q_0', 'a'], ['q_0', 'b', '', 'q_0', 'b'], ['q_0', '', '', 'q_1', ''], ['q_1', 'a', 'a', 'q_1', ''], ['q_1', 'b', 'b', 'q_1', '']] }, s = stand(M), at = M.moves.map((_, i) => s.plates.at(i));
  assert.ok(Math.abs(at[0].y - at[1].y) >= .66); assert.equal(at[0].x, at[1].x);
  for (const p of at) for (const q of M.states) assert.ok(Math.hypot(Math.max(0, Math.abs(p.x - s.plan.state(q.id).x) - .75), Math.max(0, Math.abs(p.y - s.plan.state(q.id).y) - .33)) > 1.65, JSON.stringify(p));
});

test('six metres apart, as the hoist has it, the plate still lies beside the disc', () => {
  const s = stand({ ...HOIST, states: [HOIST.states[0], { ...HOIST.states[1], x: 6 }] }), p = s.plates.at(1);
  assert.ok(p.x - .75 > 1.6 && p.x < 3, JSON.stringify(p));
  s.hands.walk('ab'); s.disc('q_0'); s.go(0, 1); assert.equal(s.last('end').yes, true);
});

/* ---------- The board of the crane ---------- */
const line = (left, body, open = false) => ({ left, body: body === null ? null : body === 'ε' ? [] : [...body], open });
const PAIRS = { letters: ['a', 'b', 'S', 'ε'], lines: [line('S', null, true), line('S', null, true)] };
const MIDDLE = { letters: ['a', 'b', 'd', 'S', 'D', 'ε'], lines: [line('S', 'aSb'), line('S', 'ε', true), line('D', null, true), line('D', null, true)] };
const PIECES = { letters: ['a', 'b', 'c', 'S', 'X', 'Y', 'ε'], lines: [line('S', null, true), line('X', 'aXb'), line('X', 'D'), line('D', 'dD'), line('D', 'ε'), line('Y', null, true), line('Y', null, true)] };
/** A board, whatever it says, and somebody who types a whole line: '.' takes the last sign back, '/' is done with the line. */
function sit(first) {
  const said = [], r = createRules({ on: { write: e => said.push(e) } });
  if (first) r.set(first);
  return { r, said, type(signs) { for (const s of signs) assert.ok(s === '.' ? r.unsign() : s === '/' ? r.finish() : r.sign(s), `«${s}» of «${signs}», after ${r.text()}`); } };
}

test('the first board: he writes both rules, line after line, and the pen is put down', () => {
  const { r, said, type } = sit(PAIRS);
  assert.equal(r.text(), 'S →\nS →'); assert.equal(r.missing, 2); assert.equal(r.pen, null); assert.equal(r.sign('a'), false, 'nobody writes without the pen');
  assert.equal(r.write(), true); assert.deepEqual([r.pen, r.cell, r.whole], [0, 0, false]); assert.equal(r.finish(), false, 'an empty line is not finished');
  type('aSb'); assert.deepEqual([r.pen, r.cell, r.whole, r.missing], [0, 3, true, 1]); assert.deepEqual(said, [], 'he is still at it');
  type('/'); assert.deepEqual(said, [{ line: 0, body: ['a', 'S', 'b'], was: null }]); assert.deepEqual([r.pen, r.cell], [1, 0]);
  type('ε/'); assert.deepEqual(said.at(-1), { line: 1, body: [], was: null }); assert.equal(r.pen, null); assert.equal(r.missing, 0);
  assert.deepEqual(r.rules(), [{ sign: 'S', body: ['a', 'S', 'b'] }, { sign: 'S', body: [] }]);
  assert.equal(differ(parse(r.text()), parse('S → aSb | ε'), 9), null, 'and the theory reads it as he means it');
});

test('ε stands alone: the next sign takes its place, and after a sign there is none', () => {
  const { r, type } = sit(PAIRS);
  r.write(); type('ε'); assert.equal(r.text(), 'S → ε\nS →'); assert.deepEqual([r.cell, r.whole], [0, true]); assert.equal(r.can('ε'), false);
  type('a'); assert.equal(r.text(), 'S → a\nS →'); assert.equal(r.can('ε'), false); type('.'); assert.equal(r.can('ε'), true); assert.equal(r.unsign(), false); type('ε.'); assert.equal(r.text(), 'S →\nS →');
});

test('no more signs than a line has room for, and none that has no button', () => {
  const { r } = sit(PAIRS); r.write();
  for (let i = 0; i < 20; i++) r.sign('aSb'[i % 3]);
  assert.equal(r.cell, MOST); assert.equal(r.can('a'), false); assert.equal(r.sign('D'), false); assert.equal(r.unsign(), true); assert.equal(r.can('a'), true);
});

test('a line that was written is written anew, and only a line that is another now is told', () => {
  const { r, said, type } = sit(MIDDLE);
  assert.equal(r.missing, 2); assert.equal(r.write(0), false, 'the first line is not open'); assert.equal(r.write(1), true); assert.equal(r.cell, 0);
  type('D'); assert.equal(r.text(), 'S → aSb\nS → D\nD →\nD →'); type('/'); assert.deepEqual(said, [{ line: 1, body: ['D'], was: [] }]); assert.equal(r.pen, 2);
  r.write(1); type('.D'); r.write(null); assert.equal(said.length, 1); assert.equal(r.pen, null);
  assert.equal(r.write(), true); assert.equal(r.pen, 2, 'and then the first that is empty');
});

test('from line to line, over those that are shut', () => {
  const { r, type } = sit(PIECES);
  r.write(); assert.equal(r.pen, 0); assert.equal(r.other(1), true); assert.equal(r.pen, 5); r.other(1); assert.equal(r.pen, 6); r.other(1); assert.equal(r.pen, 0); r.other(-1); assert.equal(r.pen, 6);
  type('bYc/'); assert.equal(r.pen, 0, 'round to the top, where one is still empty'); type('XY/'); assert.equal(r.pen, 5); type('ε/'); assert.equal(r.pen, null); assert.equal(r.other(1), false);
  assert.equal(differ(parse(r.text()), parse('S → XY\nX → aXb | D\nD → dD | ε\nY → bYc | ε'), 7), null);
  const one = sit({ ...PAIRS, lines: [line('S', null, true), line('S', 'ε')] }).r; one.write(); assert.equal(one.other(1), false); assert.equal(one.pen, 0);
});

test('the line that is to blame comes first, and is not to blame any more once he changes it', () => {
  const { r, type } = sit(PAIRS); r.write(); type('aS/ε/');
  r.blamed = 1; assert.equal(r.next(), 1); r.write(); assert.equal(r.pen, 1); assert.equal(r.blamed, 1); type('.'); assert.equal(r.blamed, null);
  type('ε/'); r.hinted = 0; assert.equal(r.next(), 0); r.write(); assert.equal(r.pen, 0); type('b/'); assert.equal(r.hinted, null, 'he has done what was asked');
  r.blamed = 0; r.set(PAIRS); assert.equal(r.blamed, null);
});

test('nobody writes while the crane works', () => {
  const { r, said, type } = sit(PAIRS); r.write(); type('a');
  r.lock(); assert.equal(r.pen, null); assert.deepEqual(said, [{ line: 0, body: ['a'], was: null }], 'what he had written stands'); assert.equal(r.write(), false); assert.equal(r.write(1), false); assert.equal(r.opens, 0); assert.equal(r.next(), null);
  r.lock(false); assert.equal(r.write(), true); assert.equal(r.pen, 1);
});

test('S becomes X in every line, one after the other, as one reads', () => {
  const { r } = sit(MIDDLE); r.load('S → aSb\nS → D\nD → dD\nD → ε');
  const at = r.places('S'); assert.deepEqual(at, [{ line: 0, at: -1 }, { line: 0, at: 1 }, { line: 1, at: -1 }]);
  r.change(at[0], 'X'); assert.equal(r.text(), 'X → aSb\nS → D\nD → dD\nD → ε'); r.change(at[1], 'X'); r.change(at[2], 'X');
  assert.equal(r.text(), 'X → aXb\nX → D\nD → dD\nD → ε'); assert.deepEqual(r.places('S'), []);
  r.set(PIECES); assert.equal(r.text(), 'S →\nX → aXb\nX → D\nD → dD\nD → ε\nY →\nY →');
});

test('as one text for the memory, and back', () => {
  const { r, type } = sit(PIECES); r.write(); type('XY/bYc/ε/');
  const t = r.text(); assert.equal(t, 'S → XY\nX → aXb\nX → D\nD → dD\nD → ε\nY → bYc\nY → ε');
  r.set(PIECES); assert.equal(r.missing, 3); r.load(t); assert.equal(r.text(), t);
  r.set(PIECES); r.load('Y →\nY → bcY'); assert.equal(r.text(), 'S →\nX → aXb\nX → D\nD → dD\nD → ε\nY →\nY → bcY', 'each line takes the next one with its own sign, an empty one too');
  for (const bad of [undefined, null, '', '→', 'S', 'S → S → S', 'S → a🙂', 'S → aεb', `S → ${'a'.repeat(MOST + 1)}`, 'Q → a']) { r.set(PIECES); r.load(bad); assert.equal(r.text(), 'S →\nX → aXb\nX → D\nD → dD\nD → ε\nY →\nY →', String(bad)); }
});

test('whoever listens may set another board, or lead him elsewhere, while the pen leaves its line', () => {
  const r = createRules({ on: { write: e => { if (e.line === 0) r.set(MIDDLE); } } }); r.set(PAIRS); r.write(); r.sign('a'); r.finish();
  assert.equal(r.text(), spell(MIDDLE.lines[0]) + '\nS → ε\nD →\nD →'); assert.ok(r.pen === null || r.lines[r.pen].open);
  const q = createRules({ on: { write: e => { if (e.line === 0) q.lock(); } } }); q.set(PAIRS); q.write(); q.sign('a'); q.finish(); assert.equal(q.pen, null); assert.equal(q.missing, 1);
  const y = createRules({ on: { write: e => { if (e.line === 0 && y.lines.length === 5) y.set({ lines: [...y.lines, ...PIECES.lines.slice(5)] }); } } }); y.set({ ...PIECES, lines: PIECES.lines.slice(0, 5) });
  y.write(); y.sign('X'); y.sign('Y'); y.finish(); assert.equal(y.text(), 'S → XY\nX → aXb\nX → D\nD → dD\nD → ε\nY →\nY →'); assert.equal(y.pen, 5, 'the two lines of Y come once S has something, and the pen goes on to them'); assert.equal(y.sign('b'), true);
});

test('a hundred thousand presses at random: the board is always one that can stand there', () => {
  let seed = 7; const rnd = n => { seed = seed * 48271 % 2147483647; return seed % n; };
  for (const first of [PAIRS, MIDDLE, PIECES]) {
    const { r, said } = sit(first), left = r.lines.map(l => l.left).join(''), shut = JSON.stringify(r.lines.filter(l => !l.open));
    for (let i = 0; i < 34000; i++) {
      const k = rnd(12), before = said.length, told = r.text();
      if (k < 6) r.sign(r.letters[rnd(r.letters.length)]); else if (k < 8) r.unsign(); else if (k === 8) r.finish(); else if (k === 9) r.other(rnd(2) * 2 - 1); else if (k === 10) r.write([null, undefined, rnd(9)][rnd(3)]); else if (rnd(20) === 0) { r.lock(); assert.equal(r.pen, null); r.lock(false); } else r.blamed = rnd(first.lines.length);
      const { pen, lines } = r, text = r.text();
      assert.ok(pen === null ? r.cell === null && !r.whole : lines[pen].open && r.cell === (lines[pen].body?.length ?? 0));
      assert.ok(lines.every(l => l.body === null || l.body.length <= MOST && l.body.every(s => s !== 'ε' && r.letters.includes(s) || !l.open)));
      assert.equal(lines.map(l => l.left).join(''), left); assert.equal(JSON.stringify(lines.filter(l => !l.open)), shut); assert.equal(r.missing, lines.filter(l => l.open && !l.body).length);
      if (k >= 8 && k !== 11) assert.equal(text, told, 'only a sign, or one less, changes what stands there');
      if (said.length > before) { const { line: at, body, was } = said.at(-1); assert.deepEqual(body, lines[at].body); assert.notDeepEqual(body, was); }
      if (i % 50 === 0) { const copy = createRules(); copy.set({ ...first, lines: first.lines.map(l => l.open ? { ...l, body: null } : l) }); copy.load(text); assert.equal(copy.text(), text); }
    }
  }
});

test('capitals are the signs that still change', () => { assert.deepEqual(['S', 'X', 'D', 'a', 'd', 'ε'].map(capital), [true, true, true, false, false, false]); assert.equal(spell({ left: 'S', body: [] }), 'S → ε'); });

test('every sound the board asks for is there', async () => {
  const { EFFECTS: here } = await import('../src/courses/k25/mountain/sounds.js'), { EFFECTS: all } = await import('../src/audio/effects.js');
  for (const s of ['chalk', 'wipe', 'tock', 'switch', 'stuck', 'blame', 'a', 'b', 'c', 'd']) assert.ok(here[s] ?? all[s], s);
});
