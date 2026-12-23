import test from 'node:test';
import assert from 'node:assert/strict';
import { diagonal, fill, finitelyMany, grow, integer, integerIndex, pair, solve, subset, subsetIndex, unpair } from '../src/theory/sets.js';
import { reverse, upTo } from '../src/theory/words.js';

const same = assert.deepEqual, list = n => Array.from({ length: n }, (_, i) => i), AB = ['a', 'b'];
let seed = 25;
const int = n => { seed = seed * 48271 % 2147483647; return seed % n; };
const mix = s => { for (let i = s.length - 1; i > 0; i--) { const j = int(i + 1); [s[i], s[j]] = [s[j], s[i]]; } return s; };

/* ---------- Against ℕ ---------- */

test('ℕ × ℕ goes along the diagonals, and the sixth pair is (2, 0), not the (2, 1) of the slide', () => {
  same(list(10).map(pair), [[0, 0], [0, 1], [1, 0], [0, 2], [1, 1], [2, 0], [0, 3], [1, 2], [2, 1], [3, 0]]);
  for (const n of [...list(2000), 1e9, 2 ** 52]) same(unpair(...pair(n)), n);
  for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) same(pair(unpair(i, j)), [i, j]);
});

test('ℤ in the order of the slides', () => {
  same(list(7).map(integer), [0, 1, -1, 2, -2, 3, -3]);
  for (const n of list(500)) same(integerIndex(integer(n)), n);
});

test('finite subsets of ℕ are the bits of a number', () => {
  same([0, 1, 2, 5, 13].map(subset), [[], [0], [1], [0, 2], [0, 2, 3]]);
  for (const n of [...list(500), 2 ** 40 + 1, Number.MAX_SAFE_INTEGER]) same(subsetIndex(subset(n)), n);
  same(subsetIndex([3, 0, 3]), 9);
});

test('what is not a natural number gives null', () => {
  for (const bad of [-1, .5, NaN, Infinity, '3', null, undefined, 2 ** 53]) same([pair(bad), integer(bad), subset(bad), unpair(bad, 0)], [null, null, null, null]);
  same([integerIndex(.5), subsetIndex([53]), subsetIndex([-1]), unpair(2 ** 40, 2 ** 40)], [null, null, null, null]);
});

test('the diagonal differs from every row', () => {
  /* The table of the slides, 1, σ. 17. */
  same(diagonal(['0000000', '0010000', '0110030', '0805000']), { row: '1126', at: [0, 1, 2, 3] });
  same(diagonal([[true, false], [true, true]]).row, [false, false]);
  same(diagonal(['aab', 'bbb', 'aba'], 'ab').row, 'bab');
  for (let k = 0; k < 200; k++) {
    const n = 1 + int(8), rows = list(n).map(() => list(n).map(() => int(10)).join('')), { row, at } = diagonal(rows, '12345678');
    rows.forEach((r, i) => assert.notEqual(r[at[i]], row[at[i]]));
    assert.match(row, /^[1-8]+$/);
  }
  same(diagonal([]).at, []);
});

test('a row or a place of the table that is not filled in yet is no crash', () => {
  same(diagonal([null, '01']), { row: '00', at: [0, 1] });
  same([diagonal(['01', undefined]).row, diagonal([null]).row, diagonal([null, '35'], '12345678').row], ['10', '0', '16']);
  same([diagonal([null, [true, true]]).row, diagonal([[1, 0], null]).row, diagonal([[null, true], [true, true]]).row], [[false, false], [0, 0], [false, false]]);
});

/* ---------- Word equations ---------- */

