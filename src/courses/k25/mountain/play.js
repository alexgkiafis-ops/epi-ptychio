/* What happens on the mountain (docs/places/mountain.md, 2), without a picture: which machines and slabs there are, what is to be done now, what is
   wrong with rules that somebody laid or wrote, and what is remembered. Plain data and arithmetic, so test/mountain.test.js reads it in Node.
   index.js makes it happen, lines.js says it, room.js shows it.

     HOIST CARGO DOOR   the three machines on the ground, for createStacker() (HOIST, CARGO) and createMany() (DOOR), in metres of the world. All are read
                  looking north (face π), the > on the left. room.floors moves them if it has other places: settle(machine, floor)
     YARD SHAFTS LIFT   what createSlab() wants besides the place: { grammar, lines, spare, yours, letters, vars, has, alphabet }
     WALKS        the three words at the hoist     MADE   the three words of the yard     TRIALS   the three words of the cable car
     goal(mem, now) → { text, at }     what to do now. at: [name] of a person or of a point in room.points, ['floor', id, what where() takes],
                  ['slab', id, what slab.where() takes], ['lantern', i]
     check(grammar, slab) → null | { kind, word, sign, said, blame }     the rules against the language of SHAFTS or LIFT
                  kind   'extra' they make a word that is wrong · 'missing' one is not made · 'dead' a μη τερματικό that never ends, or has no rule (sign)
                  word   the shortest one, for the lift to play. said: what grandma says, one line after the other. blame: for slab.blame()
     moves(word, letters) → [{ letter, car, by }…]     what a lift does with a word: which car goes, one storey up (1) or down (−1)
     LAMPS        the 21 lanterns, in the order of room.lanterns, each with the skill of src/courses/k25/practice that it asks for
     keepText(mem, key, text)          as in coast/play.js */
import { accepts, isEmpty, parse, words } from '../../../theory/grammar.js';
export { keepText } from '../coast/play.js';

const N = Math.PI, r = text => parse(text).rules;

/* ---------- The machines ---------- */
export const HOIST = {
  id: 'hoist', face: N, alphabet: ['a', 'b'], stack: ['a'], start: 'q_0', finals: ['q_0', 'q_1'], states: [{ id: 'q_0', name: 'Κατεβαίνει', x: 41, y: 20, loop: 180 }, { id: 'q_1', name: 'Ανεβαίνει', x: 47, y: 20, loop: 180 }],
  moves: [['q_0', 'a', '', 'q_0', 'a'], ['q_0', 'b', 'a', 'q_1', ''], ['q_1', 'b', 'a', 'q_1', '']], pile: { x: 50.5, z: 18 },
  sign: ['Γύρισε πάνω;', 'a: κάτω · b: πάνω'], language: 'L = {a^nb^n | n ≥ 0}'
};
export const CARGO = {
  id: 'cargo', face: N, alphabet: ['a', 'b'], stack: ['b'], start: 'q_0', finals: ['q_0', 'q_1'], states: [{ id: 'q_0', name: 'q_0', x: -64.5, y: -7, loop: 0 }, { id: 'q_1', name: 'q_1', x: -58, y: -7, loop: 0 }],
  moves: [['q_0', 'b', '', 'q_0', 'b'], ['q_0', 'a', 'b', 'q_1', ''], ['q_1', 'a', 'b', 'q_1', '']], pile: { x: -68.5, z: -7 }, sign: ['Είναι σωστό το φορτίο;', 'S → bSa | ε']
};
export const DOOR = {
  id: 'door', face: N, alphabet: ['a', 'b'], start: 'q0', finals: ['q3'], miss: [], states: [0, 1, 2, 3].map(i => ({ id: `q${i}`, name: `q_${i}`, x: -73.5 + 6.5 * i, y: 6, loop: 0 })),
  moves: [['q0', 'a', 'q0'], ['q0', 'b', 'q0'], ['q0', 'a', 'q1'], ['q1', 'a', 'q2'], ['q1', 'b', 'q2'], ['q2', 'a', 'q3'], ['q2', 'b', 'q3']], sign: ['Έκλεισε η πόρτα;', '(a ∪ b)*a(a ∪ b)(a ∪ b)']
};
/** The machine at the place that the land keeps free for it. The discs of the land may be listed in any order: from west to east they are ours. */
export function settle(m, floor) {
  if (!floor?.discs) return m;
  const at = [...floor.discs].sort((a, b) => a[0] - b[0]);
  return { ...m, states: m.states.map((s, i) => ({ ...s, x: at[i]?.[0] ?? s.x, y: at[i]?.[1] ?? s.y })), pile: m.pile && { ...m.pile, ...floor.pile } };
}
export const WALKS = [{ word: 'aabb', yes: true }, { word: 'aab', yes: false }, { word: 'abb', yes: false }];
export const MADE = ['aabb', 'ab', 'aaabbb'];
export const TRIALS = ['bbbaaa', 'bbaa', 'bbaaa'];
export const RIBBON = 'aaabbb';

