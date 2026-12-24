/* The skill map of Κ25: src/courses/k25/skills. The seven parts are written by different hands, so every fault is listed at once,
   with the skill it is in. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, NOTES, SKILLS, below, gap, grade, missing, next, pages, readiness, skill } from '../src/courses/k25/skills/index.js';
import { EXAMS } from '../src/courses/k25/skills/exams.js';
import { TOLLS } from '../src/courses/k25/coast/play.js';

const PARTS = ['basics', 'words', 'regular', 'pumping', 'contextfree', 'machines', 'undecidable'];
const parts = await Promise.all(PARTS.map(async name => [name, (await import(`../src/courses/k25/skills/${name}.js`)).default]));
const all = parts.flatMap(([, list]) => list), by = new Map(all.map(s => [s.id, s])), ids = SKILLS.map(s => s.id);
const PAGES = [0, 17, 9, 15, 6, 14, 6, 13, 6, 8, 23, 24];   /* of the eleven slide files */
const words = text => text.trim().split(/\s+/).length, filled = x => typeof x === 'string' && x.trim() !== '';
const questions = Object.entries(EXAMS).flatMap(([e, { points }]) => Object.keys(points).map(q => `${e} ${q}`));
/** Runs `find` on every skill. It returns what is wrong there, if anything. */
const none = find => assert.deepEqual(all.flatMap(s => [find(s)].flat().filter(Boolean).map(m => `${s.id}: ${m}`)), []);

let seed = 25;
const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
/** Somebody who learned `n` skills, always one that was within reach. */
function learner(n) {
  const known = new Set();
  while (known.size < n) { const open = next(known); known.add(open[Math.floor(rnd() * open.length)]); }
  return known;
}

/* ---------- The data ---------- */

test('no id twice, no need that does not exist, no circle', () => {
  assert.deepEqual(all.map(s => s.id).filter((id, i, l) => l.indexOf(id) !== i), []);
  none(s => /^[a-z][a-z0-9-]*$/.test(s.id) ? '' : 'not an id');
  none(s => s.needs.filter(n => !by.has(n)).map(n => `needs ${n}, which does not exist`));
  none(s => new Set(s.needs).size < s.needs.length && 'the same need twice');
  none(s => below(s.id).includes(s.id) && 'stands on itself');
});

test('every skill comes after all that it needs, in its own file and in SKILLS', () => {
  assert.equal(SKILLS.length, all.length);
  for (const [name, list] of [...parts, ['SKILLS', SKILLS]]) {
    const at = new Map(list.map((s, i) => [s.id, i]));
    assert.deepEqual(list.flatMap((s, i) => s.needs.filter(n => at.get(n) >= i).map(n => `${s.id} before ${n}`)), [], name);
  }
});

test('every skill has all its texts, and nothing longer than 45 words where the player reads', () => {
  none(s => ['name', 'can', 'do', 'simple', 'formal'].filter(k => !filled(s[k])).map(k => `no ${k}`));
  none(s => ['yes', 'no'].filter(k => !filled(s.example?.[k])).map(k => `no example.${k}`));
  none(s => words(s.simple) > 45 && `simple has ${words(s.simple)} words`);
  none(s => [['do', s.do], ['yes', s.example.yes], ['no', s.example.no], ...s.traps.flatMap(t => [['why', t.why], ['show', t.show]])]
    .filter(([, text]) => words(text) > 45).map(([k, text]) => `${k} has ${words(text)} words`));
  none(s => s.unit in AREAS ? '' : `unit ${s.unit}`);
  none(s => /\p{Extended_Pictographic}/u.test(JSON.stringify(s)) && 'an emoji');
});

test('a long exam wording is written in steps, one on each line, as on paper', () => {
  none(s => words(s.formal) > 90 && s.formal.split('\n').filter(l => words(l) > 70).map(l => `formal has a line of ${words(l)} words: ${l.slice(0, 30)}…`));
});

test('every trap can be seen, explained and shown, and its fix is a skill that can be trained first', () => {
  none(s => s.traps.length ? '' : 'no traps');
  none(s => s.traps.flatMap((t, i) => ['sign', 'why', 'show'].filter(k => !filled(t[k])).map(k => `trap ${i} has no ${k}`)));
  none(s => s.traps.filter(t => t.fix !== null && !by.has(t.fix)).map(t => `no such fix: ${t.fix}`));
  none(s => s.traps.filter(t => by.has(t.fix) && below(t.fix).includes(s.id)).map(t => `${t.fix} stands on it, so it cannot be the fix`));
  none(s => new Set(s.traps.map(t => t.sign)).size < s.traps.length && 'two traps with the same sign');
});

