/* The books on pumping, grammars, the stack machine, the classes and question 4: whatever they say about a word, a grammar or a machine is worked out
   again here, and so is what one can try in them. How they look is seen in a browser. */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as classes from '../src/courses/k25/books/classes.js';
import * as grammars from '../src/courses/k25/books/grammars.js';
import * as pumping from '../src/courses/k25/books/pumping.js';
import * as stack from '../src/courses/k25/books/stack.js';
import * as truefalse from '../src/courses/k25/books/truefalse.js';
import { cut, forms, go, growth, moveText, pump, signsFor } from '../src/courses/k25/books/works.js';
import { accepts, isDeterministic } from '../src/theory/automata.js';
import * as G from '../src/theory/grammar.js';
import { contextFree, regular } from '../src/theory/pumping.js';
import * as P from '../src/theory/pushdown.js';
import { count, reverse, upTo } from '../src/theory/words.js';

const AB = ['a', 'b'], ABC = ['a', 'b', 'c'], BOOKS = { pumping, grammars, stack, classes, truefalse };
const text = page => page.html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const same = (rules, alphabet, n, rule) => { const g = G.parse(rules, alphabet); for (const w of upTo(alphabet, n)) assert.equal(G.accepts(g, w), rule(w), `${rules}: ${w || 'ε'}`); };
const powers = (w, re) => { const m = re.exec(w); return m && m.slice(1).map(x => x.length); };
const equal3 = w => { const p = powers(w, /^(a*)(b*)(c*)$/); return !!p && p[0] === p[1] && p[1] === p[2]; };