/* ---------- The slabs ---------- */
const run = (w, ch) => { let i = 0; const n = [...ch].map(c => { const a = i; while (w[i] === c) i++; return i - a; }); return i === w.length ? n : null; };
export const YARD = { grammar: { start: 'S', rules: r('S → aSb | ε') }, lines: 2, alphabet: ['a', 'b'], has: w => { const n = run(w, 'ab'); return !!n && n[0] === n[1]; } };
export const SHAFTS = {
  id: 'shafts', grammar: { start: 'S', rules: [['S', ['X', 'Y']], ['X', ['a', 'X', 'b']], ['X', []], ['Y', ['c', 'Y', 'd']]] }, lines: 5, spare: [['Y', ['c']], ['Y', ['c', 'd']], ['Y', []], ['Y', ['X']]],
  alphabet: ['a', 'b', 'c', 'd'], letters: { a: ['left', -1], b: ['left', 1], c: ['right', -1], d: ['right', 1] }, plays: 'abcd',
  has: w => { const n = run(w, 'abcd'); return !!n && n[0] === n[1] && n[2] === n[3]; },
  sign: ['Γύρισαν πάνω και οι δύο;', 'αριστερή: a κάτω, b πάνω', 'δεξιά: c κάτω, d πάνω'], language: 'L = {a^nb^nc^md^m | n, m ≥ 0}'
};
export const LIFT = {
  id: 'lift', grammar: { start: 'S', rules: [] }, lines: 6, yours: true, vars: ['S', 'X', 'Y'], alphabet: ['a', 'b', 'c'], letters: { a: ['big', -1], b: ['big', 1], c: ['big', -1] }, plays: 'abbbcc',
  has: w => { const n = run(w, 'abc'); return !!n && n[1] === n[0] + n[2]; },
  sign: ['Γύρισε στην', 'κόκκινη γραμμή;', 'a: κάτω', 'b: πάνω', 'c: πάλι κάτω'], language: 'L = {a^ib^jc^k | j = i + k}'
};
export const moves = (word, letters) => [...word].map(l => ({ letter: l, car: letters[l][0], by: letters[l][1] }));

