import test from 'node:test';
import assert from 'node:assert/strict';
import { reverse, upTo } from '../src/theory/words.js';
import * as G from '../src/theory/grammar.js';
import * as P from '../src/theory/pushdown.js';

const same = assert.deepEqual, list = n => Array.from({ length: n }, (_, i) => i);
/* Everything handed to the module is frozen, so a function that changes its input fails here. */
const freeze = o => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
/* 's a ε s a' is ((s, a, ε), (s, a)). The first state is the start. */
const machine = (alphabet, stack, states, finals, moves) => freeze({ alphabet: [...alphabet], stack: [...stack], states: [...states], start: states[0], finals: [...finals], moves: moves.map(t => t.split(' ').map(x => x === 'ε' ? '' : x)) });
const grammar = text => freeze({ start: 'S', rules: text.split(' ; ').flatMap(l => { const [a, b] = l.split(' → '); return b.split(' | ').map(r => [a, r === 'ε' ? [] : r.match(/[A-Z]\d*|./g)]); }) });

const MIRROR = machine('01#', '01', 'sf', 'f', ['s 0 ε s 0', 's 1 ε s 1', 's # ε f ε', 'f 0 0 f ε', 'f 1 1 f ε']);
const BRACKETS = machine('[]', '[', 's', 's', ['s [ ε s [', 's ] [ s ε']);

/* The definition of the slides and nothing else, over every pair of points (state, place in the word) between which the stack
   comes back as it was. Moves are cut in single pushes and pops. */
function defined(p, word) {
  const atoms = [], n = word.length + 1, node = new Map(p.states.map((q, i) => [q, i]));
  for (const [a, u, off, b, on] of p.moves) {
    if (!node.has(a) || !node.has(b) || [...u].some(s => !p.alphabet.includes(s)) || [...off + on].some(s => !p.stack.includes(s))) continue;
    const work = [...[...off].map(c => ({ pop: c })), ...[...on].reverse().map(c => ({ push: c }))];
    if (!work.length) work.push({});
    work.reduce((from, w, i) => {
      const to = i === work.length - 1 ? node.get(b) : node.size;
      if (to === node.size) node.set(Symbol(), to);
      atoms.push({ from, u: i ? '' : u, to, ...w });
      return to;
    }, node.get(a));
  }
  const N = node.size * n, edges = atoms.flatMap(t => list(n).filter(i => word.startsWith(t.u, i)).map(i => ({ ...t, from: t.from * n + i, to: t.to * n + i + t.u.length })));
  const back = list(N).map(i => new Set([i])), pops = edges.filter(e => e.pop), pushes = edges.filter(e => e.push), plain = edges.filter(e => !e.pop && !e.push);
  for (let more = true; more;) {
    more = false;
    const join = (from, to) => { for (const x of back[from]) if (!back[to].has(x)) { back[to].add(x); more = true; } };
    for (const e of plain) join(e.from, e.to);
    for (const e of pushes) for (const f of pops) if (f.pop === e.push && back[f.from].has(e.to)) join(e.from, f.to);
  }
  return p.finals.some(f => node.has(f) && back[node.get(f) * n + word.length].has(node.get(p.start) * n));
}

/* Follows a trace move by move, and says whether it ends as an accepted word should. */
function follow(p, word, trace) {
  let c = trace[0];
  same(c, { state: p.start, left: word, stack: '', move: null });
  for (const next of trace.slice(1)) {
    const [a, u, off, b, on] = p.moves[next.move];
    assert.ok(c.state === a && c.left.startsWith(u) && c.stack.startsWith(off));
    same(next, { state: b, left: c.left.slice(u.length), stack: on + c.stack.slice(off.length), move: next.move });
    c = next;
  }
  return c.left === '' && c.stack === '' && p.finals.includes(c.state);
}

