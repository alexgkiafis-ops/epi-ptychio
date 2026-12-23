import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES } from '../src/theory/languages.js';
import { upTo } from '../src/theory/words.js';
import * as FA from '../src/theory/automata.js';
import * as Regex from '../src/theory/regex.js';
import * as Grammar from '../src/theory/grammar.js';
import * as pumping from '../src/theory/pumping.js';

const all = Object.entries(LANGUAGES), L = LANGUAGES, range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/* How long the words get, by the size of the alphabet: the longest list has 11111 of them. */
const LONG = { 1: 130, 2: 10, 3: 7, 4: 6, 6: 5, 10: 4, 11: 3 }, SHORT = { 1: 40, 2: 9, 3: 7, 4: 6, 6: 5 };
/* Lists of words are compared as text, and the message is cut short: the diff that assert.deepEqual makes of two long lists can take GBs. */
const same = (got, want, about) => { const [x, y] = [got, want].map(list => JSON.stringify(list)); assert.ok(x === y, `${about}\ngot  ${x.slice(0, 300)}\nwant ${y.slice(0, 300)}`); };
const lists = new Map();
const words = (alphabet, n = LONG[alphabet.length]) => { const key = alphabet.join('') + n; if (!lists.has(key)) lists.set(key, upTo(alphabet, n)); return lists.get(key); };
const machines = new Map();
/* The machine of the regex if there is one, else the entry's own. Smallest, deterministic and complete. */
const machine = id => { if (!machines.has(id)) { const { regex, alphabet, machine } = L[id]; machines.set(id, FA.canonical(regex === undefined ? machine : Regex.toNFA(Regex.parse(regex, alphabet), alphabet))); } return machines.get(id); };

/** The first word of the list on which a deterministic machine and has() disagree. The list is in shortlex order, so a word comes after its beginning. */
function disagreement(m, has, list) {
  const next = new Map(m.states.map(q => [q, {}])), at = new Map([['', m.start]]), finals = new Set(m.finals);
  for (const [p, s, q] of m.moves) next.get(p)[s] = q;
  for (const w of list) {
    if (w) at.set(w, next.get(at.get(w.slice(0, -1)))[w.at(-1)]);
    if (finals.has(at.get(w)) !== has(w)) return w;
  }
  return null;
}

test('every entry is filled in properly', () => {
  const texts = new Set();
  for (const [id, l] of all) {
    assert.ok(['finite', 'regular', 'context-free', 'decidable'].includes(l.kind), id);
    assert.ok(l.text && l.alphabet.length && new Set(l.alphabet).size === l.alphabet.length && l.alphabet.every(s => s.length === 1), id);
    assert.ok(!texts.has(l.text), `${id}: the same text twice`);
    texts.add(l.text);
    assert.ok(Array.isArray(l.asked), id);
    for (const q of l.asked) assert.match(q, /^20\d\d-\d\d(-1[35]00)? [1-4](στ|[α-ι])$/, id);
    for (const q of l.slides ?? []) assert.match(q, /^[1-9] σ\. \d+$/, id);
    for (const key of Object.keys(l)) assert.ok(['text', 'kind', 'alphabet', 'asked', 'slides', 'has', 'regex', 'machine', 'grammar', 'grammars', 'winner', 'duel'].includes(key), `${id}.${key}`);
    assert.equal('winner' in l, 'duel' in l, id);
  }
});

test('has() says true or false, and false for a foreign symbol', () => {
  for (const [id, l] of all) {
    for (const w of words(l.alphabet, 3)) assert.equal(typeof l.has(w), 'boolean', id);
    for (const w of ['~', '\n', 'α', l.alphabet[0] + '~', '~' + l.alphabet[0]]) assert.equal(l.has(w), false, `${id} ${JSON.stringify(w)}`);
  }
});

test('each regex and each machine agree with the definition', () => {
  for (const [id, l] of all) if (l.regex !== undefined || l.machine) {
    assert.equal(disagreement(machine(id), l.has, words(l.alphabet)), null, id);
    if (l.machine) assert.deepEqual(FA.problems(l.machine).filter(p => /unknown|start/.test(p.kind)), [], id);
    if (l.machine && l.regex !== undefined) assert.equal(FA.differ(l.machine, machine(id)), null, id);
  }
});

test('each grammar agrees with the definition', () => {
  for (const [id, l] of all) for (const g of [l.grammar, ...l.grammars ?? []]) if (g) {
    const n = SHORT[l.alphabet.length];
    assert.ok(Grammar.terminals(g).every(s => l.alphabet.includes(s)), `${id}: ${Grammar.terminals(g)}`);
    assert.ok(Grammar.variables(g).every(v => g.rules.some(([a]) => a === v)), `${id}: a variable without rules`);
    same(Grammar.words(g, n, { alphabet: l.alphabet }), words(l.alphabet, n).filter(l.has), id);
  }
});

