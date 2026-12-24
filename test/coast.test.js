/* What happens on the coast, without a picture (src/courses/k25/coast/play.js and lines.js): the three machines against the words of the exam,
   every machine that can be built at the tolls, a goal line for every state, and how long people talk. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LANTERNS, LIGHT, MACHINES, TOLLS, TURNSTILE, check, goal, keepText, railsSeen, route, untried } from '../src/courses/k25/coast/play.js';
import * as LINES from '../src/courses/k25/coast/lines.js';
import { skill } from '../src/courses/k25/skills/index.js';
import { accepts, minimize, problems } from '../src/theory/automata.js';
import { plain } from '../src/ui/maths.js';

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

test('whatever is built at the tolls: only the right one passes, and the mistake can be seen in three letters', () => {
  let right = 0, all = 0;
  for (let k = 0; k < 3 ** 6; k++) {
    let x = k; const moves = [];
    for (const p of IDS) for (const l of 'ab') { moves.push([p, l, IDS[x % 3]]); x = Math.floor(x / 3); }
    for (const start of IDS) for (let f = 0; f < 8; f++) {
      const built = { alphabet: ['a', 'b'], states: IDS, start, finals: IDS.filter((_, i) => f >> i & 1), moves }, c = check(built); all++;
      if (!c) { right++; assert.deepEqual([start, built.finals], ['locked', ['locked', 'open']]); continue; }
      assert.ok(c.word.length <= 3, c.word); assert.ok(c.said); assert.equal(c.yes, accepts(built, c.word)); assert.deepEqual(c.path, route(built, c.word));
      if (/ΝΑΙ/.test(c.said)) assert.ok(c.yes, c.said); if (/ΟΧΙ/.test(c.said)) assert.ok(!c.yes, c.said);
      if (/^Δεν έκανα τίποτα/.test(c.said)) assert.equal(c.word, ''); if (/χωρίς κέρμα/.test(c.said)) assert.ok(/(^|a)a/.test(c.word), c.word);
      if (/Ο πρώτος δεν πληρώνει/.test(c.said)) assert.equal(built.start, 'open');
      if (/συναγερμός/.test(c.said) && !/δεν χτύπησε/.test(c.said)) assert.ok(c.path.includes('alarm'), c.said);
      if (c.piece.arrow) { const [p, l] = c.piece.arrow, to = m => m.moves.find(t => t[0] === p && t[1] === l)[2]; assert.notEqual(to(built), to(TOLLS)); }
      if (c.piece.final) assert.notEqual(built.finals.includes(c.piece.final), TOLLS.finals.includes(c.piece.final));
      if (c.lost.sign) assert.ok(skill(c.lost.skill).traps.some(t => t.sign.startsWith(c.lost.sign)), c.lost.sign);
    }
  }
  assert.deepEqual([all, right], [17496, 1]);
});

test('the mistakes of the table get the words of the table', () => {
  const built = (o = {}, start = 'locked', finals = ['locked', 'open']) => ({ alphabet: ['a', 'b'], states: IDS, start, finals, moves: TOLLS.moves.map(([p, l, q]) => [p, l, o[`${p} ${l}`] ?? q]) });
  for (const [m, word, said] of [
    [built({ 'locked a': 'locked' }), 'a', 'Έσπρωξα χωρίς κέρμα, και άναψε το ΝΑΙ.'], [built({ 'alarm b': 'locked' }), 'ab', 'Ο συναγερμός χτύπησε και μετά σταμάτησε. Πρέπει να χτυπάει για πάντα.'],
    [built({ 'alarm a': 'open' }), 'aa', 'Ο συναγερμός χτύπησε και μετά σταμάτησε. Πρέπει να χτυπάει για πάντα.'], [built({ 'open a': 'open' }), 'baa', 'Πλήρωσα ένα κέρμα και πέρασα δύο φορές.'],
    [built({ 'open a': 'alarm' }), 'ba', 'Πλήρωσα, έσπρωξα, και χτύπησε συναγερμός.'], [built({ 'open b': 'locked' }), 'bba', 'Έριξα δύο κέρματα, έσπρωξα, και χτύπησε συναγερμός.'],
    [built({ 'locked b': 'locked' }), 'ba', 'Έριξα κέρμα, και δεν ξεκλείδωσε.'], [built({}, 'locked', ['open']), '', 'Δεν έκανα τίποτα ακόμα, και ανάβει το ΟΧΙ.'],
    [built({}, 'locked', ['locked']), 'b', 'Έριξα κέρμα, όπως πρέπει, και άναψε το ΟΧΙ.'], [built({}, 'locked', IDS), 'a', 'Χτυπάει συναγερμός, και όμως ανάβει το ΝΑΙ.'],
    [built({}, 'open'), 'a', 'Έσπρωξα χωρίς κέρμα και πέρασα. Ο πρώτος δεν πληρώνει.'], [built({}, 'alarm'), '', 'Ο συναγερμός χτυπάει πριν κάνω τίποτα.']]) { const c = check(m); assert.deepEqual([c.word, c.said], [word, said]); }
});

/* Every state a player can be in, one after the other as he walks the way, and those of somebody who runs ahead. */
const NOW = { bag: true, area: null, lamp: 'locked', made: 0 }, R = { reading: null, held: null, missing: [], near: null, start: null, finals: [], blame: null };
test('there is always a goal, it is short, and it names what its arrow stands on', () => {
  const rails = { 'locked a': 1, 'locked b': 1, 'open a': 1, 'open b': 1 }, six = TOLLS.miss, done = { met: true, pier: true, hands: 4, rails, letters: true, ribbon: true };
  const floor = o => ({ ...R, ...o }), texts = [];
  const say = (mem, now, text) => { const g = goal(mem, { ...NOW, ...now }); assert.ok(g?.text && plain(g.text).length <= 50, `${g?.text} ${g?.text.length}`); assert.ok(text.test(g.text), `${g.text} ~ ${text}`); texts.push(g.text); return g; };
  say({}, { high: true }, /Κατέβα στην πλατεία/); say({}, { bag: false }, /Μίλα στη γιαγιά/); say({ met: true }, { bag: false }, /τσάντα/); say({ met: true }, {}, /Ακολούθησε/);
  const T = { area: 'turnstile' }, on = { met: true, pier: true };
  say(on, T, /^Σπρώξε την μπάρα, στην είσοδο/); say({ ...on, hands: 1 }, T, /^Ρίξε κέρμα/); say({ ...on, hands: 2 }, { ...T, lamp: 'open' }, /πέρνα/); say({ ...on, hands: 2 }, T, /^Ρίξε κέρμα/);
  say({ ...on, hands: 3 }, { ...T, past: true }, /πορτάκι/); say({ ...on, hands: 4, rails: { 'locked b': 1 } }, { ...T, past: true }, /Γύρνα από το μπλε πορτάκι/); say({ ...on, hands: 4 }, T, /ρίξε κέρμα/); say({ ...on, hands: 4, rails: { 'locked b': 1 } }, { ...T, lamp: 'open' }, /ρίξε κέρμα/);
  say({ ...on, hands: 4, rails: { 'locked b': 1, 'open b': 1 } }, { ...T, lamp: 'open' }, /σπρώξε/); say({ ...on, hands: 4, rails }, T, /Μίλα στη γιαγιά/); say({ ...on, hands: 4, rails, letters: true }, T, /τρεις φορές/);
  say(done, T, /Στάσου στον κύκλο Κλειδωμένο/);
  const read = o => ({ ...T, floor: floor({ reading: { free: false, i: 0, ready: true, at: 'locked', pressed: null, ...o } }) });
  assert.deepEqual(say(done, read({ word: 'b', letter: 'b' }), /^Λέξη b: περπάτα το βέλος b$/).at, ['floor', 'turnstile', { plate: ['locked', 'b'] }]);
  say(done, read({ word: 'b', letter: 'b', pressed: { from: 'locked', letter: 'b', to: 'open' } }), /Ξεκλείδωτο/); say({ ...done, walked: 1 }, read({ letter: 'a', pressed: { from: 'locked', letter: 'a', to: 'locked' } }), /γύρο/);
  say({ ...done, walked: 2 }, T, /κύκλο με το >/); say({ ...done, walked: 2 }, read({ i: 1, letter: 'a', at: 'open' }), /^Λέξη ba: περπάτα το βέλος a$/);
  for (const w of ['', 'a', 'ab', 'abbabbabbabb']) say({ ...done, walked: 3 }, read({ free: true, word: w }), w ? /συνέχισε/ : /διπλό/);
  for (const [w, t] of [['', /Τρία γράμματα/], ['bb', /τρία γράμματα/], ['bba', /Τέλος/], ['bbaa', /Σβήσε/]]) say({ ...done, walked: 4 }, read({ free: true, word: w }), t);
  say({ ...done, walked: 5 }, T, /γιαγιά/);
  const over = { ...done, walked: 6 }, L = { area: 'light', met: true };
  say(over, {}, /φάρο/); assert.deepEqual(say(over, { area: 'light' }, /Αργύρη/).at, ['argyris']); say(over, { ...L, floor: floor({ missing: [['low', 'a']] }) }, /^Πιάσε το βέλος a/); say(over, { ...L, floor: floor({ held: { from: 'low', letter: 'a' }, missing: [['low', 'a']] }) }, /^Πήγαινε το βέλος a/);
  say(over, { ...L, floor: floor() }, /Δυνάμωσε/); say(over, { ...L, floor: floor({ blame: { arrow: ['low', 'a'] } }) }, /^Σήκωσε/);
  const lit = { ...over, lamp: true }, B = { area: 'tolls' }, w = { ...lit, wish: true };
  say(lit, {}, /διόδια/); say(lit, B, /Φανή/); say({}, { ...B, bag: false }, /Φανή/); say(w, { ...B, floor: floor({ missing: six, near: six[0] }) }, /0 από 6/); say(w, { ...B, floor: floor({ held: { from: 'open', letter: 'b' }, missing: six }) }, /βέλος b/);
  say(w, { ...B, floor: floor() }, /Βάλε το >/); say(w, { ...B, floor: floor({ start: 'locked' }) }, /διπλούς/); say(w, { ...B, floor: floor({ start: 'locked', finals: ['open'] }) }, /διπλό/); say(w, { ...B, floor: floor({ start: 'locked', finals: ['open', 'locked'] }) }, /μοχλό/);
  for (const [p, l] of six) say(w, { ...B, floor: floor({ start: 'locked', finals: ['open'], blame: { arrow: [p, l] } }) }, /^Σήκωσε το βέλος/);
  for (const id of IDS) { say(w, { ...B, floor: floor({ start: id, blame: { start: id } }) }, /^Βγάλε το >/); for (const extra of [true, false]) say(w, { ...B, floor: floor({ start: 'locked', finals: ['alarm'], blame: { final: id, extra } }) }, /διπλό/); }
  say(w, { ...B, busy: true }, /γιαγιά/);
  for (const m of LANTERNS) for (const [o, f] of [[{}, null], [{ near: true }, floor({ missing: m.miss })], [{ near: true }, floor({ held: { from: 'on', letter: 'a' } })], [{ near: true }, floor({ blame: {} })], [{ near: true }, floor()], [{ lit: true }, null]]) say(w, { help: { machine: m, ...o }, floor: f }, /./);
  say({ ...w, bridge: true }, B, /χαρτί/); say({ ...w, bridge: true }, {}, /χαρτί/); say({ ...w, bridge: true, sheet: true }, B, /Πέρνα τη γέφυρα/); say({ bridge: true, sheet: true, wish: true }, { over: true }, /χτίζεται/);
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
  const count = l => [l].flat(9).join(' ').split(/\s+/).length, pairs = l => l.map(([, t]) => t);
  const talks = [LINES.SQUARE, LINES.PIER, LINES.LETTERS, LINES.HANDS.mind, LINES.HANDS.all, LINES.HANDS.passed, LINES.RIBBON('bab'), LINES.LANGUAGE, ...LINES.STATHIS, [LINES.LANTERN, ...LINES.WALK[0].before],
    ...LINES.WALK.map(w => [...w.after('abb'), ...w.ring ?? []]), LINES.LIGHT.call, [LINES.LIGHT.low, ...LINES.LIGHT.gone], [LINES.LIGHT.shines, LINES.LIGHT.two, LINES.LIGHT.comes], pairs(LINES.TOLL.wish), LINES.TOLL.floor, LINES.TOLL.after, pairs(LINES.SHEET.after)];
  for (const t of talks) assert.ok(count(t) <= 45, `${count(t)}: ${t}`);
  const every = []; const walk = o => { if (typeof o === 'string') every.push(o); else if (typeof o === 'function') walk(o('a', 'b')); else if (o && typeof o === 'object') Object.values(o).forEach(walk); };
  walk({ ...LINES });
  for (const t of every) { assert.ok(!/Λάθος/i.test(t), t); assert.ok(count(t) <= 14, `${count(t)}: ${t}`); }
});

test('the machine of the player is one text that only gets newer', () => {
  const mem = {}; keepText(mem, 'toll', 'x'); keepText(mem, 'toll', 'x'); keepText(mem, 'toll', 'y'); assert.deepEqual(mem.toll, { n: 2, text: 'y' });
});
