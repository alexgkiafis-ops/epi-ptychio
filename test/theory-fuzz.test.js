import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../src/theory/automata.js';
import * as G from '../src/theory/grammar.js';
import * as F from '../src/theory/proofs.js';
import * as M from '../src/theory/pumping.js';
import * as P from '../src/theory/pushdown.js';
import * as R from '../src/theory/regex.js';
import * as S from '../src/theory/sets.js';
import * as T from '../src/theory/turing.js';

/* The modules of src/theory against each other and against slow, simple versions written here from the definitions of the slides.
   A fixed seed, so a failure repeats. The message has the input, cut short: the diff that assert.deepEqual makes can take GBs. */
const ab = ['a', 'b'], text = JSON.stringify, cut = x => String(text(x)).slice(0, 400);
const same = (got, want, about = '') => assert.ok(text(got) === text(want), `${about.slice(0, 1500)}\ngot  ${cut(got)}\nwant ${cut(want)}`);
const freeze = o => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
let seed = 2512;
const rnd = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647; };
const int = n => Math.floor(rnd() * n), pick = l => l[int(l.length)], list = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const upTo = n => { const all = ['']; for (let i = 0; all[i].length < n; i++) all.push(...ab.map(a => all[i] + a)); return all; };
const words = upTo(6), glue = (X, Y, n = 6) => new Set([...X].flatMap(x => [...Y].filter(y => x.length + y.length <= n).map(y => x + y)));
const star = X => { let all = new Set(['']); for (let n = 0; n !== all.size;) { n = all.size; all = new Set([...all, ...glue(all, X)]); } return all; };
const sorted = has => words.filter(w => has.has(w));

/* (s, w) ⊢* (q, ε) with q ∈ F, over pairs of a state and a place in the word. */
function runs(m, w) {
  const seen = new Set(), todo = [[m.start, 0]];
  for (const [q, i] of todo) {
    if (i === w.length && m.finals.includes(q)) return true;
    for (const [p, u, r] of m.moves) if (p === q && w.startsWith(u, i) && !seen.has(r + i + u)) { seen.add(r + i + u); todo.push([r, i + u.length]); }
  }
  return false;
}
const L = m => new Set(words.filter(w => runs(m, w)));

/* L(α), rule by rule. */
const value = ([kind, ...t]) => kind === 'none' ? new Set() : kind === 'eps' ? new Set(['']) : kind === 'sym' ? new Set(t)
  : kind === 'or' ? new Set(t.flatMap(x => [...value(x)])) : kind === 'cat' ? t.map(value).reduce((X, Y) => glue(X, Y), new Set([''])) : star(value(t[0]));

/* The words of each variable, from shorter derivations to longer ones until nothing is new. */
function made(g, n = 6) {
  const of = new Map(g.rules.map(([v]) => [v, new Set()])), isVar = s => of.has(s) || /^[A-Z]/.test(s);
  for (let grew = true; grew;) {
    grew = false;
    for (const [v, body] of g.rules) for (const w of body.reduce((X, s) => glue(X, isVar(s) ? of.get(s) ?? [] : [s], n), new Set(['']))) if (!of.get(v).has(w)) { of.get(v).add(w); grew = true; }
  }
  return of.get(g.start) ?? new Set();
}

const machine = () => {
  const states = list(1 + int(4), i => 'q' + i), labels = pick([ab, [...ab, ''], [...ab, '', 'ab', 'ba']]);
  return freeze({ alphabet: ab, states, start: 'q0', finals: states.filter(() => rnd() < .4), moves: rnd() < .4 ? states.flatMap(q => ab.map(a => [q, a, pick(states)])) : list(int(9), () => [pick(states), pick(labels), pick(states)]) });
};
const tree = deep => freeze(deep < 1 || rnd() < .2 ? pick([['sym', 'a'], ['sym', 'b'], ['sym', 'a'], ['sym', 'b'], ['eps'], ['none']]) : rnd() < .3 ? ['star', tree(deep - 1)] : [pick(['or', 'cat']), ...list(1 + int(3), () => tree(deep - 1))]);
const grammar = regular => {
  const V = pick([['S'], ['S', 'A'], ['S', 'A_1', 'B']]);
  const body = () => regular ? [...list(int(3), () => pick(ab)), ...rnd() < .5 ? [pick(V)] : []] : list(pick([0, 1, 1, 2, 2, 3]), () => pick([pick(ab), pick(V)]));
  return freeze({ start: 'S', rules: [...V, ...list(int(5), () => pick(V))].map(v => [v, body()]) });
};

