/* What happens in the village after the tolls, without a picture (docs/places/village.md): the three machines, what is said about every machine that can
   be built out of up to three circles and about the named mistakes, the equations, the two sheets, a goal for every state, and how long people talk. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync } from 'node:fs';
import * as PLAY from '../src/courses/k25/coast/village-play.js';
import * as LINES from '../src/courses/k25/coast/village-lines.js';
import { SEP19_1A, TRUTH_4A } from '../src/courses/k25/coast/village-sheets.js';
import { skill } from '../src/courses/k25/skills/index.js';
import { accepts, differ, minimize, problems } from '../src/theory/automata.js';
import { count, reverse, upTo } from '../src/theory/words.js';
import { plain } from '../src/ui/maths.js';
import { sheetProblems } from '../src/ui/marking.js';

const { BOAT, EQUATIONS, PAPER, RELAY, SAYS, STATES, checkBoat, checkRelay, examples, goal, judge, lostPaper, nextLever, phase, step, tryWord } = PLAY;
const AB = ['a', 'b'], W10 = upTo(AB, 10), W6 = upTo(AB, 6), subsets = l => l.reduce((s, q) => s.flatMap(x => [x, [...x, q]]), [[]]);
const M = (moves, start, finals) => { const m = moves.split(' ').map(x => x.split('.')); return { alphabet: AB, states: [...new Set(m.flatMap(x => [x[0], x[2]]))], start, finals, moves: m }; };
/** Every way to lay the arrows of these circles. */
function* machines(set) { const k = set.length, n = k ** (2 * k); for (let code = 0; code < n; code++) { let c = code; const moves = []; for (const p of set) for (const l of AB) { moves.push([p, l, set[c % k]]); c = Math.floor(c / k); } yield moves; } }

test('the three machines are whole, as small as they can be, and decide what the sign says', () => {
  const has = { boat: w => count(w, 'a') % 2 === 1 && count(w, 'b') % 2 === 1, relay: w => w.endsWith('ab'), paper: w => !/aa|bb/.test(w) };
  for (const m of [BOAT, RELAY, PAPER]) {
    assert.deepEqual(problems(m.right), [], m.id); assert.equal(minimize(m.right).states.length, m.right.states.length, m.id); assert.equal(m.places.length, 6);
    for (const w of W10) assert.equal(accepts(m.right, w), has[m.id](w), `${m.id} ${w}`);
  }
  for (const m of [RELAY]) for (const w of W6) { let p = m.right.start; for (const l of w) p = m.right.moves.find(x => x[0] === p && x[1] === l)[2]; assert.ok(SAYS[p].holds(w), w); }
});

test('the boat: levers go through all eight arrows, and every wrong mark is shown in two letters', () => {
  const ids = Object.keys(STATES);
  let lit = 'tied-off', built = { ...BOAT.right, moves: [] }, n = 0;
  for (let next; (next = nextLever(built, lit)); n++) { const to = step(lit, next.letter); if (!built.moves.some(m => m[0] === lit && m[1] === next.letter)) built = { ...built, moves: [...built.moves, [lit, next.letter, to]] }; lit = to; assert.ok(n < 20); }
  assert.equal(built.moves.length, 8);
  for (const start of ids) for (const finals of subsets(ids)) {
    const m = { ...BOAT.right, start, finals }, c = checkBoat(m, id => id);
    assert.equal(!c, start === 'tied-off' && finals.join() === 'free-on');
    if (!c) continue;
    assert.ok(c.word.length < 3); const said = LINES.wrongBoat(c, STATES[c.at].name).join(' ');
    if (c.kind === 'final') { assert.equal(accepts(m, c.word), /ΝΑΙ\./.test(said) && !/ΟΧΙ/.test(said) || /άναψε το ΝΑΙ|είπε ΝΑΙ/.test(said), said); assert.notEqual(accepts(m, c.word), accepts(BOAT.right, c.word)); }
  }
});

