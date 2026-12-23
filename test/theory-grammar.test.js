import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import * as G from '../src/theory/grammar.js';
import { count, reverse, upTo } from '../src/theory/words.js';

const AB = ['a', 'b'];
/* Never a big value to assert.equal or deepEqual: when it fails, Node's comparison of the two can need many GB. */
const brief = x => (JSON.stringify(x) ?? String(x)).slice(0, 300);
const same = (x, want, about = '') => assert.ok(isDeepStrictEqual(x, want), `${about}\n${brief(x)}\nis not\n${brief(want)}`);
/* Everything handed to the module is frozen, so a function that changes its input fails here. */
const freeze = o => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
const read = (text, alphabet) => freeze(G.parse(text, alphabet));
const variable = g => s => s === g.start || g.rules.some(([a]) => a === s) || /^\p{Lu}/u.test(s);

/* Slow and obviously right: every variable's words of up to max letters, growing until nothing changes. */
function slow(g, max, order = AB) {
  const v = variable(g), sets = new Map([[g.start, new Set()], ...g.rules.map(([a]) => [a, new Set()])]);
  for (let more = true; more;) {
    more = false;
    for (const [a, body] of g.rules) {
      let part = [''];
      for (const s of body) part = [...new Set(part.flatMap(u => [...v(s) ? sets.get(s) ?? [] : [s]].map(w => u + w)).filter(w => w.length <= max))];
      for (const w of part) if (!sets.get(a).has(w)) { sets.get(a).add(w); more = true; }
    }
  }
  return upTo(order, max).filter(w => sets.get(g.start).has(w));
}
/* (q, uw) ⊢ (r, w) when (q, u, r) ∈ Δ. */
function reads(m, word) {
  const seen = new Set(), todo = [[m.start, word]];
  for (const [q, w] of todo) {
    if (seen.has(q + ' ' + w)) continue;
    seen.add(q + ' ' + w);
    if (!w && m.finals.includes(q)) return true;
    for (const [p, u, r] of m.moves) if (p === q && w.startsWith(u)) todo.push([r, w.slice(u.length)]);
  }
  return false;
}

let seed = 5;
const rnd = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647; };
const int = n => Math.floor(rnd() * n), pick = l => l[int(l.length)], list = (n, f) => Array.from({ length: n }, f);
/* C has no rules when it is not among the first, so useless variables, S → S and ε come up all the time. */
function random({ vars = 1 + int(4), rules = 2 + int(6), long = 3, dense = .2 + rnd() * .5 } = {}) {
  const V = ['S', 'A', 'B', 'C', 'D', 'E'].slice(0, vars);
  return freeze({ start: 'S', rules: list(rules, (_, i) => [V[i] ?? pick(V), list(int(long + 1), () => rnd() < dense ? pick([...V, 'C']) : pick(AB))]) });
}
function machine(n = 1 + int(4)) {
  const states = list(n, (_, i) => 'q' + i);
  return freeze({ alphabet: AB, states, start: 'q0', finals: states.filter(() => rnd() < .4), moves: list(int(3 * n + 1), () => [pick(states), pick(['', 'a', 'b', 'a', 'b', 'ab', 'bba']), pick(states)]) });
}

/* The tree follows the rules from the start to the letters of the word. Returns how many rules it uses. */
function checkTree(g, t, word) {
  let leaves = '', used = 0;
  assert.equal(t.symbol, g.start);
  (function walk(n) {
    if (!n.children) return void (leaves += n.symbol);
    const [a, body] = g.rules[n.rule];
    used++;
    assert.equal(a, n.symbol);
    same(n.children.map(c => c.symbol), body.length ? body : ['']);
    n.children.forEach(walk);
  })(t);
  assert.equal(leaves, word);
  return used;
}
function checkDerivation(g, steps, word) {
  const v = variable(g);
  same(steps[0].form, [g.start]);
  steps.forEach(({ form, rule, at }, i) => {
    if (i === steps.length - 1) return same([form.join(''), rule, at], [word, null, null]);
    assert.equal(at, form.findIndex(v), 'leftmost');
    same(G.step(g, form, at, rule), steps[i + 1].form);
  });
}
const error = (text, alphabet) => { try { G.parse(text, alphabet); } catch (e) { assert.equal(e.name, 'GrammarError'); assert.match(e.message, /[α-ω]/); return [e.kind, e.at]; } return null; };

