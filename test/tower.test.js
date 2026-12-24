/* What happens at the tower, without a picture (src/courses/k25/tower/play.js and lines.js): the two machines of the ribbons, every machine that can be put
   together at the three benches, the sheet of September 2024, a goal line for every state, and how long people talk. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as LINES from '../src/courses/k25/tower/lines.js';
import { A, B, D, FISHER, MIRROR, W, blamed, blamedOne, goal, halts, keepText, quest, tryD, tryFisher, tryMirror, tryOld } from '../src/courses/k25/tower/play.js';
import { SEP24_3 } from '../src/courses/k25/sheets/symmetric.js';
import { SKILLS } from '../src/courses/k25/skills/index.js';
import { problems, run } from '../src/theory/turing.js';
import { blank, open, sheetProblems } from '../src/ui/marking.js';
import { plain } from '../src/ui/maths.js';

const same = (list, words) => assert.deepEqual([...list].sort(), [...words].sort());

test('Α halts on every word of a, Β on none, and both are legal machines', () => {
  for (const m of [A, B]) assert.deepEqual(problems(m).filter(p => p.kind !== 'missing'), []);
  for (const [w, n] of [['', 2], ['a', 3], ['aa', 4], ['aaa', 5]]) { const r = run(A, w); assert.deepEqual([r.end, r.steps], ['halted', n], w); assert.equal(run(B, w).end, 'loop', w); }
  assert.ok(halts(A)); assert.ok(!halts(B)); assert.equal(W, 'aa');
});

test('D: of the four ways only one makes both answers wrong', () => {
  const good = D.plates.flatMap(y => D.plates.map(n => ({ yes: y.id, no: n.id }))).filter(p => tryD(p, 'yes').wrong && tryD(p, 'no').wrong);
  assert.deepEqual(good, [{ yes: 'run', no: 'stop' }]);
  assert.deepEqual(tryD({ yes: 'stop', no: 'run' }, 'yes'), { halts: true, wrong: false }); assert.deepEqual(tryD({ yes: 'stop', no: 'run' }, 'no'), { halts: false, wrong: false });
});

test('the fisher: one plate of three, and all words or none', () => {
  const r = tryFisher('accept'); assert.ok(r.ok); assert.deepEqual([r.left.yes, r.right.yes], [true, false]); same(r.left.words, FISHER.words); same(r.right.words, []);
  for (const p of ['reject', 'run']) { const x = tryFisher(p); assert.ok(!x.ok); assert.deepEqual([x.left.yes, x.right.yes], [false, false]); assert.ok(LINES.WRONG[x.why]); }
});

test('the mirrors: the old machine says ΝΑΙ twice, twelve of the 27 new ones do, and the others are told what is wrong', () => {
  const o = tryOld(); assert.deepEqual([o.left.yes, o.right.yes, o.ok], [true, true, false]); same(o.left.words, MIRROR.words);
  const ids = MIRROR.plates.map(p => p.id); let ok = 0, flipped = 0, usual = 0;
  for (const a of ids) for (const b of ids) for (const c of ids) {
    const rows = { '01': a, 10: b, else: c }, r = tryMirror(rows);
    if (r.ok) { ok++; flipped += r.flipped; usual += r.usual; assert.notEqual(r.left.yes, r.right.yes); continue; }
    assert.ok(LINES.WRONG[r.why], r.why); const red = r.why === 'one' ? blamedOne(rows) : blamed(r.why); assert.ok(['01', '10'].includes(red));
    /* The red plate is worth changing: with some other one in its place this machine is right. */
    assert.ok(ids.some(p => tryMirror({ ...rows, [red]: p }).ok), JSON.stringify(rows));
    const want = { waits: [true, true], both: [true, true], none: [true, true], one: [false, false] }[r.why]; assert.deepEqual([r.left.yes, r.right.yes], want);
  }
  assert.deepEqual([ok, flipped, usual], [12, 6, 1]);
  const best = tryMirror(MIRROR.right); assert.ok(best.usual && best.ok && !best.flipped); same(best.left.words, ['01', '10']); same(best.right.words, ['01']);
});

test('the sheet of September 2024 holds what it promises, and says the same as the bench', () => {
  assert.deepEqual(sheetProblems(SEP24_3), []);
  const known = new Set(SKILLS.map(s => s.id));
  for (const p of SEP24_3.parts) { for (const g of Object.values(p.gaps)) assert.ok(known.has(g.skill), g.skill); const m = open(p, blank(p)); assert.ok(m.ready); assert.equal(m.read().fail, null); }
  const right = id => SEP24_3.parts[0].gaps[id].choices.find(c => c.ok).text;
  assert.match(right('first'), /αμέσως/); assert.match(right('second'), /γράφει τη w/); assert.match(right('other'), /για πάντα/);
});