/* ---------- Is it right? ---------- */
const MAX = 9, short = (a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0);
const RIGHT = {};
/** Every word of the language itself, up to MAX letters. */
function all(slab) {
  if (RIGHT[slab.id]) return RIGHT[slab.id];
  const right = slab === LIFT ? { start: 'S', rules: r('S → XY\nX → aXb | ε\nY → bYc | ε') } : { ...slab.grammar, rules: [...slab.grammar.rules, ['Y', []]] };
  return RIGHT[slab.id] = words(right, MAX, { alphabet: slab.alphabet });
}
export function check(g, slab) {
  const made = isEmpty(g) ? [] : words(g, MAX, { limit: 20000, alphabet: slab.alphabet }), extra = made.filter(w => !slab.has(w)).sort(short)[0];
  const missing = extra === undefined ? all(slab).filter(w => !accepts(g, w)).sort((a, b) => !a - !b || short(a, b))[0] : undefined;
  if (extra === undefined && missing === undefined) return null;
  /* A μη τερματικό that never ends explains more than any word does. First X and Y, because S is only dead through them. */
  const met = new Set([g.start]); for (const a of met) for (const [b, body] of g.rules) if (a === b) for (const s of body) if (/[A-Z]/.test(s)) met.add(s);
  for (const sign of ['X', 'Y', 'S']) if (met.has(sign) && isEmpty({ ...g, start: sign })) {
    const bare = !g.rules.some(([a]) => a === sign), blame = bare ? g.rules.findIndex(([, body]) => body.includes(sign)) : sign;
    return { kind: 'dead', word: null, sign, blame: blame === -1 ? 'all' : blame, said: bare ? [`Το ${sign} δεν έχει κανέναν κανόνα, άρα καμία λέξη δεν τελειώνει.`, `Γράψε έναν κανόνα που αρχίζει με ${sign} →.`] : [`Το ${sign} δεν φεύγει ποτέ, άρα δεν βγαίνει καμία λέξη.`, 'Χρειάζεται και έναν κανόνα που δεν το ξαναγράφει.'] };
  }
  const kind = extra === undefined ? 'missing' : 'extra', word = extra ?? missing;
  return { kind, word, sign: null, blame: 'all', said: slab === SHAFTS ? saysShafts(word, kind) : saysLift(word, kind) };
}
/** Several rules may bring the same word: what is said comes from the word alone, never from the rule. */
function saysShafts(w, kind) {
  if (kind === 'missing') return [`Η ${w || 'ε'} είναι σωστή, αλλά οι κανόνες σου δεν τη φτιάχνουν.`, 'Το Y φτιάχνει πάντα τουλάχιστον ένα c και ένα d.'];
  const n = c => [...w].filter(l => l === c).length, made = `Οι κανόνες σου φτιάχνουν τη λέξη ${w}.`;
  if (n('c') > n('d')) return [made, 'Η δεξιά καμπίνα δεν ξανανέβηκε ως πάνω.'];
  if (/b.*a/.test(w)) return [made, 'Η αριστερή καμπίνα κινήθηκε δύο φορές.'];
  return [made, 'Δεν γύρισαν πάνω και οι δύο καμπίνες με τη σειρά τους.'];
}
const FLOORS = ['', 'έναν όροφο', 'δύο ορόφους', 'τρεις ορόφους', 'τέσσερις ορόφους', 'πέντε ορόφους', 'έξι ορόφους', 'εφτά ορόφους', 'οχτώ ορόφους', 'εννιά ορόφους'];
export function saysLift(w, kind) {
  if (kind === 'missing') return w ? [`Η ${w} γυρίζει στη γραμμή, αλλά οι κανόνες σου δεν τη φτιάχνουν.`] : ['Αν το ασανσέρ δεν κουνηθεί καθόλου, είναι ήδη στη γραμμή.', 'Άρα λείπει η λέξη ε.'];
  const made = `Οι κανόνες σου φτιάχνουν την ${w}.`, n = c => [...w].filter(l => l === c).length;
  if (/[bc].*a/.test(w)) return [made, 'Τα a πρέπει να είναι στην αρχή.'];
  if (/c.*b/.test(w)) return [made, /b.*c/.test(w) ? 'Μετά το c δεν επιτρέπεται άλλο b.' : 'Τα c πρέπει να είναι μετά τα b.'];
  const down = n('a') + n('c'), up = n('b');
  return [made, down && up ? `Κατέβηκε ${FLOORS[down]} και ανέβηκε ${FLOORS[up]}.` : down ? `Κατέβηκε ${FLOORS[down]} και δεν ανέβηκε καθόλου.` : `Ανέβηκε ${FLOORS[up]} και δεν κατέβηκε καθόλου.`];
}

