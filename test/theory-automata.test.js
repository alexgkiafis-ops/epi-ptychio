import test from 'node:test';
import assert from 'node:assert/strict';
import { count, index, letters, nth, reverse, shortlex, show, upTo } from '../src/theory/words.js';
import * as A from '../src/theory/automata.js';

const same = assert.deepEqual, json = JSON.stringify;
/* Everything handed to the module is frozen, so a function that changes its input fails here. */
const freeze = o => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
const machine = (alphabet, states, finals, moves) => freeze({ alphabet: [...alphabet], states: states.split(' '), start: states.split(' ')[0], finals: finals.split(' ').filter(Boolean), moves: moves.split(' ').filter(Boolean).map(t => { const [p, u, q] = t.split('-'); return [p, u, q]; }) });
const list = n => Array.from({ length: n }, (_, i) => i);

/* The definition of the slides and nothing else: (q, uw′) ⊢ (q′, w′) when (q, u, q′) ∈ Δ, and w is accepted when (s, w) ⊢* (f, ε). */
function defined(m, word) {
  const seen = new Set(), todo = m.states.includes(m.start) ? [[m.start, word]] : [];
  for (const [q, w] of todo) {
    if (seen.has(q + ' ' + w)) continue;
    seen.add(q + ' ' + w);
    if (w === '' && m.finals.includes(q)) return true;
    for (const [p, u, r] of m.moves) if (p === q && w.startsWith(u) && m.states.includes(r) && [...u].every(s => m.alphabet.includes(s))) todo.push([r, w.slice(u.length)]);
  }
  return false;
}
let seed = 25;
const rnd = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647; };
const int = n => Math.floor(rnd() * n), pick = l => l[int(l.length)];
/* A random machine. A messy one has moves and finals that do not exist, and sometimes no start. */
function random(messy = 0, n = 1 + int(4), alphabet = ['a', 'b']) {
  const states = list(n).map(i => 'q' + i), any = () => rnd() < messy ? 'x' : pick(states), symbol = () => rnd() < messy ? 'z' : pick(alphabet);
  const moves = list(int(n * 4)).map(() => { const r = rnd(); return [any(), r < .15 ? '' : r < .3 ? symbol() + symbol() + pick(['', symbol()]) : symbol(), any()]; });
  return freeze({ alphabet, states, start: rnd() < messy ? null : pick(states), finals: [...states.filter(() => rnd() < .4), ...rnd() < messy ? ['x'] : []], moves: [...moves, ...moves.slice(0, int(2))] });
}

/* ---------- The machines of the slides (Ενότητα 3) and of the quizzes ---------- */

const evenOnes = machine('01', 'q0 q1', 'q0', 'q0-0-q0 q0-1-q1 q1-0-q1 q1-1-q0');
const no11 = machine('01', 'A B C', 'A B', 'A-0-A A-1-B B-0-A B-1-C C-0-C C-1-C');
const slow = machine('01', 'q0 q1 q2 q3', 'q0', 'q0-0-q1 q1-1-q2 q2-1-q3 q2--q0 q3--q0');
const quick = machine('01', 'q0', 'q0', 'q0-01-q0 q0-011-q0');
/* The k-th symbol from the end is a. */
const fromEnd = k => machine('ab', list(k + 1).map(i => 'q' + i).join(' '), 'q' + k, 'q0-a-q0 q0-b-q0 q0-a-q1 ' + list(k - 1).map(i => `q${i + 1}-a-q${i + 2} q${i + 1}-b-q${i + 2}`).join(' '));

test('words come in the order of the course, and each has its own number', () => {
  const first = []; for (const w of shortlex(['0', '1'])) { if (first.length === 8) break; first.push(show(w)); }
  same(first, ['ε', '0', '1', '00', '01', '10', '11', '000']);
  for (const S of [['a'], ['0', '1'], ['b', 'a', 'c']]) upTo(S, 5).forEach((w, i) => { assert.equal(nth(S, i), w); assert.equal(index(S, w), i); });
  same([...shortlex([])], ['']); same(upTo(['a'], -1), []); same(upTo([], 3), ['']);
  same([nth([], 0), nth([], 1), nth(['a'], -1), nth(['a'], .5), index(['a'], 'ab')], ['', null, null, null, -1]);
  same([count('aaa', 'aa'), count('abab', 'ba'), count('ab', ''), count('', 'a')], [2, 1, 3, 0]);
  assert.equal(reverse('01011'), '11010'); assert.equal(reverse('011' + '10'), reverse('10') + reverse('011'));
});

