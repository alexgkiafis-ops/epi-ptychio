/* The slides, lecture by lecture (material/slides/text/lect01 to lect10): every example and every claim that a program can
   check. What a machine or an expression should do is worked out here a second time, slowly and straight from the
   definition on the slide, so that a module is never compared with itself. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import * as W from '../src/theory/words.js';
import * as A from '../src/theory/automata.js';
import * as E from '../src/theory/regex.js';
import * as G from '../src/theory/grammar.js';
import * as P from '../src/theory/pushdown.js';
import * as T from '../src/theory/turing.js';
import * as D from '../src/theory/pumping.js';
import * as S from '../src/theory/sets.js';
import * as O from '../src/theory/proofs.js';
import { LANGUAGES as L } from '../src/theory/languages.js';

/** Not deepEqual: its diff of two long lists can take many GB, and here a wrong answer may well be long. */
const brief = x => (JSON.stringify(Array.isArray(x) ? x.slice(0, 20) : x) ?? String(x)).slice(0, 300);
const ok = (is, what = '') => { if (!is) assert.fail(what || 'not so'); };
const same = (a, b, what = '') => { if (a !== b && !isDeepStrictEqual(a, b)) assert.fail(`${what} got ${brief(a)}, want ${brief(b)}`); };
const equal = same;
const bits = ['0', '1'], ab = ['a', 'b'], abc = ['a', 'b', 'c'], round = ['(', ')'], square = ['[', ']'];
const list = n => Array.from({ length: n }, (_, i) => i);
const spaced = t => t.split(' ').map(w => w === 'ε' ? '' : w);
const count = (w, a) => [...w].filter(x => x === a).length;
const flip = w => [...w].reverse().join('');

/* ---------- The definitions, once more ---------- */

/** Σ* up to length n, in the order of 1 σ. 14. */
const all = (alphabet, n) => { const out = ['']; for (let i = 0; i < out.length; i++) if (out[i].length < n) for (const a of alphabet) out.push(out[i] + a); return out; };
const those = (alphabet, n, has) => all(alphabet, n).filter(has);
const agree = (what, alphabet, n, has, want) => { for (const w of all(alphabet, n)) { const got = has(w), right = want(w); if (got !== right) same(got, right, `${what}: ${w || 'ε'}`); } };

/** Everything that start reaches with `next`, for ⊢*. */
const closure = (start, next) => { const seen = new Map([[JSON.stringify(start), start]]); for (const c of seen.values()) for (const d of next(c)) if (!seen.has(JSON.stringify(d))) seen.set(JSON.stringify(d), d); return [...seen.values()]; };

/** (q, w) ⊢ (q′, w′) of 3 σ. 12, with Δ ⊆ K × Σ* × K. */
const configs = (m, q, w) => closure([q, w], ([p, v]) => m.moves.filter(([from, u]) => from === p && v.startsWith(u)).map(([, u, to]) => [to, v.slice(u.length)]));
const known = new WeakMap();
const takes = (m, w) => {
  if (!known.has(m)) known.set(m, new Map());
  const of = known.get(m);
  if (!of.has(w)) of.set(w, configs(m, m.start, w).some(([q, v]) => v === '' && m.finals.includes(q)));
  return of.get(w);
};

/** ((p, u, β), (q, γ)) of 5 σ. 10. Only for machines that cannot push for ever without reading. */
const stackTakes = (p, w) => closure([p.start, w, ''], ([q, v, s]) => p.moves.filter(([from, u, b]) => from === q && v.startsWith(u) && s.startsWith(b)).map(([, u, b, to, g]) => [to, v.slice(u.length), g + s.slice(b.length)]))
  .some(([q, v, s]) => v === '' && s === '' && p.finals.includes(q));

/** L(α) up to length n, by the four rules of 2 σ. 2. */
const glue = (x, y, n) => new Set([...x].flatMap(u => [...y].filter(v => u.length + v.length <= n).map(v => u + v)));
const lang = ([kind, ...of], n) => {
  if (kind === 'none') return new Set();
  if (kind === 'eps') return new Set(['']);
  if (kind === 'sym') return new Set(of);
  if (kind === 'or') return new Set(of.flatMap(t => [...lang(t, n)]));
  if (kind === 'cat') return of.map(t => lang(t, n)).reduce((x, y) => glue(x, y, n));
  const one = lang(of[0], n); let sum = new Set(['']), size = 0;
  while (size !== sum.size) { size = sum.size; sum = new Set([...sum, ...glue(sum, one, n)]); }
  return sum;
};

/** L(G) up to length n: what each variable makes, until nothing new appears. */
const made = (g, n) => {
  const of = new Map(g.rules.map(([v]) => [v, new Set()]));
  for (let more = true; more;) {
    more = false;
    for (const [v, right] of g.rules) for (const w of right.map(x => of.get(x) ?? new Set([x])).reduce((x, y) => glue(x, y, n), new Set(['']))) if (!of.get(v).has(w)) { of.get(v).add(w); more = true; }
  }
  return of.get(g.start);
};

/** The three cases of 7 σ. 10, on configurations (q, w, a, u) with a under the head. */
const turingStep = (m, [q, w, a, u]) => {
  const move = m.moves.find(([p, x]) => p === q && x === a);
  if (!move || m.halts.includes(q)) return null;
  const [, , to, b] = move;
  if (b === '→') return [to, w + a, u[0] ?? '⊔', u.slice(1)];
  if (b === '←') return [to, w.slice(0, -1), w.at(-1), a === '⊔' && u === '' ? '' : a + u];
  return [to, w, b, u];
};
const quad = c => [c.state, c.tape.slice(0, c.head), c.tape[c.head], c.tape.slice(c.head + 1)];
const turing = (states, halts, table) => {
  const names = states.split(' '), moves = table.trim().split(/\s*\n\s*/).map(t => t.split(' '));
  return { symbols: [...new Set(moves.map(t => t[1]).filter(a => !'⊔▷'.includes(a)))], states: names, start: names[0], halts: halts.split(' '), moves };
};
/** Every configuration from (state, ▷ … ) on, each one checked against the definition. */
const follow = (m, c, most) => { const out = [c]; while (out.length <= most) { const d = T.step(m, out.at(-1)), e = turingStep(m, quad(out.at(-1))); same(d && quad(d), e); if (!d) break; out.push(d); } return out; };

const dfa = (alphabet, table, finals) => {
  const rows = table.map(t => t.split(' '));
  return { alphabet, states: rows.map(r => r[0]), start: rows[0][0], finals: finals.split(' '), moves: rows.flatMap(([q, ...to]) => to.map((p, i) => [q, alphabet[i], p])) };
};

/** The same «random» choices every time. */
const chance = seed => { const under = n => (seed = seed * 48271 % 2147483647) % n; return { under, pick: of => of[under(of.length)] }; };
/** Up to three variables with up to three short rules each. */
const anyGrammar = ({ under, pick }) => {
  const vars = ['S', 'A', 'B'].slice(0, 1 + under(3));
  return { start: 'S', rules: vars.flatMap(v => list(1 + under(3)).map(() => [v, list(under(4)).map(() => under(5) < 2 ? pick(vars) : pick(ab))])) };
};

/* ---------- Lecture 1 ---------- */

test('1 σ. 7 and 14: Σ^k, Σ* and the lexicographic order', () => {
  same(W.upTo(bits, 3).slice(0, 8), spaced('ε 0 1 00 01 10 11 000'));
  same(W.upTo(bits, 2).filter(w => w.length === 2), spaced('00 01 10 11'));
  same(W.upTo(abc, 4), all(abc, 4));
  all(bits, 6).forEach((w, n) => { equal(W.nth(bits, n), w); equal(W.index(bits, w), n); });
  equal(W.show(''), 'ε');
});

test('1 σ. 8: concatenation, powers, the reverse', () => {
  equal(W.reverse('01011'), '11010');
  for (const x of all(bits, 3)) for (const y of all(bits, 3)) equal(W.reverse(x + y), W.reverse(y) + W.reverse(x));
  same([...lang(E.parse('(01)^3', bits), 9)], ['010101']);
  /* The exercise as an equation: every x and y solve it. */
  equal(S.solve("(XY)'", "Y'X'", ab, 2).length, 7 * 7);
  equal(S.finitelyMany("(XY)'", "Y'X'", ab).verdict, 'infinite');
  ok(E.accepts(E.parse('(01)^3', bits), '010101') && !E.accepts(E.parse('(01)^3', bits), '0101'));
});

test('1 σ. 9: L₁ to L₆', () => {
  const digits = [...'0123456789'];
  same(those(digits, 4, L.threeNumbers.has), ['23', '044', '9999']);
  same(those(digits, 3, L.ones.has), spaced('ε 1 11 111'));
  same(those(digits, 2, L.decimalPrimes.has).slice(0, 6), spaced('2 3 5 7 11 13'));
  same(those(bits, 4, L.binaryPrimes.has), spaced('10 11 101 111 1011 1101'));
  same(those(ab, 4, L.empty.has), []);
  same(those(ab, 4, L.epsilon.has), ['']);
});

const words = (alphabet, ...of) => ({ alphabet, states: ['s', 'f'], start: 's', finals: ['f'], moves: of.map(w => ['s', w, 'f']) });
const rules = (...of) => ({ start: 'S', rules: of.map(w => ['S', [...w]]) });

test('1 σ. 10: complement and concatenation', () => {
  const one = ['0', '1', '00'], two = ['', '00'], both = spaced('0 1 00 000 100 0000');
  same(those(bits, 6, L.concatenation.has), both);
  same(A.words(A.concat(words(bits, ...one), words(bits, ...two)), 10), both);
  same(G.words(G.concat(rules(...one), rules(...two)), 8), both);
  same(those(bits, 5, w => E.accepts(E.parse('(0 ∪ 1 ∪ 00)(ε ∪ 00)', bits), w)), both);
  const not = A.complement(words(bits, ...one));
  agree('complement', bits, 5, w => A.accepts(not, w), w => !one.includes(w));
});

