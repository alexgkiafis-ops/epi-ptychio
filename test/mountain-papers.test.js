/* What is written on paper on the mountain: the two halves of question 2 of June 2026 (src/courses/k25/mountain/papers.js) and the page «Τα γεφύρια της εξέτασης» of the notebook
   (notebook.js). Nothing is missing in them, what they claim is true, every wrong piece is wrong and for the reason that is said, with the word that is named, every drawing can be
   read, stone by stone, and is a word of the rules under it, whatever is said to have been asked was asked, and every word of all three stands in docs/script-mountain.md as it is here. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BRIDGES, LIGHTS, PAGES, bridge, typed, word } from '../src/courses/k25/mountain/notebook.js';
import { JUN26_2A, JUN26_2B } from '../src/courses/k25/mountain/papers.js';
import { EXAMS } from '../src/courses/k25/skills/exams.js';
import * as MAP from '../src/courses/k25/skills/index.js';
import { SHEETS } from '../src/courses/k25/sheets/list.js';
import { COURSES } from '../src/game/places.js';
import { createProgress } from '../src/game/progress.js';
import { createSave } from '../src/game/save.js';
import { accepts as reads, differ as same } from '../src/theory/automata.js';
import { accepts, differ, intersect, isEmpty, parse, terminals, words } from '../src/theory/grammar.js';
import { parse as regex, toNFA } from '../src/theory/regex.js';
import { upTo } from '../src/theory/words.js';
import { blank, open, sheetProblems } from '../src/ui/marking.js';
import { asked, notes } from '../src/ui/sheet.js';

const AB = ['a', 'b'], ABC = ['a', 'b', 'c'], BOTH = [JUN26_2A, JUN26_2B], bare = t => t.replace(/\\([|*])/g, '$1').replace(/\s+/g, ' ').trim();
const gaps = s => s.parts[0].gaps, right = g => bare(g.choices.find(c => c.ok).text), wrong = (g, text) => { const c = g.choices.find(c => !c.ok && bare(c.text) === text); assert.ok(c, `no such wrong piece: ${text}`); return c.why; };
const nfa = (t, alphabet = AB) => toNFA(regex(bare(t), alphabet), alphabet), of = (w, l) => [...w].filter(c => c === l).length;
/** How often each letter comes, if the word has them in this order. */
const counts = (w, order) => { let i = 0; const n = [...order].map(l => { const from = i; while (w[i] === l) i++; return i - from; }); return i === w.length ? n : null; };
const when = (order, f) => w => { const n = counts(w, order); return !!n && f(...n); };
/** The language of 2(α), told the slow way: letter by letter, and not by a grammar. */
const sum = w => [...w].every((c, i) => !i || w[i - 1] <= c) && of(w, 'b') === of(w, 'a') + of(w, 'c');

test('nothing is missing in any of them, and each mistake names a skill of the map', () => {
  const known = new Set(MAP.SKILLS.map(s => s.id));
  for (const s of BOTH) { assert.deepEqual(sheetProblems(s), [], s.title); for (const [id, g] of Object.entries(gaps(s))) assert.ok(known.has(g.skill), `${s.title} ${id}: ${g.skill}`); }
});

test('the head says which question of which paper it is, and every mistake in it is one about what that question needs', () => {
  for (const [s, q] of [[JUN26_2A, '2α'], [JUN26_2B, '2β']]) {
    const [when, what] = asked(`2026-06 ${q}`).split(' · '), needs = EXAMS['2026-06'].needs[q], under = new Set([...needs, ...needs.flatMap(MAP.below)]);
    assert.equal(s.stamp, when.normalize('NFD').replace(/\u0301/g, '').toUpperCase()); assert.equal(s.title, `Θέμα ${what[0]}(${what[1]})`); assert.equal(s.id, { '2α': 'june-2a', '2β': 'june-2b' }[q]);
    for (const [id, g] of Object.entries(gaps(s))) assert.ok(under.has(g.skill), `${s.title} ${id}: ${g.skill}`);
  }
});

test('what a note explains lights up with it, or stands in the sentence that is there from the beginning, or comes in the answer', () => {
  for (const s of BOTH) {
    const printed = new Map([...s.formula, ...s.asks].filter(([id]) => id)), answer = [...s.parts[0].lines, ...Object.values(gaps(s)).flatMap(g => g.choices.map(c => c.text))].join(' ');
    for (const { show, note: [sign] } of s.steps) assert.ok([show.length ? show.map(id => printed.get(id)).join('') : s.given, answer].some(t => bare(t).includes(bare(sign))), `${s.title}: ${sign}`);
  }
});