test('machine → deterministic → smallest → expression → text → machine', () => {
  for (let k = 0; k < 12; k++) {
    const m = machine(), all = sorted(L(m)), about = text(m), small = A.minimize(m), form = text(A.canonical(m));
    for (const x of [A.split(m), A.determinize(m), A.complete(m), small]) same(sorted(L(x)), all, about);
    assert.ok(A.isDeterministic(small), about);
    // as many states as there are beginnings that some ending tells apart. Three letters each are enough for up to 4 states
    if (A.isDeterministic(m)) assert.equal(small.states.length, new Set(upTo(3).map(u => text(upTo(3).map(z => runs(m, u + z))))).size, about);
    same(words.filter(w => A.accepts(m, w)), all, about);
    same(A.words(m, 9).filter(w => w.length <= 6), all.slice(0, 9), about);
    same(A.counts(m, 6), list(7, i => all.filter(w => w.length === i).length), about);
    const back = R.parse(R.print(R.fromMachine(m)), ab);
    same(sorted(value(back)), all, about);
    assert.equal(text(A.canonical(R.toNFA(back, ab))), form, about);
  }
});

test('every operation of machines does to words what it says', () => {
  for (let k = 0; k < 8; k++) {
    const m = machine(), o = machine(), X = L(m), Y = L(o), about = text([m, o]), is = (x, want) => same(sorted(L(x)), words.filter(want), about);
    is(A.complement(m), w => !X.has(w));
    is(A.product(m, o, 'and'), w => X.has(w) && Y.has(w));
    is(A.product(m, o, 'minus'), w => X.has(w) && !Y.has(w));
    is(A.product(m, o, 'xor'), w => X.has(w) !== Y.has(w));
    is(A.union(m, o), w => X.has(w) || Y.has(w));
    const both = glue(X, Y), many = star(X);
    is(A.concat(m, o), w => both.has(w));
    is(A.star(m), w => many.has(w));
    is(A.reversal(m), w => X.has([...w].reverse().join('')));
    const d = A.differ(m, o), first = words.find(w => X.has(w) !== Y.has(w));
    if (first !== undefined) same(d, { word: first, a: X.has(first), b: Y.has(first) }, about);
    else assert.ok(d === null || d.word.length > 6 && runs(m, d.word) === d.a && runs(o, d.word) === d.b && d.a !== d.b, about);
    assert.equal(d === null, text(A.canonical(m)) === text(A.canonical(o)), about);
  }
});

test('an expression means the same as a tree, as text and as a machine', () => {
  for (let k = 0; k < 50; k++) {
    const t = tree(3), all = sorted(value(t)), about = text(t);
    same(sorted(value(R.parse(R.print(t), ab))), all, about);
    same(sorted(L(R.toNFA(t, ab))), all, about);
    same(words.filter(w => R.accepts(t, w)), all, about);
    if (k % 5 === 0) same(sorted(value(R.simplify(t))), all, about);
  }
});

test('a grammar makes the words its rules make', () => {
  for (let k = 0; k < 14; k++) {
    const g = grammar(), h = grammar(), m = machine(), X = made(g), Y = made(h), all = sorted(X), about = text([g, h, m]);
    same(G.words(g, 6), all, about);
    same(words.filter(w => G.accepts(g, w)), all, about);
    same(sorted(made(G.parse(G.print(g)))), all, about);
    same(sorted(made(G.intersect(g, m), 5)).filter(w => w.length < 6), all.filter(w => w.length < 6 && runs(m, w)), about);
    same(sorted(made(G.concat(g, h), 5)), sorted(glue(X, Y, 5)), about);
    const first = words.find(w => X.has(w) !== Y.has(w));
    same(G.differ(g, h, 6, { alphabet: ab }), first === undefined ? null : { word: first, a: X.has(first), b: Y.has(first) }, about);
    const steps = all.length ? G.derivation(g, all.at(-1)) : [];
    for (let i = 1; i < steps.length; i++) same(G.step(g, steps[i - 1].form, steps[i - 1].at, steps[i - 1].rule), steps[i].form, about);
    if (all.length) assert.equal(steps.at(-1).form.join(''), all.at(-1), about);
  }
});

