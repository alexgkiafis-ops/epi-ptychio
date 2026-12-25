/* The clumsiest player there is: everything half built, mistyped or far too long. Nothing may throw but the documented parse
   errors, freeze or answer wrongly. The definitions below are written again from the slides, so they share no mistake with the
   modules. A bug that is known and not fixed yet gets { todo: true }: take the mark away together with the bug. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { inspect, isDeepStrictEqual } from 'node:util';
import * as W from '../src/theory/words.js';
import * as A from '../src/theory/automata.js';
import * as R from '../src/theory/regex.js';
import * as G from '../src/theory/grammar.js';
import * as P from '../src/theory/pushdown.js';
import * as T from '../src/theory/turing.js';
import * as D from '../src/theory/pumping.js';
import * as Q from '../src/theory/proofs.js';
import * as Z from '../src/theory/sets.js';
import { LANGUAGES } from '../src/theory/languages.js';

/** deepEqual without its diff, which can use many GB when something big does not match. */
const show = v => inspect(v, { depth: 4, maxArrayLength: 12, maxStringLength: 120 }).slice(0, 600);
const same = (a, b, about = '') => { if (!isDeepStrictEqual(a, b)) assert.fail(`${about} ${show(a)} is not ${show(b)}`); };
const ab = ['a', 'b'], bits = ['0', '1'], round = ['(', ')'];
const freeze = o => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
let seed = 404;
const rnd = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647; };
const int = n => Math.floor(rnd() * n), pick = l => l[int(l.length)], list = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const upTo = (alphabet, n) => { const all = ['']; for (let from = 0, i = 0; i < n; i++) { const to = all.length; for (; from < to; from++) for (const c of alphabet) all.push(all[from] + c); } return all; };
const kinds = l => l.map(p => p.kind);
/** What a wrong text says: [kind, place]. The message must be Greek and must not leak a JS value. */
const error = (parse, name) => (text, ...more) => {
  try { parse(text, ...more); } catch (e) {
    assert.equal(e.name, name, `${text}: ${e.stack}`);
    assert.match(e.message, /[α-ω]{3}/); assert.doesNotMatch(e.message, /undefined|null|NaN/);
    assert.ok(e.at >= 0 && e.at <= text.length, text);
    return [e.kind, e.at];
  }
  return null;
};
/** What a player would feel as a halt. The best of a few tries, and three times what a free computer needs at most: ours run many things at once, and a test that is red for that tells nothing. */
const quick = (what, f, tries = 6, ms = 150) => { let best = Infinity; for (let i = 0; i < tries && best >= ms; i++) { const t = performance.now(); f(); best = Math.min(best, performance.now() - t); } assert.ok(best < ms, `${what}: ${best.toFixed(0)} ms`); };

/* ---------- Automata ---------- */

const legal = (m, [p, u, q]) => m.states.includes(p) && m.states.includes(q) && [...u].every(c => m.alphabet.includes(c));
/** (s, w) ⊢* (q, ε) with q ∈ F, slides 3 page 12. */
function accepted(m, word) {
  const seen = new Set(), todo = m.states.includes(m.start) ? [[m.start, 0]] : [];
  while (todo.length) {
    const [q, i] = todo.pop(), key = q + ' ' + i;
    if (seen.has(key)) continue;
    seen.add(key);
    if (i === word.length && m.finals.includes(q)) return true;
    for (const v of m.moves) if (v[0] === q && legal(m, v) && word.startsWith(v[1], i)) todo.push([v[2], i + v[1].length]);
  }
  return false;
}
const machine = more => freeze({ alphabet: ab, states: ['q0', 'q1'], start: 'q0', finals: ['q1'], moves: [], ...more });
const broken = {
  nothing: machine({ alphabet: [], states: [], start: null, finals: [] }),
  'no states': machine({ states: [], start: null, finals: [] }),
  'no start': machine({ start: null, finals: ['q0'], moves: [['q0', 'a', 'q0']] }),
  'the start was deleted': machine({ states: ['q1'], moves: [['q0', 'a', 'q1'], ['q1', 'a', 'q0']] }),
  'no finals': machine({ finals: [], moves: [['q0', 'a', 'q1'], ['q0', 'b', 'q0']] }),
  'a deleted state': machine({ states: ['q0'], finals: ['q0', 'q7'], moves: [['q0', 'a', 'q7'], ['q7', 'a', 'q0'], ['q0', 'b', 'q0']] }),
  'an arrow without an end': machine({ moves: [['q0', 'a', null], ['q0', 'b'], ['q0', 'b', 'q1']] }),
  'double moves': machine({ moves: [['q0', 'a', 'q1'], ['q0', 'a', 'q1'], ['q0', 'a', 'q0'], ['q0', 'b', 'q0']] }),
  'ε circles': machine({ moves: [['q0', '', 'q0'], ['q0', '', 'q1'], ['q1', '', 'q0'], ['q1', 'a', 'q1']] }),
  'foreign letters': machine({ finals: ['q0'], moves: [['q0', 'c', 'q0'], ['q0', 'ac', 'q0'], ['q0', 'ab', 'q0']] })
};

test('half-built automata: every function gives an answer, and the right one', () => {
  const NAMES = [['q0', 'q1', 'q2'], ['q0', '{q0,q1}', '∅'], ['s', 'p1', 's′'], ['a', 'b', 'a,b'], ['1', '__proto__', 'constructor']];
  const random = list(6, () => {
    const names = pick(NAMES), states = names.slice(0, int(4)), some = () => pick(rnd() < .15 ? names : states) ?? null;
    return machine({ states, start: some(), finals: names.filter(() => rnd() < .4), moves: list(int(8), () => [some(), pick(['a', 'b', 'a', 'b', '', 'ab', 'c']), some()]) });
  });
  const words = upTo(ab, 4);
  for (const m of [...Object.values(broken), ...random]) {
    const about = JSON.stringify(m), yes = w => accepted(m, w), own = words.filter(w => [...w].every(c => m.alphabet.includes(c)));
    for (const w of [...words, 'c', 'ac', 'α']) {
      assert.equal(A.accepts(m, w), yes(w), about + w);
      assert.equal(A.paths(m, w).some(p => p.ok), yes(w), about + w);
      assert.equal(A.run(m, w).length, w.length + 1);
      const l = A.loop(m, w);
      if (l && yes(w)) for (const i of [0, 2, 3]) assert.ok(yes(l.x + l.y.repeat(i) + l.z), about + w);
    }
    for (const f of ['split', 'complete', 'determinize', 'minimize', 'canonical']) for (const w of own) assert.equal(accepted(A[f](m), w), yes(w), f + about + w);
    for (const w of own) assert.equal(accepted(A.complement(m), w), !yes(w), about + w);
    for (const w of own) assert.equal(accepted(A.reversal(m), [...w].reverse().join('')), yes(w), about + w);
    const [either, only] = ['or', 'minus'].map(how => A.product(m, broken['double moves'], how));
    for (const w of words) same([accepted(either, w), accepted(only, w)], [yes(w) || accepted(broken['double moves'], w), yes(w) && !accepted(broken['double moves'], w)], about + w);
    same(A.counts(m, 4), list(5, n => own.filter(w => w.length === n && yes(w)).length), about);
    assert.equal(A.isEmpty(m), A.shortest(m) === null); assert.equal(typeof A.isFinite(m) + typeof A.isAll(m), 'booleanboolean');
    assert.equal(A.isDeterministic(m), !A.problems(m).length); A.star(m); A.relabel(m, { a: '' }); R.fromMachine(m); G.fromDFA(m);
  }
});

