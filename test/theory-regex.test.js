import test from 'node:test';
import assert from 'node:assert/strict';
import { accepts, fromMachine, parse, print, simplify, size, symbols, toNFA } from '../src/theory/regex.js';
import * as A from '../src/theory/automata.js';
import { count, upTo } from '../src/theory/words.js';

const same = assert.deepEqual, ab = ['a', 'b'], bits = ['0', '1'], [a, b, eps, none] = [['sym', 'a'], ['sym', 'b'], ['eps'], ['none']];
/* Everything handed to the module is frozen, so a function that changes its input fails here. */
const freeze = o => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
let seed = 25;
const rnd = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647; };
const int = n => Math.floor(rnd() * n), pick = l => l[int(l.length)], list = n => Array.from({ length: n }, (_, i) => i);

/* L(α) up to n letters as a set of words, rule by rule from the definition of the slides. */
function language([kind, ...kids], n) {
  if (kind === 'none') return new Set();
  if (kind === 'eps') return new Set(['']);
  if (kind === 'sym') return new Set(n ? kids : []);
  const parts = kids.map(k => language(k, n)), glue = (X, Y) => new Set([...X].flatMap(x => [...Y].filter(y => x.length + y.length <= n).map(y => x + y)));
  if (kind === 'or') return new Set(parts.flatMap(p => [...p]));
  if (kind === 'cat') return parts.reduce(glue, new Set(['']));
  let all = new Set(['']);
  for (let before = 0; before !== all.size;) { before = all.size; all = new Set([...all, ...glue(all, parts[0])]); }
  return all;
}
const random = deep => freeze(deep < 1 || rnd() < .15 ? pick([a, b, a, b, eps, none]) : rnd() < .3 ? ['star', random(deep - 1)] : [pick(['or', 'cat']), ...list(int(4)).map(() => random(deep - 1))]);
const sure = (tree, m, about) => same(A.differ(toNFA(tree, m.alphabet), m), null, about);
const error = (text, alphabet = ab) => { try { parse(text, alphabet); } catch (e) { assert.equal(e.name, 'RegexError', text + ': ' + e.stack); return e; } return null; };

test('the notation of the course', () => {
  same(parse('b*a(b*ab*a)*b*', ab), ['cat', ['star', b], a, ['star', ['cat', ['star', b], a, ['star', b], a]], ['star', b]]);
  same(parse('((a ∪ (a*))*)', ab), ['star', ['or', a, ['star', a]]]);
  same(parse('a ∪ b ∪ ab', ab), ['or', a, b, ['cat', a, b]]); same(parse('ab*', ab), ['cat', a, ['star', b]]);
  same([parse('∅', ab), parse('ε', ab), parse('∅*', ab), parse('a**', ab)], [none, eps, ['star', none], ['star', a]]);
  for (const text of ['a^3', 'a³', 'a^{3}', 'a^(3)', 'aaa', 'a◦a◦a']) same(parse(text, ab), ['cat', a, a, a], text);
  same(parse('(ab)^2', ab), ['cat', a, b, a, b]); same(parse('a^0', ab), eps); same(parse('a¹²', ab), ['cat', ...Array(12).fill(a)]);
  for (const text of ['a⁺', 'a^+', 'a^{+}', 'aa*']) same(parse(text, ab), ['cat', a, ['star', a]], text);
  /* L₂ = {(*)*} of slides 4, where the parentheses are symbols */
  const round = ['(', ')'], odd = parse('(*)*', round);
  same(odd, ['cat', ['star', ['sym', '(']], ['star', ['sym', ')']]]);
  same(print(parse('[()]*', round)), '[()]*'); same(print(['star', ['cat', ['sym', '('], ['sym', '(']]], round), '[((]*');
});

test('what people type instead', () => {
  const right = parse('(a ∪ b)*a', ab);
  for (const text of ['(a|b)*a', '(a+b)*a', '(a U b)* a', '(aub)*a', '(a v b)*a', ' ( a∪b ) * a ', '(α ∪ β)*α', '(A∪B)*A', '(Α ∪ Β)*Α', '(α υ β)*α', 'Σ*a']) same(parse(text, ab), right, text);
  same(parse('e ∪ a', ab), ['or', eps, a]); same(parse('e ∪ a', ['a', 'e']), ['or', ['sym', 'e'], a]);
  same(parse('u|v', ['u', 'v']), ['or', ['sym', 'u'], ['sym', 'v']]); same(parse('a+b', ['a', 'b', '+']), ['cat', a, ['sym', '+'], b]);
  same(parse('0^2 1', bits), parse('001', bits));
});

