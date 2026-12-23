import test from 'node:test';
import assert from 'node:assert/strict';
import { upTo } from '../src/theory/words.js';
import * as FA from '../src/theory/automata.js';
import * as P from '../src/theory/pumping.js';

const same = assert.deepEqual, { regular, contextFree } = P;
const equal = (...letters) => w => { const n = w.length / letters.length; return w === letters.map(s => s.repeat(Math.floor(n))).join(''); };
const anbn = equal('a', 'b'), anbncn = equal('a', 'b', 'c'), palindrome = w => w === [...w].reverse().join('');
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/* The two lemmas once more, straight from the slides and with no shortcuts: every way to cut a word anywhere, then the conditions. */
const cut = (word, k) => k === 1 ? [[word]] : range(0, word.length).flatMap(i => cut(word.slice(i), k - 1).map(rest => [word.slice(0, i), ...rest]));
const LEMMA = {
  regular: { cuts: (w, p) => w.length < p ? [] : cut(w, 3).filter(([x, y]) => y !== '' && x.length + y.length <= p).map(([x, y, z]) => ({ x, y, z })), pump: ({ x, y, z }, i) => x + y.repeat(i) + z },
  contextFree: { cuts: (w, p) => w.length <= p ? [] : cut(w, 5).filter(([, v, , y]) => v !== '' || y !== '').map(([u, v, x, y, z]) => ({ u, v, x, y, z })), pump: ({ u, v, x, y, z }, i) => u + v.repeat(i) + x + y.repeat(i) + z }
};
const resists = (kind, has, split, max) => range(0, max).find(i => !has(LEMMA[kind].pump(split, i))) ?? Infinity;
const sorted = list => list.map(s => JSON.stringify(s)).sort();

test('the cuts are those of the course, each one once', () => {
  for (const kind of ['regular', 'contextFree']) for (const w of ['', 'a', 'ab', 'abcde']) for (const p of range(0, 6))
    same(sorted(P[kind].splits(w, p)), sorted(LEMMA[kind].cuts(w, p)), `${kind} ${w} ${p}`);
  same(regular.splits('ab', 2), [{ x: '', y: 'a', z: 'b' }, { x: '', y: 'ab', z: '' }, { x: 'a', y: 'b', z: '' }]);
});

test('the word must be long enough: |w| ≥ p in lecture 4, |w| > p in lecture 6', () => {
  assert.equal(regular.splits('aab', 3).length, 6);
  same(regular.splits('aab', 4), []);
  same(contextFree.splits('aab', 3), []);
  assert.ok(contextFree.splits('aab', 2).length);
});

test('nothing in the course bounds |vxy|, so the opponent may take the two ends of the word', () => {
  assert.ok(contextFree.splits('abcde', 1).some(s => s.v === 'a' && s.x === 'bcd' && s.y === 'e'));
});

test('a symbol like 🐦 is never cut in two, and counts as one', () => {
  same(regular.splits('🐦a', 1), [{ x: '', y: '🐦', z: 'a' }]);
  same(regular.splits('🐦', 2), []);
  same(contextFree.splits('🐦', 0), [{ u: '', v: '', x: '', y: '🐦', z: '' }, { u: '', v: '🐦', x: '', y: '', z: '' }]);
  same(contextFree.splits('🐦🐦', 2), []);
  assert.equal(regular.beats(w => /^(🐦)*$/u.test(w), '🐦🐦', 1), false);
  /* The same duel with other letters: 🐦 for a and 🥐 for b. They share their first half in JS. */
  const paint = text => text.replaceAll('a', '🐦').replaceAll('b', '🥐'), plain = text => text.replaceAll('🐦', 'a').replaceAll('🥐', 'b');
  for (const kind of ['regular', 'contextFree']) for (const w of upTo(['a', 'b'], 5)) for (const p of [1, 2, 4]) {
    assert.equal(plain(JSON.stringify(P[kind].splits(paint(w), p))), JSON.stringify(P[kind].splits(w, p)), `${kind} ${w} ${p}`);
    for (const has of [anbn, palindrome]) assert.equal(plain(JSON.stringify(P[kind].opponent(v => has(plain(v)), paint(w), p))), JSON.stringify(P[kind].opponent(has, w, p)), `${kind} ${w} ${p}`);
  }
  /* The usual max and the longest word count symbols too. */
  const s = { x: '🐦', y: '🐦', z: '' };
  assert.equal(regular.escape(w => w.length <= 2 * 15, s), null);
  assert.equal(regular.escape(w => w.length <= 2 * 14, s), 14);
  assert.equal(regular.pump(s, 999999).length, 2e6);
  assert.equal(regular.pump(s, 1e6), null);
});