test('finite languages are finite, and the regular ones are not', () => {
  for (const [id, l] of all) {
    if (l.kind === 'finite') {
      assert.ok(FA.isFinite(machine(id)), id);
      for (const w of FA.words(machine(id), 100)) assert.ok(l.has(w), `${id} ${w}`);
    } else if (l.kind === 'regular') assert.ok(!FA.isFinite(machine(id)), id);
    else assert.ok(l.regex === undefined && !l.machine, id);
  }
});

/* Those for which no word can win the duel of their class. The tests after this one prove their kind in the way the header says. */
const NO_WINNER = ['onesInFrontOrOdd'], ONLY_REGULAR = ['compositeLength', 'equalAbc', 'repeatedBlocks', 'squares'];

test('context-free ones have a grammar, and every winner wins its duel', () => {
  const without = [], less = [];
  for (const [id, l] of all) {
    if (l.kind === 'finite' || l.kind === 'regular') { assert.ok(!l.winner, id); continue; }
    assert.equal(!!l.grammar, l.kind === 'context-free', id);
    if (!l.winner) { without.push(id); continue; }
    if (l.kind === 'context-free') assert.equal(l.duel, 'regular', id);
    else if (l.duel === 'regular') less.push(id);
    for (const p of range(1, l.duel === 'regular' ? 5 : 7)) {
      assert.ok(pumping[l.duel].beats(l.has, l.winner(p), p), `${id}, p = ${p}`);
      if (l.duel === 'contextFree') assert.ok(pumping.regular.beats(l.has, l.winner(p), p), `${id}, p = ${p}, regular`);
    }
  }
  assert.deepEqual(without, NO_WINNER);
  assert.deepEqual(less.sort(), ONLY_REGULAR);
});

test('the longest winners, for p = 7, still fit in the usual limit of a duel', () => {
  for (const id of ['notAnbn', 'notAllEqual', 'notAnbncn', 'notPalindromes']) assert.equal(pumping.regular.beats(L[id].has, L[id].winner(7), 7), true, id);
});

test('a winner for any p: null past 10⁶ letters, where it is slow to find, and for what is not a natural number', () => {
  const fast = ['notEqualAb', 'aNotAsManyB', 'notAllEqual', 'differentOrEqual', 'notSquares', 'notAnbn', 'notAnbnThenC', 'notPalindromes', 'aNotAsManyBThenC', 'notAnbncn'], start = performance.now();
  for (const id of fast) assert.deepEqual([15, 17, 20, 60].map(p => L[id].winner(p) === null), [false, true, true, true], id);
  assert.equal(L.notAnbn.winner(16).length, 720752);
  for (const [id, l] of all) if (l.winner) {
    for (const p of [1e6, 1e9, 1e300, Infinity, -1, 1.5, NaN, '3', null, undefined]) assert.equal(l.winner(p), null, `${id}, p = ${p}`);
    for (const p of [30, 100, 101, 400, 401]) { const w = l.winner(p); assert.ok(w === null ? fast.includes(id) || p > 100 && /Primes|root2/.test(id) : w.length >= p && w.length <= 1e6 && l.has(w), `${id}, p = ${p}`); }
  }
  assert.deepEqual(['decimalPrimes', 'binaryPrimes', 'root2'].map(id => [100, 101, 400, 401].filter(p => L[id].winner(p) !== null).at(-1)), [100, 400, 400]);
  assert.ok(performance.now() - start < 1000);
});

/* They tried every n, and a duel took seconds. The limit of pumping.js counts letters, so has() must not read them many times. */
test('has() reads a long word about once', () => {
  const n = 2e5, a = 'a'.repeat(n), b = 'b'.repeat(n), start = performance.now();
  assert.deepEqual([a, b, b + a, a + b].map(L.noAbToAnyLength.has), [true, true, true, false]);
  assert.deepEqual([a, a + 'b' + a, a + 'b' + a.slice(1), a + b].map(L.endsAsItBegins.has), [false, true, false, false]);
  assert.deepEqual([a, a + b, a + b + 'b', a + b + 'ba'].map(L.oneMoreB.has), [false, false, true, true]);
  assert.deepEqual([1, 2].map(k => L.pairs.has('ab'.repeat(n) + 'bc'.repeat(n) + 'ac'.repeat(k * n))), [true, false]);
  assert.equal(pumping.regular.beats(L.noAbToAnyLength.has, 'a'.repeat(300), 3), false);
  assert.ok(performance.now() - start < 1000);
});

test('the exceptions really have no winning word, and fall by closure', () => {
  const beaten = (id, kind, n, p) => words(L[id].alphabet, n).filter(w => w && pumping[kind].beats(L[id].has, w, p));
  same(beaten('onesInFrontOrOdd', 'regular', 8, 2), [], 'onesInFrontOrOdd regular');
  same(beaten('squares', 'contextFree', 6, 1), [], 'squares contextFree');
  same(beaten('repeatedBlocks', 'contextFree', 6, 1), [], 'repeatedBlocks contextFree');
  same(beaten('equalAbc', 'contextFree', 6, 1), [], 'equalAbc contextFree');
  same(beaten('compositeLength', 'contextFree', 24, 3), ['aaaa'], 'compositeLength contextFree');
  same(beaten('compositeLength', 'contextFree', 24, 4), [], 'compositeLength contextFree');
  for (const w of words(['0', '1'])) assert.equal(L.onesInFrontOrOdd.has(w) && w.length % 2 === 0, L.onesInFront.has(w), w);
  for (const w of words(['a', 'b', 'c'])) assert.equal(L.equalAbc.has(w) && /^a*b*c*$/.test(w), L.anbncn.has(w), w);
  for (const w of words(['a'])) assert.equal(L.compositeLength.has(w), !L.primeLength.has(w) && w.length > 1, w);
});