/* The fewest moves that accept the word, trying every run with a stack of up to seven. */
function fewest(p, word) {
  const start = [p.start, word, '', 0], seen = new Set(), todo = [start];
  for (const [q, left, stack, n] of todo) {
    if (left === '' && stack === '' && p.finals.includes(q)) return n;
    if (todo.length < 3000) for (const [a, u, off, b, on] of p.moves) if (a === q && left.startsWith(u) && stack.startsWith(off)) {
      const next = [b, left.slice(u.length), on + stack.slice(off.length), n + 1], key = next.slice(0, 3).join();
      if (next[2].length < 8 && !seen.has(key)) { seen.add(key); todo.push(next); }
    }
  }
  return Infinity;
}

let seed = 25;
const rnd = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647; };
const int = n => Math.floor(rnd() * n), pick = l => l[int(l.length)];
function random(messy = 0) {
  const states = ['p', 'q', 'r'].slice(0, 1 + int(3)), alphabet = ['a', 'b'].slice(0, 1 + int(2)), stack = ['X', 'Y'].slice(0, 1 + int(2));
  const some = (from, sizes) => list(pick(sizes)).map(() => rnd() < messy ? '?' : pick(from)).join(''), any = () => rnd() < messy ? '?' : pick(states);
  return freeze({ alphabet, stack, states, start: rnd() < messy ? null : 'p', finals: states.filter(() => rnd() < .5),
    moves: list(2 + int(7)).map(() => [any(), some(alphabet, [0, 0, 1, 1, 1, 2]), some(stack, [0, 0, 1, 1, 2]), any(), some(stack, [0, 0, 1, 1, 2, 3])]) });
}

test('the machines of the slides', () => {
  for (const w of upTo(MIRROR.alphabet, 7)) { const [a, b, ...more] = w.split('#'); assert.equal(P.accepts(MIRROR, w), !more.length && b === reverse(a), w); }
  assert.equal(P.accepts(MIRROR, '0110100#0010110'), true);
  /* The table of page 13. */
  same(P.run(BRACKETS, '[[]][]'), { ok: true, trace: [['[[]][]', '', null], ['[]][]', '[', 0], [']][]', '[[', 0], ['][]', '[', 1], ['[]', '', 1], [']', '[', 0], ['', '', 1]].map(([left, stack, move]) => ({ state: 's', left, stack, move })) });
  same(P.words(BRACKETS, 6), ['', '[]', '[[]]', '[][]', '[[[]]]', '[[][]]', '[[]][]', '[][[]]', '[][][]']);
});

test('a final state is not enough, the stack must be empty, and an empty stack is not enough either', () => {
  same(P.run(BRACKETS, '[[]'), { ok: false, trace: [{ state: 's', left: '[[]', stack: '', move: null }, { state: 's', left: '[]', stack: '[', move: 0 }, { state: 's', left: ']', stack: '[[', move: 0 }, { state: 's', left: '', stack: '[', move: 1 }] });
  assert.equal(P.accepts(machine('a', '', 'sf', 'f', ['s a ε s ε']), 'a'), false);
  assert.equal(P.run(BRACKETS, '[]][').trace.at(-1).left, '][');
});

test('the top of the stack is the first character, on and off', () => {
  const p = machine('ab', 'XY', 'sf', 'f', ['s a ε s XY', 's b XY f ε']), q = machine('ab', 'XY', 'sf', 'f', ['s a ε s XY', 's b YX f ε']);
  same([P.accepts(p, 'ab'), P.accepts(q, 'ab')], [true, false]);
  assert.equal(P.run(p, 'a').trace.at(-1).stack, 'XY');
});

test('moves that push for ever do not trap it', () => {
  const p = machine('ab', 'aX', 'sf', 'sf', ['s ε ε s X', 's ε X s XX', 's a ε s a', 's ε X f ε', 'f ε X f ε', 'f b a f ε', 's ε ε f ε']);
  same([P.accepts(p, 'aabb'), P.accepts(p, 'aab'), P.accepts(p, '')], [true, false, true]);
  assert.equal(P.accepts(machine('a', 'X', 's', 's', ['s ε ε s X']), 'a'), false);
  assert.equal(P.run(machine('a', 'X', 's', 's', ['s ε ε s XXX', 's ε X s XX']), 'a').ok, false);
});

