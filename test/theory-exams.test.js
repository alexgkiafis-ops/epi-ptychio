/* Questions 1 and 2 of every past exam, and what a program can check of 3 and 4, solved again without looking at languages.js. Each language is here as a function written
   from its definition and as an answer one could hand in, and both are held against each other and against the library.
   FAR=2 node --test test/theory-exams.test.js looks at words two letters longer, and takes some seconds. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/theory/words.js';
import * as A from '../src/theory/automata.js';
import * as R from '../src/theory/regex.js';
import * as G from '../src/theory/grammar.js';
import * as P from '../src/theory/pushdown.js';
import * as D from '../src/theory/pumping.js';
import * as S from '../src/theory/sets.js';
import * as T from '../src/theory/turing.js';
import { LANGUAGES } from '../src/theory/languages.js';

const FAR = Number(process.env.FAR) || 0;

/* ---------- Counting and running, without the library ---------- */

const n = (w, s) => [...w].filter(c => c === s).length;
const at = (w, s) => [...w].filter((_, i) => w.startsWith(s, i)).length;
const back = w => [...w].reverse().join('');
const cuts = w => [...w, ''].map((_, i) => [w.slice(0, i), w.slice(i)]);
const prime = k => k > 1 && !Array.from({ length: k }, (_, d) => d).some(d => d > 1 && k % d === 0);
const fact = k => k < 2 ? 1 : k * fact(k - 1);
/** The lengths of the blocks of w = a…ab…bc…c, or null when w is not like that. */
const blocks = (w, letters) => {
  const m = w.match(new RegExp(`^${[...letters].map(c => `(${c}*)`).join('')}$`));
  return m && m.slice(1).map(s => s.length);
};
const inBlocks = (letters, ok) => w => { const b = blocks(w, letters); return !!b && ok(...b); };

const all = {};
const upTo = (letters, max) => all[letters + max] ??= [...letters].length ? Array.from({ length: max }).reduce(rows =>
  [...rows, rows.at(-1).flatMap(w => [...letters].map(c => w + c))], [['']]).flat() : [''];

const leaving = new WeakMap();
/** Does a machine accept, straight from the definition of (q, w) ⊢ (q′, w′)? */
function takes(m, word) {
  let from = leaving.get(m);
  if (!from) leaving.set(m, from = Object.fromEntries(m.states.map(q => [q, m.moves.filter(v => v[0] === q)])));
  const seen = Array.from({ length: word.length + 1 }, () => []), todo = [[m.start, 0]];
  while (todo.length) {
    const [q, i] = todo.pop();
    if (seen[i].includes(q)) continue;
    seen[i].push(q);
    for (const [, u, to] of from[q] ?? []) if (word.startsWith(u, i)) todo.push([to, i + u.length]);
  }
  return m.finals.some(q => seen[word.length].includes(q));
}

/** The words of L(g) up to a length: what each variable gives, until nothing new comes. */
function made(g, max) {
  const have = new Map(g.rules.map(([v]) => [v, new Set()])), of = s => have.get(s) ?? (/^[A-Z]/.test(s) ? [] : [s]);
  for (let news = true; news;) {
    news = false;
    for (const [v, right] of g.rules) {
      let words = new Set(['']);
      for (const s of right) {
        const longer = new Set();
        for (const w of words) for (const x of of(s)) if (w.length + x.length <= max) longer.add(w + x);
        words = longer;
      }
      for (const w of words) if (!have.get(v).has(w)) { have.get(v).add(w); news = true; }
    }
  }
  return have.get(g.start);
}
/** Does it make any word? Only what ends counts. */
function ends(g) {
  const good = new Set();
  for (let size = -1; size < good.size;) {
    size = good.size;
    for (const [v, right] of g.rules) if (right.every(s => good.has(s) || !/^[A-Z]/.test(s))) good.add(v);
  }
  return good.has(g.start);
}

function dice(seed) {
  return k => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * k); };
}
/** A deterministic machine with up to 4 states. */
function someMachine(roll, letters = 'ab') {
  const states = Array.from({ length: 1 + roll(4) }, (_, i) => `q${i}`);
  return { alphabet: [...letters], states, start: 'q0', finals: states.filter(() => roll(2)),
    moves: states.flatMap(q => [...letters].map(c => [q, c, states[roll(states.length)]])) };
}
/** One with ε moves, labels of two letters and holes. */
function someLoose(roll, letters = 'ab') {
  const states = ['q0', 'q1', 'q2'], any = list => list[roll(list.length)];
  return { alphabet: [...letters], states, start: 'q0', finals: states.filter(() => roll(2)),
    moves: Array.from({ length: 3 + roll(4) }, () => [any(states), any(['', ...letters, ...letters, any([...letters]) + any([...letters])]), any(states)]) };
}
function someGrammar(roll, letters = 'ab') {
  const any = list => list[roll(list.length)];
  return { start: 'S', rules: ['S', 'S', 'A', 'A', 'B', 'S', 'B'].slice(0, 4 + roll(4)).map(v =>
    [v, Array.from({ length: roll(4) }, () => any([...letters, ...letters, 'S', 'A', 'B']))]) };
}

/** Equal data. Not assert.deepEqual: when that fails, Node writes out the difference, and for a big list this can take many GB. */
function alike(got, want, what = 'not the same') {
  const [x, y] = [got, want].map(v => JSON.stringify(v) ?? 'undefined');
  assert.ok(x === y, `${what}: ${x.slice(0, 200)} instead of ${y.slice(0, 200)}`);
}
/** Same words up to a length, or the first that tells them apart. */
function same(letters, max, one, two, what) {
  const w = upTo(letters, max).find(w => one(w) !== two(w));
  assert.equal(w, undefined, `${what}: ${W.show(w ?? '')} is ${w === undefined || one(w)} and ${w === undefined || two(w)}`);
}
/** A complete machine from a table: the row of each state has a next state for every letter. The first is the start. */
const table = (letters, finals, rows) => ({ alphabet: [...letters], states: Object.keys(rows), start: Object.keys(rows)[0], finals: finals.split(' '),
  moves: Object.entries(rows).flatMap(([q, row]) => row.split(' ').map((to, i) => [q, letters[i], to])) });
/** A stack machine from lines 'p u β q γ', with - for ε. */
const stack = (letters, signs, start, finals, ...lines) => {
  const moves = lines.map(l => l.split(' ').map((s, i) => s === '-' && i % 3 ? '' : s));
  return { alphabet: [...letters], stack: [...signs], states: [...new Set(moves.flatMap(m => [m[0], m[3]]))], start, finals: finals.split(' '), moves };
};

/* ---------- The answers ---------- */

const TT = 'T → aT | bT | ε', T2 = 'T → 0T | 1T | ε', T3 = 'T → aT | bT | cT | ε';
const MORE = 'D → aDb | aA | bB\nA → aA | ε\nB → bB | ε\nC → cC | ε\nE → bEc | bB | cC';
const oddOdd = table('ab', 'q11', { q00: 'q10 q01', q10: 'q00 q11', q01: 'q11 q00', q11: 'q01 q10' });
const ANY = '(a∪b)*';

