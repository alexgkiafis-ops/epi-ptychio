/* What happens in the Κάμπος, without a picture (src/courses/k25/plain/play.js, lines.js): whose turn it is in every state of the memory, a goal with its want and its why for each of them, how long
   people talk before he does something, and the three drawings against src/theory. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as L from '../src/courses/k25/plain/lines.js';
import { TURNS, exitOf } from '../src/courses/k25/land/floor-plain.js';
import { ASKED, DONE, GOAL, PAPERS, RIGHT, STATIONS, TRAINS, WHOLE, before, berth, calls, entry, goes, lets, standing, turn } from '../src/courses/k25/plain/play.js';
import { accepts, complement, differ, isDeterministic, problems, reversal } from '../src/theory/automata.js';
import { parse, toNFA } from '../src/theory/regex.js';
import { plain } from '../src/ui/maths.js';

const AB = ['a', 'b'], is = (m, text) => assert.equal(differ(m, toNFA(parse(text, AB), AB)), null, `it is not ${text}`), words = t => plain(t).split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length;

test('the drawings are the languages of their questions', () => {
  for (const id of ['entry', 'silo', 'mountain']) { assert.deepEqual(problems(RIGHT[id]), [], id); assert.ok(isDeterministic(RIGHT[id]), id); }
  is(RIGHT.entry, 'b*a*'); is(RIGHT.exit, 'a*b*'); is(RIGHT.silo, 'aa*');
  assert.equal(differ(RIGHT.exit, reversal(RIGHT.entry)), null); assert.equal(differ(RIGHT.mountain, complement(RIGHT.silo)), null); assert.ok(!isDeterministic(RIGHT.exit));
  assert.ok(accepts(RIGHT.entry, 'bba') && !accepts(RIGHT.entry, 'abb') && accepts(RIGHT.exit, 'abb'));
});

test('whoever is past the signal without a drawing of his own finds both of them whole, and the second is the first one copied', () => {
  const t = JSON.parse(WHOLE.entry), name = p => p === 'p0' ? 'clear' : Object.entries(L.CIRCLES).find(([, n]) => n === t.names[p])[0], m = { alphabet: AB, states: ['p0', ...t.up].map(name), start: 'clear', finals: t.finals.map(name), moves: t.moves.map(([p, l, q]) => [name(p), l, name(q)]) };
  assert.equal(differ(m, RIGHT.entry), null); assert.deepEqual(exitOf(WHOLE.entry).states, exitOf('').states); assert.deepEqual(JSON.parse(WHOLE.exit).turned, TURNS);
});

test('the four arrows of the entry: each is asked for once its circle is there, and a new circle has its name from the arrow that led to it', () => {
  const up = new Set(['clear']), laid = [];
  for (const [from, l] of ASKED) { assert.ok(up.has(from), `${from} is there before ${l} is asked for`); const to = goes(from, l), fresh = !up.has(to); if (fresh) assert.equal(calls(from, l), to); up.add(to); laid.push([from, l, to]); const Q = L.ENTRY.arrows[`${from} ${l}`]; assert.equal(!Q.no.fresh, fresh); assert.ok(Q.yes[0][1].startsWith(fresh ? 'Σωστά! Τώρα που πέρασε φορτίο, δεν' : 'Ναι, το ίδιο είναι! Και πριν μόνο'), 'the first word tells him that he was right, and then the question over the drawing is answered in its own words'); }
  assert.deepEqual([...up], RIGHT.entry.states);
  /* every circle where he may lay it wrongly has its sentence */
  const there = ['clear']; for (const [from, l] of ASKED) { const Q = L.ENTRY.arrows[`${from} ${l}`], right = goes(from, l), no = [...there, 'fresh'].filter(c => c !== right && !(c === 'fresh' && !there.includes(right))); assert.deepEqual(Object.keys(Q.no).sort(), no.sort(), `${from} ${l}`); if (!there.includes(right)) there.push(right); }
  const missing = [...ASKED]; for (const k of ASKED) { assert.deepEqual(entry({ missing }), { arrow: k }); missing.shift(); }
  assert.deepEqual([[], ['clear'], ['clear', 'cargo']].map(finals => entry({ missing, finals })), [{ finals: 0 }, { finals: 1 }, { ready: true }]);
});

test('the five small trains: one without a wagon, one with goods alone, both answers, and what is let in is what the drawing will let in', () => {
  assert.equal(TRAINS.length, 5); assert.equal(TRAINS.filter(w => !w).length, 1); assert.equal(TRAINS.filter(w => /^a+$/.test(w)).length, 1); assert.equal(TRAINS[0], 'bba', 'the first is the train that waits');
  for (const w of TRAINS) { assert.equal(lets(w), accepts(RIGHT.entry, w), w); assert.ok(L.ENTRY.judge.wrong[w], w); assert.equal(lets(w), !/^Όχι/.test(L.ENTRY.judge.wrong[w]), w); } assert.equal(Object.keys(L.ENTRY.judge.wrong).length, 5); assert.deepEqual([true, false].map(y => TRAINS.filter(w => lets(w) === y).length), [3, 2]);
});

