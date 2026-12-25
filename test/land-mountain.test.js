/* What stands on the ground of the Βουνό (src/courses/k25/land): a stack machine that is walked, and the board of the crane, first its rules and then the whole of it with the real pigeon before it.
   No picture. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Object3D, Scene, Vector3 } from 'three';
import { enter } from './kit/place.js';
import { createPlan } from '../src/courses/k25/land/plan.js';
import { MOST, capital, createRules, read, spell } from '../src/courses/k25/land/rules.js';
import { cellplan, createStackHands, key } from '../src/courses/k25/land/stackhands.js';
import { differ, parse } from '../src/theory/grammar.js';
import { accepts } from '../src/theory/pushdown.js';
const { MOST_LINES, SIZE, createSlab } = await import('../src/courses/k25/land/slab.js');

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
/** Every line of it, also those with nothing after the arrow yet. */
const says = b => b.lines.map(spell).join('\n');
/** A board, whatever it says, and somebody who types a whole line: '.' takes the last sign back, '/' is done with the line. */
function sit(first) {
  const said = [], r = createRules({ on: { write: e => said.push(e) } });
  if (first) r.set(first);
  return { r, said, type(signs) { for (const s of signs) assert.ok(s === '.' ? r.unsign() : s === '/' ? r.finish() : r.sign(s), `«${s}» of «${signs}», after ${says(r)}`); } };
}

test('the first board: he writes both rules, line after line, and the pen is put down', () => {
  const { r, said, type } = sit(PAIRS);
  assert.equal(says(r), 'S →\nS →'); assert.equal(r.missing, 2); assert.equal(r.pen, null); assert.equal(r.sign('a'), false, 'nobody writes without the pen');
  assert.equal(r.write(), true); assert.deepEqual([r.pen, r.cell, r.whole], [0, 0, false]); assert.equal(r.finish(), false, 'an empty line is not finished');
  type('aSb'); assert.deepEqual([r.pen, r.cell, r.whole, r.missing], [0, 3, true, 1]); assert.deepEqual(said, [], 'he is still at it');
  type('/'); assert.deepEqual(said, [{ line: 0, body: ['a', 'S', 'b'], was: null }]); assert.deepEqual([r.pen, r.cell], [1, 0]);
  type('ε/'); assert.deepEqual(said.at(-1), { line: 1, body: [], was: null }); assert.equal(r.pen, null); assert.equal(r.missing, 0);
  assert.deepEqual(r.rules(), [{ sign: 'S', body: ['a', 'S', 'b'] }, { sign: 'S', body: [] }]);
  assert.equal(differ(parse(says(r)), parse('S → aSb | ε'), 9), null, 'and the theory reads it as he means it');
});

test('ε stands alone: the next sign takes its place, and after a sign there is none', () => {
  const { r, type } = sit(PAIRS);
  r.write(); type('ε'); assert.equal(says(r), 'S → ε\nS →'); assert.deepEqual([r.cell, r.whole], [0, true]); assert.equal(r.can('ε'), false);
  type('a'); assert.equal(says(r), 'S → a\nS →'); assert.equal(r.can('ε'), false); type('.'); assert.equal(r.can('ε'), true); assert.equal(r.unsign(), false); type('ε.'); assert.equal(says(r), 'S →\nS →');
});

test('no more signs than a line has room for, and none that has no button', () => {
  const { r } = sit(PAIRS); r.write();
  for (let i = 0; i < 20; i++) r.sign('aSb'[i % 3]);
  assert.equal(r.cell, MOST); assert.equal(r.can('a'), false); assert.equal(r.sign('D'), false); assert.equal(r.unsign(), true); assert.equal(r.can('a'), true);
});

test('a line that was written is written anew, and only a line that is another now is told', () => {
  const { r, said, type } = sit(MIDDLE);
  assert.equal(r.missing, 2); assert.equal(r.write(0), false, 'the first line is not open'); assert.equal(r.write(1), true); assert.equal(r.cell, 0);
  type('D'); assert.equal(says(r), 'S → aSb\nS → D\nD →\nD →'); type('/'); assert.deepEqual(said, [{ line: 1, body: ['D'], was: [] }]); assert.equal(r.pen, 2);
  r.write(1); type('.D'); r.write(null); assert.equal(said.length, 1); assert.equal(r.pen, null);
  assert.equal(r.write(), true); assert.equal(r.pen, 2, 'and then the first that is empty');
});

test('from line to line, over those that are shut', () => {
  const { r, type } = sit(PIECES);
  r.write(); assert.equal(r.pen, 0); assert.equal(r.other(1), true); assert.equal(r.pen, 5); r.other(1); assert.equal(r.pen, 6); r.other(1); assert.equal(r.pen, 0); r.other(-1); assert.equal(r.pen, 6);
  type('bYc/'); assert.equal(r.pen, 0, 'round to the top, where one is still empty'); type('XY/'); assert.equal(r.pen, 5); type('ε/'); assert.equal(r.pen, null); assert.equal(r.other(1), false);
  assert.equal(differ(parse(says(r)), parse('S → XY\nX → aXb | D\nD → dD | ε\nY → bYc | ε'), 7), null);
  const { r: down, type: t } = sit(PIECES); down.write(5); t('bYc/'); assert.equal(down.pen, 6, 'done with a line he goes on below it, though one above is empty too');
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
  r.lock(); assert.equal(r.pen, null); assert.deepEqual(said, [{ line: 0, body: ['a'], was: null }], 'what he had written stands'); assert.equal(r.write(), false); assert.equal(r.write(1), false); assert.equal(r.opens, 0); assert.equal(r.next(), 1, 'what is still to be done does not depend on it');
  r.lock(false); assert.equal(r.write(), true); assert.equal(r.pen, 0, 'and then he goes on where he was');
});