test('too many words, or too long a word: null at once, and nothing is built', () => {
  const digits = [...'0123456789'], t = performance.now();
  same([upTo(digits, 4).length, upTo(['a', 'b'], 14).length, upTo(['a'], 200).length], [11111, 2 ** 15 - 1, 201]);
  assert.ok([upTo(digits, 5), upTo(digits, 8), upTo(['a', 'b'], 1e9), upTo(['a'], Infinity), upTo(['a', 'b'], 3, 14)].every(x => x === null));
  same([upTo(['a', 'b'], 3, 15).length, upTo(digits, 5, 111111).length, upTo([], Infinity)], [15, 111111, ['']]);
  same([nth(['a'], 0), nth(['a'], 3), nth(['a'], 10000).length, nth(['a'], 20000, 20000).length], ['', 'aaa', 10000, 20000]);
  same([nth(['a'], 10001), nth(['a'], 1e9), nth(['a'], 1e300), nth(['a', 'b'], 1e300), nth(['a', 'b'], 2 ** 53)], [null, null, null, null, null]);
  const last = Number.MAX_SAFE_INTEGER; assert.equal(index(['a', 'b'], nth(['a', 'b'], last)), last);
  assert.ok(performance.now() - t < 200);
});

test('a place of the alphabet that is still empty is skipped, and a symbol twice counts once', () => {
  for (const some of [['a', null, 'b'], ['', 'a', 'b', ''], ['a', undefined, 'a', 'b']]) {
    same([letters(some), upTo(some, 3), nth(some, 5), index(some, 'ba')], [['a', 'b'], upTo(['a', 'b'], 3), 'ba', 5]);
    const first = []; for (const w of shortlex(some)) { if (first.length === 4) break; first.push(w); }
    same(first, ['', 'a', 'b', 'aa']);
  }
  same([...shortlex([null])], ['']); same([upTo([''], 3), nth([null], 1), index([null], 'a'), upTo(['a', null], 1)], [[''], null, -1, ['', 'a']]);
  for (let i = 0; i < 40; i++) {
    const m = random(0), other = random(0), odd = freeze({ ...m, alphabet: ['a', null, 'b', ''] });
    for (const f of ['problems', 'complete', 'complement', 'determinize', 'minimize', 'canonical', 'split', 'star', 'reversal', 'isAll', 'isFinite', 'shortest']) same(A[f](odd), A[f](m), f);
    for (const f of ['union', 'concat', 'differ']) same([A[f](odd, other), A[f](other, odd)], [A[f](m, other), A[f](other, m)], f);
    same([A.product(odd, other, 'xor'), A.words(odd, 9), A.counts(odd, 5), A.relabel(odd, { a: 'b' })], [A.product(m, other, 'xor'), A.words(m, 9), A.counts(m, 5), A.relabel(m, { a: 'b' })]);
  }
  const e = freeze({ alphabet: ['a', ''], states: ['q0', 'q1'], start: 'q0', finals: ['q1'], moves: [['q0', 'a', 'q1']] });
  same([A.accepts(e, 'a'), A.accepts(A.complement(e), 'a')], [true, false]); assert.ok(A.isAll({ ...e, alphabet: ['a', null], finals: ['q0'], moves: [['q0', 'a', 'q0']] }));
});

