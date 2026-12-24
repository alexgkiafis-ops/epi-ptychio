/* What happens on the coast, without a picture (src/courses/k25/coast/play.js and lines.js): the machines against the words of the exam, the questions
   at the tolls one after the other, a goal with its want and its why for every moment, and how long people talk. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LANTERNS, LIGHT, MACHINES, ORDER, PAPER, TOLLS, TURNSTILE, aside, goal, goes, keepRight, keepText, lesson, lost, railsSeen, step, task, untried } from '../src/courses/k25/coast/play.js';
import * as LINES from '../src/courses/k25/coast/lines.js';
import { skill } from '../src/courses/k25/skills/index.js';
import { accepts, differ, minimize, problems } from '../src/theory/automata.js';
import { layout } from '../src/ui/drawing.js';
import { flat } from '../src/ui/flat.js';
import { plain } from '../src/ui/maths.js';
import { JUNE_1A } from '../src/courses/k25/sheets/june.js';

const M = m => ({ ...m, states: m.states.map(s => s.id) }), IDS = TOLLS.states.map(s => s.id);
const WORDS = ['']; for (let i = 0; WORDS[i].length < 12; i++) WORDS.push(WORDS[i] + 'a', WORDS[i] + 'b');

test('the machines are whole, as small as they can be, and say what their signs say', () => {
  for (const m of [...Object.values(MACHINES), ...LANTERNS]) { assert.deepEqual(problems(M(m)), [], m.id); assert.equal(minimize(M(m)).states.length, m.states.length, m.id); }
  for (const w of WORDS) {
    assert.equal(accepts(M(TURNSTILE), w), w.endsWith('b'), w);
    assert.equal(accepts(M(TOLLS), w), !/(^|a)a/.test(w), w);   /* every a right after a b */
  }
  const lit = w => [...w].reduce((n, l) => Math.max(0, Math.min(2, n + (l === 'a' ? 1 : -1))), 0) > 0;
  for (const w of WORDS) assert.equal(accepts(M(LIGHT), w), lit(w), w);
});

/** Everything done as it is asked: the arrows in their order, the >, the two double circles. */
const next = f => { const s = step(f); if (s.arrow) { f.moves.push([...s.arrow, goes(...s.arrow)]); f.missing = f.missing.filter(k => k.join() !== s.arrow.join()); } else if (s.start) f.start = TOLLS.start; else if (s.finals) f.finals.push(s.finals[0]); return s; };
const fresh = () => ({ moves: [], missing: TOLLS.miss.map(k => [...k]), start: null, finals: [] });

test('the tolls: six arrows, the > and two double circles, and then it is the machine of the exam', () => {
  const f = fresh(), seen = []; let n = 0;
  while (!step(f).ready && n++ < 20) seen.push(Object.keys(next(f))[0]);
  assert.deepEqual(seen, ['arrow', 'arrow', 'arrow', 'arrow', 'arrow', 'arrow', 'start', 'finals', 'finals']);
  const built = { alphabet: ['a', 'b'], states: IDS, start: f.start, finals: f.finals, moves: f.moves };
  assert.deepEqual(problems(built), []); assert.equal(differ(built, M(TOLLS)), null);
});

test('the questions are one story: each begins in the circle where the last one ended, but for the one time grandma begins anew', () => {
  const breaks = ORDER.slice(1).filter(([p], i) => goes(...ORDER[i]) !== p).map(k => k.join(' '));
  assert.deepEqual(breaks, ['locked b']); assert.match(LINES.ARROWS['locked b'].say, /από την αρχή/); assert.equal(ORDER[0][0], TOLLS.start);
});