test('parse reads what the slides write and what players type', () => {
  const want = { start: 'S', rules: [['S', ['a', 'S', 'b']], ['S', []]] };
  for (const text of ['S → aSb | ε', 'S -> aSb | e', 'S→aSb,S→ε', 'S → aSb; S → ε', 'S −→ aSb\nS −→ ε', 'S => aSb\n | ε', '  S  →  a S b  |\n ε ', 'R = {S → aSb, S → ε}', 'S → αSb | ε', 'S → aSb | aSb | ε', '\ufeffS → aSb\r\nS → ε\r\n']) same(G.parse(text), want, text);
  same(G.parse('S → 0S1, S → ε').rules, [['S', ['0', 'S', '1']], ['S', []]]);
  same(G.parse('S → S_1S2 | S′; S1 → a; S_2 → b; S\' → c').rules, [['S', ['S1', 'S_2']], ['S', ['S′']], ['S1', ['a']], ['S_2', ['b']], ['S′', ['c']]]);
  same(G.parse('S → T1T1T; T → 0 | ε').rules[0], ['S', ['T', '1', 'T', '1', 'T']], 'the digits are letters when only T has rules');
  same(G.parse('S → A_{p,q}a, A_{p,q} → b').rules, [['S', ['A_{p,q}', 'a']], ['A_{p,q}', ['b']]]);
  assert.equal(G.parse('E → T + E | T; T → x').start, 'E');
  assert.equal(G.parse('A → a; S → A').start, 'S');
  same(G.parse('S → the | e').rules, [['S', ['t', 'h', 'e']], ['S', ['e']]], 'e is a letter here');
  same(G.parse('S → e | ε').rules, [['S', ['e']], ['S', []]]);
  same(G.parse('S → ae', AB).rules, [['S', ['a']]], 'e cannot be a letter here');
});

test('parse says what is wrong and where', () => {
  for (const [text, ...want] of [['', 'empty', 0], ['S → a\nT', 'arrow', 6], ['S → a → b', 'arrow', 6], ['→ a', 'left', 0], ['aS → b', 'left', 0], ['S → a | | b', 'right', 7], ['S →', 'right', 3], ['S → S_', 'name', 5], ['S → a^3', 'power', 5], ['S → a³', 'power', 5], ['S → ∅', 'symbol', 4], ['S → a ∪ b', 'symbol', 6]]) same(error(text), want, text);
  same(error('S → ac', AB), ['symbol', 5]);
  same(error('a → S', AB), ['left', 0]);
  for (const junk of [undefined, null, 7, {}, '|', '{', '->', ';;', '\0', 'S_{']) assert.ok(error(junk), String(junk));
});

test('print and parse go round', () => {
  assert.equal(G.print(read('S → aSb | ε')), 'S → aSb | ε');
  assert.equal(G.print({ start: 'S', rules: [['A', ['b']], ['S', ['A', 'A']]] }), 'S → AA\nA → b');
  const names = ['S', 'T', 'T1', 'T12', 'A_{p,q}', 'S′'];
  for (let i = 0; i < 150; i++) {
    const g = { start: 'S', rules: [['S', []], ...list(4, () => [pick(names), list(int(5), () => pick([...names, '0', '1', '2', 'a', '(']))])] };
    const plain = rules => [...new Set(rules.map(([a, b]) => [a, ...b].join(' ').replace(/_\{?(\d+)\}?/g, '$1')))].sort();
    same(plain(G.parse(G.print(g)).rules), plain(g.rules), G.print(g));
  }
});

test('variables, letters and one step', () => {
  const g = read('S → aAb | (B), A → 0');
  same(G.variables(g), ['S', 'A', 'B']);
  same(G.terminals(g), ['0', 'a', 'b', '(', ')']);
  same(G.step(g, ['b', 'A', 'A'], 1, 2), ['b', '0', 'A']);
  for (const [form, at, rule] of [[['A'], 0, 0], [['S'], 1, 0], [['S'], 0, 9], [[], 0, 0], [['S'], 0, null]]) same(G.step(g, form, at, rule), null);
});