test('a grammar and its stack machine agree, and the trace is a legal run', () => {
  for (let k = 0; k < 15; k++) {
    const g = grammar(), X = made(g, 5), p = P.fromGrammar(g), about = text(g), w = pick(sorted(X).concat('ab'));
    same(words.filter(w => w.length < 6 && P.accepts(p, w)), sorted(X), about);
    const { ok, trace } = P.run(p, w);
    assert.equal(ok, X.has(w), about + w);
    for (let i = 1; i < trace.length; i++) {
      const before = trace[i - 1], now = trace[i], [from, u, off, to, on] = p.moves[now.move];
      same([before.state, before.left, before.stack], [from, u + now.left, off + before.stack.slice(off.length)], about + w);
      same([now.state, now.stack], [to, on + before.stack.slice(off.length)], about + w);
    }
    const end = trace.at(-1);
    if (ok) assert.ok(!end.left && !end.stack && p.finals.includes(end.state), about + w);
  }
});

test('regular grammars and machines are two ways to write the same thing', () => {
  for (let k = 0; k < 20; k++) {
    const g = grammar(true), m = machine(), n = G.toNFA(g), f = G.fromDFA(m);
    assert.ok(G.isRegularGrammar(g) && G.isRegularGrammar(f), text([g, m]));
    same(sorted(L(n)), sorted(made(g)), text(g));
    same(sorted(made(f)), sorted(L(m)), text(m));
    assert.equal(A.differ(G.toNFA(f), m), null, text(m));
    assert.equal(G.differ(g, n), null, text(g));
  }
});

/* The fewest rules that make w, over pairs of places in it. Infinity when nothing does. */
function fewest(g, w) {
  const best = {}, isVar = s => /^[A-Z]/.test(s), cost = (s, i, j) => isVar(s) ? best[[s, i, j]] ?? Infinity : j === i + 1 && w[i] === s ? 0 : Infinity;
  for (let grew = true; grew;) {
    grew = false;
    for (const [v, body] of g.rules) for (let i = 0; i <= w.length; i++) {
      let ends = list(w.length + 1, j => j === i ? 1 : Infinity);
      for (const s of body) ends = ends.map((_, j) => Math.min(...ends.slice(0, j + 1).map((n, k) => n + cost(s, k, j))));
      ends.forEach((n, j) => { if (n < cost(v, i, j)) { best[[v, i, j]] = n; grew = true; } });
    }
  }
  return cost(g.start, 0, w.length);
}

test('a syntax tree is legal, makes the word and has the fewest rules', () => {
  const leaves = (g, t) => {
    if (!t.children) return t.symbol;
    same([t.symbol, t.children.map(c => c.symbol)], [g.rules[t.rule][0], g.rules[t.rule][1].length ? g.rules[t.rule][1] : ['']], text(g));
    return t.children.map(c => leaves(g, c)).join('');
  };
  for (let k = 0; k < 70; k++) {
    const g = grammar(), w = pick(words.slice(0, 31)), n = fewest(g, w), about = text([g, w]);
    same(G.derivation(g, w)?.length ?? null, n < Infinity ? n + 1 : null, about);
    for (const t of [G.tree(g, w), ...G.twoTrees(g, w) ?? []]) if (t) same(leaves(g, t), w, about);
  }
});

/* (s, w, ε) ⊢* (q, ε, ε) with q ∈ F, for stacks of up to 9. */
function stacks(p, w) {
  const seen = new Set(), todo = [[p.start, 0, '']];
  for (const [q, i, s] of todo) {
    if (i === w.length && !s && p.finals.includes(q)) return true;
    for (const [from, u, off, to, on] of p.moves) if (from === q && w.startsWith(u, i) && s.startsWith(off)) {
      const next = [to, i + u.length, on + s.slice(off.length)];
      if (next[2].length < 10 && !seen.has(text(next))) { seen.add(text(next)); todo.push(next); }
    }
  }
  return false;
}

