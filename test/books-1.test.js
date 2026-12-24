/* The books «Τι πρέπει να θυμάμαι», «Τα βασικά», «Κανονικές εκφράσεις», «Μαντεύω» and «Τι μένει κανονικό»: every word, machine, expression and equation of
   theirs is worked out again with src/theory. Their pages are looked at in a browser. */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as closure from '../src/courses/k25/books/closure.js';
import * as basics from '../src/courses/k25/books/basics.js';
import { ASKED, PAGES as EXPRESSIONS, TRY } from '../src/courses/k25/books/expressions.js';
import { AB_AND_BA, ENDS_AB, PAGES as GUESSING, SETS } from '../src/courses/k25/books/guessing.js';
import { BOTH_ODD, FORGETS, HAS_ABB, PAGES as MEMORY } from '../src/courses/k25/books/memory.js';
import { about, follow, parts, reach, way } from '../src/courses/k25/books/tries.js';
import { accepts, complement, determinize, differ, isDeterministic, minimize } from '../src/theory/automata.js';
import { accepts as matches, parse, toNFA } from '../src/theory/regex.js';
import { count, upTo } from '../src/theory/words.js';
import { path } from '../src/ui/pages.js';

const AB = ['a', 'b'], SHORT = upTo(AB, 8);
const theory = m => ({ states: m.states.map(s => s.id), alphabet: AB, start: m.start, finals: m.finals, moves: m.moves });
const yes = (m, w) => m.finals.includes(path(m, w).at(-1)), re = (text, w) => matches(parse(text), w);
const text = page => page.html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\u00a0/g, ' ').replace(/\s+/g, ' ');

test('contains abb: each state remembers what is written beside it, and the forgetful one loses ababb', () => {
  const m = theory(HAS_ABB);
  assert.ok(isDeterministic(m)); assert.equal(minimize(m).states.length, 4);
  for (const w of SHORT) {
    const has = w.includes('abb');
    assert.equal(accepts(m, w), has, w);
    assert.equal(path(HAS_ABB, w).at(-1), has ? 'abb' : w.endsWith('ab') ? 'ab' : w.endsWith('a') ? 'a' : 'none', w);
  }
  assert.equal(yes(HAS_ABB, 'ababb'), true); assert.equal(yes(FORGETS, 'ababb'), false);
});

test('February 2015, 1(β): the product is odd', () => {
  assert.ok(isDeterministic(theory(BOTH_ODD))); assert.equal(minimize(theory(BOTH_ODD)).states.length, 4);
  for (const w of SHORT) { assert.equal(yes(BOTH_ODD, w), count(w, 'a') * count(w, 'b') % 2 === 1, w); assert.equal(path(BOTH_ODD, w).at(-1), `${count(w, 'a') % 2}${count(w, 'b') % 2}`); }
});

test('which letter of an expression gives each letter of a word', () => {
  for (const e of [...TRY, ASKED, 'a*(b ∪ ba)']) {
    const letters = [...e].filter(c => AB.includes(c)), m = toNFA(parse(e));
    assert.equal(m.states.length, letters.length + 1, e);
    for (const w of upTo(AB, 6)) {
      const { ok, at, more } = follow(e, w), begun = SHORT.some(v => v.startsWith(w) && re(e, v));
      assert.equal(ok, re(e, w), `${e} ${w}`); assert.equal(more, !ok && begun, `${e} ${w}`);
      at.forEach((k, i) => assert.equal(letters[k], w[i], `${e} ${w}`));
      if (!ok && !more) { assert.ok(SHORT.some(v => v.startsWith(w.slice(0, at.length)) && re(e, v))); assert.ok(!SHORT.some(v => v.startsWith(w.slice(0, at.length + 1)) && re(e, v))); }
    }
  }
});

test('what the book of expressions says about words and expressions', () => {
  for (const w of SHORT) {
    assert.equal(re('(a ∪ b)*aa(a ∪ b)*', w), w.includes('aa')); assert.equal(re('a* ∪ b*', w), !(w.includes('a') && w.includes('b')));
    assert.equal(re('(a ∪ b)*ab', w), w.endsWith('ab')); assert.equal(re('aa*', w), /^a+$/.test(w)); assert.equal(re('∅*', w), w === '');
    assert.equal(re('ab* ∪ b', w), re('(a(b*)) ∪ b', w)); assert.equal(re('(b ∪ ab)*', w), !/a(?!b)/.test(w));
    assert.equal(re(ASKED, w), [...w].every((l, i) => l !== 'a' || w.slice(i + 1, i + 3) === 'bb'), w);
  }
  assert.ok(!re('aa(a ∪ b)*', 'baa') && !re('ab*', 'abab') && re('(ab)*', 'abab') && re('a*b', 'b') && !re('b*(ab)*', 'abb') && re('(b ∪ ab)*', 'abb') && re(ASKED, 'babbbabb'));
  assert.ok(text(EXPRESSIONS[5]).includes(ASKED));
});