/* From the slides and old exams, each with its language written from the definition. */
const known = [
  ['S → 0S1, S → ε', '01', w => /^0*1*$/.test(w) && count(w, '0') === count(w, '1')],
  ['S → SS | (S) | ε', '()', w => { let d = 0; for (const c of w) if ((d += c === '(' ? 1 : -1) < 0) return false; return !d; }],
  ['S → ε | 0S0 | 1S1', '01', w => w.length % 2 === 0 && w === reverse(w)],
  ['S → 01S, S → 010S, S → ε', '01', w => /^(01|010)*$/.test(w)],
  ['S → aSbS | bSaS | ε', 'ab', w => count(w, 'a') === count(w, 'b')],
  ['S → T1T1T1T, T → 0T | 1T | ε', '01', w => count(w, '1') >= 3],
  ['S → aSa | bSb | a | b | ε', 'ab', w => w === reverse(w)],
  ['S → aS | A | b, A → aA | AB', 'ab', w => /^a*b$/.test(w)]
];

test('the grammars of the course make their languages', () => {
  for (const [text, letters, has] of known) {
    const g = read(text), alphabet = [...letters], all = upTo(alphabet, 8);
    same(G.words(g, 8, { alphabet }), all.filter(has), text);
    for (const w of all) if (w.length < 7) assert.equal(G.accepts(g, w), has(w), `${text}: ${w}`);
    same(G.differ(g, has, 9, { alphabet }), null);
  }
  const sums = read('F → x, F → y, F → (E), T → F, T → F*T, E → T, E → T+E, S → E');
  for (const [w, ok] of [['x', true], ['x+y*(x+y)', true], ['x+', false], ['', false], ['(x', false], ['xy', false]]) assert.equal(G.accepts(sums, w), ok, w);
  same(G.twoTrees(sums, 'x+y*x+y'), null);
});

test('ε, unit rules, cycles and variables that never end', () => {
  for (const [text, ...want] of [['S → S'], ['S → SS'], ['S → S | a', 'a'], ['S → SS | ε', ''], ['S → A, A → B, B → S | ab', 'ab'], ['S → AB | b, A → aA, B → b', 'b'], ['S → ABA, A → ε | a, B → ε', '', 'a', 'aa'], ['S → AS | a, A → ε', 'a'], ['S → aX | b', 'b']]) {
    const g = read(text);
    same(G.words(g, 5), want, text);
    for (const w of upTo(AB, 4)) assert.equal(G.accepts(g, w), want.includes(w), `${text}: ${w}`);
  }
  for (const g of [{ start: 'S', rules: [] }, { rules: [] }, { start: 'S', rules: [['A', ['a']]] }]) {
    same([G.words(g, 3), G.accepts(g, ''), G.tree(g, 'a'), G.derivation(g, 'a'), G.twoTrees(g, ''), G.isEmpty(g), G.isFinite(g)], [[], false, null, null, null, true, true]);
    same(G.words(G.union(g, read('S → a')), 3), ['a']);
    same(G.words(G.star(g), 3), ['']);
  }
  assert.equal(G.accepts(read('S → aS | ε'), 'aac'), false, 'a letter it has never seen');
});

test('random grammars: words, accepts, trees and derivations', () => {
  const all = upTo(AB, 5);
  let yes = 0;
  for (let i = 0; i < 30; i++) {
    const g = random(), want = slow(g, 5);
    same(G.words(g, 5, { alphabet: AB }), want, G.print(g));
    for (const w of all) {
      const ok = want.includes(w);
      assert.equal(G.accepts(g, w), ok, G.print(g) + ': ' + w);
      if (w.length > 3) continue;
      const t = G.tree(g, w), d = G.derivation(g, w), two = G.twoTrees(g, w);
      same([!!t, !!d], [ok, ok]);
      if (!ok) { same(two, null); continue; }
      yes++;
      assert.equal(d.length - 1, checkTree(g, t, w));
      checkDerivation(g, d, w);
      if (two) { two.forEach(x => checkTree(g, x, w)); assert.notDeepEqual(...two); }
    }
  }
  assert.ok(yes > 35, String(yes));
});