test('nothing in the answer hangs in the air: whatever it names is said in it, or in what is left of the question while he writes', () => {
  for (const s of BOTH) {
    const lines = s.parts[0].lines.join(' '), said = bare(`${s.holds ? s.given : ''} ${s.formula.map(f => f[1]).join('')} ${lines}`), names = new Set(`${lines} ${Object.values(gaps(s)).map(right).join(' ')}`.match(/(?<![\w{])[A-Z]′?/g));
    assert.ok(names.size > 2); for (const n of names) assert.ok([`Έστω ${n} `, `${n} = `, `${n} → `].some(t => said.includes(t)), `${s.title}: nobody says what ${n} is`);
  }
});

test('whatever he presses, however often he goes away and comes back, he gets to the whole right answer', () => {
  let h = 7; const luck = n => { h = Math.imul(h ^ h >>> 15, 2246822519) + 7 | 0; return (h >>> 0) % n; };
  for (const s of BOTH) for (let game = 0; game < 25; game++) {
    const p = s.parts[0], ids = Object.keys(p.gaps); let m = open(p, undefined), n = 0;
    for (; n < 400; n++) {
      if (m.ready) { const r = m.read(); if (!r.fail) break; continue; }
      const live = m.ask().pieces.filter(x => !x.off); assert.ok(live.length, 'there is always something left to press');
      const what = luck(8);
      if (what === 0) m = open(p, JSON.parse(JSON.stringify(m.save()))); else if (what === 1) m.press('row', ids[luck(ids.length)]); else if (what === 2) m.press('piece', `${luck(5)}`); else if (what === 3) m.undo(); else m.press('piece', live[luck(live.length)].id);
      assert.ok(m.rows().length > 0);
    }
    assert.ok(n < 400, s.title); assert.deepEqual(m.whole(), open(p, blank(p)).whole());
  }
});

test('the right pieces pass, and the whole answer stays on the paper, also after it was put away', () => {
  for (const s of BOTH) {
    const p = s.parts[0], m = open(p, blank(p)), again = open(p, JSON.parse(JSON.stringify(m.save())));
    for (const x of [m, again]) { assert.ok(x.ready); assert.equal(x.read().fail, null); assert.equal(x.whole().length, p.lines.length); assert.ok(x.whole().every(l => l.kind === 'ink' && !/\[|\?/.test(l.html)), s.title); }
  }
});

test('a wrong piece is marked, is told why, and is not offered again', () => {
  for (const s of BOTH) for (const [id, g] of Object.entries(gaps(s))) for (const [i, c] of g.choices.entries()) {
    if (c.ok) continue;
    const part = s.parts[0], m = open(part, { fill: { ...blank(part).fill, [id]: i } }), r = m.read();
    assert.equal(r.fail?.id, id); assert.equal(r.fail.says, c.why); assert.equal(r.fail.skill, g.skill); assert.ok(m.ask().pieces.find(p => p.id === `${i}`).off);
  }
});

test('no rule and no set is cut in two by the end of a line', () => {
  for (const s of BOTH) for (const t of [...s.parts[0].lines.filter(l => l.length > 24), ...Object.values(gaps(s)).flatMap(g => g.choices.map(c => c.text)).filter(t => !/\p{Script=Greek}{2}/u.test(t))]) assert.doesNotMatch(t, / [→∪∩|]|[→∪∩|] |\w b\^k/u, t);
});

/* ----- 2(α): the grammar ----- */
/** The rules as they stand on the paper, with a piece of your choice in a hole. */
const rules = (other = {}) => JUN26_2A.parts[0].lines.filter(l => /^[SXY] → /.test(l)).map(l => l.replace(/\[(\w+)\]/, (_, id) => other[id] ?? right(gaps(JUN26_2A)[id]))), grammar = other => parse(rules(other).join('\n'), ABC);
const from = (sign, g = grammar()) => ({ ...g, start: sign });

test('2(α): the finished grammar makes exactly the language, up to nine letters', () => {
  assert.deepEqual(rules().map(l => l[0]), ['S', 'X', 'Y']);
  assert.equal(differ(grammar(), sum, 9, { alphabet: ABC }), null);
  for (const w of upTo(ABC, 6)) assert.equal(sum(w), when('abc', (a, b, c) => b === a + c)(w), w);
});

test('2(α): the reason under it is true: X makes exactly the a^ib^i, Y exactly the b^kc^k, and side by side they are the language', () => {
  assert.equal(differ(from('X'), when('ab', (a, b) => a === b), 9, { alphabet: ABC }), null);
  assert.equal(differ(from('Y'), when('bc', (b, c) => b === c), 9, { alphabet: ABC }), null);
  for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) { const w = 'a'.repeat(i) + 'b'.repeat(i) + 'b'.repeat(k) + 'c'.repeat(k); assert.equal(w, 'a'.repeat(i) + 'b'.repeat(i + k) + 'c'.repeat(k)); assert.ok(sum(w)); }
});

test('2(α): the shortest words are in it, and they are what the rules that end with ε are for', () => {
  const note = JUN26_2A.steps.find(x => x.note[0] === 'i, j, k ≥ 0').note[1], poor = parse('S → XY\nX → aXb | ab\nY → bYc | bc', ABC); assert.match(note, /η ab, και η bc, και η κενή λέξη ε\./);
  for (const w of ['', 'ab', 'bc']) assert.ok(sum(w) && accepts(grammar(), w) && !accepts(poor, w), w || 'ε'); assert.ok(accepts(poor, 'abbc'));
});

test('2(α): every wrong piece is wrong, and for the reason that is said', () => {
  const g = gaps(JUN26_2A), forms = f => new Set(Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, k) => f(i, k))).flat()), row = (l, n) => l.repeat(n);
  /* the three ways to cut the word */
  assert.equal(right(g.split), 'a^ib^i b^kc^k');
  const lost = forms((i, k) => row('a', i) + row('b', i) + row('c', k)), tied = forms(i => row('a', i) + row('b', 2 * i) + row('c', i));
  assert.match(wrong(g.split, 'a^ib^i c^k'), /i = 1 και k = 1 .*\babc\b.*δύο b/); assert.ok(lost.has('abc') && !sum('abc') && sum('abbc'));
  assert.match(wrong(g.split, 'a^ib^{2i}c^i'), /πάντα όσα και τα c.*Η ab ανήκει/); assert.ok(sum('ab') && !tied.has('ab')); for (const w of tied) assert.equal(of(w, 'a'), of(w, 'c'));
  /* the rules */
  assert.match(wrong(g.S, 'aSb'), /b στο τέλος.*Η bc .*τελειώνει σε c/); assert.ok(sum('bc') && isEmpty(grammar({ S: 'aSb' }))); for (const w of words(grammar({ S: 'aSb | ε' }), 9)) assert.match(w, /^$|b$/);
  assert.match(wrong(g.S, 'aSb | bSc | ε'), /\bbabc\b/); const mixed = grammar({ S: 'aSb | bSc | ε' }); assert.ok(accepts(mixed, 'babc') && /ba/.test('babc') && !sum('babc') && sum('abbc') && !accepts(mixed, 'abbc'));
  wrong(g.X, 'aX'); const less = grammar({ X: 'aX' }); assert.ok(accepts(less, 'a') && !sum('a'));
  assert.match(wrong(g.X, 'abX'), /\babab\b/); const beside = grammar({ X: 'abX' }); assert.ok(accepts(beside, 'abab') && /ba/.test('abab') && !sum('abab'));
  wrong(g.Y, 'cYb'); const turned = grammar({ Y: 'cYb' }); assert.ok(accepts(turned, 'cb') && !sum('cb')); for (const w of words(from('Y', turned), 8)) assert.match(w, /^c*b*$/);
});