test('six pages each, short enough, with something to try, and nothing left undone in the text', () => {
  for (const [id, { PAGES }] of Object.entries(BOOKS)) {
    assert.equal(PAGES.length, 6, id);
    for (const p of PAGES) {
      const words = text(p).split(' ').length;
      assert.ok(words < 190, `${id}, ${p.title}: ${words} words`); assert.equal(!!p.live, /class="live/.test(p.html), p.title);
      assert.doesNotMatch(text(p), /undefined|NaN|\[\[|\]\]|_|\^|δωμάτι|πόρτα|τρένο/, `${id}, ${p.title}`);
    }
    assert.ok(PAGES.some(p => p.live)); assert.match(PAGES[5].html, /asked-of/);
  }
});

test('a word cut in pieces and written again', () => {
  assert.deepEqual(cut('aaabbb', [['y', 1, 1]]), [['x', 'a'], ['y', 'a'], ['z', 'abbb']]);
  assert.deepEqual(cut('aabbcc', [['v', 1, 1], ['y', 3, 1]]), [['u', 'a'], ['v', 'a'], ['x', 'b'], ['y', 'b'], ['z', 'cc']]);
  assert.deepEqual([0, 1, 2, 3].map(i => pump('aabbcc', [['v', 1, 1], ['y', 3, 1]], i)), ['abcc', 'aabbcc', 'aaabbbcc', 'aaaabbbbcc']);
  assert.equal(signsFor([['y', 0, 1]], 2), 'xy^2z'); assert.equal(signsFor([['v', 0, 1], ['y', 1, 1]], 0), 'uv^0xy^0z');
});

test('pumping: every place of the y takes the word out, a^nb^n and a^nba^n win, (ab)^n and a*b* do not', () => {
  const { word, first, has } = pumping.TRY;
  for (let at = 0; at < first; at++) for (let l = 1; at + l <= first; l++) for (const i of [0, 2, 3]) assert.equal(has(pump(word, [['y', at, l]], i)), false);
  const same_ = w => count(w, 'a') === count(w, 'b'), rest = w => /^a*b*$/.test(w);
  for (let n = 1; n < 7; n++) {
    assert.equal(regular.beats(same_, 'a'.repeat(n) + 'b'.repeat(n), n), true);
    if (n > 1) assert.equal(regular.beats(same_, 'ab'.repeat(n), n), false);
    for (const w of ['a'.repeat(n) + 'b', 'b'.repeat(n), 'a' + 'b'.repeat(n)]) for (let i = 0; i < 6; i++) assert.ok(rest(pump(w, [['y', 0, 1]], i)));
  }
  /* m ≤ k: out only with more. */
  const less = w => { const p = powers(w, /^(a*)(b*)$/); return !!p && p[0] <= p[1]; };
  assert.ok(less(pump('aaabbb', [['y', 0, 2]], 0)) && !less(pump('aaabbb', [['y', 0, 2]], 2)));
});

test('the question of 2019: a^mbwa^m', () => {
  const has = w => { const m = w.indexOf('b'); return m >= 0 && w.length - m - 1 >= m && w.endsWith('a'.repeat(m)); };
  const slow = w => Array.from({ length: w.length }, (_, m) => m).some(m => 2 * m + 1 <= w.length && w.startsWith('a'.repeat(m) + 'b') && w.endsWith('a'.repeat(m)));
  for (const w of upTo(AB, 9)) assert.equal(has(w), slow(w), w);
  for (let n = 1; n < 7; n++) {
    const s = 'a'.repeat(n) + 'b' + 'a'.repeat(n);
    assert.equal(regular.beats(has, s, n), true);
    for (let r = 1; r <= n; r++) { assert.equal(has(pump(s, [['y', 0, r]], 2)), false); assert.equal(has(pump(s, [['y', 0, r]], 0)), true); }
  }
});

test('grammars: what each of them is said to make', () => {
  const pairs = w => { const p = powers(w, /^(a*)(b*)$/); return !!p && p[0] === p[1]; }, two = w => { const p = powers(w, /^(a*)(b*)$/); return !!p && 2 * p[0] === p[1]; };
  same('S → aSb | ε', AB, 8, pairs); same('S → aSbb | ε', AB, 9, two);
  const g = s => G.parse(s, AB), makes = (s, w) => G.accepts(g(s), w);
  assert.ok(makes('S → aS | Sbb | ε', 'a') && makes('S → aS | bS | ε', 'ba') && makes('S → abS | ε', 'abab') && !makes('S → aSb | ε', 'abab'));
  same('S → AB\nA → aA | ε\nB → bB | ε', AB, 7, w => /^a*b*$/.test(w));
  assert.deepEqual(G.words(g('S → TT\nT → a | b'), 4), ['aa', 'ab', 'ba', 'bb']); assert.equal(G.isEmpty(g('S → aSb')), true);
});

test('the question of 2020: the grammar makes a^{3n}b^{2n}c^kd^{2k} and nothing else', () => {
  const g = G.parse(grammars.SOLVED.join('\n'), [...'abcd']), is = w => { const p = powers(w, /^(a*)(b*)(c*)(d*)$/); return !!p && 2 * p[0] === 3 * p[1] && p[3] === 2 * p[2]; };
  for (const w of upTo([...'abcd'], 7)) assert.equal(G.accepts(g, w), is(w), w);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) for (let k = 0; k < 4; k++) for (let l = 0; l < 7; l++) { const w = 'a'.repeat(i) + 'b'.repeat(j) + 'c'.repeat(k) + 'd'.repeat(l); assert.equal(G.accepts(g, w), is(w), w); }
});

test('from S to a word, a rule at a time, and the tree that belongs to it', () => {
  assert.deepEqual(forms(grammars.RULES, [0, 0, 1]), ['S', 'aSb', 'aaSbb', 'aabb']);
  const leaves = n => n.kids ? n.kids.map(leaves).join('') : n.symbol, mixed = [['S', 'AB'], ['A', 'aA'], ['A', ''], ['B', 'b']], steps = [0, 1, 2, 3];
  assert.equal(leaves(growth(grammars.RULES, [0, 0, 1])), 'aaεbb'); assert.equal(leaves(growth(mixed, steps)).replace('ε', ''), forms(mixed, steps).at(-1));
  assert.match(text(grammars.PAGES[3]), /S ⇒ aSb ⇒ aaSbb ⇒ aabb/);
});