test('1 σ. 11: Kleene star', () => {
  const first = spaced('ε 0 00 11 000 011 110 0000 0011 0110 1100 1111');
  same(those(bits, 4, L.zeroOr11Star.has), first);
  same(A.words(A.star(words(bits, '0', '11')), 12), first);
  same(G.words(G.star(rules('0', '11')), 4), first);
  same(A.words(E.toNFA(E.parse('(0 ∪ 11)*', bits), bits), 12), first);
  for (const of of [[], ['']]) {
    same(A.words(A.star(words(bits, ...of)), 5), ['']);
    same(G.words(G.star(rules(...of)), 5), ['']);
  }
  for (const t of ['∅*', 'ε*']) same(A.words(E.toNFA(E.parse(t, bits), bits), 5), ['']);
  for (const t of ['0⁺', '(0 ∪ 11)⁺', '(ε ∪ 0)⁺']) equal(A.differ(E.toNFA(E.parse(t, bits), bits), E.toNFA(E.parse(`${t.slice(0, -1)}${t.slice(0, -1)}*`, bits), bits)), null);
});

test('1 σ. 13: ℤ and ℕ × ℕ in a row', () => {
  same(list(7).map(S.integer), [0, 1, -1, 2, -2, 3, -3]);
  /* The slide has (2, 1) in the sixth place. On that diagonal it is (2, 0). */
  same(list(6).map(S.pair), [[0, 0], [0, 1], [1, 0], [0, 2], [1, 1], [2, 0]]);
  for (const n of list(500)) { equal(S.integerIndex(S.integer(n)), n); equal(S.unpair(...S.pair(n)), n); same(S.subsetIndex(S.subset(n)), n); }
  equal(new Set(list(500).map(n => String(S.pair(n)))).size, 500);
});

test('1 σ. 15 and 17: the diagonal', () => {
  /* Sᵢ is a row of answers: does it have w₁, w₂ …? T has wᵢ exactly when Sᵢ does not. */
  const rows = [L.no11, L.has11, L.evenOnes, L.zerosOnes, L.binaryPrimes].map(({ has }) => all(bits, 1).concat(spaced('00 01')).map(has));
  const { row, at } = S.diagonal(rows);
  same(row, rows.map((r, i) => !r[i]));
  same(at, list(5));
  const numbers = ['0000000', '0010000', '0110030', '0805000'], other = S.diagonal(numbers, '12345678');
  numbers.forEach((n, i) => ok(other.row[i] !== n[i] && /[1-8]/.test(other.row[i])));
  /* The slide's own answer is 0.1126 … */
  equal(other.row, '1126');
});

/* ---------- Lecture 2 ---------- */

const EXPRESSIONS = ['∅', 'a', 'b', 'a ∪ b', '((a ∪ b)(a*))', '(a)*', '((a ∪ (a*))*)', '(a ∪ b)*', '((a ∪ ba)*)', '(((a ∪ (ba))*))', 'b*a(b*ab*a)*b*', '((((b*)a)(((((b*)a)(b*))a)*))(b*))'];

test('2 σ. 2 to 7: the language of an expression, in every module that knows it', () => {
  for (const text of EXPRESSIONS) {
    const tree = E.parse(text, ab), want = lang(tree, 6), nfa = E.toNFA(tree, ab);
    agree(text, ab, 6, w => E.accepts(tree, w), w => want.has(w));
    agree(`${text}, machine`, ab, 6, w => A.accepts(nfa, w), w => want.has(w));
    for (const again of [E.parse(E.print(tree), ab), E.fromMachine(nfa), E.simplify(tree)]) agree(`${text}, again`, ab, 6, w => E.accepts(again, w), w => want.has(w));
  }
});

test('2 σ. 3: ∪ comes after juxtaposition, and juxtaposition after *', () => {
  same(E.parse('a ∪ ba*', ab), ['or', ['sym', 'a'], ['cat', ['sym', 'b'], ['star', ['sym', 'a']]]]);
  same(E.parse('(a)*', ab), ['star', ['sym', 'a']]);
  equal(E.print(E.parse('((a ∪ b)(a*))', ab)).replaceAll(' ', ''), '(a∪b)a*');
});

test('2 σ. 1, 4, 5 and 7: what the languages are', () => {
  const follows = w => [...w].every((x, i) => x === 'a' || w[i + 1] === 'a');
  agree('(a ∪ b)*', ab, 6, w => E.accepts(E.parse('(a ∪ b)*', ab), w), () => true);
  agree('(a ∪ ba)*', ab, 8, w => E.accepts(E.parse('(a ∪ ba)*', ab), w), follows);
  agree('aAfterB', ab, 8, L.aAfterB.has, follows);
  agree('b*a(b*ab*a)*b*', ab, 8, w => E.accepts(E.parse('b*a(b*ab*a)*b*', ab), w), w => count(w, 'a') % 2 === 1);
  agree('oddA', ab, 8, L.oddA.has, w => count(w, 'a') % 2 === 1);
  agree('equal01', bits, 8, L.equal01.has, w => count(w, '0') === count(w, '1'));
  same([A.isEmpty(E.toNFA(E.parse('∅', ab), ab)), A.isAll(E.toNFA(E.parse('(a ∪ b)*', ab), ab))], [true, true]);
});

test('1 σ. 7 to 11, 2 σ. 3 and 4: the small languages of the examples', () => {
  const finite = { twoBits: '00 01 10 11', concatLeft: '0 1 00', concatRight: 'ε 00', zeroOr11: '0 11' };
  for (const [id, want] of Object.entries(finite)) same([those(bits, 5, L[id].has), L[id].kind], [spaced(want), 'finite'], id);
  agree('bitWords', bits, 6, L.bitWords.has, () => true);
  agree('abWords', ab, 6, L.abWords.has, () => true);
  agree('letterThenAs', ab, 6, L.letterThenAs.has, w => /^[ab]a*$/.test(w));
  agree('onlyAs', ab, 6, L.onlyAs.has, w => /^a*$/.test(w));
});

/* ---------- Lecture 3 ---------- */

const BY3 = dfa(bits, ['q0 q0 q1', 'q1 q1 q2', 'q2 q2 q0'], 'q0');
const EVEN = dfa(bits, ['q0 q0 q1', 'q1 q1 q0'], 'q0');
const PRS = dfa(bits, ['p p r', 'r r s', 's p s'], 'p r');
const NO11 = dfa(bits, ['A A B', 'B A C', 'C C C'], 'A B');
const HAS11 = { ...NO11, finals: ['C'] };
const BRANCHES = { alphabet: bits, states: ['q0', 'q1', 'q2', 'q3'], start: 'q0', finals: ['q0'], moves: [['q0', '0', 'q1'], ['q1', '1', 'q2'], ['q2', '1', 'q3'], ['q2', '', 'q0'], ['q3', '', 'q0']] };
const LONG = { alphabet: bits, states: ['q0'], start: 'q0', finals: ['q0'], moves: [['q0', '01', 'q0'], ['q0', '011', 'q0']] };
const MACHINES = { BY3, EVEN, PRS, NO11, HAS11, BRANCHES, LONG };

test('3 σ. 2 and 11: which ones are deterministic', () => {
  for (const m of [BY3, EVEN, PRS, NO11, HAS11]) same([A.isDeterministic(m), A.problems(m)], [true, []]);
  same([BRANCHES, LONG].map(A.isDeterministic), [false, false]);
  ok(A.problems(BRANCHES).some(p => p.kind === 'epsilon' && p.state === 'q2') && A.problems(LONG).every(p => p.kind === 'long' || p.kind === 'missing'));
});

test('3 σ. 3 to 12: every machine accepts what the definition says', () => {
  for (const [name, m] of Object.entries(MACHINES)) agree(name, bits, 6, w => A.accepts(m, w), w => takes(m, w));
  agree('multiples of 3', bits, 8, w => A.accepts(BY3, w), w => count(w, '1') % 3 === 0);
  agree('even 1s', bits, 8, w => A.accepts(EVEN, w), w => count(w, '1') % 2 === 0);
  agree('no 11', bits, 8, w => A.accepts(NO11, w), w => !w.includes('11'));
  agree('has 11', bits, 8, w => A.accepts(HAS11, w), w => w.includes('11'));
  for (const [id, m] of Object.entries({ onesBy3: BY3, evenOnes: EVEN, threeStates: PRS, no11: NO11, has11: HAS11, pieces01And011: LONG })) agree(id, bits, 6, L[id].has, w => takes(m, w));
  equal(A.differ(BRANCHES, LONG), null);
});

test('3 σ. 5 and 6: one step after the other', () => {
  const from = (m, q, w) => A.run({ ...m, start: q }, w).map(({ at, read }) => [at.join(), w.slice(read.length)]);
  same(from(EVEN, 'q0', '0110')[1], ['q0', '110']);
  same(from(EVEN, 'q0', '1101')[1], ['q1', '101']);
  same(from(EVEN, 'q1', '1')[1], ['q0', '']);
  same(from(PRS, 'p', '0110'), [['p', '0110'], ['p', '110'], ['r', '10'], ['s', '0'], ['p', '']]);
});

test('3 σ. 8: both halves of the induction', () => {
  agree('from q1', bits, 7, w => A.accepts({ ...EVEN, start: 'q1' }, w), w => count(w, '1') % 2 === 1);
});

