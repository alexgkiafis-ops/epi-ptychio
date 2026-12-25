/* The errands of Ρολογάδες and of the Wheel (docs/places/town.md, docs/places/wheel.md), before any of them is built: is every language the one of the old exam, is the automaton
   that the document names right and the smallest there is, and does every mistake that it expects fail on exactly the word it says. The tables of the two documents are held against this
   list, so whoever changes a row there changes it here. When the errands are built, ERRANDS moves to src/courses/k25/town/errands.js as it is, and this file imports it. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { accepts, differ, isDeterministic, minimize, product } from '../src/theory/automata.js';
import { LANGUAGES } from '../src/theory/languages.js';
import { beats, pump, splits } from '../src/theory/pumping.js';
import { parse, toNFA } from '../src/theory/regex.js';
import { show, upTo } from '../src/theory/words.js';

const AB = ['a', 'b'], A = ['a'];
/** rows: { state: [where a leads, where b leads] }, the first one is where it begins. */
const dfa = (alphabet, rows, finals) => ({ alphabet, states: Object.keys(rows), start: Object.keys(rows)[0], finals, moves: Object.entries(rows).flatMap(([q, to]) => alphabet.map((l, i) => [q, l, to[i]])) });
const ring = (n, letter, alphabet = AB) => dfa(alphabet, Object.fromEntries(Array.from({ length: n }, (_, i) => [`${letter}${i}`, alphabet.map(l => `${letter}${l === letter ? (i + 1) % n : i}`)])), [`${letter}0`]);
/* p12: the outer ring has gone on one place, the inner one two. (A name of digits only would be sorted by JS, and the first one would not be p00.) */
const grid = finals => dfa(AB, Object.fromEntries([0, 1, 2].flatMap(i => [0, 1, 2].map(j => [`p${i}${j}`, [`p${(i + 1) % 3}${j}`, `p${i}${(j + 1) % 3}`]]))), finals);
const expr = (text, alphabet = AB) => toNFA(parse(text, alphabet), alphabet);

const FOUNTAIN = { A0: ['A1', 'B1'], A1: ['A0', 'B0'], B0: ['X', 'B1'], B1: ['X', 'B0'], X: ['X', 'X'] };
const WEATHER = { s: ['A', 'B'], A: ['A', 'AB'], B: ['BA', 'B'], AB: ['ABA', 'AB'], BA: ['BA', 'BAB'], ABA: ['ABA', 'X'], BAB: ['X', 'BAB'], X: ['X', 'X'] };

/* says: what the wrong one answers on that word. The right answer is the other one. */
export const ERRANDS = [
  { n: 1, id: 'cuckoo', place: 'town', lang: 'oddPlusOdd', exam: '6/2015 1α', circles: 3, right: dfa(A, { q0: ['q1'], q1: ['q2'], q2: ['q1'] }, ['q2']),
    wrong: [{ word: '', says: true, m: dfa(A, { q0: ['q1'], q1: ['q0'] }, ['q0']) }, { word: 'a', says: true, m: dfa(A, { q0: ['q1'], q1: ['q2'], q2: ['q1'] }, ['q1']) }, { word: 'aaa', says: true, m: dfa(A, { q0: ['q1'], q1: ['q2'], q2: ['q2'] }, ['q2']) }] },
  { n: 2, id: 'fountain', place: 'town', lang: 'evenTotal', exam: '9/2016 1α', circles: 5, right: dfa(AB, FOUNTAIN, ['A0', 'B0']),
    wrong: [{ word: 'ab', says: false, m: dfa(AB, { ...FOUNTAIN, A1: ['A0', 'B1'] }, ['A0', 'B0']) }] },
  { n: 3, id: 'musicbox', place: 'town', lang: 'twoBAfterA', exam: '6/2019 1α', circles: 4, written: '(b ∪ abb)*', right: expr('(b ∪ abb)*'), also: ['b*(abbb*)*'],
    wrong: [{ word: 'b', says: false, m: expr('(abb)*') }, { word: 'ab', says: true, m: expr('(b ∪ ab)*') }, { word: 'a', says: true, m: expr('(a ∪ b)*') }] },
  { n: 4, id: 'weather', place: 'town', lang: 'abAndBaOnce', exam: '9/2024 1α', circles: 8, right: dfa(AB, WEATHER, ['ABA', 'BAB']),
    wrong: [{ word: 'ab', says: true, m: dfa(AB, WEATHER, ['AB', 'ABA', 'BAB']) }, { word: 'ababa', says: true, m: dfa(AB, { ...WEATHER, ABA: ['ABA', 'AB'] }, ['ABA', 'BAB']) }] },
  { n: 5, id: 'carousel', place: 'town', lang: 'productBy3', exam: '6/2017 1β', circles: 9, right: grid(['p00', 'p01', 'p02', 'p10', 'p20']),
    wrong: [{ word: 'a', says: false, m: grid(['p00']) }, { word: '', says: false, m: grid(['p01', 'p02', 'p10', 'p20']) }] },
  { n: 6, id: 'gears', place: 'town', lang: 'equalAb', exam: '9/2006 1α', teeth: [3, 5, 8] },
  { n: 7, id: 'buckets', place: 'wheel', lang: 'by3And5', exam: '9/2008 1α', circles: 15, right: ring(15, 'a', A), wrong: [{ word: 'aaa', says: true, m: ring(3, 'a', A) }, { word: 'aaaaa', says: true, m: ring(5, 'a', A) }] }
];