test('what is missing from a half-built automaton', () => {
  same(A.problems(broken.nothing), [{ kind: 'no-start' }]);
  same(kinds(A.problems(broken['no start'])).slice(0, 1), ['no-start']);
  same(A.problems(broken['the start was deleted']).slice(0, 2), [{ kind: 'no-start' }, { kind: 'unknown-state', state: 'q0' }]);
  same(A.problems(broken['a deleted state']), [{ kind: 'unknown-state', state: 'q7' }]);
  same(A.problems(broken['foreign letters']).slice(0, 3), [{ kind: 'unknown-symbol', state: 'q0', symbol: 'c' }, { kind: 'long', state: 'q0', symbol: 'ac' }, { kind: 'long', state: 'q0', symbol: 'ab' }]);
});

/* ---------- Regular expressions ---------- */

test('expressions half typed: what is wrong and where', () => {
  const said = error(R.parse, 'RegexError');
  for (const [text, kind, at] of [['', 'empty', 0], ['   ', 'empty', 0], ['()', 'empty', 0], ['a()b', 'empty', 1], ['(', 'open', 0], ['b(a', 'open', 1], ['((a)', 'open', 0],
    ['a)', 'close', 1], ['(a))', 'close', 3], ['(a|', 'side', 2], ['a|', 'side', 1], ['|a', 'side', 0], ['a∪∪b', 'side', 2], ['a(b|)', 'side', 3], ['aUUb', 'side', 2], ['a+', 'side', 1],
    ['*', 'star', 0], ['(*a)', 'star', 1], ['a|*b', 'star', 2], ['^2', 'star', 0], ['a^', 'power', 1], ['a^{2', 'power', 1], ['a^n', 'power', 1], ['a^-1', 'power', 1],
    ['abc', 'symbol', 2], ['a2', 'symbol', 1], ['a😀b', 'symbol', 1], ['{a,b}*', 'foreign', 0], ['a?', 'foreign', 1], ['a∩b', 'foreign', 1], ['a^999999999999', 'big', 1]]) same(said(text, ab), [kind, at], text);
  same(said('(10)^10', bits), ['power', 4]);
  for (const text of ['('.repeat(100000), 'a'.repeat(100000), 'ab*'.repeat(5000), '((((a^9)^9)^9)^9)^9', '((((ε^99)^99)^99)^99)^99']) assert.equal(said(text, ab)[0], 'big');
});

test('expressions typed carelessly still mean what they look like', () => {
  for (const [text, clean] of [['aUb', 'a ∪ b'], ['α ∪ β', 'a ∪ b'], ['AuB', 'a ∪ b'], ['a+b', 'a ∪ b'], ['a**', 'a*'], ['a***', 'a*'], ['a^*', 'a*'], ['α*Β', 'a*b'], ['(((a)))(b)', 'ab'], ['e', 'ε'], ['a^0', 'ε'], ['a\u00a0\nb', 'ab']])
    assert.equal(R.print(R.parse(text, ab)), clean, text);
  same(R.parse('aUb', ['a', 'b', 'U']), ['cat', ['sym', 'a'], ['sym', 'U'], ['sym', 'b']]);
  for (const text of ['∅*', 'ε*', '∅*∅*']) { const t = R.parse(text, ab); same([R.accepts(t, ''), R.accepts(t, 'a')], [true, false], text); }
  for (const text of ['∅', 'a∅', '∅ε']) assert.ok(A.isEmpty(R.toNFA(R.parse(text, ab), ab)), text);
});

test('random keys: a RegexError in the text, or a tree that survives print and simplify', () => {
  const said = error(R.parse, 'RegexError'), words = upTo(ab, 4), keys = [...'aabb()∪|**ε∅^2⁺c '];
  let good = 0;
  for (let i = 0; i < 350; i++) {
    const text = list(1 + int(8), () => pick(keys)).join('');
    if (said(text, ab)) continue;
    const t = R.parse(text, ab), back = R.parse(R.print(t), ab), short = R.simplify(t);
    for (const w of words) same([R.accepts(back, w), R.accepts(short, w)], [R.accepts(t, w), R.accepts(t, w)], text + ' ' + w);
    good++;
  }
  assert.ok(good > 30);
});

/* ---------- Grammars ---------- */

test('grammars half typed: what is wrong and where', () => {
  const said = error(G.parse, 'GrammarError');
  for (const [text, kind, at] of [['', 'empty', 0], ['\n \n', 'empty', 0], ['S', 'arrow', 0], ['S = aSb', 'arrow', 0], ['S → a → b', 'arrow', 6], ['S → aSb, ε', 'arrow', 9], ['S → aSb\nS', 'arrow', 8],
    ['S →', 'right', 3], ['S → aSb |', 'right', 9], ['S → a || b', 'right', 7], ['S → a\nA →', 'right', 9], ['→ a', 'left', 0], ['AB → a', 'left', 0], ['1 → a', 'left', 0], ['ε → a', 'left', 0],
    ['S → A_', 'name', 5], ['S → a^n', 'power', 5], ['S → a²', 'power', 5], ['S → ∅', 'symbol', 4]]) same(said(text), [kind, at], text);
  same(said('S → c', ab), ['symbol', 4]); same(said('S → (a|b)S', ab), ['symbol', 4]);
});