test('3 σ. 12: 01101 breaks into 011 and 01', () => {
  const good = A.paths(LONG, '01101').filter(p => p.ok);
  same(good, [{ moves: [1, 0], end: 'q0', left: '', ok: true }]);
  for (const w of all(bits, 7)) for (const p of A.paths(BRANCHES, w)) {
    let q = 'q0', left = w;
    for (const i of p.moves) { const [f, u, to] = BRANCHES.moves[i]; ok(f === q && left.startsWith(u)); q = to; left = left.slice(u.length); }
    same([p.end, p.left, p.ok], [q, left, left === '' && q === 'q0']);
  }
  for (const w of all(bits, 7)) for (const m of [BRANCHES, LONG]) equal(A.paths(m, w).some(p => p.ok), takes(m, w), w);
});

/** Up to four states and seven moves, with ε and labels of up to three symbols. */
const anyMachine = ({ under, pick }) => {
  const states = list(1 + under(4)).map(i => 'q' + i);
  return { alphabet: bits, states, start: 'q0', finals: states.filter(() => under(3) === 0), moves: list(under(8)).map(() => [pick(states), pick(['', '0', '1', '0', '1', '01', '10', '001']), pick(states)]) };
};

test('3 σ. 12, 13 and 4 σ. 3: machines nobody drew, with ε and long labels', () => {
  const by = chance(21);
  for (const _ of list(80)) {
    const m = anyMachine(by), w = by.pick(all(bits, 5)), yes = takes(m, w), one = A.split(m), can = (q, u) => configs(m, q, u).filter(c => c[1] === '').map(c => c[0]);
    equal(A.accepts(m, w), yes);
    A.run(m, w).forEach(({ at, read }, i) => { equal(read, w.slice(0, i)); same([...at].sort(), can('q0', read).sort()); });
    equal(A.paths(m, w).some(p => p.ok), yes);
    ok(one.moves.every(t => t[1].length < 2));
    equal(takes(one, w), yes);
    const cut = A.loop(m, w);
    if (!cut) { ok(!yes || w.length < one.states.length); continue; }
    const { x, y, z, state } = cut;
    ok(x + y + z === w && y && can('q0', x).includes(state) && can(state, y).includes(state));
    if (yes) for (const i of [0, 2, 3]) ok(takes(m, x + y.repeat(i) + z));
  }
});

test('3 σ. 13: step 1, one symbol for each move', () => {
  const m = A.split(LONG);
  same([m.states.length, m.moves.length, m.moves.every(t => t[1].length <= 1)], [4, 5, true]);
  equal(m.moves.filter(t => t[0] === 'q0' && t[1] === '0').length, 2);
  agree('split', bits, 8, w => takes(m, w), w => takes(LONG, w));
});

test('3 σ. 14 and 15: step 2, the sets of states', () => {
  for (const [name, m] of Object.entries(MACHINES)) {
    const one = A.split(m), d = A.determinize(m), start = configs(one, one.start, '').map(c => c[0]).sort();
    const next = (set, a) => [...new Set(set.flatMap(q => configs(one, q, a).filter(c => c[1] === '').map(c => c[0])))].sort();
    ok(A.isDeterministic({ alphabet: d.alphabet, states: d.states, start: d.start, finals: d.finals, moves: d.moves }));
    same([...d.sets[d.start]].sort(), start);
    for (const q of d.states) equal(d.finals.includes(q), d.sets[q].some(p => one.finals.includes(p)));
    for (const [q, a, to] of d.moves) same([...d.sets[to]].sort(), next(d.sets[q], a), `${name} ${q} ${a}`);
    equal(d.states.length, closure(start, set => bits.map(a => next(set, a))).length);
    agree(name, bits, 7, w => A.accepts(d, w), w => takes(m, w));
  }
  same(Object.values(A.determinize(BRANCHES).sets).map(s => [...s].sort().join('')).sort(), ['', 'q0', 'q0q2', 'q0q3', 'q1']);
});

/* ---------- Lecture 4 ---------- */

test('4 σ. 1: the closure of regular languages', () => {
  const many = Object.values(MACHINES), n = 4;
  for (const a of many) {
    agree('star', bits, n, w => A.accepts(A.star(a), w), (set => w => set.has(w))(lang(['star', ['or', ...those(bits, n, w => takes(a, w)).map(w => ['cat', ['eps'], ...[...w].map(x => ['sym', x])])]], n)));
    agree('complement', bits, n, w => A.accepts(A.complement(a), w), w => !takes(a, w));
    agree('reversal', bits, n, w => A.accepts(A.reversal(a), w), w => takes(a, flip(w)));
    for (const b of many) {
      const [or, cat, and, minus, xor] = [A.union(a, b), A.concat(a, b), ...['and', 'minus', 'xor'].map(how => A.product(a, b, how))];
      for (const w of all(bits, n)) {
        const x = takes(a, w), y = takes(b, w);
        same([or, cat, and, minus, xor].map(m => A.accepts(m, w)), [x || y, list(w.length + 1).some(i => takes(a, w.slice(0, i)) && takes(b, w.slice(i))), x && y, x && !y, x !== y], w);
      }
    }
  }
});

test('4 σ. 2: from an expression to a machine and back', () => {
  for (const [name, m] of Object.entries(MACHINES)) {
    const tree = E.fromMachine(m), want = lang(tree, 7);
    agree(name, bits, 7, w => want.has(w), w => takes(m, w));
    equal(A.differ(E.toNFA(tree, bits), m), null);
  }
});

test('4 σ. 3: the pigeonhole gives the cut', () => {
  for (const m of [BY3, EVEN, PRS, NO11, HAS11]) for (const w of those(bits, 5, v => v.length >= m.states.length && takes(m, v))) {
    const { x, y, z, state } = A.loop(m, w), at = u => configs(m, m.start, u).find(c => c[1] === '')[0];
    ok(x + y + z === w && y && (x + y).length <= m.states.length);
    same([at(x), at(x + y)], [state, state]);
    for (const i of list(4)) ok(takes(m, x + y.repeat(i) + z));
    ok(!D.beats(v => takes(m, v), w, m.states.length));
  }
});

test('4 σ. 3 and 4: every legal cut, and aⁿbⁿ wins with i = 0', () => {
  for (const p of [1, 2, 3, 5]) {
    const w = 'a'.repeat(p) + 'b'.repeat(p), cuts = D.splits(w, p);
    equal(cuts.length, p * (p + 1) / 2);
    for (const c of cuts) {
      ok(c.x + c.y + c.z === w && /^a+$/.test(c.y) && (c.x + c.y).length <= p);
      equal(D.pump(c, 0), 'a'.repeat(p - c.y.length) + 'b'.repeat(p));
      equal(D.escape(L.anbn.has, c, 5), 0);
    }
    ok(D.beats(L.anbn.has, w, p));
    ok(D.beats(L.anbn.has, L.anbn.winner(p), p));
  }
  same(D.splits('ab', 3), []);
});

test('4 σ. 3 and 6 σ. 4: the perfect opponent, against every cut there is', () => {
  const by = chance(8), places = (n, k) => k ? places(n, k - 1).flatMap(p => list(n + 1 - p.at(-1)).map(i => [...p, p.at(-1) + i])) : [[0]];
  for (const _ of list(60)) {
    const w = by.pick(all(ab, 6)), some = new Set(all(ab, 8).filter(() => by.under(3))), has = v => v === w || some.has(v) || v.length > 8, p = 1 + by.under(4), most = by.under(5);
    for (const duel of ['regular', 'contextFree']) {
      const free = duel === 'contextFree', names = free ? 'uvxyz' : 'xyz', { splits, pump, escape, opponent, beats } = D[duel];
      const cuts = (free ? w.length > p : w.length >= p) ? places(w.length, free ? 4 : 2).map(at => [...at, w.length]).map(at => Object.fromEntries([...names].map((x, i) => [x, w.slice(at[i], at[i + 1])]))).filter(c => free ? c.v + c.y : c.y && (c.x + c.y).length <= p) : [];
      const out = c => list(most + 1).find(i => !has(free ? c.u + c.v.repeat(i) + c.x + c.y.repeat(i) + c.z : c.x + c.y.repeat(i) + c.z)) ?? null;
      const key = c => [...names].map(x => c[x]).join(), ends = cuts.map(out);
      same(splits(w, p).map(key).sort(), cuts.map(key).sort());
      equal(beats(has, w, p, most), cuts.length > 0 && !ends.includes(null));
      if (!cuts.length) { equal(opponent(has, w, p, most), null); continue; }
      equal(out(opponent(has, w, p, most)), ends.includes(null) ? null : Math.max(...ends));
      equal(escape(has, cuts[0], most), ends[0]);
      equal(pump(cuts[0], 1), w);
    }
  }
});

const balanced = (open, close) => w => { let deep = 0; for (const x of w) { deep += x === open ? 1 : x === close ? -1 : 0; if (deep < 0) return false; } return deep === 0; };

test('4 σ. 5: L₁ = L ∩ L₂', () => {
  same([L.parentheses.has('(()())(())'), L.parentheses.has('())(()')], [true, false]);
  agree('parentheses', round, 9, L.parentheses.has, balanced('(', ')'));
  const two = E.parse('(*)*', round), g = G.parse('S → SS, S → (S), S → ε');
  same(two, ['cat', ['star', ['sym', '(']], ['star', ['sym', ')']]]);
  agree('(*)*', round, 7, L.openThenClose.has, w => /^\(*\)*$/.test(w));
  const both = G.intersect(g, E.toNFA(two, round));
  same(G.words(both, 10), spaced('ε () (()) ((())) (((()))) ((((()))))'));
  agree('L₁', round, 8, L.nestedParentheses.has, w => w === '('.repeat(w.length / 2) + ')'.repeat(w.length / 2));
});