test('mistakes say where they are, in Greek', () => {
  const cases = {
    'a ∪': ['side', 2], '∪ a': ['side', 0], 'a ∪ ∪ b': ['side', 4], '(a ∪ )b': ['side', 3], 'ab+': ['side', 2], '*a': ['star', 0], 'a ∪ *': ['star', 4], '(*)': ['star', 1], '²a': ['star', 0],
    '(a ∪ b': ['open', 0], 'a(b(a)': ['open', 1], 'ab)': ['close', 2], '': ['empty', 0], '   ': ['empty', 0], 'a()b': ['empty', 1], 'a^n': ['power', 1], 'aⁿ': ['power', 1], 'a^': ['power', 1],
    'abc': ['symbol', 2], 'a2': ['symbol', 1], 'a?': ['foreign', 1], '{a, b}': ['foreign', 0], 'a ∩ b': ['foreign', 2], '[a]': ['foreign', 0], 'a^301': ['big', 1], '((a^99)^99)^99': ['big', 7], 'a^99999999999999999999': ['big', 1]
  };
  for (const [text, [kind, at]] of Object.entries(cases)) {
    const e = error(text);
    same([e?.kind, e?.at], [kind, at], text); assert.match(e.message, /^\p{Script=Greek}.*\.$/u, text); assert.ok(e.message.length < 150, e.message);
  }
  assert.equal(error('a*b*'.repeat(80)).kind, 'big'); same([error('0^31', bits).kind, error('(a)', ['a', '(']).kind, error('('.repeat(200)).kind], ['power', 'foreign', 'big']);
  assert.match(error('ab@').message, /Το @ μετά το «ab»/); assert.match(error("b$'x").message, /Το \$ μετά το «b»/); assert.match(error('a2').message, /\^2/); assert.match(error('ab+').message, /\^\+/);
  const keys = [...'ab∪|+*()^ε∅ ²⁺◦{}[]?,3en$@\\😀ςΣ'];
  for (let i = 0; i < 3000; i++) error(list(int(12)).map(() => pick(keys)).join(''));
  for (const strange of [undefined, null, 5, '\0', '\ud800']) error(strange); assert.equal(error('a', []).kind, 'symbol');
});

test('what a message tells you to write works in the alphabet of the player', () => {
  const hint = (text, alphabet) => { const [, name, says] = error(text, alphabet).message.match(/Το «([^»]+)» γράφεται (.+)\.$/); return [name, says, parse(says, alphabet)]; };
  const round = ['(', ')'], letters = { '(': round, 0: bits, a: ab, x: ['x'] };
  for (const alphabet of Object.values(letters)) assert.ok(A.isAll(toNFA(hint('*', alphabet)[2], alphabet)), alphabet.join());
  same(hint('*', round).slice(0, 2), ['οτιδήποτε', '[( ∪ )]*']);
  same([hint('0,1', bits), hint('{a, b}', ab), hint('(,)', round), hint('x,x', ['x'])].map(h => h.slice(0, 2)), [['0 ή 1', '(0 ∪ 1)'], ['a ή b', '(a ∪ b)'], ['( ή )', '[( ∪ )]'], ['x ή ε', '(x ∪ ε)']]);
  same([hint('(?', round)[1], hint('0?', bits)[1]], ['[( ∪ ε]', '(0 ∪ ε)']);
  /* A bracket is called by the name of what was typed. */
  for (const [text, kind] of [['[(', 'open'], ['(]', 'close'], ['[]', 'empty'], ['['.repeat(200), 'big']]) { const e = error(text, round); assert.equal(e.kind, kind); assert.match(e.message, /γκύλ/); assert.doesNotMatch(e.message, /παρ[εέ]νθ[εέ]σ/); }
  for (const text of ['(a', 'a)', '()']) assert.match(error(text).message, /αρ[εέ]νθ[εέ]σ/);
});