test('grammars that never end, or have no S', () => {
  for (const text of ['S -> S', 'A → aB', 'S → SS', 'S → A\nA → S', 'S → aS']) {
    const g = freeze(G.parse(text));
    same([G.isEmpty(g), G.isFinite(g), G.words(g, 6), G.accepts(g, ''), G.tree(g, 'a'), G.derivation(g, ''), G.twoTrees(g, 'a')], [true, true, [], false, null, null, null], text);
    same(G.useless(g), G.variables(g), text); same(P.words(P.fromGrammar(g), 4), [], text);
    same(G.words(G.star(g), 3), [''], text); same(G.words(G.union(g, G.parse('S → a')), 3), ['a'], text);
  }
  assert.equal(G.parse('A → aB').start, 'A');
  const none = { start: 'S', rules: [] };
  same([G.isEmpty(none), G.words(none, 3), G.print(none), G.differ(none, broken.nothing)], [true, [], '', null]);
  const g = G.parse('S → S | SS | a | ε');
  assert.ok(G.accepts(g, 'aaaa')); assert.ok(!G.accepts(g, 'aac')); assert.equal(G.twoTrees(g, 'a').length, 2);
  for (const [at, rule] of [[1, 0], [-1, 0], [0, 9], [null, null]]) assert.equal(G.step(g, ['S'], at, rule), null);
  for (const m of Object.values(broken)) for (const w of upTo(ab, 3)) assert.equal(G.accepts(G.intersect(G.parse('S → aS | bS | ε'), m), w), accepted(m, w));
});

/* ---------- Machines with a stack or a tape ---------- */

test('half-built stack machines', () => {
  const base = { alphabet: ab, stack: ['a'], states: ['s', 'f'], start: 's', finals: ['f'], moves: [['s', 'a', '', 's', 'a'], ['s', '', '', 'f', ''], ['f', 'b', 'a', 'f', '']] };
  const words = more => P.words(freeze({ ...base, ...more }), 4);
  same(words({}), ['', 'ab', 'aabb']); same(words({ moves: [...base.moves, ...base.moves] }), ['', 'ab', 'aabb']);
  for (const more of [{ start: null }, { finals: [] }, { states: ['s'] }, { states: [], start: null }, { moves: [] }]) same(words(more), []);
  same(words({ stack: [] }), ['']);
  same(words({ moves: [['s', '', '', 's', 'a'], ['s', 'a', 'a', 'f', '']] }), ['a']); /* it can push for ever */
  same(words({ moves: [['s', '', '', 's', ''], ['s', 'ab', '', 'f', ''], ['s', 'c', '', 'f', ''], ['s', 'a', '', 'f', 'z']] }), ['ab']);
  same(P.run({ ...base, start: null }, 'ab'), { ok: false, trace: [] });
  same(P.problems({ ...base, states: ['s'] }).map(p => [p.kind, p.move, p.state]), [['unknown-state', undefined, 'f'], ['unknown-state', 1, 'f'], ['unknown-state', 2, 'f'], ['unknown-state', 2, 'f']]);
  assert.ok(!P.accepts(base, 'abc')); assert.ok(!P.accepts(base, 'α'));
});

test('half-built Turing machines: the ▷ stays where it is, and nobody walks off the tape', () => {
  const tape = (moves, more) => freeze({ symbols: ['a'], states: ['q0', 'h'], start: 'q0', halts: ['h'], moves, ...more }), end = (m, w) => { const { end, head, tape } = T.run(m, w); return [end, head, tape]; };
  same(end(tape([['q0', '⊔', 'q0', '▷']]), 'a'), ['stuck', 1, '▷⊔a']);
  for (const act of ['a', '←', '▷']) {
    const m = tape([['q0', '⊔', 'q0', '←'], ['q0', '▷', 'q0', act]]);
    same(end(m, 'a'), ['stuck', 0, '▷⊔a'], act); assert.equal(T.problems(m)[0].kind, 'edge');
  }
  assert.equal(T.problems(tape([['q0', '⊔', 'q0', '▷']]))[0].kind, 'writes-edge');
  assert.equal(T.answer(tape([['q0', '⊔', 'q0', '←'], ['q0', '▷', 'q0', '→']]), 'a'), 'loop'); /* against the edge for ever */
  assert.equal(T.answer(tape([['q0', '⊔', 'q0', '→'], ['q0', 'a', 'q0', '→']]), 'aaa'), 'loop'); /* to the right for ever */
  same(end(tape([], { start: null }), 'a'), ['stuck', 1, '▷⊔a']); same(end(tape([], { states: [], start: null, halts: [] }), ''), ['stuck', 1, '▷⊔']);
  same(end(tape([['q0', '⊔', 'h', '⊔'], ['q0', '⊔', 'q0', '→']]), ''), ['halted', 1, '▷⊔']);
  same(end(tape([['q0', '⊔', 'h', '⊔']], { states: ['q0'] }), ''), ['stuck', 1, '▷⊔']); same(end(tape([], { start: 'h' }), 'a'), ['halted', 1, '▷⊔a']);
  assert.equal(T.show(T.begin(tape([]), 'a')), '(q0, ▷⊔\u0332a)');
});

test('diagrams half typed: what is wrong and where', () => {
  const said = error(T.build, 'BuildError');
  for (const [text, kind, at] of [['', 'empty', 0], ['→ R', 'arrow', 0], ['R →', 'arrow', 3], ['R → → L', 'arrow', 4], ['R —a→', 'arrow', 5], ['R —a L', 'piece', 2], ['R▷', 'piece', 1], ['(RL)', 'piece', 0],
    ['R_', 'condition', 1], ['R —≠→ L', 'condition', 2], ['R^', 'power', 1], ['R^99', 'power', 1], ['R → @nope', 'name', 4], ['x: R\nx: L', 'name', 5], ['l: R —a→ L\n@l —a→ R', 'double', 14], ['R'.repeat(600), 'big', 500]]) same(said(text), [kind, at], text);
});

/* ---------- The rest ---------- */