test('two trees exactly when the word has two', () => {
  /* Counting trees is easy without ε and unit rules: every part is shorter than the whole. */
  let one = 0, more = 0;
  for (let i = 0; i < 120; i++) {
    const { rules } = random({ vars: 2, rules: 9 }), seen = new Set();
    const g = freeze({ start: 'S', rules: rules.filter(r => (r[1].length > 1 || /^[ab]$/.test(r[1][0])) && !seen.has(String(r)) && seen.add(String(r))) }), v = variable(g);
    const trees = (s, w) => v(s) ? g.rules.reduce((n, [a, body]) => a === s ? n + ways(body, w) : n, 0) : +(s === w);
    const ways = ([s, ...rest], w) => { if (!rest.length) return trees(s, w); let n = 0; for (let k = 1; k <= w.length - rest.length; k++) { const l = trees(s, w.slice(0, k)); if (l) n += l * ways(rest, w.slice(k)); } return n; };
    for (const w of G.words(g, 5)) { const n = trees('S', w); n > 1 ? more++ : one++; assert.equal(!!G.twoTrees(g, w), n > 1, G.print(g) + ': ' + w); }
  }
  assert.ok(one > 20 && more > 20, `${one} ${more}`);
  assert.ok(G.twoTrees(read('S → S | a'), 'a'), 'a cycle gives endless trees');
  same(G.twoTrees(read('S → aSb | ε'), 'aabb'), null);
  assert.equal(G.tree(read('S → AA | abab, A → ab'), 'abab').rule, 1, 'the tree with the fewest rules');
});

test('differ finds the first word of disagreement', () => {
  const all = upTo(AB, 5);
  for (let i = 0; i < 80; i++) {
    const g = random(), h = random(), m = machine(), mine = new Set(slow(g, 5)), yours = new Set(slow(h, 5));
    const first = has => { const word = all.find(w => mine.has(w) !== has(w)); return word === undefined ? null : { word, a: mine.has(word), b: has(word) }; };
    const want = first(w => yours.has(w)), o = { alphabet: AB };
    same(G.differ(g, h, 5, o), want);
    same(G.differ(g, w => yours.has(w), 5, o), want);
    same(G.differ(g, { alphabet: AB, has: w => yours.has(w) }, 5), want);
    same(G.differ(g, m, 5), first(w => reads(m, w)));
    same(G.differ(g, g, 8), null);
  }
  same(G.differ(read('S → b | a'), read('S → c'), 3, { alphabet: ['c', 'b', 'a'] }), { word: 'c', a: false, b: true }, 'the order of the alphabet given');
  same(G.differ(read('S → a | c'), w => /^[^b]$/.test(w), 3, { alphabet: AB }), { word: 'c', a: true, b: false }, 'c is not a letter of the other language');
  same(G.differ(read('S → a | c'), w => /^[^b]$/.test(w), 3, { alphabet: ['a', 'b', 'a', 'b'] }), { word: 'c', a: true, b: false }, 'the same letter twice');
});

test('letters of an alphabet that are not chosen yet are left out', () => {
  const g = read('S → aS | ε');
  for (const hole of [null, undefined, '']) for (const alphabet of [['a', hole], [hole, 'a'], [hole, 'a', hole]]) {
    const about = JSON.stringify(alphabet), has = w => /^a*$/.test(w), m = { alphabet, states: ['q'], start: 'q', finals: ['q'], moves: [['q', 'a', 'q']] };
    same([G.differ(g, () => true, 3, { alphabet }), G.differ(g, { alphabet, has: () => true }, 3), G.differ(g, m, 3), G.differ(g, g, 3, { alphabet })], [null, null, null, null], about);
    same(G.differ(g, w => has(w) && w.length !== 2, 3, { alphabet }), { word: 'aa', a: true, b: false }, about);
    same(G.differ(g, () => true, 3, { alphabet: [...alphabet, 'b'] }), { word: 'b', a: false, b: true }, about);
    same(G.words(g, 2, { alphabet }), ['', 'a', 'aa'], about);
    assert.throws(() => G.parse('S → b', alphabet), e => e.kind === 'symbol' && e.message.includes('{a}'), about);
  }
});

test('limits: nothing runs away and nothing is claimed that was not checked', () => {
  const many = read('S → SS | aSa | bSb | cSc | dSd | ε'), all = read('S → aS | bS | ε');
  assert.equal(G.words(many, 14, { limit: 12 }).length, 12);
  assert.equal(G.words(all, 14).length, 2 ** 15 - 1, 'all the words of 14 letters fit');
  same(G.words(read('S → aS | ε'), Infinity, { limit: 3 }), ['', 'a', 'aa']);
  same(G.words(read('S → a'), Infinity), ['a']);
  for (const max of [-1, -300, NaN]) same(G.words(all, max), []);
  const tired = G.differ(many, many, 14, { limit: 500 });
  same([tired.word, tired.a, tired.b], [null, null, null]);
  assert.ok(tired.upTo >= 1 && tired.upTo < 14);
  same(G.differ(read('S → a'), read('S → a'), Infinity), { word: null, a: null, b: null, upTo: 255 });
  let asked = 0;
  same(G.differ(all, () => { asked++; return true; }, 99, { limit: 1000 }).word, null);
  assert.ok(asked <= 1000);
});