test('the telegraph: whatever is built, the check is right about the language, and what is said about a word is true', () => {
  let n = 0, right = 0;
  for (const set of subsets(Object.keys(SAYS)).filter(s => s.length && s.length < 4)) for (const moves of machines(set)) for (const start of set) {
    const m = { alphabet: AB, states: set, start, finals: ['ab'].filter(id => set.includes(id)), moves }, c = checkRelay(m); n++;
    if (!c) { right++; assert.equal(differ(m, RELAY.right), null); continue; }
    if (c.kind === 'says') { assert.ok(!SAYS[c.at].holds(c.word)); assert.ok(c.word.length < 6, c.word); }
    const r = LINES.wrongRelay(c); assert.ok(r.stathis.length);
  }
  assert.ok(n > 10000); assert.equal(right, 1);
  for (const w of W6.slice(1)) for (const id in SAYS) if (!SAYS[id].holds(w)) {
    const t = PLAY.truth(w, id), end = /^τελειώνει σε (\w+)$/.exec(t);
    if (end) assert.ok(w.endsWith(end[1]), `${w} ${t}`); else assert.ok(id !== 'none' && id !== 'a' && id !== 'ab', `${w} ${id} ${t}`);
  }
});

test('the telegraph: the mistakes of the table', () => {
  const at = m => { const c = checkRelay(m), r = c && LINES.wrongRelay(c); return c && [c.word, r.stathis.join(' '), r.key ?? null]; };
  assert.deepEqual(at(M('none.a.a none.b.none a.a.a a.b.ab ab.a.none ab.b.none', 'none', ['ab'])), ['aba', 'Η aba έφτασε στον κύκλο «Δεν τελειώνει ούτε σε a ούτε σε ab». Όμως τελειώνει σε a.', 'back']);
  assert.deepEqual(at(M('none.a.a none.b.none a.a.a a.b.ab ab.a.a ab.b.ab', 'none', ['ab'])), ['abb', 'Η abb έφτασε στον κύκλο «Τελειώνει σε ab». Όμως τελειώνει σε bb.', 'stay']);
  assert.deepEqual(at(M('none.a.two none.b.two two.a.a two.b.none a.a.a a.b.ab ab.a.a ab.b.none', 'none', ['ab'])), ['a', 'Η a έφτασε στον κύκλο «Έχει δύο γράμματα». Όμως έχει ένα.', 'count']);
  assert.deepEqual(at(M('none.a.a none.b.none a.a.a a.b.had had.a.had had.b.had', 'none', ['had'])), ['aba', 'Η aba δεν τελειώνει σε ab, και άναψε το ΝΑΙ.', 'had']);
  assert.deepEqual(at(M('none.a.a none.b.none a.a.a a.b.ab ab.a.a ab.b.none', 'a', ['ab'])), ['', 'Το > είναι στον κύκλο «Τελειώνει σε a». Όμως δεν έχω στείλει κανένα γράμμα ακόμα.', null]);
  assert.deepEqual(at(M('none.a.a none.b.none a.a.a a.b.ab ab.a.a ab.b.none', 'none', [])), ['ab', 'Η ab τελειώνει σε ab, και άναψε το ΟΧΙ.', null]);
  const four = M('empty.a.a empty.b.none none.a.a none.b.none a.a.a a.b.ab ab.a.a ab.b.none', 'empty', ['ab']); assert.equal(checkRelay(four), null); assert.deepEqual(PLAY.twins(four).map(s => s.sort()), [['empty', 'none']]);
  assert.equal(checkRelay(M('none.a.a none.b.none a.a.a a.b.had had.a.a had.b.none', 'none', ['had'])), null);
});

