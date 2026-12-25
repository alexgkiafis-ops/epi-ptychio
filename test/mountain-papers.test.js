/* The two papers of the mountain (src/courses/k25/mountain/papers.js): nothing is missing in them, what they claim is true, every wrong piece is wrong and for the reason that is
   said, with the word that is named, and every word of them stands in docs/script-mountain.md as it is here. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { JUN26_2A, JUN26_2B } from '../src/courses/k25/mountain/papers.js';
import { SKILLS } from '../src/courses/k25/skills/index.js';
import { accepts as reads, differ as same } from '../src/theory/automata.js';
import { accepts, differ, intersect, isEmpty, parse, words } from '../src/theory/grammar.js';
import { parse as regex, toNFA } from '../src/theory/regex.js';
import { upTo } from '../src/theory/words.js';
import { blank, open, sheetProblems } from '../src/ui/marking.js';

const AB = ['a', 'b'], ABC = ['a', 'b', 'c'], BOTH = [JUN26_2A, JUN26_2B];
const gaps = s => s.parts[0].gaps, right = g => g.choices.find(c => c.ok).text, why = (g, text) => { const c = g.choices.find(c => !c.ok && c.text === text); assert.ok(c, `no such wrong piece: ${text}`); return c.why; };
/** How often each letter comes, if the word has them in this order. */
const counts = (w, order) => { let i = 0; const n = [...order].map(l => { const from = i; while (w[i] === l) i++; return i - from; }); return i === w.length ? n : null; };
/** The language of 2(α), told the slow way: letter by letter, and not by a grammar. */
const sum = w => { const n = l => [...w].filter(c => c === l).length; return [...w].every((c, i) => !i || w[i - 1] <= c) && n('b') === n('a') + n('c'); };

test('nothing is missing in any of them, and each mistake names a skill of the map', () => {
  const known = new Set(SKILLS.map(s => s.id));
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

/* ----- 2(α): the grammar ----- */
/** The rules as they stand on the paper, with a piece of your choice in a hole. */
const rules = (other = {}) => JUN26_2A.parts[0].lines.filter(l => /^[SXY] → /.test(l)).map(l => l.replace(/\[(\w+)\]/, (_, id) => other[id] ?? right(gaps(JUN26_2A)[id]))), grammar = other => parse(rules(other).join('\n'), ABC);
const from = (sign, g = grammar()) => ({ ...g, start: sign });

test('2(α): the finished grammar makes exactly the language, up to nine letters', () => {
  assert.deepEqual(rules().map(l => l[0]), ['S', 'X', 'Y']);
  assert.equal(differ(grammar(), sum, 9, { alphabet: ABC }), null);
  for (const w of upTo(ABC, 6)) { const n = counts(w, 'abc'); assert.equal(sum(w), !!n && n[1] === n[0] + n[2], w); }
});

test('2(α): the reason under it is true: X makes exactly the a^ib^i, Y exactly the b^kc^k, and side by side they are the language', () => {
  assert.equal(differ(from('X'), w => { const n = counts(w, 'ab'); return !!n && n[0] === n[1]; }, 9, { alphabet: ABC }), null);
  assert.equal(differ(from('Y'), w => { const n = counts(w, 'bc'); return !!n && n[0] === n[1]; }, 9, { alphabet: ABC }), null);
  for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) { const w = 'a'.repeat(i) + 'b'.repeat(i) + 'b'.repeat(k) + 'c'.repeat(k); assert.equal(w, 'a'.repeat(i) + 'b'.repeat(i + k) + 'c'.repeat(k)); assert.ok(sum(w)); }
});

test('2(α): every wrong piece is wrong, and for the reason that is said', () => {
  const g = gaps(JUN26_2A), a = 'a', b = 'b', c = 'c', forms = f => new Set(Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, k) => f(i, k))).flat());
  /* the three ways to cut the word */
  assert.equal(right(g.split), 'a^ib^i b^kc^k');
  const lost = forms((i, k) => a.repeat(i) + b.repeat(i) + c.repeat(k)), tied = forms(i => a.repeat(i) + b.repeat(2 * i) + c.repeat(i));
  assert.ok(lost.has('abc') && !sum('abc') && sum('abbc'));
  assert.ok(sum('ab') && !tied.has('ab')); for (const w of tied) assert.equal([...w].filter(x => x === a).length, [...w].filter(x => x === c).length);
  /* the rules */
  assert.ok(isEmpty(grammar({ S: 'aSb' })) && !words(from('S', grammar({ S: 'aSb' })), 9).length);
  const less = grammar({ X: 'aX' }); assert.ok(accepts(less, 'a') && !sum('a'));
  const beside = grammar({ X: 'abX' }); assert.ok(accepts(beside, 'abab') && /ba/.test('abab') && !sum('abab'));
  const turned = grammar({ Y: 'cYb' }); assert.ok(accepts(turned, 'cb') && !sum('cb')); for (const w of words(from('Y', turned), 8)) assert.match(w, /^c*b*$/);
});