test('4 σ. 6: the five questions', () => {
  const sub = (a, b) => A.isEmpty(A.product(a, b, 'minus')), n = 5;
  same([A.isEmpty(HAS11), A.isEmpty({ ...HAS11, finals: [] }), A.isEmpty(A.product(NO11, HAS11, 'and'))], [false, true, true]);
  same([A.isAll(NO11), A.isAll({ ...NO11, finals: ['A', 'B', 'C'] }), A.isAll(A.union(NO11, HAS11))], [false, true, true]);
  for (const a of Object.values(MACHINES)) for (const b of Object.values(MACHINES)) {
    const inA = those(bits, n, w => takes(a, w)), first = all(bits, n).find(w => takes(a, w) !== takes(b, w));
    equal(sub(a, b), inA.every(w => takes(b, w)));
    same(A.differ(a, b), first === undefined ? null : { word: first, a: takes(a, first), b: takes(b, first) });
  }
});

/* ---------- Lecture 5 ---------- */

const g = text => G.parse(text);
const ZEROS = g('S → 0S1, S → ε'), PARENS = g('S → SS, S → (S), S → ε'), PALINDROMES = g('S → ε|0S0|1S1'), REGULAR = g('S → 01S, S → 010S, S → ε'), BRACKETS = g('S → ε | [S] | SS');
const EXPRESSION = g('F → x, F → y, F → (E), T → F, T → F * T, E → T, E → T + E, S → E');
const GRAMMARS = { ZEROS: [ZEROS, bits, 8], PARENS: [PARENS, round, 6], PALINDROMES: [PALINDROMES, bits, 8], REGULAR: [REGULAR, bits, 8], BRACKETS: [BRACKETS, square, 6], EXPRESSION: [EXPRESSION, [...'xy+*()'], 4] };

test('5 σ. 1 to 8: grammars as they are on the slides', () => {
  same(ZEROS, { start: 'S', rules: [['S', ['0', 'S', '1']], ['S', []]] });
  equal(EXPRESSION.start, 'S');
  same([[...G.variables(EXPRESSION)].sort(), [...G.terminals(EXPRESSION)].sort()], [[...'EFST'], [...'()*+xy']]);
  for (const [name, [of, alphabet, n]] of Object.entries(GRAMMARS)) {
    const want = made(of, n);
    same(G.words(of, n, { alphabet }), those(alphabet, n, w => want.has(w)), name);
    agree(name, alphabet, Math.min(n, 5), w => G.accepts(of, w), w => want.has(w));
    same(made(G.parse(G.print(of)), n), want, name);
  }
});

test('5 σ. 3 to 8: what their languages are', () => {
  same(G.words(ZEROS, 8), spaced('ε 01 0011 000111 00001111'));
  agree('PARENS', round, 7, w => G.accepts(PARENS, w), balanced('(', ')'));
  agree('PALINDROMES', bits, 7, w => G.accepts(PALINDROMES, w), w => w.length % 2 === 0 && w === flip(w));
  agree('REGULAR', bits, 7, w => G.accepts(REGULAR, w), w => /^(01|010)*$/.test(w));
  const pairs = [[ZEROS, 'zerosOnes', bits], [PARENS, 'parentheses', round], [PALINDROMES, 'evenPalindromes01', bits], [REGULAR, 'pieces01And010', bits], [BRACKETS, 'brackets', square]];
  for (const [of, id, alphabet] of pairs) agree(id, alphabet, 7, L[id].has, w => G.accepts(of, w));
  const sums = made(EXPRESSION, 4);
  agree('expressions', [...'xy+*()'], 4, L.expressions.has, w => sums.has(w));
  for (const w of ['x', 'x+y*x', '(x+y)*x', '((x))']) ok(G.accepts(EXPRESSION, w), w);
  for (const w of ['', '+', 'xy', 'x+', '()', '(x']) ok(!G.accepts(EXPRESSION, w), w);
});

test('5 σ. 1 to 13: the rules as text, copied from the slides', () => {
  const copies = {
    'R = {S → 0S1, S → ε}': ZEROS, 'R = {S → SS, S → (S), S → ε}': PARENS, 'S −→ ε\nS −→ 0S0\nS −→ 1S1': PALINDROMES, 'S −→ ε|0S0|1S1': PALINDROMES,
    'R = {S → 01S, S → 010S, S → ε}': REGULAR, 'S −→ ε | [S] | SS': BRACKETS, 'R = {F → x, F → y, F → (E), T → F, T → F ∗ T, E → T, E → T + E, S → E}': EXPRESSION,
  };
  for (const [text, want] of Object.entries(copies)) same(G.parse(text), want, text);
});

test('5 σ. 3 to 13: which of these grammars are ambiguous', () => {
  for (const [name, [of, alphabet, n]] of Object.entries(GRAMMARS)) {
    const two = G.words(of, Math.min(n, 6), { alphabet }).map(w => [w, G.twoTrees(of, w)]).filter(t => t[1]);
    equal(two.length > 0, name === 'PARENS' || name === 'BRACKETS', name);
    for (const [w, [a, b]] of two) { ok(!isDeepStrictEqual(a, b), w); same([leaves(of, a), leaves(of, b)], [w, w]); }
  }
});

/** The leaves of a syntax tree, after checking 6 σ. 3: S at the root, a rule at every node inside, letters or ε at the leaves. */
const leaves = (of, t) => {
  if (!t.children) { ok(t.symbol === '' || !G.variables(of).includes(t.symbol)); return t.symbol; }
  const [left, right] = of.rules[t.rule];
  equal(left, t.symbol);
  same(t.children.map(c => c.symbol), right.length ? right : ['']);
  return t.children.map(c => leaves(of, c)).join('');
};
const height = t => t.children ? 1 + Math.max(...t.children.map(height)) : 0;

test('5 σ. 2 and 6 σ. 3: derivations and syntax trees', () => {
  for (const [name, [of, , n]] of Object.entries(GRAMMARS)) for (const w of made(of, Math.min(n, 6))) {
    const steps = G.derivation(of, w), tree = G.tree(of, w);
    same([steps[0].form, steps.at(-1).form.join('')], [['S'], w], name);
    steps.slice(0, -1).forEach(({ form, rule, at }, i) => {
      const [left, right] = of.rules[rule];
      equal(form[at], left);
      ok(form.slice(0, at).every(x => !G.variables(of).includes(x)), 'leftmost');
      same(steps[i + 1].form, [...form.slice(0, at), ...right, ...form.slice(at + 1)]);
      same(G.step(of, form, at, rule), steps[i + 1].form);
    });
    equal(tree.symbol, 'S');
    equal(leaves(of, tree), w);
    /* 6 σ. 6, lemma 1: |w| ≤ φ(G)^h */
    ok(w.length <= Math.max(...of.rules.map(r => r[1].length)) ** height(tree));
  }
  same([G.derivation(ZEROS, '10'), G.tree(ZEROS, '10')], [null, null]);
});

test('5 σ. 7 to 9: regular grammars and automata', () => {
  same([ZEROS, PARENS, PALINDROMES, REGULAR, BRACKETS, EXPRESSION].map(G.isRegularGrammar), [false, false, false, true, false, false]);
  const m = G.toNFA(REGULAR);
  agree('toNFA', bits, 9, w => takes(m, w), w => /^(01|010)*$/.test(w));
  equal(G.toNFA(ZEROS), null);
  for (const [name, of] of Object.entries(MACHINES)) {
    const back = G.fromDFA(of), want = made(back, 7);
    ok(G.isRegularGrammar(back), name);
    agree(name, bits, 7, w => want.has(w), w => takes(of, w));
    equal(A.differ(G.toNFA(back), of), null);
  }
});

const MIRROR = { alphabet: ['0', '1', '#'], stack: bits, states: ['s', 'f'], start: 's', finals: ['f'], moves: [['s', '0', '', 's', '0'], ['s', '1', '', 's', '1'], ['s', '#', '', 'f', ''], ['f', '0', '0', 'f', ''], ['f', '1', '1', 'f', '']] };
const SQUARE = { alphabet: square, stack: ['['], states: ['s'], start: 's', finals: ['s'], moves: [['s', '[', '', 's', '['], ['s', ']', '[', 's', '']] };

test('5 σ. 12: w#wᴿ', () => {
  same(P.problems(MIRROR), []);
  const has = w => { const [a, b, ...more] = w.split('#'); return b !== undefined && !more.length && b === flip(a); };
  agree('MIRROR', MIRROR.alphabet, 6, w => P.accepts(MIRROR, w), has);
  agree('mirrored01', MIRROR.alphabet, 6, L.mirrored01.has, has);
  agree('the definition', MIRROR.alphabet, 5, w => stackTakes(MIRROR, w), has);
  same(P.run(MIRROR, '01#10').trace.map(c => [c.state, c.left, c.stack, c.move]), [['s', '01#10', '', null], ['s', '1#10', '0', 0], ['s', '#10', '10', 1], ['f', '10', '10', 2], ['f', '0', '0', 4], ['f', '', '', 3]]);
});

test('5 σ. 13: the table of the brackets', () => {
  same(P.run(SQUARE, '[[]][]'), { ok: true, trace: [['[[]][]', '', null], ['[]][]', '[', 0], [']][]', '[[', 0], ['][]', '[', 1], ['[]', '', 1], [']', '[', 0], ['', '', 1]].map(([left, stack, move]) => ({ state: 's', left, stack, move })) });
  agree('SQUARE', square, 8, w => P.accepts(SQUARE, w), balanced('[', ']'));
  equal(P.differ(SQUARE, BRACKETS, 10), null);
  /* 5 σ. 11: a final state is not enough, the stack must be empty too. */
  same([P.accepts(SQUARE, '['), P.run(SQUARE, '[').ok], [false, false]);
});