/* ----- 2(β): L ∩ R ----- */
const third = w => w.length > 2 && w[w.length - 3] === 'a';

test('2(β): the expression gives exactly the words with an a third from the end, and the wrong ones do not', () => {
  const g = gaps(JUN26_2B).regex, R = nfa(right(g)), LOOSE = '(a ∪ b)*a(a ∪ b)*', FRONT = '(a ∪ b)(a ∪ b)a(a ∪ b)*';
  for (const w of upTo(AB, 9)) assert.equal(reads(R, w), third(w), w);
  assert.match(wrong(g, LOOSE), /τη λέξη a,/); assert.ok(reads(nfa(LOOSE), 'a') && !third('a'));
  assert.match(wrong(g, FRONT), /από την αρχή.*την aab/); assert.ok(third('aab') && !reads(nfa(FRONT), 'aab'));
  for (const w of upTo(AB, 7)) assert.equal(reads(nfa(FRONT), w), w[2] === 'a', w);   /* the third from the beginning */
  for (const t of [LOOSE, FRONT]) assert.ok(same(nfa(t), R), t);
});

test('2(β): L′ is L ∩ R for every L one can think of, the union is not, and it is context-free', () => {
  const g = gaps(JUN26_2B).both, R = nfa(right(gaps(JUN26_2B).regex)); assert.equal(right(g), 'L ∩ R'); wrong(g, 'L ∪ R');
  for (const text of ['S → bSa | ε', 'S → aSb | ε', 'S → aSa | bSb | a | b | ε', 'S → aSbS | bSaS | ε', 'S → SS | a']) {
    const L = parse(text, AB); assert.equal(differ(intersect(L, R), w => accepts(L, w) && third(w), 8, { alphabet: AB }), null, text);
  }
  /* on the rope: bbaa balances and has no a at the ladder, so it is in L ∪ R and not in L′ */
  const rope = parse('S → bSa | ε', AB); assert.ok(accepts(rope, 'bbaa') && !third('bbaa')); assert.ok(accepts(rope, 'bbbaaa') && third('bbbaaa'));
});

test('2(β): with another context-free one it does not always hold: a^mb^mc^k and a^kb^mc^m leave a^nb^nc^n', () => {
  const one = parse('S → XC\nX → aXb | ε\nC → cC | ε', ABC), two = parse('S → AY\nA → aA | ε\nY → bYc | ε', ABC); assert.equal(right(gaps(JUN26_2B).kind), 'κανονική');
  for (const w of upTo(ABC, 9)) { const n = counts(w, 'abc'); if (!n) continue; assert.equal(accepts(one, w) && accepts(two, w), n[0] === n[1] && n[1] === n[2], w); }
});

/* ----- the page of the notebook ----- */
/** So many letters are enough to find a rule that is wrong, and few enough for src/theory. */
const FAR = { 2: 10, 3: 9, 4: 7 };
const all = r => parse([...r.rules, ...r.more ?? []].join('\n')), arches = r => r.draw.filter(d => d.pairs), halves = p => { const i = p.indexOf(' '); return [p.slice(0, i), p.slice(i + 1)]; };
const body = (g, sign) => g.rules.filter(([a]) => a === sign).map(([, b]) => b.join('')), mirror = w => w === [...w].reverse().join('');
/** What a row says its words are, told by counting. */
const SAYS = {
  'a^nb^n': when('ab', (a, b) => a === b), 'a^nd^mb^n': when('adb', (a, d, b) => a === b), 'a^mb^nd^{m+n}': when('abd', (a, b, d) => d === a + b), 'a^ib^{i+k}c^k': sum,
  'a^nb^n ή b^nc^n': w => when('ab', (a, b) => a === b)(w) || when('bc', (b, c) => b === c)(w), 'w = w^R': mirror, 'a^{3n}b^{2n}': when('ab', (a, b) => a % 3 === 0 && b === 2 * a / 3),
  'a^mb^n, m ≤ 2n': when('ab', (a, b) => a <= 2 * b), 'a^mb^n, m > n': when('ab', (a, b) => a > b)
};

test('the page: the rules under every bridge make exactly the words that stand beside its name', () => {
  for (const r of BRIDGES.rows) { const g = all(r); assert.ok(SAYS[r.words], r.words); assert.equal(differ(g, SAYS[r.words], FAR[terminals(g).length], { alphabet: terminals(g) }), null, r.name); }
});

test('the page: every bridge is a word of its rules, each pair in it one use of one rule, and every capital hangs over what it builds', () => {
  for (const r of BRIDGES.rows) {
    const g = all(r), side = r.draw.some(d => typeof d === 'string'), whole = side ? arches(r).map(word) : [arches(r).map(word).join('')];
    for (const w of whole) assert.ok(accepts(g, w), `${r.name}: ${w}`);
    for (const { pairs, road = '', over } of arches(r)) {
      const [sign, outside] = over ?? ['S', 0], at = i => i >= outside ? sign : 'S';
      for (const [i, p] of pairs.entries()) { const [x, y] = halves(p); assert.ok(body(g, at(i)).includes(x + at(i) + y), `${r.name}: ${at(i)} → ${x}${at(i)}${y}`); }
      if (outside) assert.ok(body(g, 'S').includes(sign)); assert.ok(accepts(from(at(pairs.length), g), road), `${r.name}: ${at(pairs.length)} makes ${road || 'ε'}`);
    }
  }
});

