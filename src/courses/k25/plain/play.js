/* What happens in the plain (docs/places/plain.md, 6), without a picture: which machines there are and where, what is to be done now, what is wrong
   with something the player made, and what is remembered. Plain data and arithmetic, so test/plain.test.js reads it in Node.
   index.js makes it happen, lines.js says it, room.js shows it.

     FLOORS       { mountain, silo2, back, silo }: the four automata on the ground, for createFloor() of land/floor.js, in metres of the world as in
                  coast/play.js. All are read looking north (face π), so x goes to the right on paper too. silo2 lacks its second rings (yours: finals),
                  back lies there as a copy of mountain and its arrows b are to be turned round (yours: start, finals, turn)
     YARD         the five lines behind the platform and SIGNAL, the rails of the signal: { id, text, x, z }: text for regex.parse(), x z the entrance
                  on the left (west). They are read from the platform, looking north, from left to right. The fifth has what the player writes
     STEPS        what is asked on the yard, one after the other: { line, word | loops, free }. mem.yard counts them
     goal(mem, now) → { text, at }     what to do now. at: ['granny' | 'lena' | 'marina' | 'tasos'], ['floor', id, what floor.where() takes],
                  ['rails', id, what rails.where() takes], or the name of a point in room.points
     checkBoard(text)     null: right | { error, at } it cannot be read | { word, yes, said } the shortest word on which it fails
     checkSilo2(finals)   null | { state, extra, word, said }
     checkBack(built)     null | { piece: { arrow | start | final, extra }, word, yes, said }
     RIBBONS  cutOf(word)  pumped(word, i)     the closed box at the silo: the words to choose from, the cut it makes, what comes out
     LAMPS                the lanterns of the road, each with the skill of src/courses/k25/practice that it asks for
     keepText(mem, key, text)          as in coast/play.js */
import { accepts, differ } from '../../../theory/automata.js';
import { opponent, pump } from '../../../theory/pumping.js';
import { parse, print, toNFA } from '../../../theory/regex.js';
export { keepText } from '../coast/play.js';

/* ---------- The machines ---------- */
const AB = ['a', 'b'], N = Math.PI, TRAIN = 'a: βαγόνι με σιτάρι · b: βαγόνι με επιβάτες';
const four = (x, z) => [{ id: 'q0', name: 'q_0', x: x - 4, y: z - 4, loop: 0 }, { id: 'q1', name: 'q_1', x: x + 4, y: z - 4, loop: 0 }, { id: 'q2', name: 'q_2', x: x + 4, y: z + 4, loop: 90 }, { id: 'trap', name: 'Παγίδα', x: x - 4, y: z + 4, loop: 270 }];
const MOVES = [['q0', 'a', 'trap'], ['q0', 'b', 'q1'], ['q1', 'a', 'trap'], ['q1', 'b', 'q2'], ['q2', 'a', 'q2'], ['q2', 'b', 'q2'], ['trap', 'a', 'trap'], ['trap', 'b', 'trap']];
export const FLOORS = {
  mountain: { id: 'mountain', face: N, alphabet: AB, states: four(-58, 18), start: 'q0', finals: ['q2'], moves: MOVES, miss: [], sign: { asks: 'Πάει στο Βουνό;', letters: TRAIN } },
  silo2: { id: 'silo2', face: N, alphabet: AB, states: four(-76, 18), start: 'q0', finals: ['q0', 'q1', 'trap'], moves: MOVES, miss: [], sign: { asks: 'Πάει στο σιλό;', letters: TRAIN, language: 'Συμπλήρωμα της L. Στην εξέταση γράφεται L̅' } },
  /* as it should be in the end. TURN: the arrows as they lie there in the beginning, the ones that have to be turned round */
  back: { id: 'back', face: N, alphabet: AB, states: four(-58, 37), start: 'q2', finals: ['q0'], moves: [['q1', 'b', 'q0'], ['q2', 'b', 'q1'], ['q2', 'a', 'q2'], ['q2', 'b', 'q2']], miss: [], sign: { asks: 'Γύρισε από το Βουνό;', letters: TRAIN } },
  silo: { id: 'silo', face: N, alphabet: AB, start: 'q0', finals: ['q0', 'q4'], miss: [],
    states: [{ id: 'q0', name: 'q_0', x: -69, y: -37.5, loop: 0 }, { id: 'q1', name: 'q_1', x: -62, y: -37.5, loop: 0 }, { id: 'q2', name: 'q_2', x: -55, y: -37.5, loop: 90 }, { id: 'trap', name: 'Παγίδα', x: -69, y: -30.5, loop: 270 }, { id: 'q4', name: 'q_4', x: -62, y: -30.5, loop: 180 }, { id: 'q3', name: 'q_3', x: -55, y: -30.5, loop: 90 }],
    moves: [['q0', 'a', 'q1'], ['q0', 'b', 'trap'], ['q1', 'a', 'q2'], ['q1', 'b', 'q4'], ['q2', 'a', 'q2'], ['q2', 'b', 'q3'], ['q3', 'a', 'trap'], ['q3', 'b', 'q4'], ['q4', 'a', 'trap'], ['q4', 'b', 'trap'], ['trap', 'a', 'trap'], ['trap', 'b', 'trap']],
    sign: { asks: 'Πρώτα μπαίνουν όλα τα σακιά, και μετά βγαίνουν. Βγήκαν όσα μπήκαν;', letters: 'a: μπαίνει ένα σακί · b: βγαίνει ένα σακί' } }
};
export const TURN = [['q0', 'b', 'q1'], ['q1', 'b', 'q2']];

