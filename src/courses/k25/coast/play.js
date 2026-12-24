/* What happens on the coast (docs/places/coast.md, 5 to 9), without a picture: which machines there are, what is to be done now, what
   is wrong with a machine somebody built, and what is remembered. Plain data and arithmetic, so test/coast.test.js reads it in Node.
   index.js makes it happen, lines.js says it.

     TURNSTILE LIGHT TOLLS LANTERNS   { id, names, states: [{ id, name, x, y, loop }], alphabet, start, finals, moves, miss, face, sign }, as they
                  should be. x, y of a state are x, z of the WORLD in metres (from above, as layout() of src/ui/drawing.js wants them), loop: where
                  its loop sits, degrees clockwise from the north. face: where somebody looks who reads it from left to right. miss: the arrows
                  that are not there, [[from, letter]…]. LANTERNS is a list of four, on the road to the bridge
     goal(mem, now) → { text, at }     what to do now, from memory and from what holds now (see there). at: what the sentence names, which
                  index.js finds in the world: ['granny'], or ['floor', id, …] with what floor.where() takes
     check(built) → null | { word, yes, want, path, piece, said, lost }     the tolls against the right machine: the shortest word where the world
                  shows the mistake, the piece that is to blame, what grandma says, and what is missing for game.lost
     keepText(mem, key, text)          a machine of the player as one text with a rising number (src/game/save.js) */
import { accepts, differ } from '../../../theory/automata.js';

/* ---------- The machines ---------- */
const PUSH = 'a', COIN = 'b';

export const TURNSTILE = {
  id: 'turnstile', face: -Math.PI / 2, alphabet: ['a', 'b'], start: 'locked', finals: ['open'], miss: [],
  states: [{ id: 'locked', name: 'Κλειδωμένο', x: -4.2, y: 3.5, loop: 270 }, { id: 'open', name: 'Ξεκλείδωτο', x: -4.2, y: -3.5, loop: 270 }],
  moves: [['locked', 'a', 'locked'], ['locked', 'b', 'open'], ['open', 'a', 'locked'], ['open', 'b', 'open']],
  words: { a: 'σπρώξιμο', b: 'κέρμα' }, sign: { asks: 'Περνάει ο επόμενος;', letters: 'a: σπρώξιμο · b: κέρμα', language: 'Γλώσσα: οι λέξεις από a και b που τελειώνουν σε b' }
};
export const LIGHT = {
  id: 'light', face: -Math.PI / 2, alphabet: ['a', 'b'], start: 'off', finals: ['low', 'high'], miss: [['low', 'a']],
  states: [{ id: 'off', name: 'Σβηστός', x: -58, y: 6.5, loop: 270 }, { id: 'low', name: 'Χαμηλά', x: -58, y: 0, loop: 270 }, { id: 'high', name: 'Δυνατά', x: -58, y: -6.5, loop: 270 }],
  moves: [['off', 'a', 'low'], ['off', 'b', 'off'], ['low', 'a', 'high'], ['low', 'b', 'off'], ['high', 'a', 'high'], ['high', 'b', 'low']],
  words: { a: 'δυνάμωσε', b: 'χαμήλωσε' }, sign: { asks: 'Φέγγει ο φάρος;', letters: 'a: δυνάμωσε · b: χαμήλωσε' }
};
export const TOLLS = {
  id: 'tolls', face: Math.PI, alphabet: ['a', 'b'], start: 'locked', finals: ['locked', 'open'],
  states: [{ id: 'locked', name: 'Κλειδωμένο', x: -3.5, y: -40, loop: 0 }, { id: 'open', name: 'Ξεκλείδωτο', x: 3.5, y: -40, loop: 0 }, { id: 'alarm', name: 'Συναγερμός', x: -3.5, y: -33.5, loop: 270 }],
  moves: [['locked', 'a', 'alarm'], ['locked', 'b', 'open'], ['open', 'a', 'locked'], ['open', 'b', 'open'], ['alarm', 'a', 'alarm'], ['alarm', 'b', 'alarm']],
  miss: [['locked', 'a'], ['locked', 'b'], ['open', 'a'], ['open', 'b'], ['alarm', 'a'], ['alarm', 'b']],
  words: { a: 'σπρώξιμο', b: 'κέρμα' },
  sign: { asks: 'Ήρθε κάθε σπρώξιμο αμέσως μετά από κέρμα;', wish: 'Κάθε σπρώξιμο αμέσως μετά από κέρμα. Αλλιώς συναγερμός, για πάντα.', letters: 'a: σπρώξιμο · b: κέρμα', language: 'κάθε a αμέσως μετά από b' }
};
/* Four street lanterns, each with one other arrow gone. The first is where grandma goes with whoever failed twice at the tolls: what it
   lacks is an arrow that stays where it is, the thing that is hardest to believe. The post stands at x, z; its two discs beside it. */
