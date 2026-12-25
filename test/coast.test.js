/* What happens on the coast, without a picture (src/courses/k25/coast/play.js and lines.js): the machines against the words of the exam, the questions
   at the tolls one after the other, what is in the picture there, a goal with its want and its why for every moment, and how long people talk. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlan } from '../src/courses/k25/land/plan.js';
import { still, wide } from '../src/engine/shot.js';
import { FROM, LANTERNS, LIGHT, MACHINES, ORDER, PAPER, TOLLS, TURNSTILE, back, goal, goes, keepRight, keepText, lesson, lost, railsSeen, steady, step, task, untried } from '../src/courses/k25/coast/play.js';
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

test('the questions are one story: each begins in the circle where the last one ended, but for the one time Φανή stops the alarm', () => {
  const breaks = ORDER.slice(1).filter(([p], i) => goes(...ORDER[i]) !== p).map(k => k.join(' '));
  assert.deepEqual(breaks, ['locked b']); assert.match(LINES.ARROWS['locked b'].say, /Η Φανή έκλεισε τον συναγερμό/); assert.equal(ORDER[0][0], TOLLS.start);
});

test('every wrong circle has its sentence, and what is said is what one sees there', () => {
  assert.deepEqual(Object.keys(LINES.ARROWS).sort(), ORDER.map(k => k.join(' ')).sort());
  for (const [k, Q] of Object.entries(LINES.ARROWS)) {
    const [from, l] = k.split(' '), right = goes(from, l);
    assert.deepEqual(Object.keys(Q.no).sort(), IDS.filter(id => id !== right).sort(), k);
    assert.match(Q.asks, { locked: /^Η μπάρα είναι κάτω/, open: /^Η μπάρα είναι πάνω/, alarm: /^Χτυπάει συναγερμός/ }[from]); assert.match(Q.asks, l === 'b' ? /πληρώνει/ : /περνάει/); assert.match(Q.asks, /;$/);
    for (const [to, t] of [...Object.entries(Q.no), [right, Q.yes[0]]]) { if (/χτύπησε συναγερμός|^Χτυπάει/.test(t)) assert.equal(to, 'alarm', t); if (/σταμάτησε/.test(t)) assert.equal(from, 'alarm', t); if (/κατέβηκε|έμεινε κάτω/.test(t)) assert.equal(to, 'locked', t); if (/σηκώθηκε|έμεινε πάνω/i.test(t)) assert.equal(to, 'open', t); }
    assert.equal(/ίδιο κύκλο/.test(Q.hint), right === from && from !== undefined, k);
    /* a machine with this arrow in the wrong place is not the one of the exam */
    for (const to of Object.keys(Q.no)) { const m = { ...M(TOLLS), moves: TOLLS.moves.map(([p, x, q]) => [p, x, p === from && x === l ? to : q]) }; assert.ok(differ(m, M(TOLLS)) || to !== right); }
    const s = lost({ arrow: [from, l] }); if (s.sign) assert.ok(skill(s.skill).traps.some(t => t.sign.startsWith(s.sign)), s.sign);
  }
  /* two wrong circles never get the same sentence */
  for (const Q of Object.values(LINES.ARROWS)) assert.equal(new Set(Object.values(Q.no)).size, 2);
  assert.deepEqual(Object.keys(LINES.TOLL.start.no).sort(), ['alarm', 'open']); assert.deepEqual(Object.keys(LINES.TOLL.finals.yes).sort(), [...TOLLS.finals].sort());
});