test('empty, finite, useless', () => {
  let finite = 0;
  for (let i = 0; i < 50; i++) {
    /* With 2 variables and 2 symbols a side, a word of more than 4 letters pumps, and then there is one of 5 to 8 too. */
    const g = random({ vars: 1 + int(2), long: 2 }), g2 = freeze({ start: 'S', rules: g.rules.filter(([, b]) => !b.includes('C')) }), words = slow(g2, 8);
    assert.equal(G.isEmpty(g2), !words.length, G.print(g2));
    assert.equal(G.isFinite(g2), !words.some(w => w.length > 4), G.print(g2));
    finite += G.isFinite(g2);
    /* Without its useless variables a grammar makes the same words. */
    const bad = G.useless(g), left = { start: 'S', rules: g.rules.filter(([a, b]) => ![a, ...b].some(s => bad.includes(s))) };
    same(G.words(left, 5), G.words(g, 5));
    same(G.useless(left), left.rules.length ? [] : ['S']);
  }
  assert.ok(finite > 8 && finite < 42, String(finite));
  same(G.useless(read('S → aS | b | AB, A → a, C → c, B → bB')), ['A', 'C', 'B']);
  assert.equal(G.isFinite(read('S → A | a, A → S')), true, 'going round without growing');
  assert.equal(G.isFinite(read('S → SE | a, E → ε')), true);
  assert.equal(G.isFinite(read('S → a | X, X → aX')), true);
});

test('regular grammars and machines', () => {
  const g = read('S → 01S, S → 010S, S → ε');
  assert.ok(G.isRegularGrammar(g));
  same(G.toNFA(g), { alphabet: ['0', '1'], states: ['S'], start: 'S', finals: ['S'], moves: [['S', '01', 'S'], ['S', '010', 'S']] });
  for (const text of ['S → Sa | ε', 'S → aSa | ε', 'S → AB, A → a, B → b']) { same(G.isRegularGrammar(read(text)), false, text); same(G.toNFA(read(text)), null); }
  const f = G.toNFA(read('f → af | b'));
  same([reads(f, 'aab'), reads(f, 'aa')], [true, false], 'a variable that is called f too');
  const s = G.fromDFA({ alphabet: AB, states: ['p', 's'], start: 'p', finals: ['s'], moves: [['p', 'a', 's'], ['s', 'b', 's']] });
  same(G.words(G.parse(G.print(s)), 3), ['a', 'ab', 'abb'], 'a state s that is not the start');
  const all = upTo(AB, 5);
  let regular = 0;
  for (let i = 0; i < 100; i++) {
    const m = machine(), f = G.fromDFA(m), want = all.filter(w => reads(m, w));
    assert.ok(G.isRegularGrammar(f));
    same(G.words(f, 5, { alphabet: AB }), want);
    if (f.rules.some(([a]) => a === f.start)) same(G.words(G.parse(G.print(f)), 5, { alphabet: AB }), want, 'and after somebody reads it');
    const h = random({ long: 2 }), n = G.toNFA(h);
    if (!n) continue;
    regular++;
    same(all.filter(w => reads(n, w)), slow(h, 5), G.print(h));
  }
  assert.ok(regular > 10, String(regular));
});

test('intersection with a machine is exact', () => {
  let some = 0;
  for (let i = 0; i < 150; i++) {
    const g = random(), m = machine(), both = G.intersect(g, m), want = slow(g, 5).filter(w => reads(m, w));
    same(G.words(both, 5, { alphabet: AB }), want, G.print(g));
    same(G.useless(both), both.rules.length ? [] : ['S']);
    some += want.length > 0;
  }
  assert.ok(some > 30, String(some));
  /* aⁿbⁿ with an even n, the classic use. */
  const even = { alphabet: AB, states: ['p', 'q'], start: 'p', finals: ['p'], moves: [['p', 'a', 'q'], ['q', 'a', 'p'], ['p', 'b', 'p'], ['q', 'b', 'q']] };
  same(G.words(G.intersect(read('S → aSb | ε'), even), 10), ['', 'aabb', 'aaaabbbb']);
});