/** Question 2(α) of the fourteen papers since 2018 that we have, with a language of our own words, and a grammar of the kinds of the page or, where it is regular, an expression. */
const ASKED = {
  '2026-06': ['abc', sum, 'S → XY; X → aXb | ε; Y → bYc | ε'],
  '2025-09': ['abc', w => { const m = /^((?:ab)*)((?:bc)*)((?:ac)*)$/.exec(w); return !!m && m[1].length === m[3].length; }, 'S → abSac | D; D → bcD | ε'],
  '2024-09': ['ab', w => mirror(w) && of(w, 'a') > 1, 'S → bSb | aPa; P → aPa | bPb | a | b | ε'],
  '2024-06': ['ab', when('ab', (m, n) => m <= 2 * n), 'S → aaSb | aSb | Sb | ε'],
  '2022-06': ['abc', when('abc', (i, j) => i !== j), 'S → XC | YC; X → aXb | P; P → aP | a; Y → aYb | Q; Q → bQ | b; C → cC | ε'],
  '2021-09': ['abcd', when('abcd', (n, m, r, k) => n > m || r > k), 'S → XCD | ABY; X → aXb | P; P → aP | a; Y → cYd | Q; Q → cQ | c; A → aA | ε; B → bB | ε; C → cC | ε; D → dD | ε'],
  '2020-09': ['abcd', when('abcd', (a, b, c, d) => a % 3 === 0 && b === 2 * a / 3 && d === 2 * c), 'S → XY; X → aaaXbb | ε; Y → cYdd | ε'],
  '2020-07': ['abcd', when('abcd', (a, b, c, d) => b === a + c + d), 'S → XY; X → aXb | ε; Y → bYd | T; T → bTc | ε'],
  '2019-09': ['abcd', when('abcd', (m, n, q, k) => k === m + n + q), 'S → aSd | T; T → bTd | U; U → cUd | ε'],
  '2019-06': ['abc', when('abc', (m, n, k) => n === k), 'S → XY; X → aX | ε; Y → bYc | ε'],
  '2023-09': ['01', w => of(w, '1') > 2, null, '(0 ∪ 1)*1(0 ∪ 1)*1(0 ∪ 1)*1(0 ∪ 1)*'],
  '2021-06-1500': ['ab', when('ab', (n, m) => n * m % 2 === 0), null, '(aa)*b* ∪ a*(bb)*'],
  '2021-06-1300': ['ab', w => of(w, 'a') % 2 === 1 && of(w, 'b') % 2 === 1, null, '(aa ∪ bb ∪ (ab ∪ ba)(aa ∪ bb)*(ab ∪ ba))*(ab ∪ ba)(aa ∪ bb)*'],
  '2018-06': ['ao', w => /^(a+o)*$/.test(w), null, '(aa*o)*']
};
/** What a grammar has to have in it, so that one may say: this is that bridge. */
const made = text => parse(text.replaceAll('; ', '\n')), signs = g => [...new Set(g.rules.map(([a]) => a))], pairs = (g, v) => body(g, v).map(b => new RegExp(`^([a-z]+)${v}([a-z]+)$`).exec(b)).filter(Boolean).map(m => [m[1], m[2]]), row = (g, v) => body(g, v).some(b => new RegExp(`^[a-z]+${v}$`).test(b));
const next = (g, v) => body(g, v).filter(b => /^[A-Z]$/.test(b)), some = f => g => signs(g).some(v => pairs(g, v).length && f(g, v));
const KIND = {
  one: some(() => true), road: some((g, v) => next(g, v).some(d => row(g, d) && !pairs(g, d).length)), inside: some((g, v) => next(g, v).some(t => pairs(g, t).length)),
  row: g => body(g, 'S').some(b => /^[A-Z]{2,}$/.test(b)), or: g => body(g, 'S').filter(b => /^[A-Z]+$/.test(b)).length > 1, mirror: g => signs(g).flatMap(v => pairs(g, v)).every(([x, y]) => x === y),
  'three-two': some((g, v) => pairs(g, v).some(([x, y]) => x.length === 3 && y.length === 2)), 'up-to-two': some((g, v) => ['aa', 'a', ''].every(x => body(g, v).includes(`${x}${v}b`))), more: some((g, v) => next(g, v).some(p => row(g, p) && body(g, p).some(b => /^[a-z]$/.test(b))))
};

test('the page: every paper it names was asked, and that bridge is in a right answer to it', () => {
  for (const [id, [alphabet, has, text, expr]] of Object.entries(ASKED)) {
    assert.ok(EXAMS[id].points['2α'], id); const letters = [...alphabet], far = FAR[letters.length];
    if (text) assert.equal(differ(made(text), has, far, { alphabet: letters }), null, id); else for (const w of upTo(letters, 9)) assert.equal(reads(nfa(expr, letters), w), has(w), `${id}: ${w}`);
  }
  for (const r of BRIDGES.rows) for (const code of r.asked ?? []) { const [id, q] = code.split(' '); assert.equal(q, '2α'); assert.ok(ASKED[id]?.[2], `${r.name}: ${code}`); assert.ok(KIND[r.id](made(ASKED[id][2])), `${r.name}: ${code}`); assert.ok(KIND[r.id](all(r)), r.name); }
});

test('the page: 10 of the 14, and none of the ten is left out', () => {
  const have = Object.keys(EXAMS).filter(id => id >= '2018' && EXAMS[id].points['2α']).sort(), ten = have.filter(id => ASKED[id][2]);
  assert.deepEqual(Object.keys(ASKED).sort(), have); assert.deepEqual([ten.length, have.length], [10, 14]); for (const id of ten) assert.ok(KIND.one(made(ASKED[id][2])), id);   /* the other four are regular: no pairs at all */
  assert.match(BRIDGES.rows[0].fell, /\b10 από τα 14\b.* 2018$/); assert.deepEqual([...new Set(BRIDGES.rows.flatMap(r => r.asked ?? []))].map(c => c.split(' ')[0]).sort(), ten);
});