test('whoever puts the chalk down in the middle of a line goes on in that line', () => {
  const { r, type } = sit(PAIRS); r.write(); type('aS'); r.write(null); assert.equal(r.next(), 1, 'to be done is the empty one'); r.write(); assert.deepEqual([r.pen, r.cell], [0, 2]);
  type('b/'); assert.equal(r.pen, 1); r.write(null); r.write(); assert.equal(r.pen, 1, 'he was done with the first one');
  type('a.'); r.write(null); assert.equal(r.write(0), true); r.write(null); r.write(); assert.equal(r.pen, 1, 'and in the second one nothing has begun');
  type('ab'); r.write(null); r.blamed = 0; r.write(); assert.equal(r.pen, 0, 'one that is to blame comes first'); type('.b'); r.write(null); r.hinted = 1; r.write(); assert.equal(r.pen, 1, 'and so does one that is asked for');
  /* he leaves the place in the middle, and comes back: the board is laid anew, as he left it */
  const { r: q, type: t } = sit(PAIRS); q.write(); t('aS'); q.write(null); q.set({ ...PAIRS, lines: q.lines }); q.write(); assert.equal(q.pen, 0); t('b'); q.write(null); q.set({ ...PAIRS, lines: [line('S', 'ε', true), line('S', null, true)] }); q.write(); assert.equal(q.pen, 1, 'another board begins at its beginning');
});

test('S becomes X in every line, one after the other, as one reads', () => {
  const { r } = sit(MIDDLE); r.load('S → aSb\nS → D\nD → dD\nD → ε');
  const at = r.places('S'); assert.deepEqual(at, [{ line: 0, at: -1 }, { line: 0, at: 1 }, { line: 1, at: -1 }]);
  r.change(at[0], 'X'); assert.equal(says(r), 'X → aSb\nS → D\nD → dD\nD → ε'); r.change(at[1], 'X'); r.change(at[2], 'X');
  assert.equal(says(r), 'X → aXb\nX → D\nD → dD\nD → ε'); assert.deepEqual(r.places('S'), []);
  r.set(PIECES); assert.equal(says(r), 'S →\nX → aXb\nX → D\nD → dD\nD → ε\nY →\nY →');
});

test('as one text for the memory, and back', () => {
  const { r, type } = sit(PIECES); r.write(); type('XY/bYc/ε/');
  const t = r.text(); assert.equal(t, 'S → XY\nX → aXb\nX → D\nD → dD\nD → ε\nY → bYc\nY → ε');
  r.set(PIECES); assert.equal(r.missing, 3); r.load(t); assert.equal(r.text(), t);
  r.set(PIECES); assert.equal(r.text(), 'X → aXb\nX → D\nD → dD\nD → ε', 'what is not written yet is no rule'); r.write(6); type('bY/'); assert.equal(says(r), 'S →\nX → aXb\nX → D\nD → dD\nD → ε\nY →\nY → bY'); assert.equal(r.text(), 'X → aXb\nX → D\nD → dD\nD → ε\nY → bY');
  r.load(r.text()); assert.equal(says(r), 'S →\nX → aXb\nX → D\nD → dD\nD → ε\nY → bY\nY → bY', 'each line takes the next rule for its own sign, and one that finds none stays as it was'); r.set(PIECES); r.load('Y →\nY → bcY'); assert.equal(says(r), 'S →\nX → aXb\nX → D\nD → dD\nD → ε\nY →\nY → bcY');
  for (const bad of [undefined, null, '', '→', 'S', 'S → S → S', 'S → a🙂', 'S → aεb', `S → ${'a'.repeat(MOST + 1)}`, 'Q → a']) { r.set(PIECES); r.load(bad); assert.equal(says(r), 'S →\nX → aXb\nX → D\nD → dD\nD → ε\nY →\nY →', String(bad)); }
});

test('the text is read as it was written, a line with nothing in it too', () => {
  for (const board of [PAIRS, MIDDLE, PIECES]) { const { r } = sit(board); assert.deepEqual(read(says(r)), r.lines.map(({ left, body }) => ({ left, body }))); assert.deepEqual(read(r.text()), r.rules().filter(l => l.body).map(({ sign, body }) => ({ left: sign, body }))); }
  assert.deepEqual(read('S → aSb\nS →\nS → ε'), [{ left: 'S', body: ['a', 'S', 'b'] }, { left: 'S', body: null }, { left: 'S', body: [] }]);
  for (const none of [undefined, null, '', '→', '→ a', 'S', 'S → S → S']) assert.deepEqual(read(none), [], String(none));
});

test('another hand writes: into a line that is shut as well, and nobody is told that he has written', () => {
  const { r, said } = sit(MIDDLE); r.blamed = 1; r.put(1, ['D']); assert.equal(r.blamed, null); r.put(0, null); assert.equal(says(r), 'S →\nS → D\nD →\nD →'); r.put(0, []); assert.equal(says(r), 'S → ε\nS → D\nD →\nD →'); assert.deepEqual(said, []);
});