export const LANTERNS = [[13, -16, 'on', 'a'], [11, -21.5, 'off', 'b'], [9, -27, 'on', 'b'], [7, -32, 'off', 'a']].map(([x, z, from, letter], i) => ({
  id: `lantern-${i}`, face: Math.PI, alphabet: ['a', 'b'], start: 'off', finals: ['on'], miss: [[from, letter]], post: { x: x + 2.4, z }, r: .8,
  states: [{ id: 'off', name: 'Σβηστό', x: x - 1.6, y: z, loop: 0 }, { id: 'on', name: 'Αναμμένο', x: x + 1.6, y: z, loop: 0 }],
  moves: [['off', 'a', 'on'], ['off', 'b', 'off'], ['on', 'a', 'on'], ['on', 'b', 'off']],
  words: { a: 'άναψε', b: 'σβήσε' }, sign: { asks: 'Φέγγει το φανάρι;', letters: 'a: άναψε · b: σβήσε' }
}));
export const MACHINES = { turnstile: TURNSTILE, light: LIGHT, tolls: TOLLS };

/* ---------- What is remembered ----------
   met    the talk on the square                     pier   the talk at the pier               hands  0 pushed nothing yet · 1 it did not turn · 2 the coin is in or
   was · 3 he has passed · 4 he is back and the sand is swept away                            rails  { 'locked a': true … } the arrows he has seen
   letters  the plates say a and b                   ribbon  the first word of his own         walked  0 to 6: b, a, ba, one of his own with ΝΑΙ, one with ΟΧΙ, the language
   hung   { abb: true } on the post                  lamp   the lighthouse shines              light toll  { n, text } what he has built there
   wish   Fani has said what she wants               lift   grandma has said that arrows come up again
   bridge  sheet                                     road   { 0: true } lanterns that burn     tries  how often the lever of the tolls was pulled
   helped  grandma has offered the lantern where one arrow is practised, once
   at     { n, text } the last station */
export const WALKS = [{ word: 'b' }, { word: 'a' }, { word: 'ba' }, { free: true, yes: true }, { free: true, yes: false, long: 3 }];
export const keepText = (mem, key, text) => { if (mem[key]?.text !== text) mem[key] = { n: (mem[key]?.n ?? 0) + 1, text }; };
const count = o => Object.keys(o ?? {}).length;
export const railsSeen = mem => count(mem.rails);

/* ---------- What to do now ---------- */
const name = (m, id) => m.states.find(s => s.id === id).name;
const GENITIVE = { locked: 'του Κλειδωμένου', open: 'του Ξεκλείδωτου', alarm: 'του Συναγερμού' };
const TRY = { a: 'Δοκίμασε: σπρώξε την μπάρα', b: 'Δοκίμασε: ρίξε κέρμα' }, WHERE = { a: ['bar'], b: ['slot'] };

/** Which letter grandma wants to see next at the turnstile, from where the lantern stands. */
export function untried(mem, lamp) {
  const seen = mem.rails ?? {}, here = ['b', 'a'].find(l => !seen[`${lamp} ${l}`]);
  return here ?? (lamp === 'locked' ? 'b' : 'a');   /* everything from here is known: over to the other disc */
}

/** now, all of it as it is at this moment:
      bag       has he got it           area   'turnstile' 'light' 'tolls' null: on or beside which machine he stands       high  still up on the steps
      lamp      where the lantern of the turnstile stands      past   he is beyond the bar   sweeping  she clears the sand away       made   letters on the ribbon so far
      paper     { text, at } what the sheet asks for           help   { lantern, … } the lantern where one arrow is practised
      floor     { reading, held, missing, near, start, finals, blame } of the machine he is at                              over    across the bridge */