/** Points along the path of an svg, a few on every curve. */
function walk(d, [dx, dy]) {
  const t = d.match(/[a-z]|-?\d*\.?\d+/gi), out = []; let i = 0, c = '', x = 0, y = 0, q = null, from = [0, 0];
  const two = r => [(r ? x : 0) + +t[i++], (r ? y : 0) + +t[i++]], add = (px, py) => out.push([px + dx, py + dy]);
  while (i < t.length) {
    if (/[a-z]/i.test(t[i])) c = t[i++];
    const C = c.toUpperCase(), r = c !== C;
    if (C === 'Z') { [x, y] = from; q = null; continue; }
    if (C === 'Q' || C === 'T') { const a = [x, y], k = C === 'Q' ? two(r) : q ? [2 * x - q[0], 2 * y - q[1]] : a; [x, y] = two(r); q = k; for (const u of [.25, .5, .75, 1]) add(...[0, 1].map(j => (1 - u) ** 2 * a[j] + 2 * u * (1 - u) * k[j] + u * u * [x, y][j])); continue; }
    if (C === 'H') x = (r ? x : 0) + +t[i++]; else if (C === 'V') y = (r ? y : 0) + +t[i++]; else if (C === 'M' || C === 'L') [x, y] = two(r); else assert.fail(`${c} in ${d}`);
    if (C === 'M') { from = [x, y]; c = r ? 'l' : 'L'; } q = null; add(x, y);
  }
  return out;
}
/** What one sees of a drawing, in the units of the whole picture: its stones, each with the letter in it, its boards, its words, and every other mark. arch: which bridge it belongs to, −1: none. */
function see(svg) {
  const off = [[0, 0]], out = { stones: [], boards: [], words: [], marks: [] }; let arch = -1;
  for (const [, shut, name, tag, text] of svg.matchAll(/<(\/?)(\w+)([^>]*)>([^<]*)/g)) {
    const of = k => new RegExp(` ${k}="([^"]*)"`).exec(tag)?.[1], kind = of('class') ?? '', to = /^translate\(([-\d.]+)(?: ([-\d.]+))?\)/.exec(of('transform') ?? ''), [x, y] = off.at(-1), here = [x + +(to?.[1] ?? 0), y + +(to?.[2] ?? 0)];
    if (name === 'g') { if (shut) off.pop(); else { off.push(here); if (to) arch++; } continue; }
    if (shut || name === 'svg') continue;
    const mine = off.length > 1 ? arch : -1, p = [+of('x') + x, +of('y') + y];
    if (name === 'path') (/^stone/.test(kind) ? out.stones : out.marks).push({ kind, arch: mine, points: walk(of('d'), here), letter: '' });
    else if (name === 'rect') out.boards.push({ arch: mine, x: p[0], y: p[1], w: +of('width'), h: +of('height') });
    else if (!kind) { assert.equal(out.stones.at(-1).letter, ''); Object.assign(out.stones.at(-1), { letter: text, at: [p[0], p[1] - 5.9] }); }
    else if (kind === 'capital') Object.assign(out.boards.at(-1), { sign: text, at: p }); else out.words.push({ kind, text, at: p });
  }
  return out;
}
const xs = p => p.map(q => q[0]), ys = p => p.map(q => q[1]), low = Math.min, high = Math.max;
const sides = p => p.map((a, i) => [a, p[(i + 1) % p.length]]), aside = ([a, b], [x, y]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = low(1, high(0, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l / l)); return Math.hypot(a[0] + u * (b[0] - a[0]) - x, a[1] + u * (b[1] - a[1]) - y); };
const within = (p, [x, y]) => sides(p).filter(([a, b]) => a[1] > y !== b[1] > y && x < a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])).length % 2 === 1, edge = (p, q) => low(...sides(p).map(s => aside(s, q)));

test('the page: a drawing is read from one bank to the other, stone by stone, and the yellow ones are what one use of the rule brings', () => {
  assert.equal(word({ pairs: ['ab cd', 'x yz'], road: 'w' }), 'abxwyzcd');   /* no bridge of the page has two letters together that are not the same */
  for (const r of [...BRIDGES.rows, { id: 'made up', name: 'made up', draw: [{ pairs: ['ab cd', 'x yz'], road: 'w' }] }]) {
    const svg = bridge(r.draw), d = see(svg); assert.doesNotMatch(svg, /NaN|undefined|Infinity/); assert.equal(bridge(r.draw), svg, 'always the same hand');
    assert.deepEqual(d.words.map(w => w.text), { one: ['μαζί'], or: ['ή'] }[r.id] ?? [], 'the only words in a drawing'); assert.equal(d.marks.filter(m => m.kind === 'pigeon').length, +(r.id === 'one'));
    for (const [i, a] of arches(r).entries()) {
      const mine = d.stones.filter(s => s.arch === i), read = mine.filter(s => s.letter).sort((p, q) => p.at[0] - q.at[0]), w = word(a), [left, on] = halves(a.pairs[0]), all = a.pairs.flatMap(halves), ties = d.marks.filter(m => m.arch === i && m.kind === 'tie').length;
      assert.equal(read.map(s => s.letter).join(''), w, r.name); assert.equal(read.map(s => +/ lit/.test(s.kind)).join(''), '1'.repeat(left.length) + '0'.repeat(w.length - left.length - on.length) + '1'.repeat(on.length), r.name);
      assert.deepEqual([mine.filter(s => / none/.test(s.kind)).length, mine.length - read.length], Array(2).fill(all.filter(t => !t).length), 'an empty place is drawn as one');
      assert.equal(ties, a.pairs.length + all.filter(t => t.length > 1).length, `${r.name}: a thread for each pair, and a bracket for what came in together`); assert.deepEqual(d.boards.filter(b => b.arch === i).map(b => b.sign), a.over ? [a.over[0]] : [], r.name);
    }
  }
});

