/* What happens in the village after the tolls (docs/places/village.md), without a picture: the three machines, what is wrong with one that somebody
   built out of circles he chose himself, the equations of the telegraph office, and what is to be done now. Plain data and arithmetic, so
   test/village.test.js reads it in Node. village.js makes it happen, village-lines.js says it.

     AT                        where everything of the village stands, in metres of the world. Whoever moves the room moves it here, and only here
     BOAT RELAY PAPER          { id, face, r, places: [{ id, x, y, loop }], alphabet, right: the smallest right machine }. x, y of a place are x, z of the world
     STATES                    the four things the boat can be: id → { rope, engine, name }     step(state, letter)   what a lever makes of it
     SAYS                      the six circles of the telegraph: id → { text, holds(word) }
     nextLever(built, lit)     the lever to pull so that all eight arrows get seen → { letter, near }
     checkBoat(built, state)   null | { kind: 'start' | 'final', … }      built is { alphabet, states, start, finals, moves }, state(id) says what a circle stands for
     checkRelay(built)         null | { kind: 'says' | 'start' | 'final', word, at, arrow, extra }   the first word, shortest first, that stands on a circle that is not true of it
     judge(built, right)       { ok: true, same, idle, discs } | { ok: false, kind: 'two', disc, u, v, z, arrows } | { ok: false, kind: 'final', disc, word, extra }
     examples(built)           id → the shortest word that gets there
     tryWord(eq, word, had)    one word put into an equation: { top, low, right, at, again }
     goal(mem, now) → { text, at }   what to do now. mem and now: see there */
import { accepts, differ, minimize } from '../../../theory/automata.js';
import { reverse, upTo } from '../../../theory/words.js';

/* ---------- Where things stand ---------- */
const W = -Math.PI / 2, N = Math.PI;
const grid = (rows, cols, push, up, down) => rows.flatMap((far, i) => cols.map((c, k) => ({ far: far + (k === 1 ? push * (i ? 1 : -1) : 0), side: c, loop: i ? down : up })));
export const AT = {
  /* The berth of FLEET[3] in room.js, and what is done to the boat there. The levers stand on the quay, their backs to the water. */
  berth: { x: -13.6, z: -11.5, yaw: Math.PI / 2 }, ring: { x: -11, z: -12.5 }, plank: { x: -11.3, z: -11.5 }, sign: { x: .5, z: -11.6 }, signs: { x: 21, z: .1 },
  rope: { x: -10.3, y: 1, z: -12.6 }, engine: { x: -10.3, y: 1, z: -9.6 }, trial: { x: 24.7, y: 1, z: -11.2 },
  granny: { boat: { x: -8.9, z: -14.4, yaw: 1.2, y: 1 }, bench: { x: 22.2, z: -10.7, yaw: 0, y: 1 } }, stathis: { x: 17.8, z: -10.7, yaw: 0, y: 1 },
  board: { x: 38.84, z: -3.86 }, keys: { x: 40.45, z: -3.3 }, seat: 37.45, book: { x: 14.8, z: 9.8 },
  /* The way of the boat with the crates, from the berth round to the bridge, and where one gets off at the far end. */
  way: [[-13.6, -11.5], [-20, -15], [-20, -41], [-13, -47.9], [-3.2, -47.9]], far: { x: -2.6, z: -45.3, yaw: 0 }, cable: { boat: { x: -9.4, y: 6, z: -7.6 }, bench: { x: 23.9, y: 6, z: -12.4 } }
};
const AB = ['a', 'b'];
const boat = grid([-6.4, -2], [-8.6, -13, -17.4], .2, 270, 90).map((p, i) => ({ id: `p${i}`, x: p.far, y: p.side, loop: p.loop }));
const bench = grid([-8.2, -3.8], [16.6, 21, 25.4], .2, 0, 180).map((p, i) => ({ id: `p${i}`, x: p.side, y: p.far, loop: p.loop }));

