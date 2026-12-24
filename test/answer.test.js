/* The sheets that are answered in writing: every way of asking is played in Node, right and wrong (src/ui/marking.js), and the four sheets are worked out again
   with src/theory. The page itself (answer.js) is looked at in a browser, in the place k25/desk. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { inL, JUN26_2A } from '../src/courses/k25/sheets/grammar.js';
import { SEP19_1B } from '../src/courses/k25/sheets/pumping.js';
import { SEP21_3 } from '../src/courses/k25/sheets/reduction.js';
import { JUN26_4 } from '../src/courses/k25/sheets/truth.js';
import { SKILLS } from '../src/courses/k25/skills/index.js';
import { opponent, splits, pump, escape } from '../src/theory/pumping.js';
import { orders } from '../src/theory/proofs.js';
import { reverse, upTo } from '../src/theory/words.js';
import { blank, open, sheetProblems } from '../src/ui/marking.js';

const SHEETS = { SEP19_1B, JUN26_2A, SEP21_3, JUN26_4 }, tiles = r => ({ rows: Object.fromEntries(Object.entries(r).map(([a, t]) => [a, [...t]])) });
const inPump = w => { const n = w.indexOf('b'); return n >= 0 && w.length >= 2 * n + 1 && w.endsWith('a'.repeat(n)); };
const each = f => { for (const [name, s] of Object.entries(SHEETS)) for (const [n, p] of s.parts.entries()) f(p, `${name} ${n}`); };
const [DRAFT, PROOF] = SEP19_1B.parts, GRAMMAR = JUN26_2A.parts[1], TRUTH = JUN26_4.parts[0];
/** Puts the cards there in this order. */
const lay = (m, ids) => { for (const id of ids) assert.ok(m.press('piece', id), id); };

test('the sheets hold what they promise', () => { for (const [name, s] of Object.entries(SHEETS)) assert.deepEqual(sheetProblems(s), [], name); });
test('a sheet that breaks a promise is caught', () => {
  const s = structuredClone(SEP21_3); delete s.parts[1].wrong[0].why; s.parts[0].gaps.from.choices[0].ok = false; s.steps[0].show = ['nothing'];
  assert.ok(sheetProblems(s).length >= 3);
});
test('every skill that a mistake names is on the map', () => each((p, at) => {
  const named = [p, ...p.steps ?? [], ...p.wrong ?? [], ...Object.values(p.gaps ?? {}), ...p.items ?? []].map(x => x.skill).filter(Boolean), known = new Set(SKILLS.map(s => s.id));
  for (const k of named) assert.ok(known.has(k), `${at}: ${k}`);
}));
test('the right answer passes, also after it was put away and taken out again', () => each((p, at) => {
  const m = open(p, blank(p)), again = open(p, JSON.parse(JSON.stringify(m.save())));
  for (const x of [m, again]) { assert.ok(x.ready, at); assert.equal(x.read().fail, null, at); assert.ok(x.whole().length, at); }
}));