test('what is printed is read back as the same language', () => {
  const none = { start: 'S', rules: [['A', ['a']]] }, small = { start: 't', rules: [['T', ['t', '1']], ['T1', ['a']]] };
  assert.equal(G.print(none), 'S → S\nA → a', 'S has no rule but it is still the start');
  same([G.parse(G.print(none)).start, G.words(G.parse(G.print(none)), 3), G.print({ start: 'S', rules: [] })], ['S', [], '']);
  for (const g of [none, small, G.fromDFA({ alphabet: ['a'], states: ['q0', 'q1'], start: 'q0', finals: ['q1'], moves: [['q1', 'a', 'q1']] }), G.fromDFA({ alphabet: ['a'], states: ['q0', 'q1'], start: 'q9', finals: ['q1'], moves: [['q0', '', 'q1']] })])
    for (const back of [G.parse(G.print(g)), G.parse(G.print(g), G.terminals(g))]) assert.ok(G.isEmpty(g) && G.isEmpty(back), G.print(g));
  for (let i = 0; i < 200; i++) {
    const names = list(3, () => pick(['S', 'T', 'T1', 'A_{p,q}', 's', 'e'])), start = pick(['S', ...names]);
    const g = freeze({ start, rules: list(1 + int(4), () => [pick(names), list(int(4), () => pick([...names, '1', '2', 'a', 'e', 'α', '∗', '*']))]) });
    if (start === 'S' || !g.rules.some(([a]) => a === 'S')) same(G.differ(g, G.parse(G.print(g), G.terminals(g)), 4), null, G.print(g));
  }
});

test('a rule with a part that is not chosen yet is no rule, everywhere', () => {
  const m = { alphabet: AB, states: ['q'], start: 'q', finals: ['q'], moves: [['q', 'a', 'q'], ['q', 'b', 'q']] };
  for (const open of [['S', null], ['S'], ['S', ['b', null]], [null, ['b']], [undefined, null], ['', ['b']], null, []]) {
    const g = freeze({ start: 'S', rules: [open, ['S', ['a']], open] }), o = { alphabet: AB }, about = brief(open);
    same([G.print(g), G.variables(g), G.terminals(g), G.words(g, 2), G.useless(g), G.isEmpty(g), G.isFinite(g), G.isRegularGrammar(g)], ['S → a', ['S'], ['a'], ['a'], [], false, true, true], about);
    same([G.accepts(g, 'a'), G.accepts(g, 'b'), G.tree(g, 'a').rule, G.derivation(g, 'a').length, G.twoTrees(g, 'a')], [true, false, 1, 2, null], about);
    same([G.step(g, ['S'], 0, 0), G.step(g, ['S'], 0, 1), G.toNFA(g).moves], [null, ['a'], [['S', 'a', 'f']]], about);
    same([G.words(G.intersect(g, m), 2), G.words(G.union(g, g), 2), G.words(G.concat(g, g), 2), G.words(G.star(g), 2)], [['a'], ['a'], ['aa'], ['', 'a', 'aa']], about);
    same([G.differ(g, read('S → a'), 3, o), G.differ(g, m, 3), G.differ(read('S → a'), g, 3, o)], [null, { word: '', a: false, b: true }, null], about);
    const none = freeze({ start: 'S', rules: [open] });
    same([G.print(none), G.isEmpty(none), G.words(none, 2), G.accepts(none, ''), G.words(G.star(none), 2)], ['', true, [], false, ['']], about);
  }
});

test('the letters , ; | and → separate nothing when they are in the alphabet', () => {
  for (const letters of [['1', ';'], [','], ['|', 'a'], ['→', ';'], ['-', '>', ','], [',', ';', '|', '→', '{', '}', '_', '^', '=', '>']]) for (let i = 0; i < 20; i++) {
    const g = freeze({ start: 'S', rules: [['S', letters], ['S', []], ...list(3, () => [pick(['S', 'T']), list(int(4), () => pick([...letters, 'S', 'T']))])] });
    same(G.differ(g, G.parse(G.print(g), G.terminals(g)), 4), null, G.print(g));
  }
  same(G.parse('S → 1;S | 1\nS → a,T → b', ['1', ';', 'a', 'b']).rules, [['S', ['1', ';', 'S']], ['S', ['1']], ['S', ['a']], ['T', ['b']]], 'the others still separate');
  same(G.words(G.parse(G.print({ start: 'S', rules: [['S', ['_', '{']], ['S', ['}']]] }), ['_', '{', '}']), 2), ['}', '_{'], '_{ | } is not the end of a name');
  same(G.parse('S → a|b', ['a', '|', 'b']).rules, [['S', ['a', '|', 'b']]]);
  same(error('S → a → b', AB), ['arrow', 6]);
});