/* ---------- The boat ---------- */
export const STATES = {
  'tied-off': { rope: true, engine: false, name: 'Δεμένη · σβηστή' }, 'free-off': { rope: false, engine: false, name: 'Λυμένη · σβηστή' },
  'tied-on': { rope: true, engine: true, name: 'Δεμένη · αναμμένη' }, 'free-on': { rope: false, engine: true, name: 'Λυμένη · αναμμένη' }
};
export const stateOf = words => Object.keys(STATES).find(k => STATES[k].name === words) ?? null;
export const step = (state, letter) => { const [rope, engine] = state.split('-'); return letter === 'a' ? `${rope === 'tied' ? 'free' : 'tied'}-${engine}` : `${rope}-${engine === 'off' ? 'on' : 'off'}`; };
export const BOAT = {
  id: 'boat', face: W, r: 1.2, alphabet: AB, places: boat, sign: { asks: 'Φεύγει η βάρκα;', letters: 'a: ΣΚΟΙΝΙ · b: ΜΗΧΑΝΗ', language: 'Γλώσσα: περιττό πλήθος a και περιττό πλήθος b' },
  right: { alphabet: AB, states: Object.keys(STATES), start: 'tied-off', finals: ['free-on'], moves: Object.keys(STATES).flatMap(s => AB.map(l => [s, l, step(s, l)])) }
};
const go = (m, p, l) => m.moves.find(x => x[0] === p && x[1] === l)?.[2] ?? null;
/** From the circle where the lantern is: a letter without an arrow there, or the first step towards the nearest circle that lacks one. */
export function nextLever(built, lit) {
  const seen = new Set([lit]), q = [[lit, null]];
  while (q.length) {
    const [p, first] = q.shift(), open = AB.find(l => !go(built, p, l));
    if (open) return first ? { letter: first, near: false } : { letter: open, near: true };
    for (const l of AB) { const t = go(built, p, l); if (!seen.has(t)) { seen.add(t); q.push([t, first ?? l]); } }
  }
  return null;
}
export function checkBoat(built, state) {
  const as = Object.fromEntries(built.states.map(id => [state(id), id]));
  if (state(built.start) !== 'tied-off') return { kind: 'start', at: built.start, word: '' };
  for (const [word, s] of [['', 'tied-off'], ['a', 'free-off'], ['b', 'tied-on'], ['ab', 'free-on']]) {
    const extra = built.finals.includes(as[s]);
    if (extra !== (s === 'free-on')) return { kind: 'final', at: as[s], state: s, word, extra };
  }
  return null;
}

/* ---------- The telegraph: does the word end in ab? ---------- */
export const SAYS = {
  a: { text: 'Τελειώνει σε a', holds: w => w.endsWith('a') }, two: { text: 'Έχει δύο γράμματα', holds: w => w.length === 2 }, ab: { text: 'Τελειώνει σε ab', holds: w => w.endsWith('ab') },
  empty: { text: 'Δεν έχει κανένα γράμμα', holds: w => w === '' }, none: { text: 'Δεν τελειώνει ούτε σε a ούτε σε ab', holds: w => !w.endsWith('a') && !w.endsWith('ab') }, had: { text: 'Έχει κάπου μέσα ab', holds: w => w.includes('ab') }
};
export const RELAY = {
  id: 'relay', face: N, r: 1.2, alphabet: AB, places: bench.map((p, i) => ({ ...p, id: ['a', 'two', 'ab', 'empty', 'none', 'had'][i] })),
  sign: { asks: 'Τελειώνει σε ab;', letters: 'a: παύλα · b: τελεία', words: 'ΝΑΙ: ab, aab · ΟΧΙ: aba, abb' },
  right: { alphabet: AB, states: ['none', 'a', 'ab'], start: 'none', finals: ['ab'], moves: [['none', 'a', 'a'], ['none', 'b', 'none'], ['a', 'a', 'a'], ['a', 'b', 'ab'], ['ab', 'a', 'a'], ['ab', 'b', 'none']] }
};
/** Every word that matters is among these: with n circles a mistake shows by the time each has been met with each thing that can be true. */
const SHORT = upTo(AB, 7);
export function checkRelay(m) {
  const run = w => { let p = m.start, arrow = null; for (const l of w) { arrow = [p, l]; p = go(m, p, l); } return { p, arrow }; };
  for (const w of SHORT) { const { p, arrow } = run(w); if (!SAYS[p].holds(w)) return { kind: w ? 'says' : 'start', word: w, at: p, arrow }; }
  for (const w of SHORT) { const { p } = run(w); if (m.finals.includes(p) !== w.endsWith('ab')) return { kind: 'final', word: w, at: p, extra: m.finals.includes(p) }; }
  return null;
}
/** What is really true of a word, in the words of the circles. */
export const truth = (w, not) => w === '' ? 'δεν έχει κανένα γράμμα' : not === 'two' ? w.length === 1 ? 'έχει ένα' : `έχει ${['', 'ένα', 'δύο', 'τρία', 'τέσσερα', 'πέντε', 'έξι', 'εφτά'][w.length]}` : not === 'empty' ? `έχει ${w.length === 1 ? 'ένα γράμμα' : 'γράμματα'}`
  : not === 'had' ? 'δεν έχει ab πουθενά' : w.endsWith('ab') ? 'τελειώνει σε ab' : w.endsWith('a') ? 'τελειώνει σε a' : `τελειώνει σε ${w.slice(-2)}`;