test('a symbol that JS keeps in two places is one symbol', () => {
  const bird = ['sym', '🐦'], birds = ['a', '🐦'], loop = { alphabet: birds, states: ['q'], start: 'q', finals: ['q'], moves: [['q', '🐦', 'q']] };
  same(parse('a🐦*', birds), ['cat', a, ['star', bird]]); same(parse('🐦³ | 🐦^2a', birds), ['or', ['cat', bird, bird, bird], ['cat', bird, bird, a]]);
  assert.equal(print(fromMachine(loop), birds), '🐦*'); same(parse('🐦*', birds), fromMachine(loop));
  /* It is as wide as any letter: a power is written from six on, and a word of 30 has 30 places. */
  for (const s of birds) assert.equal(print(['cat', ...Array(5).fill(['sym', s])]) + print(['cat', ...Array(6).fill(['sym', s])]), s.repeat(5) + s + '⁶');
  assert.ok(accepts(parse('(🐦🐦)*', birds), '🐦'.repeat(30))); assert.ok(!accepts(parse('(🐦🐦)*', birds), '🐦'.repeat(31)));
  same([error('🐦🐦)', birds).at, error('a🐦', ab).at, error('🐦ab', birds).at], [4, 1, 3]); assert.match(error('a🐦', ab).message, /Το 🐦 μετά το «a» .*\{a, b\}/);
  for (const half of ['\ud83d', '\udc26']) assert.equal(error(half, birds).kind, 'symbol');
  const swap = t => t[0] === 'sym' && t[1] === 'b' ? bird : t[0] === 'sym' ? t : [t[0], ...t.slice(1).map(swap)];
  for (let i = 0; i < 60; i++) { const t = swap(random(3)), m = toNFA(t, birds); sure(parse(print(t), birds), m, print(t)); sure(simplify(t), m, print(t)); sure(fromMachine(m), m, print(t)); }
});

test('invisible characters in pasted text are spaces', () => {
  for (const c of ['\u200b', '\u200c', '\u200d', '\u200e', '\u00ad', '\u2060', '\ufe0e', '\ufe0f', '\ufeff', '\u00a0', '\0']) {
    same(parse(`${c}a${c}b${c}`, ab), ['cat', a, b]); same(parse(`a∪${c}b^${c}{${c}2${c}}`, ab), ['or', a, ['cat', b, b]]);
    assert.equal(error(c).kind, 'empty'); assert.match(error(c + '*').message, /στην αρχή/); assert.equal(error(`a${c}@`).at, 2);
  }
  same(parse('🕊\ufe0f*', ['🕊']), ['star', ['sym', '🕊']]); same(parse('a\u200b', ['a', '\u200b']), ['cat', a, ['sym', '\u200b']]);
  /* A dove with its mark is two characters, so it is no symbol, as in automata.js, and the message does not say that it is. */
  assert.match(error('🕊\ufe0f', ['a', '🕊\ufe0f']).message, /αλφάβητο \{a\}/);
});

test('half-built expressions and alphabets: an empty place is ∅', () => {
  const holes = [null, undefined, 5, 'a', {}, [], ['?'], [null], ['sym'], ['sym', null], ['sym', ''], ['sym', 'ab'], ['sym', 7]], words = upTo(ab, 3);
  const all = (t, want) => {
    freeze(t); for (const w of words) assert.equal(accepts(t, w), accepts(want, w), w);
    same([print(t), size(t), symbols(t), toNFA(t), toNFA(t, ab), simplify(t)], [print(want), size(want), symbols(want), toNFA(want), toNFA(want, ab), simplify(want)]);
  };
  for (const hole of holes) { all(hole, none); all(['star', hole], ['star', none]); all(['cat', a, hole], ['cat', a, none]); all(['or', hole, ['star', ['or', b, hole]]], ['or', none, ['star', ['or', b, none]]]); }
  all(['star'], ['star', none]); all(['or'], none); all(['cat'], eps); assert.equal(print(['cat', a, null]), 'a∅');
  const m = { alphabet: ['a', null], states: ['q'], start: 'q', finals: ['q'], moves: [] };
  same(fromMachine(m), eps); same(fromMachine({ ...m, alphabet: [undefined, '', 'a', 3], moves: [['q', 'a', 'q'], ['q', null, 'q']] }), ['star', a]);
  same(parse('Σ*', ['a', null, 'b']), ['star', ['or', a, b]]); assert.match(error('c', ['a', null]).message, /\{a\}/); assert.equal(error('a', null).kind, 'symbol');
});