/* ---------- The goal line ---------- */
const NOW = { area: 'neck', y: 6, slots: {} };
test('there is always a goal, it is short, it has a verb, and nobody is sent where nothing is to be done', () => {
  const say = (mem, now, text) => { const g = goal(mem, { ...NOW, ...now }); assert.ok(g?.text && plain(g.text).length <= 50, `${g?.text} ${g?.text?.length}`); assert.match(g.text, text); return g; };
  const top = { area: 'top', y: 20 }, land = { area: 'landing', y: 13 }, yard = { area: 'yard', y: 2 }, house = { area: 'punch', y: 2 };
  say({}, {}, /^Πήγαινε στον πύργο/); say({}, yard, /^Μίλα στη Δάφνη/); say({ met: true }, yard, /τρυπάνε κορδέλες/); say({ met: true }, house, /πρώτης γραμμής/); say({}, house, /πρώτης γραμμής/);
  assert.equal(say({ met: true, keys: { 0: true } }, house, /1 από 3/).at, 'key1'); assert.equal(say({ met: true, keys: { 1: true, 0: true } }, house, /2 από 3/).at, 'key2');
  const keys = { 0: true, 1: true, 2: true }; say({ keys }, house, /μοχλό: η κορδέλα/); say({}, top, /γράψεις πρώτα την κορδέλα/); say({ keys }, land, /τρυπάνε κορδέλες/);
  const up = { met: true, keys, sent: true }; say(up, yard, /Ανέβα στην κορυφή/); say(up, land, /Ανέβα στην κορυφή/); say(up, top, /μανιβέλα/);
  const ran = { ...up, ran: true }; say(ran, top, /το πανί/); const off = { ...ran, cover: true };
  say(off, top, /0 από 2/); say(off, { ...top, held: 'run' }, /άδεια θέση/); say(off, { ...top, slots: { yes: 'run', no: null } }, /1 από 2/); say(off, { ...top, slots: { yes: 'run', no: 'run' }, blame: 'no' }, /κόκκινη/);
  const full = { ...top, slots: { yes: 'run', no: 'stop' } }; say(off, full, /μοχλό ΝΑΙ/); say({ ...off, tried: { yes: true } }, full, /ΟΧΙ/); say({ ...off, tried: { no: true } }, full, /ΝΑΙ/); say(off, { ...full, busy: true }, /Δες/); say(off, land, /Ανέβα στην κορυφή/);
  const done = { ...off, halting: true }; say(done, top, /Πάρε την τρίτη λάμπα/); say(done, { ...top, carries: true }, /Κρέμασε/);
  const lamp = { ...done, lamp: true }; say(lamp, top, /γιαγιά/); const h = { ...lamp, h: true };
  say(h, top, /^Κατέβα στο πλατύσκαλο, στον ψαρά/); say(h, yard, /^Ανέβα στο πλατύσκαλο, στον ψαρά/); say(h, land, /Μίλα στον ψαρά/);
  const f = { ...h, fisherMet: true }; assert.equal(quest(f), 'fisher'); say(f, land, /πλάκα που λείπει/); say(f, { ...land, held: 'accept' }, /τέταρτη/); say(f, { ...land, slots: { last: 'reject' }, blame: 'last' }, /Σήκωσε/); say(f, { ...land, slots: { last: 'accept' } }, /μοχλό/);
  say({ ...f, helper: true }, land, /Πάρε το χαρτί από τον ψαρά/); const m = { ...f, helper: true, fisher: true }; say(m, land, /καθρεφτού/); say(m, yard, /καθρεφτού/);
  const k = { ...m, mirrorMet: true }; assert.equal(quest(k), 'mirror'); say(k, land, /με τη μηχανή του ψαρά/); const n = { ...k, old: true }; say(n, land, /0 από 3/); say(n, { ...land, slots: { '01': 'now', 10: 'if', else: 'never' } }, /μοχλό της δοκιμής/); say(n, { ...land, blame: '10' }, /κόκκινη/);
  say({ ...n, picky: true }, land, /χαρτί από την καθρεφτού/); keepText(n, 'draft2', '{}'); say({ ...n, picky: true }, land, /Συνέχισε/);
  const z = { ...n, picky: true, mirror: true }; say(z, land, /Μίλα στη Δάφνη/); say(z, top, /^Κατέβα/); say({ ...z, daphne: true }, land, /Ανέβα με τη Δάφνη/); say({ ...z, daphne: true }, top, /μπροστά στις λάμπες/);
  const night = { ...z, daphne: true, night: true }; say(night, top, /λιμανάκι/); say(night, { area: 'pier', y: -45.5 }, /Μπες στη βάρκα του ψαρά/); say(night, { area: 'cliff', y: -20 }, /Κατέβα ως κάτω/); say(night, { area: 'top', y: 20, lighthouse: false }, /φάρο της Ακτής/); say({ ...night, home: true }, { area: 'pier', y: -45.5 }, /αν θέλεις/);
  /* Whoever runs ahead: from the gate to the mirrors, and the lamp last. */
  const fast = { mirrorMet: true }; say(fast, land, /0 από 3/); say(fast, yard, /στην καθρεφτού/); say({ ...fast, picky: true, mirror: true }, land, /Ανέβα στην κορυφή του πύργου/); say({ ...fast, picky: true, mirror: true }, top, /το πανί/);
  say({ ...fast, picky: true, mirror: true, cover: true, halting: true, lamp: true, h: true }, land, /Δάφνη/);
  say(f, { ...land, help: { id: 'lantern-13', near: false } }, /φανάρι/); say(f, { film: 'Ο ήλιος δύει' }, /ήλιος/);
});
test('whatever is remembered, there is a goal', () => {
  const KEYS = ['met', 'sent', 'ran', 'cover', 'halting', 'lamp', 'h', 'fisherMet', 'helper', 'fisher', 'mirrorMet', 'old', 'picky', 'mirror', 'daphne', 'night'];
  for (let i = 0; i < 2 ** KEYS.length; i += 1) {
    const mem = Object.fromEntries(KEYS.filter((_, k) => i >> k & 1).map(k => [k, true]));
    for (const area of ['neck', 'yard', 'punch', 'stairs', 'landing', 'top', 'pier']) { const g = goal(mem, { area, y: 5, slots: {} }); if (!g?.text || g.text.length > 50) assert.fail(`${JSON.stringify(mem)} ${area}: ${g?.text}`); }
  }
});