export function goal(mem, now) {
  const walked = mem.walked ?? 0;
  if (now.paper) return now.paper;
  if (now.help) return lantern(now);
  if (now.area === 'tolls' && !mem.sheet) return tolls(mem, now);
  if (now.area === 'light' && !mem.lamp) return now.met ? light(now) : { text: 'Μίλα στον Αργύρη, στο τέλος του μόλου', at: ['argyris'] };
  if (mem.sheet) return now.area === 'turnstile' && mem.met && walked < 6 ? turnstile(mem, now) : now.over ? { text: 'Ο Κάμπος χτίζεται ακόμα. Γύρνα στο χωριό', at: null } : { text: 'Πέρνα τη γέφυρα, ή γύρνα στο χωριό', at: ['bridge'] };
  if (mem.bridge) return { text: 'Πάρε το χαρτί από τη Φανή', at: ['fani'] };
  if (mem.lamp) return { text: 'Πήγαινε στα διόδια της γέφυρας', at: ['floor', 'tolls'] };
  if (walked >= 6) return { text: 'Πήγαινε στον φάρο, και μίλα στον Αργύρη', at: ['argyris'] };
  return turnstile(mem, now);
}

function turnstile(mem, now) {
  const { hands = 0, walked = 0 } = mem, r = now.floor?.reading;
  if (!mem.met) return now.high ? { text: 'Κατέβα στην πλατεία: σε περιμένει η γιαγιά', at: ['granny'] } : { text: 'Μίλα στη γιαγιά, έξω από το εργαστήρι της', at: ['granny'] };
  if (!now.bag) return { text: 'Πάρε την τσάντα από τη γιαγιά', at: ['granny'] };
  if (!mem.pier) return { text: 'Ακολούθησε τη γιαγιά ως τον μόλο', at: ['granny'] };
  if (hands < 3 && !now.past) return now.lamp === 'open' ? { text: 'Σπρώξε την μπάρα και πέρνα', at: ['bar'] } : hands < 1 ? { text: 'Σπρώξε την μπάρα, στην είσοδο του μόλου', at: ['bar'] } : { text: 'Ρίξε κέρμα στη σχισμή, δίπλα στην μπάρα', at: ['slot'] };
  if (hands < 4 && now.sweeping) return { text: 'Άκου τη γιαγιά', at: ['granny'] };
  if (hands < 4) return { text: 'Γύρνα στη γιαγιά από το μπλε πορτάκι', at: now.past ? ['gate'] : ['granny'] };
  if (now.past && !(now.made > 2)) return { text: 'Γύρνα από το μπλε πορτάκι, δίπλα στην μπάρα', at: ['gate'] };
  if (railsSeen(mem) < 4) { const l = untried(mem, now.lamp); return { text: TRY[l], at: WHERE[l] }; }
  if (!mem.letters) return { text: 'Μίλα στη γιαγιά, στην είσοδο του μόλου', at: ['granny'] };
  if (!mem.ribbon) return now.made > 2 ? { text: 'Άκου τη γιαγιά', at: ['granny'] } : { text: now.made ? `Σπρώξε ή ρίξε κέρμα, τρεις φορές: ${now.made} από 3` : 'Σπρώξε ή ρίξε κέρμα, τρεις φορές', at: ['bar'] };
  if (walked > 4) return { text: 'Μίλα στη γιαγιά, στην είσοδο του μόλου', at: ['granny'] };
  const { word, yes, long } = WALKS[walked], start = ['floor', 'turnstile', { state: 'locked' }];
  if (word) {
    if (!r?.ready) return { text: walked === 0 ? 'Στάσου στον κύκλο Κλειδωμένο' : walked === 1 ? 'Γύρνα στον κύκλο Κλειδωμένο' : 'Γύρνα στον κύκλο με το >', at: start };
    if (r.over) return { text: 'Άκου τη γιαγιά', at: ['granny'] };
    if (r.pressed) return { text: `Λέξη ${word}: ${r.pressed.from === r.pressed.to ? 'κάνε τον γύρο ως τον κύκλο' : 'μπες στον κύκλο'} ${name(TURNSTILE, r.pressed.to)}`, at: ['floor', 'turnstile', { state: r.pressed.to }] };
    return { text: `Λέξη ${word}: περπάτα το βέλος ${r.letter}`, at: ['floor', 'turnstile', { plate: [r.at, r.letter] }] };
  }
  const made = r?.word ?? '', n = made.length;
  if (r?.over) return { text: 'Άκου τη γιαγιά', at: ['granny'] };
  if (!r?.ready && !n) return { text: 'Πήγαινε στον κύκλο με το >, για καινούργια λέξη', at: start };
  if (yes) return n ? { text: `Λέξη ${short(made)}: συνέχισε, ή πάτα «Τέλος λέξης»`, at: null } : { text: 'Φτιάξε μια λέξη που τελειώνει στον διπλό κύκλο', at: null };
  return { text: n === long ? `Λέξη ${made}: πάτα «Τέλος λέξης»` : n > long ? 'Πάνω από τρία γράμματα: «Σβήσε τη λέξη»' : n ? `Λέξη ${made}: τρία γράμματα, τέλος στο Κλειδωμένο` : 'Τρία γράμματα, και τελείωσε στο Κλειδωμένο', at: null };
}
/** A long word shows its end, because that is what counts here. */
export const short = w => w.length > 8 ? '…' + w.slice(-7) : w;

