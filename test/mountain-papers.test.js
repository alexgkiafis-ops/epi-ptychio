/* What is written on paper on the mountain: the two halves of question 2 of June 2026 (src/courses/k25/mountain/papers.js) and the page «Τα γεφύρια της εξέτασης» of the notebook
   (notebook.js). Nothing is missing in them, what they claim is true, every wrong piece is wrong and for the reason that is said, with the word that is named, every drawing is a
   word of the rules under it, and every word of all three stands in docs/script-mountain.md as it is here. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BRIDGES, PAGE, bridge, word } from '../src/courses/k25/mountain/notebook.js';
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
import { notes } from '../src/ui/sheet.js';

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
  for (const s of BOTH) for (const t of [...s.parts[0].lines.filter(l => l.length > 24), ...Object.values(gaps(s)).flatMap(g => g.choices.map(c => c.text)).filter(t => !/\p{Script=Greek}/u.test(t))]) assert.doesNotMatch(t, / [→∪∩]|[→∪∩] |\w b\^k/u, t);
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

test('2(α): every wrong piece is wrong, and for the reason that is said', () => {
  const g = gaps(JUN26_2A), forms = f => new Set(Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, k) => f(i, k))).flat()), row = (l, n) => l.repeat(n);
  /* the three ways to cut the word */
  assert.equal(right(g.split), 'a^ib^i b^kc^k');
  const lost = forms((i, k) => row('a', i) + row('b', i) + row('c', k)), tied = forms(i => row('a', i) + row('b', 2 * i) + row('c', i));
  assert.match(wrong(g.split, 'a^ib^i c^k'), /i = 1 και k = 1 .*\babc\b.*δύο b/); assert.ok(lost.has('abc') && !sum('abc') && sum('abbc'));
  assert.match(wrong(g.split, 'a^ib^{2i}c^i'), /πάντα όσα και τα c.*Η ab ανήκει/); assert.ok(sum('ab') && !tied.has('ab')); for (const w of tied) assert.equal(of(w, 'a'), of(w, 'c'));
  /* the rules */
  assert.match(wrong(g.S, 'aSb'), /b στο τέλος.*είναι τα c/); assert.ok(sum('abbc') && sum('bc')); assert.ok(isEmpty(grammar({ S: 'aSb' })) && !words(from('S', grammar({ S: 'aSb' })), 9).length);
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

test('the page: every drawing has a stone for each letter, a thread for each pair, and lies inside its box', () => {
  for (const r of BRIDGES.rows) {
    const svg = bridge(r.draw), [x, y, w, h] = /viewBox="([^"]+)"/.exec(svg)[1].split(' ').map(Number), letters = [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)">(.)<\/text>/g)], n = arches(r).reduce((n, a) => n + a.pairs.length, 0);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/); assert.deepEqual([x, w > 0, h > 0], [0, true, true]);
    assert.equal(letters.length, arches(r).map(word).join('').length, r.name); assert.equal(svg.match(/class="tie" d="M[^"L]*Q/g).length, n, r.name); assert.equal(svg.match(/class="board"/g)?.length ?? 0, arches(r).filter(a => a.over).length);
    assert.deepEqual([...svg.matchAll(/<text[^>]*>([^<]{2,}|ή)<\/text>/g)].map(m => m[1]), { one: ['μαζί'], or: ['ή'] }[r.id] ?? [], 'the only words in a drawing');
    for (const [, , ty] of letters) assert.ok(+ty > y && +ty < y + h, r.name); assert.ok(w <= 335, `${r.name} is ${w} wide: a column of a narrow phone has 350`);
  }
});

test('the page: it has everything of every row, the piece of the rule that is yellow in the drawing, and closes what it opens', () => {
  const html = PAGE.sheet, items = html.split('<li>').slice(1), text = t => t.replace(/<svg.*?<\/svg>/g, '').replace(/<sup>(.*?)<\/sup>/g, '^$1').replace(/<[^>]+>/g, '').replace(/\s+/g, ' '); assert.equal(PAGE.name, BRIDGES.name); assert.equal(items.length, BRIDGES.rows.length);
  for (const [i, r] of BRIDGES.rows.entries()) {
    assert.ok(text(items[i]).includes(bare(r.name))); assert.equal(items[i].match(/<svg /g).length, 1); for (const t of [...r.rules, ...r.more ?? []]) assert.ok(text(items[i]).includes(t), t);
    const outer = arches(r).map(a => { const [x, y] = halves(a.pairs[0]), v = a.over && !a.over[1] ? a.over[0] : 'S'; return `${x}${v}${y}`; }); assert.deepEqual([...items[i].matchAll(/<i>(.*?)<\/i>/g)].map(m => m[1]), outer, r.name);
  }
  for (const tag of ['ul', 'li', 'p', 'span', 'svg', 'g', 'h3', 'header', 'b', 'i', 'mark']) assert.equal(html.match(new RegExp(`<${tag}[ >]`, 'g')).length, html.match(new RegExp(`</${tag}>`, 'g')).length, tag);
});

/* ----- hung into the game: lines in files of others (the head of notebook.js), so it is skipped until they are there ----- */
test('the page is written into the notebook by its name, as an area of its own', { skip: !MAP.pages(MAP.skill('exam-grammar-answer')).some(([name]) => name === PAGE.id) && 'src/courses/k25/skills/index.js does not have it yet' }, async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const told = [], p = createProgress({ save: createSave({ store: () => ({ getItem: () => null, setItem() {} }) }), courses: COURSES, maps: { k25: async () => MAP }, tell: m => told.push(m) }); await p.study('k25'); p.went('k25', 'k25/coast');
  p.note('k25', PAGE.id); p.note('k25', 'grammar-outside-in'); assert.equal(told[0].title, BRIDGES.name);
  const model = p.model('k25'), at = model.notes.findIndex(a => a.area === BRIDGES.name); assert.deepEqual(model.notes[at].items.map(i => i.id), [PAGE.id]); assert.equal(model.notes.length, 2);
  assert.ok(notes(model, at).includes(PAGE.sheet)); assert.ok(!notes(model, 1 - at).includes('class="bridges"'));
});
test('both papers are found again under «Πρόοδος», and count for June 2026', { skip: !Object.hasOwn(SHEETS, 'june-2a') && 'src/courses/k25/sheets/list.js does not have them yet' }, async () => {
  for (const [s, q] of [[JUN26_2A, '2α'], [JUN26_2B, '2β']]) {
    assert.equal((await SHEETS[s.id].load()).sheet, s); assert.deepEqual(COURSES.k25.written[s.id], { exam: '2026-06', points: EXAMS['2026-06'].points[q] / 100, needs: EXAMS['2026-06'].needs[q] }); assert.equal(s.points, `${EXAMS['2026-06'].points[q]} μονάδες`);
  }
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
  assert.ok(bare(text).includes(`«${BRIDGES.last}»`), BRIDGES.last);
});
