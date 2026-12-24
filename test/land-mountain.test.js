/* What stands on the ground of the Βουνό (src/courses/k25/land): a stack machine that is walked, a slab with rules, the bench on which words are made. No picture. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPlan } from '../src/courses/k25/land/plan.js';
import { chain, createRules, spell } from '../src/courses/k25/land/rules.js';
import { cellplan, createStackHands, key } from '../src/courses/k25/land/stackhands.js';
import { differ, isEmpty, parse } from '../src/theory/grammar.js';
import { accepts } from '../src/theory/pushdown.js';
import { LANGUAGES } from '../src/theory/languages.js';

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

/* ---------- The slab and its bench ---------- */
const make = o => { const log = [], r = createRules(o, { on: Object.fromEntries(['open', 'letter', 'rule', 'word', 'over', 'full', 'undo', 'again', 'take', 'lay', 'drop', 'write', 'erase', 'clear'].map(k => [k, e => log.push([k, e])])) }); return { r, log, last: k => log.findLast(e => e[0] === k)?.[1] }; };
const YARD = { grammar: parse('S → aSb | ε') }, SPARE = [['Y', []], ['Y', ['c']], ['Y', ['c', 'd']], ['Y', ['X']]], SHAFTS = { grammar: parse('S → XY\nX → aXb | ε\nY → cYd'), lines: 5, spare: SPARE };

test('aabb is derived at the bench, and written as in the exam', () => {
  const { r, last } = make(YARD);
  assert.equal(r.opened(0), true); assert.deepEqual(r.options(0).map(o => spell(o.rule)), ['S → aSb', 'S → ε']);
  r.use(0); assert.equal(r.opened(0), false); assert.deepEqual(last('letter'), { at: 0, sign: 'a' });
  r.use(0, 1); r.use(1, 2);
  assert.equal(last('word'), 'aabb'); assert.equal(r.word, 'aabb'); assert.equal(r.derivation(), 'S ⇒ aSb ⇒ aaSbb ⇒ aabb');
  r.back(); assert.equal(r.word, null); assert.deepEqual(r.form, ['a', 'a', 'S', 'b', 'b']); r.clear(); assert.deepEqual(r.form, ['S']); assert.equal(r.back(), false);
  r.use(1, 0); assert.equal(last('word'), ''); assert.equal(r.derivation(), 'S ⇒ ε');
});

test('a rule that gives more letters than the word has is not used', () => {
  const { r, last } = make(YARD);
  r.want = 'ab'; r.use(0, 0); assert.equal(r.use(0, 1), false); assert.equal(spell(last('over').rule), 'S → aSb'); assert.deepEqual(r.form, ['a', 'S', 'b']); assert.equal(r.use(1, 1), true); assert.equal(last('word'), 'ab');
});

test('never more than fourteen stones', () => { const { r, log } = make(YARD); for (let i = 0; i < 9; i++) r.use(0, r.form.indexOf('S')); assert.ok(r.form.length <= 14); assert.equal(log.filter(e => e[0] === 'full').length, 3); });

test('the two shafts: a rule from the heap into the empty line, and out again', () => {
  const { r, last } = make(SHAFTS);
  assert.equal(r.missing, 1); assert.equal(isEmpty(r.grammar), true);
  assert.equal(r.take(1), true); assert.equal(r.take(0), false); assert.equal(r.lay(0), false); assert.equal(r.lay(), true); assert.deepEqual(last('lay'), { rule: ['Y', ['c']], line: 4 });
  for (const at of [0, 0]) r.use(r.options(at)[at ? 1 : 0].line, at);
  assert.equal(r.form.join(''), 'aXbY'); r.use(4, 3); assert.equal(r.form.join(''), 'aXbc');
  assert.equal(r.lift(0), false); assert.equal(r.lift(4), true); assert.deepEqual(r.form, ['S'], 'the word was made with that rule');
  r.drop(); assert.ok(r.heap.every(h => h.there)); r.take(1); r.lay(); r.take(0); r.lay(4); assert.equal(r.heap[1].there, true);
  assert.equal(differ(r.grammar, parse('S → XY\nX → aXb | ε\nY → cYd | ε'), 7), null);
  const t = r.text(); assert.equal(t, 'Y → ε'); r.wipe(); assert.equal(r.missing, 1); r.load(t); assert.equal(r.missing, 0); assert.equal(r.heap[0].there, false);
  for (const bad of ['', '→', 'Y → YY', null]) { r.load(bad); assert.equal(r.text(), ''); }
  r.load('S → aSb\nY → ε\nY → c'); assert.equal(r.text(), 'Y → ε');
});

test('the great lift: six empty lines, written sign by sign', () => {
  const { r, last } = make({ lines: 6, letters: ['a', 'b', 'c'], vars: ['S', 'X', 'Y'], yours: true }), type = (...signs) => { assert.ok(r.write()); for (const s of signs) assert.ok(r.sign(s), s); assert.ok(r.finish()); };
  assert.deepEqual(r.write() && r.choices(), ['S', 'X', 'Y']); assert.equal(r.sign('a'), false); assert.equal(r.finish(), false); r.cancel();
  type('S', 'X', 'Y'); type('X', 'a', 'X', 'b'); type('X', 'ε'); type('Y', 'c', 'Y', 'b'); type('Y', 'ε');
  const { has } = LANGUAGES.sumInMiddle;
  assert.equal(differ(r.grammar, has, 7).word, 'bc');
  assert.ok(r.write(3)); r.unsign(); r.unsign(); r.unsign(); for (const s of ['b', 'Y', 'c']) r.sign(s); r.finish(); assert.deepEqual(last('write'), { line: 3, rule: ['Y', ['b', 'Y', 'c']], was: ['Y', ['c', 'Y', 'b']] });
  assert.equal(differ(r.grammar, has, 9), null);
  const t = r.text(); assert.equal(t, 'S → XY\nX → aXb\nX → ε\nY → bYc\nY → ε'); assert.deepEqual(parse(t).rules, r.grammar.rules);
  r.load(t); assert.equal(r.text(), t); r.erase(1); assert.equal(r.missing, 2); r.wipe(); assert.equal(r.text(), ''); assert.equal(r.missing, 6);
  r.lock(); assert.equal(r.write(), false);
});

test('a chain of forms', () => assert.equal(chain([['S'], ['X', 'Y'], ['Y'], []]), 'S ⇒ XY ⇒ Y ⇒ ε'));