test('random machines agree with the definition', () => {
  let yes = 0, compared = 0;
  for (let i = 0; i < 110; i++) {
    const p = random(i % 4 ? 0 : .06), max = p.alphabet.length === 1 ? 5 : 3, all = P.words(p, max);
    for (const w of upTo(p.alphabet, max)) {
      const should = defined(p, w), { ok, trace } = P.run(p, w);
      assert.equal(P.accepts(p, w), should, JSON.stringify([p, w]));
      assert.equal(ok, should);
      assert.equal(all.includes(w), should);
      if (trace.length) assert.equal(follow(p, w, trace), should); else assert.equal(p.start, null);
      if (ok && i % 4) { const least = fewest(p, w); assert.ok(trace.length - 1 <= least, JSON.stringify([p, w])); compared += least < Infinity; }
      yes += should;
    }
    assert.equal(P.differ(p, w => defined(p, w), 2), null);
  }
  assert.ok(yes > 100 && compared > 100);
});

test('of the runs that read everything, the one with the smaller stack is shown', () => {
  const p = machine('a', 'X', 'sqr', '', ['s a ε q XX', 's ε ε r ε', 'r a ε r X']), all = machine('a', 'X', 'sq', '', ['s a ε q XXX', 'q ε X s ε']);
  same([P.run(p, 'a'), P.run(all, 'a')].map(r => r.trace.at(-1).stack), ['X', 'XX']);
});

test('a run that cannot read everything also leaves as little as it can, whatever the order of the moves', () => {
  const moves = ['p a ε q xx', 'p a ε p x'];
  for (const order of [moves, [...moves].reverse()]) { const { state, left, stack } = P.run(machine('ab', 'x', 'pq', 'p', order), 'ab').trace.at(-1); same([state, left, stack], ['p', 'b', 'x']); }
  /* A final state says nothing before the end of the word, a smaller stack does. */
  same(P.run(machine('ab', 'x', 'pqf', 'f', ['p a ε f xx', 'p a ε q x']), 'ab').trace.at(-1).state, 'q');
});

test('a run that fails is the best of all that fail: letters read, final state, small stack, few moves', () => {
  const slow = machine('ab', 'xy', 'q', 'q', ['q a ε q ε', 'q a ε q x', 'q b ε q y', 'q a y q ε']);
  same(P.run(slow, 'bab').trace.map(c => c.left + '/' + c.stack), ['bab/', 'ab/y', 'b/', '/y']);
  let compared = 0;
  for (let i = 0; i < 400; i++) {
    const p = random(), w = list(int(4)).map(() => pick(p.alphabet)).join(''), { ok, trace } = P.run(p, w), end = trace.at(-1);
    const seen = new Set(), todo = [[p.start, w, '', 0]], order = ([q, left, stack, n]) => [left.length, left || p.finals.includes(q) ? 0 : 1, stack.length, n], less = (a, b) => { const k = a.findIndex((x, j) => x !== b[j]); return k >= 0 && a[k] < b[k]; };
    let best = order(todo[0]);
    for (const c of todo) {
      if (less(order(c), best)) best = order(c);
      if (todo.length < 1500) for (const [a, u, off, b, on] of p.moves) if (a === c[0] && c[1].startsWith(u) && c[2].startsWith(off)) {
        const next = [b, c[1].slice(u.length), on + c[2].slice(off.length), c[3] + 1], key = next.slice(0, 3).join();
        if (next[2].length < 13 && !seen.has(key)) { seen.add(key); todo.push(next); }
      }
    }
    if (ok || todo.length >= 1500) continue;
    same(order([end.state, end.left, end.stack, trace.length - 1]), best, JSON.stringify([p, w]));
    compared++;
  }
  assert.ok(compared > 100);
});