test('every wrong circle has its sentence, and what is said is what one sees there', () => {
  assert.deepEqual(Object.keys(LINES.ARROWS).sort(), ORDER.map(k => k.join(' ')).sort());
  for (const [k, Q] of Object.entries(LINES.ARROWS)) {
    const [from, l] = k.split(' '), right = goes(from, l);
    assert.deepEqual(Object.keys(Q.no).sort(), IDS.filter(id => id !== right).sort(), k);
    assert.match(Q.asks, { locked: /είναι κλειδωμένα/, open: /είναι ξεκλείδωτα/, alarm: /Χτυπάει συναγερμός/ }[from]); assert.match(Q.asks, l === 'b' ? /κέρμα/ : /σπρώχνει|περνάει/); assert.match(Q.asks, /;$/);
    for (const [to, t] of Object.entries(Q.no)) { if (/χτύπησε συναγερμός/.test(t)) assert.equal(to, 'alarm', t); if (/σταμάτησε/.test(t)) assert.equal(from, 'alarm', t); if (/κλείδωσαν!/.test(t)) assert.equal(to, 'locked', t); if (/ξεκλείδωτα/.test(t)) assert.equal(to, 'open', t); }
    assert.equal(/ίδιο κύκλο/.test(Q.hint), right === from && from !== undefined, k);
    /* a machine with this arrow in the wrong place is not the one of the exam */
    for (const to of Object.keys(Q.no)) { const m = { ...M(TOLLS), moves: TOLLS.moves.map(([p, x, q]) => [p, x, p === from && x === l ? to : q]) }; assert.ok(differ(m, M(TOLLS)) || to !== right); }
    const s = lost({ arrow: [from, l] }); if (s.sign) assert.ok(skill(s.skill).traps.some(t => t.sign.startsWith(s.sign)), s.sign);
  }
  /* two wrong circles never get the same sentence */
  for (const Q of Object.values(LINES.ARROWS)) assert.equal(new Set(Object.values(Q.no)).size, 2);
  assert.deepEqual(Object.keys(LINES.TOLL.start.no).sort(), ['alarm', 'open']); assert.deepEqual(Object.keys(LINES.TOLL.finals.yes).sort(), [...TOLLS.finals].sort());
});

test('what somebody built in an older version: what is right stays, and he is asked for the rest', () => {
  assert.equal(keepRight(''), ''); assert.equal(keepRight('{"mov'), '');
  const old = JSON.parse(keepRight(JSON.stringify({ moves: [['locked', 'a', 'alarm'], ['locked', 'b', 'locked'], ['open', 'b', 'open']], start: 'open', finals: ['open', 'alarm'] })));
  assert.deepEqual(old, { moves: [['locked', 'a', 'alarm'], ['open', 'b', 'open']], finals: ['open'] });
});

test('the words: b, ba, the empty one, one of his own, and old saves in between go on', () => {
  assert.deepEqual([{}, { walked: 1 }, { walked: 2 }, { walked: 3 }, { walked: 3, empty: true }, { walked: 4, empty: true }, { walked: 5 }, { walked: 6 }].map(task), ['b', 'ba', 'ba', 'empty', 'own', 'end', 'end', null]);
  const yes = w => accepts(M(TURNSTILE), w);
  assert.ok(yes('b') && !yes('ba') && !yes('') && yes('ab') && yes('abb') && !yes('a'));
  assert.ok(lesson({}) && !lesson({ turn: 'later' }) && !lesson({ walked: 6 }));
});