test('a message about what is in front names what is in front', () => {
  const says = (text, alphabet) => error(text, alphabet).message.match(/γράφεται (.+)\.$/)[1];
  for (const [text, want] of Object.entries({ 'b?': '(b ∪ ε)', 'ab?': '(b ∪ ε)', 'a(ab)?': '(ab ∪ ε)', '(a ∪ b)?': '(a ∪ b ∪ ε)', 'b*?': '(b* ∪ ε)', '?': '(a ∪ ε)', 'b ∪ ?': '(a ∪ ε)', 'b^n': 'b*', '(ab)ⁿ': '(ab)*', 'b^': 'b*' })) { assert.equal(says(text), want, text); parse(want, ab); }
  assert.match(error('(ab)^n').message, /όπως \(ab\)\^3\./); assert.match(error('b^n').message, /όπως b\^3\./); assert.match(error('^n').message, /όπως a\^3\./);
  /* Too long to repeat in a message */
  const long = '(' + 'ab ∪ ba ∪ '.repeat(9) + 'a)'; assert.equal(says(long + '?'), '(… ∪ ε)'); assert.equal(says(long + '^n'), 'με *'); assert.ok(error(long + '^n').message.length < 150);
  assert.equal(says('🐦?', ['a', '🐦']), '(🐦 ∪ ε)');
});

test('print writes only the parentheses it needs, and parse reads it back', () => {
  for (const text of ['b*a(b*ab*a)*b*', '(a ∪ b)*', '(ab)*', '(a*)*', 'a ∪ ba', 'a(a ∪ b)', 'ε ∪ ∅*', '(a ∪ b)³', 'a⁶a*', 'aaa']) assert.equal(print(parse(text, ab)), text);
  assert.equal(print(parse('((a)(b)) ∪ ((a ∪ (b)))', ab)), 'ab ∪ a ∪ b'); assert.equal(print(parse('(ab)^3 a^10', ab)), 'abababa¹⁰'); assert.equal(print(parse('(abb)^4', ab)), '(abb)⁴');
  for (let i = 0; i < 300; i++) { const t = random(4); same([...language(parse(print(t), ab), 5)].sort(), [...language(t, 5)].sort(), JSON.stringify(t)); }
  same([size(parse('ab* ∪ ε', ab)), size(a), size(['star', ['or', a, b]])], [5, 1, 4]); same(symbols(parse('b*ab', ab)), ab);
});

test('print over an alphabet that has the signs of the notation as letters', () => {
  const sym = s => ['sym', s], star = t => ['star', t], back = (t, alphabet) => { const text = print(t, alphabet); same(A.differ(toNFA(parse(text, alphabet), alphabet), toNFA(t, alphabet)), null, text); return text; };
  assert.equal(back(star(sym('x')), ['x', '*']), 'x⋆'); assert.equal(back(['cat', sym('*'), star(a)], ['*', 'a']), '*a⋆'); assert.equal(back(star(a), ab), 'a*');
  assert.equal(back(['or', eps, sym('∪'), none], ['∪', 'ε', '∅']), 'ϵ | ∪ | Ø'); assert.equal(back(['or', a, sym(' ')], ['a', ' ']), 'a∪ ');
  assert.equal(back(['cat', ...Array(6).fill(a), sym('²')], ['a', '²']), 'aaaaaa²');
  assert.equal(back(star(['or', sym('x'), sym('('), ['cat', sym('*'), sym(')')]]), ['x', 'y', '+', '*', '(', ')']), '[x ∪ ( ∪ *)]⋆');
  /* No brackets left: only what needs a group cannot be written. */
  const all = ['(', ')', '[', ']'], pair = ['cat', sym('('), sym(')')];
  assert.equal(print(star(pair), all), null); assert.equal(print(star(sym('*')), [...'*⋆∗＊']), null); assert.equal(print(['cat', eps, eps], [...'εϵɛ']), null);
  back(star(sym('(')), all); back(['cat', ...Array(5).fill(pair)], all); back(['cat', star(sym('[')), star(sym('['))], all);
  sure(simplify(star(['or', pair, sym('['), sym(']')])), toNFA(star(['or', pair, sym('['), sym(']')]), all));
  const odd = [...'a*∪ε∅ ²()+^'], swap = t => t[0] === 'sym' ? sym(pick(odd)) : t[0] === 'eps' || t[0] === 'none' ? t : [t[0], ...t.slice(1).map(swap)];
  for (let i = 0; i < 150; i++) back(swap(random(3)), odd);
  /* The messages write in the same signs. */
  const says = error('⋆', ['x', '*']).message.match(/γράφεται (.+)\.$/)[1]; assert.ok(A.isAll(toNFA(parse(says, ['x', '*']), ['x', '*'])), says);
});