export const YARD = [{ id: 'one', text: 'ab', x: 24, z: -2 }, { id: 'two', text: 'a ∪ b', x: 24, z: -7 }, { id: 'three', text: 'a*', x: 24, z: -11.6 }, { id: 'four', text: '(b ∪ ba)*', x: 24, z: -18.6 }, { id: 'five', text: '', x: 24, z: -25.9 }];
export const SIGNAL = { id: 'signal', text: '(ab)*', x: 4, z: 8.6 };
/** line: which of YARD. free: he makes a train of his own. loops: how many rounds it has to have. word: this one, no other. yes: does it come out? */
export const STEPS = [
  { line: 0, free: true }, { line: 1, free: true }, { line: 2, free: true, loops: 0 }, { line: 2, free: true, loops: 2 },
  { line: 3, word: 'bba', yes: true }, { line: 3, word: 'bab', yes: true }, { line: 3, word: '', yes: true }, { line: 3, word: 'ab', yes: false }
];
export const ε = w => w || 'ε';

/* ---------- What is remembered ----------
   met   grandma at the station      yard  0 to 8, STEPS        lena marina tasos   how far the talk with them is: numbers
   signal   the loop lies            wish  Lena has said what she wants on the board     board { n, text } the expression     sent  the board is right     tries
   sheets { lena, marina, tasos }    drafts { … } of a sheet that was put away
   passed   bba walked on the first floor     silo2 { n, text } finals     complement  the second floor is right
   back { n, text }   the third floor         rewalk  abb walked there      switch  the third floor is right
   sacks 0 to 4: aabb, aaabb, the pigeons, six letters          pumped 0 to 3: xyz, xyyz, xz      crate  i + 1 of the box, when it is beaten     proof  the blackboard
   gone   he has gone by train        at { n, text } the last station        looked { … } what was read by the way */
export const has = { anbn: w => /^a*b*$/.test(w) && w.split('a').length === w.split('b').length };