test('a pigeon is one symbol, though JS keeps it in two places', () => {
  const two = freeze({ alphabet: ['🐦', 'a'], states: ['p', 'q'], start: 'p', finals: ['p'], moves: [['p', '🐦', 'q'], ['q', '🐦', 'p'], ['p', 'a', 'p'], ['q', 'a', 'q']] });
  const long = freeze({ alphabet: ['🐦', 'a'], states: ['p'], start: 'p', finals: ['p'], moves: [['p', '🐦a🐦', 'p']] });
  same(A.problems(two), []); same(A.problems(long), [{ kind: 'long', state: 'p', symbol: '🐦a🐦' }, { kind: 'missing', state: 'p', symbol: 'a' }]);
  for (const w of upTo(['🐦', 'a'], 5)) {
    const even = count(w, '🐦') % 2 === 0;
    for (const m of [two, A.minimize(two), A.canonical(two), A.reversal(two), A.determinize(two)]) assert.equal(A.accepts(m, w), even, w);
    assert.equal(A.accepts(A.complement(two), w), !even); assert.equal(A.accepts(long, w), /^(🐦a🐦)*$/u.test(w)); assert.equal(A.accepts(A.determinize(long), w), A.accepts(long, w));
  }
  same(A.run(two, '🐦a🐦'), [{ at: ['p'], read: '' }, { at: ['q'], read: '🐦' }, { at: ['q'], read: '🐦a' }, { at: ['p'], read: '🐦a🐦' }]);
  same([A.words(two, 4), A.words(long, 2), A.counts(two, 3)], [['', 'a', '🐦🐦', 'aa'], ['', '🐦a🐦'], [1, 1, 2, 4]]);
  same(A.split(long).moves, [['p', '🐦', 'p1'], ['p1', 'a', 'p2'], ['p2', '🐦', 'p']]); same(A.loop(two, '🐦a🐦'), { x: '🐦', y: 'a', z: '🐦', state: 'q' });
  same(A.differ(two, long), { word: 'a', a: true, b: false }); same(A.relabel(two, { '🐦': 'b' }).alphabet, ['b', 'a']);
  /* A dove with its invisible mark is two characters, so it is no symbol. It says so and nothing crashes. */
  const dove = freeze({ alphabet: ['🕊️'], states: ['p'], start: 'p', finals: ['p'], moves: [['p', '🕊️', 'p']] });
  assert.ok(A.problems(dove).some(p => p.kind === 'unknown-symbol')); same([A.accepts(dove, '🕊️'), A.words(dove, 3), A.counts(dove, 1), A.minimize(dove).states.length], [false, [''], [1, 0], 2]);
});

test('runs are the ones of the slides', () => {
  for (const w of upTo(['0', '1'], 7)) {
    assert.equal(A.accepts(evenOnes, w), count(w, '1') % 2 === 0); assert.equal(A.accepts(no11, w), !w.includes('11'));
    assert.equal(A.accepts(slow, w), /^(01|011)*$/.test(w)); assert.equal(A.accepts(quick, w), /^(01|011)*$/.test(w));
  }
  const p6 = machine('01', 'p r s', 'p r', 'p-0-p p-1-r r-0-r r-1-s s-0-p s-1-s');
  same(A.run(p6, '0110'), [{ at: ['p'], read: '' }, { at: ['p'], read: '0' }, { at: ['r'], read: '01' }, { at: ['s'], read: '011' }, { at: ['p'], read: '0110' }]);
  same(A.run(slow, '01').map(s => s.at), [['q0'], ['q1'], ['q0', 'q2']]); /* the ε move is followed at once */
  same(A.run(evenOnes, '1x1').map(s => s.at), [['q0'], ['q1'], [], []]); assert.equal(A.accepts(evenOnes, 'x'), false);
  const stranger = machine('a', 'p q', 'q', 'p-z-q p-az-q'); /* moves on a symbol that is not in the alphabet are never taken */
  same([A.accepts(stranger, 'z'), A.accepts(stranger, 'az'), A.isEmpty(stranger), A.paths(stranger, 'z').length], [false, false, true, 1]);
});

test('copies: 01101 splits as 011 and 01, and an accepting copy is never cut away', () => {
  same(A.paths(quick, '01101'), [{ moves: [0], end: 'q0', left: '101', ok: false }, { moves: [1, 0], end: 'q0', left: '', ok: true }]);
  const twins = freeze({ alphabet: ['a', 'b'], states: ['q0', 'q1'], start: 'q0', finals: ['q0'], moves: [['q0', 'ab', 'q0'], ['q0', 'ab', 'q1']] }); /* Quiz 11 */
  for (const w of ['', 'ab', 'abab']) assert.ok(A.accepts(twins, w));
  same(A.paths(twins, 'ab').map(p => [p.end, p.ok]), [['q0', true], ['q1', false]]);
  /* 2¹⁴ copies wander between p and q, and the only one that accepts comes after all of them. */
  const many = machine('a', 's p q f', 'f', 's-a-p s-a-q p-a-p p-a-q q-a-p q-a-q s-a-f f-a-f');
  for (const limit of [1, 7, 200]) { const all = A.paths(many, 'a'.repeat(14), limit); same([all.length, all.filter(x => x.ok).map(x => x.end)], [limit, ['f']]); }
  const round = machine('a', 'p q', '', 'p--q q--p'); /* ε moves in a circle end */
  same(A.paths(round, ''), [{ moves: [0], end: 'q', left: '', ok: false }]); same(A.paths(round, 'a')[0].left, 'a');
  same(A.paths(machine('a', 'p f', 'f', 'p-a-f f--p'), 'aa'), [{ moves: [0, 1, 0], end: 'f', left: '', ok: true }]); /* but back to p with more read is fine */
  same(A.paths({ ...many, start: null }, 'a'), []);
});