/* [questions, kind, letters, definition, { re, m: the machine, g: grammars, pda, play: p → word that wins the regular duel }] */
const ANSWERS = [
  ['2026-06 1α', 'regular', 'ab', w => [...w].every((c, i) => c === 'b' || w[i - 1] === 'b'),
    { re: '(b ∪ ba)*', m: table('ab', 'q0 q1', { q0: 'x q1', q1: 'q0 q1', x: 'x x' }) }],
  ['2026-06 2α', 'context-free', 'abc', inBlocks('abc', (i, j, k) => j === i + k),
    { g: ['S → AC\nA → aAb | ε\nC → bCc | ε'], play: p => 'a'.repeat(p) + 'b'.repeat(p),
      pda: stack('abc', 'ab', 'p', 't', 'p a - p a', 'p - - q -', 'q b a q -', 'q - - r -', 'r b - r b', 'r - - t -', 't c b t -') }],
  ['2026-06 2β', 'regular', 'ab', w => w.length > 2 && w.at(-3) === 'a',
    { re: `${ANY}a(a∪b)(a∪b)`, m: { alphabet: ['a', 'b'], states: ['0', '1', '2', '3'], start: '0', finals: ['3'],
      moves: [['0', 'a', '0'], ['0', 'b', '0'], ['0', 'a', '1'], ['1', 'a', '2'], ['1', 'b', '2'], ['2', 'a', '3'], ['2', 'b', '3']] } }],
  ['2025-09 1α, 2024-09 1α', 'regular', 'ab', w => at(w, 'ab') === 1 && at(w, 'ba') === 1, { re: 'a⁺b⁺a⁺ ∪ b⁺a⁺b⁺' }],
  ['2025-09 2α', 'context-free', 'abc', w => cuts(w).some(([x]) => cuts(w.slice(x.length)).some(([y, z]) =>
    x.length === z.length && x === 'ab'.repeat(x.length / 2) && z === 'ac'.repeat(z.length / 2) && y === 'bc'.repeat(y.length / 2))),
    { g: ['S → abSac | M\nM → bcM | ε'], play: p => 'ab'.repeat(p) + 'ac'.repeat(p),
      pda: stack('abc', 'x', 'p', 'r', 'p ab - p x', 'p - - q -', 'q bc - q -', 'q - - r -', 'r ac x r -') }],
  ['2025-09 2β', 'regular', 'abc', w => /a/.test(w) && /b/.test(w) && /c/.test(w),
    { re: '(b∪c)*a(a∪c)*b(a∪b)*cΣ* ∪ (b∪c)*a(a∪b)*c(a∪c)*bΣ* ∪ b(a∪b)*c(b∪c)*aΣ* ∪ c(a∪c)*b(b∪c)*aΣ* ∪ b(a∪b)*a(a∪b)*cΣ* ∪ c(a∪c)*a(a∪c)*bΣ*' }],
  ['2025-09 2β, 2023-09 2β', 'regular', 'abc', w => ['a', 'b', 'c'].some(c => !w.includes(c)), { re: '(a∪b)* ∪ (b∪c)* ∪ (a∪c)*' }],
  ['2024-09 2α', 'context-free', 'ab', w => w === back(w) && n(w, 'a') > 1,
    { g: ['S → aPa | bSb\nP → aPa | bPb | a | b | ε'], play: p => 'a'.repeat(p) + 'b' + 'a'.repeat(p) }],
  ['2024-09 2β', 'context-free', '01', w => w === back(w),
    { g: ['S → 0S0 | 1S1 | 0 | 1 | ε'], play: p => '0'.repeat(p) + '1' + '0'.repeat(p) }],
  ['2024-06 1α', 'regular', 'ab', w => w.includes('aa') !== w.includes('bb'),
    { re: '(ε∪b)(a∪ab)*aa(a∪ba)*(ε∪b) ∪ (ε∪a)(b∪ba)*bb(b∪ab)*(ε∪a)',
      m: table('ab', 'A Ab B Ba', { s: 'a b', a: 'A b', b: 'a B', A: 'A Ab', Ab: 'A x', B: 'Ba B', Ba: 'x B', x: 'x x' }) }],
  ['2024-06 2α', 'context-free', 'ab', inBlocks('ab', (m, k) => m <= 2 * k),
    { g: ['S → aaSb | aSb | Sb | ε'], play: p => 'a'.repeat(2 * p) + 'b'.repeat(p),
      pda: stack('ab', 'a', 'p', 'q', 'p a - p a', 'p - - q -', 'q b aa q -', 'q b a q -', 'q b - q -') }],
  ['2024-06 2β', 'context-free', 'abc', w => { const b = blocks(w, 'abc'); return !b || b[0] !== b[1] || b[1] !== b[2]; },
    { g: [`S → TbaT | TcbT | TcaT | DC | AE\n${T3}\n${MORE}`], play: p => 'a'.repeat(p) + 'b'.repeat(p + fact(p)) + 'c'.repeat(p + fact(p)) }],
  ['2023-09 1α', 'regular', 'abc', w => !(w.includes('a') && w.includes('b')), { re: '(a∪c)* ∪ (b∪c)*' }],
  ['2023-09 1β, 2017-06 1β', 'regular', 'ab', w => n(w, 'a') * n(w, 'b') % 3 === 0, { re: '(b*ab*ab*a)*b* ∪ (a*ba*ba*b)*a*' }],
  ['2023-09 2α, 2017-06 2α', 'regular', '01', w => n(w, '1') >= 3, { re: '0*10*10*1(0∪1)*', g: ['S → T1T1T1T\nT → 0T | 1T | ε'] }],
  ['2022-06 1α', 'regular', 'ab', w => w.includes('ab') && w.includes('ba'), { re: `(a⁺b⁺a ∪ b⁺a⁺b)${ANY}` }],
  ['2022-06 2α', 'context-free', 'abc', inBlocks('abc', (i, j) => i !== j), { g: [`S → DC\n${MORE}`], play: p => 'a'.repeat(p) + 'b'.repeat(p + fact(p)) }],
  ['2022-06 2β, 2014-07 2α', 'regular', 'ab', w => !w.includes('ba'), { re: 'a*b*', g: ['S → ABC\nA → aA | ε\nB → aBb | ε\nC → Cb | ε'] }],
  ['2021-09 1α', 'regular', 'ab', w => /^ab+$/.test(w), { re: 'ab⁺' }],
  ['2021-09 1α', 'regular', 'ab', w => !['b', 'bb', 'bbb', 'bbbb'].some(b => w.includes('a' + b)), { re: 'b*a*' }],
  ['2021-09 2α', 'context-free', 'abcd', inBlocks('abcd', (i, j, r, k) => i > j || r > k),
    { g: ['S → XCD | ABY\nX → aXb | aA\nY → cYd | cC\nA → aA | ε\nB → bB | ε\nC → cC | ε\nD → dD | ε'], play: p => 'a'.repeat(p + 1) + 'b'.repeat(p) }],
  ['2021-09 2β', 'context-free', '01#', w => { const p = w.split('#'); return p.length === 2 && p[1].includes(back(p[0])); },
    { g: [`S → RT\nR → 0R0 | 1R1 | #T\n${T2}`], play: p => '0'.repeat(p) + '#' + '0'.repeat(p),
      pda: stack('01#', '01', 'p', 'r', 'p 0 - p 0', 'p 1 - p 1', 'p # - q -', 'q 0 - q -', 'q 1 - q -', 'q - - m -', 'm 0 0 m -', 'm 1 1 m -', 'm - - r -', 'r 0 - r -', 'r 1 - r -') }],
  ['2021-06-1500 1α', 'regular', 'ab', w => !w.includes('abb'), { re: 'b*(a ∪ ab)*', m: table('ab', 's a b', { s: 'a s', a: 'a b', b: 'a x', x: 'x x' }) }],
  ['2021-06-1500 1β', 'regular', '012', w => !!blocks(w, '012'), { re: '0*1*2*' }],
  ['2021-06-1500 1β', 'regular', '012', w => !blocks(w, '012'), { re: '(0∪1∪2)*(10 ∪ 20 ∪ 21)(0∪1∪2)*' }],
  ['2021-06-1500 2α', 'regular', 'ab', inBlocks('ab', (i, j) => i * j % 2 === 0), { re: '(aa)*b* ∪ a*(bb)*' }],
  ['2021-06-1500 2β', 'finite', 'ab', w => w === 'ab' || w === 'ababb', { re: 'ab ∪ ababb' }],
  ['2021-06-1500 2β', 'finite', 'ab', w => ['ab', 'ba', 'aabbb', 'ababb', 'abbab', 'abbba', 'baabb', 'babab', 'babba', 'bbaab', 'bbaba', 'bbbaa'].includes(w),
    { re: 'ab ∪ ba ∪ aabbb ∪ ababb ∪ abbab ∪ abbba ∪ baabb ∪ babab ∪ babba ∪ bbaab ∪ bbaba ∪ bbbaa' }],
  ['2021-06-1300 1α', 'regular', 'ab', w => w.includes('ab') !== w.includes('ba'), { re: 'a⁺b⁺ ∪ b⁺a⁺' }],
  ['2021-06-1300 2α, 2015-02 1β', 'regular', 'ab', w => n(w, 'a') * n(w, 'b') % 2 === 1, { m: oddOdd }],
  ['2021-06-1300 2β', 'context-free', 'ab', w => w !== back(w), { g: [`S → aSa | bSb | aTb | bTa\n${TT}`], play: p => 'a'.repeat(p) + 'b' + 'a'.repeat(p + fact(p)) }],
  ['2020-09 1α', 'regular', 'ab', w => n(w, 'b') <= 3, { re: 'a*(b∪ε)a*(b∪ε)a*(b∪ε)a*' }],
  ['2020-09 1β', 'regular', 'ab', w => cuts(w).some(([x]) => 2 * x.length <= w.length && w.endsWith(x)), { re: ANY }],
  ['2020-09 2α', 'context-free', 'abcd', inBlocks('abcd', (a, b, c, d) => a % 3 === 0 && 2 * a === 3 * b && d === 2 * c),
    { g: ['S → PQ\nP → aaaPbb | ε\nQ → cQdd | ε'], play: p => 'a'.repeat(3 * p) + 'b'.repeat(2 * p) }],
  ['2020-09 2β', 'regular', 'ab', w => at(w, 'ab') === at(w, 'ba'), { re: `ε ∪ a ∪ b ∪ a${ANY}a ∪ b${ANY}b` }],
  ['2020-09 2β', 'regular', 'ab', w => at(w, 'ab') !== at(w, 'ba'), { re: `a${ANY}b ∪ b${ANY}a` }],
  ['2020-07 1α', 'regular', 'ab', w => !w.includes('ab'), { re: 'b*a*' }],
  ['2020-07 2α', 'context-free', 'abcd', inBlocks('abcd', (a, b, c, d) => b === a + c + d),
    { g: ['S → AX\nA → aAb | ε\nX → bXd | Y\nY → bYc | ε'], play: p => 'a'.repeat(p) + 'b'.repeat(p) }],
  ['2020-07 2β', 'context-free', 'abc', inBlocks('abc', (a, b) => a === b), { g: ['S → Sc | X\nX → aXb | ε'], play: p => 'a'.repeat(p) + 'b'.repeat(p) }],
  ['2020-07 2β', 'context-free', 'abc', w => { const b = blocks(w, 'abc'); return !b || b[0] !== b[1]; },
    { g: [`S → TbaT | TcaT | TcbT | DC\n${T3}\n${MORE}`], play: p => 'a'.repeat(p) + 'b'.repeat(p + fact(p)) }],
  ['2019-09 1α', 'regular', 'ab', w => !w.includes('aa') && !w.includes('bb'), { re: '(ε∪b)(ab)*(ε∪a)' }],
  ['2019-09 1β', 'context-free', 'ab', w => { const i = w.indexOf('b'); return i >= 0 && w.length > 2 * i && w.endsWith('a'.repeat(i)); },
    { g: [`S → aSa | bT\n${TT}`], play: p => 'a'.repeat(p) + 'b' + 'a'.repeat(p),
      pda: stack('ab', 'a', 'p', 'r', 'p a - p a', 'p b - q -', 'q a - q -', 'q b - q -', 'q - - r -', 'r a a r -') }],
  ['2019-09 2α', 'context-free', 'abcd', inBlocks('abcd', (a, b, c, d) => d === a + b + c),
    { g: ['S → aSd | X\nX → bXd | Y\nY → cYd | ε'], play: p => 'a'.repeat(p) + 'd'.repeat(p) }],
  ['2019-09 2β', 'context-free', 'ab#', w => { const [x, y, z] = w.split('#'); return z === undefined && y === back(x) && n(x, 'a') % 2 === 0 && n(x, 'b') % 2 === 1; },
    { g: ['S → aXa | bYb\nX → aSa | bZb\nY → # | aZa | bSb\nZ → aYa | bXb'], play: p => 'a'.repeat(2 * p) + 'b#b' + 'a'.repeat(2 * p) }],
  ['2019-06 1α', 'regular', 'ab', w => [...w].every((c, i) => c === 'b' || w.slice(i + 1, i + 3) === 'bb'), { re: '(b ∪ abb)*' }],
  ['2019-06 1β', 'regular', 'ab', w => cuts(w).some(([x]) => 2 * x.length <= w.length && /^a*$/.test(x) && w.endsWith('b'.repeat(x.length))), { re: ANY }],
  ['2019-06 2α', 'context-free', 'abc', inBlocks('abc', (m, i, j) => i === j), { g: ['S → aS | X\nX → bXc | ε'], play: p => 'b'.repeat(p) + 'c'.repeat(p) }],
  ['2019-06 2β', 'context-free', 'ab', w => w.length % 2 === 1 || w.slice(0, w.length / 2) !== w.slice(w.length / 2),
    { g: ['S → A | B | AB | BA\nA → a | aAa | aAb | bAa | bAb\nB → b | aBa | aBb | bBa | bBb', 'S → A | B | AB | BA\nA → a | XAX\nB → b | XBX\nX → a | b'],
      play: p => 'a'.repeat(p) + 'b' + 'a'.repeat(p + fact(p)) + 'b' }],
  ['2019-06 2β', 'decidable', 'ab', w => w.length % 2 === 0 && w.slice(0, w.length / 2) === w.slice(w.length / 2), { play: p => ('a'.repeat(p) + 'b').repeat(2) }],
  ['2018-06 1α', 'regular', 'ab', w => [...w].every((c, i) => c === 'b' || w[i + 1] === 'b'), { re: '(b ∪ ab)*' }],
  ['2018-06 1β', 'regular', 'ab', w => at(w, 'ab') === 1, { re: 'b*a⁺b⁺a*' }],
  ['2018-06 2α', 'regular', 'ao', w => !w.endsWith('a') && [...w].every((c, i) => c === 'a' || w[i - 1] === 'a'),
    { re: '(a⁺o)*', g: ['S → XaMoS | ε\nX → XaXa | a | ε\nM → MaMa | ε'] }],
  ['2018-06 2β', 'context-free', '01#', w => { const p = w.split('#'); return p.length === 2 && p[0].length === p[1].length - 1; },
    { g: ['S → DSD | #D\nD → 0 | 1'], play: p => '0'.repeat(p) + '#' + '0'.repeat(p + 1),
      pda: stack('01#', 'x', 's', 'q', 's - - p x', 'p 0 - p x', 'p 1 - p x', 'p # - q -', 'q 0 x q -', 'q 1 x q -') }],
  ['2017-09 1α', 'regular', 'ab', inBlocks('ab', (i, j) => i % 3 === 1 && j % 2 === 1), { re: '(aaa)*ab(bb)*' }],
  ['2017-09 1β', 'regular', 'ab', w => w.length % 3 === 0 && n(w, 'a') % 2 === 0,
    { m: table('ab', 'q00', { q00: 'q11 q10', q10: 'q21 q20', q20: 'q01 q00', q01: 'q10 q11', q11: 'q20 q21', q21: 'q00 q01' }) }],
  ['2017-09 2α', 'context-free', 'abcdej', inBlocks('abcdej', (a, b, c, d, e, j) => a === b && c === d && e === j),
    { g: ['S → ABC\nA → aAb | ε\nB → cBd | ε\nC → eCj | ε'], play: p => 'a'.repeat(p) + 'b'.repeat(p) }],
  ['2017-09 2β', 'context-free', 'abc', inBlocks('acb', (a, c, b) => c === a + b), { g: ['S → AB\nA → aAc | ε\nB → cBb | ε'], play: p => 'a'.repeat(p) + 'c'.repeat(p) }],
  ['2017-06 1α', 'regular', 'ab', inBlocks('ab', (i, j) => i + j >= 2), { re: 'aaa*b* ∪ abb* ∪ bbb*' }],
  ['2017-06 2β', 'context-free', 'ur', w => n(w, 'r') >= n(w, 'u'),
    { g: ['S → E | ErS\nE → uErE | rEuE | ε'], play: p => 'u'.repeat(p) + 'r'.repeat(p),
      pda: stack('ur', 'ru', 'p', 'q', 'p r - p r', 'p u r p -', 'p u - p u', 'p r u p -', 'p - - q -', 'q - r q -') }],
  ['2016-09 1α', 'regular', 'ab', inBlocks('ab', (i, j) => (i + j) % 2 === 0), { re: '(aa)*(bb)* ∪ a(aa)*b(bb)*' }],
  ['2016-09 1β', 'regular', 'ab', w => n(w, 'b') === 2 && n(w, 'a') >= 2,
    { re: 'a²a*ba*ba* ∪ a*ba²a*ba* ∪ a*ba*ba²a* ∪ a⁺ba⁺ba* ∪ a⁺ba*ba⁺ ∪ a*ba⁺ba⁺' }],
  ['2016-09 2α, 2006-09 1α', 'context-free', 'ab', w => n(w, 'a') === n(w, 'b'), { g: ['S → aSb | bSa | SS | ε', 'S → aSbS | bSaS | ε'], play: p => 'a'.repeat(p) + 'b'.repeat(p),
    pda: stack('ab', 'ab', 'p', 'p', 'p a - p a', 'p b - p b', 'p a b p -', 'p b a p -') }],
  ['2016-09 2β', 'context-free', 'ur', w => n(w, 'u') === n(w, 'r'), { g: ['S → uSrS | rSuS | ε'], play: p => 'u'.repeat(p) + 'r'.repeat(p) }],
  ['2015-06 1α', 'regular', 'a', w => [1, 3, 5, 7, 9, 11, 13, 15].some(i => w.length > i && (w.length - i) % 2 === 1), { re: 'aa(aa)*' }],
  ['2015-06 1β', 'regular', 'a#', w => [...w].every((c, i) => c === '#' || w.slice(0, i).includes('#')), { re: 'ε ∪ #(a ∪ #)*' }],
  ['2015-06 2α', 'finite', 'ab', () => false, { re: '∅', g: ['S → XAOS\nX → XXX | ε\nA → aAa | ε\nO → bO | O | ε'] }],
  ['2015-06 2β, 2012-02 2β, 2008-09 2β', 'context-free', 'abc', inBlocks('abc', (i, j, k) => i !== j || j !== k),
    { g: [`S → DC | AE\n${MORE}`], play: p => 'a'.repeat(p) + 'b'.repeat(p + fact(p)) + 'c'.repeat(p + fact(p)) }],
  ['2015-02 1α', 'regular', 'ab', w => !w.endsWith('aa'), { re: `ε ∪ a ∪ ${ANY}(b ∪ ba)` }],
  ['2015-02 2α', 'finite', 'ab', () => false, { re: '∅', g: ['S → ABS\nA → S\nB → aBb | ε'] }],
  ['2015-02 2β, 2008-02 2β', 'context-free', 'ab', inBlocks('ab', (i, j) => i !== j), { g: ['S → aSb | aA | bB\nA → aA | ε\nB → bB | ε'], play: p => 'a'.repeat(p) + 'b'.repeat(p + fact(p)) }],
  ['2014-07 1α', 'regular', 'ab', w => w.includes('a') && w.includes('b'), { re: `a⁺b${ANY} ∪ b⁺a${ANY}` }],
  ['2014-07 1β', 'finite', 'ab', w => w === 'aa' || w === 'bb', { re: 'aa ∪ bb' }],
  ['2014-07 2β', 'context-free', 'abc', inBlocks('abc', (i, j, k) => j === k), { g: ['S → AF\nA → aA | ε\nF → bFc | ε'], play: p => 'b'.repeat(p) + 'c'.repeat(p) }],
  ['2014-03 1α', 'regular', 'abc', w => !w.includes('c') && w.includes('b'), { re: 'a*b(a∪b)*' }],
  ['2014-03 1β', 'regular', 'ab', w => prime(n(w, 'a')) || n(w, 'a') % 2 === 1, { re: 'b*ab*ab* ∪ b*ab*(ab*ab*)*' }],
  ['2014-03 1β', 'regular', 'ab', w => !prime(n(w, 'a')) && n(w, 'a') % 2 === 0, { re: 'b* ∪ (b*a)^4(b*ab*a)*b*' }],
  ['2014-03 2α', 'regular', 'ab', w => /^ab+$/.test(w), { re: 'abb*', g: ['S → aAb\nA → bA | ε\nA → aB\nB → bB\nB → aB'] }],
  ['2014-03 2β', 'context-free', 'abcd', inBlocks('abcd', (a, b, c) => a === c), { g: ['S → XD\nX → aXc | B\nB → bB | ε\nD → dD | ε'], play: p => 'a'.repeat(p) + 'c'.repeat(p) }],
  ['2012-09 1α', 'decidable', 'ab', w => !w || cuts(w).some(([x]) => /^a*b*$/.test(x) && x && w === x.repeat(w.length / x.length)), { play: p => ('a'.repeat(p) + 'b').repeat(2) }],
  ['2012-09 1β', 'regular', 'ab', w => w.length % 4 === 2 && w === 'ab'.repeat(w.length / 2), { re: 'ab(abab)*', g: ['S → SabS | ab'] }],
  ['2012-09 2α', 'context-free', 'abc', inBlocks('abc', (i, j, k) => i !== j || j === k), { g: [`S → DC | AF\nF → bFc | ε\n${MORE}`], play: p => 'a'.repeat(p) + 'b'.repeat(p + fact(p)) }],
  ['2012-09 2β', 'context-free', 'ab', inBlocks('ab', (i, j) => i === 2 * j || j === 2 * i),
    { g: ['S → X | Y\nX → aaXb | ε\nY → aYbb | ε'], play: p => 'a'.repeat(p) + 'b'.repeat(2 * p),
      pda: stack('ab', 'a', 's', 'x y', 's - - p -', 's - - q -', 'p a - p a', 'p - - x -', 'x b aa x -', 'q a - q aa', 'q - - y -', 'y b a y -') }],
  ['2012-02 1α', 'regular', 'ab', w => n(w, 'a') <= 2, { re: 'b*(a∪ε)b*(a∪ε)b*' }],
  ['2012-02 1β', 'regular', 'ab', w => /^(a*b*|b*a*)$/.test(w), { re: 'a*b* ∪ b*a*' }],
  ['2012-02 1β', 'regular', 'ab', w => !/^(a*b*|b*a*)$/.test(w), { re: `a⁺b⁺a${ANY} ∪ b⁺a⁺b${ANY}` }],
  ['2012-02 2α', 'finite', 'ab', w => w === '', { re: '∅*', g: ['S → aSbA\nS → ε\nA → aB\nB → bA'] }],
  ['2008-09 1α', 'regular', 'a', w => w.length % 3 === 0 && w.length % 5 === 0, { re: '(a^15)*' }],
  ['2008-09 2α', 'context-free', 'abc', w => { const p = w.split('c'); return p.length === 2 && p[1] === back(p[0]); },
    { g: ['S → aSa | bSb | c'], play: p => 'a'.repeat(p) + 'c' + 'a'.repeat(p), pda: stack('abc', 'ab', 's', 'f', 's a - s a', 's b - s b', 's c - f -', 'f a a f -', 'f b b f -') }],
  ['2008-02 1α', 'regular', 'a', w => w.length >= 3 && w.length % 2 === 1, { re: 'aaa(aa)*' }],
  ['2008-02 1β', 'context-free', 'ab', w => n(w, 'a') !== n(w, 'b'), { g: ['S → U | V\nU → EaU | EaE\nV → EbV | EbE\nE → aEbE | bEaE | ε'], play: p => 'a'.repeat(p) + 'b'.repeat(p + fact(p)) }],
  ['2008-02 2α', 'context-free', 'ab', inBlocks('ab', (i, j) => j === 2 * i + 1), { g: ['S → aSbb | b'], play: p => 'a'.repeat(p) + 'b'.repeat(2 * p + 1) }],
  ['2007-09 1α', 'regular', 'ab', inBlocks('ab', (i, j) => i % 2 === 0 && j % 2 === 1), { re: '(aa)*b(bb)*' }],
  ['2007-09 2α', 'context-free', 'ab', w => w === back(w), { g: ['S → aSa | bSb | a | b | ε'], play: p => 'a'.repeat(p) + 'b' + 'a'.repeat(p) }],
  ['2007-07 1α', 'decidable', 'a', w => [1, 2, 4, 8, 16, 32, 64, 128, 256, 512].includes(w.length), { play: p => 'a'.repeat(2 ** p), free: true }],
  ['2007-07 2α', 'context-free', 'ab', w => w.length % 2 === 0 && w === back(w), { g: ['S → aSa | bSb | ε'], play: p => 'a'.repeat(p) + 'bb' + 'a'.repeat(p) }],
  ['2006-09 1β', 'regular', 'ab', w => n(w, 'a') % 2 === 1 && n(w, 'b') % 2 === 0, { m: { ...oddOdd, finals: ['q10'] } }],
  ['2006-09 1β', 'regular', 'ab', w => !(n(w, 'a') % 2 === 1 && n(w, 'b') % 2 === 0), { m: { ...oddOdd, finals: ['q00', 'q01', 'q11'] } }],
  ['2006-09 2α', 'decidable', 'a', w => Math.round(Math.cbrt(w.length)) ** 3 === w.length, { play: p => 'a'.repeat((p + 1) ** 3), free: true }],
  ['2006-09 2β', 'finite', 'ab', () => false, { re: '∅', g: ['S → aSb | SS | A\nA → bSa'] }],
  ['2006-09 2γ', 'context-free', 'ab', inBlocks('ab', (i, j) => i === j && i % 2 === 0), { g: ['S → aaSbb | ε'], play: p => 'a'.repeat(2 * p) + 'b'.repeat(2 * p) }],
  ['2006-02 1α', 'regular', 'ab', w => w !== 'aa' && w !== 'bb', { re: `ε ∪ a ∪ b ∪ ab ∪ ba ∪ (a∪b)³${ANY}` }],
  ['2006-02 2α', 'context-free', 'ab', inBlocks('ab', (i, j) => i === j && i > 2), { g: ['S → aSb | aaabbb'], play: p => 'a'.repeat(p + 2) + 'b'.repeat(p + 2) }],
  ['2006-02 2β', 'context-free', 'ab', inBlocks('ab', (i, j) => i === j), { g: ['S → aSb | ε'], play: p => 'a'.repeat(p) + 'b'.repeat(p) }],
  ['2006-02 2β', 'context-free', 'ab', w => { const b = blocks(w, 'ab'); return !b || b[0] !== b[1]; },
    { g: [`S → TbaT | D\n${TT}\n${MORE}`], play: p => 'a'.repeat(p) + 'b'.repeat(p + fact(p)) }]
];
for (const a of ANSWERS) {
  const known = new Map(), rule = a[3];
  a[3] = w => { if (!known.has(w)) known.set(w, rule(w)); return known.get(w); };
}
const depth = letters => (({ 1: 40, 2: 6, 3: 5, 4: 4, 6: 3 })[letters.length]) + FAR;