test('pumping with words that may not be played', () => {
  const has = w => /^a*b*$/.test(w) && W.count(w, 'a') === W.count(w, 'b');
  for (const duel of [D.regular, D.contextFree]) for (const [w, p] of [['', 1], ['ab', 100], ['aab', 2], ['ba', 1], ['cc', 1], ['ab', NaN], ['ab', undefined]]) same([duel.opponent(has, w, p), duel.beats(has, w, p)], [null, false], w + p);
  same(D.splits('', 0), []); assert.equal(D.escape(has, { x: 'a', y: '', z: 'b' }), null);
});

test('a proof played by hitting every card', () => {
  const proof = freeze({ claim: 'c', steps: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B', needs: ['a'] }], wrong: [{ id: 'w', text: 'W', why: 'γιατί' }] });
  const kind = order => { const { ok, at, kind } = Q.check(proof, order); return ok || [kind, at]; };
  same([[], ['b'], ['a', 'a'], ['a', 'w'], ['w', 'w'], ['zz'], [null], ['a', 'b', 'b'], ['a', 'b']].map(kind), [['missing', 0], ['early', 0], ['twice', 1], ['wrong', 1], ['wrong', 0], ['unknown', 0], ['unknown', 0], ['twice', 2], true]);
  same(Q.next(proof, ['w', 'zz', null]), ['a']);
  same([Q.orders({ steps: [] }), Q.orders({ steps: [{ id: 'a', text: 'A', needs: ['a'] }] })], [1, 0]);
});

test('counting and word equations with nonsense', () => {
  for (const n of [-1, 1.5, NaN, null, undefined, '3', Infinity]) same([Z.pair(n), Z.integer(n), Z.subset(n), W.nth(ab, n)], [null, null, null, null], String(n));
  assert.equal(W.index(ab, 'ac'), -1); same(W.upTo([], 5), ['']); same(Z.diagonal([]), { row: [], at: [] });
  for (const [l, r, n, verdict] of [['', '', 1, 'finite'], ['X', '', 1, 'finite'], ['a', 'b', 0, 'none'], ['(aX', 'X', 0, 'none'], ["'", 'X', 1, 'finite'], ['cX', 'Xc', 1, 'finite'], ['X', 'aXb', 0, 'none']])
    same([Z.solve(l, r, ab).length, Z.finitelyMany(l, r, ab).verdict], [n, verdict], l + ' = ' + r);
});

test('every language says no to letters it does not know', () => {
  for (const [id, { has, alphabet }] of Object.entries(LANGUAGES)) for (const w of ['⊔', '😀', alphabet[0] + 'ω', 'ω'.repeat(3000)]) assert.equal(has(w), false, id + w.slice(0, 3));
});

test('very long words do not freeze it', () => {
  const long = 'ab'.repeat(1000), nested = 'a'.repeat(500) + 'b'.repeat(500), g = G.parse('S → aSb | ε'), p = P.fromGrammar(g);
  for (const [name, m] of Object.entries(broken)) for (const f of ['accepts', 'run', 'paths', 'loop']) quick(`${name} ${f}`, () => A[f](m, long));
  const t = R.parse('((a*)*∪(a*b*)*)*b', ab); quick('regex', () => assert.ok(R.accepts(t, long)));
  quick('grammar', () => assert.ok(G.accepts(g, nested))); quick('stack', () => assert.ok(P.accepts(p, nested)));
  const right = { symbols: ab, states: ['q', 'h'], start: 'q', halts: ['h'], moves: ['▷', '⊔', 'a', 'b'].map(s => ['q', s, 'q', '→']) };
  quick('tape', () => assert.equal(T.answer(right, long), 'loop'));
});

/* ---------- Built at random, against the definitions of the slides ---------- */

test('states with names that look like the names of sets, pairs and sinks', () => {
  const NAMES = [['a', 'b', 'a,b', '{a,b}', '∅'], ['s', 's′', 's′′', 'p1', 'p2'], ['∅', '∅′', 'q0', '{q0}', '{∅}']], words = upTo(ab, 3), run = f => words.map(f);
  const any = () => { const names = pick(NAMES), states = names.slice(0, 1 + int(5)); return machine({ states, start: states[0], finals: states.filter(() => rnd() < .35), moves: list(int(9), () => [pick(states), pick(['a', 'b', 'a', 'b', '', 'ab', null]), pick(states)]) }); };
  const legalMoves = m => ({ ...m, moves: m.moves.filter(v => v[1] !== null) });
  for (let i = 0; i < 20; i++) {
    const [m, n] = [any(), any()], about = JSON.stringify([m, n]), f = w => accepted(legalMoves(m), w), g = w => accepted(legalMoves(n), w), cuts = w => list(w.length + 1, k => [w.slice(0, k), w.slice(k)]);
    const star = w => !w || cuts(w).some(([x, y]) => x && f(x) && star(y));
    for (const [what, made, want] of [['union', A.union(m, n), w => f(w) || g(w)], ['concat', A.concat(m, n), w => cuts(w).some(([x, y]) => f(x) && g(y))], ['star', A.star(m), star], ['xor', A.product(m, n, 'xor'), w => f(w) !== g(w)]])
      same(run(w => accepted(legalMoves(made), w)), run(want), what + about);
    const d = A.differ(m, n), first = words.find(w => f(w) !== g(w));
    same(first === undefined ? !d || d.word.length > 3 : d.word, first ?? true, about);
    const small = A.canonical(m);
    same([JSON.stringify(A.canonical(A.minimize(m))), JSON.stringify(A.canonical(A.reversal(A.reversal(m))))], [JSON.stringify(small), JSON.stringify(small)], about);
  }
});

/** Every word of up to n letters that each variable makes: rules are applied until nothing new comes out. */
function made(g, n) {
  const sets = Object.fromEntries([g.start, ...g.rules.map(r => r[0])].map(v => [v, new Set()]));
  for (let more = true; more;) {
    more = false;
    for (const [v, body] of g.rules) {
      let part = [''];
      for (const s of body) part = [...new Set(part.flatMap(w => [...(sets[s] ?? (/[A-Z]/.test(s) ? [] : [s]))].map(x => w + x)).filter(w => w.length <= n))];
      for (const w of part) if (!sets[v].has(w)) { sets[v].add(w); more = true; }
    }
  }
  return sets[g.start];
}
test('random grammars, with circles and variables that never end', () => {
  const words = upTo(ab, 4), V = ['S', 'A', 'B', 'C'], leaves = t => t.children ? t.children.map(leaves).join('') : t.symbol;
  for (let i = 0; i < 25; i++) {
    const some = V.slice(0, 1 + int(4)), g = freeze({ start: 'S', rules: list(int(9), () => [pick(some), list(pick([0, 1, 1, 2, 2, 3]), () => pick(rnd() < .5 ? ab : V))]) });
    const about = JSON.stringify(g), L = made(g, 4), stack = P.fromGrammar(g), yes = words.filter(w => L.has(w));
    same(G.words(g, 4), yes, about); same(words.filter(w => G.accepts(g, w)), yes, about); same(words.filter(w => P.accepts(stack, w)), yes, about);
    if (g.rules.length) same(G.words(G.parse(G.print(g), G.terminals(g)), 4), yes, about);
    for (const w of words) { const t = G.tree(g, w); assert.equal(t && leaves(t), L.has(w) ? w : null, about + w); }
    for (const w of yes.slice(0, 4)) {
      const d = G.derivation(g, w); same([d[0].form, d.at(-1).form.join(''), d.at(-1).rule], [['S'], w, null], about);
      for (let k = 1; k < d.length; k++) same(G.step(g, d[k - 1].form, d[k - 1].at, d[k - 1].rule), d[k].form, about);
    }
  }
});

test('random stack machines, with moves that are not finished', () => {
  const words = upTo(ab, 3), fine = (p, m) => m.every(x => x !== null) && [m[0], m[3]].every(q => p.states.includes(q)) && [...m[1]].every(c => ab.includes(c)) && [...m[2] + m[4]].every(c => p.stack.includes(c));
  const slow = (p, word, high) => {
    const seen = new Set(), todo = [[p.start, word, '']];
    while (todo.length) {
      const [q, left, stack] = todo.pop(), key = [q, left, stack].join(' ');
      if (stack.length > high || seen.has(key)) continue;
      seen.add(key);
      if (!left && !stack && p.finals.includes(q)) return true;
      for (const m of p.moves) if (m[0] === q && fine(p, m) && left.startsWith(m[1]) && stack.startsWith(m[2])) todo.push([m[3], left.slice(m[1].length), m[4] + stack.slice(m[2].length)]);
    }
    return false;
  };
  for (let i = 0; i < 50; i++) {
    const states = ['p', 'q', 'r'].slice(0, 1 + int(3)), p = freeze({ alphabet: ab, stack: ['A', 'B'], states, start: 'p', finals: states.filter(() => rnd() < .5), moves: list(int(7), () => [pick(states), pick(['a', 'b', 'a', 'b', '', 'ab', 'c', null]), pick(['', '', 'A', 'B', 'AB']), pick([...states, 'z']), pick(['', 'A', 'B', 'AB', 'BA', null])]) });
    for (const w of words) {
      const yes = P.accepts(p, w), { ok, trace } = P.run(p, w), about = JSON.stringify(p) + w;
      assert.ok(yes === slow(p, w, 9) || yes && slow(p, w, 20), about); assert.equal(ok, yes, about);
      for (let k = 1; k < trace.length; k++) { const a = trace[k - 1], b = trace[k], m = p.moves[b.move]; assert.ok(fine(p, m) && m[0] === a.state && m[3] === b.state && m[1] + b.left === a.left && a.stack.startsWith(m[2]) && m[4] + a.stack.slice(m[2].length) === b.stack, about); }
    }
  }
});

test('random Turing machines: «loop» only for those that never stop', () => {
  const count = { halted: 0, stuck: 0, loop: 0, limit: 0 };
  for (let i = 0; i < 350; i++) {
    const states = ['q0', 'q1', 'q2'].slice(0, 1 + int(3)), moves = [];
    for (const q of states) for (const s of ['a', 'b', '⊔', '▷']) if (rnd() < .9) moves.push([q, s, pick(rnd() < .15 ? ['h'] : states), s === '▷' ? '→' : pick(['→', '←', '→', '←', 'a', 'b', '⊔', '▷', null])]);
    const m = freeze({ symbols: ab, states: [...states, 'h'], start: 'q0', halts: ['h'], moves }), word = pick(['', 'a', 'aab', 'babab']), r = T.run(m, word, { limit: 200 });
    const tape = ['▷', '⊔', ...word], use = moves.filter(v => v[3] && v[3] !== '▷'); let q = 'q0', head = 1, steps = 0, end = 'loop';
    for (; steps < 1000; steps++) {
      if (q === 'h') { end = 'halted'; break; }
      const v = use.find(v => v[0] === q && v[1] === (tape[head] ?? '⊔'));
      if (!v) { end = 'stuck'; break; }
      q = v[2]; if (v[3] === '→') head++; else if (v[3] === '←') head--; else tape[head] = v[3];
    }
    count[r.end]++;
    if (r.end === 'limit') assert.ok(steps >= 200); else same(r.end === 'loop' ? [r.end] : [r.end, r.state, r.head, r.steps], end === 'loop' ? [end] : [end, q, head, steps], JSON.stringify(m) + word);
  }
  assert.ok(count.limit < 20 && count.halted > 10 && count.loop > 10);
});

test('random word equations against trying every word', () => {
  const words = upTo(ab, 7), back = w => [...w].reverse().join(''), put = (side, x) => side.replace(/X'?/g, u => u === 'X' ? x : back(x));
  for (let i = 0; i < 100; i++) {
    const side = () => list(int(6), () => pick(['a', 'b', 'X', "X'"])).join(''), l = side(), r = side(), about = `${l} = ${r}`;
    if (!/X/.test(l + r)) continue;
    const right = words.filter(x => put(l, x) === put(r, x)), all = Z.finitelyMany(l, r, ab);
    same(Z.solve(l, r, ab, 4).map(v => v.X), right.filter(x => x.length <= 4), about);
    if (all.verdict === 'infinite') for (const n of [0, 1, 2, 5]) { const { X } = Z.grow(all.family, n); assert.equal(put(l, X), put(r, X), about); }
    else same(right, (all.solutions ?? []).map(v => v.X).filter(x => x.length <= 7), about);
  }
});

test('random diagrams against an interpreter of their own', () => {
  const S = ['a', 'b', '⊔'];
  const go = (c, d) => { c.head += c.tape[c.head] === '▷' ? 1 : d; c.tape[c.head] ??= '⊔'; };
  const piece = () => {
    const way = pick(['R', 'L']), d = way === 'R' ? 1 : -1, s = pick(S), kind = int(4);
    if (kind === 0) return [way, c => go(c, d)];
    if (kind === 1) return [s, c => { if (c.tape[c.head] === '▷') go(c, 1); else c.tape[c.head] = s; }];
    const until = kind === 2 ? x => x === s : x => x !== s;
    return [`${way}_${kind === 2 ? '' : '≠'}${s}`, c => { for (let i = 0; i < 60; i++) { go(c, d); if (until(c.tape[c.head])) return; } throw 'loop'; }];
  };
  for (let i = 0; i < 150; i++) {
    const names = ['m1', 'm2', 'm3'].slice(0, 1 + int(3)), parts = names.map(() => list(1 + int(3), piece)), to = names.map(() => S.map(s => rnd() < .6 ? [s, int(names.length)] : null).filter(Boolean));
    const text = [...names.map((n, k) => `${n}: ${parts[k].map(p => p[0]).join(pick(['', ' ']))}`), ...names.flatMap((n, k) => to[k].map(([s, j]) => `@${n} —${s}→ @${names[j]}`))].join('\n');
    const m = T.build(text), word = pick(['', 'ab', 'bba']), c = { tape: ['▷', '⊔', ...word], head: 1 }, r = T.run(m, word);
    let end = 'halted';
    try { for (let k = 0, n = 0; k !== undefined; n++) { if (n > 60) throw 'loop'; for (const [, act] of parts[k]) act(c); k = to[k].find(([s]) => s === c.tape[c.head])?.[1]; } } catch (e) { if (e !== 'loop') throw e; end = e; }
    if (c.tape[c.head] === '▷') continue; /* it may not halt there: δ goes right on ▷ */
    same([r.end, ...(end === 'halted' ? [r.head, r.tape.replace(/⊔+$/, '')] : [])], [end, ...(end === 'halted' ? [c.head, c.tape.join('').replace(/⊔+$/, '')] : [])], text + ' ' + word);
  }
});

test('the opponent of the pumping duel against trying every cut', () => {
  for (let i = 0; i < 180; i++) {
    const some = new Set(list(int(40), () => list(int(8), () => pick(['a', 'a', 'b'])).join(''))), has = pick([w => some.has(w), w => w.length % 3 !== 1 || some.has(w)]);
    const w = list(int(7), () => pick(['a', 'a', 'b'])).join(''), n = w.length, p = int(5), max = 8, cuts = { regular: [], contextFree: [] }, t = (a, b) => w.slice(a, b);
    if (n >= p) for (let b = 1; b <= p; b++) for (let a = 0; a < b; a++) cuts.regular.push([t(0, a), t(a, b), '', '', t(b)]);
    if (n > p) for (let a = 0; a <= n; a++) for (let b = a; b <= n; b++) for (let c = b; c <= n; c++) for (let d = c; d <= n; d++) if (b > a || d > c) cuts.contextFree.push([t(0, a), t(a, b), t(b, c), t(c, d), t(d)]);
    for (const [duel, all] of Object.entries(cuts)) {
      const out = ([u, v, x, y, z]) => { for (let k = 0; k <= max; k++) if (!has(u + v.repeat(k) + x + y.repeat(k) + z)) return k; return null; };
      const five = ({ u, v, x, y, z }) => duel === 'regular' ? [x, y, '', '', z] : [u, v, x, y, z], worst = all.map(out), play = has(w) && all.length > 0, about = duel + w + p;
      assert.equal(D[duel].splits(w, p).length, new Set(all.map(c => c.join())).size, about);
      assert.equal(D[duel].beats(has, w, p, max), play && !worst.includes(null), about);
      const best = D[duel].opponent(has, w, p, max);
      if (!play) assert.equal(best, null); else assert.equal(out(five(best)), worst.includes(null) ? null : Math.max(...worst), about);
    }
  }
});

test('random proofs against putting the cards in every order', () => {
  for (let i = 0; i < 150; i++) {
    const ids = ['a', 'b', 'c', 'd', 'e'].slice(0, 1 + int(5)), steps = ids.map((id, k) => ({ id, text: id, needs: list(int(3), () => pick(rnd() < .85 ? ids.slice(0, k) : ids)).filter(Boolean) })), proof = { claim: 'c', steps };
    const ready = on => ids.filter((id, k) => !on.includes(id) && steps[k].needs.every(x => on.includes(x))), all = on => on.length === ids.length ? 1 : ready(on).reduce((n, id) => n + all([...on, id]), 0);
    assert.equal(Q.orders(proof), all([]), JSON.stringify(proof)); assert.equal(Q.problems(proof).some(p => p.kind === 'cycle'), all([]) === 0, JSON.stringify(proof));
    for (let on = []; ;) { const can = ready(on); same([...Q.next(proof, on)].sort(), can); assert.equal(Q.check(proof, on).ok, on.length === ids.length); if (!can.length) break; on = [...on, pick(can)]; }
  }
});

/* ---------- Mistakes of the first round that must not come back ---------- */

test('an arrow whose letter is not chosen yet is a problem, not a crash', () => {
  const m = machine({ moves: [['q0', null, 'q1'], ['q0', 'a', 'q1']] });
  assert.ok(A.accepts(m, 'a')); same(A.problems(m)[0], { kind: 'unknown-symbol', state: 'q0' });
  const p = { alphabet: ab, stack: ['a'], states: ['s'], start: 's', finals: ['s'], moves: [['s', null, '', 's', ''], ['s', 'a', '', 's', '']] };
  assert.ok(P.problems(p).length); assert.ok(P.accepts(p, 'a'));
});
test('regex: what a message tells you to write works where you are, and simpler is never longer', () => {
  const hint = (text, alphabet) => { try { R.parse(text, alphabet); } catch (e) { return R.parse(e.message.match(/γράφεται (.+)\.$/)[1], alphabet); } };
  assert.ok(A.isAll(R.toNFA(hint('*', round), round))); assert.ok(hint('0,1', bits)); assert.ok(hint('a?', ab));
  for (const text of ['a*ab*∪a*', '(a∪b)*a(a∪b)*', '(aa)*a∪aa', 'a^7']) { const t = R.parse(text, ab), s = R.simplify(t); assert.ok(R.size(s) <= R.size(t) && R.print(s).length <= R.print(t).length, text); }
});
test('turing: Greek letters that look like the alphabet are the alphabet', () => {
  assert.equal(T.run(T.build('R —α→ yes'), 'a').state, 'yes'); same(T.build('αβ').symbols, ab);
});
test('pumping: any number of times is an answer, and a long word makes it give up', () => {
  for (const i of [-1, 1.5, 1e9, NaN, null]) assert.equal(D.pump({ x: 'a', y: 'b', z: '' }, i), null);
  assert.equal(D.contextFree.splits('a'.repeat(200), 3), null);
  const has = w => { const m = w.match(/^(a*)(b*)(c*)$/); return !!m && m[1].length === m[2].length && m[2].length === m[3].length; };
  quick('a¹⁶b¹⁶c¹⁶', () => D.contextFree.beats(has, 'a'.repeat(16) + 'b'.repeat(16) + 'c'.repeat(16), 16), 4, 750);
});
test('grammar: long words, starts without rules, the letter e, the ∗ of the slides, capital letters', () => {
  const g = G.parse('S → SS | a | b'); for (const f of ['tree', 'derivation', 'twoTrees']) { let t; quick(f, () => { t = G[f](g, 'ab'.repeat(500)); }, 4, 750); assert.ok(t === undefined, f); }
  assert.ok(G.tree(G.parse('S → aSa | bSb | a | b | ε'), 'a'.repeat(300)));
  same([G.words(G.star({ start: 's', rules: [] }), 2), G.words(G.union({ start: 's', rules: [] }, g), 1)], [[''], ab]);
  assert.ok(G.isEmpty(G.parse(G.print({ start: 'S', rules: [['A', ['a']]] }))));
  const e = { start: 'S', rules: [['S', ['e']]] }; same(G.words(G.parse(G.print(e), G.terminals(e)), 1), ['e']);
  assert.equal(G.differ(G.parse('E → E∗E | E+E | (E) | x | y'), LANGUAGES.expressions, 3), null);
  assert.equal(G.fromDFA(machine({ alphabet: ['A'], moves: [['q0', 'A', 'q1']] })), null);
});
test('sets: a box that is not filled in yet counts as ε', () => { assert.equal(Z.fill('aX', { X: null }), 'a'); });
test('sets: a family has no member −1, and that is not a crash', () => { assert.equal(Z.grow({ X: ['', 'ab', 'a'] }, -1), null); });
test('sets: Greek capitals and letters mean the Latin ones they look like', () => { same(Z.solve('Χα', 'aX', ab, 2).length, Z.solve('Xa', 'aX', ab, 2).length); });

test('words: a huge place in a one-letter alphabet does not freeze it', () => { quick('nth', () => W.nth(['a'], 1e6), 4, 60); assert.equal(W.nth(['a'], 1e9), null); });
test('turing: the example in the message about R_ can be written', () => {
  let said; try { T.build('R_'); } catch (e) { said = e.message; }
  assert.equal(T.run(T.build('R_' + said.match(/όπως (\S+)/)[1]), 'ab').head, 2);
});
test('turing: R^5^5 is told that it is too big, not that 5 is not from 1 to 20', () => { try { T.build('R^5^5'); } catch (e) { assert.doesNotMatch(e.message, /από 1 έως 20/); } });
test('turing: the name of a machine without @ is not written on the tape letter by letter', () => { same(error(T.build, 'BuildError')('R —a→ loop\nloop: R —b→ yes')?.[0], 'name'); });

test('regex: fromMachine survives an arrow whose letter is not chosen yet', () => { assert.equal(R.print(R.fromMachine(machine({ moves: [['q0', 'a', 'q1'], ['q1', null, 'q0']] }))), 'a'); });
test('grammar: a right side that is not chosen yet is no rule, not a crash', () => { for (const body of [null, ['b', null]]) assert.ok(G.accepts({ start: 'S', rules: [['S', ['a']], ['S', body]] }, 'a')); });

const birds = ['🐦', 'a'];
test('regex: a symbol of the alphabet is itself, also when it is an emoji', () => { assert.ok(R.accepts(R.parse('🐦*a', birds), '🐦🐦a')); });
test('regex: an invisible character in pasted text is not a letter', () => { assert.equal(R.print(R.parse('a∪\u200bb', ab)), 'a ∪ b'); });
test('regex: a tree with an empty place is no crash', () => { for (const t of [['cat', ['sym', 'a'], null], ['star'], ['sym', null]]) for (const f of ['print', 'size', 'simplify']) R[f](t); });
test('regex: a letter of the alphabet that is not chosen yet is no crash', () => { R.fromMachine(machine({ alphabet: ['a', null] })); });
test('regex: the hint for b? is about b', () => { let said; try { R.parse('b?', ab); } catch (e) { said = e.message; } assert.ok(said.includes('b ∪ ε')); });

test('turing: an emoji is one symbol, in a diagram and under the head', () => {
  same(T.build('R🐦', birds).symbols, birds);
  assert.equal(T.show({ state: 'q', tape: '▷⊔🐦', head: 2 }), '(q, ▷⊔🐦\u0332)');
});
test('pumping: nobody cuts an emoji in two', () => { same(D.regular.splits('🐦a', 1), [{ x: '', y: '🐦', z: 'a' }]); });
test('turing: an invisible character in pasted text is not written on the tape', () => { same(T.build('R\u200bL').symbols, ab); });
test('sets: an invisible character in pasted text changes no solution', () => { assert.equal(Z.solve('X\u200ba', 'aX', ab, 1).length, 2); });
test('sets: a row that is not filled in yet is no crash', () => { Z.diagonal([null, '01']); });
test('turing: Yes with a capital, as a phone writes it, is not three letters on the tape', () => { let m; try { m = T.build('R —a→ Yes'); } catch (e) { return assert.equal(e.name, 'BuildError'); } same(m.symbols, ab); });
test('turing: a name like M_1 or a line that starts with @ is told what is wrong', () => { for (const text of ['M_1: R', 'r: @s\ns: R']) try { T.build(text); } catch (e) { assert.doesNotMatch(e.message, /Δεν ξέρω μηχανή «[_@]»/); } });

test('pasted arrows, names and signs in a grammar', () => {
  for (const text of ['S⟶a', 'S ⇒ a', 'S ::= a', 'S —> a', 'S --> a', '\ufeffS → a\u200b', 'S\t→\u00a0a;', 'Σ → a\r\n', 'S\u00b4→a', 'S`→a']) same(G.words(G.parse(text), 2), ['a'], text);
  const said = error(G.parse, 'GrammarError');
  for (const [text, kind, at] of [['S → aSb | ε A → c', 'arrow', 14], ['1. S → a', 'left', 0], ['S → a∪b', 'symbol', 5], ['S → S_{1', 'name', 5], ['S → a\n b', 'arrow', 7], ['S: a', 'arrow', 0]]) same(said(text), [kind, at], text);
});
test('powers on powers, and exponents that are not finished', () => {
  for (const [text, n] of [['a^ 2', 2], ['a^2³', 6], ['a³³', 33], ['a^{ 2 }', 2], ['a^(2)', 2], ['a^01', 1], ['(a^0)^0', 0]]) assert.ok(R.accepts(R.parse(text, ab), 'a'.repeat(n)), text);
  const said = error(R.parse, 'RegexError');
  for (const [text, kind, at] of [['a^{}', 'power', 1], ['a^{1 2}', 'power', 1], ['a^2^', 'power', 3], ['a∪^2', 'star', 2], ['a^+2', 'symbol', 3], ['a++b', 'side', 2], ['a^301', 'big', 1]]) same(said(text, ab), [kind, at], text);
  same(said('0^22', ['0', '2']), ['power', 1]);
});
test('rules with holes in them count for nothing, wherever the hole is', () => {
  const g = freeze({ start: 'S', rules: [['S', null], ['S', ['a', undefined]], [undefined, ['a']], ['S'], ['S', ['A', 'a']], ['A', ['b']]] });
  same([G.words(g, 3), G.words(G.star(g), 4), P.words(P.fromGrammar(g), 3)], [['ba'], ['', 'ba', 'baba'], ['ba']]);
  for (const f of ['print', 'variables', 'terminals', 'isEmpty', 'isFinite', 'useless', 'isRegularGrammar', 'toNFA']) G[f](g);
});
test('signs of the notation as letters: machine, expression, grammar and back', () => {
  for (const al of [['*', 'x'], ['(', ')'], ['∪', '+'], ['^', '2'], ['ε', 'e'], ['∅', '|'], birds]) for (let i = 0; i < 6; i++) {
    const states = ['q0', 'q1', 'q2'], m = { alphabet: al, states, start: 'q0', finals: states.filter(() => rnd() < .5), moves: list(5, () => [pick(states), pick([...al, ...al, '', al[0] + al[1]]), pick(states)]) }, about = JSON.stringify(m);
    const words = upTo(al, 3), yes = words.filter(w => accepted({ ...m }, w)), t = R.fromMachine(m), text = R.print(t, al), g = G.fromDFA(m);
    same(words.filter(w => R.accepts(R.parse(text, al), w)), yes, text + about); same(G.words(g, 3, { alphabet: al }), yes, about);
  }
});
test('word equations with two unknowns against trying every pair', () => {
  const words = upTo(ab, 3), back = w => [...w].reverse().join(''), put = (side, v) => side.replace(/[XY]'?/g, u => u[1] ? back(v[u[0]]) : v[u]), key = v => v.X + ' ' + v.Y;
  for (let i = 0; i < 60; i++) {
    const side = () => list(int(5), () => pick(['a', 'b', 'X', 'Y', "X'", "Y'"])).join(''), l = side(), r = side(), about = `${l} = ${r}`;
    if (!/X/.test(l + r) || !/Y/.test(l + r)) continue;
    const right = words.flatMap(X => words.map(Y => ({ X, Y }))).filter(v => put(l, v) === put(r, v)), all = Z.finitelyMany(l, r, ab), some = Z.solve(l, r, ab, 3);
    if (!some.cut) same(some.map(key).sort(), right.map(key).sort(), about);
    if (all?.verdict === 'none') assert.ok(!right.length, about);
    if (all?.verdict === 'finite') assert.ok(right.every(v => all.solutions.some(s => key(s) === key(v))), about);
    if (all?.verdict === 'infinite') for (const n of [0, 1, 4]) { const v = Z.grow(all.family, n); assert.equal(put(l, v), put(r, v), about); }
  }
});

/* ---------- Bugs that were found by playing, all fixed ---------- */

test('turing: a machine that stops in No, with a capital, does not say yes', () => { assert.notEqual(T.answer({ symbols: ab, states: ['q', 'Yes', 'No'], start: 'q', halts: ['Yes', 'No'], moves: [['q', '⊔', 'No', '⊔']] }, ''), 'yes'); });
test('turing: a longer or double arrow is an arrow or an error, not a letter on the tape', () => { for (const arrow of ['⟶', '⇒']) { let m; try { m = T.build(`R ${arrow} L`); } catch (e) { assert.equal(e.name, 'BuildError'); continue; } same(m.symbols, ab, arrow); } });
test('turing: a diagram has one start, not two', () => { same(error(T.build, 'BuildError')('> a: R → yes\n> b: L → no') !== null, true); });
test('automata: a letter of the alphabet that is not chosen yet changes no answer', () => {
  const some = machine({ alphabet: ['a', ''], moves: [['q0', 'a', 'q1']] }); assert.ok(!A.accepts(A.complement(some), 'a'));
  for (const hole of [null, '']) assert.ok(A.isAll(machine({ alphabet: ['a', hole], finals: ['q0'], moves: [['q0', 'a', 'q0']] })));
});
test('grammar: a letter of the alphabet that is not chosen yet is no word', () => { for (const hole of [null, '']) assert.equal(G.differ(G.parse('S → aS | ε'), () => true, 2, { alphabet: ['a', hole] }), null); });
test('words: a letter that is not chosen yet is not the word «null»', () => { for (const hole of [null, '']) same([W.upTo(['a', hole], 1), W.nth(['a', hole], 2)], [['', 'a'], 'aa']); });
test('sets: a letter that is not chosen yet is not the word «null»', () => { for (const hole of [null, '']) { assert.equal(Z.solve('X', 'X', ['a', hole], 1).length, 2); same(Z.finitelyMany('Xa', 'aX', ['a', hole]), Z.finitelyMany('Xa', 'aX', ['a'])); } });
test('automata: many words of a machine with one letter do not freeze it', () => { quick('words', () => A.words({ alphabet: ['a'], states: ['q'], start: 'q', finals: ['q'], moves: [['q', 'a', 'q']] }, 1000)); });
test('sets: the accent key of a Greek keyboard turns a word around, as in grammar.js', () => { for (const sign of ['´', '`', '΄']) assert.equal(Z.solve('X' + sign, 'ab', ab, 2).length, 1); });