test('pumping', () => {
  const s = { x: 'a', y: 'ab', z: 'b' }, t = { u: 'a', v: 'b', x: 'c', y: 'd', z: 'e' };
  same(range(0, 2).map(i => regular.pump(s, i)), ['ab', 'aabb', 'aababb']);
  same(range(0, 2).map(i => contextFree.pump(t, i)), ['ace', 'abcde', 'abbcdde']);
  for (const kind of ['regular', 'contextFree']) for (const split of P[kind].splits('abba', 2)) assert.equal(P[kind].pump(split, 1), 'abba');
});

test('escape is the first i that leaves', () => {
  assert.equal(regular.escape(anbn, { x: '', y: 'a', z: 'abb' }), 0);
  assert.equal(regular.escape(w => w.length < 6, { x: '', y: 'aa', z: 'b' }), 3);
  assert.equal(regular.escape(w => w.length < 6, { x: '', y: 'aa', z: 'b' }, 2), null);
  assert.equal(regular.escape(() => true, { x: '', y: 'a', z: '' }), null);
  assert.equal(contextFree.escape(anbn, { u: 'a', v: 'a', x: '', y: 'b', z: 'b' }), null);
  assert.equal(contextFree.escape(anbn, { u: 'a', v: 'ab', x: '', y: '', z: 'b' }), 2);
});

test('the example of lecture 4: aᵖbᵖ beats everyone, (ab)ᵖ does not even get to play', () => {
  for (const p of range(1, 9)) {
    assert.equal(regular.beats(anbn, 'a'.repeat(p) + 'b'.repeat(p), p), true);
    assert.equal(regular.opponent(anbn, 'ab'.repeat(p + 1), p), null);
  }
});

test('the example of lecture 6: aᵐbᵐcᵐ with m > K/3', () => {
  for (const K of range(1, 9)) {
    const m = Math.floor(K / 3) + 1;
    assert.equal(contextFree.beats(anbncn, 'a'.repeat(m) + 'b'.repeat(m) + 'c'.repeat(m), K), true);
    assert.equal(contextFree.beats(anbn, 'a'.repeat(K) + 'b'.repeat(K), K), false);
  }
});

test('a weak word loses: the opponent finds the one cut that holds', () => {
  /* A palindrome of one letter stays a palindrome. */
  same(regular.opponent(palindrome, 'aaa', 2), { x: '', y: 'a', z: 'aa' });
  assert.equal(regular.beats(palindrome, 'aaa', 2), false);
  assert.equal(regular.beats(palindrome, 'aabaa', 2), true);
  const cut = contextFree.opponent(palindrome, 'aabaa', 3);
  assert.equal(contextFree.escape(palindrome, cut), null);
});

test('a word that may not be played beats nobody', () => {
  for (const kind of ['regular', 'contextFree']) {
    assert.equal(P[kind].opponent(anbn, 'aab', 2), null);
    assert.equal(P[kind].beats(anbn, 'aab', 2), false);
    assert.equal(P[kind].opponent(anbn, 'ab', 5), null);
    assert.equal(P[kind].beats(anbn, 'ab', 5), false);
    assert.equal(P[kind].beats(anbn, '', 0), false);
    assert.equal(P[kind].beats(() => false, 'ab', 1), false);
  }
});

test('the opponent is perfect: nobody who looks at every cut does better', () => {
  const alphabet = ['a', 'b'];
  const games = {
    anbn, palindrome,
    squares: w => w.slice(0, w.length / 2) === w.slice(w.length / 2),
    short: w => w.length < 7,
    'even a': w => (w.split('a').length - 1) % 2 === 0,
    'prime length': w => w.length > 1 && !range(2, w.length - 1).some(d => w.length % d === 0),
    'ab somewhere': w => w.includes('ab')
  };
  for (const [name, has] of Object.entries(games)) for (const [kind, n] of [['regular', 6], ['contextFree', 4]]) for (const w of upTo(alphabet, n).filter(has)) for (const p of kind === 'regular' ? range(1, w.length) : [1, w.length - 1]) {
    const all = LEMMA[kind].cuts(w, p), split = P[kind].opponent(has, w, p), where = `${name} ${kind} ${w} ${p}`;
    if (!all.length) { assert.equal(split, null, where); continue; }
    const max = 2 * w.length + 12, best = Math.max(...all.map(s => resists(kind, has, s, max)));
    assert.ok(all.some(s => JSON.stringify(s) === JSON.stringify(split)), where);
    assert.equal(resists(kind, has, split, max), best, where);
    assert.equal(P[kind].beats(has, w, p), best < Infinity, where);
  }
});

test('nobody beats a machine: a word with as many letters as it has states always has a loop', () => {
  let seed = 11;
  const int = n => { seed = seed * 48271 % 2147483647; return seed % n; };
  for (let k = 0; k < 40; k++) {
    const n = 1 + int(6), states = range(1, n).map(i => 'q' + i);
    const m = { alphabet: ['a', 'b'], states, start: 'q1', finals: states.filter(() => int(2)), moves: states.flatMap(q => ['a', 'b'].map(s => [q, s, states[int(n)]])) };
    for (const w of FA.words(m, 40).filter(w => w.length >= n)) assert.equal(regular.beats(x => FA.accepts(m, x), w, n), false, JSON.stringify(m) + w);
  }
});