test('from one kind of machine to the other, in the two steps of the course', () => {
  const one = A.split(quick);
  same(one.moves, [['q0', '0', 'p1'], ['p1', '1', 'q0'], ['q0', '0', 'p2'], ['p2', '1', 'p3'], ['p3', '1', 'q0']]);
  same(A.split(machine('ab', 'p1 p3', '', 'p1-aba-p3')).states, ['p1', 'p3', 'p2', 'p4']);
  const two = A.determinize(quick);
  same(two.states, ['q0', '{p1,p2}', '∅', '{q0,p3}']); same(two.sets, { q0: ['q0'], '{p1,p2}': ['p1', 'p2'], '∅': [], '{q0,p3}': ['q0', 'p3'] });
  same(two.finals, ['q0', '{q0,p3}']); assert.ok(A.isDeterministic(two));
  assert.equal(json(A.canonical(slow)), json(A.canonical(quick))); assert.equal(A.differ(slow, quick), null);
  same(A.determinize(evenOnes).states, evenOnes.states); /* a deterministic machine keeps its names */
  /* Quiz 12: some symbol is missing. n + 1 states, and 2ⁿ when deterministic. */
  const S = [...'abcd'], missing = freeze({ alphabet: S, states: ['s', ...S], start: 's', finals: S, moves: S.flatMap(q => [['s', '', q], ...S.filter(x => x !== q).map(x => [q, x, q])]) });
  assert.equal(A.minimize(missing).states.length, 16); assert.ok(A.accepts(missing, 'abcabc')); assert.ok(!A.accepts(missing, 'abcd'));
});

test('problems says what is wrong and where', () => {
  same(A.problems(evenOnes), []); assert.ok(A.isDeterministic(evenOnes));
  const m = freeze({ alphabet: ['a', 'b'], states: ['p', 'q'], start: 'o', finals: ['f'], moves: [['p', 'a', 'p'], ['p', 'a', 'q'], ['p', 'a', 'q'], ['q', '', 'p'], ['q', 'ba', 'p'], ['q', 'c', 'q'], ['g', 'a', 'q']] });
  same(A.problems(m), [
    { kind: 'no-start' }, { kind: 'unknown-state', state: 'f' }, { kind: 'unknown-state', state: 'g' }, { kind: 'unknown-symbol', state: 'q', symbol: 'c' },
    { kind: 'epsilon', state: 'q', symbol: '' }, { kind: 'long', state: 'q', symbol: 'ba' },
    { kind: 'double', state: 'p', symbol: 'a' }, { kind: 'missing', state: 'p', symbol: 'b' }, { kind: 'missing', state: 'q', symbol: 'a' }
  ]);
  const twice = { ...evenOnes, moves: [...evenOnes.moves, evenOnes.moves[0]] };
  same(A.problems(twice), []); /* the same move twice is one move */
  same(A.problems({ ...evenOnes, start: null }), [{ kind: 'no-start' }]);
});