test('a proof: the first line that comes too soon is the one that is marked', () => {
  const m = open(PROOF); lay(m, ['fact', 'word', 'suppose', 'cut', 'y', 'twice', 'out', 'end']);
  const r = m.read(); assert.equal(r.fail.id, 'word'); assert.deepEqual(r.passed, ['fact']); assert.match(r.fail.says, /Θεώρημα Άντλησης/);
  /* He takes both out, and they go where the first of them was. */
  assert.ok(m.press('row', 'suppose')); assert.ok(m.press('row', 'word')); lay(m, ['suppose', 'word']); assert.equal(m.read().fail, null);
});
test('a proof: a line that does not belong says why, and more than one order is right', () => {
  const m = open(PROOF); lay(m, ['suppose', 'word', 'cut', 'pick', 'fact', 'y', 'twice', 'out']); assert.ok(m.ready); assert.equal(m.press('piece', 'end'), false);
  const r = m.read(); assert.equal(r.fail.id, 'pick'); assert.match(r.fail.says, /δεν το διαλέγουμε/); m.press('row', 'pick'); lay(m, ['end']); assert.equal(m.read().fail.id, 'end');
});
test('a proof: a line that came too soon goes down by itself, and nothing else has to be taken out', () => {
  const m = open(PROOF); lay(m, ['fact', 'word', 'suppose', 'cut', 'y', 'twice', 'out', 'end']); const { fail } = m.read();
  assert.equal(fail.mend.kind, 'down'); assert.match(fail.mend.ask, /↓/); assert.ok(m.rows()[0].move.down && !m.rows()[0].move.up); assert.equal(m.press('up', 'fact'), false);
  assert.ok(m.press('down', 'word')); assert.ok(m.ready); assert.equal(m.read().fail, null); assert.ok(m.press('up', 'word')); assert.equal(m.read().fail.id, 'word');
});
test('a proof: a line passes the empty place too, and the next one still goes there', () => {
  const m = open(PROOF); lay(m, ['suppose', 'fact', 'word']); m.press('row', 'fact'); assert.deepEqual(m.rows().map(r => r.id), ['suppose', '', 'word']);
  assert.ok(m.press('down', 'suppose')); assert.deepEqual(m.rows().map(r => r.id), ['', 'suppose', 'word']); assert.ok(m.press('up', 'suppose')); assert.ok(m.press('up', 'word')); assert.deepEqual(m.rows().map(r => r.id), ['suppose', 'word', '']);
  assert.equal(m.press('down', 'suppose'), true); assert.deepEqual(m.rows().map(r => r.id), ['word', 'suppose', '']);
});
test('a proof: a line that needs what is not there asks for another one to go, not for itself', () => {
  const m = open(PROOF); lay(m, ['suppose', 'word', 'cut', 'pick', 'y', 'twice', 'out', 'end']); const { fail } = m.read(); assert.ok(['row', 'other'].includes(fail.mend.kind)); assert.ok(fail.mend.goal.length <= 50);
});
test('a grammar begins with the rules that are given, until he has rules of his own', () => {
  const p = { ...GRAMMAR, given: { S: ['A', 'B'], A: ['a'] } }, text = m => m.save().rows;
  assert.deepEqual(text(open(p)), { S: ['A', 'B'], A: ['a'], B: [] }); assert.deepEqual(text(open(p, { rows: { S: ['B'] } })), { S: ['B'], A: [], B: [] });
});
test('a proof: how many orders are right', () => { assert.equal(orders(PROOF), 6); const m = open(PROOF); lay(m, ['suppose', 'word', 'cut', 'y', 'fact', 'twice', 'out', 'end']); assert.equal(m.read().fail, null); });
test('the cards never lie there in their order', () => each(p => { if (p.ask !== 'order') return; const ids = open(p).ask().pieces.map(x => x.id); assert.notEqual(ids[0], p.steps[0].id); assert.notDeepEqual(ids.filter(id => p.steps.some(s => s.id === id)), p.steps.map(s => s.id)); }));

test('a gap: a wrong piece is marked, told why, and not offered again', () => {
  const m = open(DRAFT); m.press('piece', '0'); m.press('piece', '1'); for (const i of ['0', '0', '0']) m.press('piece', i); assert.ok(m.ready);
  const r = m.read(); assert.equal(r.fail.id, 'when'); assert.equal(r.passed.length, 1); assert.match(r.fail.says, /baa/);
  assert.equal(m.press('piece', '1'), false); assert.ok(m.ask().pieces.find(p => p.id === '1').off); m.press('piece', '0'); assert.equal(m.read().fail, null);
});
test('a gap: only the lines that are asked about are shown', () => { const m = open(DRAFT); assert.equal(m.rows().length, 1); m.press('piece', '0'); assert.equal(m.rows().length, 2); });