/* Straight from the definition: put the words in and compare. */
const say = (side, v) => side.replace(/([A-Z])('?)/g, (_, x, back) => back ? reverse(v[x]) : v[x]);
const naive = (l, r, names, n) => [...names].reduce((all, x) => all.flatMap(v => upTo(AB, n).map(w => ({ ...v, [x]: w }))), [{}]).filter(v => say(l, v) === say(r, v));
const keys = all => all.map(v => JSON.stringify(Object.entries(v).sort())).sort();
const holds = (l, r, family, given = {}) => { for (let n = 0; n < 8; n++) { const v = { ...given, ...grow(family, n, given) }; same(fill(l, v), fill(r, v), `${l} = ${r}, n = ${n}`); } };

test('solve finds the words', () => {
  same([...solve('Xba', 'abX', AB, 6)], [{ X: 'a' }, { X: 'aba' }, { X: 'ababa' }]);
  same([...solve("U'ab", 'baU', AB, 3)], naive("U'ab", 'baU', 'U', 3));
  same([...solve('aX', 'Xb', AB, 8)], []);
  same(solve('X', 'X', AB, 14, 10).cut, true);
  same(fill("(aXY)'", { X: 'ab', Y: 'b' }), 'bbaa');
  same(fill('X^R ε a', { X: 'ab' }), 'baa');
});

/* Every question 4 with a word equation, 2008 to 2026. A word of «Έστω w» is given. */
const EXAMS = [
  ['2008-02', 'aX', 'Xb', '', 'none'], ['2008-09, 2016-09', 'XaY', 'YbX', '', 'none'], ['2017-06', 'XYa', 'bYX', '', 'none'],
  ['2018-06', "(aXY)'", "Y'X'a", '', 'infinite'], ['2019-06', 'XY', 'YX', 'X', 'infinite'], ['2019-09', 'XaY', 'YbX', 'X', 'none'],
  ['2021-06 13:00 and 15:00', 'UW', "W'U'", 'W', 'infinite'], ['2021-09', 'WU', 'UW', 'W', 'infinite'], ['2022-06', "W'U", "U'W", 'W', 'infinite'],
  ['2023-09', 'UUVabbV', 'VUaabVU', '', 'none'], ['2024-06', "U'ab", 'baU', '', 'infinite'], ['2025-06', "W'ba", 'baW', '', 'finite'],
  ['2025-09', 'Wba', 'abW', '', 'infinite'], ['2026-06', "WW'", "W'W", '', 'infinite'], ['quiz', 'aW', 'bW', '', 'none'],
];
for (const [year, l, r, given, verdict] of EXAMS) test(`${year}: ${l} = ${r} ${verdict}`, () => {
  const got = finitelyMany(l, r, AB, 6, given);
  same(got?.verdict, verdict);
  for (const w of given ? upTo(AB, 4) : ['']) {
    if (got.family) holds(l, r, got.family, given ? { [given]: w } : {});
    if (given) same(finitelyMany(...[l, r].map(s => s.replaceAll(given + "'", reverse(w)).replaceAll(given, w))).verdict, verdict, 'for ' + w);
  }
});

test('2025-06: the only word is ε', () => {
  same(finitelyMany("W'ba", 'baW'), { verdict: 'finite', solutions: [{ W: '' }], why: 'clash', from: 1, of: 'W', at: -1, letters: ['b', 'a'] });
});

test('it says null when it cannot be certain', () => {
  /* Some W have infinitely many (a), others none (aabbab…), so there is no one answer. */
  same(finitelyMany('WU', "UW'", AB, 6, 'W'), null);
  same([finitelyMany('aU', 'Ua').verdict, finitelyMany('aabbabU', 'Ubabbaa').verdict], ['infinite', 'none']);
});

test('random equations agree with trying every word', () => {
  for (let k = 0; k < 350; k++) {
    const two = int(3) === 0, names = two ? 'XY' : 'X', u = [...names, ...list(int(2)).map(() => names[int(names.length)])].map(x => x + (int(3) ? '' : "'")), base = list(int(4)).map(() => AB[int(2)]);
    const l = mix([...u, ...base]).join(''), r = mix([...u.map(x => int(3) ? x : x.length > 1 ? x[0] : x + "'"), ...base]).join(''), n = two ? 3 : 6;
    const slow = naive(l, r, names, n), fast = solve(l, r, AB, n), got = finitelyMany(l, r);
    if (!fast.cut) same(keys(fast), keys(slow), `${l} = ${r}`);
    if (!two) assert.ok(got, `${l} = ${r} has one unknown`);
    if (got?.verdict === 'infinite') { holds(l, r, got.family); same(new Set(list(8).map(i => JSON.stringify(grow(got.family, i)))).size, 8); }
    else if (got) {
      const all = new Set(keys(got.solutions ?? []));
      same(got.verdict === 'none', !all.size);
      for (const s of keys(slow)) assert.ok(all.has(s), `${l} = ${r} misses ${s}`);
      for (const s of got.solutions ?? []) same(say(l, s), say(r, s));
    }
  }
});

test('Greek letters that look Latin are Latin, unless they are in the alphabet', () => {
  /* On the left as it comes from a Greek keyboard. */
  for (const [l, r, L, R] of [['Χab', 'abX', 'Xab', 'abX'], ['Xα', 'aX', 'Xa', 'aX'], ['Χβα', 'αβΧ', 'Xba', 'abX'], ['ΧΥ', 'YX', 'XY', 'YX'], ['Χ^Ρab', 'baX', "X'ab", 'baX']]) {
    same(solve(l, r, AB, 4), solve(L, R, AB, 4), l);
    same(finitelyMany(l, r, AB), finitelyMany(L, R, AB), l);
  }
  same(finitelyMany('ΧU', 'UX', AB, 6, 'Χ'), finitelyMany('XU', 'UX', AB, 6, 'X'));
  same(fill('Χ^Ρα', { Χ: 'aβ' }), 'baa');
  same(grow({ U: ["X'", 'X', ''] }, 2, { Χ: 'ab' }), { U: 'baabab' });
  same(grow({ Χ: ['', 'Υ', ''] }, 2, { Y: 'ab' }), { X: 'abab' });
  const greek = ['α', 'β'];
  same([...solve('Χα', 'αX', greek, 2)], [{ X: '' }, { X: 'α' }, { X: 'αα' }]);
  same(fill('Xα', { X: 'β' }, greek), 'βα');
  same(grow(finitelyMany('Χβα', 'αβX', greek).family, 2), { X: 'αβαβα' });
});

test('a power writes the part before it that many times', () => {
  /* 1, σ. 8. */
  same(fill('(01)^3', {}), '010101');
  for (const side of ['X^2', 'X²', 'X^{2}', 'X^(2)', 'X ^ 2', '(X)^2', 'X^{ 2 }', "X'^2'", 'X^1X¹']) same(fill(side, { X: 'ab' }), 'abab', side);
  same([fill("(aX)^2'", { X: 'ab' }), fill('((ab)²a)^2', {}), fill('a^12b¹⁰', {}), fill('aX^0b', { X: 'ab' }), fill('aε^3', {}), fill("aε'^2", {})], ['baabaa', 'ababaababa', 'a'.repeat(12) + 'b'.repeat(10), 'ab', 'a', 'a']);
  same(finitelyMany('X^2', 'XX', AB).verdict, 'infinite');
  same([...solve('X²', 'abab', AB, 4)], [{ X: 'ab' }]);
  for (const [l, r, L, R] of [["X^2a", "aX'²", 'XXa', "aX'X'"], ['(aX)^2', 'XaXa', 'aXaX', 'XaXa'], ['X^3', 'a^6', 'XXX', 'aaaaaa'], ['(ab)^2X', 'X(ba)^2', 'ababX', 'Xbaba'], ['X^2Y', 'YX^2', 'XXY', 'YXX']]) {
    same(solve(l, r, AB, 3), solve(L, R, AB, 3), l);
    same(finitelyMany(l, r), finitelyMany(L, R), l);
  }
});

test('a power 0 is ε, and its unknown can be anything', () => {
  same([...solve('X^0', '', AB, 1)], [{ X: '' }, { X: 'a' }, { X: 'b' }]);
  same([finitelyMany('X^0a', 'a').verdict, finitelyMany('X^0a', 'b').verdict, finitelyMany('(XY)⁰Xa', 'aX').verdict], ['infinite', 'none', 'infinite']);
});

test('a sign that is in the alphabet is a letter', () => {
  const odd = ['a', '^', '2', '²', '`'];
  same(fill('a^2²`', {}, odd), 'a^2²`');
  for (const c of ['^', '²', '`']) {
    same([...solve('X', 'a' + c, odd, 2)], [{ X: 'a' + c }]);
    same(grow(finitelyMany(c + 'X', 'X' + c, odd).family, 3), { X: c.repeat(3) });
  }
});

test('an unclear power gives no answer, not a wrong one', () => {
  for (const side of ['X^n', 'Xⁿ', 'X^', 'X^*', 'X⁺', 'X^-1', 'X^101a^3', 'X^' + '9'.repeat(400), '((X^99)^99)^99', 'X^60'.repeat(3)]) {
    same([fill(side, { X: 'a' }), finitelyMany(side, 'X'), finitelyMany('X', side)], [null, null, null], side);
    const none = solve(side, 'X');
    same([none.length, none.cut], [0, true], side);
  }
  /* Is it 31 times, or 3 times and then a 1? */
  const bits = ['0', '1'];
  same([fill('(01)^31', {}, bits), fill('(01)^{31}', {}, bits), fill('(01)^3 1', {}, bits), fill('0^1', {}, bits)], [null, '01'.repeat(31), '0101011', '0']);
  same(fill('X^100', { X: 'a'.repeat(1e6) }), null);
});

test('every accent key that looks like the apostrophe means backwards', () => {
  for (const c of ["'", '′', '’', '‘', '´', '`', '΄', '^R', '^Ρ', '^{R}', 'ᴿ']) {
    same([...solve('X' + c, 'ab', AB)], [{ X: 'ba' }], c);
    same([fill('(aX)' + c, { X: 'ab' }), fill('X' + c + c, { X: 'ab' }), finitelyMany('X' + c + 'ba', 'baX').verdict], ['baa', 'ab', 'finite'], c);
  }
});

test('an unknown that is not filled in yet counts as ε', () => {
  for (const values of [{ X: null }, { X: undefined }, { X: '' }, {}, null, undefined]) same([fill('aX', values), fill("aX'", values), fill("(aX)'b", values)], ['a', 'a', 'ab']);
  same(grow({ U: ["W'", 'a', ''] }, 2, { W: null }), { U: 'aa' });
});

test('characters that nobody sees change nothing', () => {
  for (const c of '\u200b\u200c\u200d\u00ad\u2060\u200e\u202a\ufe0e\ufe0f\ufeff\u00a0\u0000\u034f') {
    const about = 'U+' + c.charCodeAt(0).toString(16);
    same(fill(`a${c}b`, {}), 'ab', about);
    same(fill(`X^${c.trim()}R${c}'b`, { X: 'ab' }), 'abb', about);
    same(solve(`X${c}a`, 'aX', AB, 1), solve('Xa', 'aX', AB, 1), about);
    same(finitelyMany(`X${c}a`, 'aX', AB), finitelyMany('Xa', 'aX', AB), about);
  }
  same(finitelyMany('X\u200ba', 'aX').verdict, 'infinite');
  same([fill("X'b", { X: 'a\u200bb\ufe0f' }), grow({ U: ['', 'W\u200b', ''] }, 2, { W: 'a\u00ad' }).U], ['bab', 'aa']);
});

test('a family has a member for every natural number that is not too long', () => {
  const family = { X: ['', 'ab', 'a'] };
  for (const n of [-1, .5, NaN, Infinity, null, undefined, '2', 1e9, 2 ** 53]) same(grow(family, n), null, String(n));
  same([grow(family, 0), grow(family, 2)], [{ X: 'a' }, { X: 'ababa' }]);
  same(grow(family, 499999).X.length, 999999);
  same([grow(family, 500000), grow({ U: ['', 'W', ''] }, 1e6, { W: 'ab' })], [null, null]);
  same(grow({ X: ['ab', '', ''] }, 1e9), { X: 'ab' });
});

test('strange input does no harm', () => {
  for (const [l, r] of [['', ''], [')(', "'X'"], ['((X', 'X))'], [null, undefined], ['Xc', 'cX'], ['π', 'X'], ['X', '']]) { solve(l, r); finitelyMany(l, r); }
  for (const max of [-1, 0, NaN, Infinity, 1e9]) { solve('XY', 'YX', AB, max); finitelyMany('XYab', "Y'bXa", AB, max); }
  same(solve('X', 'X', [], 5), [{ X: '' }]);
});