for (const [asked, kind, letters, has, my] of ANSWERS) {
  const alphabet = [...letters], max = depth(letters), near = letters.length > 1 ? max - 1 : max;

  test(`${asked}: ${my.re ?? my.g?.[0].split('\n')[0] ?? kind}`, () => {
    const machines = [];
    if (my.re) {
      const tree = R.parse(my.re, alphabet), js = my.re.replace(/[ ]/g, '').replace(/∪/g, '|').replace(/⁺/g, '+').replace(/²/g, '{2}').replace(/³/g, '{3}')
        .replace(/\^(\d+)/g, '{$1}').replace(/Σ/g, `[${letters}]`).replace(/∅\*|ε/g, '(?:)').replace(/∅/g, '[]');
      const direct = new RegExp(`^(?:${js})$`);
      same(letters, max, w => direct.test(w), has, 'my expression and the definition');
      same(letters, max, w => R.accepts(tree, w), has, 'regex.accepts');
      const m = R.toNFA(tree, alphabet);
      same(letters, near, w => takes(m, w), has, 'regex.toNFA');
      assert.equal(A.differ(m, R.toNFA(R.parse(R.print(tree), alphabet), alphabet)), null, 'print');
      const short = R.simplify(tree), long = t => R.print(t).replaceAll(' ', '').length;
      assert.equal(A.differ(m, R.toNFA(short, alphabet)), null, 'simplify');
      assert.ok(R.size(short) <= R.size(tree) && long(short) <= long(tree), `${R.print(tree)} becomes ${R.print(short)}`);
      machines.push(m);
    }
    if (my.m) machines.push(my.m);
    for (const m of machines) {
      same(letters, max, w => takes(m, w), has, 'my machine and the definition');
      same(letters, max, w => A.accepts(m, w), has, 'automata.accepts');
      const small = A.canonical(m), not = A.complement(m), set = A.determinize(m);
      alike(small, A.canonical(machines[0]), 'one minimal machine for one language');
      assert.ok(A.isDeterministic(small));
      same(letters, near, w => takes(small, w), has, 'canonical');
      same(letters, near, w => !takes(not, w), has, 'complement');
      same(letters, near, w => takes(set, w), has, 'determinize');
      const yes = upTo(letters, max).filter(has);
      assert.equal(A.isFinite(m), kind === 'finite');
      assert.equal(A.isEmpty(m), !yes.length);
      assert.equal(A.shortest(m), yes[0] ?? null);
      alike(A.words(m, 5).filter(w => w.length <= max), yes.slice(0, 5));
      alike(A.counts(m, 5), [0, 1, 2, 3, 4, 5].map(k => yes.filter(w => w.length === k).length));
      const again = R.fromMachine(m);
      assert.equal(A.differ(m, R.toNFA(again, alphabet)), null, 'fromMachine');
      const g = G.fromDFA(small);
      assert.ok(G.isRegularGrammar(g));
      assert.equal(A.differ(m, G.toNFA(g)), null, 'fromDFA and toNFA');
      // The lemma holds for a regular language: from the number of its states on, no word wins
      const p = small.states.length;
      for (const w of yes.filter(w => w.length >= p).slice(0, 4)) assert.equal(D.regular.beats(has, w, p), false, `${w} cannot beat ${p}`);
    }
    for (const text of my.g ?? []) {
      const g = G.parse(text), words = made(g, max), want = upTo(letters, max).filter(has);
      same(letters, max, w => words.has(w), has, 'my grammar and the definition');
      alike(G.words(g, max, { alphabet }), want, 'grammar.words');
      assert.equal(G.differ(g, has, max, { alphabet }), null, 'grammar.differ');
      assert.equal(G.isEmpty(g), !want.length);
      assert.equal(G.isFinite(g), kind === 'finite');
      same(letters, Math.min(near, 5), w => G.accepts(g, w), has, 'grammar.accepts');
      if (machines[0]) assert.equal(G.differ(g, machines[0], max), null);
      const p = P.fromGrammar(g);
      alike(P.problems(p), []);
      same(letters, letters.length > 2 ? 3 : Math.min(max, 4), w => P.accepts(p, w), has, 'pushdown.fromGrammar');
      for (const w of want.slice(-2)) {
        const d = G.derivation(g, w);
        assert.equal(d.at(-1).form.join(''), w);
        d.slice(0, -1).forEach((f, i) => alike(G.step(g, f.form, f.at, f.rule), d[i + 1].form));
        assert.equal(P.run(p, w).ok, true);
      }
    }
    if (my.pda) {
      alike(P.problems(my.pda), []);
      same(letters, Math.min(max, 6), w => P.accepts(my.pda, w), has, 'my stack machine and the definition');
      assert.equal(P.differ(my.pda, G.parse(my.g[0]), Math.min(max, 6)), null);
    }
    if (my.play) for (let p = 1; p <= 3 + (FAR > 0); p++) {
      const w = my.play(p);
      assert.ok(has(w), `${w} is in the language`);
      assert.equal(D.regular.beats(has, w, p), true, `${w} beats ${p}`);
      if (my.free) assert.equal(D.contextFree.beats(has, 'a'.repeat(8), p), true);
    }
  });
}