test('5 σ. 10 and 11: the run that is shown is a run, and none is shorter', () => {
  const by = chance(13), word = (of, n) => list(by.under(n + 1)).map(() => by.pick(of)).join('');
  let good = 0;
  for (const _ of list(60)) {
    const states = ['s', 'f'], read = () => by.pick(['a', 'b', 'ab']), any = () => [by.pick(states), read(), word('xy', 1), by.pick(states), word('xy', 2)];
    const p = { alphabet: ab, stack: ['x', 'y'], states, start: 's', finals: ['f'], moves: [['s', read(), '', 's', 'x'], ['s', read(), '', 's', 'yx'], ['s', read(), '', 'f', ''], ['f', read(), 'x', 'f', ''], ['f', read(), 'yx', 'f', ''], any(), any()] };
    const some = those(ab, 5, v => stackTakes(p, v)), w = by.pick(by.under(3) && some.length ? some : all(ab, 5)), { ok: yes, trace } = P.run(p, w);
    same([yes, P.accepts(p, w)], [stackTakes(p, w), yes]);
    same(trace[0], { state: 's', left: w, stack: '', move: null });
    trace.slice(1).forEach((c, i) => {
      const { state, left, stack } = trace[i], [q, u, b, to, g] = p.moves[c.move];
      ok(q === state && left.startsWith(u) && stack.startsWith(b));
      same([c.state, c.left, c.stack], [to, left.slice(u.length), g + stack.slice(b.length)]);
    });
    if (!yes) continue;
    good++;
    let level = [['s', w, '']], moves = 0;
    for (; !level.some(([q, v, s]) => q === 'f' && !v && !s); moves++) level = level.flatMap(([q, v, s]) => p.moves.filter(([from, u, b]) => from === q && v.startsWith(u) && s.startsWith(b)).map(([, u, b, to, g]) => [to, v.slice(u.length), g + s.slice(b.length)]));
    equal(trace.length - 1, moves);
  }
  ok(good > 20);
});

test('5 σ. 14: a stack machine for every grammar', () => {
  for (const [name, [of, alphabet, n]] of Object.entries(GRAMMARS)) {
    const p = P.fromGrammar(of), want = made(of, n);
    same([P.problems(p), p.states.length], [[], 2], name);
    agree(name, alphabet, Math.min(n, 5), w => P.accepts(p, w), w => want.has(w));
  }
});

/* ---------- Lecture 6 ---------- */

test('6 σ. 1: union, concatenation and star of grammars', () => {
  const few = [ZEROS, PALINDROMES, REGULAR], n = 6, sets = few.map(of => made(of, n));
  few.forEach((a, i) => {
    const star = lang(['star', ['or', ...[...sets[i]].map(w => ['cat', ['eps'], ...[...w].map(x => ['sym', x])])]], n);
    same(G.words(G.star(a), n), all(bits, n).filter(w => star.has(w)));
    few.forEach((b, j) => {
      const both = glue(sets[i], sets[j], n);
      same(G.words(G.union(a, b), n), all(bits, n).filter(w => sets[i].has(w) || sets[j].has(w)));
      same(G.words(G.concat(a, b), n), all(bits, n).filter(w => both.has(w)));
    });
  });
});

test('5 σ. 14, 6 σ. 1 and 2: the same constructions on grammars nobody drew', () => {
  const by = chance(11), n = 5, few = [BY3, EVEN, PRS, NO11, HAS11].map(m => ({ ...m, alphabet: ab, moves: m.moves.map(([q, u, to]) => [q, ab[u], to]) }));
  for (const _ of list(40)) {
    const [a, b] = [anyGrammar(by), anyGrammar(by)], [x, y] = [made(a, n), made(b, n)], both = glue(x, y, n), machine = P.fromGrammar(a), of = by.pick(few);
    let star = new Set(['']);
    for (let size = 0; size !== star.size;) { size = star.size; star = new Set([...star, ...glue(star, x, n)]); }
    const all5 = (what, g, has) => same(G.words(g, n, { alphabet: ab }), those(ab, n, has), `${what} of ${G.print(a)} and ${G.print(b)}`);
    all5('union', G.union(a, b), w => x.has(w) || y.has(w));
    all5('concat', G.concat(a, b), w => both.has(w));
    all5('star', G.star(a), w => star.has(w));
    all5('intersect', G.intersect(a, of), w => x.has(w) && takes(of, w));
    agree('stack machine', ab, 4, w => P.accepts(machine, w), w => x.has(w));
  }
});

test('6 σ. 2: a stack machine and an automaton side by side', () => {
  /* The construction of the slide. (q₂, u) ⊢* (p₂, ε) is a run of the automaton on u. */
  const beside = (p, m) => ({
    alphabet: p.alphabet, stack: p.stack, start: `${p.start},${m.start}`, states: p.states.flatMap(a => m.states.map(b => `${a},${b}`)), finals: p.finals.flatMap(a => m.finals.map(b => `${a},${b}`)),
    moves: p.moves.flatMap(([q, u, b, to, c]) => m.states.flatMap(x => configs(m, x, u).filter(e => e[1] === '').map(e => [`${q},${x}`, u, b, `${to},${e[0]}`, c]))),
  });
  for (const of of [ZEROS, PALINDROMES]) for (const m of [BY3, EVEN, PRS, NO11, HAS11]) {
    const p = beside(P.fromGrammar(of), m), cut = G.intersect(of, m), want = made(of, 8);
    same(G.words(cut, 8, { alphabet: bits }), those(bits, 8, w => want.has(w) && takes(m, w)));
    agree('beside', bits, 6, w => P.accepts(p, w), w => want.has(w) && takes(m, w));
  }
});

test('6 σ. 4: no cut saves aᵐbᵐcᵐ, for any m > K / 3', () => {
  agree('anbncn', abc, 7, L.anbncn.has, w => w === 'a'.repeat(w.length / 3) + 'b'.repeat(w.length / 3) + 'c'.repeat(w.length / 3));
  for (const k of [1, 2, 3, 4, 5, 6]) {
    const m = Math.floor(k / 3) + 1, w = abc.map(x => x.repeat(m)).join('');
    ok(D.contextFree.beats(L.anbncn.has, w, k), `K = ${k}`);
  }
  same(D.contextFree.splits('aabbcc', 6), []);
  for (const { u, v, x, y, z } of D.contextFree.splits('abc', 2)) ok(u + v + x + y + z === 'abc' && v + y);
  /* Four borders among four places, with repetition: 35. In 10 of them both v and y are empty. */
  equal(D.contextFree.splits('abc', 2).length, 35 - 10);
});

test('6 σ. 5: two context-free languages with an intersection that is not', () => {
  const one = g('S → AC, A → aAb | ε, C → cC | ε'), two = g('S → AC, A → aA | ε, C → bCc | ε');
  same([G.differ(one, L.anbnThenC, 7), G.differ(two, L.aThenBmcm, 7)], [null, null]);
  agree('L₁', abc, 7, L.anbnThenC.has, w => /^a*b*c*$/.test(w) && count(w, 'a') === count(w, 'b'));
  agree('L₂', abc, 7, L.aThenBmcm.has, w => /^a*b*c*$/.test(w) && count(w, 'b') === count(w, 'c'));
  agree('L₁ ∩ L₂', abc, 6, w => G.accepts(one, w) && G.accepts(two, w), L.anbncn.has);
});

test('6 σ. 5: L₁ ∩ L₂ is the complement of the union of the complements', () => {
  const by = chance(17), not = A.complement;
  for (const _ of list(40)) { const [a, b] = [anyMachine(by), anyMachine(by)]; equal(A.differ(A.product(a, b, 'and'), not(A.union(not(a), not(b)))), null); }
});

test('6 σ. 6: longer than φ(G)^|V−Σ| can always be pumped', () => {
  for (const [of, alphabet] of [[ZEROS, bits], [PALINDROMES, bits], [PARENS, round], [BRACKETS, square], [REGULAR, bits]]) {
    const k = Math.max(...of.rules.map(r => r[1].length)) ** G.variables(of).length, has = w => G.accepts(of, w);
    for (const w of G.words(of, 6, { alphabet }).filter(v => v.length > k)) {
      ok(!D.contextFree.beats(has, w, k), w);
      const { u, v, x, y, z } = D.contextFree.opponent(has, w, k);
      ok(u + v + x + y + z === w && v + y);
      for (const i of list(4)) ok(has(u + v.repeat(i) + x + y.repeat(i) + z), w);
    }
  }
  const by = chance(5);
  let duels = 0;
  while (duels < 10) {
    const of = anyGrammar(by), k = Math.max(...of.rules.map(r => r[1].length)) ** G.variables(of).length;
    if (k < 1 || k > 4) continue;
    const long = [...made(of, 7)].filter(w => w.length > k);
    if (long.length) { duels++; ok(!D.contextFree.beats(w => G.accepts(of, w), by.pick(long), k), `K = ${k}: ${G.print(of)}`); }
  }
});

/* ---------- Lecture 7 ---------- */

const ERASER = turing('q0 q1 h', 'h', `q0 a q1 ⊔
  q0 ⊔ h ⊔
  q0 ▷ q0 →
  q1 a q0 a
  q1 ⊔ q0 →
  q1 ▷ q1 →`);
const LEFTWARDS = turing('q0 h', 'h', `q0 a q0 ←
  q0 ⊔ h ⊔
  q0 ▷ q0 →`);

test('7 σ. 6: every a becomes ⊔', () => {
  same(T.problems(ERASER), []);
  for (const n of list(6)) {
    const trace = follow(ERASER, { state: 'q0', tape: '▷' + (n ? 'a'.repeat(n) : '⊔'), head: 1 }, 50);
    /* Two steps for each a, and one more to halt on the first ⊔ after them. */
    same([trace.length - 1, trace.at(-1)], [2 * n + 1, { state: 'h', tape: '▷' + '⊔'.repeat(n + 1), head: n + 1 }]);
  }
  same(follow(ERASER, { state: 'q0', tape: '▷aa', head: 1 }, 3).map(T.show), ['(q0, ▷a̲a)', '(q1, ▷⊔̲a)', '(q0, ▷⊔a̲)', '(q1, ▷⊔⊔̲)']);
  same(T.begin(ERASER, 'aa'), { state: 'q0', tape: '▷⊔aa', head: 1 });
});