test('any stack machine accepts what its runs accept', () => {
  for (let k = 0; k < 25; k++) {
    const states = list(1 + int(3), i => 'q' + i), part = () => pick(['', '', 'x', 'y', 'xy']);
    const p = freeze({ alphabet: ab, stack: ['x', 'y'], states, start: 'q0', finals: states.filter(() => rnd() < .5), moves: list(1 + int(7), () => [pick(states), pick(['a', 'b', '', 'ab']), part(), pick(states), part()]) });
    const all = words.slice(0, 31).filter(w => stacks(p, w));
    same(words.slice(0, 31).filter(w => P.accepts(p, w)), all, text(p));
    same(P.words(p, 4), all, text(p));
    same(P.differ(p, w => stacks(p, w), 4), null, text(p));
  }
});

test('a diagram of simple machines does to the tape what its parts say', () => {
  for (let k = 0; k < 150; k++) {
    const parts = () => list(1 + int(4), () => pick(['R', 'L', 'a', 'b', '⊔', 'R_⊔', 'L_⊔', 'R_a', 'R_≠⊔'])), [one, two] = [parts(), parts()], on = pick(['a', 'b', '⊔']);
    const word = pick(words), tape = [...'▷⊔' + word], about = `${one.join('')} —${on}→ ${two.join('')} on ${word}`;
    let head = 1, fuel = 60;
    const at = () => tape[head] ??= '⊔', go = d => { fuel--; head += at() === '▷' ? 1 : d; };
    const act = part => {
      if (part === 'R' || part === 'L') return go(part === 'R' ? 1 : -1);
      if (!part[1]) return at() === '▷' ? go(1) : tape[head] = part;
      do go(part[0] === 'R' ? 1 : -1); while (fuel > 0 && (part[2] === '≠' ? at() === part[3] : at() !== part[2]));
    };
    one.forEach(act);
    if (at() === on) two.forEach(act); else if (at() === '▷') go(1);
    const end = T.run(T.build(`${one.join('')} —${on}→ ${two.join('')}`), word);
    if (fuel <= 0) { assert.notEqual(end.end, 'halted', about); continue; }
    at();
    same([end.end, end.head, end.tape.replace(/⊔+$/, '')], ['halted', head, tape.join('').replace(/⊔+$/, '')], about);
  }
});