/* ---------- The board: no word contains ab ---------- */
const NO_AB = { alphabet: AB, states: ['b', 'a', 'x'], start: 'b', finals: ['b', 'a'], moves: [['b', 'b', 'b'], ['b', 'a', 'a'], ['a', 'a', 'a'], ['a', 'b', 'x'], ['x', 'a', 'x'], ['x', 'b', 'x']] };
export function checkBoard(text) {
  let tree;
  try { tree = parse(text, AB); } catch (e) { return { error: e.message, at: e.at ?? null }; }
  const d = differ(NO_AB, toNFA(tree, AB));
  if (!d) return null;
  const w = d.word, said = d.b ? ['Εδώ οι επιβάτες είναι πίσω από το σιτάρι. Έπρεπε να βγει ΟΧΙ.']
    : !w ? ['Το άδειο τρένο επιτρέπεται.', 'Η έκφρασή σου ζητάει τουλάχιστον ένα βαγόνι.']
    : /^a+$/.test(w) ? [w === 'a' ? 'Ένα βαγόνι σιτάρι μόνο του επιτρέπεται. Έπρεπε να βγει ΝΑΙ.' : `Το τρένο ${w} έχει μόνο σιτάρι, άρα επιτρέπεται. Έπρεπε να βγει ΝΑΙ.`]
    : /^b+$/.test(w) ? [w === 'b' ? 'Ένα επιβατικό βαγόνι μόνο του επιτρέπεται. Έπρεπε να βγει ΝΑΙ.' : `Το τρένο ${w} έχει μόνο επιβάτες, άρα επιτρέπεται. Έπρεπε να βγει ΝΑΙ.`]
    : w === 'ba' ? ['Αυτό το τρένο επιτρέπεται.', 'Η έκφρασή σου δεν δίνει ένα b και μετά ένα a.'] : [`Το τρένο ${w} επιτρέπεται, γιατί δεν περιέχει το ab.`, 'Η έκφρασή σου δεν το δίνει. Έπρεπε να βγει ΝΑΙ.'];
  return { word: w, yes: d.b, said };
}
/** The answer as the sheet prints it, and whether it is the one that the sentences below it speak of. */
export const boardText = mem => { try { return print(parse(mem.board?.text || 'b*a*', AB)); } catch { return 'b*a*'; } };

/* ---------- The switch: what does not go to the mountain ---------- */
const SENDS = [['trap', 'a', 'Αυτό το τρένο δεν αρχίζει με δύο επιβατικά. Έπρεπε να πάει στο σιλό.'], ['q1', 'b', 'Αυτό έχει μόνο ένα επιβατικό. Έπρεπε να πάει στο σιλό.'], ['q2', 'bb', 'Αυτό το τρένο πάει στο Βουνό. Το σιλό έπρεπε να πει ΟΧΙ.'], ['q0', '', 'Το άδειο τρένο δεν έχει δύο επιβατικά. Έπρεπε να πάει στο σιλό.']];
export const TRAINS = ['a', 'b', 'bb'];
export function checkSilo2(finals) {
  for (const [state, word, said] of SENDS) if (finals.includes(state) !== FLOORS.silo2.finals.includes(state)) return { state, extra: finals.includes(state), word, said };
  return null;
}

/* ---------- The switch: the train that comes back ---------- */
const lean = m => ({ alphabet: AB, states: ['q0', 'q1', 'q2'], start: m.start, finals: m.finals, moves: m.moves.filter(([p, , q]) => p !== 'trap' && q !== 'trap') });
const BACK = lean(FLOORS.back);
export function checkBack(built) {
  const m = lean(built), lies = ([p, l, q]) => m.moves.some(([a, k, b]) => a === p && k === l && b === q), stuck = TURN.find(t => !lies([t[2], t[1], t[0]]));
  const extra = m.finals.find(f => f !== 'q0'), piece = stuck ? { arrow: stuck } : m.start !== 'q2' ? { start: m.start } : extra ? { final: extra, extra: true } : m.finals.includes('q0') ? null : { final: 'q0', extra: false };
  if (!piece) return null;
  const errs = w => accepts(m, w) !== accepts(BACK, w), like = piece.final === 'q1' ? 'b' : piece.final === 'q2' ? '' : piece.start === 'q1' ? 'b' : 'bb';
  const word = errs(like) ? like : differ(BACK, m)?.word ?? like, yes = accepts(m, word);
  const said = !m.start ? 'Κανένας κύκλος δεν έχει το >. Το αυτόματο δεν ξέρει από πού να αρχίσει.'
    : piece.start === 'q0' && !yes ? 'Από το q_0 δεν φεύγει κανένα βέλος. Η λέξη δεν μπορεί να ξεκινήσει εκεί.'
    : yes && word === 'b' ? 'Αυτό έχει μόνο ένα επιβατικό. Δεν ήταν στο Βουνό, και λέει ΝΑΙ.' : yes && !word ? 'Αυτό το τρένο δεν έχει βαγόνια. Δεν ήταν στο Βουνό, και λέει ΝΑΙ.'
    : yes ? 'Αυτό το τρένο δεν ήταν στο Βουνό, και το αυτόματο λέει ΝΑΙ.' : 'Αυτό το τρένο γύρισε από το Βουνό, και το αυτόματο λέει ΟΧΙ.';
  return { piece, word, yes, said };
}