test('the page: every letter has room in its stone, the stones close the arch, and nothing lies on anything else or outside of the picture', () => {
  for (const r of BRIDGES.rows) {
    const svg = bridge(r.draw), d = see(svg), [x0, y0, w, h] = /viewBox="([^"]+)"/.exec(svg)[1].split(' ').map(Number), n = arches(r).length;
    for (const p of [...d.stones, ...d.marks].flatMap(m => m.points)) assert.ok(p[0] > x0 - 5 && p[0] < x0 + w + 1 && p[1] > y0 - .5 && p[1] < y0 + h + .5, `${r.name}: ${p} is outside of ${w} × ${h}`);
    for (const b of d.boards) assert.ok(b.y > y0 + .5, `${r.name}: its board is cut off`);
    for (const s of d.stones) if (s.letter) assert.ok(within(s.points, s.at) && edge(s.points, s.at) > 11, `${r.name}: ${s.letter} has only ${edge(s.points, s.at).toFixed(1)}`);
    for (let i = 0; i < n; i++) {
      const mine = d.stones.filter(s => s.arch === i).sort((p, q) => xs(p.points).reduce((a, b) => a + b) / p.points.length - xs(q.points).reduce((a, b) => a + b) / q.points.length), top = low(...mine.flatMap(s => ys(s.points))), over = k => d.marks.filter(m => m.arch === k && m.kind === 'over').flatMap(m => xs(m.points));
      for (const [k, s] of mine.entries()) for (const t of mine.slice(k + 1)) { const gap = low(...t.points.map(p => edge(s.points, p))); if (t === mine[k + 1]) assert.ok(gap < 4, `${r.name}: a hole of ${gap.toFixed(1)} in the arch`); assert.ok(gap > .3 && !t.points.some(p => within(s.points, p)), `${r.name}: ${s.letter} and ${t.letter} lie on each other`); }
      for (const b of d.boards.filter(b => b.arch === i)) { const gap = top - b.y - b.h; assert.ok(gap > -.5 && gap < 6, `${r.name}: the board hangs ${gap.toFixed(1)} over the stones`); assert.ok(b.at[0] > b.x && b.at[0] < b.x + b.w && b.at[1] > b.y && b.at[1] < b.y + b.h); }
      for (const m of d.marks.filter(m => m.arch === i && m.kind === 'over')) for (const p of m.points) assert.ok(mine.every(s => !within(s.points, p) && edge(s.points, p) > 1.5), `${r.name}: the line of its board lies on a stone`);
      for (const m of d.marks.filter(m => m.arch === i && m.kind === 'pigeon')) assert.ok(Math.abs(high(...ys(m.points)) - top) < 2, 'it stands on the bridge');
      if (i && over(i).length) assert.ok(low(...over(i)) - high(...over(i - 1)) > 4, `${r.name}: the boards of two neighbours meet`);
    }
    for (const t of d.words.filter(t => t.kind === 'or')) assert.ok([...d.stones, ...d.marks.filter(m => m.arch >= 0)].flatMap(m => m.points).every(p => Math.abs(p[0] - t.at[0]) > 14), 'nothing touches the word between two bridges');
    assert.ok(w <= 326, `${r.name} is ${w} wide: a column of a narrow phone has 305 px, 326 of these`);
  }
});