/* Every state a player can be in, one after the other as he walks the way, and those of somebody who runs ahead. */
const NOW = { bag: true, shut: false, touch: false, area: null, lamp: 'locked' }, R = { reading: null, held: null, missing: [], start: null, finals: [] };
test('there is always a goal: short, with what is wanted and why, and the wish stays the same as long as the task lasts', () => {
  const rails = { 'locked a': 1, 'locked b': 1, 'open a': 1, 'open b': 1 }, floor = o => ({ ...R, ...o }), wants = new Map();
  const say = (mem, now, text, name) => {
    const g = goal(mem, { ...NOW, ...now }); assert.ok(g?.text && plain(g.text).length <= 50, `${g?.text} ${g?.text?.length}`); assert.match(g.text, text);
    assert.ok(g.want && g.why, g.text); assert.ok((g.want.match(/[.;!](\s|$)/g) ?? []).length <= 2, g.want); assert.ok(g.want.split(/\s+/).length <= 20, g.want); assert.ok(!/ράγα/.test(g.text));
    if (name) { if (!wants.has(name)) wants.set(name, g.want); assert.equal(g.want, wants.get(name), name); }
    return g;
  };
  const T = { area: 'turnstile' }, on = { met: true, pier: true }, done = { ...on, hands: 4, rails, letters: true };
  say({}, { lying: true }, /Σήκω/); say({ hill: 'new' }, {}, /Μίλα στη γιαγιά σου/); say({}, { high: true }, /Κατέβα/); say({}, {}, /πλατεία/); say({ met: true }, { bag: false }, /τσάντα/); say({ met: true }, {}, /Ακολούθησε/);
  say(on, T, /^Σπρώξε την μπάρα, στην αρχή/, 'gate'); say({ ...on, hands: 1 }, T, /^Ρίξε κέρμα/, 'gate'); say({ ...on, hands: 2 }, { ...T, lamp: 'open' }, /πέρνα/, 'gate'); say({ ...on, hands: 3 }, { ...T, past: true }, /από την μπλε πόρτα/, 'gate'); say({ ...on, hands: 3 }, { ...T, speaks: 'granny' }, /Άκου/, 'gate');
  for (const [r, lamp, t] of [[{}, 'locked', /^Ρίξε ένα κέρμα, και δες/], [{ 'locked b': 1 }, 'open', /^Ρίξε και δεύτερο κέρμα\. Είδες 1 από τα 4 βέλη$/], [{ 'locked b': 1, 'open b': 1 }, 'open', /σπρώξε\. Είδες 2 από/], [{ 'locked b': 1, 'open b': 1, 'open a': 1 }, 'locked', /^Σπρώξε χωρίς κέρμα\. Είδες 3 από/]]) say({ ...on, hands: 4, rails: r }, { ...T, lamp }, t, 'try');
  say({ ...on, hands: 4, rails: { 'locked b': 1 } }, { ...T, past: true }, /Γύρνα από την μπλε πόρτα/, 'try'); say({ ...on, hands: 4 }, { area: 'tolls', away: true }, /Γύρνα στη γιαγιά/, 'try'); say({ ...on, hands: 4, rails }, T, /Μίλα στη γιαγιά/, 'try');
  const read = o => ({ ...T, floor: floor({ reading: { free: false, i: 0, ready: true, at: 'locked', pressed: null, ...o } }) });
  say(done, T, /Στάσου στον κύκλο Κλειδωμένο/, 'words');
  assert.deepEqual(say(done, read({ word: 'b', letter: 'b' }), /^Λέξη b: ανέβα στο βέλος b, από το Κλειδωμένο$/, 'words').at, ['floor', 'turnstile', { plate: ['locked', 'b'] }]);
  say(done, read({ word: 'b', letter: 'b', pressed: { from: 'locked', letter: 'b', to: 'open' } }), /ως το Ξεκλείδωτο/, 'words'); say({ ...done, walked: 1 }, T, /Γύρνα στον κύκλο Κλειδωμένο/, 'words'); say({ ...done, walked: 1 }, read({ word: 'ba', i: 1, letter: 'a', at: 'open' }), /^Λέξη ba: ανέβα στο βέλος a, από το Ξεκλείδωτο$/, 'words');
  const E = { ...done, walked: 3 }, O = { ...E, empty: true };
  say(E, read({ free: true, word: '' }), /Μην ανέβεις/, 'empty'); say(E, read({ free: true, word: 'b' }), /Σβήσε/, 'empty');
  for (const w of ['', 'a', 'ab', 'abbabbabbabb']) say(O, read({ free: true, word: w }), w ? /συνέχισε/ : /Ανέβα σε βέλη/, 'own'); say(O, read({ word: 'ab', letter: 'a' }), /Λέξη ab/, 'own');
  /* a word that is over: she speaks, or there is something to do. Never «listen» to nobody */
  for (const mem of [done, { ...done, walked: 1 }, E, O]) { const f = read({ word: 'ba', over: true }); say(mem, { ...f, speaks: 'granny' }, /Άκου/); say(mem, f, /κύκλο/); }
  const asks = { ...done, walked: 6 }; assert.ok(aside(asks)); assert.deepEqual(say(asks, T, /^Ρώτα τη γιαγιά πού πάμε/, 'way').at, ['granny']); say(asks, { area: 'light' }, /Αργύρη/, 'light'); for (const k of ['next', 'called', 'lamp', 'wish', 'bridge']) assert.ok(!aside({ ...asks, [k]: true }), k); assert.ok(!aside({ turn: 'later' }));
  /* whoever ran past her has no coin for the bar */
  const ran = { turn: 'later' }; assert.deepEqual(say(ran, { shut: true, bag: false }, /τσάντα.*κέρματα/, 'light').at, ['granny']); assert.deepEqual(say(ran, { shut: true }, /^Ρίξε κέρμα/, 'light').at, ['slot']); say(ran, { shut: true, lamp: 'open' }, /πέρνα/, 'light'); say({ ...ran, wish: true, bridge: true, sheet: true }, { shut: true, bag: false }, /τσάντα/, 'light');
  const over = { ...asks, next: true }, L = { area: 'light' }, called = { ...over, called: true };
  for (const mem of [over, { turn: 'later' }]) for (const now of [{}, L]) assert.deepEqual(say(mem, now, /^Μίλα στον Αργύρη, στην πόρτα του φάρου$/, 'light').at, ['argyris']);
  say(called, { ...L, floor: floor({ missing: LIGHT.miss }) }, /σχέδιο/, 'light'); const known = { ...L, told: true };
  say(called, { ...known, floor: floor({ missing: LIGHT.miss }) }, /^Πιάσε το βέλος a/, 'light'); say(called, { ...known, floor: floor({ held: { from: 'low', letter: 'a' } }) }, /^Άφησε το βέλος a στον σωστό κύκλο$/, 'light'); say(called, { ...known, help: 'high', floor: floor({ held: { from: 'low', letter: 'a' } }) }, /στον κύκλο Δυνατά/, 'light');
  say(called, { ...known, floor: floor() }, /ΔΥΝΑΜΩΣΕ/, 'light'); say(called, {}, /Γύρνα στον φάρο/, 'light'); say(called, { film: 'light' }, /ανάβει/, 'light');
  const lit = { ...called, lamp: true }, B = { area: 'tolls' }, w = { ...lit, wish: true }, W = { ...w, told: true };
  say(lit, {}, /Φανή/, 'tolls'); say(over, B, /Φανή/, 'tolls'); say(asks, B, /Φανή/, 'tolls'); say(w, { ...B, floor: floor() }, /σχέδιο/, 'tolls'); say(w, { ...B, waits: true, floor: floor(fresh()) }, /Περίμενε/, 'tolls'); say(called, { ...L, waits: true, floor: floor() }, /Περίμενε/, 'light'); say(W, {}, /Γύρνα στο σχέδιο/, 'tolls'); say(W, { ...B, acts: true, floor: floor(fresh()) }, /Δες/, 'tolls'); say(W, { ...B, acts: true, asks: true, floor: floor(fresh()) }, /Άκου/, 'tolls');
  const f = fresh(); for (const [t, name] of [...ORDER.map(([, l]) => [new RegExp(`^Πιάσε το βέλος ${l}, δίπλα στον κύκλο`), 'tolls']), [/^Βάλε το > εκεί/, 'start'], [/^Κάνε διπλό κάθε κύκλο/, 'finals'], [/^Κάνε διπλό και τον άλλον/, 'finals'], [/ΔΟΚΙΜΗ/, 'tolls']]) { say(W, { ...B, floor: floor(f) }, t, name); say(W, { ...B, acts: true, floor: floor(f) }, /Δες/, name); next(f); }
  for (const [about, name] of [['arrow', 'tolls'], ['start', 'start'], ['final', 'finals']]) say(W, { ...B, acts: true, about, floor: floor(f) }, /Δες/, name);
  for (const id of IDS) { say(W, { ...B, help: id, floor: floor({ ...fresh(), held: { from: 'open', letter: 'b' } }) }, /^Άφησε το βέλος/, 'tolls'); say(W, { ...B, help: id, floor: floor() }, /^Βάλε το > στον κύκλο/, 'start'); say(W, { ...B, help: id, floor: floor({ start: 'locked' }) }, /^Κάνε διπλό τον κύκλο/, 'finals'); }
  say({ ...W, bridge: true }, B, /χαρτί/); say({ ...W, bridge: true }, {}, /χαρτί/); say({ ...W, bridge: true, sheet: true }, B, /Esc.*Ξύπνα/); say({ ...W, bridge: true, sheet: true }, { ...B, touch: true }, /μενού.*Ξύπνα/); say({ turn: 'later', bridge: true, sheet: true }, B, /Αργύρη/);
  assert.equal(goal(W, { ...NOW, paper: { text: 'Διάβασε το χαρτί', at: null } }).text, 'Διάβασε το χαρτί');
});