test('complements, intersections and twins', () => {
  const opposite = [['anbn', 'notAnbn'], ['no11', 'has11'], ['oddAEvenB', 'notOddAEvenB'], ['eitherOrder', 'neitherOrder'], ['primeOrOddA', 'neitherPrimeNorOddA'], ['sameAbBa', 'differentAbBa'],
    ['inOrder', 'outOfOrder'], ['allThree', 'notAllThree'], ['equalAb', 'notEqualAb'], ['notSquares', 'squares'], ['notPalindromes', 'palindromes'], ['notAnbnThenC', 'anbnThenC'], ['notAnbncn', 'anbncn']];
  for (const [x, y] of opposite) for (const w of words(L[x].alphabet)) assert.notEqual(L[x].has(w), L[y].has(w), `${x} ${y} ${w}`);
  const twins = [['noAb', 'noAbToAnyLength'], ['wrapped', 'abWords'], ['sameAtBothEnds', 'abWords'], ['sameSetTwice', 'aThenBmcm'], ['eitherWay', 'aThenBmcm'], ['eachFollowed', 'epsilon'], ['neitherOrder', 'bothAbAndBa']];
  for (const [x, y] of twins) for (const w of words(L[x].alphabet)) assert.equal(L[x].has(w), L[y].has(w), `${x} ${y} ${w}`);
  for (const w of words(['a', 'b', 'c'])) assert.equal(L.anbnThenC.has(w) && L.aThenBmcm.has(w), L.anbncn.has(w), w);
  for (const w of words(['(', ')'])) assert.equal(L.parentheses.has(w) && L.openThenClose.has(w), L.nestedParentheses.has(w), w);
});

/* Words the slides and the exams give themselves, and some where it is easy to slip. */
test('examples', () => {
  const yes = {
    parentheses: ['(()())(())', ''], brackets: ['[[]][]'], expressions: ['x+y*(x+y)', '((x))'], threeStates: ['0110', '01101'], pieces01And011: ['01101'], zeroOr11Star: ['1100', '000'],
    walkToDiagonal: ['uururr'], walkBelowDiagonal: ['urrurrr'], root2: ['1', '1.4', '1.41', '1.414', '1.4142135623'], decimalPrimes: ['2', '13', '1000003', '99999999999973'], binaryPrimes: ['10', '11', '1101'],
    evenZerosEvenOnes: ['0110', '1010'], by7: ['0', '7', '1001'], binaryBy3: ['0', '11', '110'], base3By3: ['0', '10', '220'], fibonacciLength: ['', 'a', 'aa', 'aaa', 'aaaaa', 'aaaaaaaa'],
    evenAboveRoot: ['a'.repeat(24)], evenFrom92: ['a'.repeat(92)], threeNumbers: ['044'], thirdFromEndA: ['abb', 'bbaab'], repeatedBlocks: ['', 'aabaab', 'bbb'], reversedInside: ['#', '01#0100']
  };
  const no = {
    parentheses: ['())(()', ')('], expressions: ['', 'x+', 'xy', '()', '(x', 'x+*y'], threeStates: ['011', '11'], pieces01And011: ['0110'],
    evenZerosEvenOnes: ['01101011'], walkBelowDiagonal: ['uur'], root2: ['', '1.', '1.42', '1.40', '1.414213563', '01.4', '1.4.1'], decimalPrimes: ['', '1', '02', '561', '3215031751', '3474749660383'], binaryPrimes: ['1', '010', '100'],
    by7: ['', '07', '8'], binaryBy3: ['12', '011', '10', ''], base3By3: ['1', '010'], fibonacciLength: ['aaaa', 'aaaaaa'], evenAboveRoot: ['a'.repeat(22)], evenFrom92: ['a'.repeat(90)],
    thirdFromEndA: ['aa', 'bab'], repeatedBlocks: ['aba', 'aabab'], stairs: ['0#00#0000'], growing: ['0#0#00', '#0']
  };
  for (const id in yes) for (const w of yes[id]) assert.ok(L[id].has(w), `${id} ${w}`);
  for (const id in no) for (const w of no[id]) assert.ok(!L[id].has(w), `${id} ${w}`);
});

test('primes, against the definition', () => {
  const slow = n => n > 1 && range(2, Math.floor(Math.sqrt(n))).every(d => n % d);
  for (let n = 0; n < 2500; n++) { assert.equal(L.decimalPrimes.has(String(n)), slow(n), String(n)); assert.equal(L.binaryPrimes.has(n.toString(2)), slow(n), String(n)); }
});