const P = (moves, finals) => M(moves, '0', finals), GOOD = '0.a.1 0.b.2 1.a.3 1.b.2 2.a.1 2.b.3 3.a.3 3.b.3';
test('the sheet: whatever is built, the reader agrees with the theory, and both words are played where they show it', () => {
  let n = 0, ok = 0;
  for (const set of [['0'], ['0', '1'], ['0', '1', '2']]) for (const moves of machines(set)) for (const finals of subsets(set)) {
    const m = { alphabet: AB, states: set, start: '0', finals, moves }, j = judge(m); n++;
    assert.equal(j.ok, !differ(m, PAPER.right)); if (j.ok) { ok++; continue; }
    if (j.kind === 'two') { assert.notEqual(j.want[0], j.want[1]); assert.equal(accepts(m, j.u + j.z), accepts(m, j.v + j.z)); assert.ok(j.z.length < 2 && j.v.length < 5); } else assert.notEqual(accepts(m, j.word), accepts(PAPER.right, j.word));
    const l = lostPaper(j, m); assert.ok(skill(l.skill)); if (l.sign) assert.ok(skill(l.skill).traps.some(t => t.sign === l.sign), l.sign);
  }
  assert.ok(n > 5000); assert.equal(ok, 0);   /* with fewer than four circles it cannot be done */
  assert.ok(judge(P(GOOD, ['0', '1', '2'])).ok); assert.deepEqual(examples(P(GOOD, [])), { 0: '', 1: 'a', 2: 'b', 3: 'aa' });
});
test('the sheet: the mistakes of the table', () => {
  const said = m => { const j = judge(m); return LINES.wrongPaper(j, id => `q_${id}`).lines.join(' '); }, sign = m => lostPaper(judge(m), m).sign;
  const two = P('0.a.0 0.b.1 1.a.0 1.b.1', ['0', '1']);
  assert.equal(said(two), 'Η ε και η a φτάνουν και οι δύο στον q_0. Αν έρθει ένα a ακόμα, γίνονται a και aa. Η a πρέπει να πάρει ΝΑΙ και η aa ΟΧΙ. Από τον ίδιο κύκλο παίρνουν την ίδια απάντηση.'); assert.match(sign(two), /μία κατάσταση «a»/);
  assert.match(said(P('0.a.1 0.b.2 1.a.1 1.b.2 2.a.1 2.b.2', ['0', '1', '2'])), /^Η a και η aa φτάνουν και οι δύο στον q_1\. Η a πρέπει να πάρει ΝΑΙ και η aa ΟΧΙ/);
  const out = P('0.a.1 0.b.2 1.a.3 1.b.2 2.a.1 2.b.3 3.a.1 3.b.3', ['0', '1', '2']); assert.match(said(out), /^Η a και η aaa φτάνουν και οι δύο στον q_1/);
  assert.equal(said(P(GOOD, ['0', '1', '2', '3'])), 'Η aa φτάνει στον q_3. Πρέπει να πάρει ΟΧΙ, αλλά ο q_3 είναι διπλός.'); assert.match(said(P(GOOD, ['1', '2'])), /^Η ε φτάνει στον q_0\. Πρέπει να πάρει ΝΑΙ/); assert.match(sign(P(GOOD, ['1', '2'])), /η ε δεν γίνεται/);
  const five = judge(P('0.a.1 0.b.2 1.a.3 1.b.2 2.a.1 2.b.4 3.a.3 3.b.3 4.a.4 4.b.4', ['0', '1', '2'])); assert.ok(five.ok); assert.deepEqual(five.same, [['3', '4']]); assert.equal(five.means['3'], 'q3');
});

test('the equations: what is found is a solution, the families that are named are solutions, and the first difference is where it is said', () => {
  for (const w of W6) for (const [id, f] of [['w', w => w + 'ba' === 'ab' + w], ['u', u => reverse(u) + 'ab' === 'ba' + u]]) { const r = tryWord(id, w); assert.equal(r.right, f(w), w); if (!r.right) { assert.notEqual(r.top[r.at], r.low[r.at]); assert.equal(r.top.slice(0, r.at), r.low.slice(0, r.at)); assert.ok(PLAY.ORDER[r.at]); } }
  for (const w of W10) { assert.equal(w + 'ba' === 'ab' + w, /^a(ba)*$/.test(w), w); if (/^a*b$/.test(w)) assert.equal(reverse(w) + 'ab', 'ba' + w); }
  assert.ok(tryWord('w', 'a', ['a']).again); assert.deepEqual(LINES.heard('w', 'b', tryWord('w', 'b'), 0), ['Με w = b βγαίνει bba και abb. Διαφέρουν στο πρώτο γράμμα.']);
  for (const id in EQUATIONS) for (const h of [EQUATIONS[id].hint[0]]) assert.ok(tryWord(id, h).right);
});
test('the sheet with Σωστό and Λάθος holds what it promises, and so do the pieces of the other', () => {
  assert.deepEqual(sheetProblems(TRUTH_4A), []);
  const ids = SEP19_1A.formula.map(f => f[0]); for (const s of SEP19_1A.steps) for (const id of s.show) assert.ok(ids.includes(id)); for (const id of ids) assert.ok(SEP19_1A.steps.some(s => s.show.includes(id)), id);
});