/* ---------- The sheet: September 2019, 1(α) ---------- */
export const PAPER = {
  id: 'paper', face: N, r: 1.2, alphabet: AB, places: bench,
  right: { alphabet: AB, states: ['q0', 'q1', 'q2', 'q3'], start: 'q0', finals: ['q0', 'q1', 'q2'], moves: [['q0', 'a', 'q1'], ['q0', 'b', 'q2'], ['q1', 'a', 'q3'], ['q1', 'b', 'q2'], ['q2', 'a', 'q1'], ['q2', 'b', 'q3'], ['q3', 'a', 'q3'], ['q3', 'b', 'q3']] }
};
/** Both machines read the same words, the short ones first. A circle that is reached by two words which the right machine keeps apart remembers two
    things as if they were one: z is what may follow and wants another answer after each. arrows: the last of each word, for the picture. */
export function judge(P, R = PAPER.right) {
  const first = new Map([[P.start, { r: R.start, word: '', arrow: null }]]), q = [[P.start, R.start, '']];
  while (q.length) {
    const [p, r, w] = q.shift();
    for (const l of P.alphabet) {
      const p2 = go(P, p, l), r2 = go(R, r, l), was = first.get(p2);
      if (!was) { first.set(p2, { r: r2, word: w + l, arrow: [p, l] }); q.push([p2, r2, w + l]); continue; }
      if (was.r === r2) continue;
      const z = differ({ ...R, start: was.r }, { ...R, start: r2 }).word, u = was.word, v = w + l;
      return { ok: false, kind: 'two', disc: p2, u, v, z, arrows: [was.arrow, [p, l]].filter(Boolean), want: [accepts(R, u + z), accepts(R, v + z)] };
    }
  }
  for (const [p, { r, word }] of first) if (P.finals.includes(p) !== R.finals.includes(r)) return { ok: false, kind: 'final', disc: p, word, extra: P.finals.includes(p) };
  return { ok: true, discs: first.size, same: twins(P), idle: P.states.filter(s => !first.has(s)), means: Object.fromEntries([...first].map(([p, o]) => [p, o.r])) };
}
/** Circles that always give the same answer, whatever comes after: [[id, id…]…]. Only those that a word reaches. */
export const twins = m => { const there = examples(m); return Object.values(minimize(m).sets).map(s => s.filter(q => q in there)).filter(s => s.length > 1); };
export function examples(m) {
  const out = {};
  if (!m.start || !m.states.includes(m.start)) return out;
  const q = [m.start]; out[m.start] = '';
  while (q.length) { const p = q.shift(); for (const l of m.alphabet) { const t = go(m, p, l); if (t && !(t in out)) { out[t] = out[p] + l; q.push(t); } } }
  return out;
}
/** What the mistake is called in the notebook of the player (skills/regular.js). */
export function lostPaper(j, built) {
  if (j.kind === 'final') return j.extra || j.word ? { skill: 'dfa-run' } : { skill: 'dfa-run', sign: 'Λέει ότι η ε δεν γίνεται ποτέ δεκτή, ή κάνει ένα βήμα γι’ αυτήν.' };
  if (/aa|bb/.test(j.u) !== /aa|bb/.test(j.v) && /aa|bb/.test(j.u)) return { skill: 'dfa-design', sign: 'Βάζει βέλος που βγάζει από την παγίδα πίσω στις καλές καταστάσεις.' };
  return built.states.length === 2 ? { skill: 'dfa-design', sign: 'Φτιάχνει μία κατάσταση «a» και μία «b», όποια γλώσσα κι αν του δώσεις.' } : { skill: 'dfa-design' };
}