test('a grammar: the shortest word it gets wrong, and whose rule it is', () => {
  const at = r => open(GRAMMAR, tiles(r)).read().fail;
  assert.match(at({ S: 'AB', A: 'aAb', B: 'bBc|ε' }).says, /Το A δεν τελειώνει ποτέ/); assert.deepEqual(at({ S: 'AB', A: 'aAb', B: 'bBc|ε' }).marks, ['A']);
  assert.match(at({ S: 'AB', A: 'aAb|ε', B: '' }).says, /το B δεν έχει κανέναν κανόνα/);
  assert.match(at({ S: 'AB', A: 'aAb|ε', B: 'Bc|ε' }).says, /Η λέξη c βγαίνει από το S.*S ⇒ AB ⇒ B ⇒ Bc ⇒ c/); assert.deepEqual(at({ S: 'AB', A: 'aAb|ε', B: 'Bc|ε' }).marks, ['B']);
  assert.match(at({ S: 'aSb|B', A: '', B: 'bBc|ε' }).says, /Η λέξη abbc ανήκει στην L/);
  assert.match(at({ S: 'AB|', A: 'aAb|ε', B: 'bBc|ε' }).says, /Δίπλα στο \|/);
});
test('a grammar: every right one is right, and its reasoning is only said when it is true of it', () => {
  for (const r of [{ S: 'AB', A: 'aAb|ε', B: 'bBc|ε' }, { S: 'AB|A|B|ε', A: 'aAb|ab', B: 'bBc|bc' }]) assert.equal(open(GRAMMAR, tiles(r)).read().fail, null, JSON.stringify(r));
  assert.match(open(GRAMMAR, tiles({ S: 'AB', A: 'aAb|ε', B: 'bBc|ε' })).whole().map(l => l.html).join().replaceAll('\u00a0', ' '), /Το A παράγει ακριβώς/);
  assert.doesNotMatch(open(GRAMMAR, tiles({ S: 'AB|A|B|ε', A: 'aAb|ab', B: 'bBc|bc' })).whole().map(l => l.html).join().replaceAll('\u00a0', ' '), /Το A παράγει ακριβώς/);
});
test('a grammar: every mistake says which skill it is about', () => {
  for (const rules of [{ S: 'AB', A: 'aAb', B: 'bBc|ε' }, { S: 'AB', A: 'aAb|ε', B: '' }, { S: 'AB', A: 'aAb|ε', B: 'Bc|ε' }]) assert.equal(open(GRAMMAR, tiles(rules)).read().fail.skill, GRAMMAR.skill);
  assert.ok(GRAMMAR.skill);
});
test('a grammar: the second time the same rule fails, he is told what it has to do', () => {
  const m = open(GRAMMAR, tiles({ S: 'AB', A: 'aAb', B: 'bBc|ε' })); assert.equal(m.read().fail.more, null); assert.match(m.read().fail.more, /^Το A φτιάχνει/);
});
test('a grammar: what is said about a word is so', () => {
  for (const w of upTo(['a', 'b', 'c'], 6)) { const [i, j, k] = ['a', 'b', 'c'].map(l => [...w].filter(x => x === l).length), sorted = /^a*b*c*$/.test(w); assert.equal(inL(w), sorted && j === i + k, w); assert.equal(/δεν είναι στη σειρά/.test(GRAMMAR.why(w)), !sorted); if (sorted && !inL(w)) assert.ok(GRAMMAR.why(w).endsWith(`πρέπει να είναι ${i + k}.`)); }
});

test('Σωστό or Λάθος: a wrong verdict and a wrong reason both come back', () => {
  const m = open(TRUTH), item = TRUTH.items[0], ok = item.reasons.findIndex(r => r.ok), off = item.reasons.findIndex(r => r.says === item.truth && !r.ok), other = item.reasons.findIndex(r => r.says !== item.truth);
  const rest = () => { for (const i of TRUTH.items.slice(1)) if (!m.ready) { m.press('piece', String(i.truth)); m.press('piece', String(i.reasons.findIndex(r => r.ok))); } };
  m.press('piece', 'false'); m.press('piece', String(other)); rest(); assert.ok(m.ready); assert.equal(m.read().fail.says, item.reasons[other].why);
  m.press('piece', 'true'); m.press('piece', String(off)); assert.ok(m.ready); assert.equal(m.read().fail.says, item.reasons[off].why);
  m.press('piece', 'true'); m.press('piece', String(ok)); assert.equal(m.read().fail, null);
});
test('three are right and three are wrong, as the exam wants it', () => assert.deepEqual([true, false].map(t => TRUTH.items.filter(i => i.truth === t).length), [3, 3]));

/* ----- what the sheets say, worked out ----- */
test('pumping: a^k b a^m is in L exactly when m ≥ k, and the words of the sheet are where it says', () => {
  for (let k = 0; k < 7; k++) for (let m = 0; m < 9; m++) assert.equal(inPump('a'.repeat(k) + 'b' + 'a'.repeat(m)), m >= k);
  for (const w of ['aabbaa', 'baa']) assert.ok(inPump(w), w); for (const w of ['aab', 'ababab', 'ab']) assert.ok(!inPump(w), w);
});
test('pumping: i = 2 wins against every cut of a^N b a^N, i = 0 and i = 1 against none, and b a^N can be held', () => {
  for (let N = 1; N < 7; N++) {
    const u = 'a'.repeat(N) + 'b' + 'a'.repeat(N);
    for (const c of splits(u, N)) { assert.ok(/^a+$/.test(c.y)); assert.ok(!inPump(pump(c, 2))); assert.ok(inPump(pump(c, 0))); assert.ok(inPump(pump(c, 1))); }
    if (N > 1) { const c = opponent(inPump, 'b' + 'a'.repeat(N), N); assert.equal(escape(inPump, c), null); }
  }
});
test('Σωστό or Λάθος: the examples', () => {
  const holds = w => w + reverse(w) === reverse(w) + w;
  for (const w of ['a', 'aa', 'aaa', '']) assert.ok(holds(w)); assert.ok(!holds('ab')); assert.equal('ab' + reverse('ab'), 'abba'); assert.equal(reverse('ab') + 'ab', 'baab');
});