const HOLD = l => ({ text: `Πήγαινε το βέλος ${l} στον κύκλο του`, at: null });   /* which disc that is, is the question: no arrow gives it away */
const APART = { arrow: (m, [from, l]) => `Σήκωσε το βέλος ${l} ${GENITIVE[from] ?? `από το ${name(m, from)}`}` };

function light({ floor: f }) {
  if (f?.held) return HOLD(f.held.letter);
  if (f?.blame) return { text: 'Σήκωσε το βέλος a από το Χαμηλά', at: ['floor', 'light', { socket: ['low', 'a'] }] };
  if (f?.missing.length) return { text: 'Πιάσε το βέλος a στον κύκλο Χαμηλά', at: ['floor', 'light', { socket: ['low', 'a'] }] };
  return { text: 'Τράβα τον μοχλό «Δυνάμωσε» στον φάρο', at: ['up'] };
}

function tolls(mem, { floor: f, busy }) {
  const at = (...o) => ['floor', 'tolls', ...o];
  if (mem.bridge) return { text: 'Πάρε το χαρτί από τη Φανή', at: ['fani'] };
  if (!mem.wish) return { text: 'Μίλα στη Φανή, στο κουβούκλιο των διοδίων', at: ['fani'] };
  if (busy) return { text: 'Δες τη γιαγιά: δοκιμάζει τα διόδια', at: ['granny'] };
  if (!f) return { text: 'Πήγαινε στα διόδια της γέφυρας', at: at() };
  if (f.held) return HOLD(f.held.letter);
  if (f.blame?.arrow) return { text: APART.arrow(TOLLS, f.blame.arrow), at: at({ socket: f.blame.arrow }) };
  if (f.missing.length) return { text: `Βάλε τα βέλη των διοδίων: ${6 - f.missing.length} από 6`, at: f.near ? at({ socket: f.near }) : at() };
  if (f.blame?.start && f.start === f.blame.start) return { text: `Βγάλε το > από τον κύκλο ${name(TOLLS, f.start)}`, at: at({ state: f.start }) };
  if (!f.start) return { text: 'Βάλε το > εκεί που ξεκινάει ο καθένας', at: null };
  if (f.blame?.final) { const id = f.blame.final; return { text: f.blame.extra ? `Βγάλε τον διπλό κύκλο: ${name(TOLLS, id)}` : `Κάνε διπλό τον κύκλο ${name(TOLLS, id)}`, at: at({ state: id }) }; }
  if (!f.finals.length) return { text: 'Κάνε διπλούς τους κύκλους του ΝΑΙ', at: null };
  return { text: f.finals.length > 1 ? 'Τράβα τον μοχλό της δοκιμής' : 'Κι άλλον διπλό, ή τράβα τον μοχλό της δοκιμής', at: ['lever'] };
}

function lantern({ help, floor: f }) {
  const m = help.machine, [from, l] = m.miss[0];
  if (help.lit) return { text: 'Γύρνα στα διόδια: τα βέλη σου είναι εκεί', at: ['floor', 'tolls'] };
  if (!help.near) return { text: 'Πήγαινε με τη γιαγιά στο πρώτο φανάρι', at: ['floor', m.id] };
  if (f?.held) return HOLD(l);
  const socket = ['floor', m.id, { socket: [from, l] }];
  if (f?.blame) return { text: `Σήκωσε το βέλος ${l} από το ${name(m, from)}`, at: socket };
  if (f?.missing.length) return { text: `Πιάσε το βέλος ${l} στον κύκλο ${name(m, from)}`, at: socket };
  return { text: 'Τράβα τον διακόπτη στο φανάρι', at: ['switch', m.id] };
}