/* ---------- Ribbons: two sides of an equation ---------- */
export const EQUATIONS = {
  w: { id: 'w', text: 'wba = abw', top: w => [[w, 'w'], ['ba']], low: w => [['ab'], [w, 'w']], hint: ['a', 'ba στο τέλος'], all: /^a(ba)*$/ },
  u: { id: 'u', text: 'u^Rab = bau', top: u => [[reverse(u), 'u^R'], ['ab']], low: u => [['ba'], [u, 'u']], hint: ['b', 'a μπροστά'], all: null }
};
export const MOST = 7;   /* letters somebody can type: more do not fit on the board */
export function tryWord(id, word, had = []) {
  const e = EQUATIONS[id], write = side => side(word).map(p => p[0]).join(''), top = write(e.top), low = write(e.low), at = [...top].findIndex((c, i) => c !== low[i]);
  return { top, low, right: at < 0, at: at < 0 ? null : at, again: at < 0 && had.includes(word) };
}
export const ORDER = ['πρώτο', 'δεύτερο', 'τρίτο', 'τέταρτο', 'πέμπτο', 'έκτο', 'έβδομο', 'όγδοο', 'ένατο'];

/* ---------- The fifteen lanterns (7) ----------
   Which one asks what, by the order of LAMPS in room.js. after: the station that has to be done first. The four of the road are lit by the first arrow
   of coast/play.js before they ask these. */
export const LAMPS = [
  { skills: ['word', 'language'], after: 'tolls' }, { skills: ['empty-word', 'cut-word'], after: 'tolls' }, { skills: ['sigma-star'], after: 'tolls' }, { skills: ['reverse-word'], after: 'ribbons' }, { skills: ['word-equation'], after: 'ribbons' },
  { skills: ['dfa-run', 'dfa-state-meaning'], after: 'tolls' }, { skills: ['dfa-two-things', 'dfa-remainder'], after: 'boat' },
  { skills: ['equation-answer'], after: 'ribbons', hard: true }, { skills: ['hidden-palindrome', 'only-empty-solution'], after: 'ribbons', hard: true },
  { skills: ['dfa-design'], after: 'telegraph' }, { skills: ['dfa-pattern'], after: 'telegraph' }, { skills: ['dfa-count-product'], after: 'telegraph' }, { skills: ['dfa-digits'], after: 'telegraph' }
];

/* ---------- What is remembered, beside what play.js lists ----------
   back    grandma has said that the boat stands still too          pulls    { a, b } levers of the boat pulled by hand     swept   the sand is gone there
   boat    { n, text } the circles of the boat                      sails    the boat goes by itself
   wish2   Stathis has said what is wrong with the telegraph        bench    the sand of the workshop is gone          relay    { n, text }
   wire    the telegraph works         read     the sheet of September has been read once     paper    { n, text }
                                             sheet2   the sheet of September is right
   eq      { y, turned, w: [words], u: [words] } the ribbons        truth    the two Σωστό ή Λάθος are written        ribbons  Stathis has gone to class     bye   grandma has set off for the plain     lights  { i: how often } */
export const open = mem => !!mem.sheet;
export const phase = mem => !open(mem) ? null : mem.ribbons ? 'end' : mem.sheet2 ? 'ribbons' : mem.wire ? 'paper' : mem.sails || mem.wish2 ? 'relay' : 'boat';

/* ---------- What to do now ----------
   now, all of it as it is at this moment:
     area     'boat' 'bench' 'office' null       busy      a trial is running: null or the sentence that says so      listen    somebody is explaining what comes next
     name     id → what a circle is called       floor     { discs, held, missing, near, start, finals, blame, ready } of the machine he works on
     lit      where the lantern of the boat is, a place, or null: what one sees has no circle yet      state  what the boat is
     built    the machine as it lies there       paper     null, 'read', 'draw' or 'said'      typed  what is on the ribbon he is typing      sheet  { text, at } of the sheet with Σωστό και Λάθος */
