/* The machines that stand at the tower (src/courses/k25/land): a Turing machine as a ribbon, a tape that runs, plates on a bench. No picture. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { code, createRun, line, rule, view } from '../src/courses/k25/land/tapes.js';
import { createPlates } from '../src/courses/k25/land/plates.js';
import { run } from '../src/theory/turing.js';

const A = { symbols: ['a'], states: ['s', 'q', 'h'], start: 's', halts: ['h'], moves: [['s', '⊔', 'q', '→'], ['q', 'a', 'q', '→'], ['q', '⊔', 'h', '⊔']] };
const B = { symbols: ['a'], states: ['s', 'q'], start: 's', halts: [], moves: [['s', '⊔', 'q', '→'], ['q', 'a', 'q', '→'], ['q', '⊔', 'q', 'a']] };

test('a machine as a word, as in slides 10, pages 4 and 5', () => {
  const m = { symbols: ['a'], states: ['s', 'q', 'h'], start: 's', halts: ['h'], moves: [['s', 'a', 'q', '⊔'], ['s', '⊔', 'h', '⊔'], ['s', '▷', 's', '→'], ['q', 'a', 's', 'a'], ['q', '⊔', 's', '→'], ['q', '▷', 'q', '→']] }, c = code(m);
  assert.deepEqual(c.states, { s: 'q00', q: 'q01', h: 'q11' });
  assert.deepEqual(c.symbols, { '⊔': 'a000', '▷': 'a001', '←': 'a010', '→': 'a011', a: 'a100' });
  assert.equal(c.pieces[0], '(q00, a100, q01, a000)'); assert.equal(c.pieces.at(-1), '(q01, a001, q01, a011)');
});

test('the ribbons of Α and Β differ only in their last piece', () => {
  assert.equal(code(A).text, '(q00, a000, q01, a011), (q01, a100, q01, a011), (q01, a000, q11, a000)');
  assert.equal(code(B).text, '(q00, a000, q01, a011), (q01, a100, q01, a011), (q01, a000, q01, a100)');
  assert.equal(rule(A.moves[0]), 'δ(s, ⊔) = (q, →)'); assert.equal(line(A, 'q', '⊔'), 2);
});

test('no two states and no two signs have the same number', () => {
  for (let n = 1; n < 12; n++) {
    const states = Array.from({ length: n }, (_, i) => `p${i}`), c = code({ symbols: [...'abcde'.slice(0, n % 5)], states: [...states, 'h', 'n'], start: 'p0', halts: ['h', 'n'], moves: [] });
    for (const o of [c.states, c.symbols]) { assert.equal(new Set(Object.values(o)).size, Object.keys(o).length); assert.equal(new Set(Object.values(o).map(v => v.length)).size, 1); }
    assert.match(c.states.p0, /^q0+$/); assert.match(c.states.n, /^q1+$/);
  }
});

test('the tape runs as the theory does, and says which line it carries out', () => {
  for (const [w, n] of [['', 2], ['a', 3], ['aa', 4], ['aaa', 5]]) {
    const r = createRun(A, w), lines = []; while (r.step()) lines.push(r.line);
    assert.equal(r.steps, n); assert.equal(r.steps, run(A, w).steps); assert.ok(r.halted && !r.stuck); assert.equal(r.next, -1);
    assert.deepEqual(lines, [0, ...[...w].map(() => 1), 2]); assert.equal(r.step(), false);
  }
  const b = createRun(B, 'aa', { after: 400 });
  assert.equal(b.steps, 400); assert.ok(!b.halted && !b.stuck); assert.equal(run(B, 'aa').end, 'loop');
  assert.ok(b.tape.length > b.head, 'the square under the head exists');
});

test('the head never leaves the window', () => {
  const b = createRun(B, 'aa'); let first = 0;
  for (let i = 0; i < 300; i++) { b.step(); const was = first; first = view({ head: b.head, first }, 12); assert.ok(b.head - first >= 1 && b.head - first <= 9); assert.ok(first - was <= 1); }
  first = 20; for (let head = 25; head >= 0; head--) { first = view({ head, first }, 12); assert.ok(first >= 0 && head >= first); }
});

const D = { slots: [{ id: 'ask', fixed: 'Ρώτα' }, { id: 'yes' }, { id: 'no' }], plates: [{ id: 'run' }, { id: 'stop' }] };
test('plates: take, lay, change, lift, back', () => {
  const log = [], h = createPlates(D, { on: Object.fromEntries(['take', 'lay', 'drop', 'clear'].map(k => [k, e => log.push([k, e])])) });
  assert.deepEqual(h.missing, ['yes', 'no']); assert.equal(h.lay('yes'), false, 'nothing is held'); assert.equal(h.take('ask'), false);
  assert.ok(h.take('run')); assert.equal(h.take('stop'), false, 'one at a time'); assert.equal(h.lay('ask'), false, 'it is screwed on'); assert.ok(h.lay('yes'));
  assert.ok(h.take('run'), 'there are as many as places'); assert.ok(h.lay('no')); assert.deepEqual(h.read(), { yes: 'run', no: 'run' });
  h.take('stop'); h.lay('no'); assert.deepEqual(log.at(-1), ['lay', { slot: 'no', plate: 'stop', was: 'run' }]); assert.equal(h.held, null);
  assert.ok(h.lift('yes')); assert.equal(h.held, 'run'); assert.deepEqual(h.missing, ['yes']); assert.ok(h.drop()); assert.equal(h.drop(), false); assert.equal(h.lift('yes'), false);
  h.lock(); assert.equal(h.take('run') || h.lift('no') || h.clear(), false); h.lock(false); assert.ok(h.clear()); assert.deepEqual(h.read(), { yes: null, no: null });
});

test('plates come back from a text, and a broken one is empty', () => {
  const a = createPlates(D), b = createPlates(D);
  a.take('run'); a.lay('yes'); a.take('stop'); b.load(a.text());
  assert.deepEqual(b.read(), { yes: 'run', no: null }); assert.equal(b.held, null);
  for (const t of ['', '{', 'null', '[]', '3', undefined, '{"yes":"nothing","ask":"run"}']) { b.load(t); assert.deepEqual(b.read(), { yes: null, no: null }); }
});