test('there is always a goal, it is short, and every step of the way has its own', () => {
  const texts = [], say = (mem, now, text) => { const g = goal(mem, { area: null, name: id => SAYS[id]?.text ?? id, ...now }); assert.ok(g?.text && plain(g.text).length <= 50, `${g?.text} ${plain(g?.text ?? '').length}`); assert.match(g.text, text); texts.push(g.text); return g; };
  const s = { sheet: true }, b = { ...s, back: true, lamp: true }, F = o => ({ discs: 0, held: null, missing: [], near: null, start: null, finals: [], blame: null, ...o }), on = { area: 'boat' };
  say(s, {}, /Μίλα στη γιαγιά/); say({ ...s, back: true }, {}, /φάρο/); say(b, {}, /Ακολούθησε/); say(b, on, /ΣΚΟΙΝΙ/); say({ ...b, pulls: { a: true } }, on, /ΜΗΧΑΝΗ/); say({ ...b, pulls: { a: 1, b: 1 } }, on, /γιαγιά/);
  const w = { ...b, pulls: { a: 1, b: 1 }, swept: true }, R = BOAT.right, half = { ...R, moves: R.moves.slice(0, 2) };
  say(w, { ...on, floor: F(), state: 'tied-off' }, /Βάλε έναν κύκλο/); for (const state in STATES) say(w, { ...on, floor: F({ discs: 1 }), state }, /^Βάλε κύκλο για το «/);
  say(w, { ...on, floor: F({ discs: 2 }), lit: 'tied-off', built: half }, /υπόλοιπα/); say(w, { ...on, floor: F({ discs: 2 }), lit: 'free-off', built: half }, /^Δοκίμασε/);
  const all = { ...on, lit: 'tied-off', built: R }; say(w, { ...all, floor: F({ discs: 4 }) }, /Βάλε το >/); say(w, { ...all, floor: F({ discs: 4, start: 'x' }) }, /διπλό/); say(w, { ...all, floor: F({ discs: 4, start: 'x', finals: ['y'] }) }, /έτοιμο/); say(w, { ...all, floor: F({ discs: 4, start: 'x', blame: { start: 'x' } }) }, /Βγάλε το >/);
  for (const q in STATES) say(w, { ...all, name: () => STATES[q].name, floor: F({ discs: 4, start: 'x', finals: [q], blame: { final: q, extra: true } }) }, /Βγάλε τον διπλό/);
  const r = { ...b, sails: true }, here = { area: 'bench' };
  say(r, {}, /Στάθη/); say({ ...r, wish2: true }, {}, /εργαστήρι/); assert.equal(phase({ sheet: true, wish2: true }), 'relay');
  for (const [m, area, id] of [[{ ...r, wish2: true }, here, 'relay'], [{ ...r, wish2: true, wire: true, read: true }, { ...here, paper: 'draw' }, 'paper']]) {
    say(m, { ...area, floor: F() }, /Βάλε κύκλους/);
    for (const q of Object.keys(SAYS)) for (const l of AB) { const name = id === 'paper' ? () => 'q_5' : undefined, now = f => ({ ...area, ...name && { name }, floor: F({ discs: 5, start: q, ...f }) }); say(m, now({ held: { from: q, letter: l } }), /Πήγαινε το βέλος/); say(m, now({ missing: [[q, l]], near: [q, l] }), /9 από 10/); say(m, now({ blame: { arrow: [q, l] } }), /^Σήκωσε/); say(m, now({ blame: { start: q } }), /^Βγάλε το >/); for (const extra of [true, false]) say(m, now({ blame: { final: q, extra } }), /διπλό/); say(m, now({ blame: { pull: q } }), /^Βγάλε τον κύκλο/); }
    say(m, { ...area, floor: F({ discs: 3 }) }, />|αρχική/); say(m, { ...area, floor: F({ discs: 3, start: 'a' }) }, /ΝΑΙ|τελική/); say(m, { ...area, floor: F({ discs: 3, start: 'a', finals: ['a'] }) }, /δοκιμής|Έτοιμο/);
  }
  const t = { ...r, wish2: true, wire: true }; say(t, {}, /χαρτί/); say({ ...t, read: true }, {}, /Γύρνα/); say(t, { paper: 'read' }, /Διάβασε/); say(t, { paper: 'said' }, /Δίπλωσε/);
  const o = { ...t, sheet2: true }, office = { area: 'office' }; say(o, {}, /Στάθη/); say(o, office, /λέξη b/); say({ ...o, eq: { y: true } }, office, /ανάποδα/);
  for (const [eq, x] of [[{}, /μια w/], [{ w: ['a'] }, /άλλη μία w/], [{ w: ['a', 'aba'] }, /μια u/], [{ w: ['a', 'aba'], u: ['b'] }, /άλλη μία u/], [{ w: ['a', 'aba'], u: ['b', 'ab'] }, /χαρτί/]]) say({ ...o, eq: { y: 1, turned: 1, ...eq } }, office, x);
  say({ ...o, ribbons: true }, {}, /γέφυρα/); for (const x of texts) { assert.ok(!/δίσκ/i.test(x), x); assert.equal((x.match(/«/g) ?? []).length, (x.match(/»/g) ?? []).length, x); }
});