test('an arrow whose letter is not chosen yet is a problem, and changes nothing else', () => {
  const loose = [undefined, null, 0, {}], drop = m => ({ ...m, moves: m.moves.filter(t => typeof t[1] === 'string') });
  const m = freeze({ alphabet: ['a', 'b'], states: ['q0', 'q1'], start: 'q0', finals: ['q1'], moves: [['q0', null, 'q1'], ['q0', 'a', 'q1']] });
  same(A.problems(m), [{ kind: 'unknown-symbol', state: 'q0' }, ...A.problems(drop(m))]);
  same([A.accepts(m, 'a'), A.accepts(m, ''), A.run(m, 'a').map(s => s.at)], [true, false, [['q0'], ['q1']]]); /* it is not an ε move */
  same(A.paths(m, 'a'), [{ moves: [1], end: 'q1', left: '', ok: true }]); /* places in m.moves still count it */
  const full = { ...evenOnes, moves: [...evenOnes.moves, ['q1', null, 'q0']] };
  same(A.problems(full), [{ kind: 'unknown-symbol', state: 'q1' }]); assert.ok(!A.isDeterministic(full));
  const calls = { ...A, relabel: m => A.relabel(m, { a: 'b' }), product: m => A.product(m, no11, 'xor'), differ: m => A.differ(m, no11), union: m => A.union(no11, m), concat: m => A.concat(m, no11), complement: m => A.canonical(A.complement(m)) };
  const args = { accepts: 'ab', run: 'ab', loop: 'abab', words: 9, counts: 5 };
  for (let i = 0; i < 12; i++) {
    const clean = random(i % 2 ? .15 : 0), k = clean.states.length, more = freeze({ ...clean, moves: [...clean.moves, ...loose.map((u, j) => ['q' + j % k, u, pick(clean.states)])] });
    for (const [name, f] of Object.entries(calls)) if (!['problems', 'isDeterministic', 'paths'].includes(name)) same(f(more, args[name]), f(clean, args[name]), `${name}: ${json(more)}`);
    same(A.paths(more, 'ab'), A.paths(clean, 'ab')); same(A.problems(more).filter(p => p.kind !== 'unknown-symbol' || p.symbol !== undefined), A.problems(clean));
  }
});

test('complement swaps the finals, and first completes or determinizes when it has to', () => {
  same(A.complement(no11), { ...no11, finals: ['C'] }); /* the two machines of page 9 */
  const part = machine('ab', 'q0 q1', 'q1', 'q0-a-q1'), full = A.complete(part);
  same(full.states, ['q0', 'q1', '∅']); assert.ok(A.isDeterministic(full)); same(A.complete(full), full);
  same(A.complement(part).finals, ['q0', '∅']);
  same(A.complete(machine('a', 'q0 ∅', '', '∅-a-q0')).states, ['q0', '∅', '∅′']);
  assert.ok(A.isAll(A.complement({ ...no11, start: null })));
});

test('every construction does what its definition says, on random and on broken machines', () => {
  const all = upTo(['a', 'b'], 5), check = (m, has, what) => { for (const w of all) assert.equal(A.accepts(m, w), has(w), `${what} on '${w}': ${json(m)}`); };
  for (let i = 0; i < 36; i++) {
    const a = random(i % 3 ? 0 : .15), b = random(i % 4 ? 0 : .15), L = new Set(all.filter(w => defined(a, w))), M = new Set(all.filter(w => defined(b, w)));
    const x = w => L.has(w), y = w => M.has(w), cuts = w => list(w.length + 1).map(n => [w.slice(0, n), w.slice(n)]);
    const star = w => w === '' || cuts(w).some(([u, v]) => u && x(u) && star(v));
    check(a, x, 'accepts'); check(A.split(a), x, 'split'); check(A.complete(a), x, 'complete');
    for (const f of ['determinize', 'minimize', 'canonical']) { const d = A[f](a); same(A.problems(d), []); check(d, x, f); }
    for (const w of all) assert.equal(A.paths(a, w, 3).some(p => p.ok), x(w), `paths on '${w}': ${json(a)}`);
    /* Past 31 states sets are kept in another way. States that nothing leads to must change nothing. */
    const crowd = { ...a, states: [...a.states, ...list(40).map(i => 'u' + i)] };
    assert.equal(json(A.determinize(crowd)), json(A.determinize(a))); assert.equal(json(A.minimize(crowd)), json(A.minimize(a)));
    check(A.complement(a), w => !x(w), 'complement');
    for (const [how, has] of [['and', w => x(w) && y(w)], ['or', w => x(w) || y(w)], ['minus', w => x(w) && !y(w)], ['xor', w => x(w) !== y(w)]]) check(A.product(a, b, how), has, how);
    check(A.union(a, b), w => x(w) || y(w), 'union'); check(A.concat(a, b), w => cuts(w).some(([u, v]) => x(u) && y(v)), 'concat');
    check(A.star(a), star, 'star'); check(A.reversal(a), w => x(reverse(w)), 'reversal');
    check(A.relabel(a, { a: 'b', b: 'a' }), w => x(w.replace(/./g, s => s === 'a' ? 'b' : 'a')), 'relabel');
    /* the questions */
    const yes = [...L], some = A.words(a, 8), d = A.differ(a, b), w = all.find(w => x(w) !== y(w));
    same(some.filter(w => w.length < 6), yes.slice(0, 8)); same(A.counts(a, 5), list(6).map(n => yes.filter(w => w.length === n).length));
    assert.equal(A.shortest(a), some[0] ?? null); assert.equal(A.isEmpty(a), !some.length); if (some.length < 8) assert.ok(A.isFinite(a));
    if (w === undefined) assert.ok(d === null || d.word.length > 5); else same(d, { word: w, a: x(w), b: y(w) });
    assert.equal(A.differ(a, A.reversal(A.reversal(a))), null);
    /* the pumping lemma: a run that goes round once can go round as often as it likes */
    for (const w of yes) { const l = A.loop(a, w); if (l) { assert.equal(l.x + l.y + l.z, w); assert.ok(l.y); for (const n of [0, 2, 3]) assert.ok(defined(a, l.x + l.y.repeat(n) + l.z)); } }
  }
});