const G = ['granny'], S = ['stathis'], LEVER = { a: 'ΣΚΟΙΝΙ', b: 'ΜΗΧΑΝΗ' }, pull = l => [l === 'a' ? 'v-rope' : 'v-engine'];
export function goal(mem, now) {
  if (now.sheet) return now.sheet;
  if (now.busy) return { text: now.busy, at: null };
  const p = phase(mem);
  if (p === 'boat' || now.area === 'boat' && mem.back && !mem.sails) return ofBoat(mem, now);
  if (p === 'relay') return ofRelay(mem, now);
  if (p === 'paper') return ofPaper(mem, now);
  if (p === 'ribbons') return ofRibbons(mem, now);
  return { text: 'Πέρνα τη γέφυρα για τον Κάμπο', at: ['bridge'] };
}
const held = f => ({ text: `Πήγαινε το βέλος ${f.held.letter} στον κύκλο του`, at: null });
const place = (id, o) => ['village', id, o];
const cut = (text, most = 50) => text.length > most ? `${text.slice(0, most - 2)}…»` : text;
/** The words of a circle in a sentence that has room for so many letters. */
const quoted = (before, words, most = 50) => cut(`${before}«${words}»`, most);

function ofBoat(mem, now) {
  const f = now.floor;
  if (!mem.back) return { text: 'Μίλα στη γιαγιά, στο εργαστήρι της', at: G };
  if (!mem.lamp) return { text: 'Άναψε πρώτα τον φάρο, στην άκρη του μόλου', at: ['floor', 'light'] };
  if (now.area !== 'boat') return { text: 'Ακολούθησε τη γιαγιά ως τη βάρκα', at: G };
  if (now.listen) return { text: 'Άκου τη γιαγιά', at: G };
  if (!mem.pulls?.a) return { text: 'Τράβα τον μοχλό «ΣΚΟΙΝΙ»', at: pull('a') };
  if (!mem.pulls?.b) return { text: 'Τράβα τον μοχλό «ΜΗΧΑΝΗ»', at: pull('b') };
  if (!mem.swept || !f) return { text: 'Μίλα στη γιαγιά, δίπλα στη βάρκα', at: G };
  if (!now.lit) return { text: f.discs ? `Βάλε κύκλο για το «${STATES[now.state].name}»` : 'Βάλε έναν κύκλο για αυτό που βλέπεις', at: null };
  const next = nextLever(now.built, now.lit);
  if (next) return { text: next.near ? `Δοκίμασε: τράβα «${LEVER[next.letter]}»` : `Τράβα «${LEVER[next.letter]}», να δούμε τα υπόλοιπα`, at: pull(next.letter) };
  if (f.blame?.start) return { text: 'Βγάλε το > από αυτόν τον κύκλο', at: place('boat', { state: f.start }) };
  if (!f.start) return { text: 'Βάλε το > στον κύκλο απ’ όπου ξεκινάει', at: null };
  if (f.blame?.final && f.blame.extra) return { text: `Βγάλε τον διπλό κύκλο: ${now.name(f.blame.final)}`, at: place('boat', { state: f.blame.final }) };
  if (!f.finals.length) return { text: 'Κάνε διπλό τον κύκλο όπου φεύγει', at: null };
  return { text: 'Πες στη γιαγιά ότι είναι έτοιμο', at: G };
}
/** The arrows that lack, and the marks: the same for whatever is built out of circles one chooses. first: the > comes before the arrows. */
function build(f, id, now, { first, asks, start, finals, ready }) {
  const sum = f.discs * 2, n = sum - f.missing.length, near = f.near ? place(id, { socket: f.near }) : null;
  if (f.held) return held(f);
  if (!f.discs) return { text: asks, at: null };
  if (f.blame?.pull) return { text: quoted('Βγάλε τον κύκλο ', now.name(f.blame.pull)), at: place(id, { handle: f.blame.pull }) };
  if (f.blame?.arrow && !f.missing.some(m => m.join() === f.blame.arrow.join())) return { text: quoted(`Σήκωσε το βέλος ${f.blame.arrow[1]}: `, now.name(f.blame.arrow[0])), at: place(id, { socket: f.blame.arrow }) };
  if (f.blame?.start && f.start === f.blame.start) return { text: quoted('Βγάλε το >: ', now.name(f.start)), at: place(id, { state: f.start }) };
  if (f.blame?.text) return { text: f.blame.text, at: f.blame.at ? place(id, f.blame.at) : null };
  if (first && !f.start) return start;
  if (f.missing.length) return { text: f.discs < 6 ? `Βάλε τα βέλη: ${n} από ${sum}, ή βάλε κι άλλον κύκλο` : `Βάλε τα βέλη: ${n} από ${sum}`, at: near };
  if (!f.start) return start;
  if (f.blame?.final) { const q = now.name(f.blame.final), at = place(id, { state: f.blame.final }); return id === 'paper' ? { text: f.blame.extra ? `Βγάλε τον διπλό κύκλο από τον ${q}` : `Κάνε διπλό τον ${q}`, at } : { text: quoted(f.blame.extra ? 'Βγάλε τον διπλό: ' : 'Κάνε διπλό τον κύκλο ', q), at }; }
  if (!f.finals.length) return finals;
  return ready;
}
function ofRelay(mem, now) {
  if (!mem.wish2) return { text: 'Μίλα στον Στάθη, στο τηλεγραφείο', at: S };
  if (now.area !== 'bench' || !now.floor) return { text: 'Πήγαινε στο εργαστήρι της γιαγιάς', at: place('bench') };
  if (now.listen) return { text: 'Άκου τη γιαγιά', at: G };
  return build(now.floor, 'relay', now, {
    asks: 'Βάλε κύκλους: τι πρέπει να θυμάται;', start: { text: 'Βάλε το > εκεί που ξεκινάει κάθε λέξη', at: null }, finals: { text: 'Κάνε διπλό τον κύκλο του ΝΑΙ', at: null }, ready: { text: 'Τράβα τον μοχλό της δοκιμής', at: ['v-trial'] }
  });
}
function ofPaper(mem, now) {
  if (now.paper === 'read') return { text: 'Διάβασε το χαρτί: E για το επόμενο', at: null };
  if (now.paper === 'said') return { text: 'Δίπλωσε το χαρτί: E', at: null };
  if (!mem.read) return { text: 'Πάρε το χαρτί από τον Στάθη', at: S };
  if (now.paper !== 'draw' || !now.floor) return { text: 'Γύρνα στους κύκλους, στο εργαστήρι', at: place('bench') };
  return build(now.floor, 'paper', now, {
    first: true, asks: 'Βάλε κύκλους: τι πρέπει να θυμάσαι;', start: { text: 'Στάσου στην αρχική κατάσταση: E', at: null }, finals: { text: 'Στάσου σε κάθε τελική: E. Μετά «Έτοιμο»', at: null }, ready: { text: 'Δώσε το χαρτί στη γιαγιά: «Έτοιμο»', at: G }
  });
}
function ofRibbons(mem, now) {
  const eq = mem.eq ?? {}, keys = ['v-keys'];
  if (now.area !== 'office') return { text: 'Πήγαινε στον Στάθη, στο τηλεγραφείο', at: S };
  if (now.listen) return { text: 'Άκου τον Στάθη', at: S };
  if (!eq.y) return { text: 'Χτύπα τη λέξη b στον τηλέγραφο', at: keys };
  if (!eq.turned) return { text: 'Γύρνα την κορδέλα ανάποδα', at: ['v-board'] };
  for (const id of ['w', 'u']) { const n = eq[id]?.length ?? 0; if (n < 2) return { text: n ? `Βρες άλλη μία ${id}` : `Χτύπα μια ${id} που κάνει ίδιες τις δύο κορδέλες`, at: keys }; }
  return { text: mem.truth ? 'Μίλα στον Στάθη' : 'Γράψε την απάντηση στο χαρτί', at: mem.truth ? S : ['v-board'] };
}
