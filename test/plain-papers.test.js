/* The papers of the plain (src/courses/k25/plain/papers.js, sheets/abb.js): nothing is missing in them, what they claim is true, their words stand in the script, and nobody gets by with the place of an answer. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LETTER, SEP19_1B, SEP25_1B } from '../src/courses/k25/plain/papers.js';
import { JUN21_1A } from '../src/courses/k25/sheets/abb.js';
import { JUN26_2B } from '../src/courses/k25/sheets/closure.js';
import { SEP19_1B as PROOF } from '../src/courses/k25/sheets/pumping.js';
import { SEP21_3 } from '../src/courses/k25/sheets/reduction.js';
import { SEP24_3 } from '../src/courses/k25/sheets/symmetric.js';
import { JUN26_4 } from '../src/courses/k25/sheets/truth.js';
import { accepts, minimize } from '../src/theory/automata.js';
import { parse, toNFA } from '../src/theory/regex.js';
import { flat, tells } from '../src/ui/flat.js';
import { open, sheetProblems } from '../src/ui/marking.js';

const AB = ['a', 'b'], nfa = t => toNFA(parse(t, AB), AB), words = n => n ? words(n - 1).flatMap(w => w.length === n - 1 ? [w, w + 'a', w + 'b'] : [w]) : [''];
const right = g => g.choices.find(c => c.ok).text, gaps = s => s.parts[0].gaps, ALL = [SEP25_1B, LETTER, SEP19_1B];

test('nothing is missing in any of them', () => { for (const s of ALL) assert.deepEqual(sheetProblems(s), [], s.title); });

test('they are short: what is written there is read in about a minute, and before the writing comes only what the question needs', () => {
  const count = l => l.join(' ').split(/\s+/).length;
  for (const s of [...ALL, JUN21_1A]) { assert.ok(s.steps.length <= 3, s.stamp); const n = count(s.steps.flatMap(x => x.note)); assert.ok(n <= 50, `${s.title} ${s.stamp}: ${n} words of notes`); }
  for (const s of ALL) { const n = count(s.parts.flatMap(p => [p.tell, ...p.lines])); assert.ok(n <= 150, `${s.title} ${s.stamp}: ${n} words`); }
});

test('the right answer stands first, last and in between, in every sheet with more than one question', () => {
  const places = []; let twos = 0;
  for (const s of [...ALL, PROOF, SEP21_3, SEP24_3, JUN26_4, JUN26_2B]) {
    const here = [];
    for (const part of s.parts) {
      const m = open(part); if (!['gap', 'truth'].includes(part.ask)) continue;
      while (!m.ready) {
        const a = m.ask(); if (a.key.startsWith('truth-')) { m.press('piece', String(part.items.find(i => a.key === `truth-${i.id}`).truth)); continue; }
        const of = part.gaps ? part.gaps[a.key.slice(4)].choices : part.items.find(i => a.key.startsWith(`why-${i.id}-`)).reasons, list = a.pieces.filter(p => p.kind === 'choice'), at = list.findIndex(p => of[p.id].ok);
        assert.deepEqual(m.ask().pieces, a.pieces, 'and always at the same place, however often it is asked'); here.push(at === 0 ? 'first' : at === list.length - 1 ? 'last' : 'between'); twos += list.length < 3; m.press('piece', list[at].id);
      }
    }
    if (here.length > 1) assert.ok(new Set(here).size > 1, `${s.title} ${s.stamp}: always ${here[0]}`); places.push(...here);
  }
  for (const k of ['first', 'last']) { const n = places.filter(p => p === k).length / places.length; assert.ok(n > .25 && n < .6, `${k}: ${n}`); }
  assert.ok(places.length > 25 && twos);
});

test('June 2021: the four circles are the words without abb, none too many, and each remembers what is written under it', () => {
  const m = flat(JUN21_1A.machine), M = { ...JUN21_1A.machine, states: m.states.map(q => q.id) }, at = w => [...w].reduce((q, l) => M.moves.find(x => x[0] === q && x[1] === l)[2], M.start), name = q => m.states.find(s => s.id === q).note;
  for (const w of words(9)) {
    assert.equal(accepts(M, w), !w.includes('abb'), w);
    const is = { 'κανένα a': !w.includes('a'), 'έχει abb': w.includes('abb'), 'τελειώνει σε a': !w.includes('abb') && w.endsWith('a'), 'τελειώνει σε ab': !w.includes('abb') && w.endsWith('ab') };
    assert.deepEqual(Object.keys(is).filter(k => is[k]), [name(at(w))], w);
  }
  assert.equal(minimize(M).states.length, 4);
});

test('June 2021: he is asked for one arrow after the other, from circles that are there, and whatever he answers, the word that shows the mistake runs over what is drawn already', () => {
  const { finds, comes, help, because, needless } = JUN21_1A, m = flat(JUN21_1A.machine), order = m.states.map(q => q.id), goes = (q, l) => m.moves.find(x => x[0] === q && x[1] === l)[2], there = [m.start], drawn = [];
  assert.equal(new Set(finds.map(String)).size, finds.length); let fresh = 0;
  for (const [q, l] of finds) {
    const to = goes(q, l), next = order[there.length]; assert.ok(there.includes(q), `${q} is there before ${l} is asked for`);
    const isNew = !there.includes(to); if (isNew) { assert.equal(to, next, 'the empty place is where the next one comes'); fresh++; }
    for (const id of there) if (id !== to) {
      const moves = m.moves.map(x => x[0] === q && x[1] === l ? [q, l, id] : x), t = tells(m, { moves }, because); assert.ok(t, `${q} ${l} ${id}`);
      let at = m.start; for (const c of t.word) { assert.ok(at === q && c === l || drawn.some(d => d[0] === at && d[1] === c), `${t.word}: ${at} ${c} is not drawn yet`); at = moves.find(x => x[0] === at && x[1] === c)[2]; }
      assert.equal(m.finals.includes(at), t.word.includes('abb'), t.word); assert.equal(because(t.word).endsWith(t.word.includes('abb') ? 'ΟΧΙ.' : 'ΝΑΙ.'), true); assert.equal(/^(Π|Είναι)/.test(because(t.word)), t.word.includes('abb'));
    }
    const [rule, circle] = help[`${q} ${l}`]; assert.ok(rule); if (isNew) assert.match(circle, /καινούργιο κύκλο: πάτα το \+/); else assert.ok(circle.includes(`Το βέλος ${l} από το q_${order.indexOf(q)} ${q === to ? 'γυρίζει' : 'πάει'} στο q_${order.indexOf(to)}.`), circle);
    if (isNew) { there.push(to); const w = { q1: 'a', q2: 'ab', q3: 'abb' }[to]; assert.ok(comes[to].includes(`η ${w} ${w.includes('abb') ? 'δεν ανήκει' : 'ανήκει'} στην L`)); assert.equal(/^Μονός/.test(comes[to]), !m.finals.includes(to)); }
    drawn.push([q, l]); for (const x of m.moves) if (there.includes(x[0]) && !finds.some(f => f[0] === x[0] && f[1] === x[1]) && !drawn.some(d => d[0] === x[0] && d[1] === x[1])) drawn.push([x[0], x[1]]);
  }
  assert.deepEqual([fresh, there.length, drawn.length], [3, 4, 8]); assert.ok(needless); assert.deepEqual(Object.keys(help).sort(), finds.map(f => f.join(' ')).sort());
  const ids = [...JUN21_1A.formula, ...JUN21_1A.asks].map(p => p[0]); for (const s of JUN21_1A.steps) for (const id of s.show) assert.ok(ids.includes(id), id);
});

test('September 2025: one start, one final, every arrow round, and it is the language backwards', () => {
  assert.deepEqual([right(gaps(SEP25_1B).arrow), right(gaps(SEP25_1B).start), right(gaps(SEP25_1B).final)], ['από r σε q', 'όλες τις τελικές', 'η αρχική']);
  for (const text of ['b*a*', '(ab ∪ b)*a', 'a(a ∪ b)*bb', '(ba)*']) {
    const M = nfa(text), N = { alphabet: AB, states: ['new', ...M.states], start: 'new', finals: [M.start], moves: [...M.moves.map(([q, l, r]) => [r, l, q]), ...M.finals.map(f => ['new', '', f])] };
    for (const w of words(7)) assert.equal(accepts(N, w), accepts(M, [...w].reverse().join('')), `${text} ${w}`);
  }
});

test('the letter is about the ramp itself: with the round twice a sack is left, wherever the round lies in the first N letters, and the word that is no good can be held', () => {
  const all = w => { let n = 0; for (const c of w) if ((n += c === 'a' ? 1 : -1) < 0) return false; return !n; }, cuts = (w, N) => Array.from({ length: N }, (_, j) => Array.from({ length: j + 1 }, (_, i) => [w.slice(0, i), w.slice(i, j + 1), w.slice(j + 1)])).flat(), times = ([x, y, z], i) => x + y.repeat(i) + z;
  assert.deepEqual(['word', 'cut', 'times'].map(g => right(gaps(LETTER)[g])), ['a^Nb^N', '|xy| ≤ N', 'δύο φορές']);
  for (let N = 1; N < 7; N++) {
    const w = 'a'.repeat(N) + 'b'.repeat(N); assert.ok(all(w) && w.length >= N);
    for (const c of cuts(w, N)) { assert.match(c[1], /^a+$/); assert.ok(!all(times(c, 2)), `${N} ${c}`); assert.ok(all(times(c, 1))); }
    if (N > 1) assert.ok(cuts('ab'.repeat(N), N).some(c => [0, 1, 2, 3, 4].every(i => all(times(c, i)))), 'the round ab leaves nothing');
    assert.ok(cuts(w, w.length).some(c => c[1].length <= N && /^b+$/.test(c[1])), '|y| ≤ N alone allows a round of b');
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

test('every word on them stands in the script', () => {
  const even = t => t.replace(/\\/g, '').replace(/[*_]/g, '').replace(/\s+/g, ' ').trim(), doc = even(readFileSync(new URL('../docs/script-plain.md', import.meta.url), 'utf8')), stands = t => assert.ok(doc.includes(even(t)), `not in docs/script-plain.md: ${t}`), J = JUN21_1A;
  const printed = s => (s.formula ?? []).map(f => f[1]).join(''), asks = s => s.asks.map(a => a[1]).join('');
  for (const s of [...ALL, J]) { stands(printed(s)); stands(asks(s)); for (const { note } of s.steps) for (const t of note) stands(t); }
  for (const s of ALL) for (const p of s.parts) { stands(p.tell); for (const l of p.lines) for (const t of l.split(/\[\w+\]/)) stands(t); for (const g of Object.values(p.gaps)) { stands(g.ask); if (g.note) stands(g.note); for (const c of g.choices) { stands(c.text); if (c.why) stands(c.why); } } }
  for (const t of [J.named, J.needless, J.answer, J.terms.arrow, ...Object.values(J.comes), ...Object.values(J.help).flat(), ...['abb', 'ababb', 'aba'].map(J.because), ...J.machine.states.map(q => q.name)]) stands(t);
});