/* ----- 2(β): L ∩ R ----- */
const third = w => w.length > 2 && w[w.length - 3] === 'a', nfa = t => toNFA(regex(t, AB), AB);

test('2(β): the expression gives exactly the words with an a third from the end, and the wrong ones do not', () => {
  const g = gaps(JUN26_2B).regex, R = nfa(right(g));
  for (const w of upTo(AB, 9)) assert.equal(reads(R, w), third(w), w);
  const loose = g.choices[1], front = g.choices[2];
  assert.ok(reads(nfa(loose.text), 'a') && !third('a')); assert.match(loose.why, /τη λέξη a,/);
  assert.ok(third('aab') && !reads(nfa(front.text), 'aab')); assert.match(front.why, /την aab/);
  for (const w of upTo(AB, 7)) assert.equal(reads(nfa(front.text), w), w[2] === 'a', w);   /* the third from the beginning */
  for (const c of [loose, front]) assert.ok(same(nfa(c.text), R), c.text);
});

test('2(β): L′ is L ∩ R for every L one can think of, the union is not, and it is context-free', () => {
  const R = nfa(right(gaps(JUN26_2B).regex)); assert.equal(right(gaps(JUN26_2B).both), 'L ∩ R');
  for (const text of ['S → bSa | ε', 'S → aSb | ε', 'S → aSa | bSb | a | b | ε', 'S → aSbS | bSaS | ε', 'S → SS | a']) {
    const L = parse(text, AB); assert.equal(differ(intersect(L, R), w => accepts(L, w) && third(w), 8, { alphabet: AB }), null, text);
  }
  /* on the rope: bbaa balances and has no a at the ladder, so it is in L ∪ R and not in L′ */
  const rope = parse('S → bSa | ε', AB); assert.ok(accepts(rope, 'bbaa') && !third('bbaa')); assert.ok(accepts(rope, 'bbbaaa') && third('bbbaaa'));
});

test('2(β): with another context-free one it does not always hold: a^mb^mc^k and a^kb^mc^m leave a^nb^nc^n', () => {
  const one = parse('S → XC\nX → aXb | ε\nC → cC | ε', ABC), two = parse('S → AY\nA → aA | ε\nY → bYc | ε', ABC);
  for (const w of upTo(ABC, 9)) { const n = counts(w, 'abc'); if (!n) continue; assert.equal(accepts(one, w) && accepts(two, w), n[0] === n[1] && n[1] === n[2], w); }
});

/* ----- every word as the script has it ----- */
const DOC = readFileSync(new URL('../docs/script-mountain.md', import.meta.url), 'utf8'), bare = t => t.replace(/\\([|*])/g, '$1').replace(/\s+/g, ' ').trim();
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
  assert.deepEqual(sheet.steps.map(s => s.note), w.steps); assert.equal(p.tell, w.tell); assert.deepEqual(sheet.below ?? [], w.below);
  assert.deepEqual(p.lines.map(l => l.replace(/\[\w+\]/, '[…]')), w.rows.map(r => r.line));
  for (const [i, r] of w.rows.entries()) {
    if (!r.ask) { assert.equal(ids[i], null, r.line); continue; }
    const g = p.gaps[ids[i]]; assert.equal(g.ask, r.ask); assert.equal(right(g), r.ok); assert.deepEqual(g.choices.filter(c => !c.ok).map(c => [c.text, c.why]), r.no);
  }
});