test('the page: whatever is drawn has its style', () => {
  const css = ['../src/courses/k25/mountain/notebook.css', '../src/ui/book.css'].map(f => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n'), names = new Set([...PAGES.map(p => p.sheet).join('').matchAll(/ class="([^"]+)"/g)].flatMap(m => m[1].split(' ')));
  for (const n of names) if (n !== 'bridge') assert.match(css, new RegExp(`\\.${n}(?![\\w-])[^{}]*\\{`), n); assert.ok(names.size > 15);
});

test('the page: it has everything of every row, the piece of the rule that is yellow in the drawing, and closes what it opens', () => {
  const [{ sheet: html }, later] = PAGES, items = html.split('<li>').slice(1), text = t => t.replace(/<svg.*?<\/svg>/g, '').replace(/<sup>(.*?)<\/sup>/g, '^$1').replace(/<[^>]+>/g, '').replace(/\s+/g, ' '); assert.equal(items.length, BRIDGES.rows.length); const lines = [[later.sheet, LIGHTS.lines], [html, BRIDGES.lines], [html, [{ text: BRIDGES.first }]]];
  for (const [page, some] of lines) for (const { text: t, asked: codes = [] } of some) { assert.ok(text(page).includes(t.replace(/\^\{(.*?)\}/g, '^$1')), t); for (const c of codes) assert.ok(text(page).includes(asked(c)), c); }
  for (const [i, r] of BRIDGES.rows.entries()) {
    assert.ok(text(items[i]).includes(bare(r.name)) && text(items[i]).includes(`έπεσε ${r.fell ?? asked(r.asked[0]).slice(0, 4)}`), r.name); assert.equal(items[i].match(/<svg /g).length, 1); for (const t of [...r.rules, ...r.more ?? []]) assert.ok(text(items[i]).includes(t), t);
    const outer = arches(r).map(a => { const [x, y] = halves(a.pairs[0]), v = a.over && !a.over[1] ? a.over[0] : 'S'; return `${x}${v}${y}`; }); assert.deepEqual([...items[i].matchAll(/<i>(.*?)<\/i>/g)].map(m => m[1]), outer, r.name);
  }
  for (const page of [html, later.sheet]) for (const tag of ['ul', 'li', 'p', 'span', 'svg', 'g', 'h3', 'header', 'b', 'i', 'mark']) assert.equal(page.match(new RegExp(`<${tag}[ >]`, 'g'))?.length, page.match(new RegExp(`</${tag}>`, 'g'))?.length, tag);
});

test('the page: rules and sets in the middle of a sentence are printed, whole, and nothing else is', () => {
  const printed = t => [...typed(t).matchAll(/<b>(.*?)<\/b>/g)].map(m => m[1].replace(/<sup>(.*?)<\/sup>/g, '^$1').replaceAll('\u00a0', '_'));
  assert.deepEqual(printed(BRIDGES.first), ['|', 'S_→_aSb_|_ε', 'S_→_aSb', 'S_→_ε']); assert.deepEqual([...BRIDGES.lines, ...LIGHTS.lines].map(l => printed(l.text)), [[], ['a^nb^nc^n', 'a^nb^mc^nd^m'], ['S'], ['L', 'R', 'L_∩_R'], []]);
  assert.deepEqual(parse('S → aSb | ε').rules, parse('S → aSb\nS → ε').rules); assert.equal(parse('S → aSb | ε').rules.length, 2);
});

/** The questions that the sentences around the bridges name, each with a language of our own words, told by counting: with the grammar that was given, or with an expression. For 'kept' it is not L
    but the words of it that are kept, whichever L it is. In September 2019 c stands for the # between the two halves. */
const EVEN = '(aa ∪ bb ∪ (ab ∪ ba)(aa ∪ bb)*(ab ∪ ba))*', ODD = `${EVEN}(ab ∪ ba)(aa ∪ bb)*`, TWO = '(a ∪ b)* ∪ (b ∪ c)* ∪ (a ∪ c)*', two = w => new Set(w).size < 3, often = (w, t) => w.split(t).length - 1;
const NAMED = {
  given: { '2023-09 2α': ['01', w => of(w, '1') > 2, 'S → T1T1T1T; T → 0T | 1T | ε'], '2018-06 2α': ['ao', w => /^(a+o)*$/.test(w), 'S → XaMoS | ε; X → XaXa | a | ε; M → MaMa | ε'],
    '2019-06 2β': ['ab', w => w.length % 2 === 1 || w.slice(0, w.length / 2) !== w.slice(w.length / 2), 'S → A | B | AB | BA; A → a | aAa | aAb | bAa | bAb; B → b | aBa | aBb | bBa | bBb'] },
  kept: { '2026-06 2β': ['ab', third, right(gaps(JUN26_2B).regex)], '2023-09 2β': ['abc', two, TWO], '2022-06 2β': ['ab', w => !w.includes('ba'), 'a*b*'],
    '2019-09 2β': ['abc', w => of(w, 'c') === 1 && of(w.split('c')[0], 'a') % 2 === 0 && of(w.split('c')[0], 'b') % 2 === 1, `(${EVEN}b ∪ ${ODD}a)c(a ∪ b)*`] },
  regular: { '2025-09 2β': ['abc', two, TWO], '2020-09 2β': ['ab', w => often(w, 'ab') !== often(w, 'ba'), 'a(a ∪ b)*b ∪ b(a ∪ b)*a'], '2021-06-1500 2α': ['ab', ASKED['2021-06-1500'][1], ASKED['2021-06-1500'][3]], '2021-06-1300 2α': ['ab', ASKED['2021-06-1300'][1], ASKED['2021-06-1300'][3]] }
};
test('the page: a grammar was given, words were kept or the language was regular exactly where it says so', () => {
  const [, , given] = BRIDGES.lines, [kept, regular] = LIGHTS.lines;
  for (const [line, list] of [[given, NAMED.given], [kept, NAMED.kept], [regular, NAMED.regular]]) {
    assert.deepEqual([...line.asked].sort(), Object.keys(list).sort()); assert.deepEqual(line.asked, [...line.asked].sort().reverse(), 'the newest first');
    for (const [code, [alphabet, has, how]] of Object.entries(list)) {
      const [id, q] = code.split(' '), letters = [...alphabet], far = letters.length > 2 ? 7 : 9; assert.ok(EXAMS[id].points[q], code);
      if (how.includes('→')) assert.equal(differ(made(how), has, 8, { alphabet: letters }), null, code); else { const R = nfa(how, letters); for (const w of upTo(letters, far)) assert.equal(reads(R, w), has(w), `${code}: ${w}`); }
    }
  }
});

/* ----- hung into the game: lines in files of others (the head of notebook.js), so it is skipped until they are there ----- */
test('the page is written into the notebook by its name, as an area of its own, and grows there when the lights are on', { skip: PAGES.some(p => !MAP.pages(MAP.skill('exam-grammar-answer')).some(([name]) => name === p.id)) && 'src/courses/k25/skills/index.js does not have it yet' }, async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const told = [], p = createProgress({ save: createSave({ store: () => ({ getItem: () => null, setItem() {} }) }), courses: COURSES, maps: { k25: async () => MAP }, tell: m => told.push(m) }), [first, later] = PAGES; await p.study('k25'); p.went('k25', 'k25/coast');
  p.note('k25', 'exam-bridges'); p.note('k25', 'grammar-outside-in'); assert.equal(told[0].title, BRIDGES.name);
  const see = () => { const model = p.model('k25'), at = model.notes.findIndex(a => a.area === BRIDGES.name); assert.equal(model.notes.length, 2); assert.ok(!notes(model, 1 - at).includes('class="bridges"')); return [model.notes[at].items.map(i => i.id), notes(model, at)]; };
  const [ids, html] = see(); assert.deepEqual(ids, ['exam-bridges']); assert.ok(html.includes(first.sheet) && !html.includes(later.sheet));
  p.read('k25'); p.note('k25', 'exam-lights'); p.note('k25', 'exam-lights'); p.note('k25', 'exam-bridges'); assert.equal(told.filter(m => m.kind === 'note' && m.title === BRIDGES.name).length, 2, 'once for each part, however often it is written');
  const [both, more] = see(); assert.deepEqual(both, ['exam-bridges', 'exam-lights']); assert.ok(more.indexOf(first.sheet) >= 0 && more.indexOf(later.sheet) > more.indexOf(first.sheet)); assert.match(more, /class="fresh"[^>]*>Τα γεφύρια/);
});
test('both papers are found again under «Πρόοδος», and count for June 2026', { skip: !Object.hasOwn(SHEETS, 'june-2a') && 'src/courses/k25/sheets/list.js does not have them yet' }, async () => {
  for (const [s, q] of [[JUN26_2A, '2α'], [JUN26_2B, '2β']]) {
    assert.equal((await SHEETS[s.id].load()).sheet, s); assert.deepEqual(COURSES.k25.written[s.id], { exam: '2026-06', points: EXAMS['2026-06'].points[q] / 100, needs: EXAMS['2026-06'].needs[q] }); assert.equal(s.points, `${EXAMS['2026-06'].points[q]} μονάδες`);
  }
});