test('grandma asks for all four arrows, whatever has been tried', () => {
  for (let s = 0; s < 16; s++) for (const from of ['locked', 'open']) {
    const mem = { rails: Object.fromEntries(['locked a', 'locked b', 'open a', 'open b'].filter((_, i) => s >> i & 1).map(k => [k, true])) };
    let lamp = from, n = 0;
    while (railsSeen(mem) < 4 && n++ < 9) { const l = untried(mem, lamp); mem.rails[`${lamp} ${l}`] = true; lamp = TURNSTILE.moves.find(([p, k]) => p === lamp && k === l)[2]; }
    assert.equal(railsSeen(mem), 4);
  }
});

test('nobody talks for more than 45 words, no line is long, and nobody says «Λάθος»', () => {
  const count = l => [l].flat(9).filter(t => t && t !== 'fani' && t !== 'granny').join(' ').split(/\s+/).length, { HILL, SQUARE, SHORTLY, BAG, PIER, HANDS, WALK, LANGUAGE, NEXT, ASTRAY, LIGHT: S, TURN, TOLL, ARROWS, SHEET, STATHIS, IDLE } = LINES;
  const arrows = ORDER.map(k => ARROWS[k.join(' ')]);
  const talks = [[...HILL.told, ...HILL.why], SQUARE, SHORTLY, PIER, HANDS.passed, HANDS.mind, ...Object.values(HANDS.rails).map(t => [t, HANDS.all]), ...Object.values(WALK).map(w => w.at), WALK.b.after, WALK.ba.after, [WALK.empty.after, WALK.own.at], [WALK.own.after('…abbabab'), LANGUAGE], [ASTRAY.both, LANGUAGE],
    NEXT, S.call, S.see, [S.off, S.hint, S.together], [S.shines, S.road], [TURN.argyris, TURN.ask], TOLL.wish, [TOLL.floor, arrows[0].say], ...arrows.map((q, i) => [q.yes, arrows[i + 1]?.say ?? TOLL.start.say]), ...arrows.flatMap(q => Object.values(q.no).map(t => [t, q.hint, TOLL.together('Ξεκλείδωτο')])), [TOLL.start.yes, TOLL.finals.say], [TOLL.finals.yes.locked, TOLL.finals.more], [TOLL.finals.yes.open, TOLL.ready], [TOLL.finals.no, TOLL.finals.hint, TOLL.finals.together('Κλειδωμένο')], [TOLL.start.no.open, TOLL.start.hint, TOLL.start.together], TOLL.trial, TOLL.after, [SHEET.thanks, SHEET.after, SHEET.end], [SHEET.thanks, SHEET.after, SHEET.light], [IDLE.book.words, IDLE.word('ab')], [IDLE.book.words, IDLE.gate], ...STATHIS, ...arrows.map(q => [TOLL.again, q.hint])];
  for (const t of talks) assert.ok(count(t) <= 45, `${count(t)}: ${[t].flat(9).join(' / ')}`);
  const every = []; const walk = o => { if (typeof o === 'string') every.push(o); else if (typeof o === 'function') walk(o('ab', 'b', 'c')); else if (o && typeof o === 'object') Object.values(o).forEach(walk); };
  walk({ ...LINES, TASK: null, ASKS: null });
  for (const t of every) { assert.ok(!/Λάθος/i.test(t), t); assert.ok(!/(^| )ράγ|φανάρι του δρόμου/i.test(t), t); assert.ok(count(t) <= 14, `${count(t)}: ${t}`); }
});

test('the sheet draws the same machine, and no arrow runs through the name of a circle', () => {
  assert.deepEqual(PAPER.moves, TOLLS.moves);
  const m = flat(PAPER, { names: JUNE_1A.names }), l = layout({ states: m.states, alphabet: m.alphabet, may: [...m.may, ...JUNE_1A.blank.flatMap(([from]) => m.states.map(q => [from, q.id]))], pad: .35 });
  for (const [p, , q] of TOLLS.moves) { const { pts } = l.route(p, q); for (const { tag } of l.states) for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 1; k += .02) { const x = pts[i - 1][0] * (1 - k) + pts[i][0] * k, y = pts[i - 1][1] * (1 - k) + pts[i][1] * k; assert.ok(Math.abs(x - tag.x) > tag.w / 2 || Math.abs(y - tag.y) > tag.h / 2, `${p} ${q}`); } }
});

test('the machine of the player is one text that only gets newer', () => {
  const mem = {}; keepText(mem, 'toll', 'x'); keepText(mem, 'toll', 'x'); keepText(mem, 'toll', 'y'); assert.deepEqual(mem.toll, { n: 2, text: 'y' });
});