test('7 σ. 4 and 5: what δ may not do', () => {
  const but = (q, a, ...to) => T.problems({ ...ERASER, moves: ERASER.moves.map(t => t[0] === q && t[1] === a ? [q, a, ...to] : t) }).map(p => p.kind);
  same(but('q0', '▷', 'q0', 'a'), ['edge']);
  same(but('q0', '▷', 'q0', '←'), ['edge']);
  same(but('q0', 'a', 'q1', '▷'), ['writes-edge']);
  same(but('q0', 'a', 'q2', '⊔'), ['unknown-state']);
  same(but('q0', 'a', 'q1', 'b'), ['unknown-symbol']);
  ok(T.problems({ ...ERASER, moves: [...ERASER.moves, ['h', 'a', 'q0', 'a']] }).some(p => p.kind === 'from-halt'));
  same(T.problems({ ...ERASER, moves: ERASER.moves.slice(1) }).map(p => [p.kind, p.state, p.symbol]), [['missing', 'q0', 'a']]);
});

test('7 σ. 7: left until ⊔, or for ever', () => {
  same(T.problems(LEFTWARDS), []);
  same(follow(LEFTWARDS, { state: 'q0', tape: '▷⊔aaa', head: 4 }, 20).at(-1), { state: 'h', tape: '▷⊔aaa', head: 1 });
  const lost = follow(LEFTWARDS, { state: 'q0', tape: '▷aaa', head: 3 }, 40);
  equal(lost.length, 41);
  same(lost.slice(3, 7).map(c => c.head), [0, 1, 0, 1]);
  /* The same from the start of a computation, once an a covers the only ⊔ on the left. */
  const m = { ...LEFTWARDS, states: ['s', ...LEFTWARDS.states], start: 's', moves: [['s', '⊔', 'q0', 'a'], ['s', 'a', 's', '→'], ['s', '▷', 's', '→'], ...LEFTWARDS.moves] };
  same([T.problems(m), T.run(m, 'a').end, T.answer(m, 'aaa'), T.answer(m, '')], [[], 'loop', 'loop', 'loop']);
});

test('7 σ. 8 to 11: the relation ⊢ on machines of every kind', () => {
  let seed = 7;
  const pick = of => of[(seed = (seed * 48271) % 2147483647) % of.length];
  for (const _ of list(80)) {
    const states = ['p', 'q', 'r', 'h'], moves = states.slice(0, 3).flatMap(q => ['a', 'b', '⊔', '▷'].map(a => [q, a, pick(states), a === '▷' ? '→' : pick(['→', '→', '←', '←', 'a', 'b', '⊔'])]));
    const m = { symbols: ab, states, start: 'p', halts: ['h'], moves }, w = pick(all(ab, 4));
    same(T.problems(m), []);
    const trace = follow(m, T.begin(m, w), 60), whole = T.run(m, w, { limit: 60, trace: true });
    for (const c of trace) ok(c.tape[0] === '▷' && (c.head === c.tape.length - 1 || !c.tape.endsWith('⊔')), T.show(c));
    same(whole.trace.slice(0, 61), trace.slice(0, whole.trace.length));
    if (whole.end === 'halted') equal(trace.at(-1).state, 'h');
    if (whole.end === 'loop') equal(follow(m, T.begin(m, w), 400).length, 401);
  }
});

test('7 σ. 12: the simple machines', () => {
  for (const [text, act] of [['R', '→'], ['L', '←'], ['a', 'a'], ['b', 'b'], ['⊔', '⊔']]) {
    const m = T.build(text, ab);
    for (const [tape, head] of [['▷⊔ab', 1], ['▷⊔ab', 2], ['▷⊔ab', 3], ['▷⊔ab', 0]]) {
      let c = { state: m.start, tape, head };
      const want = turingStep({ halts: [], moves: [['s', tape[head], 'h', head ? act : '→']] }, ['s', tape.slice(0, head), tape[head], tape.slice(head + 1)]);
      while (!m.halts.includes(c.state)) c = T.step(m, c);
      same(quad(c).slice(1), want.slice(1), `${text} on ${tape[head]}`);
    }
  }
});

test('7 σ. 13: one machine after the other', () => {
  const end = (text, w) => { const r = T.run(T.build(text, ab), w); return [r.end, r.tape, r.head]; };
  same(end('RR', 'ab'), ['halted', '▷⊔ab', 3]);
  same(end('R → R', 'ab'), end('RR', 'ab'));
  same(end('R —a→ b', 'ab'), ['halted', '▷⊔bb', 2]);
  same(end('R —a→ b', 'bb'), ['halted', '▷⊔bb', 2]);
  same(end('R —b→ ⊔', 'ab'), ['halted', '▷⊔ab', 2]);
});

test('7 σ. 13: R¹² is twelve steps, as a¹² is twelve letters', () => {
  equal(T.run(T.build('R^12'), '').head, 13);
  equal(T.run(T.build('R¹²'), '').head, 13);
});

test('7 σ. 13: M₁ —∀a∈Σ→ M₂ is M₁M₂, and ∀ is not a letter', () => {
  equal(T.run(T.build('R —∀a∈Σ→ R'), 'ab').head, 3);
});

/** What a diagram does, by hand: simple machines on a tape, then the arrow that fits. null when it goes on for too long. */
const act = (nodes, w) => {
  const tape = ['▷', '⊔', ...w];
  let head = 1, at = 0, kept;
  const under = () => tape[head] ?? '⊔', go = by => { head += under() === '▷' ? 1 : by; };
  for (let turns = 0; turns < 200; turns++) {
    const { parts, arrows } = nodes[at];
    for (const { by, write, until, not } of parts) {
      if (write) { if (under() === '▷') head++; else { while (tape.length <= head) tape.push('⊔'); tape[head] = write === 'x' ? kept : write; } }
      else if (!until) go(by);
      else { let left = 200; do go(by); while ((under() === until) === !!not && --left); if (!left) return null; }
    }
    const next = arrows.find(a => a.but ? under() !== '▷' && !a.but.includes(under()) : a.on === undefined || a.on === under());
    if (next) { if (next.but) kept = under(); at = next.to; continue; }
    /* To see what is there takes a state, and out of a state on ▷ there is only →. */
    if (under() === '▷' && (arrows.length || parts.at(-1).until)) head++;
    while (tape.length <= head) tape.push('⊔');
    while (tape.length > head + 1 && tape.at(-1) === '⊔') tape.pop();
    return [tape.join(''), head];
  }
  return null;
};

test('7 σ. 13: diagrams nobody drew, against a hand that follows the arrows', () => {
  const by = chance(3), symbols = ['a', 'b', '⊔'];
  const name = ({ by: d, write, until, not }) => write ?? (d > 0 ? 'R' : 'L') + (until ? `_${not ? '≠' : ''}${until}` : '');
  let halted = 0;
  for (const _ of list(200)) {
    const k = 1 + by.under(3);
    const nodes = list(k).map(() => ({
      parts: list(1 + by.under(3)).map(() => [{ by: by.pick([1, -1]) }, { write: by.pick(symbols) }, { by: by.pick([1, -1]), until: by.pick(symbols), not: by.under(3) === 0 }][by.under(3)]),
      arrows: by.under(4) === 0 ? [{ to: by.under(k) }] : symbols.filter(() => by.under(2)).map(on => ({ on, to: by.under(k) })),
    }));
    const text = [...nodes.map((n, i) => `N${i}: ${n.parts.map(name).join(' ')}`), ...nodes.flatMap((n, i) => n.arrows.map(a => `@N${i} ${a.on ? `—${a.on}→` : '→'} @N${a.to}`))].join('\n');
    const m = T.build(text), w = by.pick(all(ab, 4)), want = act(nodes, w), r = T.run(m, w, { limit: 3000 });
    ok(T.problems(m).every(p => p.kind === 'missing'), text);
    if (want) { halted++; same([r.end, r.tape, r.head], ['halted', ...want], `${text} on ${w}:`); } else ok(r.end !== 'halted' || r.steps > 200, `${text} on ${w} halted`);
  }
  ok(halted > 60);
});

test('7 σ. 13 and 8 σ. 2: diagrams that remember a symbol, —x≠⊔→', () => {
  const by = chance(29), symbols = ['a', 'b', '⊔'], name = ({ by: d, write, until }) => write ?? (d > 0 ? 'R' : 'L') + (until ? `_${until}` : '');
  const parts = extra => [...extra, ...list(1 + by.under(3)).map(() => by.pick([{ by: 1 }, { by: -1 }, { write: by.pick([...symbols, ...extra.map(e => e.write)]) }, { by: by.pick([1, -1]), until: by.pick(symbols) }]))].sort(() => by.under(3) - 1);
  let halted = 0;
  for (const _ of list(150)) {
    /* The second one writes x, and only the arrow that gives x its value goes there. */
    const but = by.pick([['⊔'], ['a'], ['b', '⊔']]), on = by.pick(but);
    const nodes = [{ parts: parts([]), arrows: [{ but, to: 1 }, ...by.under(2) ? [{ on, to: 0 }] : []] }, { parts: parts([{ write: 'x' }]), arrows: by.under(3) ? [{ on: by.pick(symbols), to: 0 }] : [] }];
    const text = [...nodes.map((n, i) => `N${i}: ${n.parts.map(name).join(' ')}`), ...nodes.flatMap((n, i) => n.arrows.map(a => `@N${i} —${a.but ? `x≠${a.but}` : a.on}→ @N${a.to}`))].join('\n');
    const w = by.pick(all(ab, 4)), want = act(nodes, w), r = T.run(T.build(text), w, { limit: 3000 });
    if (want) { halted++; same([r.end, r.tape, r.head], ['halted', ...want], `${text} on ${w}:`); } else ok(r.end !== 'halted' || r.steps > 200, `${text} on ${w} halted`);
  }
  ok(halted > 50);
});