/* ---------- What is said ---------- */
const lists = (x, at = '') => Array.isArray(x) ? [[at, x.map(l => Array.isArray(l) ? l[1] : l.text ?? l)]] : typeof x === 'string' ? [[at, [x]]] : Object.entries(x).flatMap(([k, v]) => lists(v, `${at}.${k}`));
test('no line is long, nobody talks for more than 45 words, and nobody says «Λάθος» alone or forgets a sign', () => {
  const words = t => t.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
  for (const [name, part] of Object.entries(LINES)) for (const [at, lines] of lists(part, name)) {
    for (const l of lines) { assert.ok(words(l) <= 15, `${at}: ${words(l)} «${l}»`); assert.ok(!/^Λάθος/.test(l) && !/—/.test(l), l); }
    const n = lines.reduce((s, l) => s + words(l), 0); if (!/TELESCOPE/.test(at)) assert.ok(n <= 45, `${at}: ${n} words`);
  }
});

test('the lanterns: twenty-two, each with practice that exists, and none that asks what nobody has said yet', async () => {
  const { HELP, LANTERNS, isOpen } = await import('../src/courses/k25/tower/play.js'), { LANTERN } = await import('../src/courses/k25/tower/lines.js');
  const { next, regionOf } = await import('../src/courses/k25/practice/index.js'), { skill } = await import('../src/courses/k25/skills/index.js');
  assert.equal(LANTERNS.length, 22);
  for (const [i, l] of LANTERNS.entries()) {
    assert.ok(l.after === null || LANTERN.soon[l.after], `lantern ${i + 1} says where one learns it`);
    assert.equal(isOpen({}, i), l.after === null);
    for (const s of l.skills) {
      assert.ok(regionOf(s), `${s} has practice`); if (l.tells) assert.ok(typeof skill(s)?.simple === 'string', `${s} can be told`);
      for (let n = 0; n < 12; n++) { const x = next({ region: 'tower', skill: s, level: 1 + n % 3, seed: n }); assert.ok(x.answers?.length > 1 && x.answers.slice(0, 4).some(a => x.check(a)), `${s}: a right answer among the first four`); }
    }
  }
  assert.ok(isOpen({ fisherMet: true }, HELP.fisher) && LANTERNS[HELP.fisher].skills[0] === 'helper-machine');
  assert.ok(isOpen({ mirrorMet: true }, HELP.mirror) && LANTERNS[HELP.mirror].skills[0] === 'picky-helper');
});