test('other symbols: some become one, some vanish, some grow', () => {
  same(A.words(A.relabel(no11, { 0: '', 1: 'a' }), 3), ['', 'a', 'aa']); same(A.relabel(no11, { 0: '', 1: 'a' }).alphabet, ['a']);
  same(A.words(A.relabel(evenOnes, { 1: 'ab' }), 4), ['', '0', '00', '000']); assert.ok(A.accepts(A.relabel(evenOnes, { 1: 'ab' }), '0ab0ab'));
});

test('names stay apart and new ones are free', () => {
  const m = machine('a', 's q0', 'q0', 's-a-q0'), u = A.union(m, m);
  same(u.states, ['s′′', 's', 'q0', 's′', 'q0′']); assert.equal(u.start, 's′′'); same(A.words(u, 5), ['a']);
  same(A.concat(m, m).states, ['s', 'q0', 's′', 'q0′']); same(A.words(A.concat(m, m), 5), ['aa']);
  same(A.reversal(m), { ...m, start: 'q0', finals: ['s'], moves: [['q0', 'a', 's']] }); /* one final: only turned round */
  same(A.reversal(no11).moves.slice(0, 2), [['s', '', 'A'], ['s', '', 'B']]);
  same(A.product(evenOnes, no11, 'and').states, ['q0,A', 'q1,B', 'q1,A', 'q0,C', 'q0,B', 'q1,C']);
});

test('the smallest machine: right size, says who does the same job, and equal languages give equal JSON', () => {
  const endsInA = fromEnd(1), beforeB = machine('ab', 'q0 q1 q2', 'q0 q1', 'q0-b-q1 q0-a-q2 q1-b-q1 q1-a-q0 q2-a-q2 q2-b-q2');
  const nine = A.minimize(endsInA), ten = A.minimize(beforeB); /* Quiz 9 and 10 */
  same([nine.states.length, nine.moves.length], [2, 4]); same([ten.states.length, ten.finals.length], [3, 2]);
  const wide = machine('01', 'q0 q1 q2 q3 q9', 'q0 q2', 'q0-0-q2 q0-1-q1 q1-0-q3 q1-1-q0 q2-0-q0 q2-1-q3 q3-0-q1 q3-1-q2 q9-0-q9 q9-1-q0');
  const least = A.minimize(wide); same(least.sets, { q0: ['q0', 'q2'], q1: ['q1', 'q3'] }); assert.equal(A.differ(least, evenOnes), null);
  same(A.canonical(wide), { alphabet: ['0', '1'], states: ['q0', 'q1'], start: 'q0', finals: ['q0'], moves: evenOnes.moves });
  assert.equal(json(A.canonical({ ...wide, alphabet: ['1', '0'] })), json(A.canonical(evenOnes)));
  /* one symbol and cycles of 3, 5 and 7: 105 states, and none can go */
  const wheel = n => machine('a', list(n).map(i => 'c' + i).join(' '), 'c0', list(n).map(i => `c${i}-a-c${(i + 1) % n}`).join(' '));
  const wheels = A.canonical(A.union(wheel(3), A.union(wheel(5), wheel(7))));
  assert.equal(wheels.states.length, 105); same(wheels.states, list(105).map(i => 'q' + i));
  same(wheels.finals, list(105).filter(i => !(i % 3 && i % 5 && i % 7)).map(i => 'q' + i));
});