/* ---------- The silo ---------- */
export const RIBBONS = ['aabb', 'a'.repeat(8) + 'b'.repeat(8), 'ab'.repeat(8)], SIZE = 8;
/** The cut that the box makes in the long ribbon: somewhere in the a, as whoever knows the game would cut. */
export const cutOf = word => { const { x, y, z } = opponent(has.anbn, word, SIZE) ?? { x: '', y: '', z: word }; return { x, y, z }; };
export const pumped = (word, i) => pump(cutOf(word), i);
export const PUMP = { cut: { x: 'aa', y: 'a', z: 'bb' }, words: ['aaabb', 'aaaabb', 'aabb'] };

/* ---------- The fourteen lanterns of the road: P.lanterns of room.js, in this order. later: who will show it, until mem has that ---------- */
const lena = m => (m.yard ?? 0) > 3, tasos = m => (m.pumped ?? 0) > 2;
export const LAMPS = [
  { skill: 'regex-match', later: ['lena', lena] }, { skill: 'star', later: ['lena', lena] },
  { skill: 'regex-check' }, { skill: 'regex-write' }, { skill: 'regex-write', level: 2 }, { skill: 'exam-regular-answer', level: 3, red: true },
  { skill: 'dfa-complement', level: 3 }, { skill: 'automaton-join' }, { skill: 'concat-languages' }, { skill: 'subset-construction' },
  { skill: 'pumping-choose-word', later: ['tasos', tasos] }, { skill: 'looks-like-counting', level: 2, red: true, later: ['tasos', tasos] },
  { skill: 'closure-way-back', red: true, later: ['tasos', tasos] }, { skill: 'finite-memory-enough', red: true, later: ['tasos', tasos] }
];

/** Painted on the ground beside each lantern, in lines. The two of the platform have none. */
export const ROADSIDE = ['', '', 'Βρες το λάθος\nσε μια έκφραση', 'Γράψε\nκανονική έκφραση', 'Γράψε κανονική\nέκφραση, ξανά', 'Θέμα 1α,\nόπως στην εξέταση', 'Συμπλήρωμα\nμιας γλώσσας', 'Ένωση δύο\nαυτομάτων', 'Παράθεση\nδύο γλωσσών', 'Φτιάξε\nντετερμινιστικό\nαυτόματο', 'Θεώρημα\nΆντλησης', 'Είναι κανονική\nή όχι;', 'Θέμα 1β,\nόπως στην εξέταση', 'Φτάνουν λίγες\nκαταστάσεις;'];

/* ---------- What to do now ---------- */
const at = (id, o) => ['floor', id, o], line = (id, o) => ['rails', id, o], T = (text, where = null) => ({ text, at: where });

/** now, as it is at this moment:
      riding    he sits in the train
      area      'station' 'road' 'switch' 'silo' null       paper   what the sheet asks for, { text, at }        busy   what is being shown, a sentence, or null
      walk      of the rails or the floor where a word is walked: null or { ready, letter, over, at, pressed, wrong, lost, word }
                lost: his own lantern has gone out and he has to go to another one, { state }      wrong: another branch has to be tried
      cart      he has the cart        laid   the loop of the signal lies somewhere       held   he has the end of the loop
      bad       the signal, the board or a floor failed, what checkX said       writing  the panel with the signs is open      text  what stands there
      turned    how many arrows of the third floor lie the other way round, next: the one to turn now      start finals   of the floor where he stands       marks  how many letters he has walked, of six
      crating   the panel of the box is open      picked   he has chosen a good ribbon there */
export function goal(mem, now) {
  if (now.paper) return now.paper;
  if (now.busy) return T(now.busy);
  if (now.riding) return T('Κοίτα γύρω: το τρένο σε πάει στο Βουνό');
  const S = mem.sheets ?? {};
  if (now.area === 'switch' && !S.marina) return junction(mem, now);
  if (now.area === 'silo' && !S.tasos) return silo(mem, now);
  if (now.area === 'station' && !S.lena) return station(mem, now);
  if (S.tasos) return T(mem.gone ? 'Το τρένο πηγαινοέρχεται: ανέβα όποτε θες' : 'Ανέβα στο τρένο για το Βουνό', ['train']);
  if (S.marina) return T('Πήγαινε στο σιλό, ή ανέβα στο τρένο', ['tasos']);
  if (S.lena || now.area === 'road') return T('Ακολούθησε τις ράγες ως το σταματημένο τρένο', ['marina']);
  return station(mem, now);
}