/* ---------- What is remembered ----------
   seen   the pictures of the arrival        met   grandma at the station
   rode   0 to 2: nothing · he has gone down two storeys · he is up again and the gate opened           drawn  the dust is gone and she has said what it is
   walked 0 to 3: aabb, aab, abb             lang   the language on the board
   despo  the stonemason has said what she does     made   0 to 3, the words of the yard     gave   the ribbon went through the hoist
   shafts { n, text } the rule he laid       tried  how he found out that Y never ends     out   Stavros is out
   mitsos has said what the lift must do     asked  grandma has said what is missing at the slab     helped  how one begins     lift { n, text } his rules     pulled  how often he tried them      up   the great lift works
   sheetA sheetB  { n, kept, done } the two sheets
   deck   Mitsos has said when the cabin goes     trials 0 to 3     both   the switch is right     crossed   he has gone up with it
   road   { 7: true } the lanterns that burn      turns  { 7: 2 } how often each has asked         shown { grammars: true } books grandma has seen        at { n, text } the last station */

/* ---------- The lanterns ----------
   say: which line of L.LAMP.first is told before it asks. after: what has to be known, its line in L.LAMP.later. more: it asks this too, when it burns */
const yard = m => (m.made ?? 0) > 2, stacks = m => (m.walked ?? 0) > 2;
export const LAMPS = [
  { skill: 'derive-word', after: ['yard', yard], more: 'grammar-step-count' }, { skill: 'grammar-outside-in', after: ['yard', yard] }, { skill: 'grammar-outside-in', level: 2, after: ['yard', yard], more: 'palindrome-ties-ends' }, { skill: 'grammar-equal-lengths', say: 'hash', after: ['yard', yard] },
  { skill: 'parse-tree', say: 'tree', after: ['yard', yard] }, { skill: 'language-of-grammar', level: 2, after: ['yard', yard] }, { skill: 'regular-grammar', say: 'regular', after: ['yard', yard] },
  { skill: 'grammar-side-by-side' }, { skill: 'grammar-split-sum' }, { skill: 'grammar-either-or', say: 'or' }, { skill: 'grammar-at-most', more: 'grammar-one-bad-pair' }, { skill: 'grammar-either-or', level: 2, say: 'or', red: true }, { skill: 'equal-counts', red: true, more: 'shuffled-letters' },
  { skill: 'write-stack-machine', say: 'back', after: ['stack', stacks], red: true, more: 'deterministic-stack' }, { skill: 'one-stack-enough', after: ['stack', stacks] }, { skill: 'cf-closure' }, { skill: 'cf-not-closed', say: 'cut' },
  { skill: 'which-class', more: 'context-free-witness' }, { skill: 'grammar-all-but', red: true }, { skill: 'uvxyz-game', say: 'uvxyz', more: 'uvxyz-write-proof' }, { skill: 'one-letter-cf-regular', more: 'uvxyz-same-letter' }
];
/** After two lost trials: the lanterns that practise exactly this, the first that is still dark. */
export const HELP = { shafts: [5, 1], lift: [7, 8, 9] };

/* ---------- What to do now ---------- */
const T = (text, ...at) => ({ text, at: at.length ? at : null });

/** now, as it is at this moment:
      area     'station' 'hoist' 'yard' 'road' 'shafts' 'terrace' 'lift' 'deck' 'upper'        paper   what the sheet asks for, { text, at }       busy   what is being shown, a sentence
      depth    how many storeys the hoist is down      sweeping   she is telling what the drawing is     walk   the reading of the hoist: { ready, over, pressed, word, i, at, next }
      form word open   of the bench where he is: its text ('aSb'), the word if it is ready, whether he is choosing a rule
      held     the rule in his beak      laid   the empty line of the shafts has one      bad   what check() said of the rules that lie there, null after a change
      dead     the Y has been used twice and never ended       rules  how many he has written      writing  the panel with the signs is open       help   { lamp } or null */