test('the stack machine to try: a^nb^n, one way to go at most, and the same verdicts as the theory', () => {
  assert.deepEqual(P.problems(stack.PAIRS), []);
  for (const w of upTo(AB, 9)) { const p = powers(w, /^(a*)(b*)$/), yes = !!p && p[0] === p[1]; assert.equal(P.accepts(stack.PAIRS, w), yes, w); assert.equal(go(stack.PAIRS, w).ok, yes, w); }
  assert.deepEqual(go(stack.PAIRS, 'aabb').rows.map(r => [r.state, r.left, r.stack]), [['s', 'aabb', ''], ['s', 'abb', 'a'], ['s', 'bb', 'aa'], ['f', 'b', 'a'], ['f', '', '']]);
  assert.equal(go(stack.PAIRS, 'aab').why, 'stack'); assert.equal(go(stack.PAIRS, 'abb').why, 'stuck'); assert.equal(moveText(stack.PAIRS.moves[0]), '((s, a, ε), (s, a))');
});

test('the question of 2018: w1#w2 with w2 longer by one', () => {
  assert.deepEqual(P.problems(stack.LONGER), []);
  for (const w of upTo(['0', '1', '#'], 8)) { const p = w.split('#'), yes = p.length === 2 && p[0].length === p[1].length - 1; assert.equal(P.accepts(stack.LONGER, w), yes, w); assert.equal(go(stack.LONGER, w).ok, yes, w); }
});

test('classes: no cut keeps aabbcc inside with i = 2, and the word of the proof wins', () => {
  const { word, has } = classes.TRY, n = word.length;
  for (const w of upTo(ABC, 6)) assert.equal(has(w), equal3(w), w);
  for (let a = 0; a <= n; a++) for (let l = 0; a + l <= n; l++) for (let b = a + l; b <= n; b++) for (let m = 0; b + m <= n; m++) if (l + m) assert.equal(has(pump(word, [['v', a, l], ['y', b, m]], 2)), false);
  for (let k = 1; k < 4; k++) assert.equal(contextFree.beats(equal3, 'a'.repeat(k) + 'b'.repeat(k) + 'c'.repeat(k), k), true);
  same('S → AC\nA → aAb | ε\nC → cC | ε', ABC, 6, w => { const p = powers(w, /^(a*)(b*)(c*)$/); return !!p && p[0] === p[1]; });
});

test('the question of 2024: the grammar makes a^ib^jc^k with i ≠ j or j ≠ k, and what is left of a*b*c* is a^nb^nc^n', () => {
  const g = G.parse(classes.SOLVED.join('\n'), ABC), order = w => /^a*b*c*$/.test(w);
  for (const w of upTo(ABC, 7)) { const p = powers(w, /^(a*)(b*)(c*)$/); assert.equal(G.accepts(g, w), !!p && (p[0] !== p[1] || p[1] !== p[2]), w); assert.equal(!G.accepts(g, w) && order(w), equal3(w), w); }
});

test('question 4: the equations, the grammar, and the seven remainders', () => {
  const { left, right } = truefalse.TRY, all = upTo(AB, 10);
  assert.deepEqual(all.filter(u => left(u) === right(u)), ['', 'ab', 'abab', 'ababab', 'abababab', 'ababababab']);
  for (let k = 0; k < 5; k++) { const u = 'ba'.repeat(k) + 'b'; assert.equal(reverse(u), u); assert.equal(reverse(u) + 'ab', 'ba' + u); }
  same('S → aSa | bSb | aTb | bTa\nT → aT | bT | ε', AB, 8, w => w !== reverse(w));
  const digits = [...'0123456789'], states = [...'0123456'], by7 = { alphabet: digits, states, start: '0', finals: ['0'], moves: states.flatMap(q => digits.map(d => [q, d, String((q * 10 + +d) % 7)])) };
  assert.ok(isDeterministic(by7)); for (let n = 1; n < 2000; n++) assert.equal(accepts(by7, String(n)), n % 7 === 0);
  assert.equal(truefalse.SOLVED.filter(s => s[1]).length, 3);
});