test('the catalogue agrees on every one of these questions', () => {
  const found = new Set();
  for (const [asked, kind, letters, has, my] of ANSWERS) for (const q of asked.split(', ')) {
    const max = depth(letters), entries = Object.entries(LANGUAGES).filter(([, l]) => l.asked.includes(q) && [...l.alphabet].sort().join() === [...letters].sort().join());
    const hit = entries.find(([, l]) => upTo(letters, max).every(w => l.has(w) === has(w)));
    assert.ok(hit, `${q}: none of ${entries.map(([id]) => id)} is ${upTo(letters, max).filter(has).slice(0, 6).map(W.show)}`);
    const [id, l] = hit;
    found.add(`${q} ${id}`);
    assert.equal(l.kind, kind, id);
    const mine = my.m ?? (my.re && R.toNFA(R.parse(my.re, [...letters]), [...letters]));
    if (mine && l.regex) assert.equal(A.differ(mine, R.toNFA(R.parse(l.regex, l.alphabet), l.alphabet)), null, id);
    if (mine && l.machine) assert.equal(A.differ(mine, l.machine), null, id);
    for (const g of [l.grammar, ...l.grammars ?? []].filter(Boolean)) if (my.g) {
      const other = made(typeof g === 'string' ? G.parse(g) : g, Math.min(max, 7));
      same(letters, Math.min(max, 7), w => other.has(w), has, `the grammar of ${id}`);
    }
  }
  for (const [id, l] of Object.entries(LANGUAGES)) for (const q of l.asked) if (/ [12][αβγ]$/.test(q)) assert.ok(found.has(`${q} ${id}`), `${q} ${id} is not a language of that question`);
});