const SAYS = ['πρώτη', 'δεύτερη', 'τρίτη', 'τέταρτη'];
function station(mem, now) {
  const yard = mem.yard ?? 0, S = mem.sheets ?? {};
  if (!mem.met) return T('Πήγαινε στον σταθμό: εκεί είναι η γιαγιά', ['granny']);
  if (now.writing || mem.wish && !mem.sent) return board(mem, now);
  if (mem.sent && !S.lena) return T('Πάρε το χαρτί από τη Λένα', ['lena']);
  if (!mem.lena) return T('Μίλα στη Λένα, στην αποβάθρα', ['lena']);
  if (yard < STEPS.length) return yarding(yard, now);
  if (mem.lena < 2) return T('Μίλα στη Λένα, στο κόκκινο σήμα', ['lena']);
  if (!mem.signal) {
    if (now.held) return T('Πήγαινε την άκρη εκεί που θα κλείσει ο γύρος');
    if (now.bad) return T('Σήκωσε τον γύρο από την υποδοχή του', line('signal', { socket: true }));
    return now.laid ? T('Τράβα τον μοχλό της δοκιμής', ['signalLever']) : T('Βάλε τον γύρο που λείπει, στην υποδοχή με το ?', line('signal', { socket: true }));
  }
  return T('Μίλα στη Λένα, στον πίνακα αναχωρήσεων', ['lena']);
}
function yarding(i, { walk: w, cart }) {
  const s = STEPS[i], id = YARD[s.line].id;
  if (w?.over) return T('Άκου τη γιαγιά', ['granny']);
  if (!cart) return T(s.word != null ? `Φτιάξε τη λέξη ${ε(s.word)} στην τέταρτη γραμμή` : s.loops === 0 ? 'Πέρνα την τρίτη γραμμή χωρίς να κάνεις γύρο' : s.loops === 2 ? 'Πέρνα την ξανά και κάνε τον γύρο δύο φορές' : i ? `Πέρνα τη ${SAYS[s.line]} γραμμή με το βαγονέτο` : 'Πιάσε το βαγονέτο, στην αρχή της γραμμής', line(id, { start: true }));
  if (w?.wrong) return T('Γύρνα πίσω και δοκίμασε το άλλο κλαδί', line(id, { fork: true }));
  if (s.word != null) return T(w?.letter ? `Λέξη ${ε(s.word)}: πάτα την πλάκα ${w.letter}` : `Λέξη ${ε(s.word)}: πήγαινε ως την άκρη`, w?.letter ? null : line(id, { end: true }));
  if (s.loops === 0) return T('Προσπέρνα τον γύρο, ως την άκρη της γραμμής', line(id, { end: true }));
  if (s.loops === 2) { const n = w?.word?.length ?? 0; return n < 2 ? T(`Κάνε τον γύρο: ${n} από 2`, line(id, { plate: 'a' })) : T(n > 2 ? 'Βγες στην άκρη. Μετά ξαναδοκίμασε με δύο γύρους' : 'Βγες στην άκρη της γραμμής', line(id, { end: true })); }
  return T(s.line === 1 ? 'Διάλεξε ένα κλαδί και πέρνα ως την άκρη' : 'Προχώρα ως την άκρη: το βαγονέτο σε ακολουθεί', line(id, { end: true }));
}
function board(mem, { writing, text, bad }) {
  if (!mem.wish) return T('Μίλα στη Λένα, στον πίνακα αναχωρήσεων', ['lena']);
  if (bad?.error) return T(bad.error, ['desk']);
  if (bad) return T(`Άλλαξε την έκφραση: κάνει λάθος στη λέξη ${ε(bad.word)}`, ['desk']);
  if (!text) return T('Γράψε στον πίνακα ποια τρένα φεύγουν', ['desk']);
  return T(writing ? 'Συνέχισε, ή τράβα τον μοχλό της δοκιμής' : 'Τράβα τον μοχλό της δοκιμής', ['boardLever']);
}