test('people say one thing in a line, not too much before he may do something, and call things by their everyday names', () => {
  const words = t => plain(t).split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length, blocks = [], walk = x => { if (typeof x === 'string') blocks.push([x]); else if (Array.isArray(x)) x.every(y => typeof y === 'string') ? blocks.push(x) : x.forEach(walk); else if (x && typeof x === 'object') Object.values(x).forEach(walk); };
  for (const k of ['BACK', 'LOOKS', 'BOAT', 'RELAY', 'PAPER', 'RIBBONS', 'END', 'BOOK', 'LAMP']) walk(k === 'PAPER' ? { ...LINES[k], means: null } : LINES[k]);
  for (const c of [{ kind: 'start', at: 'free-on' }, ...Object.keys(STATES).map(state => ({ kind: 'final', state, at: state, extra: state !== 'free-on' }))]) blocks.push(LINES.wrongBoat(c, STATES[c.at].name));
  for (const id of ['w', 'u']) for (const w of upTo(AB, 5)) for (const n of [0, 1]) blocks.push(LINES.heard(id, w, tryWord(id, w), n));
  const asks = [...Object.keys(SAYS).flatMap(id => AB.map(l => LINES.RELAY.asks(id, l))), LINES.PAPER.asks('q_2', 'ab', 'a'), LINES.PAPER.asks('q_2', undefined, 'a')];   /* these stand in the panel */
  blocks.push(...asks.map(a => [a]), LINES.PAPER.spare('q_3', 'q_4', true), LINES.BOAT.early('a', false));
  for (const b of blocks) { for (const l of b) assert.ok(words(l) <= (asks.includes(l) ? 16 : 14), `${words(l)}: ${l}`); assert.ok(b.reduce((n, l) => n + words(l), 0) <= 45, `${b.reduce((n, l) => n + words(l), 0)}: ${b.join(' / ')}`); }
  for (const l of blocks.flat()) { assert.ok(!/δίσκ|τουρνικ|κάβο|δέστρα|μουράγ|Λάθος!/i.test(l), l); assert.ok(!/[;.!»:]$/.test(l) === false, l); }
});
