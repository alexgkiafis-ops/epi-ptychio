/* What happens on the mountain, without a picture (src/courses/k25/mountain/play.js, lines.js, papers.js): the machines and the grammars against their
   languages, whatever may be laid or written on a slab and what is then said, a goal line for every state, how long people talk, the sheets, the lanterns. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as L from '../src/courses/k25/mountain/lines.js';
import { JUN26_2B, june2a, rowsOf } from '../src/courses/k25/mountain/papers.js';
import { CARGO, DOOR, HELP, HOIST, LAMPS, LIFT, MADE, RIBBON, SHAFTS, TRIALS, WALKS, YARD, check, goal, moves, saysLift, settle } from '../src/courses/k25/mountain/play.js';
import { next, regionOf, skills } from '../src/courses/k25/practice/index.js';
import { differ as same, accepts as reads } from '../src/theory/automata.js';
import { accepts, differ, parse } from '../src/theory/grammar.js';
import { LANGUAGES } from '../src/theory/languages.js';
import * as P from '../src/theory/pushdown.js';
import { parse as regex, toNFA } from '../src/theory/regex.js';
import { plain } from '../src/ui/maths.js';
import { sheetProblems } from '../src/ui/marking.js';

const ids = m => ({ ...m, states: m.states.map(s => s.id) }), written = t => check(parse(t, ['a', 'b', 'c']), LIFT);

test('the three machines on the ground are the languages of their signs', () => {
  for (const m of [HOIST, CARGO]) assert.deepEqual(P.problems(ids(m)), [], m.id);
  assert.equal(P.differ(ids(HOIST), YARD.has, 10), null); assert.equal(differ(YARD.grammar, YARD.has, 10, { alphabet: ['a', 'b'] }), null);
  assert.equal(P.differ(ids(CARGO), w => accepts(parse('S → bSa | ε'), w), 10), null);
  assert.equal(same(ids(DOOR), toNFA(regex('(a ∪ b)*a(a ∪ b)(a ∪ b)', ['a', 'b']), ['a', 'b'])), null);
  for (const { word, yes } of WALKS) assert.equal(P.accepts(ids(HOIST), word), yes, word);
  assert.ok(P.accepts(ids(HOIST), RIBBON)); assert.equal(MADE.at(-1), RIBBON);
  assert.deepEqual(TRIALS.map(w => [P.accepts(ids(CARGO), w), reads(ids(DOOR), w)]), [[true, true], [true, false], [false, true]]);
  const moved = settle(DOOR, { discs: [[4, 1], [1, 1], [3, 1], [2, 1]] }); assert.deepEqual(moved.states.map(s => s.x), [1, 2, 3, 4]);
});

test('the double lift: every strip of the heap does what the table says', () => {
  const lay = body => check({ ...SHAFTS.grammar, rules: [...SHAFTS.grammar.rules, ['Y', body]] }, SHAFTS);
  assert.deepEqual([lay(['c']).word, lay(['c', 'd']).word, lay(['X']).word, lay([])], ['c', 'ab', 'abab', null]);
  assert.match(lay(['c']).said[1], /δεξιά/); assert.match(lay(['c', 'd']).said[1], /τουλάχιστον ένα c/); assert.match(lay(['X']).said[1], /δύο φορές/);
  assert.equal(check(SHAFTS.grammar, SHAFTS).sign, 'Y'); assert.ok(SHAFTS.has(SHAFTS.plays)); assert.equal(SHAFTS.spare.filter(([, b]) => lay(b) === null).length, 1);
});

test('the great lift: whatever has the language is right, and each mistake is told by its word', () => {
  for (const t of ['S → XY\nX → aXb | ε\nY → bYc | ε', 'S → XY | ε\nX → aXb | ab | ε\nY → bYc | ε', 'S → aSY | X\nX → bXc | ε\nY → b'].slice(0, 2)) assert.equal(written(t), null, t);
  for (const [t, word, part] of [['S → aSbc | ε', 'abc', /δύο ορόφους και ανέβηκε έναν/], ['S → XY\nX → aXb | ε\nY → cYb | ε', 'cb', /Τα c πρέπει να είναι μετά τα b/], ['S → YX\nX → aXb | ε\nY → bYc | ε', 'bcab', /Τα a πρέπει/], ['S → aSb | bSc | ε', 'abcb', /Μετά το c/], ['S → XY\nX → aXb | ab\nY → bYc | ε', 'bc', /δεν τη φτιάχνουν/], ['S → XY\nX → aXb | ε\nY → bYc', null, /Το Y δεν φεύγει/], ['S → XY\nX → aXb | ε', null, /Το Y δεν έχει κανέναν/]]) {
    const no = written(t); assert.equal(no.word, word, t); assert.match(no.said.join(' '), part, t);
  }
  const eps = check({ start: 'S', rules: parse('S → XY | X | Y\nX → aXb | ab\nY → bYc | bc').rules }, LIFT); assert.equal(eps.word, ''); assert.match(eps.said[1], /λέξη ε/);
  assert.ok(check({ start: 'S', rules: [] }, LIFT)); assert.ok(LIFT.has(LIFT.plays));
  for (const w of ['a', 'bbb', 'ccc', 'aabbb', 'acb', 'aaaaaaaaa']) for (const l of saysLift(w, 'extra')) assert.ok(!/undefined|  /.test(l), l);
  const { has } = LANGUAGES.sumInMiddle; assert.equal(differ(parse('S → XY\nX → aXb | ε\nY → bYc | ε'), has, 9, { alphabet: LIFT.alphabet }), null);
  let y = 0; const way = moves(LIFT.plays, LIFT.letters).map(m => y += m.by); assert.equal(y, 0); assert.ok(Math.min(...way) >= -3 && Math.max(...way) <= 6);
});

test('a goal for every state, short and with something to do', () => {
  const NOW = { area: 'station', paper: null, busy: null, depth: 0, sweeping: false, walk: null, form: 'S', word: null, open: false, held: null, laid: false, bad: null, rules: 0, writing: false, help: null }, W = o => ({ ready: true, over: false, pressed: null, word: 'aabb', i: 0, at: 'q_0', next: 0, ...o });
  const all = { met: true, rode: 2, drawn: true, walked: 3, lang: true, despo: true, made: 3, gave: true, out: true, mitsos: true, up: true, deck: true, trials: 3 }, done = { done: true };
  for (const [mem, now, text] of [
    [{}, {}, /γιαγιά/], [{ met: true }, {}, /πηγάδι/], [{ met: true }, { area: 'hoist' }, /«Κάτω» δύο φορές/], [{ met: true }, { area: 'hoist', depth: 1 }, /ξανά/], [{ met: true, rode: 1 }, { area: 'hoist', depth: 2 }, /«Πάνω»/], [{ met: true, rode: 1 }, { area: 'hoist' }, /«Κάτω»/], [{ met: true, rode: 2 }, { area: 'hoist' }, /Μίλα στη γιαγιά/], [{ met: true, rode: 2 }, { area: 'hoist', sweeping: true }, /Άκου/],
    [{ met: true, rode: 2, drawn: true }, { area: 'hoist' }, /στάσου στον κύκλο με το >/], [{ met: true, rode: 2, drawn: true }, { area: 'hoist', walk: W() }, /διαβάζει a/], [{ met: true, rode: 2, drawn: true }, { area: 'hoist', walk: W({ pressed: { from: 'q_0', to: 'q_0' } }) }, /κάνε τον γύρο/], [{ met: true, rode: 2, drawn: true, walked: 2 }, { area: 'hoist', walk: W({ word: 'abb', next: null }) }, /Άκου/], [{ met: true, rode: 2, drawn: true, walked: 3 }, { area: 'hoist' }, /Μίλα/],
    [{ ...all, despo: false, made: 0 }, { area: 'road' }, /Δέσπω/], [{ ...all, despo: false, made: 0 }, { area: 'yard' }, /Μίλα στη Δέσπω/], [{ ...all, made: 0 }, { area: 'yard' }, /S → aSb/], [{ ...all, made: 0 }, { area: 'yard', form: 'aaSbb' }, /S → ε/], [{ ...all, made: 1 }, { area: 'yard', form: 'S' }, /λέξη ab/], [{ ...all, made: 1 }, { area: 'yard', form: 'aabb', word: 'aabb' }, /Πάρε πίσω/], [{ ...all, gave: false }, { area: 'yard' }, /κορδέλα/],
    [{ ...all, out: false }, { area: 'road' }, /διπλό ασανσέρ/], [{ ...all, out: false }, { area: 'shafts' }, /ξεκίνα από το S/], [{ ...all, out: false }, { area: 'shafts', form: 'XcYd' }, /Συνέχισε/], [{ ...all, out: false, tried: true }, { area: 'shafts' }, /σωρό/], [{ ...all, out: false }, { area: 'shafts', held: ['Y', []] }, /άδεια γραμμή/], [{ ...all, out: false }, { area: 'shafts', laid: true }, /μοχλό/], [{ ...all, out: false }, { area: 'shafts', laid: true, bad: {} }, /Σήκωσε/],
    [{ ...all, up: false }, { area: 'road' }, /πλάτωμα/], [{ ...all, up: false }, { area: 'terrace' }, /μεγάλο ασανσέρ/], [{ ...all, up: false, mitsos: false }, { area: 'lift' }, /Μήτσο/], [{ ...all, up: false }, { area: 'lift' }, /πλάκα/], [{ ...all, up: false, asked: true }, { area: 'lift' }, /ρώτα τη γιαγιά/], [{ ...all, up: false }, { area: 'lift', writing: true }, /Έτοιμο/], [{ ...all, up: false }, { area: 'lift', rules: 2 }, /κι άλλον/], [{ ...all, up: false }, { area: 'lift', rules: 5 }, /μοχλό/], [{ ...all, up: false }, { area: 'lift', rules: 5, bad: {} }, /Άλλαξε/], [{ ...all, up: false }, { area: 'lift', help: { lamp: 7 } }, /φανάρι/],
    [all, { area: 'lift' }, /χαρτί/], [{ ...all, sheetA: done }, { area: 'lift' }, /Ανέβα/], [{ ...all, sheetA: done, deck: false, trials: 0 }, { area: 'deck' }, /Μήτσο/], [{ ...all, trials: 0 }, { area: 'deck' }, /μοχλό/], [{ ...all, trials: 2 }, { area: 'deck' }, /2 από 3/], [all, { area: 'deck' }, /διακόπτη/], [{ ...all, both: true }, { area: 'deck' }, /καμπίνα/], [{ ...all, both: true }, { area: 'upper' }, /Πάρε το χαρτί/], [{ ...all, sheetA: done }, { area: 'upper' }, /δεύτερο/], [{ ...all, sheetA: done, sheetB: done }, { area: 'upper' }, /Οροπέδιο/],
    [{}, { area: 'terrace' }, /μεγάλο ασανσέρ/], [{}, { area: 'lift' }, /Μήτσο/], [{}, { area: 'deck' }, /Μήτσο/], [{}, { area: 'shafts' }, /S/], [{}, { area: 'hoist' }, /./], [{}, { busy: 'Κοίτα' }, /Κοίτα/]
  ]) { const g = goal(mem, { ...NOW, ...now }); assert.match(g.text, text, JSON.stringify([mem, now])); assert.ok(plain(g.text).length <= 50, `${g.text}: ${plain(g.text).length}`); }
});

test('nobody talks for more than 45 words, no line is long, and nobody says «Λάθος»', () => {
  const walk = (o, path) => typeof o === 'string' ? [[path, [o]]] : typeof o === 'function' ? walk(o('aabb', 'aaabbb'.slice(0, 6)), path) : Array.isArray(o) ? (o.every(l => typeof l === 'string' || Array.isArray(l) && typeof l[0] === 'string') ? [[path, o.map(l => Array.isArray(l) ? /^[a-z]+$/.test(l[0]) ? l[1] : l[0] : l)]] : o.flatMap((l, i) => walk(l, `${path}.${i}`))) : o && typeof o === 'object' ? Object.entries(o).filter(([k]) => k !== 'at').flatMap(([k, v]) => walk(v, `${path}.${k}`)) : [];
  const count = t => plain(t).split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length;
  for (const [path, list] of walk({ ...L }, 'L')) { assert.ok(list.reduce((n, t) => n + count(t), 0) <= 45, `${path}: ${list.reduce((n, t) => n + count(t), 0)}`); for (const t of list) { assert.ok(count(t) <= 16, `${path}: ${count(t)} ${t}`); assert.ok(!/λάθος|αναβατόρι|φρεάτι|τουρνικ/i.test(t), t); } }
});

test('the sheets hold, and his own rules are in the first', () => {
  const rules = 'S → XY\nX → aXb\nX → ε\nY → bYc\nY → ε', a = june2a(rules);
  assert.deepEqual(sheetProblems(a), []); assert.deepEqual(sheetProblems(JUN26_2B), []);
  assert.deepEqual(a.parts[1].given, { S: ['X', 'Y'], X: ['a', 'X', 'b', '|', 'ε'], Y: ['b', 'Y', 'c', '|', 'ε'] }); assert.ok(!/[AB]/.test(JSON.stringify([a.parts[1].says, a.parts[1].help, a.parts[1].rows])));
  assert.deepEqual(rowsOf('S → '), { S: [], X: [], Y: [] }); assert.deepEqual(rowsOf(undefined), { S: [], X: [], Y: [] });
});

test('every lantern has an exercise of this region', () => {
  assert.equal(LAMPS.length, 21); const mine = skills('mountain');
  for (const [i, l] of LAMPS.entries()) for (const [skill, level] of [[l.skill, l.level ?? 1], ...l.more ? [[l.more, 1]] : []]) { assert.equal(regionOf(skill), 'mountain', skill); const x = next({ region: 'mountain', skill, level, seed: i }); assert.ok(x?.ask && x.check(x.best), skill); }
  assert.deepEqual(mine.filter(s => !LAMPS.some(l => l.skill === s || l.more === s) && !['run-stack-machine', 'exam-grammar-answer', 'exam-closure-answer', 'cf-meets-regular'].includes(s)), []);
  for (const l of LAMPS) { if (l.say) assert.ok(L.LAMP.first[l.say], l.say); if (l.after) assert.ok(L.LAMP.later[l.after[0]]); }
  for (const list of Object.values(HELP)) for (const i of list) assert.ok(LAMPS[i]);
});