test('minimizing agrees with the textbook way on machines of 10 to 60 states', () => {
  /* Put the states it can reach in classes, and split them until nothing splits. */
  const classes = m => {
    const go = new Map(m.moves.map(([p, s, q]) => [p + s, q])), met = new Set([m.start]);
    for (const q of met) for (const s of m.alphabet) met.add(go.get(q + s));
    for (let kind = new Map([...met].map(q => [q, m.finals.includes(q)])), n = 0; ;) {
      const keys = [...met].map(q => [q, ...m.alphabet.map(s => go.get(q + s))].map(r => kind.get(r)).join()), all = [...new Set(keys)];
      if (all.length === n) return n;
      n = all.length; kind = new Map([...met].map((q, i) => [q, all.indexOf(keys[i])]));
    }
  };
  seed = 30; /* with this one, a comparison that forgets the last symbol gets one of them wrong, which is very rare */
  for (let i = 0; i < 40; i++) {
    const states = list(10 + int(50)).map(i => 'q' + i), m = freeze({ alphabet: ['a', 'b'], states, start: 'q0', finals: states.filter(() => rnd() < .1), moves: states.flatMap(q => [[q, 'a', pick(states)], [q, 'b', pick(states)]]) });
    const small = A.minimize(m);
    assert.equal(small.states.length, classes(m)); assert.equal(A.differ(small, m), null);
  }
});

test('questions about the language', () => {
  const none = machine('ab', 'q0 q1', 'q1', 'q0-a-q0'), few = machine('ab', 'q0 q1 q2 q3', 'q2', 'q0-a-q1 q1--q2 q0-ab-q2 q3-a-q3 q2-b-q3');
  same([A.shortest(none), A.isEmpty(none), A.isFinite(none), A.words(none, 5)], [null, true, true, []]);
  same([A.words(few, 9), A.isFinite(few), A.isEmpty(few)], [['a', 'ab'], true, false]); /* its only loop leads nowhere */
  same([A.isFinite(no11), A.isAll(no11), A.isAll(A.union(no11, A.complement(no11)))], [false, false, true]);
  same(A.counts(no11, 9), [1, 2, 3, 5, 8, 13, 21, 34, 55, 89]); /* Fibonacci lives here */
  same(A.words(machine('a', 'q0', 'q0', 'q0-aaaaaaaaaaaa-q0'), 4).map(w => w.length), [0, 12, 24, 36]);
  assert.equal(A.words(evenOnes, 1000).length, 1000); same(A.words(evenOnes, 0), []);
  same([A.isAll({ ...evenOnes, states: [], finals: [], moves: [] }), A.determinize({ ...evenOnes, states: [], finals: [], moves: [] }).states], [false, ['∅']]);
});

test('words gives up on too many letters, and never on the first word', () => {
  const a = machine('a', 'q', 'q', 'q-a-q'), t = performance.now();
  same(A.words(a, 447), list(447).map(i => 'a'.repeat(i)));
  for (const n of [448, 5000, Infinity]) assert.ok(A.words(a, n) === null);
  same([A.words(a, 4, { limit: 6 }), A.words(a, 4, { limit: 5 }), A.words(a, 1, { limit: 0 })], [['', 'a', 'aa', 'aaa'], null, ['']]);
  same(A.words(machine('ab', 'p q', 'q', 'p-ab-q p-b-q'), Infinity), ['b', 'ab']); /* all of a finite language */
  assert.equal(A.shortest(freeze({ ...a, states: ['q', 'f'], finals: ['f'], moves: [['q', 'a'.repeat(1200), 'f'], ['f', 'a', 'f']] })).length, 1200);
  assert.ok(performance.now() - t < 500);
});