/* ---------- The tolls against the right machine ---------- */
const go = (m, q, l) => m.moves.find(([p, k]) => p === q && k === l)?.[2] ?? null;
/** The discs a word goes through, the first one included. */
export const route = (m, word) => [...word].reduce((p, l) => [...p, go(m, p.at(-1), l)], [m.start]);
/** What a passer-by sees at the end of a word beside the lamps: the bell hangs on the disc Συναγερμός, and the bar turns from Ξεκλείδωτο. */
const seen = (m, word) => { const p = route(m, word); return `${p.at(-1) === 'alarm'} ${word.at(-1) === 'a' && p.at(-2) === 'open'}`; };
const WORDS = ['']; for (let i = 0; WORDS[i].length < 3; i++) WORDS.push(WORDS[i] + 'a', WORDS[i] + 'b');

/** built: { alphabet, states, start, finals, moves } with every arrow, a start and any finals. */
export function check(built) {
  const right = TOLLS, start = built.start !== right.start, bad = right.moves.filter(([p, l, q]) => go(built, p, l) !== q);
  const finals = right.states.map(s => s.id).filter(id => built.finals.includes(id) !== right.finals.includes(id));
  if (!start && !bad.length && !finals.length) return null;
  const M = m => ({ ...m, states: right.states.map(s => s.id), alphabet: right.alphabet });
  /* A machine whose discs play other parts can have the right language. Then the bell or the bar tells on it. */
  const word = differ(M(right), M(built))?.word ?? WORDS.find(w => seen(built, w) !== seen(right, w));
  const path = route(built, word), want = route(right, word), yes = accepts(M(built), word);
  let piece;
  if (start) piece = { start: built.start };
  else {
    const i = [...word].findIndex((l, k) => path[k + 1] !== want[k + 1]);
    piece = i >= 0 ? { arrow: [path[i], word[i]] } : { final: path.at(-1), extra: yes };
  }
  return { word, yes, want: accepts(M(right), word), path, piece, said: says(piece, built, word, yes), lost: lost(piece) };
}

/** What grandma says after playing it: what she did and what anybody could see, in whole sentences. */
function says(piece, built, word, yes) {
  const [from, l] = piece.arrow ?? [], to = piece.arrow && go(built, from, l);
  if (piece.start === 'alarm') return 'Ο συναγερμός χτυπάει πριν κάνω τίποτα.';
  if (piece.start) return word === 'a' ? 'Έσπρωξα χωρίς κέρμα και πέρασα. Ο πρώτος δεν πληρώνει.' : yes ? 'Έσπρωξα χωρίς κέρμα, και άναψε το ΝΑΙ.' : word ? 'Τα έκανα όλα σωστά, και άναψε το ΟΧΙ.' : 'Δεν έκανα τίποτα ακόμα, και ανάβει το ΟΧΙ.';
  if (piece.final) return piece.extra ? 'Χτυπάει συναγερμός, και όμως ανάβει το ΝΑΙ.' : word ? 'Έριξα κέρμα, όπως πρέπει, και άναψε το ΟΧΙ.' : 'Δεν έκανα τίποτα ακόμα, και ανάβει το ΟΧΙ.';
  if (from === 'alarm') return 'Ο συναγερμός χτύπησε και μετά σταμάτησε. Πρέπει να χτυπάει για πάντα.';
  if (from === 'locked' && l === 'a') return yes ? 'Έσπρωξα χωρίς κέρμα, και άναψε το ΝΑΙ.' : 'Έσπρωξα χωρίς κέρμα, και δεν χτύπησε συναγερμός.';
  if (from === 'open' && l === 'a') return to === 'open' ? 'Πλήρωσα ένα κέρμα και πέρασα δύο φορές.' : 'Πλήρωσα, έσπρωξα, και χτύπησε συναγερμός.';
  if (from === 'open') return to === 'alarm' ? 'Έριξα δεύτερο κέρμα, και χτύπησε συναγερμός.' : 'Έριξα δύο κέρματα, έσπρωξα, και χτύπησε συναγερμός.';
  return to === 'alarm' ? 'Έριξα κέρμα, και χτύπησε συναγερμός.' : 'Έριξα κέρμα, και δεν ξεκλείδωσε.';
}

function lost(piece) {
  if (piece.arrow?.[0] === 'alarm') return { skill: 'dfa-design', sign: 'Βάζει βέλος που βγάζει από την παγίδα' };
  if (piece.final === 'locked') return { skill: 'dfa-run', sign: 'Λέει ότι η ε δεν γίνεται ποτέ δεκτή' };
  if (piece.final === 'open') return { skill: 'dfa-design', sign: 'Κάνει τελική μόνο την τελευταία κατάσταση' };
  return { skill: 'dfa-design' };
}