test('accepts and toNFA are L(α) as the slides define it', () => {
  const words = upTo(ab, 5);
  for (let i = 0; i < 110; i++) {
    const t = random(4), L = language(t, 5), m = freeze(toNFA(t, ab));
    assert.ok(!A.problems(m).some(p => !['missing', 'double'].includes(p.kind)), JSON.stringify(t));
    for (const w of words) { assert.equal(accepts(t, w), L.has(w), print(t) + ' ' + w); assert.equal(A.accepts(m, w), L.has(w), print(t) + ' ' + w); }
  }
  assert.equal(accepts(parse('(aa)*', ab), 'a'.repeat(100)), true); assert.equal(accepts(parse('(aa)*', ab), 'a'.repeat(101)), false); assert.equal(accepts(a, 'x'), false);
  same(toNFA(parse('ab', ab)), { alphabet: ab, states: ['q0', 'q1', 'q2'], start: 'q0', finals: ['q2'], moves: [['q0', 'a', 'q1'], ['q1', 'b', 'q2']] });
});

/* A random machine. A messy one has ε moves, long labels, and states and symbols that do not exist. */
function machine(n, alphabet, messy) {
  const states = list(n).map(i => 'q' + i), any = () => messy && rnd() < .05 ? 'x' : pick(states);
  const moves = messy ? list(int(n * 3)).map(() => [any(), rnd() < .15 ? '' : pick(alphabet) + (rnd() < .15 ? pick([...alphabet, 'z']) : ''), any()]) : states.flatMap(p => alphabet.map(s => [p, s, pick(states)]));
  return freeze({ alphabet, states, start: messy && rnd() < .05 ? null : 'q0', finals: states.filter(() => rnd() < .3), moves });
}

test('fromMachine describes exactly the language of the machine', () => {
  for (let i = 0; i < 160; i++) { const m = machine(1 + int(6), pick([ab, ab, ['a'], ['a', 'b', 'c']]), i % 2); sure(fromMachine(m), m, JSON.stringify(m)); }
  for (let i = 0; i < 12; i++) { const m = machine(12, ab, i % 2); sure(fromMachine(m), m, JSON.stringify(m)); }
  const empty = { alphabet: [], states: [], start: null, finals: [], moves: [] };
  same([fromMachine(empty), fromMachine({ ...empty, states: ['q'], start: 'q', finals: ['q'] })], [none, eps]);
  /* A move whose label is not chosen yet is never taken. */
  for (const label of [null, undefined, 5, {}, ['a']]) {
    const half = { alphabet: ab, states: ['q', 'r'], start: 'q', finals: ['r'], moves: [['q', 'a', 'r'], ['r', label, 'q'], ['q', label, 'r']] };
    same(fromMachine(half), a); assert.equal(print(fromMachine({ ...half, finals: ['q'], moves: [['q', label, 'q'], ['q', 'a', 'q']] })), 'a*'); same(fromMachine({ ...half, finals: ['q'], moves: [['q', label, 'q']] }), eps);
  }
  const long = toNFA(parse('a^92(aa)*', ab)); sure(fromMachine(long), long);
  assert.equal(fromMachine(toNFA(parse('a^200', ab))), null); assert.equal(fromMachine(machine(12, ab), { limit: 3 }), null);
});