test('millions of moves cost no more than a few', () => {
  /* Each symbol becomes five of the next: 5^11 of them go on and come off. */
  const names = [...'ABCDEFGHIJKL'], p = freeze({ alphabet: ['a'], stack: names, states: ['s', 'f'], start: 's', finals: ['f'], moves: [['s', '', '', 'f', 'L'], ...names.slice(1).map((c, i) => ['f', '', c, 'f', names[i].repeat(5)]), ['f', '', 'A', 'f', '']] });
  const start = performance.now();
  same([P.accepts(p, ''), P.accepts(p, 'a'), P.run(p, '').cut], [true, false, true]);
  assert.ok(performance.now() - start < 200);
});

test('a word that is no string is not accepted, and does not freeze it', () => {
  const p = P.fromGrammar(grammar('S → 5S | ε'));
  for (const word of [5, null, undefined, ['5'], {}]) same([P.accepts(p, word), P.run(p, word)], [false, { ok: false, trace: [] }]);
  assert.equal(P.accepts(p, '5'), true);
});

test('an emoji is one symbol, in a word and on the stack', () => {
  const g = grammar('S → ε'), h = { start: 'S', rules: [['S', ['🐦', 'S', '🥐']], ['S', []]] }, p = P.fromGrammar(h);
  same([P.differ(p, h, 4), P.words(p, 4), P.differ(p, g)], [null, ['', '🐦🥐', '🐦🐦🥐🥐'], { word: '🐦🥐', a: true, b: false }]);
  same([P.accepts(p, '🐦🐦🥐🥐'), P.accepts(p, '🐦🥐🥐'), follow(p, '🐦🥐', P.run(p, '🐦🥐').trace)], [true, false, true]);
  const two = machine(['🐦'], ['🥐', 'x'], 'sf', 'f', ['s 🐦 ε f x🥐🥐', 'f ε x🥐 f ε', 'f 🐦 🥐 f ε']);
  same([P.words(two, 3), P.run(two, '🐦').trace.at(-1).stack], [['🐦🐦'], '🥐']);
});

test('a machine too big for the first search still gets the right answer', () => {
  /* Every letter may be pushed as any of four symbols, and seven copies of the state do the same. */
  const states = [...'pqrtuvw'], stack = [...'XYZW'];
  const p = freeze({ alphabet: ['a', 'b'], stack, states: [...states, 'f'], start: 'p', finals: ['f'], moves: states.flatMap((q, i) => stack.flatMap(c => [[q, 'a', '', states[(i + 1) % 7], c], [q, 'b', c, states[(i + 3) % 7], ''], [q, '', c, states[(i + 2) % 7], c]])).concat([['p', 'b', '', 'f', '']]) });
  assert.equal(P.run(p, 'aaaabbbbb', { limit: 50 }).ok, null);
  assert.equal(P.run(p, 'aaaabbba', { limit: 50 }).ok, false);
  assert.equal(P.accepts(p, 'aaaabbbbb'), true);
  assert.equal(P.accepts(p, 'aaaaaaaaaaabbb'), false);
  assert.equal(P.accepts(p, 'a'.repeat(17) + 'b'.repeat(18)), true);
  assert.equal(P.accepts(p, 'a'.repeat(18) + 'b'.repeat(18)), false);
});

test('the run is the shortest, and a very long one is cut', () => {
  const p = machine('a', 'X', 'sqf', 'f', ['s ε ε q XX', 'q ε X q ε', 'q ε ε f ε', 's a ε f ε', 'f ε ε s ε', 'q a ε f ε']);
  same(P.run(p, 'a').trace.map(c => c.move), [null, 3]);
  /* Doubling: 2^11 symbols go on and come off. */
  const names = [...'ABCDEFGHIJKL'], q = freeze({ alphabet: ['a'], stack: names, states: ['s', 'f'], start: 's', finals: ['f'], moves: [['s', '', '', 'f', 'L'], ...names.slice(1).map((c, i) => ['f', '', c, 'f', names[i] + names[i]]), ['f', '', 'A', 'f', '']] });
  const { ok, trace, cut } = P.run(q, '');
  same([ok, trace.length, cut], [true, 1001, true]);
});