test('differ finds the first word of all, also when it is long or when the alphabets differ', () => {
  same(A.differ(evenOnes, no11), { word: '1', a: false, b: true }); same(A.differ(no11, evenOnes), { word: '1', a: true, b: false });
  const every = n => machine('a', list(n).map(i => 'c' + i).join(' '), 'c0', list(n).map(i => `c${i}-a-c${(i + 1) % n}`).join(' '));
  same(A.differ(every(11), A.product(every(11), A.complement(every(12)), 'or')), { word: 'a', a: false, b: true });
  same(A.differ(every(12), A.product(every(12), every(11), 'and')), { word: 'a'.repeat(12), a: true, b: false });
  const onlyA = machine('a', 'q', 'q', 'q-a-q'), both = machine('ab', 'q', 'q', 'q-a-q q-b-q');
  same(A.differ(onlyA, both), { word: 'b', a: false, b: true }); assert.equal(A.differ(onlyA, { ...onlyA, alphabet: ['a', 'b'] }), null);
});

test('the loop is the first one, inside the first n symbols', () => {
  same(A.loop(no11, '0101'), { x: '', y: '0', z: '101', state: 'A' }); same(A.loop(no11, '1010'), { x: '', y: '10', z: '10', state: 'A' });
  assert.equal(A.loop(no11, '1'), null); assert.equal(A.loop(no11, ''), null);
  same(A.loop(no11, '110'), { x: '11', y: '0', z: '', state: 'C' }); /* a deterministic run may also fail */
  for (const w of upTo(['0', '1'], 6)) if (w.length > 2) { const l = A.loop(no11, w); assert.ok((l.x + l.y).length <= 3); }
  same(A.loop(quick, '01101'), { x: '', y: '011', z: '01', state: 'q0' }); assert.equal(A.loop(quick, '0110'), null);
});

test('too many sets: it says so, finds what it can, and does more when told to', () => {
  const m = fromEnd(13), n = freeze({ ...m, finals: [...m.finals, 'q0'] });
  /* Only yes or no goes to assert. When it fails it draws a diff, and for a machine of 8192 states that takes many GB. */
  for (const f of ['determinize', 'minimize', 'canonical', 'complement']) assert.ok(A[f](m) === null, f);
  assert.ok(A.product(m, m, 'and') === null); same([A.isAll(n), A.counts(m, 20)], [null, null]); assert.equal(A.isAll(n, { limit: 20000 }), true);
  same(A.differ(m, m), { word: null, a: null, b: null }); same(A.differ(m, fromEnd(3)), { word: 'aaa', a: false, b: true });
  assert.equal(A.minimize(m, { limit: 20000 }).states.length, 2 ** 13); assert.equal(A.differ(m, m, { limit: 20000 }), null);
  same([A.shortest(m), A.words(m, 2).length, A.isFinite(m), A.isEmpty(m), A.accepts(m, 'b' + 'a'.repeat(12))], ['a'.repeat(13), 2, false, false, false]);
});

test('nothing takes long, not even with the most sets 12 states can have', () => {
  /* Meyer and Fischer: all 4096 sets are reached and all are needed. The best of a few tries, and thirty times what it really takes: ours run many things at once, and a test that is red for that tells nothing
     (quick() of theory-player.test.js). */
  const quick = (what, f, ms, tries = 8) => { let best = Infinity; for (let i = 0; i < tries && best >= ms; i++) { const t = performance.now(); f(); best = Math.min(best, performance.now() - t); } assert.ok(best < ms, `${what} took ${best.toFixed(1)} ms`); };
  const m = machine('ab', list(12).map(i => 'q' + i).join(' '), 'q0', list(12).map(i => `q${i}-a-q${(i + 1) % 12}` + (i ? ` q${i}-b-q${i} q${i}-b-q0` : '')).join(' '));
  assert.equal(A.canonical(m).states.length, 4096);
  const calls = { ...A, product: m => A.product(m, m, 'xor'), relabel: m => A.relabel(m, { a: 'b' }), union: m => A.union(m, m), concat: m => A.concat(m, m), differ: m => A.differ(m, m) };
  const args = { accepts: 'abbabaababbaba', run: 'abbabaababbaba', paths: 'abbabaababbaba', loop: 'abbabaababbaba', words: 20, counts: 14 };
  for (const [name, f] of Object.entries(calls)) quick(name, () => f(m, args[name]), 150);
  /* The limit for every click: it gives up on this one at once, and still does a machine of 512 sets. */
  for (const f of ['determinize', 'minimize', 'canonical', 'complement']) { quick(`${f}, before it gave up,`, () => assert.ok(A[f](m, { limit: 512 }) === null, f), 15); assert.equal(A[f](fromEnd(9), { limit: 512 })?.states.length, 512, f); }
});