test('fromMachine is as short as what a person writes', () => {
  const L = {
    'b* ∪ b*ab*': 8, 'b*a(b*ab*a)*b*': 12, '(0 ∪ 10*10*1)*': 12, '(0 ∪ 1)*11(0 ∪ 1)*': 14, '(0 ∪ 10)*(1 ∪ ε)': 12, '(a ∪ b)*a(a ∪ b)(a ∪ b)': 17, 'aa*bb* ∪ bb*aa*': 13, '(aa*bb*a ∪ bb*aa*b)(a ∪ b)*': 23,
    '(00 ∪ 11 ∪ (01 ∪ 10)(00 ∪ 11)*(01 ∪ 10))*': 31, '(0 ∪ 1(01*0)*1)*': 14, '(b ∪ abb)*': 8, '(a ∪ c)* ∪ (b ∪ c)*': 13, '(ε ∪ b)(ab)*(ε ∪ a)': 15, 'a*b*a*b*': 8, 'ε ∪ a(a ∪ b)*': 6, '(b ∪ ab*ab*a)* ∪ (a ∪ ba*ba*b)*': 25,
    'ε ∪ a ∪ b ∪ (ab ∪ ba ∪ (aa ∪ bb)(a ∪ b))(a ∪ b)*': 32, '(aa)*(ε ∪ ab)(bb)*': 16, 'b*(a ∪ bbb*)*b*': 13, 'b(ab*)*ba': 9, 'b*(aa)*b*': 9, 'bba*b*a*b': 9
  };
  for (const [text, most] of Object.entries(L)) {
    const alphabet = text.includes('0') ? bits : text.includes('c') ? ['a', 'b', 'c'] : ab, t = parse(text, alphabet), m = A.minimize(toNFA(t, alphabet)), r = fromMachine(m), short = print(r).replace(/ /g, '');
    sure(r, m, text); assert.ok(short.length <= most, `${text} became ${short}`);
    assert.ok(size(simplify(t)) <= size(t), text); sure(simplify(t), m, text);
  }
  const even = { alphabet: ab, states: ['p', 'q'], start: 'p', finals: ['p'], moves: [['p', 'a', 'q'], ['q', 'a', 'p'], ['p', 'b', 'p'], ['q', 'b', 'q']] };
  assert.equal(print(fromMachine(even)), '(b ∪ ab*a)*'); for (const w of upTo(ab, 6)) assert.equal(accepts(fromMachine(even), w), count(w, 'a') % 2 === 0);
});

test('simplify keeps the language and never makes it longer', () => {
  const to = { '(a ∪ a*)*': 'a*', '∅*': 'ε', 'a∅ ∪ b': 'b', 'ε ∪ aa*': 'a*', '(a*b*)*': '(a ∪ b)*', 'a ∪ ab ∪ abb*': 'ab*', '(ε ∪ a)(ε ∪ a)a*': 'a*', '(ab)*a ∪ (ab)*': '(ab)*(ε ∪ a)' };
  for (const [text, short] of Object.entries(to)) assert.equal(print(simplify(parse(text, ab))), short);
  const own = 'ba ∪ b ∪ a ∪ ε'; assert.equal(print(simplify(parse(own, ab))), own); assert.equal(print(fromMachine(toNFA(parse(own, ab)))), 'ε ∪ a ∪ b ∪ ba');
  const width = t => print(t).replace(/ /g, '').length, check = t => {
    const s = simplify(t), about = `${print(t)} became ${print(s)}`;
    assert.ok(size(s) <= size(t) && width(s) <= width(t), about); sure(s, toNFA(t, ab), about);
  };
  /* Fewer characters but more symbols and signs, or fewer only with the powers written out */
  for (const text of ['a(a ∪ (ab)*)', '((ba ∪ a)b)*', '((ba)* ∪ b*)b', 'a(a ∪ ε)²', '(a*(b ∪ ε))³a*', '(a ∪ b)a']) { const t = parse(text, ab); same(simplify(t), t, text); }
  for (let i = 0; i < 80; i++) check(random(4));
  for (let i = 0; i < 150; i++) check(random(3));
});