test('word equations have the solutions one finds by trying', () => {
  const put = (side, X) => side.replace(/X('?)/g, (_, back) => back ? [...X].reverse().join('') : X);
  for (let k = 0; k < 60; k++) {
    const side = () => list(1 + int(4), () => pick(['a', 'b', 'X', "X'"])).join(''), l = side() + 'X', r = side(), all = words.filter(X => put(l, X) === put(r, X)), about = l + ' = ' + r;
    const found = S.solve(l, r, ab, 6), sure = S.finitelyMany(l, r, ab);
    if (!found.cut) same(found.map(v => v.X), all, about);
    assert.ok(sure && (sure.verdict !== 'none' || !all.length), about);
    if (sure.verdict === 'finite') same(sure.solutions.map(v => v.X).filter(X => X.length <= 6), all, about);
    if (sure.verdict === 'infinite') for (let n = 0; n < 4; n++) { const { X } = S.grow(sure.family, n); same(put(l, X), put(r, X), about); }
  }
});

test('machines with different alphabets, and few copies shown', () => {
  const abc = ['a', 'b', 'c'], upTo3 = ['', ...abc, ...abc.flatMap(x => abc.map(y => x + y)), ...abc.flatMap(x => abc.flatMap(y => abc.map(z => x + y + z)))];
  const over = alphabet => { const states = list(1 + int(3), i => 'q' + i); return freeze({ alphabet, states, start: 'q0', finals: states.filter(() => rnd() < .5), moves: list(int(8), () => [pick(states), pick([...alphabet, '']), pick(states)]) }); };
  for (let k = 0; k < 25; k++) {
    const m = over(pick([['a', 'b'], ['b']])), o = over(pick([['b', 'c'], ['c', 'a']])), about = text([m, o]), is = (x, want) => same(upTo3.filter(w => runs(x, w)), upTo3.filter(want), about);
    is(A.product(m, o, 'or'), w => runs(m, w) || runs(o, w));
    is(A.product(m, o, 'minus'), w => runs(m, w) && !runs(o, w));
    is(A.union(m, o), w => runs(m, w) || runs(o, w));
    for (const w of upTo3) { const few = A.paths(m, w, 2); assert.ok(few.length <= 2 && few.some(x => x.ok) === runs(m, w), about + w); }
  }
});

test('names that collide with each other, or with what JS has for itself, change nothing', () => {
  const pools = [['p,q', 'p', 'q', 'q,p'], ['{p,q}', 'p', 'q', '∅'], ['constructor', '__proto__', 'toString'], ['s', 's′', 'p1', 'p2'], ['S1', 'S_1', 's1'], ['1', '2', '10', '']];
  for (let k = 0; k < 14; k++) {
    const make = () => { const states = pick(pools); return freeze({ alphabet: ab, states, start: pick(states), finals: states.filter(() => rnd() < .4), moves: list(1 + int(8), () => [pick(states), pick([...ab, '', 'ab']), pick(states)]) }); };
    const m = make(), o = make(), X = L(m), Y = L(o), about = text([m, o]), is = (x, want) => { same(sorted(L(x)), words.filter(want), about); assert.equal(new Set(x.states).size, x.states.length, about); };
    is(A.determinize(m), w => X.has(w));
    is(A.minimize(m), w => X.has(w));
    is(A.product(m, o, 'xor'), w => X.has(w) !== Y.has(w));
    is(A.union(m, o), w => X.has(w) || Y.has(w));
    is(A.reversal(m), w => X.has([...w].reverse().join('')));
    const g = G.fromDFA(m);
    same(G.words(g, 6, { alphabet: ab }), sorted(X), about);
    if (g.rules.length) same(G.words(G.parse(G.print(g), ab), 6, { alphabet: ab }), sorted(X), about);
  }
});

test('the loop of a deterministic machine is the first one, and other symbols give the images of the words', () => {
  for (let k = 0; k < 40; k++) {
    const states = list(1 + int(4), i => 'q' + i), m = freeze({ alphabet: ab, states, start: 'q0', finals: states.filter(() => rnd() < .5), moves: states.flatMap(q => ab.map(a => [q, a, pick(states)])) }), w = pick(words);
    const seen = ['q0'];
    let want = null;
    for (let i = 0; i < w.length && !want; i++) {
      const q = m.moves.find(([p, a]) => p === seen[i] && a === w[i])[2], first = seen.indexOf(q);
      if (first >= 0) want = { x: w.slice(0, first), y: w.slice(first, i + 1), z: w.slice(i + 1), state: q };
      seen.push(q);
    }
    same(A.loop(m, w), want, text([m, w]));
    const to = { a: pick(['a', 'b', 'ab']), b: pick(['a', 'ba']) }, image = new Set([...L(m)].map(w => [...w].map(a => to[a]).join('')));
    same(sorted(L(A.relabel(m, to))), sorted(image), text([m, to]));
  }
});

test('the perfect opponent of the pumping duel, against every cut', () => {
  for (let k = 0; k < 40; k++) {
    const X = new Set(words.filter(() => rnd() < .7)), has = w => X.has(w), w = pick(words.slice(1, 63)), p = 1 + int(w.length), n = w.length, all = [];
    for (let i = 0; i < p; i++) for (let j = i + 1; j <= p; j++) all.push([w.slice(0, i), w.slice(i, j), w.slice(j)]);
    const out = ([x, y, z]) => { for (let i = 0; i < 12; i++) if (!has(x + y.repeat(i) + z)) return i; return Infinity; }, about = text([w, p, [...X]]);
    same(M.regular.splits(w, p).map(s => [s.x, s.y, s.z].join()).sort(), all.map(s => s.join()).sort(), about);
    assert.equal(M.regular.beats(has, w, p, 11), has(w) && all.every(s => out(s) < Infinity), about);
    const cut = M.regular.opponent(has, w, p, 11);
    if (!has(w)) assert.ok(cut === null, about); else assert.equal(out([cut.x, cut.y, cut.z]), Math.max(...all.map(out)), about);
    if (n < 4) for (const { u, v, x, y, z } of M.contextFree.splits(w, n - 1)) assert.ok(u + v + x + y + z === w && v + y, about);
  }
});

test('the orders of a proof, by trying all of them', () => {
  for (let k = 0; k < 40; k++) {
    const ids = ['constructor', '__proto__', 'a', 'b', 'c'].slice(0, 2 + int(4)), needs = Object.fromEntries(ids.map((id, i) => ['.' + id, ids.filter((_, j) => j !== i && (j < i || rnd() < .05) && rnd() < .4)]));
    const proof = freeze({ claim: 'x', steps: ids.map(id => ({ id, text: 'x', needs: needs['.' + id] })), wrong: [] });
    const free = order => ids.filter(id => !order.includes(id) && needs['.' + id].every(n => order.includes(n))), ways = order => order.length === ids.length ? 1 : free(order).reduce((n, id) => n + ways([...order, id]), 0);
    assert.equal(F.orders(proof), ways([]), text(proof));
    const order = [...ids].sort(() => rnd() - .5), at = order.findIndex((id, i) => !free(order.slice(0, i)).includes(id)), got = F.check(proof, order);
    assert.ok(at < 0 ? got.ok : !got.ok && got.at === at && got.kind === 'early', text([proof, order]));
    same(F.next(proof, order.slice(0, at < 0 ? 1 : at)), free(order.slice(0, at < 0 ? 1 : at)), text([proof, order]));
  }
});

test('equations with two unknowns', () => {
  const short = upTo(3), put = (side, v) => side.replace(/([XY])('?)/g, (_, u, back) => back ? [...v[u]].reverse().join('') : v[u]);
  for (let k = 0; k < 40; k++) {
    const side = u => u + list(1 + int(3), () => pick(['a', 'b', 'X', "Y'"])).join(''), l = side('X'), r = side('Y'), about = l + ' = ' + r, key = v => v.X + ' ' + v.Y;
    const all = short.flatMap(X => short.map(Y => ({ X, Y }))).filter(v => put(l, v) === put(r, v)).map(key).sort(), found = S.solve(l, r, ab, 3), sure = S.finitelyMany(l, r, ab);
    if (!found.cut) same(found.map(key).sort(), all, about);
    if (sure?.verdict === 'none') assert.equal(all.length, 0, about);
    if (sure?.verdict === 'finite') { const known = new Set(sure.solutions.map(key)); assert.ok(all.every(v => known.has(v)), about); }
    if (sure?.verdict === 'infinite') for (let n = 0; n < 4; n++) { const v = S.grow(sure.family, n); same(put(l, v), put(r, v), about); }
  }
});

test('where a machine may be after each letter, and what the states of its deterministic twin stand for', () => {
  for (let k = 0; k < 25; k++) {
    const m = machine(), apart = A.split(m), d = A.determinize(m), w = pick(words), about = text([m, w]);
    A.run(m, w).forEach(({ at, read }, i) => {
      assert.equal(read, w.slice(0, i), about);
      same([...at].sort(), m.states.filter(q => runs({ ...m, finals: [q] }, read)).sort(), about);
    });
    const [q] = A.run(d, w).at(-1).at;
    same([...d.sets[q]].sort(), apart.states.filter(p => runs({ ...apart, finals: [p] }, w)).sort(), about);
  }
});

test('the words of a grammar in another order, and only the first few', () => {
  for (let k = 0; k < 25; k++) {
    const g = grammar(), all = sorted(made(g, 5)).filter(w => w.length < 6), n = 1 + int(8), about = text([g, n]), swap = w => w.replace(/./g, c => c === 'a' ? 'b' : 'a');
    same(G.words(g, 5, { alphabet: ab, limit: n }), all.slice(0, n), about);
    same(G.words(g, 5, { alphabet: ['b', 'a'] }).map(swap), words.filter(w => all.includes(swap(w))), about);
  }
});