test('whoever listens may set another board, or lead him elsewhere, while the pen leaves its line', () => {
  const r = createRules({ on: { write: e => { if (e.line === 0) r.set(MIDDLE); } } }); r.set(PAIRS); r.write(); r.sign('a'); r.finish();
  assert.equal(says(r), spell(MIDDLE.lines[0]) + '\nS → ε\nD →\nD →'); assert.ok(r.pen === null || r.lines[r.pen].open);
  const q = createRules({ on: { write: e => { if (e.line === 0) q.lock(); } } }); q.set(PAIRS); q.write(); q.sign('a'); q.finish(); assert.equal(q.pen, null); assert.equal(q.missing, 1);
  const y = createRules({ on: { write: e => { if (e.line === 0 && y.lines.length === 5) y.set({ lines: [...y.lines, ...PIECES.lines.slice(5)] }); } } }); y.set({ ...PIECES, lines: PIECES.lines.slice(0, 5) });
  y.write(); y.sign('X'); y.sign('Y'); y.finish(); assert.equal(says(y), 'S → XY\nX → aXb\nX → D\nD → dD\nD → ε\nY →\nY →'); assert.equal(y.pen, 5, 'the two lines of Y come once S has something, and the pen goes on to them'); assert.equal(y.sign('b'), true);
});

test('a hundred thousand presses at random: the board is always one that can stand there', () => {
  let seed = 7; const rnd = n => { seed = seed * 48271 % 2147483647; return seed % n; };
  for (const first of [PAIRS, MIDDLE, PIECES]) {
    const { r, said } = sit(first), left = r.lines.map(l => l.left).join(''), shut = JSON.stringify(r.lines.filter(l => !l.open));
    for (let i = 0; i < 34000; i++) {
      const k = rnd(12), before = said.length, told = says(r);
      if (k < 6) r.sign(r.letters[rnd(r.letters.length)]); else if (k < 8) r.unsign(); else if (k === 8) r.finish(); else if (k === 9) r.other(rnd(2) * 2 - 1); else if (k === 10) r.write([null, undefined, rnd(9)][rnd(3)]); else if (rnd(20) === 0) { r.lock(); assert.equal(r.pen, null); r.lock(false); } else r.blamed = rnd(first.lines.length);
      const { pen, lines } = r, text = says(r);
      assert.ok(pen === null ? r.cell === null && !r.whole : lines[pen].open && r.cell === (lines[pen].body?.length ?? 0));
      assert.ok(lines.every(l => l.body === null || l.body.length <= MOST && l.body.every(s => s !== 'ε' && r.letters.includes(s) || !l.open)));
      assert.equal(lines.map(l => l.left).join(''), left); assert.equal(JSON.stringify(lines.filter(l => !l.open)), shut); assert.equal(r.missing, lines.filter(l => l.open && !l.body).length);
      if (k >= 8 && k !== 11) assert.equal(text, told, 'only a sign, or one less, changes what stands there');
      if (said.length > before) { const { line: at, body, was } = said.at(-1); assert.deepEqual(body, lines[at].body); assert.notDeepEqual(body, was); }
      if (i % 50 === 0) { const copy = createRules(); copy.set({ ...first, lines: first.lines.map(l => l.open ? { ...l, body: null } : l) }); copy.load(r.text()); assert.equal(copy.text(), r.text()); for (const rule of r.text().split('\n').filter(Boolean)) assert.match(rule, /^\S → \S+$/u, 'whoever reads it finds a rule in every line'); }
    }
  }
});

test('capitals are the signs that still change', () => { assert.deepEqual(['S', 'X', 'D', 'a', 'd', 'ε'].map(capital), [true, true, true, false, false, false]); assert.equal(spell({ left: 'S', body: [] }), 'S → ε'); });