test('every symbol in the exam wording is explained there or in a skill below', () => {
  const SIGNS = [...'∈∉⊆⊂∅∪∩∃∀⇒⇔◦▷⊔ℕℤℚℝ≠≤≥×⊢'], LETTERS = [...'εδΣ'];   /* the letters only where they are not part of a word */
  const has = (text, c) => SIGNS.includes(c) ? text.includes(c) : new RegExp(`(?<!\\p{Script=Greek})${c}(?!\\p{Script=Greek})`, 'u').test(text);
  none(s => {
    const told = [s.id, ...below(s.id)].flatMap(i => by.get(i).symbols.map(([sign]) => sign)).join(' ');
    return [...SIGNS, ...LETTERS].filter(c => has(s.formal, c) && !told.includes(c)).map(c => `${c} is not explained`);
  });
  none(s => s.symbols.filter(p => p.length !== 2 || !p.every(filled)).map(p => `symbol ${JSON.stringify(p)}`));
});

test('a skill that is taught in two steps has a page for each, and the first says nothing that is only taught later', () => {
  const two = SKILLS.filter(s => s.note); assert.ok(two.length);
  assert.deepEqual(Object.values(NOTES).sort(), two.map(s => s.id).sort(), 'a page for the second step of each'); assert.ok(Object.keys(NOTES).every(n => !by.has(n)), 'and its name is no skill');
  for (const s of two) {
    const [[a, first], [b, second]] = pages(s); assert.deepEqual([a, NOTES[b], second], [s.id, s.id, s]);
    for (const k of ['name', 'simple', 'formal']) assert.ok(filled(first[k]) && first[k] !== second[k], `${s.id}: ${k}`);
    for (const t of [first.simple, first.example.yes, first.example.no]) assert.ok(words(t) <= 45, `${words(t)} words: ${t}`);
  }
  assert.deepEqual(pages(skill('dfa-run')), [['dfa-run', skill('dfa-run')]]);
});

