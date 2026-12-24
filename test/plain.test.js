/* What happens in the plain, without a picture (src/courses/k25/plain/play.js, lines.js, papers.js): the machines against their languages, whatever may
   go wrong at the signal, the board, the switch and the box, a goal line for every state, how long people talk, and the sheets. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as L from '../src/courses/k25/plain/lines.js';
import { SEP25_1B, july, proof } from '../src/courses/k25/plain/papers.js';
import { createNet } from '../src/courses/k25/land/track.js';
import { FLOORS, LAMPS, PUMP, RIBBONS, SIGNAL, STEPS, TURN, YARD, boardText, checkBack, checkBoard, checkSilo2, cutOf, goal, has, pumped } from '../src/courses/k25/plain/play.js';
import { next, skills } from '../src/courses/k25/practice/index.js';
import { skill } from '../src/courses/k25/skills/index.js';
import { accepts, differ, isDeterministic, loop, problems, reversal } from '../src/theory/automata.js';
import { beats } from '../src/theory/pumping.js';
import { accepts as gives, parse, toNFA } from '../src/theory/regex.js';
import { plain } from '../src/ui/maths.js';
import { sheetProblems } from '../src/ui/marking.js';

const AB = ['a', 'b'], M = m => ({ ...m, states: m.states.map(s => s.id) }), same = (m, text) => assert.equal(differ(M(m), toNFA(parse(text, AB), AB)), null, `${m.id} is ${text}`);

test('the floors are the languages of their signs', () => {
  for (const id of ['mountain', 'silo2', 'silo']) { assert.deepEqual(problems(M(FLOORS[id])), [], id); assert.ok(isDeterministic(M(FLOORS[id]))); }
  same(FLOORS.mountain, 'bb(a ∪ b)*'); same(FLOORS.back, '(a ∪ b)*bb'); same(FLOORS.silo, 'ε ∪ ab ∪ aaa*bb');
  assert.equal(differ(M(FLOORS.back), reversal(M(FLOORS.mountain))), null); assert.ok(!isDeterministic(M(FLOORS.back)));
  for (const w of ['', 'a', 'b', 'bb', 'ab', 'bba', 'abb']) assert.notEqual(accepts(M(FLOORS.mountain), w), accepts(M(FLOORS.silo2), w));
  assert.deepEqual(FLOORS.mountain.states.map(s => [s.id, s.x - FLOORS.mountain.states[0].x, s.y - FLOORS.mountain.states[0].y]), FLOORS.back.states.map(s => [s.id, s.x - FLOORS.back.states[0].x, s.y - FLOORS.back.states[0].y]));
});

test('the yard: every word that is asked for comes out, or does not, as the step says', () => {
  for (const s of STEPS) if (s.word != null) assert.equal(gives(parse(YARD[s.line].text, AB), s.word), s.yes, s.word);
  assert.ok(gives(parse(SIGNAL.text, AB), 'abab')); assert.ok(gives(parse('ab*', AB), 'abb')); assert.ok(!gives(parse(SIGNAL.text, AB), 'abb'));
});

test('the board: right is right however it is written, and a mistake is shown on a word where it is one', () => {
  for (const t of ['b*a*', '(b)*(a)*', 'b*(aa* ∪ ε)', 'b* ∪ b*aa*', '(b ∪ ε)*a*']) assert.equal(checkBoard(t), null, t);
  for (const [t, w, says] of [['a*b*', 'ab', /πίσω από το σιτάρι/], ['(a ∪ b)*', 'ab', /ΟΧΙ/], ['b*a*b*', 'ab', /ΟΧΙ/], ['ba', '', /άδειο/], ['b*a', '', /άδειο/], ['(ba)*', 'a', /μόνο του/], ['b* ∪ a*', 'ba', /ένα b και μετά ένα a/]]) {
    const c = checkBoard(t); assert.equal(c.word, w, t); assert.match(c.said.join(' '), says); assert.equal(c.yes, gives(parse(t, AB), w)); assert.notEqual(c.yes, !w.includes('ab'));
  }
  for (const t of ['', 'a ∪', '(a', '*']) assert.ok(checkBoard(t).error, t);
  assert.equal(boardText({ board: { n: 1, text: 'b*a*' } }), 'b*a*');
});

test('the switch: only the right second rings and the right turned floor pass, and the word shows it', () => {
  const all = FLOORS.silo2.states.map(s => s.id); let good = 0;
  for (let k = 0; k < 16; k++) { const f = all.filter((_, i) => k >> i & 1), c = checkSilo2(f); if (!c) { good++; continue; } assert.notEqual(accepts({ ...M(FLOORS.silo2), finals: f }, c.word), accepts(M(FLOORS.silo2), c.word), f.join()); }
  assert.equal(good, 1); good = 0;
  for (let t = 0; t < 4; t++) for (const start of [null, 'q0', 'q1', 'q2']) for (let k = 0; k < 8; k++) {
    const moves = [...TURN.map(([p, l, q], i) => t >> i & 1 ? [q, l, p] : [p, l, q]), ['q2', 'a', 'q2'], ['q2', 'b', 'q2']], built = { alphabet: AB, states: ['q0', 'q1', 'q2'], start, finals: ['q0', 'q1', 'q2'].filter((_, i) => k >> i & 1), moves }, c = checkBack(built);
    if (!c) { good++; assert.equal(differ(built, M(FLOORS.back)), null); continue; }
    assert.ok(c.said); assert.equal(c.yes, accepts(built, c.word));
    if (differ(built, M(FLOORS.back))) assert.notEqual(c.yes, accepts(M(FLOORS.back), c.word), JSON.stringify([start, built.finals, t]));
  }
  assert.equal(good, 1);
});

test('the silo: the round is where grandma says, and the box loses to its long ribbon only', () => {
  assert.deepEqual((({ x, y, z }) => ({ x, y, z }))(loop(M(FLOORS.silo), 'aaabb')), PUMP.cut);
  for (const w of [...PUMP.words]) assert.ok(accepts(M(FLOORS.silo), w), w);
  assert.ok(!accepts(M(FLOORS.silo), 'aaabbb')); assert.equal(FLOORS.silo.states.length, 6);
  assert.ok(beats(has.anbn, RIBBONS[1], 8)); assert.ok(!beats(has.anbn, RIBBONS[0], 8)); assert.ok(!has.anbn(RIBBONS[2]));
  assert.match(cutOf(RIBBONS[1]).y, /^a+$/); for (const i of [0, 2]) assert.ok(!has.anbn(pumped(RIBBONS[1], i))); assert.ok(has.anbn(pumped(RIBBONS[1], 1)));
});

test('there is a goal in every state, with a verb, and short enough for a phone', () => {
  const seen = new Set(), walk = [null, { ready: false }, { ready: true, letter: 'a' }, { ready: true, over: true }, { ready: true, pressed: { from: 'q0', to: 'q1' } }, { ready: true, lost: 'q1', letter: 'b' }, { letter: 'b', wrong: true }];
  const mems = [{}, { met: true }, ...STEPS.map((_, i) => ({ met: true, lena: 1, yard: i })), { met: true, lena: 1, yard: 8 }, { met: true, lena: 2, yard: 8 }, { met: true, lena: 2, yard: 8, signal: true }, { met: true, lena: 2, yard: 8, signal: true, wish: true },
    { met: true, lena: 2, yard: 8, signal: true, wish: true, sent: true }, { met: true, sheets: { lena: true } }, { marina: 1 }, { marina: 1, passed: true }, { marina: 1, passed: true, complement: true }, { marina: 2, complement: true }, { marina: 2, complement: true, rewalk: true }, { marina: 2, complement: true, switch: true },
    { sheets: { lena: true, marina: true } }, { tasos: 1 }, { tasos: 1, sacks: 1 }, { tasos: 1, sacks: 2 }, { tasos: 1, sacks: 3 }, { tasos: 1, sacks: 4 }, { tasos: 1, sacks: 4, pumped: 2 }, { tasos: 1, sacks: 4, pumped: 3 }, { tasos: 2, sacks: 4, pumped: 3 }, { tasos: 2, crate: 3 }, { tasos: 2, crate: 3, proof: true }, { sheets: { lena: true, marina: true, tasos: true } }];
  const nows = [{}, { cart: true }, { held: true }, { laid: true }, { bad: true, laid: true }, { bad: { error: 'Δίπλα στο ∪ λείπει κάτι' } }, { bad: { word: 'ab' } }, { bad: { state: 'trap', extra: false } }, { bad: { piece: { arrow: ['q0', 'b'] } } }, { bad: { piece: { final: 'q2', extra: true } }, turned: 2, start: 'q2', finals: ['q0', 'q2'] },
    { turned: 2, start: 'q0', finals: ['q2'] }, { turned: 2, start: 'q2', finals: ['q2'] }, { turned: 2, start: 'q2', finals: ['q0'] }, { text: 'b*', writing: true }, { crating: true }, { crating: true, picked: true }, { marks: 3 }, { busy: 'Κοίτα τα φανάρια στα δάπεδα' }];
  for (const mem of mems) for (const area of ['station', 'road', 'switch', 'silo', null]) for (const w of walk) for (const n of nows) {
    const g = goal(mem, { turned: 0, next: ['q0', 'b'], finals: [], start: 'q0', ...n, area, walk: w });
    assert.ok(g?.text, JSON.stringify([mem, area, w, n])); assert.ok(!/undefined|null|NaN/.test(g.text), g.text); assert.ok('at' in g); seen.add(g.text);
  }
  for (const t of seen) assert.ok(plain(t).length <= 62, `${plain(t).length}: ${t}`);
  assert.ok(seen.size > 60);
});

test('people say one thing at a time, and never more than 45 words before he does something', () => {
  const words = t => plain(t).split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length, W = 'aab', groups = [];
  const flat = o => (typeof o === 'function' ? flat(o(W)) : Array.isArray(o) ? o.flatMap(x => Array.isArray(x) ? [x[1]] : [x]) : [o]);
  const go = (o, path) => {
    if (o == null || typeof o === 'boolean') return;
    if (typeof o === 'function') return go(o(W), path);
    if (typeof o === 'string') return void groups.push([path, [o]]);
    const talk = Array.isArray(o) && o.every(x => typeof x === 'string' || Array.isArray(x) && x.length === 2 && x.every(y => typeof y === 'string') && /^(granny|lena|marina|tasos)$/.test(x[0]));
    if (talk) return void groups.push([path, flat(o)]);
    for (const [k, v] of Object.entries(o)) if (k !== 'at' && k !== 'lit') go(v, `${path}.${k}`);
  };
  for (const [k, v] of Object.entries(L)) if (k !== 'TELESCOPE') go(v, k);
  for (const [path, g] of groups) { assert.ok(g.reduce((n, t) => n + words(t), 0) <= 45, `${path}: ${g.reduce((n, t) => n + words(t), 0)}`); for (const t of g) { assert.ok(words(t) <= 15, `${path}, ${words(t)}: ${t}`); assert.ok(!/Λάθος[.!]/.test(t)); } }
  assert.ok(groups.length > 60);
});

test('the sheets hold what they promise, and every skill and exercise is there', () => {
  for (const s of [july(), july('b*(aa* ∪ ε)'), SEP25_1B, proof(0), proof(2)]) assert.deepEqual(sheetProblems(s), [], s.title);
  for (const id of ['regex-match', 'star', 'star-compare', 'regex-write', 'exam-regular-answer', 'dfa-complement', 'language-complement', 'rewire-arrows', 'nfa-accepts', 'exam-regular-property', 'unknown-automaton', 'pigeonhole', 'loop-gives-xyz', 'pumping-game', 'pumping-choose-word', 'pumping-choose-i', 'pumping-write-proof', 'exam-not-always-regular']) assert.ok(skill(id), id);
  assert.equal(LAMPS.length, 14);
  for (const [i, l] of LAMPS.entries()) { assert.ok(skills('plain').includes(l.skill), l.skill); const x = next({ region: 'plain', skill: l.skill, level: l.level ?? 1, seed: i }); assert.ok(x.ask); assert.ok(!x.answers || x.answers.length <= 4, l.skill); }
});

test('no line of the yard lies over another, also with b*a* on the fifth', () => {
  const at = YARD.map(y => { const { y0, y1 } = createNet(parse(y.text || 'b*a*', AB), {}).box; return { id: y.id, z0: y.z - Math.max(-y0, y1), z1: y.z + Math.max(-y0, y1) }; });
  for (const [i, a] of at.slice(1).entries()) assert.ok(at[i].z0 >= a.z1 - .15, `${a.id} reaches ${a.z1.toFixed(2)}, ${at[i].id} begins at ${at[i].z0.toFixed(2)}`);
});