/* ---------- The questions about any language ---------- */

const SIGMA = { alphabet: ['a', 'b'], states: ['*'], start: '*', finals: ['*'], moves: [['*', 'a', '*'], ['*', 'b', '*']] };
const LONG = 5 + FAR;
/** Runs a construction on machines nobody chose. */
const often = (times, seed, go) => { const roll = dice(seed); for (let i = 0; i < times * (1 + FAR); i++) go(roll, i); };
/** The definition, the machine of the construction, and what the library makes of that machine. */
function agrees(m, has, what) {
  same('ab', LONG, w => takes(m, w), has, what);
  same('ab', LONG, w => A.accepts(m, w), has, what);
  const small = A.canonical(m);
  same('ab', LONG, w => takes(small, w), has, `${what}, minimal`);
}

test('2026-06 1β: even(L) is regular', () => often(6, 1, roll => {
  const m = someMachine(roll), two = (q, i) => `${q}/${i}`;
  const even = { ...m, states: m.states.flatMap(q => [two(q, 0), two(q, 1)]), start: two(m.start, 0), finals: m.finals.map(q => two(q, 0)),
    moves: [...m.states.flatMap(q => m.alphabet.map(c => [two(q, 0), c, two(q, 1)])), ...m.moves.map(([p, c, q]) => [two(p, 1), c, two(q, 0)])] };
  agrees(even, w => w.length % 2 === 0 && takes(m, [...w].filter((_, i) => i % 2).join('')), 'even');
}));

test('2025-09 1β, 2006-02 1β: the reverse of a regular language is regular', () => often(10, 2, (roll, i) => {
  const m = i % 2 ? someMachine(roll) : someLoose(roll), r = A.reversal(m);
  agrees(r, w => takes(m, back(w)), 'reversal');
  assert.equal(A.differ(A.reversal(r), m), null);
}));

test('2006-02 1γ, 2007-09 1β: union, and xy with x in L and y outside it', () => often(6, 3, (roll, i) => {
  const a = i % 2 ? someMachine(roll) : someLoose(roll), b = someLoose(roll);
  agrees(A.union(a, b), w => takes(a, w) || takes(b, w), 'union');
  agrees(A.concat(a, A.complement(a)), w => cuts(w).some(([x, y]) => takes(a, x) && !takes(a, y)), 'L ◦ not L');
}));

test('2024-06 1β, 2021-09 1β: what is left when the union and the intersection are known', () => often(6, 4, roll => {
  const one = someLoose(roll), two = someLoose(roll), or = A.product(one, two, 'or'), and = A.product(one, two, 'and');
  assert.equal(A.differ(A.product(A.product(or, one, 'minus'), and, 'or'), two), null);
  const xor = A.product(one, two, 'xor');
  same('ab', LONG, w => takes(xor, w), w => takes(one, w) !== takes(two, w), 'xor');
  const few = upTo('ab', 3).filter(() => !roll(4)), finite = few.length ? R.toNFA(R.parse(few.map(W.show).join('∪'), ['a', 'b']), ['a', 'b']) : { ...SIGMA, finals: [] };
  assert.ok(A.isFinite(finite));
  assert.equal(A.differ(A.union(A.product(A.union(finite, two), finite, 'minus'), A.product(two, finite, 'and')), two), null);
}));

test('2022-06 1β: the words of A with no word of B inside', () => often(6, 5, roll => {
  const a = someMachine(roll), b = someLoose(roll);
  const inside = A.concat(A.concat(SIGMA, b), SIGMA), l = A.product(a, inside, 'minus');
  const parts = w => cuts(w).flatMap(([, y]) => cuts(y).map(([x]) => x));
  agrees(l, w => takes(a, w) && !parts(w).some(x => takes(b, x)), 'A without B inside');
}));

test('2008-09 1β: the beginnings of the words of a regular language', () => often(6, 6, roll => {
  const m = someMachine(roll), alive = q => !A.isEmpty({ ...m, start: q });
  agrees({ ...m, finals: m.states.filter(alive) }, w => upTo('ab', 4).some(v => takes(m, w + v)), 'beginnings');
}));

test('2007-07 1β: an arithmetic progression of lengths is a regular language', () => {
  for (let p = 0; p < 6; p++) for (let q = 0; q < 5; q++) {
    const tree = R.parse(`${p ? `a^${p}` : 'ε'}${q ? `(a^${q})*` : ''}`, ['a']);
    for (let k = 0; k < 30; k++) assert.equal(R.accepts(tree, 'a'.repeat(k)), q ? k >= p && (k - p) % q === 0 : k === p, `${p} + ${q}n, ${k}`);
  }
});

test('2026-06 2β, 2023-09 2β, 2022-06 2β, 2007-09 2β: a context-free language and a regular one', () => {
  const third = ANSWERS.find(a => a[0] === '2026-06 2β'), sorted = R.toNFA(R.parse('a*b*', ['a', 'b']), ['a', 'b']);
  often(6, 7, roll => {
    const g = someGrammar(roll), words = made(g, LONG), r = someLoose(roll);
    const check = (m, has, what) => alike(G.words(G.intersect(g, m), LONG, { alphabet: ['a', 'b'] }), upTo('ab', LONG).filter(w => words.has(w) && has(w)), what);
    check(third[4].m, third[3], 'third from the end');
    check(sorted, w => !w.includes('ba'), 'a before b');
    check(r, w => takes(r, w), 'L ∩ R');
    check(A.complement(r), w => !takes(r, w), 'L − R');
  });
  const missing = ANSWERS.find(a => a[0] === '2025-09 2β, 2023-09 2β'), m = R.toNFA(R.parse(missing[4].re, ['a', 'b', 'c']), ['a', 'b', 'c']);
  often(6, 8, roll => {
    const g = someGrammar(roll, 'abc'), words = made(g, 5);
    alike(G.words(G.intersect(g, m), 5, { alphabet: ['a', 'b', 'c'] }), upTo('abc', 5).filter(w => words.has(w) && missing[3](w)));
  });
  // R − L is the complement when R = Σ*, and that of notAnbncn is not context-free
  for (let p = 1; p < 4; p++) assert.ok(D.contextFree.beats(inBlocks('abc', (i, j, k) => i === j && j === k), 'a'.repeat(p) + 'b'.repeat(p) + 'c'.repeat(p), p));
});