test('print never lets two variables become one', () => {
  const twins = (a, b) => ({ start: 'S', rules: [['S', [a]], [a, ['a']], [b, ['b']]] });
  for (const [a, b] of [['S1', 'S_1'], ["S'", 'S′'], ['S_{p1,q}', 'S_{p_1,q}'], ['A', 'Α'], ['T₁', 'T_{1}'], ['Foo', 'F'], ['foo', 'f'], ['1', '2'], ['T_1', 'T1′']]) for (const [x, y] of [[a, b], [b, a]]) {
    const g = freeze(twins(x, y)), back = G.parse(G.print(g), G.terminals(g));
    same([G.words(back, 2), G.variables(back).length], [['a'], 3], G.print(g));
  }
  assert.equal(G.print(twins('S1', 'S_1')), 'S → S1\nS1 → a\nS_1′ → b');
  same(G.words(G.parse(G.print({ start: 'S', rules: [['S', ['T_1']], ['T1', ['b']]] })), 2), [], 'T_1 has no rules and stays so');
  for (const [p, q] of [['p1', 'p_1'], ["s'", 's′'], ['{p}', '(p)']]) {
    const m = freeze({ alphabet: AB, states: [p, q], start: p, finals: [q], moves: [[p, 'a', q], [q, 'b', q]] }), g = G.intersect(read('S → aS | bS | a | b'), m);
    same([G.words(g, 3), G.words(G.parse(G.print(g), G.terminals(g)), 3), G.print(g).includes('S_{')], [['a', 'ab', 'abb'], ['a', 'ab', 'abb'], true], G.print(g));
  }
  /* Its own H_1 and its small s are not those that intersect makes. */
  const own = freeze({ start: 's', rules: [['s', ['H_1', 'H_1', 'R']], ['R', ['a', 'H_1', 'b']], ['H_1', ['a']], ['H_1', []]] }), any = { alphabet: AB, states: ['q'], start: 'q', finals: ['q'], moves: [['q', 'a', 'q'], ['q', 'b', 'q']] };
  const both = G.intersect(own, any);
  same([G.words(both, 5), G.words(G.parse(G.print(both)), 5)], [slow(own, 5), slow(own, 5)]);
});

test('the ∗ of the slides is * with and without an alphabet', () => {
  const text = 'F → x, F → y, F → (E), T → F, T → F ∗ T, E → T, E → T + E, S → E';
  same(G.parse(text), G.parse(text, [...'xy+*()']));
  assert.equal(G.accepts(G.parse(text), 'x*y'), true);
  same(G.parse('S → a∗', ['a', '∗']).rules, [['S', ['a', '∗']]], 'unless the alphabet has that one');
});

test('machines that read capital letters', () => {
  const m = { alphabet: ['A', 'a'], states: ['q0'], start: 'q0', finals: ['q0'], moves: [['q0', 'a', 'q0']] }, big = { ...m, moves: [...m.moves, ['q0', 'aA', 'q0']] };
  assert.equal(G.print(G.fromDFA(m)), 'Q0 → aQ0 | ε', 'A is never read');
  same(G.fromDFA(big), null);
  same(G.differ(read('S → aS | ε'), m, 6), null);
  same(G.differ(read('S → aS | ε'), big, 6), { word: 'aA', a: false, b: true });
  same(G.words(G.intersect(read('S → aSa | a'), big), 5), ['a', 'aaa', 'aaaaa']);
  const open = { ...m, moves: [['q0', null, 'q0'], ['q0', 'a', 'q0']] };
  same([G.words(G.fromDFA(open), 2), G.words(G.intersect(read('S → a'), open), 2), G.differ(read('S → aS | ε'), open, 4)], [['', 'a', 'aa'], ['a'], null], 'an arrow without its letter yet');
});