test('from a grammar', () => {
  same(P.fromGrammar(grammar('S → aSb | ε')), { alphabet: ['a', 'b'], stack: ['S', 'a', 'b'], states: ['s', 'f'], start: 's', finals: ['f'], moves: [['s', '', '', 'f', 'S'], ['f', '', 'S', 'f', 'aSb'], ['f', '', 'S', 'f', ''], ['f', 'a', 'a', 'f', ''], ['f', 'b', 'b', 'f', '']] });
  const equal = w => w.split('a').length === w.split('b').length;
  assert.equal(P.differ(P.fromGrammar(grammar('S → aSb | bSa | SS | ε')), equal, 9), null);
  const p = P.fromGrammar(grammar('S → S1S2 | A ; S1 → aS1 | ε ; S2 → bS2 | b ; A → A'));
  same(p.names, { B: 'S1', C: 'S2' });
  same(P.words(p, 3), ['b', 'ab', 'bb', 'aab', 'abb', 'bbb']);
  same(P.words(P.fromGrammar({ start: 'S', rules: [] }), 3), []);
  /* Something is not chosen yet: a rule is left out, and without a start nothing is accepted. */
  for (const start of [null, undefined, '']) { const q = P.fromGrammar(freeze({ start, rules: [['S', ['a']], ['S', []]] })); same([P.words(q, 2), P.problems(q)], [[], []]); }
  const half = freeze({ start: 'S', rules: [[null, ['b']], ['S', ['a']], ['S', null], ['S', ['b', null]]] });
  same([P.fromGrammar(half), P.differ(P.fromGrammar(half), half, 4)], [P.fromGrammar(grammar('S → a')), null]);
});

test('differ', () => {
  const g = grammar('S → [S] | SS | ε'), dfa = freeze({ alphabet: ['[', ']'], states: ['0', '1'], start: '0', finals: ['0'], moves: [['0', '[', '1'], ['1', ']', '0']] });
  assert.equal(P.differ(BRACKETS, g, 10), null);
  same(P.differ(BRACKETS, dfa), { word: '[[]]', a: true, b: false });
  same(P.differ(BRACKETS, MIRROR), { word: '', a: true, b: false });
  assert.equal(P.differ(BRACKETS, dfa, 3), null);
  same(P.differ(BRACKETS, w => w === '' || w === 'x', 3, { alphabet: ['x'] }), { word: 'x', a: false, b: true });
  same(P.differ(BRACKETS, g, 14, { limit: 1000 }), { word: null, a: null, b: null });
  assert.equal(P.words(BRACKETS, 40), null);
  /* Three letters, and one more word somewhere among 3000. */
  assert.equal(P.differ(MIRROR, w => { const [a, b, ...more] = w.split('#'); return !more.length && b === reverse(a); }, 8), null);
  for (const [i, word] of upTo(MIRROR.alphabet, 7).entries()) if (i % 307 === 0 && !P.accepts(MIRROR, word)) {
    const more = { ...MIRROR, moves: [...MIRROR.moves, ['s', word, '', 'f', '']] }, first = P.differ(MIRROR, w => P.accepts(more, w), 7);
    same(P.differ(MIRROR, more, 7), first);
    same([first.a, first.b, P.accepts(MIRROR, first.word)], [false, true, false]);
  }
  assert.equal(P.differ(machine('', '', 's', 's', []), w => w === '', 5), null);
});