test('two circles of 5 and 7 states: the first escape is at 30, further than the usual depth', () => {
  const five = range(0, 4), seven = range(0, 6);
  const moves = [...five.map(i => ['s' + i, 'a', 's' + (i + 1) % 5]), ...five.map(i => ['s' + i, 'b', 't' + (5 - i)]), ...seven.map(i => ['t' + i, 'a', 't' + (i + 1) % 7]), ...seven.map(i => ['t' + i, 'b', 't1'])];
  const states = [...five.map(i => 's' + i), ...seven.map(i => 't' + i)], m = { alphabet: ['a', 'b'], states, start: 's0', finals: states.filter(q => q !== 't0'), moves };
  const has = w => FA.accepts(m, w), split = { u: '', v: 'a', x: 'b', y: 'a', z: '' };
  assert.equal(contextFree.escape(has, split), null);
  assert.equal(contextFree.escape(has, split, 144), 30);
});

test('any number of times is an answer: null for what is not a natural number or gives a giant word', () => {
  const s = { x: 'a', y: 'b', z: '' }, t = { u: '', v: 'a', x: '', y: '', z: '' };
  for (const i of [-1, 1.5, NaN, Infinity, 1e9, 1e300, '2', null, undefined]) same([regular.pump(s, i), contextFree.pump(t, i)], [null, null], String(i));
  assert.equal(regular.pump(s, 1000).length, 1001);
  assert.equal(regular.pump({ x: 'a', y: '', z: 'b' }, 1e9), 'ab');
});

test('long words: right up to 48 letters, and further on it says that it gave up', () => {
  const word = k => 'a'.repeat(k) + 'b'.repeat(k) + 'c'.repeat(k);
  assert.equal(contextFree.beats(anbncn, word(16), 16), true);
  assert.equal(contextFree.opponent(anbncn, word(16), 16).gaveUp, undefined);
  for (const k of [30, 1000]) {
    assert.equal(contextFree.beats(anbncn, word(k), k), null);
    const { gaveUp, ...split } = contextFree.opponent(anbncn, word(k), k);
    assert.equal(gaveUp, true);
    assert.equal(contextFree.pump(split, 1), word(k));
  }
  /* A cut that holds is found at once, however long the word is. */
  assert.equal(contextFree.beats(w => /^a*$/.test(w), 'a'.repeat(60), 12), false);
  assert.equal(contextFree.beats(anbn, 'a'.repeat(30) + 'b'.repeat(30), 30), false);
});

test('giving up: more work gives the answer, and never a wrong one', () => {
  const word = 'aaaabbbbcccc', cut = contextFree.opponent(anbncn, word, 4);
  let gave = 0;
  for (const limit of [1, 10, 100, 1000, 1e4, 1e5]) {
    const answer = contextFree.beats(anbncn, word, 4, undefined, limit), { gaveUp = false, ...split } = contextFree.opponent(anbncn, word, 4, undefined, limit);
    assert.equal(answer, gaveUp ? null : true); gave += gaveUp;
    if (!gaveUp) same(split, cut);
    assert.equal(regular.beats(anbn, 'aaaabbbb', 4, undefined, limit), limit < 100 ? null : true);
  }
  assert.ok(gave > 0 && gave < 6);
  /* Of the cuts it has seen it plays the one that went furthest: not the b in front, that leaves at once. */
  const { v, x, y, gaveUp } = contextFree.opponent(palindrome, 'b' + 'a'.repeat(3000) + 'b', 1);
  same({ v, x, y, gaveUp }, { v: '', x: 'b', y: 'a', gaveUp: true });
});

test('escape with no end in sight', () => {
  const s = { x: '', y: 'a', z: '' };
  assert.equal(regular.escape(() => true, s, Infinity), undefined);
  assert.equal(regular.escape(() => true, s, 1000, 50), undefined);
  assert.equal(regular.escape(() => true, s, 1000), null);
  assert.equal(regular.escape(w => w.length < 900, s, Infinity), 900);
  assert.equal(regular.escape(() => true, { x: 'a', y: '', z: 'b' }, Infinity), null);
});

test('too many cuts for a list', () => {
  assert.equal(contextFree.splits('a'.repeat(90), 2), null);
  assert.equal(contextFree.splits('a'.repeat(23), 2).length, 26 * 27 * 25 * 24 / 24 - 24 * 25 / 2);
  assert.equal(regular.splits('a'.repeat(1000), 1000), null);
  assert.equal(regular.splits('abc', 3, 6).length, 6);
  assert.equal(regular.splits('abc', 3, 5), null);
});

test('without a prefix it is the regular duel', () => {
  for (const f of ['splits', 'pump', 'escape', 'opponent', 'beats']) { assert.equal(P[f], regular[f]); assert.equal(typeof contextFree[f], 'function'); }
});