test('2024-09 2β: palindromes of L need not be context-free, but those of a regular L are', () => {
  const g = G.parse('S → S0 | X\nX → 0X1 | ε'), l = made(g, 9), pal = w => /^0*1*0*$/.test(w) && w === back(w) && (n(w, '1') * 2 === n(w, '0') || !n(w, '1'));
  same('01', 9, w => l.has(w) && w === back(w), pal, 'palindromes of 0ⁿ1ⁿ0ᵐ');
  for (let p = 1; p < 4; p++) assert.ok(D.contextFree.beats(pal, '0'.repeat(p) + '1'.repeat(p) + '0'.repeat(p), p));
  const palindromes = G.parse('S → aSa | bSb | a | b | ε');
  often(10, 9, roll => {
    const m = someLoose(roll);
    alike(G.words(G.intersect(palindromes, m), LONG, { alphabet: ['a', 'b'] }), upTo('ab', LONG).filter(w => w === back(w) && takes(m, w)));
  });
});

test('2024-09 1β, 2020-07 1β: a product can be regular when a factor is not', () => {
  const has = k => k % 2 === 1 || [2, 4, 8, 16, 32].includes(k), tree = R.parse('aaa*', ['a']);
  for (let k = 0; k < 40; k++) assert.equal(Array.from({ length: k + 1 }, (_, i) => i).some(i => has(i) && has(k - i)), R.accepts(tree, 'a'.repeat(k)));
  const equal = G.parse('S → aSb | bSa | SS | ε'), any = G.fromDFA(SIGMA);
  assert.equal(G.differ(G.concat(equal, any), SIGMA, 8), null);
  assert.equal(G.differ(G.union(equal, any), SIGMA, 8), null);
});

test('2021-06 1β and 2β: every order of the letters', () => {
  const some = new Set(['ab', 'ababb'].flatMap(w => upTo('ab', 5).filter(v => [...v].sort().join() === [...w].sort().join())));
  alike([...some].sort(), upTo('ab', 6).filter(LANGUAGES.shuffled.has).sort());
  const equal = P.fromGrammar(G.parse('S → aSb | bSa | SS | ε'));
  same('ab', 6, w => P.accepts(equal, w), w => w.length % 2 === 0 && [...w].sort().join('') === [...'ab'.repeat(w.length / 2)].sort().join(''), 'the orders of (ab)*');
});

test('2019-06 2β: the words of 4 letters that are missing, in order', () => {
  const g = G.parse('S → A | B | AB | BA\nA → a | aAa | aAb | bAa | bAb\nB → b | aBa | aBb | bBa | bBb');
  alike(W.upTo(['a', 'b'], 4).filter(w => w.length === 4 && !G.accepts(g, w)), ['aaaa', 'abab', 'baba', 'bbbb']);
});

test('2014-07 1β: many expressions for one language', () => {
  const first = A.canonical(R.toNFA(R.parse('aa ∪ bb', ['a', 'b']), ['a', 'b']));
  for (let i = 1; i < 9; i++) for (const text of [`aa ∪ bb${' ∪ ∅'.repeat(i)}`, `(aa ∪ bb)${'∅*'.repeat(i)}`, `${'(aa ∪ '.repeat(i)}bb${')'.repeat(i)}`]) {
    const tree = R.parse(text, ['a', 'b']);
    alike(A.canonical(R.toNFA(tree, ['a', 'b'])), first, text);
    assert.equal(R.size(R.simplify(tree)), 5, text);
  }
});

test('2006-09 2β: a grammar where every rule keeps a variable makes nothing', () => often(15, 10, roll => {
  const g = someGrammar(roll), no = { ...g, rules: g.rules.map(([v, right]) => [v, right.some(s => /[A-Z]/.test(s)) ? right : [...right, 'SAB'[roll(3)]]]) };
  assert.ok(G.isEmpty(no));
  alike(G.words(no, 8), []);
  assert.equal(G.accepts(no, ''), false);
  const words = made(g, LONG);
  assert.equal(G.isEmpty(g), !ends(g));
  same('ab', LONG, w => G.accepts(g, w), w => words.has(w), JSON.stringify(g));
}));

/* ---------- Questions 3 and 4 ---------- */

