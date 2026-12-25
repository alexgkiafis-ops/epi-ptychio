/* The four papers of the plain (src/courses/k25/plain/papers.js): nothing is missing in them, and what they claim is true. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LETTER, SEP19_1B, SEP25_1B, july } from '../src/courses/k25/plain/papers.js';
import { accepts, differ } from '../src/theory/automata.js';
import { parse, toNFA } from '../src/theory/regex.js';
import { sheetProblems } from '../src/ui/marking.js';

const AB = ['a', 'b'], nfa = t => toNFA(parse(t, AB), AB), words = n => n ? words(n - 1).flatMap(w => w.length === n - 1 ? [w, w + 'a', w + 'b'] : [w]) : [''];
const right = g => g.choices.find(c => c.ok).text, gaps = s => s.parts[0].gaps, ALL = [july(), july('b*(aa* ∪ ε)'), SEP25_1B, LETTER, SEP19_1B];

test('nothing is missing in any of them', () => { for (const s of ALL) assert.deepEqual(sheetProblems(s), [], s.title); });

test('they are short: what is written there is read in about a minute', () => {
  for (const s of ALL) { const n = [...s.steps.flatMap(x => x.note), ...s.parts.flatMap(p => [p.tell, ...p.lines])].join(' ').split(/\s+/).length; assert.ok(n <= 190, `${s.title} ${s.stamp}: ${n} words`); }
});

test('July: b*a* is exactly the words without ab, and the wrong ones give ab', () => {
  for (const w of words(8)) assert.equal(accepts(nfa('b*a*'), w), !w.includes('ab'), w);
  assert.equal(differ(nfa('b*a*'), nfa('b*(aa* ∪ ε)')), null);
  for (const c of gaps(july()).expr.choices) if (!c.ok) assert.ok(accepts(nfa(c.text), 'ab'), c.text);
});

test('September 2025: one start, one final, every arrow round, and it is the language backwards', () => {
  assert.deepEqual([right(gaps(SEP25_1B).arrow), right(gaps(SEP25_1B).start), right(gaps(SEP25_1B).final)], ['από r σε q', 'όλες τις τελικές', 'η αρχική']);
  for (const text of ['b*a*', '(ab ∪ b)*a', 'a(a ∪ b)*bb', '(ba)*']) {
    const M = nfa(text), N = { alphabet: AB, states: ['new', ...M.states], start: 'new', finals: [M.start], moves: [...M.moves.map(([q, l, r]) => [r, l, q]), ...M.finals.map(f => ['new', '', f])] };
    for (const w of words(7)) assert.equal(accepts(N, w), accepts(M, [...w].reverse().join('')), `${text} ${w}`);
  }
});

test('September 2019: which words belong, and what the round does to them', () => {
  const has = w => { const n = w.indexOf('b'); return n >= 0 && /a*$/.exec(w.slice(n + 1))[0].length >= n; }, slow = w => [...w].some((l, i) => l === 'b' && w.slice(0, i) === 'a'.repeat(i) && w.length >= 2 * i + 1 && w.endsWith('a'.repeat(i)));
  for (const w of words(9)) assert.equal(has(w), slow(w), w);
  assert.ok(has('aabbaa') && !has('aab') && has('aabaa'));
  for (let N = 1; N < 6; N++) for (let r = 1; r <= N; r++) {
    const a = 'a'.repeat(N), u = k => 'a'.repeat(N + (k - 1) * r) + 'b' + a;
    assert.ok(has(u(1)) && has(u(0)) && !has(u(2)), `${N} ${r}`);
    assert.ok(has('a'.repeat(0) + 'b' + 'a'.repeat(N + r)));   /* ba^N stays in it, however often the round is done */
  }
});