test('the note after the tolls is the machine of the tolls: its arrows, and its two words', () => {
  const { note } = skill('dfa-design'), name = { locked: 'q₀', open: 'q₁', alarm: 'q₂' }, go = w => [...w].reduce((q, l) => TOLLS.moves.find(m => m[0] === q && m[1] === l)[2], TOLLS.start);
  for (const [p, l, q] of TOLLS.moves) assert.ok(note.formal.includes(`δ(${name[p]}, ${l}) = ${name[q]}`), `${p} ${l}`);
  assert.equal(note.formal.match(/δ\(/g).length, TOLLS.moves.length); assert.ok(TOLLS.finals.includes(go('bab')) && note.example.yes.startsWith('Η bab:') && note.example.yes.includes(name[go('bab')])); assert.ok(!TOLLS.finals.includes(go('ab')) && note.example.no.startsWith('Η ab:'));
});

test('«αν και μόνο αν» is never written to somebody who has not met it', () => {
  const PHRASE = /⇔|αν και μόνο αν/, texts = s => [s.can, s.do, s.simple, s.formal, ...Object.values(s.example), ...s.traps.flatMap(t => [t.sign, t.why, t.show])];
  none(s => texts(s).some(t => PHRASE.test(t)) && ![s.id, ...below(s.id)].some(i => by.get(i).symbols.some(p => PHRASE.test(p.join(' ')))) && 'nothing explains it');
});

test('slides and exam questions that a skill mentions exist', () => {
  none(s => s.slides.filter(r => { const [u, p] = r.split(':').map(Number); return !(p >= 1 && p <= PAGES[u]); }).map(r => `slide ${r}`));
  /* 2022-06 4(;) is three questions here, 4(;)α and on */
  none(s => s.asked.filter(q => !questions.some(k => k === q || q.endsWith('(;)') && k.startsWith(q))).map(q => `question ${q}`));
});

/* ---------- The exams ---------- */

test('all 30 exams are there, every question has points and needs that exist, and none needs too much', () => {
  assert.equal(Object.keys(EXAMS).length, 30);
  for (const [e, { points, needs }] of Object.entries(EXAMS)) {
    assert.deepEqual(Object.keys(needs), Object.keys(points), e);
    for (const q in points) {
      assert.ok(points[q] > 0 && needs[q].length >= 1 && needs[q].length <= 7, `${e} ${q}`);
      assert.deepEqual(needs[q].filter(n => !by.has(n)), [], `${e} ${q}`);
      assert.equal(new Set(needs[q]).size, needs[q].length, `${e} ${q}`);
    }
  }
});

test('exams that were saved whole have ten true or false, and add up to 100 (40 in 2012-02)', () => {
  const PARTLY = ['2006-02', '2007-07', '2014-07', '2015-06', '2017-09', '2020-07', '2020-09', '2021-06-1500', '2021-09', '2022-06', '2025-06'];
  for (const [e, { points }] of Object.entries(EXAMS)) {
    const sum = Object.values(points).reduce((a, b) => a + b), full = e === '2012-02' ? 40 : 100;
    if (PARTLY.includes(e)) { assert.ok(sum < full, e); continue; }
    assert.equal(sum, full, e);
    assert.equal(Object.keys(points).filter(q => q[0] === '4').length, 10, e);
  }
});

test('nothing is taught in vain: every skill is in some exam question, or below one that is', () => {
  const used = new Set(Object.values(EXAMS).flatMap(e => Object.values(e.needs).flat()).flatMap(i => [i, ...below(i)]));
  assert.deepEqual(ids.filter(i => !used.has(i)), []);
});

test('a skill that is there for one question only is on the way to that question', () => {
  none(s => s.asked.length === 1 && questions.includes(s.asked[0]) && (([e, q]) => {
    const needs = EXAMS[e].needs[q];
    return ![...needs, ...needs.flatMap(below)].includes(s.id) && `${s.asked[0]} does not lead to it`;
  })(s.asked[0].split(' ')));
});

/* ---------- The functions ---------- */

test('grade: 0 with nothing, 10 with everything, and it never falls when something is learned', () => {
  assert.equal(grade(new Set()), 0); assert.equal(grade(new Map()), 0);
  assert.equal(grade(new Set(ids)), 10); assert.equal(grade(new Map(ids.map(i => [i, 1]))), 10);
  const known = new Set();
  let last = 0;
  for (const id of ids) { known.add(id); const now = grade(known); assert.ok(now >= last, id); last = now; }
  assert.ok(Math.abs(grade(new Map(ids.map(i => [i, .4]))) - 4) < 1e-9);
});

test('readiness: every exam with its name, newest first, and a question is worth its weakest skill', () => {
  const list = readiness(new Set(ids));
  assert.deepEqual(list[0], { id: '2026-06', name: 'Ιούνιος 2026', share: 1 });
  assert.equal(list.length, 30); assert.ok(list.every((e, i) => e.share === 1 && !/undefined/.test(e.name) && !(i && e.id > list[i - 1].id)));
  assert.equal(list.find(e => e.id === '2021-06-1300').name, 'Ιούνιος 2021, 13:00');
  const { points, needs } = EXAMS['2026-06'], weak = new Map(ids.map(i => [i, 1])), [first] = needs['1α'];
  weak.set(first, .5);
  const lost = Object.keys(points).filter(q => needs[q].includes(first)).reduce((sum, q) => sum + points[q] / 2, 0);
  assert.ok(Math.abs(readiness(weak)[0].share - (1 - lost / 100)) < 1e-9);
});

test('next: what is within reach, and by following it everything is learned', () => {
  assert.deepEqual(next(new Set()), ids.filter(i => !skill(i).needs.length));
  assert.ok(next(new Set()).length >= 3, 'more than one way to begin');
  const known = new Set();
  for (let open; (open = next(known)).length;) {
    for (const i of open) assert.ok(!known.has(i) && skill(i).needs.every(n => known.has(n)), i);
    known.add(open.at(-1));
  }
  assert.equal(known.size, ids.length);
  assert.deepEqual(next(new Map(ids.map(i => [i, .3]))), next(new Set()), 'shaky is not known');
});

test('missing: in an order that can be followed, and not one thing too many', () => {
  for (let n = 0; n < ids.length; n += 7) {
    const known = learner(n);
    for (const id of ids) {
      const way = missing(id, known);
      if (known.has(id)) { assert.deepEqual(way, []); continue; }
      const have = new Set(known);
      for (const i of way) { assert.ok(!have.has(i) && skill(i).needs.every(x => have.has(x)), `${id}: ${i}`); have.add(i); }
      assert.equal(way.at(-1), id);
      assert.ok(way.slice(0, -1).every(i => below(id).includes(i)));
    }
  }
  const [top] = ids.filter(i => below(i).length > 30), known = new Set(skill(top).needs);
  assert.deepEqual(missing(top, known), [top], 'whoever knows what it needs is not sent further down');
  assert.deepEqual(missing('no-such-skill', known), []);
});

test('gap: a mistake that was seen points straight at its fix, and the mistake seen most often wins', () => {
  for (const s of SKILLS) for (const t of s.traps) if (t.fix) assert.deepEqual(gap(s.id, [t.sign], new Set()), { skill: t.fix, trap: t }, s.id);
  const s = SKILLS.find(x => x.traps.filter(t => t.fix).length > 1), [a, b] = s.traps.filter(t => t.fix);
  assert.equal(gap(s.id, [a.sign, a.sign, b.sign], new Set()).trap, a);
  assert.equal(gap(s.id, [a.sign, b.sign], new Set()).trap, b, 'of two equal ones, the later');
  const top = SKILLS.findLast(x => below(x.id).includes(s.id));
  assert.equal(gap(top.id, [a.sign], new Set()).trap.sign, a.sign, 'also when the mistake belongs to something below');
});

test('gap: without a sign, the lowest thing that is missing, and nothing when nothing is', () => {
  for (const id of ids) {
    const down = below(id), full = new Set([id, ...down]);
    assert.equal(gap(id, [], full), null, id);
    assert.deepEqual(gap(id, undefined, new Set(down)), { skill: id, trap: null }, id);
    const { skill: low } = gap(id, ['no such sign'], new Set());
    assert.equal(skill(low).needs.length, 0, id);
    for (const hole of down) assert.equal(gap(id, [], new Map([...full].map(i => [i, i === hole ? .4 : 1]))).skill, hole, `${id} without ${hole}`);
  }
  assert.equal(gap('no-such-skill', [], new Set()), null);
});