const ui = f => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8');
test('the answer sheet keeps the first sentence of whoever says `holds`', { skip: !ui('answer.js').includes('sheet.holds') && 'src/ui/answer.js does not know it yet' }, () => {
  assert.ok(JUN26_2B.holds); assert.match(ui('answer.js'), /classList\.toggle\('holds', !!sheet\.holds\)/); assert.match(ui('answer.css'), /\.holds:not\(\[data-phase=read\]\) \.given\{display:block/);
});

/* ----- every word as the script has it ----- */
const DOC = readFileSync(new URL('../docs/script-mountain.md', import.meta.url), 'utf8');
const part = title => { const at = DOC.indexOf(`\n## ${title}`); assert.ok(at >= 0, `no «${title}» in docs/script-mountain.md`); const end = DOC.indexOf('\n## ', at + 4); return DOC.slice(at, end < 0 ? undefined : end); };
const cells = row => row.split(/(?<!\\)\|/).slice(1, -1).map(c => c.trim()), table = (text, head) => { const at = text.indexOf(`| ${head} |`); assert.ok(at >= 0, `no table «${head}»`); return text.slice(at).split('\n\n')[0].split('\n').slice(2).map(cells); };
/** What a section says about its paper, in the shape of the sheet. */
function written(title) {
  const text = part(title), one = (re, what) => { const m = re.exec(text); assert.ok(m, `${title}: ${what}`); return bare(m[1]); };
  const notes = from => { const at = text.indexOf(from); return at < 0 ? [] : text.slice(at + from.length).split(/\n\n/)[0].split('\n').filter(l => l.startsWith('- ')).map(l => { const m = /^- «(.*?)»: (.*)$/.exec(l); assert.ok(m, l); return [bare(m[1]), bare(m[2])]; }); };
  return {
    question: one(/\*\*Πάνω στο χαρτί:\*\* «(.*)»\n/, 'the question'), steps: notes('Με μολύβι:'), tell: one(/\*Πριν γράψει:\*\s(.*)\n/, 'what he will do'), below: notes('ένα με κάθε E:'),
    rows: table(text, 'Γραμμή | Ερώτηση | Σωστό | Λάθος, και τι λέει').map(([line, ask, ok, no]) => ({
      line: bare(line), ask: bare(ask), ok: bare(ok), no: no ? no.split(/ · (?=\*)/).map(t => { const m = /^\*((?:\\\*|[^*])+)\*: (.*)$/.exec(t); assert.ok(m, `«${t}» has no piece in *…*`); return [bare(m[1]), bare(m[2])]; }) : []
    }))
  };
}
for (const [title, sheet] of [['Το χαρτί του Σταύρου', JUN26_2A], ['Το χαρτί της Ελευθερίας', JUN26_2B]]) test(`${title}: word for word as in the script`, () => {
  const w = written(title), p = sheet.parts[0], ids = p.lines.map(l => /\[(\w+)\]/.exec(l)?.[1] ?? null);
  assert.equal(bare(`${sheet.given} ${sheet.formula.map(f => f[1]).join('')}. ${sheet.asks.map(a => a[1]).join('')}`), w.question);
  assert.deepEqual(sheet.steps.map(s => s.note.map(bare)), w.steps); assert.equal(bare(p.tell), w.tell); assert.deepEqual(sheet.below ?? [], w.below);
  assert.deepEqual(p.lines.map(l => bare(l.replace(/\[\w+\]/, '[…]'))), w.rows.map(r => r.line));
  for (const [i, r] of w.rows.entries()) {
    if (!r.ask) { assert.equal(ids[i], null, r.line); continue; }
    const g = p.gaps[ids[i]]; assert.equal(g.ask, r.ask); assert.equal(right(g), r.ok); assert.deepEqual(g.choices.filter(c => !c.ok).map(c => [bare(c.text), bare(c.why)]), r.no);
  }
});
test('Στο τετράδιο: τα γεφύρια της εξέτασης: word for word as in the script', () => {
  const text = part('Στο τετράδιο'), when = t => /^\d/.test(t) ? t.split(', ').map(d => { const [m, y] = d.split('/'); return `${y}-${m.padStart(2, '0')} 2α`; }) : t;
  assert.deepEqual(BRIDGES.rows.map(r => [r.name, r.rules.join(', '), r.fell ?? [...r.asked].sort()]), table(text, 'Σχέδιο | Κανόνες | Πού έπεσε').map(([name, rules, where]) => { const w = when(bare(where)); return [bare(name), bare(rules), Array.isArray(w) ? w.sort() : w]; }));
  assert.equal(BRIDGES.first, bare(/Πάνω πάνω: «(.*?ε\.)»/.exec(text)[1]));
  /* «Έπεσε 9/2025, 6/2021 δύο φορές»: on the page that is a line of its own, as everywhere, which also says what was asked */
  const dates = codes => codes.map(c => /^(\d{4})-0?(\d+)/.exec(c)).map(m => `${m[2]}/${m[1]}`), told = codes => [...new Set(dates(codes))].map(d => dates(codes).filter(x => x === d).length > 1 ? `${d} δύο φορές` : d).join(', ');
  const listed = from => { const at = text.indexOf(from); assert.ok(at >= 0, from); return text.slice(at + from.length).trim().split(/\n\n/)[0].split('\n').map(l => bare(/^- «(.*)»$/.exec(l)[1])); };
  for (const [from, { lines }] of [['Και από κάτω τρεις γραμμές:', BRIDGES], ['γράφονται άλλες δύο:', LIGHTS]]) assert.deepEqual(lines.map(l => l.text + (l.asked ? ` Έπεσε ${told(l.asked)}.` : '')), listed(from));
});