export function goal(mem, now) {
  const { area } = now;
  if (now.paper) return now.paper;
  if (now.busy) return T(now.busy);
  if (now.help) return T(area === 'deck' || area === 'upper' ? 'Κατέβα στο φανάρι που δείχνει το βέλος' : 'Άναψε το φανάρι, και γύρνα στην πλάκα', 'lantern', now.help.lamp);
  if (area === 'upper') return upper(mem);
  if (area === 'deck') return deck(mem);
  if (area === 'lift' && !(mem.up && mem.sheetA?.done)) return lift(mem, now);
  if (area === 'shafts' && !mem.out) return shafts(mem, now);
  if (area === 'yard' && mem.met && (mem.made ?? 0) < 3) return stone(mem, now);
  if (!mem.met) return area === 'terrace' ? T('Πήγαινε στο μεγάλο ασανσέρ, στην άκρη', 'liftLever') : T('Μίλα στη γιαγιά, στην αποβάθρα', 'granny');
  if (area === 'terrace' || area === 'lift') return lift(mem, now);
  if ((mem.walked ?? 0) < 3 || !mem.lang) return hoist(mem, now);
  if ((mem.made ?? 0) < 3) return stone(mem, now);
  if (!mem.gave) return T('Δώσε την κορδέλα στο ασανσέρ του πηγαδιού', 'floor', 'hoist', { pile: true });
  if (!mem.out) return T('Πήγαινε στο διπλό ασανσέρ, στο τέλος του δρόμου', 'stavros');
  return mem.crossed ? T('Προχώρα στο Οροπέδιο, ή γύρνα στο Βουνό') : T('Ανέβα στο πλάτωμα, από τις σκάλες ή το ασανσέρ', 'stairsTop');
}