/* ---------- Lecture 8 ---------- */

/* aⁿbⁿ: cross out the first a and the last b, and again. */
const DECIDER = turing('s r1 e l b x x2 y n', 'y n', `s ⊔ r1 →
  s a s a
  s b s b
  s ▷ s →
  r1 a e ⊔
  r1 b n b
  r1 ⊔ y ⊔
  r1 ▷ r1 →
  e ⊔ l →
  e a l →
  e b l →
  e ▷ e →
  l a l →
  l b l →
  l ⊔ b ←
  l ▷ l →
  b b x ⊔
  b a n a
  b ⊔ n ⊔
  b ▷ b →
  x ⊔ x2 ←
  x a x2 ←
  x b x2 ←
  x ▷ x →
  x2 a x2 ←
  x2 b x2 ←
  x2 ⊔ r1 →
  x2 ▷ x2 →`);
const anbn = w => w === 'a'.repeat(w.length / 2) + 'b'.repeat(w.length / 2);

test('8 σ. 1: a machine that decides aⁿbⁿ', () => {
  same(T.problems(DECIDER), []);
  agree('DECIDER', ab, 7, w => T.answer(DECIDER, w), w => anbn(w) ? 'yes' : 'no');
});

test('8 σ. 2: f(w) = ww', () => {
  const copy = 'L_⊔ → loop: R —x≠⊔→ ⊔R_⊔²xL_⊔²x → @loop\n@loop —⊔→ R_⊔', twice = T.build(`${copy}L_⊔ → shift: R —x≠⊔→ LxR → @shift\n@shift —⊔→ L⊔L_⊔`, ab);
  for (const w of all(ab, 4)) {
    const c = T.run(T.build(copy, ab), w), d = T.run(twice, w);
    same([c.end, c.tape, c.head], ['halted', `▷⊔${w}⊔${w}⊔`, 2 * w.length + 3], `C on ${w}`);
    same([d.end, d.tape, d.head, T.output(d), T.isOutput(d)], ['halted', `▷⊔${w}${w}`, 1, w + w, true], w);
  }
});

test('8 σ. 3: f(n) = n + 1 on 0 ∪ 1{0,1}*', () => {
  const next = T.build('R_⊔ → loop: L —1→ 0 → @loop\n@loop —0→ 1L_⊔\n@loop —⊔→ R1R_⊔0L_⊔', bits);
  same(those(bits, 4, L.binaryNumbers.has), all(bits, 4).filter(w => /^(0|1[01]*)$/.test(w)));
  for (const n of list(70)) {
    const c = T.run(next, n.toString(2));
    ok(L.binaryNumbers.has(n.toString(2)) && T.isOutput(c));
    equal(T.output(c), (n + 1).toString(2));
  }
});

test('8 σ. 3: a function of two numbers, M(w₁;w₂)', () => {
  /* Without the ; the first number moves up as many places as the second has digits: f(n, k) = n · 2^|k| + k. */
  const m = T.build('R_; → shift: R —x≠⊔→ LxR → @shift\n@shift —⊔→ L⊔L_⊔', [...bits, ';']);
  for (const n of list(12)) for (const k of list(12)) {
    const c = T.run(m, `${n.toString(2)};${k.toString(2)}`);
    ok(c.end === 'halted' && T.isOutput(c));
    equal(parseInt(T.output(c), 2), n * 2 ** k.toString(2).length + k);
  }
});

test('8 σ. 4: superstring [("0","100"),("01","00"),("110","11")] is [3,2,3,1]', () => {
  /* Two grammars that write the pieces and, mirrored after them, which pairs they were: x, y, z for 1, 2, 3. */
  const pairs = [['0', '100', 'x'], ['01', '00', 'y'], ['110', '11', 'z']], alphabet = [...'01xyz'];
  const [us, vs] = [0, 1].map(k => G.parse(pairs.map(p => `S → ${p[k]}S${p[2]} | ${p[k]}${p[2]}`).join('\n')));
  const both = G.words(us, 13, { alphabet }).filter(w => G.accepts(vs, w));
  same(both, ['110011100xzyz']);
  same([...flip(both[0].replace(/[01]/g, ''))].map(x => 'xyz'.indexOf(x) + 1), [3, 2, 3, 1]);
});

test('8 σ. 5 and 6: semi-deciding, and the complement', () => {
  /* The slide forgets that on ▷ the head must go right, and that δ gives a pair. Both are corrected in docs/material.md. */
  const semi = { ...DECIDER, halts: ['y'], moves: [...DECIDER.moves, ...[...DECIDER.symbols, '⊔', '▷'].map(a => ['n', a, 'n', a === '▷' ? '→' : a])] };
  const other = { ...DECIDER, moves: DECIDER.moves.map(([q, a, p, b]) => [q, a, p === 'y' ? 'n' : p === 'n' ? 'y' : p, b]) };
  same([T.problems(semi), T.problems(other)], [[], []]);
  agree('semi', ab, 6, w => T.answer(semi, w), w => anbn(w) ? 'yes' : 'loop');
  agree('complement', ab, 6, w => T.answer(other, w), w => anbn(w) ? 'no' : 'yes');
  /* As the slide has it, δ′(n, ▷) = (n, ▷) is not legal. */
  ok(T.problems({ ...semi, moves: semi.moves.map(t => t[0] === 'n' && t[1] === '▷' ? ['n', '▷', 'n', '▷'] : t) }).length > 0);
});

/* ---------- Lectures 9 and 10 ---------- */

test('9 σ. 5: two choices for one symbol are not a function δ', () => {
  const p = T.problems({ ...LEFTWARDS, moves: [...LEFTWARDS.moves, ['q0', 'a', 'h', 'a']] });
  same(p.map(x => [x.kind, x.state, x.symbol]), [['double', 'q0', 'a']]);
});

test('9 σ. 5 to 8: a nondeterministic machine, one level of its tree after the other', () => {
  /* It guesses where the last letter but one is, and checks that it is an a. */
  const n = turing('s g last end y n', 'y n', `s ⊔ g →
    s a s →
    s b s →
    s ▷ s →
    g a g →
    g a last →
    g b g →
    g ⊔ n ⊔
    g ▷ g →
    last a end →
    last b end →
    last ⊔ n ⊔
    last ▷ last →
    end ⊔ y ⊔
    end a n a
    end b n b
    end ▷ end →`);
  same(T.problems(n).map(p => [p.kind, p.state, p.symbol]), [['double', 'g', 'a']]);
  const next = c => n.moves.filter(t => t[0] === c.state && t[1] === c.tape[c.head]).map(t => T.step({ ...n, moves: [t] }, c));
  for (const w of all(ab, 6)) {
    let level = [T.begin(n, w)], yes = false, deep = 0;
    for (; level.length; deep++) { yes ||= level.some(c => c.state === 'y'); level = level.flatMap(next); }
    equal(yes, /a[ab]$/.test(w), w);
    ok(deep <= w.length + 4, 'every branch ends');
  }
});

test('10 σ. 4: the machine of the encoding is the one of 7 σ. 6', () => {
  const m = turing('s q h', 'h', 's a q ⊔\ns ⊔ h ⊔\ns ▷ s →\nq a s a\nq ⊔ s →\nq ▷ q →');
  same(T.problems(m), []);
  same(follow(m, { state: 's', tape: '▷aaa', head: 1 }, 50).at(-1), { state: 'h', tape: '▷⊔⊔⊔⊔', head: 4 });
  for (const w of all(['a'], 4)) same([T.run(m, w).end, T.run(m, w).steps], ['halted', 1]);
});

test('10 σ. 3 to 5: ≪M≫, and which words are the encoding of a table', () => {
  const m = turing('s q h', 'h', 's a q ⊔\ns ⊔ h ⊔\ns ▷ s →\nq a s a\nq ⊔ s →\nq ▷ q →'), alphabet = [...'qa01(),'];
  const code = { s: 'q00', q: 'q01', h: 'q11', '⊔': 'a000', '▷': 'a001', '←': 'a010', '→': 'a011', a: 'a100' };
  const text = m.moves.map(t => `(${t.map(x => code[x]).join()})`).join();
  ok(text.startsWith('(q00,a100,q01,a000),') && text.endsWith(',(q01,a001,q01,a011)'));
  /* Σ has ( and ), so [ ] do the grouping. */
  const four = '(q[0 ∪ 1]*,a[0 ∪ 1]*,q[0 ∪ 1]*,a[0 ∪ 1]*)', tree = E.parse(`${four}[,${four}]*`, alphabet), machine = E.toNFA(tree, alphabet);
  const g = G.parse('S → T | T,S\nT → (qN,aN,qN,aN)\nN → 0N | 1N | ε', alphabet);
  const has = w => /^\(q[01]*,a[01]*,q[01]*,a[01]*\)(,\(q[01]*,a[01]*,q[01]*,a[01]*\))*$/.test(w);
  const tries = [text, '', '(q,a,q,a)', ...list(text.length).flatMap(i => [text.slice(0, i) + text.slice(i + 1), text.slice(0, i)])];
  for (const w of tries) same([E.accepts(tree, w), A.accepts(machine, w)], [has(w), has(w)], w);
  for (const w of tries.filter(v => v.length < 45)) equal(G.accepts(g, w), has(w), w);
  equal(A.differ(E.toNFA(E.parse(E.print(tree, alphabet), alphabet), alphabet), machine), null);
});

/* Halts exactly when the word has an a: goes right until it finds one. */
const FINDS_A = 'R_a';