test('ends in ab: all places at once, one path that accepts, and the sets of the deterministic machine', () => {
  const m = theory(ENDS_AB), d = determinize(m), set = q => new Set([...q]);
  for (const w of SHORT) {
    const good = way(ENDS_AB, w);
    assert.equal(accepts(m, w), w.endsWith('ab')); assert.equal(!!good, w.endsWith('ab'));
    if (good) { assert.equal(good.length, w.length + 1); [...w].forEach((l, i) => assert.ok(m.moves.some(x => x[0] === good[i] && x[1] === l && x[2] === good[i + 1]))); }
    let at = 'A';
    for (const l of w) at = SETS.find(s => s[0] === at)[l === 'a' ? 1 : 2];
    assert.deepEqual(set(at), new Set(reach(ENDS_AB, w).at(-1)), w); assert.equal(SETS.find(s => s[0] === at)[3], w.endsWith('ab'));
  }
  assert.equal(d.states.length, 3); assert.deepEqual(way(ENDS_AB, 'aab'), ['A', 'A', 'B', 'C']); assert.ok(!reach(ENDS_AB, 'aba').at(-1).includes('C'));
  assert.ok(/⊢ \(q ?0 ?, ab\)/.test(text(GUESSING[3])));
});

test('June 2022, 1(α): both ab and ba, each way for the words it is said to be for', () => {
  const m = theory(AB_AND_BA);
  for (const w of SHORT) {
    const has = w.includes('ab') && w.includes('ba');
    assert.equal(accepts(m, w), has, w);
    /* Without the lower way it still takes the words where ab begins first, and without the upper one the others. */
    for (const [closed, first, other] of [['down', 'ab', 'ba'], ['up', 'ba', 'ab']]) {
      if (has && w.indexOf(first) < w.indexOf(other)) assert.ok(accepts({ ...m, moves: m.moves.filter(x => x[0] !== closed && x[2] !== closed) }, w), `${closed} ${w}`);
    }
  }
});

test('contains ab, and the same machine with its finals swapped', () => {
  const m = theory(closure.HAS_AB), other = { ...m, finals: m.states.filter(q => !m.finals.includes(q)) };
  assert.ok(isDeterministic(m)); assert.equal(differ(other, complement(m)), null);
  for (const w of SHORT) { assert.equal(accepts(m, w), w.includes('ab')); assert.equal(accepts(other, w), !w.includes('ab')); }
});

test('June 2024, 1(β): the equation for L₂ holds wherever a word may lie', () => {
  for (const one of [true, false]) for (const two of [true, false]) assert.equal(((one || two) && !one) || (one && two), two);
});

test('September 2019, 4(δ): only ε is in L', () => {
  for (const w of SHORT) assert.equal([...w].every((l, i) => w[i + 1] === (l === 'a' ? 'b' : 'a')), w === '');
});

test('two sets: what is said about each place of the six numbers', () => {
  for (let k = 0; k < 4 ** 6; k += 7) {
    const place = Object.fromEntries([1, 2, 3, 4, 5, 6].map((n, i) => [n, Math.floor(k / 4 ** i) % 4])), { A, B } = parts(place), inside = (op, f) => assert.ok(about(op, place).includes(` = ${[1, 2, 3, 4, 5, 6].some(f) ? `{${[1, 2, 3, 4, 5, 6].filter(f).join(', ')}}` : '∅'}:`));
    inside('union', n => A.includes(n) || B.includes(n)); inside('both', n => A.includes(n) && B.includes(n)); inside('minus', n => A.includes(n) && !B.includes(n)); inside('not', n => !A.includes(n));
    assert.equal(about('within', place).startsWith('Ναι'), A.every(n => B.includes(n)));
  }
});

test('the pages: six each, short, one thing to try, and one solved question at the end', () => {
  for (const pages of [MEMORY, basics.PAGES, EXPRESSIONS, GUESSING, closure.PAGES]) {
    assert.equal(pages.length, 6); assert.match(pages[5].html, /asked-of[\s\S]*class="answer"/); assert.ok(pages[1].live);
    for (const p of pages) {
      assert.equal(!!p.live, /class="live/.test(p.html), p.title); assert.doesNotMatch(text(p), /undefined|NaN|\[\[|\]\]|δωμάτι|πόρτα|πιόνι|_|««|»»/, p.title);
      assert.ok(text(p).split(' ').length < 190, `${p.title}: ${text(p).split(' ').length} words`);
    }
  }
});