const words = alphabet => upTo(alphabet, alphabet.length === 1 ? 64 : 11);

for (const e of ERRANDS.filter(e => e.right)) test(`${e.n} ${e.id}: ${e.lang} is what the document builds`, () => {
  const L = LANGUAGES[e.lang];
  assert.ok(L, `no language ${e.lang}`); assert.equal(L.kind, 'regular');
  const year = e.exam.match(/(\d+)\/(\d+) (\S+)/); assert.ok(L.asked.includes(`${year[2]}-${year[1].padStart(2, '0')} ${year[3]}`), `${e.lang} was asked in ${L.asked}, not in ${e.exam}`);
  for (const w of words(L.alphabet)) assert.equal(accepts(e.right, w), L.has(w), `on ${show(w)}`);
  assert.equal(differ(e.right, expr(L.regex, L.alphabet)), null, 'not the language of the expression in src/theory/languages.js');
  assert.equal(minimize(e.right).states.length, e.circles, 'the smallest automaton has another number of circles');
  if (isDeterministic(e.right)) { assert.equal(e.right.states.length, e.circles, 'what the document draws is not the smallest one'); }
  if (!e.written) assert.ok(isDeterministic(e.right), 'what the document draws has to be deterministic');
  for (const text of e.also ?? []) assert.equal(differ(e.right, expr(text, L.alphabet)), null, `${text} is another language`);
  for (const { word, says, m } of e.wrong) {
    const d = differ(m, e.right);
    assert.equal(d?.word, word, `the mistake fails first on ${show(d?.word ?? '?')}, not on ${show(word)}`); assert.equal(d.a, says); assert.equal(L.has(word), !says);
  }
});

test('5 carousel: two rings of three are the nine circles, and the door opens when either stands at its mark', () => {
  const both = product(ring(3, 'a'), ring(3, 'b'), 'or'), e = ERRANDS[4];
  assert.equal(both.states.length, 9); assert.equal(differ(both, e.right), null);
  /* #a · #b is a multiple of 3 exactly when one of the two is: that is the step the paper asks for */
  for (const w of words(AB)) { const a = [...w].filter(l => l === 'a').length, b = w.length - a; assert.equal(a * b % 3 === 0, a % 3 === 0 || b % 3 === 0); }
});

test('6 gears: whatever number of teeth he names, aᴺbᴺ wins, and one more turn of the loop is enough', () => {
  const L = LANGUAGES.equalAb, e = ERRANDS[5];
  assert.equal(L.kind, 'context-free'); assert.ok(L.asked.includes('2006-09 1α'));
  for (const n of e.teeth) {
    const w = 'a'.repeat(n) + 'b'.repeat(n);
    assert.equal(L.winner(n), w); assert.ok(L.has(w)); assert.equal(beats(L.has, w, n), true);
    for (const cut of splits(w, n)) { assert.match(cut.y, /^a+$/); assert.equal(L.has(pump(cut, 2)), false); assert.equal(L.has(pump(cut, 0)), false); }
  }
});

test('7 buckets: a wheel of three and a wheel of five together are the fifteen buckets', () => {
  const both = product(ring(3, 'a', A), ring(5, 'a', A), 'and');
  assert.equal(both.states.length, 15); assert.equal(differ(both, ERRANDS[6].right), null); assert.equal(differ(expr('(a^15)*', A), ERRANDS[6].right), null);
});

test('the tables of the two documents say what is checked here', () => {
  for (const place of ['town', 'wheel']) {
    const text = readFileSync(new URL(`../docs/places/${place}.md`, import.meta.url), 'utf8');
    for (const e of ERRANDS.filter(e => e.place === place)) {
      const row = text.split('\n').find(l => l.startsWith(`| ${e.n} |`));
      assert.ok(row, `${place}.md has no row for errand ${e.n}`);
      assert.ok(row.includes(`\`${e.lang}\``), `row ${e.n} does not name ${e.lang}`); assert.ok(row.includes(e.exam), `row ${e.n} does not name ${e.exam}`);
      if (e.circles) assert.match(row, new RegExp(`(^|\\D)${e.circles} κύκλ`), `row ${e.n} does not say ${e.circles} circles`);
      for (const { word } of e.wrong ?? []) assert.ok(row.includes(`**${show(word)}**`), `row ${e.n} does not show the word ${show(word)}`);
      for (const n of e.teeth ?? []) assert.ok(row.includes(String(n)), `row ${e.n} does not name ${n} teeth`);
    }
  }
});