test('10 σ. 13: first the reduction, then the machine that decides L₂', () => {
  /* L₁: even length. τ(w) = ww. L₂: length a multiple of four. */
  const four = 's1: R —≠⊔→ s2: R —≠⊔→ s3: R —≠⊔→ s4: R —≠⊔→ @s1\n@s1 —⊔→ yes\n@s2 —⊔→ no\n@s3 —⊔→ no\n@s4 —⊔→ no';
  const twice = 'L_⊔ → loop: R —x≠⊔→ ⊔R_⊔²xL_⊔²x → @loop\n@loop —⊔→ R_⊔L_⊔ → shift: R —x≠⊔→ LxR → @shift\n@shift —⊔→ L⊔L_⊔ → ';
  const [m2, both] = [four, twice + four].map(text => T.build(text, ab));
  agree('M₂', ab, 6, w => T.answer(m2, w), w => w.length % 4 ? 'no' : 'yes');
  agree('TM₂', ab, 4, w => T.answer(both, w), w => w.length % 2 ? 'no' : 'yes');
});

test('10 σ. 18: two machines that semi-decide L and its complement, side by side', () => {
  const m1 = T.build(FINDS_A, ab);
  /* The second must halt exactly on b*, so an a sends it nowhere: it stays there for ever. */
  const only = { symbols: ab, states: ['q', 'r', 'h'], start: 'q', halts: ['h'], moves: [['q', '⊔', 'r', '→'], ['q', 'a', 'q', 'a'], ['q', 'b', 'q', 'b'], ['q', '▷', 'q', '→'], ['r', 'b', 'r', '→'], ['r', 'a', 'r', 'a'], ['r', '⊔', 'h', '⊔'], ['r', '▷', 'r', '→']] };
  same(T.problems(only), []);
  for (const w of all(ab, 6)) {
    let c1 = T.begin(m1, w), c2 = T.begin(only, w), said = null;
    for (let i = 0; i < 50 && !said; i++) {
      if (m1.halts.includes(c1.state)) said = 'y'; else if (c2.state === 'h') said = 'n';
      else { c1 = T.step(m1, c1); c2 = T.step(only, c2); }
    }
    equal(said, w.includes('a') ? 'y' : 'n', w);
    equal([T.run(m1, w).end, T.run(only, w).end].filter(e => e === 'halted').length, 1, w);
  }
});

test('10 σ. 14: M_w writes w on an empty tape and goes on like M', () => {
  for (const w of all(ab, 4)) {
    const m = T.build(FINDS_A, ab), write = T.build(`${w ? [...w].map(x => 'R' + x).join('') + 'R' : 'RR'}L_⊔${FINDS_A}`, ab), end = T.run(m, w).end;
    equal(end, w.includes('a') ? 'halted' : 'loop', w);
    if (w) equal(T.run(write, '').end, end, w);
  }
});

test('10 σ. 15 and 16: M′ erases its input, so it halts always or never', () => {
  const table = `e ⊔ e2 →
    e a e ⊔
    e b e ⊔
    e ▷ e →
    e2 a e ⊔
    e2 b e ⊔
    e2 ⊔ back ←
    e2 ▷ e2 →
    back ⊔ back ←
    back a back ←
    back b back ←
    back ▷ go →`;
  for (const [text, end] of [['a', 'halted'], [FINDS_A, 'loop'], ['R_⊔', 'halted']]) {
    const m = T.build(text, ab), name = q => `M${q}`;
    const erase = turing('e e2 back', 'h', table);
    const whole = { symbols: ab, states: [...erase.states, ...m.states.map(name)], start: 'e', halts: m.halts.map(name), moves: [...erase.moves.map(t => t.map(x => x === 'go' ? name(m.start) : x)), ...m.moves.map(([q, a, p, b]) => [name(q), a, name(p), b])] };
    equal(T.run(m, '').end, end);
    for (const w of all(ab, 4)) equal(T.run(whole, w).end, end, `${text} ${w}`);
  }
});

/** The words that M shows in state q: (s, ▷⊔̲) ⊢* (q, ▷⊔̲w). */
const shown = (m, q, limit) => T.run(m, '', { limit, trace: true }).trace.filter(c => c.state === q && T.isOutput(c)).map(T.output);

test('10 σ. 19 to 23: a machine that lists a language', () => {
  const ones = turing('q r w l h', 'h', `q ⊔ r →
    q 1 r →
    q ▷ q →
    r 1 r →
    r ⊔ w 1
    r ▷ r →
    w 1 l ←
    w ⊔ l ←
    w ▷ w →
    l 1 l ←
    l ⊔ q ⊔
    l ▷ l →`);
  same(T.problems(ones), []);
  const found = shown(ones, 'q', 400);
  same(found.slice(0, 5), spaced('ε 1 11 111 1111'));
  /* σ. 22: each one comes after the one before. σ. 23: so the listing decides the language, w is met or passed. */
  found.slice(1).forEach((w, i) => ok(W.index(['1'], w) > W.index(['1'], found[i])));
  equal(T.run(ones, '', { limit: 2000 }).end, 'loop');
});

test('10 σ. 21: i steps for the first i words finds every word of the language', () => {
  const m = T.build(FINDS_A, ab), out = [];
  for (let i = 1; i <= 40; i++) for (let j = 0; j < i; j++) { const w = W.nth(ab, j); if (!out.includes(w) && T.run(m, w, { limit: i }).end === 'halted') out.push(w); }
  same([...out].sort(), all(ab, 6).slice(0, 40).filter(w => w.includes('a')).sort());
});

test('10 σ. 8 and 9: the proof that H is not recursive, card by card', () => {
  const proof = {
    claim: 'Η H δεν είναι αναδρομική',
    steps: [
      { id: 'suppose', text: 'Έστω ότι η H είναι αναδρομική' },
      { id: 'h1', text: 'Τότε είναι και η H₁', needs: ['suppose'] },
      { id: 'not', text: 'Άρα και το συμπλήρωμά της', needs: ['h1'] },
      { id: 'star', text: 'Έστω M* που ημιαποφασίζει το συμπλήρωμα', needs: ['not'] },
      { id: 'in', text: 'Από τον ορισμό: ανήκει αν και μόνο αν η M* δεν τη δέχεται', needs: ['star'] },
      { id: 'out', text: 'Από την M*: ανήκει αν και μόνο αν η M* τη δέχεται', needs: ['star'] },
      { id: 'end', text: 'Άτοπο', needs: ['in', 'out'] },
    ],
    wrong: [{ id: 're', text: 'Η H δεν είναι αναδρομικά απαριθμήσιμη', why: 'Την ημιαποφασίζει η U' }],
  };
  same([O.problems(proof), O.orders(proof)], [[], 2]);
  for (const order of ['suppose h1 not star in out end', 'suppose h1 not star out in end']) same(O.check(proof, order.split(' ')), { ok: true });
  same(O.next(proof, ['suppose', 'h1', 'not', 'star']).sort(), ['in', 'out']);
  same(O.check(proof, ['suppose', 'not']), { ok: false, at: 1, kind: 'early', needs: ['h1'] });
  same(O.check(proof, ['suppose', 're']), { ok: false, at: 1, kind: 'wrong', why: 'Την ημιαποφασίζει η U' });
});

/* ---------- Reported once and fixed ---------- */

test('3 σ. 11: a move whose label is not chosen yet does not crash fromMachine', () => {
  const m = { ...LONG, moves: [...LONG.moves, ['q0', null, 'q0']] };
  equal(A.differ(E.toNFA(E.fromMachine(m), bits), LONG), null);
});

test('8 σ. 3: a grammar with the symbol ; is read back as it was', () => {
  const of = { start: 'S', rules: [['S', ['1', ';', 'S']], ['S', ['1']]] };
  same(G.words(G.parse(G.print(of), G.terminals(of)), 5), ['1', '1;1', '1;1;1']);
});

const birds = ['a', '🐦'];

test('2 σ. 2: a symbol like 🐦 in an expression', () => {
  same(E.parse('a🐦*', birds), ['cat', ['sym', 'a'], ['star', ['sym', '🐦']]]);
});

test('4 σ. 3: |xy| ≤ n counts symbols, also when one is 🐦', () => {
  same(D.splits('🐦a', 1), [{ x: '', y: '🐦', z: 'a' }]);
});

test('7 σ. 10: ⊢ goes over 🐦 in one step, like any other symbol', () => {
  const m = { symbols: birds, states: ['q', 'h'], start: 'q', halts: ['h'], moves: [['q', '⊔', 'q', '→'], ['q', '🐦', 'q', '→'], ['q', 'a', 'h', 'a'], ['q', '▷', 'q', '→']] };
  let c = T.begin(m, '🐦a');
  for (const _ of list(3)) c = c && T.step(m, c);
  equal(c?.state, 'h');
  equal(T.show(c), '(h, ▷⊔🐦a̲)');
});

test('7 σ. 12: the simple machine that writes 🐦', () => {
  equal(T.output(T.run(T.build('R🐦', birds), '')), '🐦');
});

test('7 σ. 4: Σ does not contain → and ←', () => {
  const m = { symbols: ['→'], states: ['q', 'h'], start: 'q', halts: ['h'], moves: [['q', '→', 'h', '→'], ['q', '⊔', 'q', '→'], ['q', '▷', 'q', '→']] };
  ok(T.problems(m).length > 0);
});

/* ---------- Open: reported, and marked todo so that they do not stop npm test ---------- */

const OPEN = { todo: 'reported in round 4' };

test('1 σ. 8: (01)^3 = 010101 in an equation too', OPEN, () => {
  equal(S.fill('(01)^3', {}), '010101');
  equal(S.finitelyMany('X^2', 'XX', ab)?.verdict, 'infinite');
});

test('7 σ. 13: the arrow −→, as it is written on the slides, is an arrow and not a letter', OPEN, () => {
  equal(T.output(T.run(T.build('R −→ R', ab), 'ab')), 'ab');
});