test('what Lena has sent so far: it begins with the train without wagons, every train of it is let in, and nothing but a comma parts them', () => {
  for (const t of [L.WIRE.tape[1].split(' ΒΟΥΝΟ')[0], L.WIRE.ribbon]) { assert.ok(t.startsWith('ε, '), t); assert.ok(t.endsWith(', …') && !t.includes('·'), t); const words = t.slice(0, -3).split(', ').map(w => w === 'ε' ? '' : w); assert.equal(new Set(words).size, words.length); for (const w of words) assert.ok(accepts(RIGHT.entry, w), w); }
  for (const [sign, t] of Object.entries(L.WIRE.gives)) { const m = toNFA(parse(sign, AB), AB); for (const w of t.replace(', …', '').split(', ')) assert.ok(accepts(m, w === 'ε' ? '' : w), `${sign} gives ${w}`); assert.equal(t.endsWith('…'), sign.includes('*')); }
});

test('no question of an arrow is about the next wagons only: a train may end here as well', () => { for (const { asks } of Object.values(L.ENTRY.arrows)) { assert.ok(asks.endsWith('Πέρασε ένα βαγόνι με φορτίο. Πρέπει να'), asks); assert.ok(!/για τα επόμενα/.test(asks)); } assert.ok(!JSON.stringify(L).includes('για τα επόμενα')); });

test('the stations have their turn one after the other, and the train stands where it belongs', () => {
  assert.deepEqual(STATIONS.map(s => turn(before(s))), STATIONS); assert.deepEqual(STATIONS.map(s => standing(before(s))), ['wait', 'wait', 'platform', 'platform', 'platform', 'red', 'stop', 'stop']);
  assert.equal(standing({ ...before('switch'), atSwitch: true }), 'switch'); for (const s of STATIONS) assert.ok(DONE[s]);
  /* and the far country is told the same, as a number (land/country.js, STANDS): so the telescope of Ρολογάδες shows the train only where it is */
  assert.deepEqual(STATIONS.map(s => berth(before(s))), [0, 0, 1, 1, 1, 2, 4, 4]); assert.equal(berth({ ...before('switch'), atSwitch: true }), 3);
});

test('the clock comes after unloading and before the first whistle, including old memories', () => {
  const m = before('hour');
  assert.equal(turn({ ...m, sheets: {}, unloaded: true }), 'hour');
  for (const key of ['red', 'hung']) assert.equal(turn({ ...m, [key]: true }), 'exit');
  assert.deepEqual(GOAL.hour(m), { ...L.GOALS.hour.go, at: 'crossing' });
  assert.deepEqual(GOAL.hour(m, { plate: 1, crossed: true }), { ...L.GOALS.hour.go, at: 'townBridge' });
  assert.deepEqual(GOAL.hour(m, { plate: 2, crossed: true }), { ...L.GOALS.hour.hang, at: 'board' });
  assert.deepEqual(L.HOUR.first.map(([id]) => id), ['lena', 'driver', 'driver', null, 'lena']);
});

test('no paper holds the train: only that of Lena is on the way, until they have unloaded, and nobody is sent for the other two', () => {
  const none = s => ({ ...before(s), sheets: {} });
  assert.equal(turn(none('exit')), 'wire'); assert.equal(turn({ ...none('exit'), unloaded: true }), 'exit'); assert.equal(turn({ ...none('exit'), unloaded: true, sent: undefined }), 'wire', 'nothing before it is skipped by that');
  for (const s of ['switch', 'silo', 'leave']) assert.equal(turn({ ...none(s), unloaded: true }), s);
  for (const [who, { after, station }] of Object.entries(PAPERS)) assert.ok(after in DONE[station], `${who} has it as soon as that is done`);
});

/** What somebody may do between two goals, however he wanders: nothing he has not done yet may send him back to an earlier one. */
test('a goal never goes back: to the station, then why the train does not come in, and once he has heard that it is red why it stays so', () => {
  for (const [more, g] of [[{}, 'go'], [{ met: true }, 'go'], [{ met: true, seen: true }, 'ask'], [{ stuck: true }, 'red'], [{ met: true, seen: true, stuck: true }, 'red']]) for (const now of [{}, { platform: true }]) assert.equal(GOAL[turn(more)](more, now).text, L.GOALS.road[g].text); assert.equal(turn({ stuck: true }), 'road');
});