function walking(id, word, { walk: w }) {
  if (!w?.ready) return T(`Στάσου στον κύκλο με το >, για τη λέξη ${word}`, at(id, { state: FLOORS[id].start }));
  if (w.over) return T('Άκου τη γιαγιά', ['granny']);
  if (w.lost) return T('Το φανάρι σου έσβησε. Πήγαινε σε αυτό που ανάβει', at(id, { state: w.lost }));
  if (w.pressed) return T(`Λέξη ${word}: προχώρα ως την άκρη του βέλους`, at(id, { state: w.pressed.to }));
  return T(`Λέξη ${word}: περπάτα ένα βέλος ${w.letter}`, w.plate ? at(id, { plate: w.plate }) : null);
}
function junction(mem, now) {
  const m = mem.marina ?? 0;
  if (!m) return T('Μίλα στη Μαρίνα, στο φυλάκιο της αλλαγής', ['marina']);
  if (mem.switch) return T('Πάρε το χαρτί από τη Μαρίνα', ['marina']);
  if (!mem.passed) return walking('mountain', 'bba', now);
  if (!mem.complement) {
    if (now.bad?.state) return T(now.bad.extra ? `Βγάλε τον διπλό κύκλο από ${THE[now.bad.state]}` : `Κάνε διπλό ${THE[now.bad.state]}`, at('silo2', { state: now.bad.state }));
    return now.finals?.length ? T('Κι άλλον διπλό, ή τράβα τον μοχλό της δοκιμής', ['switchLever']) : T('Βάλε διπλούς κύκλους στο δεύτερο δάπεδο', at('silo2'));
  }
  if (m < 2) return T('Μίλα στη Μαρίνα, στο τρίτο δάπεδο', ['marina']);
  const p = now.bad?.piece;
  if (p?.arrow || now.turned < 2) return T(p?.arrow ? 'Αυτό το βέλος δεν γύρισε. Γύρνα το ανάποδα, πάνω στο b του' : `Γύρνα δύο βέλη ανάποδα, πάνω στο b τους (${now.turned} από 2)`, at('back', { plate: p?.arrow ?? now.next }));
  if (now.start !== 'q2') return T('Βάλε το > εκεί που ήταν ο διπλός κύκλος', at('back', { state: 'q2' }));
  if (p?.final) return T(p.extra ? `Βγάλε τον διπλό κύκλο από ${THE[p.final]}` : `Κάνε διπλό ${THE[p.final]}`, at('back', { state: p.final }));
  if (!now.finals?.includes('q0')) return T('Κάνε διπλό τον κύκλο που είχε το >', at('back', { state: 'q0' }));
  if (!mem.rewalk) return walking('back', 'abb', now);
  return T('Τράβα τον μοχλό της δοκιμής', ['switchLever']);
}
const THE = { q0: 'το q_0', q1: 'το q_1', q2: 'το q_2', trap: 'την Παγίδα' };

function silo(mem, now) {
  const sacks = mem.sacks ?? 0, pumps = mem.pumped ?? 0;
  if (!mem.tasos) return T('Μίλα στον Τάσο, στο σιλό', ['tasos']);
  if (mem.proof) return T('Πάρε το χαρτί από τον Τάσο', ['tasos']);
  if (mem.crate) return T('Γέμισε τα κενά στον μαυροπίνακα του σιλό', ['blackboard']);
  if (now.crating) return now.picked ? T('Διάλεξε πόσες φορές γίνεται ο γύρος') : T('Διάλεξε λέξη για το αυτόματο του κιβωτίου', ['crate']);
  if (sacks < 2) return walking('silo', sacks ? 'aaabb' : 'aabb', now);
  if (sacks < 3) return T('Κοίτα τον περιστερώνα δίπλα στο σιλό', ['dovecote']);
  if (sacks < 4) { const n = now.marks ?? 0; return !now.walk?.ready && !n ? T('Στάσου στον κύκλο με το >', at('silo', { state: 'q0' })) : now.walk?.over ? T('Άκου τη γιαγιά', ['granny']) : T(`Περπάτα έξι γράμματα, όποια θέλεις: ${n} από 6`); }
  if (pumps < 3) { const g = walking('silo', PUMP.words[pumps], now); return now.walk?.ready ? g : T(['Περπάτα ξανά την aaabb, από το >', 'Περπάτα την aaaabb: ο γύρος γίνεται δύο φορές', 'Περπάτα την aabb: χωρίς τον γύρο'][pumps], g.at); }
  if (mem.tasos < 2) return T('Μίλα στον Τάσο, στο κλειστό κιβώτιο', ['tasos']);
  return T('Διάλεξε λέξη για το αυτόματο του κιβωτίου', ['crate']);
}