test('long words: an answer or a clear refusal, and soon', () => {
  const pal = read('S → aSa | bSb | a | b | ε'), nested = read('S → aSb | ε'), pairs = read('S → SS | a');
  const soon = f => { let best = Infinity, x; for (let i = 0; i < 2 && best > 400; i++) { const t = performance.now(); x = f(); best = Math.min(best, performance.now() - t); } assert.ok(best < 400, `${best} ms`); return x; };
  const word = 'a'.repeat(300), half = 'a'.repeat(1000) + 'b'.repeat(1000);
  assert.equal(checkTree(pal, soon(() => G.tree(pal, word)), word), 151);
  assert.equal(soon(() => G.derivation(pal, word)).length, 152);
  same(soon(() => G.twoTrees(pal, word)), null);
  assert.equal(soon(() => G.accepts(nested, half)), true);
  assert.equal(soon(() => G.accepts(nested, half + 'b')), false);
  assert.equal(soon(() => G.accepts(pal, 'c'.repeat(100000))), false, 'not its letter');
  for (const [g, w] of [[pairs, word], [pal, 'a'.repeat(20000)]]) for (const f of ['tree', 'twoTrees', 'derivation']) assert.ok(soon(() => G[f](g, w)) === undefined, f);
  assert.equal(soon(() => G.accepts(pal, 'a'.repeat(100000))), null);
  same([G.tree(pairs, 'aaa', { limit: 2 }), G.accepts(pairs, 'aaa', { limit: 2 })], [undefined, null]);
});

test('large intersections: all of it or a clear refusal, and soon', () => {
  const dense = read('S → ABC | SDS | a; A → BC | bA | SS | b; B → CA | aSb | EDC | a; C → AB | SA | ε | b; D → EA | BSC | a; E → DD | SBA | b');
  const ring = (n, letters) => ({ alphabet: AB, states: list(n, (_, i) => `${i % 12},${i / 12 | 0}`), start: '0,0', finals: ['0,0', '1,0'], moves: list(n, (_, i) => letters.map((c, k) => [`${i % 12},${i / 12 | 0}`, c, `${(i * (k + 2) + 1) % n % 12},${(i * (k + 2) + 1) % n / 12 | 0}`])).flat() });
  const twelve = ring(12, AB), t = performance.now(), big = G.intersect(dense, twelve);
  assert.ok(big.rules.length > 4000, String(big.rules.length));
  same(G.words(big, 4, { alphabet: AB }), G.words(dense, 4).filter(w => reads(twelve, w)));
  same([G.isEmpty(big), G.isFinite(big), G.useless(big)], [false, false, []]);
  assert.ok(G.print(big).length > 5000);
  same([G.intersect(dense, twelve, { limit: 1000 }), G.intersect(dense, ring(60, AB))], [undefined, undefined]);
  assert.ok(performance.now() - t < 2000, `${performance.now() - t} ms`);
  same(G.intersect(read('S → aSb | S'), twelve).rules, [], 'no rules when no word is left');
});

test('union, concatenation and star, also of grammars that share names', () => {
  same(G.print(G.union(read('S → aS | ε'), read('S → bS | ε'))), 'S → S_1 | S_2\nS_1 → aS_1 | ε\nS_2 → bS_2 | ε');
  const all = upTo(AB, 5), only = words => { const has = new Set(words); return all.filter(w => has.has(w)); };
  const glue = (x, y) => x.flatMap(u => y.map(w => u + w)).filter(w => w.length <= 5);
  for (let i = 0; i < 40; i++) {
    const g = random(), h = random(), x = slow(g, 5), y = slow(h, 5), o = { alphabet: AB };
    let power = [''];
    for (let k = 0; k < 5; k++) power = only([...power, ...glue(power, x)]);
    /* C has rules in some of them only. Two of the same name with no rules in either are both nothing. */
    same(G.words(G.union(g, h), 5, o), only([...x, ...y]), G.print(g) + '\n' + G.print(h));
    same(G.words(G.concat(g, h), 5, o), only(glue(x, y)));
    same(G.words(G.star(g), 5, o), power);
    const deep = G.star(G.union(G.concat(g, h), h));
    same(G.words(deep, 3, o), slow(deep, 3));
  }
});

test('union, concatenation and star of a small start without rules', () => {
  const g = freeze({ start: 's', rules: [] }), a = read('S → a'), letter = read('S → s');
  same([G.words(G.star(g), 3), G.words(G.union(g, a), 3), G.words(G.concat(a, g), 3), G.words(G.union(g, g), 3)], [[''], ['a'], [], []]);
  same([G.words(G.union(g, letter), 3), G.words(G.concat({ start: 's', rules: [['A', ['s']], ['A', ['a']]] }, letter), 3)], [['s'], []], 's is a letter in the other one');
});