test('at the tolls one pays and passes: nothing of the little gate is said, written or asked there', () => {
  /* number 24 of docs/feedback.md: nothing there has a slot, nobody pushes anything, and no lever tries it */
  const every = []; const walk = o => { if (typeof o === 'string') every.push(o); else if (typeof o === 'function') walk(o('Μπάρα κάτω')); else if (o && typeof o === 'object') Object.values(o).forEach(walk); };
  walk([LINES.TOLL, LINES.ARROWS, LINES.SHEET, LINES.IDLE.tolls, LINES.IDLE.toTolls, LINES.IDLE.sheet, ['fani', 'tolls', 'start', 'finals', 'free', 'freeLast', 'pay', 'payLast', 'sheet'].map(k => LINES.TASK[k]), TOLLS.states.map(q => q.name), TOLLS.words, TOLLS.sign, PAPER.states.map(q => q.name), JUNE_1A.same, JUNE_1A.end]);
  assert.ok(every.length > 90);
  for (const t of every) assert.ok(!/κέρμα|σχισμ|σπρώ|σπρωξ|κλειδ[ώω]|ξεκλείδ|μοχλ|κουδούν|κουμπ|δοκιμή/i.test(t), t);
  assert.deepEqual(TOLLS.states.map(q => [q.id, q.name]), [['locked', 'Μπάρα κάτω'], ['open', 'Μπάρα πάνω'], ['alarm', 'Συναγερμός']]);
  assert.deepEqual([TOLLS.words, TOLLS.sign.letters], [{ a: 'κάποιος περνάει', b: 'κάποιος πληρώνει' }, 'a: περνάει · b: πληρώνει']);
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
test('there is always a goal: short, with what is wanted and why where one is at work, and the wish stays the same as long as the task lasts', () => {
  const rails = { 'locked a': 1, 'locked b': 1, 'open a': 1, 'open b': 1 }, floor = o => ({ ...R, ...o }), wants = new Map();
  const say = (mem, now, text, name) => {
    const g = goal(mem, { ...NOW, ...now }); assert.ok(g?.text && plain(g.text).length <= 50, `${g?.text} ${g?.text?.length}`); assert.match(g.text, text);
    if (now.lying || mem.hill === 'new') return assert.ok(!g.want && !g.why, 'somebody to talk to: the sentence says it all');
    assert.ok(g.want && (g.why || now.ended), g.text); assert.ok((g.want.match(/[.;!](\s|$)/g) ?? []).length <= 2, g.want); assert.ok(g.want.split(/\s+/).length <= 20, g.want); assert.ok(!/ράγα/.test(g.text));
    if (name) { if (!wants.has(name)) wants.set(name, g.want); assert.equal(g.want, wants.get(name), name); }
    return g;
  };
  const T = { area: 'turnstile' }, on = { met: true, pier: true }, done = { ...on, hands: 4, rails, letters: true };
  say({}, { lying: true }, /Σήκω/); say({ hill: 'new' }, {}, /^Μίλα στη γιαγιά σου, κάτω από το πεύκο$/); 
  /* the square shows him where, and not she, who may still be behind him on the hill */
  for (const [mem, now, text] of [[{}, { high: true }, /^Κατέβα στην πλατεία: σε περιμένει η γιαγιά$/], [{}, {}, /^Μίλα στη γιαγιά, στην πλατεία$/], [{ heard: true }, {}, /^Ρώτα τη γιαγιά πώς πάμε στον πύργο$/]]) assert.deepEqual(say(mem, now, text, 'way').at, ['square']);
  assert.deepEqual(say({ met: true }, { bag: false }, /^Πάρε την τσάντα από τη γιαγιά$/, 'bag').at, ['granny']); assert.deepEqual(say({ met: true }, {}, /^Πήγαινε στον φάρο, στην άκρη του μόλου$/, 'road').at, ['argyris']);
  /* the tolls before the lighthouse is bright: a paper, and then he is sent on with the reason */
  for (const mem of [{}, { met: true }, { turn: 'later' }]) { assert.deepEqual(say(mem, { area: 'tolls' }, /^Διάβασε το χαρτί στα διόδια$/).at, ['note']); assert.match(say({ ...mem, noted: true }, { area: 'tolls' }, /^Πήγαινε στον φάρο, στην άκρη του μόλου$/, 'road').want + LINES.TASK.road.why, /κατεβάζει η Φανή, που είναι έξω με τη βάρκα\.Γυρίζει μόλις δυναμώσει ο φάρος/); }
  say({ noted: true }, {}, /^Ρώτα τη γιαγιά πώς πάμε στον φάρο$/, 'road'); say({ ...on, hands: 3, noted: true }, { area: 'tolls' }, /^Γύρνα στη γιαγιά/, 'back');
  /* the bar: a coin, a push, and the same for whoever is there before she is */
  assert.deepEqual(say(on, T, /^Ρίξε ένα κέρμα στη σχισμή$/, 'gate').at, ['slot']); say({ met: true }, T, /^Ρίξε ένα κέρμα στη σχισμή$/, 'gate'); say({ ...on, hands: 1 }, T, /^Ρίξε ένα κέρμα στη σχισμή$/, 'gate'); assert.deepEqual(say({ ...on, hands: 2 }, { ...T, lamp: 'open' }, /^Σπρώξε την μπάρα και πέρνα$/, 'gate').at, ['bar']); say({ ...on, hands: 3 }, { ...T, past: true }, /από την μπλε πόρτα/, 'back'); say({ ...on, hands: 3 }, {}, /^Γύρνα στη γιαγιά, στην αρχή του μόλου$/, 'back');
  /* she stops him there, whatever he has done first: as long as she explains it he listens, and is not told to push on */
  for (const hands of [1, 2]) for (const lamp of ['locked', 'open']) assert.deepEqual(say({ ...on, hands }, { ...T, lamp, stops: true }, /^Άκου τη γιαγιά$/, 'back').at, ['granny']);
  /* whoever has run past her in the square is still to ask her, at the bar and beyond it, until he knows why the lighthouse comes first: from her, from the paper of Φανή, or from Αργύρης, who stands there */
  say({ heard: true }, T, /^Ρώτα τη γιαγιά πώς πάμε στον πύργο$/, 'way'); say({ heard: true, hands: 3 }, { past: true }, /^Ρώτα τη γιαγιά πώς πάμε στον πύργο$/, 'way'); say({ heard: true, noted: true }, T, /^Ρίξε ένα κέρμα/, 'gate'); say({ heard: true, noted: true, hands: 3 }, { past: true }, /^Πήγαινε στον φάρο/, 'road');
  for (const mem of [{}, { heard: true, hands: 3 }, { ...on, hands: 3 }, { ...on, hands: 4, rails: { 'locked b': 1 } }]) for (const speaks of [null, 'argyris']) assert.deepEqual(say(mem, { area: 'light', past: true, speaks }, /^Μίλα στον Αργύρη, στην πόρτα του φάρου$/, 'argyris').at, ['argyris']);
  say({ ...on, hands: 3, hailed: true }, { area: 'light', past: true }, /^Γύρνα στη γιαγιά από την μπλε πόρτα$/, 'back'); say({ ...on, hands: 3 }, { speaks: 'stathis' }, /^Γύρνα στη γιαγιά/, 'back');
  for (const [r, lamp, t] of [[{}, 'locked', /^Ρίξε κέρμα$/], [{ 'locked b': 1 }, 'open', /^Ρίξε και δεύτερο κέρμα$/], [{ 'locked b': 1, 'open b': 1 }, 'open', /^Τώρα σπρώξε$/], [{ 'locked b': 1, 'open b': 1, 'open a': 1 }, 'locked', /^Σπρώξε χωρίς κέρμα$/]]) say({ ...on, hands: 4, rails: r }, { ...T, lamp }, t, 'try');
  /* wherever they had got to: whoever is beyond the bar, or far away, has to come back first */
  for (const mem of [{ ...on, hands: 4, rails: { 'locked b': 1 } }, { ...on, hands: 4, rails }, done]) { assert.deepEqual(say(mem, { ...T, past: true }, /^Γύρνα στη γιαγιά από την μπλε πόρτα$/, 'back').at, ['gate']); say({ ...mem, noted: true }, { away: true }, /^Γύρνα στη γιαγιά, στην αρχή του μόλου$/, 'back'); }
  say({ ...on, hands: 4, rails }, T, /Μίλα στη γιαγιά/, 'try');
  const read = o => ({ ...T, floor: floor({ reading: { free: false, i: 0, ready: true, at: 'locked', pressed: null, ...o } }) });
  say(done, T, /Στάσου στον κύκλο «Κλειδωμένο»/, 'words');
  assert.deepEqual(say(done, read({ word: 'b', letter: 'b' }), /^Λέξη b: ανέβα στο βέλος b$/, 'words').at, ['floor', 'turnstile', { plate: ['locked', 'b'] }]);
  say(done, read({ word: 'b', letter: 'b', pressed: { from: 'locked', letter: 'b', to: 'open' } }), /^Λέξη b: ανέβα στο βέλος b$/, 'words'); say({ ...done, walked: 1 }, T, /^Στάσου στον κύκλο «Κλειδωμένο»$/, 'words'); say({ ...done, walked: 1 }, read({ word: 'ba', i: 1, letter: 'a', at: 'open' }), /^Λέξη ba: ανέβα στο βέλος a$/, 'words');
  say({ ...done, walked: 1 }, { away: true }, /Γύρνα στη γιαγιά/, 'back');
  const E = { ...done, walked: 3 }, O = { ...E, empty: true };
  for (const reading of [null, { free: true, ready: false, at: 'locked' }]) { say(E, { ...T, floor: floor({ reading, over: null }) }, /^Στάσου στον κύκλο με το >$/, 'empty'); say(E, { ...T, floor: floor({ reading, over: 'locked' }) }, /^Πάτα «Τέλος λέξης»$/, 'empty'); } say(E, read({ free: true, word: '' }), /^Πάτα «Τέλος λέξης»$/, 'empty'); say(E, read({ free: true, word: 'b' }), /^Πάτα «Σβήσε τη λέξη»$/, 'empty');
  for (const w of ['', 'a', 'ab', 'abbabbabbabb']) say(O, read({ free: true, word: w }), /^Φτιάξε μια λέξη που παίρνει ΝΑΙ$/, 'own'); say(O, read({ word: 'ab', letter: 'a' }), /Λέξη ab/, 'own');
  /* a word that is over: she speaks, or there is something to do. Never «listen» to nobody */
  for (const mem of [done, { ...done, walked: 1 }, E, O]) { const f = read({ word: 'ba', over: true }); say(mem, { ...f, speaks: 'granny' }, /Άκου/); say(mem, f, /κύκλο/); }
  const over = { ...done, walked: 6 }; assert.ok(!back(over) && back({ lamp: true }) && back({ bridge: true }));
  /* whoever ran past her has no coin for the bar */
  const ran = { turn: 'later' }; assert.deepEqual(say(ran, { shut: true, bag: false }, /τσάντα/, 'bag').at, ['granny']); assert.deepEqual(say(ran, { shut: true }, /^Ρίξε ένα κέρμα/, 'gate').at, ['slot']); say(ran, { shut: true, lamp: 'open' }, /πέρνα/, 'gate'); assert.match(say({ ...ran, wish: true, bridge: true, sheet: true }, {}, /Αργύρη/, 'late').why, /βάρκες περιμένουν/);
  const L = { area: 'light', floor: floor({ missing: LIGHT.miss }) }, called = { ...over, called: true };
  for (const mem of [over, { turn: 'later' }]) for (const now of [{}, L]) assert.deepEqual(say(mem, now, /^Μίλα στον Αργύρη, στην πόρτα του φάρου$/, 'argyris').at, ['argyris']);
  say(called, L, /^Πήγαινε στο σχέδιο, μπροστά στον φάρο$/, 'light'); say(called, { ...L, tells: 'granny' }, /^Άκου τη γιαγιά$/, 'light'); say(called, { ...L, tells: 'argyris' }, /^Άκου τον Αργύρη$/, 'light'); say(called, { ...L, speaks: 'argyris' }, /^Πήγαινε στο σχέδιο/, 'light'); const known = { ...L, told: true };
  /* whoever has laid the arrow, gone away and come back only has to pull */
  assert.deepEqual(say(called, { ...L, floor: floor() }, /^Τράβα «δυνάμωσε»$/, 'light').at, ['up']);
  say(called, { ...known, floor: floor({ missing: LIGHT.miss }) }, /^Πιάσε το βέλος a$/, 'light'); say(called, { ...known, floor: floor({ held: { from: 'low', letter: 'a' } }) }, /^Βάλε το στον κύκλο όπου πρέπει να πάει$/, 'light'); say(called, { ...known, help: 'high', floor: floor({ held: { from: 'low', letter: 'a' } }) }, /^Βάλε το στον κύκλο «Δυνατά»$/, 'light');
  say(called, { ...known, floor: floor() }, /^Τράβα «δυνάμωσε»$/, 'light'); say(called, {}, /Γύρνα στον φάρο/, 'light'); say(called, { film: 'light' }, /δυνάμωσε/, 'light');
  const lit = { ...called, lamp: true }, B = { area: 'tolls' }, w = { ...lit, wish: true }, W = { ...w, told: true };
  say(lit, {}, /^Μίλα στη Φανή, στα διόδια$/, 'fani'); say(lit, { ...B, comes: true }, /Περίμενε τη Φανή/, 'fani'); say({ ...over, noted: true }, B, /στον φάρο/, 'road'); say({ ...over, noted: true, wish: true, told: true }, {}, /Αργύρη/, 'argyris'); say(w, { ...B, floor: floor(fresh()) }, /σχέδιο/, 'tolls'); say(w, { ...B, waits: true, floor: floor(fresh()) }, /Περίμενε/, 'tolls'); say(w, { ...B, asks: true, speaks: 'granny', floor: floor(fresh()) }, /^Άκου τη γιαγιά$/, 'tolls'); say(called, { ...L, waits: true }, /Περίμενε/, 'light'); say(W, {}, /Γύρνα στα διόδια/, 'tolls');
  /* while she acts out a question, and whoever speaks: it is the line of that arrow */
  for (const speaks of [null, 'granny', 'fani']) { say(W, { ...B, asks: true, speaks, floor: floor(fresh()) }, /^Δες τι κάνει η γιαγιά$/, 'tolls'); say(W, { ...B, asks: false, speaks, floor: floor(fresh()) }, /^Πιάσε το βέλος a, δίπλα στον κύκλο «Μπάρα κάτω»$/, 'tolls'); }
  const f = fresh(); for (const [t, name] of [...ORDER.map(([, l]) => [new RegExp(`^Πιάσε το βέλος ${l}, δίπλα στον κύκλο`), 'tolls']), [/^Βάλε το > στον κύκλο απ’ όπου ξεκινάει κάθε λέξη$/, 'start'], [/^Κάνε διπλό έναν κύκλο που παίρνει ΝΑΙ$/, 'finals'], [/^Κάνε διπλό και τον άλλον/, 'finals'], [/^Πέρνα κάτω από την μπάρα, χωρίς να πληρώσεις$/, 'free']]) { say(W, { ...B, floor: floor(f) }, t, name); next(f); }
  for (const id of IDS) { say(W, { ...B, help: id, floor: floor({ ...fresh(), held: { from: 'open', letter: 'b' } }) }, /^Βάλε το βέλος στον κύκλο «(Μπάρα|Συναγερμός)/, 'tolls'); say(W, { ...B, help: id, floor: floor() }, /^Βάλε το > στον κύκλο «(Μπάρα|Συναγερμός)/, 'start'); say(W, { ...B, help: id, floor: floor({ start: 'locked' }) }, /^Κάνε διπλό τον κύκλο/, 'finals'); }
  /* He tries them on foot, in whatever order: what is left to see, and what the bar lets him do now, whoever speaks to him meanwhile. */
  const alarm = { ...W, tried: { alarm: true } }, pass = { ...W, tried: { pass: true } }, both = { ...W, tried: { alarm: true, pass: true } }, D = o => ({ ...B, floor: floor(f), ...o });
  for (const [mem, now, text, name, at] of [[W, {}, /^Πέρνα κάτω από την μπάρα/, 'free', 'tollBar'], [W, { up: true }, /^Πέρνα, η μπάρα σηκώθηκε$/, 'pay', 'tollBar'], [alarm, { speaks: 'fani' }, /^Πλήρωσε στο σπιτάκι$/, 'pay', 'tollTray'], [alarm, {}, /^Πλήρωσε στο σπιτάκι$/, 'pay', 'tollTray'], [alarm, { up: true }, /^Πέρνα, η μπάρα σηκώθηκε$/, 'pay', 'tollBar'], [pass, {}, /^Πέρνα κάτω από την μπάρα/, 'free', 'tollBar'], [pass, { up: true }, /^Πέρνα, η μπάρα/, 'pay', 'tollBar'], [both, { speaks: 'fani' }, /η γέφυρα κατεβαίνει/, 'fani'], [both, {}, /η γέφυρα κατεβαίνει/, 'fani'], [both, { film: 'bridge' }, /η γέφυρα κατεβαίνει/, 'fani'], [alarm, { area: null, floor: null }, /Γύρνα στα διόδια/, 'tolls', 'tollBar']]) assert.deepEqual(say(mem, D(now), text, name).at, at ? [at] : null);
  assert.match(say(W, D({}), /./).why, /τον κλείνει η Φανή και περνάς/); assert.match(say(pass, D({}), /./).why, /κατεβαίνει η γέφυρα/); assert.match(say(alarm, D({}), /./).why, /κατεβαίνει η γέφυρα/); assert.match(say(W, D({ up: true }), /./).why, /χωρίς να πληρώσεις/);
  say({ ...W, bridge: true }, B, /χαρτί/); say({ ...W, bridge: true }, {}, /χαρτί/); say({ ...W, bridge: true, sheet: true, walked: 6 }, B, /Esc.*Ξύπνα/); say({ ...W, bridge: true, sheet: true, walked: 6 }, { ...B, touch: true }, /μενού.*Ξύπνα/);
  /* whoever has walked past the little gate is told that it is still there, and while he is at it the goals are its own, and none sends him to the lighthouse that shines already */
  assert.deepEqual(say({ ...W, bridge: true, sheet: true, walked: 0 }, B, /πορτάκι.*ξύπνα \(μενού\)/).at, ['bar']);
  for (const [mem, now, text] of [[{ hands: 3 }, { lamp: 'locked' }, /κέρμα/], [{ hands: 4 }, { stops: true }, /Άκου/], [{ hands: 4, rails: {}, letters: false }, { lamp: 'locked' }, /κέρμα/], [{ hands: 4, rails, letters: true }, {}, /Στάσου στον κύκλο/]]) assert.doesNotMatch(say({ ...W, met: true, pier: true, bridge: true, sheet: true, walked: 0, ...mem }, { ...T, bag: true, takes: true, ...now }, text).why, /φάρο/); say({ turn: 'later', bridge: true, sheet: true }, B, /Αργύρη/);
  assert.equal(goal(W, { ...NOW, paper: { text: 'Διάβασε το χαρτί', at: null } }).text, 'Διάβασε το χαρτί');
  /* the road is not built any further, and he has spoken with those who woke up: nothing sends him anywhere */
  const end = say({ ...W, bridge: true, sheet: true }, { ...B, ended: true }, /^Αυτά ήταν για την ώρα$/, 'over'); assert.equal(end.at, null); assert.doesNotMatch(end.text + end.want + end.why, /[Ξξ]ύπν|[Κκ]οιμ/);
});

test('a goal line can be read: what is gone again at once never comes, and nothing stands for less than two seconds', () => {
  const S = steady(), dt = 1 / 60, seen = []; let t = 0;
  const run = (text, secs, now) => { for (let i = 0; i < secs / dt; i++) { const g = S.show({ text }, dt, now); if (seen.at(-1)?.text !== g.text) seen.push({ text: g.text, from: t }); t += dt; } };
  run('a', .5); run('b', .1); run('c', .1); run('a', .3); assert.deepEqual(seen.map(o => o.text), ['a'], 'the first comes at once, and what flickers between is not seen');
  run('d', 3); run('e', .5); run('f', 5); run('g', 1); run('f', 3);
  assert.deepEqual(seen.map(o => o.text), ['a', 'd', 'e', 'f', 'g', 'f']);
  for (let i = 1; i < seen.length; i++) assert.ok(seen[i].from - seen[i - 1].from > 1.98, `${seen[i - 1].text} stood ${(seen[i].from - seen[i - 1].from).toFixed(2)} s`);
  run('sheet', .1, true); assert.equal(seen.at(-1).text, 'sheet', 'unless it has to be there at once'); S.clear(); run('new', .1); assert.equal(seen.at(-1).text, 'new', 'and in a place he has just come to');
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
  const count = l => [l].flat(9).filter(t => t && t !== 'fani' && t !== 'granny').join(' ').split(/\s+/).length, { HILL, SQUARE, BAG, PIER, HANDS, WALK, LANGUAGE, ONWARD, ASTRAY, LIGHT: S, TURN, TOLL, ARROWS, SHEET, STATHIS, IDLE } = LINES;
  const arrows = ORDER.map(k => ARROWS[k.join(' ')]);
  const talks = [[HILL.told, HILL.tower, HILL.go], [HILL.new, HILL.tower, HILL.go], SQUARE, PIER, ...['locked a', 'locked b'].map(k => [HANDS.stop, HANDS.mind, HANDS.rails[k]]), ...Object.values(IDLE.try).map(t => [HANDS.mind, t]), ...Object.values(HANDS.rails).map(t => [t, HANDS.all]), [HANDS.rails['open a'], HANDS.all, IDLE.back], ...Object.values(WALK).map(w => w.at), WALK.b.after, WALK.ba.after, [WALK.empty.after, WALK.own.at], [WALK.own.after('…abbabab'), LANGUAGE], ONWARD, [ASTRAY.no('…abbabab'), ASTRAY.take], [ASTRAY.no('a'), ASTRAY.together],
    S.call, S.see, [S.call[0], S.nothing], [S.call[0], S.nothing, TURN.ask], IDLE.ask, [S.off, S.hint], [S.same, S.together], [S.boats, S.shines, S.road], [S.call.slice(0, 3), TURN.argyris, TURN.ask], TOLL.wish, TOLL.again, [TOLL.floor, arrows[0].say], ...arrows.map((q, i) => [q.yes, arrows[i + 1]?.say ?? TOLL.start.say]), ...arrows.flatMap(q => Object.values(q.no).map(t => [t, q.hint, TOLL.together('Μπάρα πάνω')])), [TOLL.start.yes, TOLL.finals.say], [TOLL.finals.yes.locked, TOLL.finals.more], ...Object.values(TOLL.finals.yes).map(t => [t, TOLL.finals.trap, TOLL.ready]), [TOLL.twice, TOLL.ringsLast, TOLL.works, TOLL.after], [TOLL.twice, TOLL.rings], [TOLL.finals.no, TOLL.finals.hint, TOLL.finals.together('Μπάρα κάτω')], [TOLL.start.no.open, TOLL.start.hint, TOLL.together('Μπάρα κάτω')], [TOLL.rings, IDLE.tolls.pay], [TOLL.ringsLast, TOLL.works, TOLL.after], [TOLL.works, TOLL.after], [TOLL.free, IDLE.tolls.free], [TOLL.after, SHEET.give], [SHEET.thanks, SHEET.after, SHEET.end], [SHEET.thanks, SHEET.after, SHEET.light], [IDLE.book, IDLE.word], [IDLE.book, IDLE.gate], ...STATHIS, ...arrows.map(q => [TOLL.again, q.hint])];
  for (const t of talks) assert.ok(count(t) <= 45, `${count(t)}: ${[t].flat(9).join(' / ')}`);
  const every = []; const walk = o => { if (typeof o === 'string') every.push(o); else if (typeof o === 'function') walk(o('ab', 'b', 'c')); else if (o && typeof o === 'object') Object.values(o).forEach(walk); };
  walk({ ...LINES, TASK: null });
  for (const t of every) { assert.ok(!/Λάθος/i.test(t), t); assert.ok(!/χάλασ|καμία μηχανή|σταμάτησαν|σταματημέν/i.test(t), `the country is stuck, not broken: ${t}`); assert.ok(!/πρωί/i.test(t), `it was yesterday afternoon: ${t}`); assert.ok(!/(^| )ράγ|φανάρι του δρόμου/i.test(t), t); assert.ok(count(t) <= 14, `${count(t)}: ${t}`); }
});

test('the sheet draws the same machine, and no arrow runs through the name of a circle', () => {
  assert.deepEqual(PAPER.moves, TOLLS.moves);
  const m = flat(PAPER, { names: JUNE_1A.names }), l = layout({ states: m.states, alphabet: m.alphabet, may: [...m.may, ...JUNE_1A.blank.flatMap(([from]) => m.states.map(q => [from, q.id]))], pad: .35 });
  for (const [p, , q] of TOLLS.moves) { const { pts } = l.route(p, q); for (const { tag } of l.states) for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 1; k += .02) { const x = pts[i - 1][0] * (1 - k) + pts[i][0] * k, y = pts[i - 1][1] * (1 - k) + pts[i][1] * k; assert.ok(Math.abs(x - tag.x) > tag.w / 2 || Math.abs(y - tag.y) > tag.h / 2, `${p} ${q}`); } }
});

/** Where points of the world lie on a screen of w × h, in its pixels, from a fixed picture. half: as src/engine/view.js opens the lens. */
function screen(view, w, h) {
  const aspect = w / h, half = Math.max(Math.tan(27.5 * Math.PI / 180), Math.min(1, .62 / aspect)), to = {};
  still(to, view, wide({ fov: Math.atan(half) * 360 / Math.PI, aspect }));
  const sin = Math.sin(to.pitch), cos = Math.cos(to.pitch), sx = Math.sin(to.yaw), sz = Math.cos(to.yaw), eye = [to.x - sx * cos * to.reach, to.y + sin * to.reach, to.z - sz * cos * to.reach];
  return (x, y, z) => { const a = x - eye[0], b = y - eye[1], c = z - eye[2], deep = a * sx * cos - b * sin + c * sz * cos; return [((c * sx - a * sz) / deep / half / aspect + 1) / 2 * w, (1 - (a * sx * sin + b * cos + c * sz * sin) / deep / half) / 2 * h]; };
}
const SCREENS = [[1280, 720], [1366, 657], [1920, 1080], [1440, 900], [1280, 1024], [2560, 1080], [1180, 820], [844, 390], [932, 430], [740, 360], [667, 375], [390, 844], [360, 640], [412, 915], [820, 1180]];

test('at the tolls everything he has to read is in the picture, on every screen, and nothing the screen writes lies over it', () => {
  const p = createPlan(TOLLS, { y: 1, post: null }), at = (x, y) => { const w = p.world(x, y); return [w.x, 1.05, w.z]; }, read = [];
  for (const q of p.states) { const b = p.label(q.id); for (const i of [-1, 1]) for (const j of [-1, 1]) read.push([`the name of ${q.id}`, at(b.x + i * b.w / 2, b.y + j * b.h / 2)], [`the circle ${q.id}`, at(q.x + i * 1.7, q.y)]); for (const l of 'ab') { const s = p.socket(q.id, l); read.push([`the end of ${q.id} ${l}`, at(s.x, s.y)], [`the end of ${q.id} ${l}`, at(s.ask.x, s.ask.y)]); } }
  for (const w of p.rails(TOLLS.moves)) for (const [l, c] of Object.entries(w.plates)) for (const i of [-1, 1]) read.push([`${l} on ${w.key}`, at(c.x + i * .43, c.y + i * .43)]);
  /* the bar, the window with its tray, the siren, and the post, its question over the lamps and its foot: from room.js */
  for (const v of [[3.9, 2.2, -42.4], [7.9, 2.2, -42.4], [8.4, 1.9, -41.3], [10.4, 3, -41.3], [9.4, 4.6, -42], [10.53, 3.65, -40.2], [12.27, 3.65, -40.2], [12.14, 1.25, -39.25], [10.7, 1, -39]]) read.push(['the tolls', v]);
  for (const [w, h] of SCREENS) {
    const on = screen(FROM.tolls(w, h), w, h), rem = Math.max(14, Math.min(28, 1.17 * w / 100, 2.08 * h / 100));
    for (const [what, v] of read) {
      const [x, y] = on(...v), say = `${w}×${h}: ${what} at ${x.toFixed(0)}, ${y.toFixed(0)}`;
      assert.ok(x > 3 && x < w - 3 && y > 3 && y < h - 3, `${say} is cut`);
      if (w <= h) assert.ok(what === 'the tolls' || y > h * .34 && y < h * .8, `${say} is under the task, or under his thumbs`);
      else if (h > 480) assert.ok(!(x < 28.3 * rem && y < 14.3 * rem) && y < h - 9.5 * rem, `${say} is under the open task, or under who speaks`);
      else assert.ok(!(y > h - 165 && x < 165), `${say} is under his left thumb`);
    }
  }
});

test('beside the sheet all three names stay in what it leaves free', () => {
  const p = createPlan(TOLLS, { y: 1, post: null });
  for (const [w, h] of SCREENS) {
    const on = screen(FROM.paper(w, h), w, h), low = w > h && h < 480;
    for (const q of p.states) { const b = p.label(q.id); for (const i of [-1, 1]) for (const j of [-1, 1]) { const c = p.world(b.x + i * b.w / 2, b.y + j * b.h / 2), [x, y] = on(c.x, 1.05, c.z); assert.ok(w > h ? x > w * (low ? .635 : .5) && x < w && y > 0 && y < h : x > 0 && x < w && y > 0 && y < h * .42, `${w}×${h}: ${q.id} at ${x.toFixed(0)}, ${y.toFixed(0)}`); } }
  }
});

test('the machine of the player is one text that only gets newer', () => {
  const mem = {}; keepText(mem, 'toll', 'x'); keepText(mem, 'toll', 'x'); keepText(mem, 'toll', 'y'); assert.deepEqual(mem.toll, { n: 2, text: 'y' });
});