/** Every state somebody can be in: what he has done of a station, piece by piece, and what may hold at that moment. */
const PIECES = {
  road: [{}, { met: true }, { met: true, seen: true }, { met: true, seen: true, stuck: true }], entry: [{}, { judged: 3 }, { judged: 5 }], wire: [{}, { lena: 2 }, { lena: 2, signs: ['ba'] }, { lena: 2, star: 'round' }, { lena: 2, signs: ['a*'] }, { lena: 2, signs: ['a*', 'ba', '(ba)*'] }, { lena: 2, signs: ['ba', 'a ∪ b', 'a*', '(ba)*'] }, { lena: 2, known: true }, { lena: 2, known: true, tries: 3 }, { lena: 2, sent: true }],
  hour: [{}, { along: true }], exit: [{}, { red: true }, { red: true, copied: true }], switch: [{}, { atSwitch: true }],
  silo: [{}, { atStop: true }, { tasos: 1 }, { tasos: 1, fooled: 1 }, { tasos: 1, fooled: 1, upto: 3 }, { tasos: 1, fooled: 1, upto: 4 }, { tasos: 1, fooled: 2, upto: 3 }, { tasos: 2, fooled: 2, upto: 3 }, { tasos: 2, fooled: 2, upto: 3, letter: true }], leave: [{}, { gone: true }]
};
const NOW = {
  road: [{}], entry: [{}, { here: true }, ...[0, 1, 5].map(small => ({ here: true, small })), ...ASKED.flatMap(asks => [{ here: true, told: true, asks }, { here: true, told: true, asks, touch: true }, { here: true, told: true, asks, held: true }]), ...[0, 1, 2].map(doubles => ({ here: true, told: true, doubles }))],
  wire: [{}, { platform: true }, { writes: true }, { lost: true }, ...['begin', 'walk', 'round', 'straight'].map(line => ({ line }))],
  hour: [{}, { plate: 1 }, { plate: 1, crossed: true }, { plate: 2 }], exit: [{}, { sits: true }, { here: true }, ...[0, 1].map(turned => ({ here: true, step: 'turn', turned })), ...['away', 'begin', 'single'].map(step => ({ here: true, step, turned: 2 })), ...[0, 1].map(started => ({ here: true, step: 'start', turned: 2, started }))], switch: [{}, { sits: true }, { here: true }, { here: true, doubles: 1 }],
  silo: [{}, { far: true }, { here: true }, { ramp: true }, ...[1, 5].flatMap(n => [{ pebble: { put: n } }, { pebble: { take: n } }])], leave: [{}, { sits: true }]
};
test('the last pebble is the last thing the silo asks for: from then on the goal is the train, and the paper in the empty box is nobody\'s goal', () => {
  const mem = { ...before('silo'), tasos: 2, fooled: 2, upto: 3, letter: true }; assert.equal(turn(mem), 'silo'); assert.equal(turn({ ...mem, loaded: true }), 'leave');
  assert.equal(GOAL.leave({ ...mem, loaded: true }).at, 'train'); assert.ok(!PAPERS.tasos); assert.ok(!JSON.stringify(L.GOALS).includes('χαρτί από τον Τάσο'));
});

test('there is a goal in every state, with what is wanted and why, and short enough for a phone', () => {
  const seen = new Set();
  for (const s of STATIONS) for (const more of PIECES[s]) for (const now of NOW[s]) {
    const mem = { ...before(s), ...more }, g = GOAL[turn(mem)](mem, now), what = JSON.stringify([s, more, now]);
    assert.equal(turn(mem), s, what); assert.ok(g?.text && g.want && g.why, what); assert.ok(!/undefined|null|NaN/.test(g.text + g.want + g.why), what); assert.ok('at' in g, what); assert.match(g.text, /^[Α-ΩΆΈΉΊΌΎΏ][^.]*$/); seen.add(g.text);
  }
  for (const t of seen) assert.ok(plain(t).length <= 62, `${plain(t).length}: ${t}`);
  /* every goal of the script that this file gives is given in some state */
  const all = []; (function walk(o, path) { if (typeof o === 'function') return; if (o.text) return void all.push([path, o.text]); for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`); })(L.GOALS, '');
  for (const [path, t] of all) if (!/comes|trial|ride|silo\.round|entry\.eye/.test(path)) assert.ok(seen.has(t), `nobody ever gets the goal ${path}: ${t}`);   /* those five are there while something is being shown */
});

test('no line is long, and nobody talks for more than 45 words before he does something', () => {
  const groups = [], go = (o, path) => {
    if (o == null || typeof o === 'boolean' || typeof o === 'number') return;
    if (typeof o === 'function') return go(/signs/.test(path) ? o('aa') : /fooled|ROUNDS/.test(path) ? o(3) : o('Με φορτίο'), path);
    if (typeof o === 'string') return void groups.push([path, [o]]);
    if (Array.isArray(o) && o.every(x => typeof x === 'string' || Array.isArray(x) && x.length === 2)) return void groups.push([path, o.map(x => Array.isArray(x) ? x[1] : x)]);
    for (const [k, v] of Object.entries(o)) go(v, `${path}.${k}`);
  };
  const { GOALS, WIRE: { tape, ribbon, gives, ...wire }, ...rest } = L, said = { ...rest, WIRE: wire }; go(said, '');   /* without what is only written: the tape on the wall, the one on the ground, and the chalk under the boards */
  assert.ok(groups.length > 100);
  for (const [path, g] of groups) { const n = g.reduce((n, t) => n + words(t), 0); assert.ok(n <= 45, `${path}: ${n} words`); for (const t of g) { assert.ok(words(t) <= 14, `${path}, ${words(t)}: ${t}`); assert.ok(!/χάλασ|καμία μηχανή/i.test(t), `the country is stuck, not broken: ${t}`); } }
});
