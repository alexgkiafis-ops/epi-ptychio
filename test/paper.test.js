/* The sheet of June 2026 and the books of the coast: whatever they say about a word, a machine or an equation is worked out again here.
   Neither needs a page: the drawing and the reader are looked at in a browser. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { GATE, NOT_AA, PAGES as MACHINE } from '../src/courses/k25/books/automaton.js';
import { BOOKS } from '../src/courses/k25/books/list.js';
import { PAGES as WORDS } from '../src/courses/k25/books/words.js';
import { TOLLS, TURNSTILE } from '../src/courses/k25/coast/play.js';
import { JUNE_1A } from '../src/courses/k25/sheets/june.js';
import { accepts, differ, minimize } from '../src/theory/automata.js';
import { LANGUAGES } from '../src/theory/languages.js';
import { count, upTo } from '../src/theory/words.js';
import { flat, tells } from '../src/ui/flat.js';
import { layout, merge } from '../src/ui/drawing.js';
import { path } from '../src/ui/pages.js';
import { books } from '../src/ui/sheet.js';

const AB = ['a', 'b'], SHORT = upTo(AB, 7);
const theory = m => ({ states: m.states.map(s => s.id), alphabet: m.alphabet, start: m.start, finals: m.finals, moves: m.moves });
const yes = (m, w) => m.finals.includes(path(m, w).at(-1));
const text = page => page.html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

test('the machine of the tolls is the language of the question', () => {
  const rule = w => !/(^|a)a/.test(w), m = flat(TOLLS, { names: JUNE_1A.names });
  for (const w of SHORT) { assert.equal(yes(m, w), rule(w), w); assert.equal(accepts(theory(m), w), rule(w), w); }
  assert.deepEqual(m.states.map(s => s.name), ['q_0', 'q_1', 'q_2']);
});

test('what the sheet says to a wrong circle is so: the word is judged one way by the right machine and the other way by his', () => {
  const m = flat(TOLLS), rule = w => !/(^|a)a/.test(w);
  assert.deepEqual(Object.keys(JUNE_1A.wrong.start).sort(), m.states.map(s => s.id).filter(id => id !== m.start).sort(), 'every wrong start has its word');
  assert.deepEqual(Object.keys(JUNE_1A.wrong.final), m.states.map(s => s.id).filter(id => !m.finals.includes(id)));
  for (const [start, { word, says }] of Object.entries(JUNE_1A.wrong.start)) { const his = yes({ ...m, start }, word); assert.notEqual(his, rule(word)); assert.equal(!says.includes('δεν θα ήταν'), his, says); }
  for (const [id, { word }] of Object.entries(JUNE_1A.wrong.final)) { assert.equal(rule(word), false); assert.equal(yes({ ...m, finals: [...m.finals, id] }, word), true); }
});

test('for a machine without written answers, the word that shows the mistake is found', () => {
  const m = flat(TOLLS);
  for (const start of ['open', 'alarm']) assert.equal(tells(m, { start }).word, JUNE_1A.wrong.start[start].word);
  assert.equal(tells(m, { finals: [...m.finals, 'alarm'] }).word, 'a'); assert.equal(tells(m, {}), null);
  for (const start of ['one', 'two']) { const { word, says } = tells(NOT_AA, { start }); assert.notEqual(yes({ ...NOT_AA, start }, word), yes(NOT_AA, word)); assert.equal(says.includes('ΝΑΙ'), yes(NOT_AA, word)); }
});

test('the sheet: every piece of the formula is explained once, and every blank arrow is one of the machine', () => {
  const ids = JUNE_1A.formula.map(f => f[0]), shown = JUNE_1A.steps.flatMap(s => s.show);
  assert.deepEqual([...new Set(ids)].sort(), [...new Set(shown)].sort()); assert.equal(shown.length, new Set(shown).size);
  const all = merge(TOLLS.moves, AB).map(a => `${a.from} ${a.to}`);
  for (const b of JUNE_1A.blank) assert.ok(all.includes(b.join(' ')), b.join());
  assert.ok(ids.includes(JUNE_1A.over));
});

test('a machine on the ground and on paper: the same places, seen from where the reader stands', () => {
  for (const g of [TOLLS, TURNSTILE]) {
    const m = flat(g), at = id => m.states.find(s => s.id === id), was = id => g.states.find(s => s.id === id);
    for (const a of g.states) for (const b of g.states) assert.ok(Math.abs(Math.hypot(at(a.id).x - at(b.id).x, at(a.id).y - at(b.id).y) - Math.hypot(was(a.id).x - was(b.id).x, was(a.id).y - was(b.id).y)) < .01);
    assert.ok(layout({ ...m, pad: .3 }).box.w > 5);
  }
  const east = flat({ ...TURNSTILE, face: Math.PI / 2 });
  assert.notDeepEqual(east.states.map(s => [s.x, s.y]), flat(TURNSTILE).states.map(s => [s.x, s.y]));
});

test('the book of the turnstile: abb and ba, step by step, and the words that end in b', () => {
  assert.deepEqual(path(GATE, 'abb'), ['locked', 'locked', 'open', 'open']); assert.equal(yes(GATE, 'abb'), true);
  assert.deepEqual(path(GATE, 'ba'), ['locked', 'open', 'locked']); assert.equal(yes(GATE, 'ba'), false);
  assert.equal(yes(GATE, ''), false); assert.deepEqual(path(GATE, 'aa'), ['locked', 'locked', 'locked']);
  for (const w of SHORT) assert.equal(yes(GATE, w), w.endsWith('b'), w);
  const chain = text(MACHINE[3]);
  assert.match(chain.replace(/\s/g, ''), /\(q0,abb\)⊢\(q0,bb\)⊢\(q1,b\)⊢\(q1,ε\)/);
});

test('the solved question of 2015: the machine drawn there takes exactly the words that do not end in aa, with no state too many', () => {
  const has = LANGUAGES.notEndingAa.has, m = theory(NOT_AA);
  for (const w of SHORT) { assert.equal(accepts(m, w), has(w), w); const tail = /a*$/.exec(w)[0].length; assert.equal(path(NOT_AA, w).at(-1), ['none', 'one', 'two'][Math.min(2, tail)], w); }
  assert.equal(minimize(m).states.length, 3); assert.equal(differ(m, minimize(m)), null);
});

test('the solved question of 2016: xay is never ybx, because of the a', () => {
  const some = upTo(AB, 5);
  for (const x of some) for (const y of some) { assert.notEqual(x + 'a' + y, y + 'b' + x); assert.equal(count(x + 'a' + y, 'a'), count(y + 'b' + x, 'a') + 1); }
});

test('each book has six pages with a title, something to try, and no metaphor for a machine', async () => {
  for (const [id, b] of Object.entries(BOOKS)) {
    const { PAGES } = await b.load();
    assert.equal(PAGES.length, 6, id);
    for (const p of PAGES) {
      assert.ok(p.title && text(p).length > 40, p.title); assert.equal(!!p.live, /class="live/.test(p.html), p.title);
      assert.doesNotMatch(text(p), /undefined|NaN|\[\[|\]\]|δωμάτι|πόρτα|τρένο|_/, p.title);
      assert.ok(text(p).split(' ').length < 190, `${p.title}: ${text(p).split(' ').length} words`);
    }
    assert.ok(PAGES.some(p => p.live));
  }
  assert.ok(WORDS.length && MACHINE.length);
});

test('the shelf shows what is there, and says nothing of what is not', () => {
  const html = books([{ id: 'words', title: '<b>', about: 'x', fresh: true }]);
  assert.ok(html.includes('&lt;b&gt;') && html.includes('νέο') && html.includes('data-read="words"'));
  assert.doesNotMatch(books([]), /\d|λείπ/);
});