function hoist(mem, now) {
  const { rode = 0, walked = 0 } = mem, w = now.walk;
  if (!rode) return now.area === 'hoist' ? T(now.depth ? 'Τράβα ξανά τον μοχλό «Κάτω»' : 'Τράβα τον μοχλό «Κάτω» δύο φορές', 'hoistDown') : T('Ακολούθησε τη γιαγιά ως το πηγάδι', 'hoist');
  if (rode < 2) return T(now.depth ? 'Τράβα «Πάνω» ώσπου να ανοίξει η πόρτα' : 'Τράβα τον μοχλό «Κάτω»', now.depth ? 'hoistUp' : 'hoistDown');
  if (now.depth) return T('Τράβα «Πάνω» ώσπου να ανοίξει η πόρτα', 'hoistUp');
  if (!mem.drawn) return now.sweeping ? T('Άκου τη γιαγιά', 'granny') : T('Μίλα στη γιαγιά, δίπλα στο ασανσέρ', 'granny');
  if (walked > 2) return T('Μίλα στη γιαγιά, δίπλα στο ασανσέρ', 'granny');
  const { word } = WALKS[walked];
  if (!w?.ready) return T(`Λέξη ${word}: στάσου στον κύκλο με το >`, 'floor', 'hoist', { state: 'q_0' });
  if (w.over || w.next === null) return T('Άκου τη γιαγιά', 'granny');
  if (w.pressed) return T(w.pressed.from === w.pressed.to ? `Λέξη ${word}: κάνε τον γύρο ως τον κύκλο` : `Λέξη ${word}: μπες στον κύκλο Ανεβαίνει`, 'floor', 'hoist', { state: w.pressed.to });
  return T(`Λέξη ${word}: περπάτα το βέλος που διαβάζει ${word[w.i]}`, 'floor', 'hoist', { arrow: w.next });
}
/** At a bench: what the form says is to be done. */
function stone(mem, now) {
  const word = MADE[mem.made ?? 0], at = ['slab', 'yard', now.form?.includes('S') ? { stone: now.form.indexOf('S') } : 'bench'];
  if (now.area !== 'yard') return T('Πήγαινε στη Δέσπω, δίπλα στον σταθμό', 'despo');
  if (!mem.despo) return T('Μίλα στη Δέσπω, που σκαλίζει τις πινακίδες', 'despo');
  if (now.word !== null && now.word !== undefined) return now.word === word ? T('Άκου τη γιαγιά', 'granny') : T('Πάρε πίσω ένα βήμα, ή ξανά από το S', 'slab', 'yard', 'bench');
  if (mem.made) return T(`Φτιάξε τη λέξη ${word}`, ...at);
  if (now.open) return T(now.form === 'aaSbb' ? 'Διάλεξε τον κανόνα S → ε' : 'Διάλεξε τον κανόνα S → aSb', ...at);
  return T(now.form === 'aaSbb' ? 'Στο S διάλεξε τον κανόνα S → ε' : now.form === 'aSb' ? 'Στο S διάλεξε πάλι τον κανόνα S → aSb' : 'Στο S διάλεξε τον κανόνα S → aSb', ...at);
}
function shafts(mem, now) {
  if (now.held) return T('Βάλε τον κανόνα στην άδεια γραμμή της πλάκας', 'slab', 'shafts', 'slab');
  if (now.laid) return now.bad ? T('Σήκωσε τον κανόνα σου και δοκίμασε άλλον', 'slab', 'shafts', 'slab') : T('Τράβα τον μοχλό της δοκιμής', 'shaftsLever');
  if (mem.tried || now.bad) return T('Πάρε έναν κανόνα από τον σωρό, στην πλάκα', 'slab', 'shafts', 'heap');
  if (now.form && now.form !== 'S') return T('Συνέχισε τη λέξη: διάλεξε κανόνα σε κεφαλαίο', 'slab', 'shafts', 'bench');
  return T('Φτιάξε μια λέξη στον πάγκο: ξεκίνα από το S', 'slab', 'shafts', { stone: 0 });
}
function lift(mem, now) {
  if (now.area !== 'lift') return T(mem.up ? 'Ανέβα με το μεγάλο ασανσέρ, στην άκρη' : 'Πήγαινε στο μεγάλο ασανσέρ, στην άκρη', mem.up ? 'liftDoor' : 'mitsos');
  if (mem.up) return mem.sheetA?.done ? T('Ανέβα με το μεγάλο ασανσέρ', 'liftDoor') : T('Πάρε το χαρτί από την Ελευθερία', 'eleftheria');
  if (!mem.mitsos) return T('Μίλα στον Μήτσο, στο μεγάλο ασανσέρ', 'mitsos');
  if (now.writing) return T('Διάλεξε σύμβολα για τον κανόνα, μετά «Έτοιμο»');
  if (now.bad) return T('Άλλαξε έναν κανόνα και ξαναδοκίμασε', 'slab', 'lift', 'slab');
  if (!now.rules) return mem.asked ? T('Γράψε κανόνα, ή ρώτα τη γιαγιά πώς αρχίζεις', 'slab', 'lift', 'slab') : T('Πήγαινε στην πλάκα του ασανσέρ', 'slab', 'lift', 'slab');
  if (now.rules < 3) return T('Γράψε κι άλλον κανόνα, ή τράβα τον μοχλό', 'slab', 'lift', 'slab');
  return T('Τράβα τον μοχλό της δοκιμής', 'liftLever');
}
function deck(mem) {
  const n = mem.trials ?? 0;
  if (mem.both) return T('Μπες στην καμπίνα του τελεφερίκ', 'cabin');
  if (!mem.deck) return T('Μίλα στον Μήτσο, στην εξέδρα', 'mitsos');
  if (n < 3) return T(n ? `Τράβα ξανά τον μοχλό της δοκιμής: ${n} από 3` : 'Τράβα τον μοχλό της δοκιμής', 'deckLever');
  return T('Γύρνα τον διακόπτη της καμπίνας', 'switch');
}
function upper(mem) {
  if (!mem.sheetA?.done) return T('Πάρε το χαρτί από την Ελευθερία', 'eleftheria');
  if (!mem.sheetB?.done) return T('Πάρε το δεύτερο χαρτί από την Ελευθερία', 'eleftheria');
  return T('Προχώρα στο Οροπέδιο, ή γύρνα στο Βουνό', 'west');
}