const number = (w, base) => [...w].reduce((sum, c) => sum * base + Number(c), 0);
const numeral = (w, letters) => w === '0' || w !== '' && w[0] !== '0' && [...w].every(c => letters.includes(c));
const parts = w => { const p = w.split('#').map(x => x.length); return p.length === 3 ? p : null; };
const FIB = [0, 1, 1]; while (FIB.at(-1) < 5000) FIB.push(FIB.at(-1) + FIB.at(-2));
/* [question, kind, letters, definition, regular expression, p → word that wins a duel, which duel] */
const LATER = [
  ['2026-06 4ε', 'decidable', 'a', w => FIB.includes(w.length), null, p => 'a'.repeat(FIB[p + 5]), 'contextFree'],
  ['2025-09 4ε', 'regular', 'ab', w => at(w, 'ab') === at(w, 'ba'), `ε ∪ a ∪ b ∪ a${ANY}a ∪ b${ANY}b`],
  ['2025-06 4ε', 'regular', '012', w => numeral(w, '01') && number(w, 2) % 3 === 0, '0 ∪ 1(01*0)*1(0 ∪ 1(01*0)*1)*'],
  ['2024-09 4δ', 'regular', '01', w => n(w, '0') % 2 === 0 && n(w, '1') % 2 === 0, '(00 ∪ 11 ∪ (01 ∪ 10)(00 ∪ 11)*(01 ∪ 10))*'],
  ['2024-09 4ε', 'regular', '0123456789', w => numeral(w, '0123456789') && Number(w) % 7 === 0],
  ['2024-09 4ι', 'regular', '01', w => numeral(w, '01'), '0 ∪ 1(0 ∪ 1)*'],
  ['2024-06 4ζ', 'context-free', 'ab', w => [...w].some((c, i) => c !== w.at(-1 - i)), null, p => 'a'.repeat(p) + 'b' + 'a'.repeat(p + fact(p)), 'regular'],
  ['2024-09 4στ', 'context-free', 'ab', w => { const m = w.match(/^(a*)(b*)(a*)$/); return !!m && m[2].length * 2 === w.length; }, null, p => 'a'.repeat(p) + 'b'.repeat(p), 'regular'],
  ['2024-06 4στ', 'regular', '012', w => numeral(w, '012') && number(w, 3) % 3 === 0, '0 ∪ (1 ∪ 2)(0 ∪ 1 ∪ 2)*0'],
  ['2023-09 4ε', 'context-free', '01#', w => { const p = w.split('#'); return p.length === 2 && p[0].length + 1 === p[1].length; }, null, p => '0'.repeat(p) + '#' + '0'.repeat(p + 1), 'regular'],
  ['2023-09 4στ', 'decidable', '01#', w => { const p = parts(w); return !!p && p[0] < p[1] && p[1] < p[2]; }, null, p => [p, p + 1, p + 2].map(k => '0'.repeat(k)).join('#'), 'contextFree'],
  ['2021-06-1500 4στ', 'decidable', '01#', w => { const p = parts(w); return !!p && p[0] + 1 === p[1] && p[1] + 1 === p[2]; }, null, p => [p, p + 1, p + 2].map(k => '1'.repeat(k)).join('#'), 'contextFree'],
  ['2021-06-1500 4ε', 'context-free', '01#', w => /^[01]*#[01]*$/.test(w) && w.indexOf('#') * 2 + 2 === w.length, null, p => '1'.repeat(p) + '#' + '1'.repeat(p + 1), 'regular'],
  ['2021-06-1300 4ε', 'context-free', '01', w => w.length % 2 === 0 && !w.slice(0, w.length / 2).includes('0'), null, p => '1'.repeat(p) + '0'.repeat(p), 'regular'],
  ['2021-06-1300 4στ', 'context-free', '01', w => w.length % 2 === 1 || !w.slice(0, w.length / 2).includes('0')],
  ['2019-09 4γ', 'context-free', 'ab', w => { const m = w.match(/^(a*)(b*)/); return m[2].length > m[1].length; }, null, p => 'a'.repeat(p) + 'b'.repeat(p + 1), 'regular'],
  ['2019-09 4δ', 'finite', 'ab', w => w === '', 'ε'],
  ['2019-09 4ε', 'context-free', 'ab', w => w !== 'a'.repeat(w.length / 2) + 'b'.repeat(w.length / 2), null, p => 'a'.repeat(p) + 'b'.repeat(p + fact(p)), 'regular'],
  ['2019-06 4δ', 'decidable', 'ab', w => /^(.*)\1$/.test(w), null, p => ('a'.repeat(p) + 'b').repeat(2), 'regular'],
  ['2018-06 4ζ', 'context-free', '01#', w => { const p = w.split('#'); return p.length === 2 && back(p[1]).includes(p[0]); }, null, p => '1'.repeat(p) + '#' + '1'.repeat(p), 'regular'],
  ['2014-03 4στ', 'context-free', 'ab', w => /^a*b*$/.test(w) && n(w, 'a') === n(w, 'b'), null, p => 'a'.repeat(p) + 'b'.repeat(p), 'regular'],
  ['2019-06 4γ', 'context-free', 'ab', w => w.length % 2 === 1 && w === 'a'.repeat(w.length >> 1) + 'b' + 'a'.repeat(w.length >> 1), null, p => 'a'.repeat(p) + 'b' + 'a'.repeat(p), 'regular'],
  ['2015-02 4δ', 'decidable', 'ab', w => w.length % 3 === 0 && w === ['a', 'b', 'a'].map(c => c.repeat(w.length / 3)).join(''), null, p => 'a'.repeat(p) + 'b'.repeat(p) + 'a'.repeat(p), 'contextFree'],
  ['2012-02 4γ', 'finite', 'ab', () => false, '∅'],
  ['2008-02 3α', 'decidable', '.0123456789', w => /^1(\.\d+)?$/.test(w) && String(Math.SQRT2).startsWith(w), null, p => String(Math.SQRT2).slice(0, p + 2), 'regular'],
  ['2008-02 4δ', 'decidable', 'a', w => w.length > 3 && !prime(w.length)],
  ['2008-02 4ε', 'decidable', 'abc', w => n(w, 'a') === n(w, 'b') && n(w, 'b') === n(w, 'c'), null, p => 'a'.repeat(p) + 'b'.repeat(p) + 'c'.repeat(p), 'regular'],
  ['2007-09 4θ', 'regular', 'a', w => w.length % 2 === 0 && w.length > Math.sqrt(143) + 12, 'a^24(aa)*'],
  ['2007-07 4ε', 'regular', 'a', w => w.length % 2 === 0 && w.length >= 92, 'a^92(aa)*']
];

test('questions 3 and 4: the concrete languages in them', () => {
  for (const [q, kind, letters, has, re, play, duel] of LATER) {
    const max = letters.length > 9 ? 3 : letters.length === 1 ? 110 : letters.length === 2 ? 8 : 5;
    const entries = Object.entries(LANGUAGES).filter(([, l]) => l.asked.includes(q)), alphabet = [...letters];
    const hit = entries.find(([, l]) => upTo(letters, max).every(w => l.has(w) === has(w)));
    assert.ok(hit, `${q}: none of ${entries.map(([id]) => id)} is ${upTo(letters, max).filter(has).slice(0, 6).map(W.show)}`);
    const [id, l] = hit;
    assert.equal(l.kind, kind, id);
    const machine = l.machine ?? (l.regex && R.toNFA(R.parse(l.regex, l.alphabet), l.alphabet));
    if (machine) same(letters, max, w => takes(machine, w), has, `the machine of ${id}`);
    if (re) assert.ok(A.differ(R.toNFA(R.parse(re, alphabet), alphabet), machine ?? { ...SIGMA, finals: [] }) === null, id);
    if (l.grammar) assert.ok(G.differ(typeof l.grammar === 'string' ? G.parse(l.grammar) : l.grammar, has, Math.min(max, 7), { alphabet }) === null, id);
    if (play) for (let p = 1; p <= 3; p++) {
      assert.ok(has(play(p)), q);
      assert.equal(D[duel].beats(has, play(p), p), true, `${q}: ${play(p)} beats ${p}`);
    }
  }
  const mine = LATER.map(([q]) => q), more = ['2015-02 2α', '2012-02 4γ'];
  for (const [id, l] of Object.entries(LANGUAGES)) for (const q of l.asked) if (/ [34]/.test(q)) assert.ok(mine.includes(q) || more.includes(q), `${q} ${id} is not checked here`);
});

/* [question, left, right, the unknown somebody else picks, how many solutions, up to which length we try them all] */
const EQUATIONS = [
  ['2026-06 4α', "WW'", "W'W", '', 'infinite', 8], ['2025-09 4α', 'Wba', 'abW', '', 'infinite', 8], ['2025-06 4α', "W'ba", 'baW', '', 'finite', 8],
  ['2024-06 4α', "U'ab", 'baU', '', 'infinite', 8], ['2023-09 4α', 'UUVabbV', 'VUaabVU', '', 'none', 4], ['2022-06 4α', "W'U", "U'W", 'W', 'infinite', 4],
  ['2021-09 4(1)', 'WU', 'UW', 'W', 'infinite', 4], ['2021-06 4α', 'UW', "W'U'", 'W', 'infinite', 4], ['2019-09 4α', 'XaY', 'YbX', 'X', 'none', 4],
  ['2019-06 4α', 'XY', 'YX', 'X', 'infinite', 4], ['2018-06 4α', "(aXY)'", "Y'X'a", '', 'infinite', 2], ['2017-06 4α', 'XYa', 'bYX', '', 'none', 4],
  ['2016-09 4α, 2008-09 4α', 'XaY', 'YbX', '', 'none', 4], ['2008-02 4α', 'aX', 'Xb', '', 'none', 8]
];
test('question 4α: how many words solve the equation', () => {
  const put = (side, v) => {
    const go = s => { let out = ''; for (let i = 0; i < s.length;) {
      let end = i + 1; if (s[i] === '(') while (s[end - 1] !== ')') end++;
      const inside = s[i] === '(' ? go(s.slice(i + 1, end - 1)) : v[s[i]] ?? s[i], turned = s[end] === "'";
      out += turned ? back(inside) : inside; i = end + turned;
    } return out; };
    return go(side);
  };
  for (const [q, left, right, given, verdict, max] of EQUATIONS) {
    const names = [...new Set((left + right).match(/[A-Z]/g))].sort(), words = upTo('ab', max), ok = v => put(left, v) === put(right, v);
    const every = names.reduce((list, x) => list.flatMap(v => words.map(w => ({ ...v, [x]: w }))), [{}]).filter(ok), key = v => names.map(x => v[x]).join();
    const found = S.solve(left, right, ['a', 'b'], max);
    assert.ok(!found.cut && found.map(key).sort().join(' ') === every.map(key).sort().join(' '), `${q}: ${found.length} solutions, not ${every.length}`);
    const said = S.finitelyMany(left, right, ['a', 'b'], 6, given);
    assert.equal(said.verdict, verdict, q);
    if (verdict === 'finite') alike(said.solutions, every);
    if (said.family) for (const w of given ? ['a', 'ab', 'aab', 'bba'] : ['']) {
      const some = [0, 1, 2, 3].map(k => ({ ...S.grow(said.family, k, given ? { [given]: w } : {}), ...given && { [given]: w } }));
      assert.ok(some.every(ok) && new Set(some.map(key)).size === 4, `${q} with ${given || 'nothing'} = ${w}`);
    }
  }
});

test('2024-09 4α, 2021-09 4(5), 2008-02 4β: equal for every two languages', () => often(8, 11, (roll, i) => {
  const a = someLoose(roll), b = i % 2 ? someMachine(roll) : someLoose(roll);
  assert.ok(A.differ(A.star(A.concat(A.star(a), A.star(b))), A.star(A.union(a, b))) === null, '(A*B*)* = (A ∪ B)*');
  assert.ok(A.differ(A.concat(A.reversal(a), A.reversal(b)), A.reversal(A.concat(b, a))) === null, 'AᴿBᴿ = (BA)ᴿ');
  assert.ok(A.differ(A.concat(A.star(A.concat(a, b)), a), A.concat(a, A.star(A.concat(b, a)))) === null, '(AB)*A = A(BA)*');
}));

test('2018-06 4δ, 2016-09 4δ and 4ε: a letter less, and only the odd lengths', () => often(6, 12, roll => {
  const m = someLoose(roll), one = A.split(m), two = (q, i) => `${q}/${i}`;
  const drop = { ...one, states: one.states.flatMap(q => [two(q, 0), two(q, 1)]), start: two(one.start, 0), finals: one.finals.map(q => two(q, 1)),
    moves: one.moves.flatMap(([p, c, q]) => [[two(p, 0), c, two(q, 0)], [two(p, 1), c, two(q, 1)], ...c ? [[two(p, 0), '', two(q, 1)]] : []]) };
  agrees(drop, w => cuts(w).some(([x, z]) => takes(m, x + 'a' + z) || takes(m, x + 'b' + z)), 'drop');
  const odd = table('ab', 'q1', { q0: 'q1 q1', q1: 'q0 q0' }), g = someGrammar(roll), words = made(g, LONG);
  agrees(A.product(m, odd, 'and'), w => w.length % 2 === 1 && takes(m, w), 'odd lengths');
  alike(G.words(G.intersect(g, odd), LONG, { alphabet: ['a', 'b'] }), upTo('ab', LONG).filter(w => w.length % 2 && words.has(w)));
}));

test('2025-06 4στ, 2025-09 4στ: other letters, or none', () => often(6, 13, roll => {
  const m = someLoose(roll), g = someGrammar(roll), words = made(g, 7);
  const unary = { ...g, rules: g.rules.map(([v, right]) => [v, right.map(s => s === 'b' ? 'a' : s)]) }, lengths = new Set([...words].map(w => w.length));
  alike(G.words(unary, 7).map(w => w.length), [...lengths].sort((x, y) => x - y));
  const gone = A.relabel(m, { a: '' }), renamed = A.relabel(m, { b: 'a' });
  for (let k = 0; k < 5; k++) {
    const row = { alphabet: ['a', 'b'], states: Array.from({ length: k + 1 }, (_, i) => `n${i}`), start: 'n0', finals: [`n${k}`],
      moves: Array.from({ length: k + 1 }, (_, i) => [[`n${i}`, 'a', `n${i}`], ...i < k ? [[`n${i}`, 'b', `n${i + 1}`]] : []]).flat() };
    assert.equal(A.accepts(gone, 'b'.repeat(k)), !A.isEmpty(A.product(m, row, 'and')), `${k} times b`);
    assert.equal(A.accepts(renamed, 'a'.repeat(k)), upTo('ab', k).some(w => w.length === k && takes(m, w)));
  }
}));

test('2025-09 3, 2019-09 4ι, 2019-06 4στ: what a program can decide', () => often(7, 14, roll => {
  const g = someGrammar(roll), m = someMachine(roll), out = G.intersect(g, A.complement(m)), words = [...made(g, 7)];
  const odd = words.filter(w => !takes(m, w)).sort((x, y) => x.length - y.length || (x < y ? -1 : 1))[0];
  if (odd !== undefined) assert.ok(!G.isEmpty(out) && G.words(out, 7, { alphabet: ['a', 'b'] })[0] === odd, 'L(G) ⊆ L(M)');
  else assert.ok(G.words(out, 7).length === 0);
  const loose = A.determinize(someLoose(roll)), k = loose.states.length;
  if (k < 7) assert.equal(A.isFinite(loose), !upTo('ab', 2 * k - 1).some(w => w.length >= k && takes(loose, w)), 'infinite means a word between k and 2k');
}));

test('2025-06 3: a variable that a word cannot do without', () => often(8, 15, roll => {
  const g = someGrammar(roll), words = [...made(g, 5)], less = { ...g, rules: g.rules.filter(([v, right]) => v !== 'A' && !right.includes('A')) };
  const rest = less.rules.length ? made(less, 5) ?? new Set() : new Set();
  const inTree = t => t.symbol === 'A' || (t.children ?? []).some(inTree);
  for (const w of words.slice(0, 12)) {
    assert.equal(G.accepts(less, w), rest.has(w));
    if (!rest.has(w)) assert.ok(inTree(G.tree(g, w)), 'every tree has it');
  }
  // Useless: no derivation of a word has it. Then nothing is lost without it
  if (G.useless(g).includes('A')) alike([...rest].sort(), words.sort());
}));

test('2021-06 4δ: sometimes 2ⁿ states are needed', () => {
  for (let k = 1; k < 9; k++) {
    const m = R.toNFA(R.parse(`${ANY}a${'(a∪b)'.repeat(k - 1)}`, ['a', 'b']), ['a', 'b']);
    assert.equal(A.minimize(m).states.length, 2 ** k);
  }
});

test('2024-09 3: a machine that decides the palindromes is symmetric', () => {
  const m = T.build(`start: R —⊔→ yes
@start —a→ tookA: ⊔R_⊔L —a→ back: ⊔L_⊔ → @start
@start —b→ tookB: ⊔R_⊔L —b→ @back
@tookA —⊔→ yes
@tookB —⊔→ yes
@tookA —b→ no
@tookB —a→ no`, ['a', 'b']);
  for (const w of upTo('ab', 6)) assert.equal(T.answer(m, w), w === back(w) ? 'yes' : 'no', W.show(w));
});

/* ---------- What a hint shows: the shortest derivation, two trees, the best cut ---------- */

/** For every part w[i…j) and variable: the fewest rules that make it, and how many trees up to a height do, 2 for more. */
function treesOf(g, w, height = 12) {
  const end = w.length, key = (v, i, j) => `${v} ${i} ${j}`, isVar = s => /^[A-Z]/.test(s), rules = [...new Map(g.rules.map(r => [JSON.stringify(r), r])).values()];
  let row = new Map();
  for (let h = 0; h < height; h++) {
    const next = new Map();
    for (const [v, right] of rules) for (let i = 0; i <= end; i++) {
      let ends = new Map([[i, [1, 1]]]);
      for (const s of right) {
        const on = new Map();
        for (const [k, [cost, many]] of ends) for (let j = k; j <= end; j++) {
          const part = isVar(s) ? row.get(key(s, k, j)) : j === k + 1 && w[k] === s && [0, 1], old = on.get(j) ?? [Infinity, 0];
          if (part) on.set(j, [Math.min(old[0], cost + part[0]), Math.min(2, old[1] + many * part[1])]);
        }
        ends = on;
      }
      for (const [j, [cost, many]] of ends) { const old = next.get(key(v, i, j)) ?? [Infinity, 0]; next.set(key(v, i, j), [Math.min(old[0], cost), Math.min(2, old[1] + many)]); }
    }
    row = next;
  }
  return row.get(key(g.start, 0, end)) ?? [Infinity, 0];
}
const leaves = t => t.children ? t.children.map(leaves).join('') : t.symbol, inner = t => t.children ? 1 + t.children.reduce((sum, c) => sum + inner(c), 0) : 0;

test('a derivation has the fewest rules, and a second tree is shown exactly when there is one', () => {
  const asked = ['S → aSb | bSa | SS | ε', 'S → aSbS | bSaS | ε', 'S → ABC\nA → aA | ε\nB → aBb | ε\nC → Cb | ε', 'S → ABS\nA → S\nB → aBb | ε', 'S → aA | b\nA → S | aB | B\nB → b | A'].map(s => G.parse(s));
  const look = g => {
    for (const w of upTo('ab', 3)) {
      const [cost, many] = treesOf(g, w), t = G.tree(g, w), two = G.twoTrees(g, w), what = `${G.print(g)}, ${W.show(w)}`;
      assert.equal(t ? inner(t) : Infinity, cost, what);
      if (t) assert.equal(G.derivation(g, w).length, cost + 1, what);
      assert.equal(two !== null, many > 1, what);
      if (two) assert.ok(two.every(x => leaves(x) === w) && JSON.stringify(two[0]) !== JSON.stringify(two[1]), what);
    }
  };
  asked.forEach(look);
  often(7, 16, roll => look(someGrammar(roll)));
});

test('the opponent picks the cut that resists longest', () => often(12, 17, roll => {
  const list = new Set(upTo('ab', 8).filter(() => roll(3))), has = w => w.length > 8 ? w.length % 3 === 0 : list.has(w), max = 6;
  const w = [...list].filter(w => w.length > 2 && w.length < 6)[roll(20)], p = 1 + roll(w.length - 1), spots = [...w, ''].map((_, i) => i), escapes = parts => [0, 1, 2, 3, 4, 5, 6].find(i => !has(parts(i)));
  const three = spots.flatMap(i => spots.filter(j => j > i && j <= p).map(j => escapes(k => w.slice(0, i) + w.slice(i, j).repeat(k) + w.slice(j))));
  const five = spots.flatMap(a => spots.flatMap(b => spots.flatMap(c => spots.filter(d => a <= b && b <= c && c <= d && (a < b || c < d)).map(d =>
    escapes(k => w.slice(0, a) + w.slice(a, b).repeat(k) + w.slice(b, c) + w.slice(c, d).repeat(k) + w.slice(d))))));
  for (const [duel, all] of [[D.regular, three], [D.contextFree, five]]) {
    const best = all.includes(undefined) ? null : Math.max(...all);
    assert.equal(duel.splits(w, p).length, all.length);
    assert.equal(duel.beats(has, w, p, max), best !== null);
    assert.equal(duel.escape(has, duel.opponent(has, w, p, max), max), best);
  }
}));

/* ---------- While a player builds: the same object, changed between two questions ---------- */

test('an answer is about the machine as it is now, not as it was', () => often(10, 18, roll => {
  const words = upTo('ab', 4), any = list => list[roll(list.length)], copy = v => JSON.parse(JSON.stringify(v));
  const fresh = (thing, change, ...asks) => {
    asks.forEach(ask => ask(thing));
    change(thing);
    for (const ask of asks) alike(ask(thing), ask(copy(thing)), `after a change, ${ask}`);
  };
  fresh(someLoose(roll), any([m => m.moves.push(['q0', 'a', 'q1']), m => { m.moves[0][2] = 'q2'; }, m => { m.finals.length = 0; }, m => m.moves.pop()]),
    m => words.map(w => A.accepts(m, w)), m => A.canonical(m), m => A.words(m, 5), m => A.problems(m), m => R.fromMachine(m));
  fresh(someGrammar(roll), any([g => g.rules.push(['S', ['a']]), g => { g.rules[0][1] = ['b']; }, g => g.rules.pop(), g => { g.start = 'A'; }]),
    g => words.map(w => G.accepts(g, w)), g => G.words(g, 4), g => G.tree(g, 'ab'), g => G.useless(g), g => P.words(P.fromGrammar(g), 3));
  fresh(copy(stack('ab', 'a', 'p', 'q', 'p a - p a', 'p - - q -', 'q b a q -')), any([p => { p.moves[0][4] = 'aa'; }, p => p.moves.pop(), p => { p.finals[0] = 'p'; }]),
    p => words.map(w => P.accepts(p, w)), p => P.run(p, 'ab'), p => P.words(p, 4));
}));

test('the order is that of the alphabet, also when it is not a, b, c', () => often(12, 19, roll => {
  const letters = ['ba', 'cab', '10'][roll(3)], m = someLoose(roll, letters), other = someLoose(roll, letters);
  const words = upTo(letters, 4), yes = words.filter(w => takes(m, w)), first = words.find(w => takes(m, w) !== takes(other, w)), apart = A.differ(m, other);
  alike(W.upTo([...letters], 4), words);
  alike(A.words(m, 5).filter(w => w.length < 5), yes.slice(0, 5));
  alike(G.words(G.fromDFA(m), 4, { alphabet: [...letters] }), yes);
  if (first !== undefined) assert.equal(apart.word, first);
  else assert.ok(!apart || apart.word.length > 4);
  // A letter, state or move that is there twice counts once
  const twice = { ...m, alphabet: [...letters, letters[0]], states: [...m.states, 'q0'], finals: [...m.finals, ...m.finals], moves: [...m.moves, ...m.moves] };
  alike(A.counts(twice, 4), A.counts(m, 4));
  alike(A.canonical(twice), A.canonical(m));
}));

test('a run that fails leaves as little on the stack as it can', { todo: 'pushdown.run looks at the stack only when the whole word is read' }, () => {
  const p = stack('ab', 'x', 'p', 'p', 'p a - q xx', 'p a - p x');
  assert.equal(P.run(p, 'ab').trace.at(-1).stack, 'x');
});