test('every sound the board asks for is there, and stands in its head comment', async () => {
  const { EFFECTS: here } = await import('../src/courses/k25/mountain/sounds.js'), { EFFECTS: all } = await import('../src/audio/effects.js'), code = readFileSync(new URL('../src/courses/k25/land/slab.js', import.meta.url), 'utf8');
  const asked = new Set([...code.matchAll(/heard\((?:[^()']*\? )?'(\w+)'(?: : '(\w+)')?/g)].flatMap(m => m.slice(1).filter(Boolean)).concat('a', 'b', 'c', 'd')); assert.ok(asked.size > 9, [...asked].join(' '));
  for (const s of asked) { assert.ok(here[s] ?? all[s], s); assert.ok(code.slice(0, code.indexOf('*/')).includes(`'${s}'`), `the head says nothing of ${s}`); }
});

/* ---------- The whole of it: the real pigeon before it, in a place of its own (test/kit/place.js) ---------- */
/** The board and somebody at it. keys, hung, heard, told: the keys the place has now, what hangs on the screen, every sound and everything that on.write and on.panel have heard. bare: with nothing but what
    the kit gives to every place. press(code): a key. finger(x, y, z): a press on this point of the world → does the game hear of it? */
async function at(first, { bare = false, on = {}, spots = [], people = [], ...more } = {}) {
  const f = { keys: null, hung: null, heard: [], told: [], hands: new Set(), saying: false }, [w, h] = [1280, 720], picture = { addEventListener: (type, fn, first) => { assert.equal(type, 'pointerdown'); assert.equal(first, true, 'before the game hears of it'); f.hands.add(fn); }, removeEventListener: (_, fn) => f.hands.delete(fn), getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h }) };
  f.g = await enter({ createPlace(game) {
    f.game = game;
    if (!bare) Object.assign(game, { keys: map => { f.keys = map; }, panel: e => { f.hung = e; }, sound: what => { f.heard.push(what); }, writing: o => { const mesh = new Object3D(), s = { mesh, strong: 1, draw() { return s; }, tint() { return s; }, fade(k) { s.strong = k; return s; }, remove() { mesh.removeFromParent(); } }; o.on?.add(mesh); (f.signs ??= []).push(s); return s; } });
    if (!bare) game.view.renderer = { domElement: picture };
    const slab = f.slab = createSlab(game, first, { id: 'crane', beside: { x: -10, z: -8 }, ...more, on: { write(e) { f.told.push(e); on.write?.(e, slab); }, panel() { game.panel(slab.panel()); game.frame(slab.writing === null ? null : slab.view(w, h), 0); }, ...on.heard && { heard: on.heard } } }), scene = new Scene();
    scene.add(slab.group); for (const p of people) game.actor(p);
    return { scene, spots: [...slab.spots, ...spots], world: { solids: [...slab.solids], surface: () => 'stone' }, spawn: { x: .5, z: 4, yaw: Math.PI }, stop: () => slab.stop(), update: (...a) => slab.update(...a) };
  } }, { name: 'k25/try' });
  f.press = async (...codes) => { for (const c of codes) { const k = f.keys?.[c]; assert.ok(k, `nobody has the key ${c}`); f.gives = (k.down ?? k)(); await f.g.run(.1); } };
  f.words = () => { const all = []; (function look(e) { if (e.tagName === 'BUTTON' && !e.hidden) all.push([e.children.length > 1 ? e.children[1].innerHTML.replace(/<[^>]*>/g, '') : e.textContent, !e.disabled]); else e.children.forEach(look); })(f.hung); return all; };
  f.finger = (x, y, z) => { const p = new Vector3(x, y, z).project(f.game.view.camera), e = { button: 0, clientX: (p.x + 1) / 2 * w, clientY: (1 - p.y) / 2 * h, heard: true, stopImmediatePropagation() { e.heard = false; }, currentTarget: picture }; for (const fn of f.hands) fn(e); return e.heard; };
  f.line = i => { const { x, y, z } = f.slab.group.localToWorld(new Vector3(-1, rowOf(f.slab, i), 0)); return [x, y, z]; };
  f.sits = async () => { await f.g.go(.95, 1.6); await f.g.act(); await f.g.run(1); };
  await f.g.run(.7);
  return f;
}
/** The middle of a line, over the ground. where() says it, and is silent while he writes: so it is asked in a second board that says the same. */
function rowOf(slab, i) { const t = createSlab({ writing: o => ({ draw() {}, tint() {}, remove() {}, mesh: new Object3D() }), hero: {}, view: null }, { lines: slab.lines, letters: [] }); return t.where(i).y - .2; }
const texts = async (f, secs) => { const seen = [says(f.slab)]; await f.g.run(secs, () => { const t = says(f.slab); if (t !== seen.at(-1)) seen.push(t); return false; }); return seen; };

test('he goes to the board, writes both rules with the keys, and has his feet back', async () => {
  const f = await at(PAIRS), { g, slab } = f; assert.equal(g.offered(), null); await g.go(.95, 1.6); assert.equal(g.offered(), 'crane-slab'); assert.equal(slab.spots[0].verb(), 'Γράψε'); assert.equal(slab.spots[0].title(), 'Στον πίνακα του γερανού');
  await g.act(); await g.run(1); assert.equal(slab.writing, 0); assert.equal(g.hero.frozen, 'calm'); assert.ok(Math.hypot(g.hero.x - .95, g.hero.z - 1.15) < .2, 'he stands at the slate'); assert.equal(g.offered(), null);
  assert.deepEqual(f.words(), [['a', true], ['b', true], ['S', true], ['ε', true], ['Σβήσε ένα', false], ['Έτοιμο', false], ['Άλλη γραμμή', true], ['Άφησέ το', true]]);
  await f.press('Digit1', 'KeyS', 'KeyB'); assert.equal(says(slab), 'S → aSb\nS →'); assert.deepEqual(f.heard.filter(s => s !== 'tock'), ['chalk', 'a', 'chalk', 'chalk', 'b']); assert.deepEqual(f.words().filter(([, may]) => !may), [['ε', false]]);
  await f.press('KeyE', 'KeyE'); assert.equal(slab.writing, 1, 'an empty line is not finished'); assert.equal(f.heard.at(-1), 'stuck'); await f.press('Digit4', 'KeyZ', 'Digit4', 'Enter');
  assert.equal(says(slab), 'S → aSb\nS → ε'); assert.deepEqual(f.told.map(e => e.line), [0, 1]); assert.equal(slab.missing, 0); assert.equal(slab.next(), null); assert.equal(f.keys, null); assert.equal(f.hung, null); assert.equal(f.hands.size, 0); assert.equal(g.hero.frozen, false);
  assert.equal(g.offered(), null, 'the E that was pressed once too often does not take up the chalk again'); await g.run(.8); assert.equal(g.offered(), 'crane-slab'); assert.equal(slab.spots[0].verb(), 'Άλλαξε');
  g.leave();
});

test('W and Q put the chalk down, an arrow to the side does not, and he goes on where he was', async () => {
  const f = await at(PAIRS), { g, slab } = f; await f.sits(); await f.press('KeyA', 'ArrowLeft', 'ArrowRight'); assert.equal(slab.writing, 0); assert.equal(f.heard.at(-1), 'stuck');
  await f.press('KeyW'); assert.equal(f.gives, false, 'and the key means what it always does'); assert.equal(slab.writing, null); assert.equal(g.hero.frozen, false); await g.push(0, 1, .5); await g.go(.95, 1.6); await g.run(.4); await g.act(); await g.run(.6); assert.equal(slab.writing, 0);
  await f.press('KeyS', 'KeyQ'); assert.equal(says(slab), 'S → aS\nS →'); assert.equal(f.keys, null); await g.run(.7); await g.act(); await g.run(.3); assert.equal(slab.writing, 0);
  g.stand(6, 6, 0); await g.run(.1); assert.equal(slab.writing, null, 'somebody has taken him away'); assert.equal(g.hero.frozen, false); g.leave();
});

test('Q while he is still on his way to the slate, and E again', async () => {
  const f = await at(PAIRS), { g, slab } = f; await g.go(-1.2, 1.9); await g.act(); await f.press('KeyQ'); assert.equal(slab.writing, null); await g.run(.6); assert.equal(g.hero.frozen, false); await g.go(.95, 1.6); await g.act(); await g.run(1.5); assert.equal(slab.writing, 0); assert.equal(g.hero.frozen, 'calm'); g.leave();
});

test('somebody stands where he has to stand', async () => {
  const { person } = await import('../src/people/people.js'), f = await at(PAIRS, { people: [{ name: 'Δέσπω', voice: 'thought', model: person({ species: 'goat', build: ['broad', { tall: 1.66 }], fur: '#eadfca', top: ['apron', '#7c64a6', '#f3e8da'], shoes: ['boots', '#4a3a30'] }), x: .95, z: 1.15, yaw: 0, give: .1 }] }), { g, slab } = f;
  await g.go(-.6, 1.7, { near: .6 }); g.face({ x: 0, z: 0 }); assert.equal(g.offered(), 'crane-slab'); await g.act(); await g.run(5); assert.equal(slab.writing, 0); assert.equal(g.hero.frozen, 'calm'); await f.press('Digit1'); assert.equal(says(slab), 'S → a\nS →'); g.leave();
});

test('a finger on a line opens it, and the game does not pull the lever beside him as well', async () => {
  const f = await at(MIDDLE), { g, slab } = f; await f.sits(); assert.equal(slab.writing, 2);
  assert.equal(f.finger(...f.line(1)), false); await g.run(.1); assert.equal(slab.writing, 1); assert.equal(f.finger(...f.line(0)), false, 'one that is shut'); assert.equal(slab.writing, 1); assert.equal(f.heard.at(-1), 'stuck');
  assert.equal(f.finger(...f.line(3)), false); assert.equal(slab.writing, 3); assert.equal(f.finger(-10, 1, -8), true, 'beside the board it is the business of the game'); assert.equal(slab.writing, 3);
  f.g.game.say('Το D βάζει μία d και μετά πάλι D, ή φεύγει.'); assert.equal(f.finger(...f.line(1)), true, 'while somebody talks it sends the talk on'); assert.equal(slab.writing, 3); g.leave(); assert.equal(f.hands.size, 0);
});

test('the E that sends on what somebody says does not finish his line as well', async () => {
  const f = await at(PAIRS), { g, slab } = f; await f.sits(); await f.press('KeyA'); f.game.ui.waiting = true; await f.press('KeyE'); assert.equal(f.gives, false, 'it is the business of the talk'); f.game.ui.waiting = false; await f.press('KeyE', 'KeyE'); assert.equal(slab.writing, 0); assert.deepEqual(f.told, []);
  await g.run(.7); await f.press('KeyE'); assert.equal(slab.writing, 1); g.leave();
});

test('d is the stone, and D with Shift the board', async () => {
  const f = await at(MIDDLE), { g, slab } = f; slab.hint(1); await f.sits(); assert.equal(slab.writing, 1, 'the one that is asked for'); await f.press('KeyZ'); f.keys.ShiftLeft.down(); await f.press('KeyD'); f.keys.ShiftLeft.up(); await f.press('KeyE'); assert.equal(says(slab), 'S → aSb\nS → D\nD →\nD →');
  await f.press('KeyD'); f.keys.ShiftRight.down(); await f.press('KeyD'); f.keys.ShiftRight.up(); await f.press('KeyE', 'Digit6', 'KeyE'); assert.equal(says(slab), 'S → aSb\nS → D\nD → dD\nD → ε'); assert.equal(slab.next(), null); g.leave();
});

test('S becomes X before his eyes, one after the other, and then the board of the two pieces', async () => {
  const f = await at(MIDDLE), { g, slab } = f; slab.load('S → aSb\nS → D\nD → dD\nD → ε'); let done = false; slab.rename('S', 'X').then(() => { done = true; }); assert.equal(slab.busy, true); assert.equal(slab.write(), false, 'meanwhile nobody writes');
  assert.deepEqual(await texts(f, 6), ['S → aSb\nS → D\nD → dD\nD → ε', 'X → aSb\nS → D\nD → dD\nD → ε', 'X → aXb\nS → D\nD → dD\nD → ε', 'X → aXb\nX → D\nD → dD\nD → ε']); assert.equal(done, true); assert.equal(slab.busy, false); assert.deepEqual(f.heard, ['tock', 'wipe', 'chalk', 'tock', 'wipe', 'chalk', 'tock', 'wipe', 'chalk']); assert.deepEqual(f.told, []);
  const was = f.signs.length; await Promise.all([slab.set({ letters: PIECES.letters, lines: [line('S', null, true), ...slab.lines.map(l => ({ ...l, open: false }))] }), g.run(2)]); assert.equal(f.signs.length, was + 1, 'only the new line is written, the others go one place down');
  await f.sits(); assert.equal(slab.writing, 0); await f.press('KeyX', 'KeyY', 'KeyE'); assert.equal(says(slab), 'S → XY\nX → aXb\nX → D\nD → dD\nD → ε'); g.leave();
});

test('Δέσπω makes ε out of a line: sign by sign, and nobody is told that he wrote it', async () => {
  const f = await at({ ...PAIRS, lines: [line('S', 'aSb', true), line('S', 'ab', true)] }), { slab, g } = f; slab.blame(1); let done = false; slab.rewrite({ line: 1, body: [] }).then(() => { done = true; });
  assert.deepEqual(await texts(f, 4), ['S → aSb\nS → ab', 'S → aSb\nS → a', 'S → aSb\nS →', 'S → aSb\nS → ε']); assert.equal(done, true); assert.deepEqual(f.told, []); assert.deepEqual(f.heard, ['blame', 'tock', 'wipe', 'wipe', 'chalk']); assert.equal(slab.next(), null, 'and it is not to blame any more');
  slab.rewrite({ line: 1, body: ['a', 'b'] }, { now: true }); assert.equal(says(slab), 'S → aSb\nS → ab'); slab.rewrite({ line: 0, body: null }, { now: true }); assert.equal(slab.missing, 1); let skipped = false; slab.rewrite({ line: 1, body: [] }, { fast: () => skipped }); await g.run(.2); skipped = true; await g.run(.1); assert.equal(says(slab), 'S →\nS → ε'); assert.equal(slab.busy, false);
  /* and out of a list, one line after the other. What stands there already stays */
  slab.set({ letters: PIECES.letters, lines: [line('Y', 'bbcc', true), line('Y', 'ε', true)] }, { now: true }); f.heard.length = 0; slab.rewrite([{ line: 0, body: ['b', 'Y', 'c'] }, { line: 1, body: [] }]); assert.deepEqual((await texts(f, 6)).map(t => t.split('\n')[0]), ['Y → bbcc', 'Y → bbc', 'Y → bb', 'Y → b', 'Y →', 'Y → b', 'Y → bY', 'Y → bYc']); assert.equal(says(slab), 'Y → bYc\nY → ε'); assert.equal(slab.busy, false);
  slab.rewrite([{ line: 1, body: ['b', 'c'] }, { line: 0, body: ['b'] }]); await g.run(1.2); assert.equal(says(slab), 'Y → bYc\nY → b'); await g.run(5); assert.equal(says(slab), 'Y → b\nY → bc'); assert.deepEqual(f.told, []); g.leave();
});

test('whoever leaves the place, or hurries, gets the end of it at once: nothing of it comes later, over another board', async () => {
  const S = 'S → aSb\nS → D\nD → dD\nD → ε', X = S.replace(/S/g, 'X'), next = { letters: PIECES.letters, lines: [line('S', null, true), ...PIECES.lines.slice(1, 5)] };
  for (const [name, begin, end] of [['rename', s => s.rename('S', 'X'), X], ['rewrite', s => s.rewrite([{ line: 1, body: [] }, { line: 3, body: ['d'] }]), S.replace('S → D', 'S → ε').replace('D → ε', 'D → d')], ['set', s => s.set(next), 'S →\nX → aXb\nX → D\nD → dD\nD → ε']]) for (const secs of [0, .1, .6, 1.1]) {
    const f = await at(MIDDLE), { g, slab } = f; slab.load(S); let kept = null; begin(slab).then(() => { kept = says(slab); }, e => { kept = e; }); await g.run(secs); g.leave(); assert.equal(slab.busy, false, name); assert.equal(says(slab), end, `${name} after ${secs}`); await g.run(0); await null; assert.equal(kept, end, `${name}: whoever waits for it hears of it`);
    await g.back(); slab.set(next, { now: true }); const t = says(slab); await g.run(4); assert.equal(says(slab), t); assert.equal(slab.busy, false); await f.sits(); assert.equal(slab.writing, 0); g.leave();
  }
  const f = await at(MIDDLE), { g, slab } = f; slab.load(S); let n = 0; slab.rename('S', 'X').then(() => n++); slab.rename('X', 'S').then(() => n++); slab.set(PAIRS).then(() => n++); assert.equal(says(slab), 'S →\nS →', 'one thing at a time: what was on is over before the next begins'); slab.hurry(); await g.run(.1); assert.equal(n, 3);
  slab.set(MIDDLE, { now: true }); slab.rename('S', 'X'); await g.run(.6); slab.load('X → aXb\nX →\nD → dD'); await g.run(6); assert.equal(says(slab), 'X → aXb\nX →\nD → dD\nD →'); g.leave();
});

test('whoever leaves while he writes: the line stands, is told, and nothing of the board is left on the screen', async () => {
  const f = await at(PAIRS), { g, slab } = f; await f.sits(); await f.press('KeyA', 'KeyS'); g.leave(); assert.deepEqual(f.told, [{ line: 0, body: ['a', 'S'], was: null, leaves: true }]); assert.equal(f.keys, null); assert.equal(f.hung, null); assert.equal(f.hands.size, 0);
  const text = says(slab); await g.back(); slab.set({ ...PAIRS, lines: slab.lines }, { now: true }); assert.equal(says(slab), text); await f.sits(); assert.equal(slab.writing, 0); assert.equal(g.hero.frozen, 'calm'); await f.press('KeyB', 'KeyQ'); assert.deepEqual(f.told.at(-1), { line: 0, body: ['a', 'S', 'b'], was: ['a', 'S'] }); g.leave();
});

test('as soon as the board is shut its keys are the game’s, so that a film can have them', async () => {
  const f = await at(PAIRS), { g, slab } = f; await f.sits(); await f.press('KeyA'); slab.lock(); assert.equal(f.keys, null); assert.equal(f.hung, null); const film = { KeyE() {} }; f.game.keys(film); await g.run(.5); assert.equal(f.keys, film); assert.equal(g.offered(), null);
  slab.lock(false); await g.run(.7); assert.equal(g.offered(), 'crane-slab'); g.leave();
});

test('the two lines of Y come from on.write, with the sign c, and he is at the first of them', async () => {
  const f = await at({ letters: PIECES.letters.filter(s => s !== 'c'), lines: PIECES.lines.slice(0, 5) }, { on: { write(e, slab) { if (e.line === 0 && slab.lines.length === 5) slab.set({ letters: PIECES.letters, lines: [...slab.lines, ...PIECES.lines.slice(5)] }); } } }), { g, slab } = f;
  const signs = () => f.words().map(([w]) => w).filter(w => w.length === 1); await f.sits(); assert.deepEqual(signs(), ['a', 'b', 'S', 'X', 'Y', 'ε']); assert.equal(f.keys.KeyC, undefined); assert.ok(!f.words().some(([w]) => w === 'Άλλη γραμμή'), 'as long as only one line is his there is no other'); await f.press('KeyX', 'KeyY', 'KeyE'); await g.run(1); assert.equal(slab.lines.length, 7); assert.equal(slab.writing, 5); assert.deepEqual(signs(), PIECES.letters, 'and c with them'); assert.ok(f.words().some(([w]) => w === 'Άλλη γραμμή'));
  assert.equal(f.signs.filter(s => s.strong > 0 && s.strong < .8).length, 4, 'while he writes, the four that are not his are pale'); await f.press('KeyB', 'KeyY', 'KeyC', 'KeyE', 'Digit7', 'KeyE'); assert.equal(says(slab), 'S → XY\nX → aXb\nX → D\nD → dD\nD → ε\nY → bYc\nY → ε'); await g.run(1); assert.ok(f.signs.slice(0, 5).every(s => s.strong === 0 || s.strong === 1));
  /* the same once more, and the chalk goes down while the two lines are still coming */
  slab.set({ letters: ['X'], lines: slab.lines.slice(0, 5).map((l, i) => i ? l : { ...l, body: null }) }, { now: true }); slab.write(0); slab.type('X'); slab.done(); assert.equal(slab.busy, true); assert.equal(slab.writing, 5); assert.equal(slab.write(null), true); await g.run(.1); assert.equal(slab.writing, null); assert.equal(f.keys, null); assert.equal(f.hung, null); g.leave();
});

test('the line that is to blame opens first, and what the light says about each', async () => {
  const f = await at(PAIRS), { g, slab } = f; slab.load('S → aS\nS → ε'); await g.run(.2); const light = () => f.slab.group.getObjectByName('light'), colour = () => light().material.color.getHexString(); assert.equal(light().visible, false);
  slab.shine(1); await g.run(1); assert.equal(colour(), 'c08a3c'); const up = light().position.y; slab.shine(0); await g.run(1); assert.ok(light().position.y > up); slab.shine(null); slab.blame(0); await g.run(1); assert.equal(colour(), 'ff5a3c'); assert.equal(slab.next(), 0);
  await f.sits(); assert.equal(slab.writing, 0); assert.equal(colour(), 'ff5a3c', 'red until he changes it'); await f.press('KeyB'); await g.run(.5); assert.equal(colour(), '6a66b4'); assert.equal(says(slab), 'S → aSb\nS → ε'); g.leave();
});

test('what he writes, and what he builds for, is in the picture of every screen', async () => {
  const { still, wide } = await import('../src/engine/shot.js'), { PerspectiveCamera } = await import('three'), { LENS } = await import('../src/engine/camera.js');
  /* in the yard of the try-out place, and where the bridge has it, turned either way */
  for (const o of [{ x: 34, z: -8, face: Math.PI, beside: { x: 23.4, z: 0 } }, { x: 34.2, z: -12.6, face: -2.81, beside: { x: 22.6, z: 0 } }, { x: 34.2, z: -12.6, face: -3.05, beside: { x: 22.6, z: 0 } }, { x: 0, z: 0, face: 0, beside: { x: 12, z: -9 } }]) for (const [w, h] of [[1280, 720], [1920, 1080], [1366, 768], [1024, 768], [844, 390], [667, 375], [390, 844], [360, 740]]) {
    const f = await at(PIECES, o), { slab } = f, cam = new PerspectiveCamera(LENS.fov, w / h, .1, 200), low = h < 480, tall = w < h, name = `${w} × ${h} at ${JSON.stringify(o)}`; cam.rotation.order = 'YXZ';
    cam.fov = Math.atan(Math.max(Math.tan(LENS.fov * Math.PI / 360), Math.min(1, .62 / cam.aspect))) * 360 / Math.PI; cam.updateProjectionMatrix(); const to = {}; still(to, slab.view(w, h), wide(cam)); const flat = Math.cos(to.pitch) * to.reach;
    cam.position.set(to.x - Math.sin(to.yaw) * flat, to.y + Math.sin(to.pitch) * to.reach, to.z - Math.cos(to.yaw) * flat); cam.rotation.set(-to.pitch, to.yaw + Math.PI, 0); cam.updateMatrixWorld(); const dot = p => { p.project(cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h, p.z]; }, local = (...p) => dot(slab.group.localToWorld(new Vector3(...p)));
    const [l, r] = [low ? 160 : 0, low ? w - 150 : w], [t, b] = tall ? [.25, .82] : low ? [.09, .78] : [.2, .92]; for (const [x, y] of [[-1.8, 3.6], [-1.8, .8], [1.8, 3.6], [1.8, .8]]) { const [px, py] = local(x, y, 0); assert.ok(px > l && px < r && py > t * h && py < b * h, `a corner of the slate at ${px | 0}, ${py | 0}: ${name}`); }
    assert.ok(Math.hypot(cam.position.x - o.x, cam.position.z - o.z) < SIZE.before + .5, name); if (tall || low && w < 800) continue;   /* there is no room for it: the thumbs have what the slate leaves */
    const [px, , deep] = dot(new Vector3(o.beside.x, 1.5, o.beside.z)), side = Math.sign(px - w / 2), post = local(side * 2.1, 2, 0)[0]; assert.ok(deep < 1 && (side > 0 ? px > post && px < r : px < post && px > l), `beside: ${px | 0}, the board ends at ${post | 0}: ${name}`);
  }
});

test('seven lines stand on the slate, one under the other, and the arrow of a goal over each', async () => {
  const f = await at(PIECES), { slab } = f; assert.equal(slab.lines.length, MOST_LINES); const ys = slab.lines.map((_, i) => slab.where(i).y); ys.forEach((y, i) => { assert.ok(y < 3.75 && y > .95, `${y}`); if (i) assert.ok(ys[i - 1] - y > .3); }); assert.equal(slab.where(7), null); assert.ok(slab.where().y > 4); await f.sits(); assert.equal(slab.where(5), null, 'while he writes the chalk shows where'); f.g.leave();
});

test('it runs with nothing but what the kit gives to every place, as the flow of the Βουνό plays it in Node', async () => {
  const f = await at(PAIRS, { bare: true }), { g, slab } = f; await f.sits(); assert.equal(slab.writing, 0); for (const s of 'aSb') { slab.type(s); await g.run(.1); } slab.done(); slab.type('ε'); slab.wipe(); slab.type('ε'); slab.done(); await g.run(1); assert.equal(says(slab), 'S → aSb\nS → ε'); assert.equal(slab.id, 'crane'); await Promise.all([slab.rename('S', 'X'), g.run(6)]); assert.equal(says(slab), 'X → aXb\nX → ε'); g.leave();
});

test('ten minutes of somebody who presses everything, runs off, comes back, and of a crane that works meanwhile', async () => {
  let seed = 5; const rnd = n => { seed = seed * 48271 % 2147483647; return seed % n; }, waits = [], kept = p => { waits.push(false); const i = waits.length - 1; p.then(() => { waits[i] = true; }); };
  const f = await at(PAIRS), { g, slab } = f;
  for (let i = 0; i < 900; i++) {
    const k = rnd(27), codes = Object.keys(f.keys ?? {});
    if (k < 14 && codes.length) { const c = codes[rnd(codes.length)], m = f.keys[c]; (m.down ?? m)(); } else if (k < 16) { await g.go(.95, 1.6, { secs: 2 }); await g.act(); } else if (k === 16) g.stand(rnd(8) - 4, 2 + rnd(4), rnd(6)); else if (k === 17) kept(slab.set([PAIRS, MIDDLE, PIECES][rnd(3)], rnd(3) ? {} : { now: true }));
    else if (k === 18) kept(slab.rename(...[['S', 'X'], ['X', 'S'], ['D', 'S']][rnd(3)])); else if (k === 19) kept(slab.rewrite([0, rnd(slab.lines.length)].slice(rnd(2)).map(line => ({ line, body: [null, [], ['a', 'b']][rnd(3)] })))); else if (k === 20) { slab.lock(); assert.equal(f.keys, null); if (rnd(2)) slab.shine(rnd(slab.lines.length)); } else if (k === 21) { slab.lock(false); slab.shine(null); slab.blame(rnd(3) ? null : rnd(slab.lines.length)); }
    else if (k === 22) { g.leave(); assert.ok(waits.every((_, i) => i < waits.length)); assert.equal(slab.busy, false); await g.back(); } else if (k === 23) slab.hurry(); else if (k === 24) slab.write([undefined, null, 1, 9][rnd(4)]); else if (k === 25) slab.load(['S → aS\nS → ε', '', 'D →\nS → XY'][rnd(3)]); else if (f.hands.size) f.finger(rnd(5) - 2, rnd(40) / 10, 0);
    await g.run([.03, .1, .1, .7][rnd(4)]);
    if (slab.writing === null && !f.keys) assert.equal(f.hung, null); assert.equal(!!f.keys, slab.writing !== null); assert.equal(!!f.hung, slab.writing !== null); if (slab.writing === null) assert.equal(g.hero.frozen, false); else assert.ok(!slab.busy && slab.lines[slab.writing].open); assert.ok(slab.lines.every(l => l.body === null || l.body.length <= MOST));
  }
  await g.run(8); assert.equal(slab.busy, false); assert.ok(waits.length > 60 && waits.every(Boolean), 'whoever waits for something of the board gets an answer'); g.leave();
});