test('a grammar and its own machine meet the same first word', () => {
  const g = grammar('S → bSb | aSa | b | a'), h = grammar('S → aSb'), p = P.fromGrammar(g);
  same([p.alphabet, P.words(p, 1)], [['a', 'b'], ['a', 'b']]);
  same(['a', 'a', 'b'], [P.differ(p, h), P.differ(p, h, 8, { alphabet: ['a', 'b'] }), P.differ(p, h, 8, { alphabet: ['b'] })].map(d => d.word));
  same(P.differ({ ...P.fromGrammar(grammar('S → ε')), finals: [] }, grammar('S → b | a')), { word: 'a', a: false, b: true });
  /* The order of a machine that somebody made is kept, and a grammar's letters go in between. */
  same([P.differ(machine('ca', '', 's', 's', []), grammar('S → c | b | a')).word, P.differ(machine('cb', '', 's', 's', ['s c ε s ε', 's b ε s ε']), grammar('S → aS | ε')).word], ['', 'a']);
  same(P.words(machine('ba', '', 's', 's', ['s a ε s ε', 's b ε s ε']), 1), ['', 'b', 'a']);
  const letters = [...'ba#1'], other = { alphabet: ['b', 'a'], states: ['0', '1'], start: '0', finals: ['1'], moves: [['0', 'a', '1'], ['0', 'b', '1']] };
  const some = () => freeze({ start: 'S', rules: list(1 + int(5)).map(i => [i ? pick(['S', 'A']) : 'S', list(int(4)).map(() => pick([...letters, 'S', 'A']))]) });
  for (let i = 0; i < 60; i++) {
    const g = some(), h = some(), p = P.fromGrammar(g), about = JSON.stringify([g, h]);
    same(p.alphabet, G.terminals(g)); same(P.words(p, 3), G.words(g, 3), about);
    for (const [to, options] of [[h], [other], [h, { alphabet: ['#', 'b'] }]]) same(P.differ(p, to, 4, options), G.differ(g, to, 4, options), about);
  }
});

test('a move still being filled in is not taken, and is reported once', () => {
  const move = ['s', 'a', '', 's', ''], base = machine('a', 'a', 's', 's', []), kinds = ['unknown-state', 'unknown-symbol', 'unknown-stack', 'unknown-state', 'unknown-stack'];
  for (const empty of [null, undefined]) kinds.forEach((kind, i) => {
    const p = freeze({ ...base, moves: [move.with(i, empty), ['s', 'aa', '', 's', '']] }), found = P.problems(p);
    same(found.map(f => [f.kind, f.move]), [[kind, 0]]); assert.match(found[0].message, /^Η κίνηση 1 δεν λέει /);
    same([P.accepts(p, 'a'), P.accepts(p, 'aa'), P.run(p, 'a').ok, P.words(p, 4), P.differ(p, w => w.length % 2 === 0, 5)], [false, true, false, ['', 'aa', 'aaaa'], null]);
  });
  same(P.problems({ ...base, moves: [['s', '', null, 's', null]] }).length, 1);
  same(P.problems({ ...base, moves: [['s', '', null, 's', 'z']] }).map(f => f.symbol), [undefined, 'z']);
  same(P.differ(base, { alphabet: ['a'], states: ['0'], start: '0', finals: ['0'], moves: [['0', null, '0']] }), null);
});

test('problems', () => {
  same(P.problems(MIRROR), []);
  const bad = { ...MIRROR, start: 'x', finals: ['g'], moves: [['s', '02', '3', 'z', '0'], ['y', '', '', 'f', '']] };
  same(P.problems(bad).map(({ message, ...rest }) => rest), [{ kind: 'no-start' }, { kind: 'unknown-state', state: 'g' }, { kind: 'unknown-state', move: 0, state: 'z' }, { kind: 'unknown-symbol', move: 0, symbol: '2' }, { kind: 'unknown-stack', move: 0, symbol: '3' }, { kind: 'unknown-state', move: 1, state: 'y' }]);
  assert.ok(P.problems(bad).every(p => /[α-ω]/.test(p.message)));
  same([P.accepts(bad, ''), P.run(bad, ''), P.words(bad, 2)], [false, { ok: false, trace: [] }, []]);
});
