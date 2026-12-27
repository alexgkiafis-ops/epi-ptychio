/* Every word of the duel. Mathematics as in src/ui/maths.js. What depends on the round is a function, and counts for itself: test/duel.test.js holds what is said against what is so.
   LINES go into the talk box and wait for E. CALLS hang over his head until the next one. What cannot be given or done is a call too. */
import { formula, much, powered, proof, rowed, tally, unroll } from './rules.js';

const n1 = (k, one, many) => `${k} ${k === 1 ? one : many}`, letters = k => n1(k, 'γράμμα', 'γράμματα'), often = i => n1(i, 'φορά', 'φορές');
const first = n => n === 1 ? 'στο πρώτο γράμμα' : `στα πρώτα ${n} γράμματα`, theFirst = n => n === 1 ? 'Το πρώτο γράμμα' : `Τα πρώτα ${n} γράμματα`;
const the = w => w ? `Η ${w}` : 'Η κενή λέξη', inThe = w => w ? `Στην ${w}` : 'Στην κενή λέξη';
const num = (w, l) => [...w].filter(c => c === l).length, has2 = w => `${num(w, 'a')} a και ${num(w, 'b')} b`, pairs = (w, level) => tally(level, w).map(([s, k]) => `${k} ${s}`).join(' και ');
/** What is wrong with a word that does not belong: 'έχει 2 a και 1 b' */
const fault = (level, w) => level !== 4 && level !== 2 && !rowed(w) ? 'ένα a είναι μετά από b' : `έχει ${pairs(w, level)}`;
const counts = (level, w) => tally(level, w).map(([s, k]) => `${s}: ${k}`).join(', ');

/* ---------- On the floor and on the screen ---------- */
export const BOARD = {
  1: ['1 · Πρώτα a, μετά b. Όσα a, τόσα b.', 'L = {a^m b^m | m ≥ 0}', 'aabb ✓ · aab ✗ · abab ✗'],
  2: ['2 · a και b με όποια σειρά. Όσα a, τόσα b.', 'L = {w ∈ {a, b}^* | η w έχει όσα a τόσα b}', 'abba ✓ · baab ✓ · aab ✗'],
  3: ['3 · Πρώτα a, μετά b. Τα a περισσότερα από τα b.', 'L = {a^m b^k | m > k ≥ 0}', 'aaab ✓ · aab ✓ · aabb ✗'],
  4: ['4 · a και b με όποια σειρά. Όσες φορές έχει ab, τόσες έχει ba.', 'L = {w ∈ {a, b}^* | η w έχει όσα ab τόσα ba}', 'abba ✓ · aba ✓ · abab ✗'],
  over: ['4 · Ίδιο πρώτο και τελευταίο γράμμα, ή η κενή λέξη.', 'L = ε ∪ a ∪ b ∪ a(a ∪ b)^*a ∪ b(a ∪ b)^*b', 'abba ✓ · aba ✓ · abab ✗']
};
/** What each of the four moves is, in words: a letter alone says nothing to whoever has not met it. */
export const SLABS = ['1 · αριθμός n', '2 · λέξη w', '3 · κομμάτι y', '4 · φορές i'], IN = 'ΑΝΗΚΕΙ', OUT = 'ΔΕΝ ΑΝΗΚΕΙ';
/** A number he has not said yet: where BOX stands an empty box is drawn. «n = ;» was read as a printing error. */
export const BOX = '▢', UNSAID = `n = ${BOX}`;
export const slab = { n: n => `n = ${n}`, w: r => powered(r) ? `w = ${formula(r)}` : `w · ${letters(r.length)}`, y: y => `y = ${y}`, i: i => `i = ${i}` };
/** What the frame says, with its counts, and in words as on the ground: ∈ and ∉ come with the proof, which needs them. r: a written word. j: judge(level, r) */
export function verdict(level, r, j) {
  const so = j.in ? 'ανήκει' : 'δεν ανήκει';
  if (powered(r) && j.in) return `${so} για κάθε n · ${level === 4 ? counts(4, unroll(r, 1)) : `a: ${much(r, 'a')}, b: ${much(r, 'b')}`}`;
  if (powered(r)) return `${so} για n = ${j.n}: ${j.w} · ${!rowed(j.w) && level % 2 ? 'ένα a μετά από b' : counts(level, j.w)}`;
  return `${so} · ${r ? '' : 'κενή λέξη · '}${!rowed(r) && level % 2 ? 'ένα a μετά από b' : counts(level, r)}`;
}
/** Beside the word on the screen: how often y stands in it, and that this is what i means. had: nobody has said this number, he shows what would have been. */
export const OFTEN = (i, had) => had ? i === 1 ? '' : `αν έλεγες ${i}` : `το y γράφεται ${often(i)}: i = ${i}`;
export const KEYS = { a: 'a', b: 'b', power: 'ⁿ', wipe: 'Σβήσε ένα', less: '−', more: '+', left: '◀', right: '▶', longer: 'πιο μακρύ', shorter: 'πιο κοντό', up: 'Σήκω', swap: { south: 'Πάρε τη θέση του', north: 'Γύρνα στη θέση σου' }, faster: 'Πιο γρήγορα', next: 'Συνέχισε' };
export const BIG = { give: 'Δώσ’ τη', one: '− ή +', say: i => `Λέω ${i}`, cut: 'Κόβω εδώ', where: '◀ ή ▶', level: k => `Επίπεδο ${k}`, again: 'Από την αρχή' };
export const SPOTS = { stand: ['Στάσου', 'Η θέση σου'], level: k => ['Παίξε', `Επίπεδο ${k}`] };

/* ---------- The task ---------- */
export const TASK = {
  stand: 'Στάσου στο τετράγωνο με τις πατημασιές', back: 'Γύρνα στη θέση σου: ο γύρος περιμένει', standNext: k => `Για το επίπεδο ${k}, στάσου στο τετράγωνο με τις πατημασιές`, standAgain: 'Για να αρχίσεις από την αρχή, στάσου στο τετράγωνο με τις πατημασιές',
  word: n => `Γράψε λέξη της γλώσσας με τουλάχιστον ${letters(n)}, και δώσ’ τη`, hidden: 'Γράψε λέξη της γλώσσας και δώσ’ τη: τον αριθμό τον λέει μετά',
  hear: 'Άκου τον Δημιουργό', walks: 'Αλλάζετε θέσεις', look: 'Κοίτα πού κόβει', see: { you: 'Δες γιατί κέρδισες', him: 'Δες γιατί έχασες' }, times: 'Πες πόσες φορές θα γραφτεί το y: με − το βγάζεις, με + το ξαναγράφεις',
  next: k => `Πάτα E για το επίπεδο ${k}`, nextTouch: k => `Πάτα «Επίπεδο ${k}»`, again: 'Πάτα E για να αρχίσεις από την αρχή', againTouch: 'Πάτα «Από την αρχή»',
  choice: 'Έχει δίκιο; Γράψε κι άλλη λέξη, ή πάτα «Πάρε τη θέση του»', number: 'Πες έναν αριθμό n', cut: n => `Κόψε ένα κομμάτι y μέσα ${first(n)}`, holds: 'Κοίτα αν αντέχει το κομμάτι σου',
  want: { south: 'Εκείνος κόβει ένα κομμάτι της λέξης σου. Το βγάζεις ή το ξαναγράφεις. Αν η καινούργια λέξη δεν ανήκει στη γλώσσα, κερδίζεις.', north: 'Κόψε κομμάτι που να αντέχει: η λέξη του να μένει στη γλώσσα, όσες φορές κι αν γραφτεί.' },
  why: 'Αν τον νικήσεις όποιον αριθμό n κι αν πει, αλλάζει το πάτωμα και έρχεται η επόμενη γλώσσα.',
  /* On the last level, and when all four are won. The theorem goes one way only: whoever finds no word has shown nothing yet. */
  last: 'Αν βρεις λέξη που τον νικάει με κάθε αριθμό, η γλώσσα δεν είναι κανονική. Αν δεν βρεις, δεν έχεις δείξει ακόμα τίποτα.',
  all: { want: 'Πέρασες και τα τέσσερα επίπεδα.', why: 'Αν τελείωσες, στην αυλή γυρίζεις από τη ζωγραφιά στο καβαλέτο του.' },
  parts: ['Λέει έναν αριθμό n', 'Γράφεις λέξη της γλώσσας με τουλάχιστον n γράμματα', 'Κόβει ένα κομμάτι y μέσα στα πρώτα n γράμματα', 'Λες πόσες φορές θα γραφτεί το y']
};
export const MENU = { name: 'Ξεκίνα τη μονομαχία από την αρχή', sub: 'επίπεδο 1, με άδειο πάτωμα' };

/* ---------- Calls ---------- */
/* None of them has to be pressed away. So what would be pleasant to hear after a round or a level, and is not needed to go on, is a call and not a line. */
export const CALL = {
  /* Each says what its number is for: «Λέω 3.» alone leaves one asking three what. */
  say: n => `Λέω ${n}: τουλάχιστον ${letters(n)}.`, still: n => `Πάλι ${n}: τουλάχιστον ${letters(n)}.`, unsaid: 'Γράψε εσύ πρώτα. Τον αριθμό τον λέω μετά.', cut: '…Κόβω εδώ.', held: 'Κόβω εδώ. Δοκίμασε.', out: 'Βγήκε από τη γλώσσα.', in: 'Μένει στη γλώσσα.', wait: 'Σε περιμένω.', on: 'Συνεχίζουμε.',
  /* He has lost with this number, and from now on it comes after the word. */
  next: n => `Με το ${n} έχασα. Γράψε τώρα εσύ πρώτα, και μετά λέω όποιον αριθμό θέλω.`, saw: 'Βγήκε από τη γλώσσα. Κοίταξες πού έκοψα.',
  /* What would have been, with another number than the one that was said: he shows it himself, and says so. */
  had: i => `Κι αν έλεγες ${i}, πάλι θα έμενε στη γλώσσα.`, more: 'Κι αν έλεγες 2, θα έμενε στη γλώσσα: θα είχε ακόμα περισσότερα a.', then: i => `Με ${i} φορές μένει στη γλώσσα.`,
  every: n => `Λέω ${n}, ένα παραπάνω από τα γράμματά σου. Αυτό θα κάνω κάθε φορά.`, same: 'Η ίδια λέξη, το ίδιο κόψιμο.',
  again: k => `Πάλι το ${k}.`, leave: (k, to) => `Αφήνουμε το ${k}. Πάμε στο ${to}.`, all: 'Από την αρχή; Με άλλους αριθμούς.',
  drop: 'Αφήνουμε αυτόν τον γύρο.', early: 'Το κατάλαβες από την αρχή;', asYouLike: 'Όπως θες. Πες αριθμό.', home: 'Πίσω στις θέσεις μας.',
  heard: n => `Εντάξει, n = ${n}.`, times: i => i ? `Λέω ${i}: γράφω το y ${i} φορές.` : 'Λέω 0: βγάζω το y.',
  writes: 'Γράφω αυτή τη λέξη.', other: 'Το ίδιο κόψιμο, σε άλλη λέξη.', three: 'Δοκιμάζω 0, 2 και 3 φορές.', holds: 'Το κομμάτι σου αντέχει.', what: w => `Κι αν έγραφες ${w};`,
  /* While a level that has been won lies there. */
  won: { 1: 'Εδώ χάνω με κάθε αριθμό. Κι ας το έφτιαξα εγώ.', 2: '', 3: 'Ούτε αυτή είναι κανονική. Στην επόμενη έκδοση θα το κάνω πιο δύσκολο.', 4: 'Μία φορά είχα δίκιο. Άσε με να το χαρώ.' }
};
/** What cannot be done, and why. */
export const NO = {
  empty: 'Γράψε πρώτα μια λέξη: πάτα a ή b.', full: 'Η σειρά χωράει 12 γράμματα.', alone: 'Το ⁿ θέλει ένα γράμμα πριν από αυτό.',
  short: (w, n) => `${the(w)} έχει ${letters(w.length)}. Είπα τουλάχιστον ${n}.`,
  not(level, r, j, once) {
    const f = fault(level, j.w), order = !/^έχει/.test(f);
    if (j.n !== null) return `Με n = ${j.n} η λέξη σου είναι η ${j.w}, και δεν ανήκει: ${f}.`;
    return `${order ? `${inThe(j.w)} ${f}.` : `${the(j.w)} δεν ανήκει στη γλώσσα: ${f}.`}${once ? ' Η λέξη που δίνεις πρέπει να ανήκει.' : ''}`;
  },
  where: 'Διάλεξε πρώτα πού θα κόψεις.', one: 'Μία φορά το y υπάρχει ήδη. Η λέξη θα έμενε ίδια.', under: 'Λιγότερο από καμία φορά δεν γίνεται.', over: 'Ως το 3 χωράει το πάτωμα.'
};

/* ---------- Lines ---------- */
export const GAME = ['Η πινακίδα πίσω μου λέει ποιες λέξεις ανήκουν στη γλώσσα. Γράφεις μία, και κόβω ένα κομμάτι της.', 'Το κομμάτι το βγάζεις ή το ξαναγράφεις. Αν η καινούργια λέξη δεν ανήκει στη γλώσσα, κερδίζεις.'];
/** Not on a square, and E on him. */
export const BESIDE = { idle: 'Η θέση σου είναι απέναντι: το τετράγωνο με τις πατημασιές.', round: 'Ο γύρος σε περιμένει. Η λέξη σου είναι ακόμα εκεί.', all: 'Τα πέρασες και τα τέσσερα. Αν θες πάλι, διάλεξε αριθμό στις πλάκες πίσω από τη θέση σου.' };
export const CUT = n => [`Κόβω μέσα ${first(n)}, πριν από την κίτρινη γραμμή.`, 'Το κομμάτι που έκοψα το λέμε y. Εσύ λες πόσες φορές θα γραφτεί: αυτό το λέμε i.'];
export const REGULAR = after => ['Κανονική λέμε μια γλώσσα που την ελέγχει ένα αυτόματο: μια μηχανή που μετράει μόνο ως ένα όριο, ας πούμε ως το 100.',
  'Το Θεώρημα Άντλησης λέει: αν μια γλώσσα με άπειρες λέξεις είναι κανονική, υπάρχει αριθμός n με τον οποίο δεν χάνω ποτέ.',
  after ? 'Στην προηγούμενη γλώσσα έχασα με κάθε αριθμό, άρα δεν ήταν κανονική. Λέω ότι αυτή είναι.' : 'Λέω ότι αυτή η γλώσσα είναι κανονική.'];
/** On the last level one judges who is right. The theorem goes one way only, and that is what he says: a language can be not regular and still have a good cut for every long word. */
export const CHOICE = 'Αν βρεις λέξη που με νικάει με κάθε αριθμό, η γλώσσα δεν είναι κανονική. Αν δεν βρεις, δεν έχεις δείξει ακόμα τίποτα.';
export const BEGINS = { 2: 'Τώρα τα a και τα b μπαίνουν με όποια σειρά. Λέω ότι αυτή η γλώσσα είναι κανονική.', 3: 'Πάλι πρώτα a και μετά b, αλλά τα a περισσότερα. Λέω ότι είναι κανονική.', 4: 'Τώρα μετράμε πόσες φορές έχει ab και πόσες ba. Λέω ότι είναι κανονική.' };
export const POWER = 'Πάρε και το ⁿ: γράφει το τελευταίο σου γράμμα n φορές, όσο κι αν είναι το n.', PRESS = 'Γράψε a και πάτα ⁿ. Μετά γράψε b και πάτα ⁿ.';

/** A round is his. BAD: his cut holds for every i, so nothing he could have said would have helped. */
const BAD = 'Με αυτή τη λέξη χάνεις, όσες φορές κι αν γράψεις το y. Γράψε άλλη.';
export const LOST = {
  other: 'Η λέξη σου είναι καλή. Έφταιγε το πόσες φορές έγραψες το y.', word: BAD,
  even: y => `Το y είχε ${has2(y)}. Τα έβγαλες μαζί, και έμειναν ίσα.`, whole: 'Το y ήταν όλη η λέξη. Δεν έμεινε γράμμα, και η κενή λέξη ανήκει: 0 a και 0 b.',
  short: (w, n) => `Η λέξη σου έχει ${letters(w.length)}. Θέλω τουλάχιστον ${n}.`, always: 'Όσα κι αν γράψεις, θα λέω ένα παραπάνω.', put: 'Βάλε το ⁿ μέσα στη λέξη. Αλλιώς θα είναι πάντα πιο μικρή από τον αριθμό μου.',
  pair: y => [`Το y έχει ${has2(y)}. Όσες φορές κι αν γραφτεί, τα a και τα b μένουν ίσα.`, BAD], beside: n => `Μέσα ${first(n)} της λέξης σου ένα a είναι δίπλα σε ένα b. Εκεί κόβω.`, try2: n => `Δοκίμασε ${n} a και μετά ${n} b.`,
  lead: (k, n) => `Είχες ${k} ίδια γράμματα στην αρχή. Είπα ${n}, και ${first(n)} χώρεσε ένα a δίπλα σε ένα b.`, unlike: n => `Με n = ${n} τα πρώτα ${n} γράμματα δεν είναι ίδια.`,
  /* On the second level the word is long enough: what falls short are the equal letters in front. */
  same: 'Όσα ίδια γράμματα κι αν βάλεις μπροστά, θα λέω ένα παραπάνω. Βάλε το ⁿ μέσα στη λέξη.',
  spare: w => `Έχεις ${has2(w)}. Αν φύγει ένα a, τα a είναι ακόμα περισσότερα. Αν μπουν κι άλλα, το ίδιο.`, tight: 'Γράψε λέξη που δεν αντέχει να χάσει ούτε ένα a.', try3: n => `Δοκίμασε ${n + 1} a και ${n} b.`,
  spareAt: (w, n) => `Με n = ${n} έχεις ${has2(w)}. Φεύγει ένα a και μένεις μέσα.`, press3: 'Γράψε a. Γράψε άλλο ένα a και πάτα ⁿ. Μετά γράψε b και πάτα ⁿ.',
  added: 'Έβαλες κι άλλα a. Ήταν ήδη περισσότερα, και τώρα είναι ακόμα πιο πολλά.', never: 'Με περισσότερα a δεν βγαίνεις ποτέ έξω από αυτή τη γλώσσα. Δοκίμασε να βγάλεις.',
  took: y => num(y, 'a') ? `Το y είχε ${has2(y)}. Τα έβγαλες ${y.length === 2 ? 'και τα δύο' : 'όλα'}, και τα a έμειναν περισσότερα.` : 'Το y είχε μόνο b. Τα έβγαλες, και τα a είναι ακόμα περισσότερα.',
  habit: 'Είδα ότι λες όλο 0, και έκοψα αλλού.', fill: n => `Τα a σου ήταν λιγότερα από ${n}, και έφτασα ως τα b. Γέμισε τα πρώτα ${n} γράμματα με a.`,
  second: l => `Έκοψα το δεύτερο γράμμα, ένα ${l}. Όσα ${l} κι αν γραφτούν εκεί, δεν προστίθεται ούτε ab ούτε ba. Και χωρίς αυτό, μένουν πάλι ίσα.`,
  doubled: l => `Η λέξη σου αρχίζει με δύο ${l}. Με ένα λιγότερο ή με περισσότερα, δεν αλλάζει κανένα ab και κανένα ba.`, single: 'Με n = 1 η λέξη σου είναι ένα γράμμα. Όσες φορές κι αν γραφτεί, δεν έχει ούτε ab ούτε ba.',
  maybe: 'Έχασες τρεις φορές. Αυτό δεν δείχνει ακόμα ότι έχω δίκιο. Πάρε τη θέση μου και κόψε εσύ.', none: 'Καμία λέξη δεν με νικάει εδώ. Ούτε αυτό δείχνει ότι είναι κανονική. Πάρε τη θέση μου και κόψε εσύ.'
};
/** A round is the player's: one line, why. Whoever has won has one thing to press away. */
export const WON = {
  now(level, v) { const f = fault(level, v); return /^έχει/.test(f) ? `${the(v)} ${f}${level === 3 ? ': τα a δεν είναι περισσότερα' : ''}.` : `${inThe(v)} ${f}.`; },
  front: (n, l) => `${theFirst(n)} ήταν όλα ${l}. Όπου κι αν έκοβα, έπιανα μόνο ${l}.`,
  gone: (y, v) => `${y.length === 1 ? 'Έφυγε 1 a' : `Έφυγαν ${y.length} a`} και έμειναν ${num(v, 'a')} a με ${num(v, 'b')} b. Δεν είναι πια περισσότερα.`,
  trick: 'Τότε θα έκοβα το ab. Όσες φορές κι αν γραφτεί, τα a και τα b μένουν ίσα.',
  mine: n => `Έγραψες λέξη με το n. Πρέπει να με νικάει με κάθε αριθμό, και εγώ διαλέγω το ${n}.`,
  level: {
    1: 'Όποιο n κι αν πω, τα πρώτα n γράμματα είναι όλα a. Όπου κι αν κόψω, πιάνω μόνο a.',
    2: 'Χάνω με κάθε αριθμό, άρα η γλώσσα δεν είναι κανονική.',
    3: 'Τα a ήταν μόνο ένα παραπάνω από τα b. Όσα κι αν πιάσω, τα βγάζεις, και δεν είναι πια περισσότερα.'
  },
  /* The last level, from his square. A piece that holds in three words, or in every word, does not show that the language is regular: an expression or an automaton does. The second is said while the plates light up, the third when the board has turned. */
  found: ['Το κομμάτι σου άντεξε σε τρεις λέξεις. Αυτό όμως δεν δείχνει ακόμα ότι η γλώσσα είναι κανονική.',
    'Κοίτα τη λέξη: τα ab και τα ba έρχονται πάντα εναλλάξ. Είναι ίσα όταν τελειώνει με το γράμμα που αρχίζει.',
    'Αυτό το γράφει η κανονική έκφραση στην πινακίδα. Με έκφραση ή με αυτόματο δείχνεις ότι μια γλώσσα είναι κανονική.']
};
/** The other square. */
export const THERE = {
  rules: ['Τώρα εσύ λες τον αριθμό και εσύ κόβεις.', 'Εγώ γράφω τη λέξη. Αν μένει στη γλώσσα όσες φορές κι αν γράψω το y σου, κερδίζεις.'],
  /* v: his word without y. l: what it began with. */
  front: v => `Το y σου είχε μέσα το πρώτο γράμμα. Το έβγαλα, και τώρα η λέξη αρχίζει με ${v[0]} και τελειώνει σε ${v.at(-1)}: έχει ${pairs(v, 4)}.`, back: v => `Το y σου έφτανε ως το τελευταίο γράμμα. Το έβγαλα, και τώρα η λέξη αρχίζει με ${v[0]} και τελειώνει σε ${v.at(-1)}: έχει ${pairs(v, 4)}.`,
  leave: 'Άφησε το πρώτο γράμμα έξω από το y.', only: 'Κόψε μόνο το δεύτερο γράμμα.', one: 'Με n = 1 μπορούσες να κόψεις μόνο το πρώτο γράμμα. Πες μεγαλύτερο αριθμό, να έχεις χώρο.'
};
/** Over his head while the proof is written: which move each step was. */
export const PROOF = ['Εδώ λέω τον αριθμό μου.', 'Εδώ γράφεις τη λέξη σου.', 'Εδώ κόβω.', 'Εδώ λες πόσες φορές.'];
/** Over its first line, the first time. */
export const PAPER = 'Αυτό που έπαιξες είναι απόδειξη. Έτσι τη γράφεις στην εξέταση:';
/** After the first proof only the lines that are other ones than in it are written. head: over them, k: how many. all: over his head, where there is none. */
export const SAME = { head: k => `Η ίδια απόδειξη. ${k === 1 ? 'Αλλάζει μόνο αυτό' : 'Αλλάζουν μόνο αυτά'}:`, all: 'Η απόδειξη είναι η ίδια με πριν.' };

/** What is written on the screen while the four slabs turn over: the slabs themselves, the lines of each move, two for the first and the last, and notes: what the signs that are new in them say, in half a sentence each.
    p: how many letters lie before his cut. */
export function record(level, r, i, p = 1) {
  const { w, long, letter, other, cut, y, out, less, edge } = proof(level, r, i), sign = `${y}, r ≥ 1`;
  return {
    slabs: ['n', `w = ${w}`, `y = ${sign}`, `i = ${i} · ${out} ∉ L`],
    notes: [['n: ο αριθμός που λέω εγώ'], ['w: η λέξη σου', '|w|: πόσα γράμματα έχει'],
      [`x: ό,τι είναι πριν από το y${p ? '' : ', εδώ τίποτα'}`, 'z: ό,τι είναι μετά', 'y ≠ ε: το y δεν είναι κενό', '|xy| ≤ n: κόβω μέσα στα πρώτα n γράμματα', 'xy^iz ∈ L: με το y γραμμένο i φορές, ανήκει στην L', `r: πόσα ${letter} έχει το y`],
      [`${cut}: η λέξη ${i === 0 ? 'χωρίς το y' : `με το y ${often(i)}`}`]],
    lines: [['Έστω ότι η L είναι κανονική. Έχει άπειρες λέξεις, άρα ισχύει το Θεώρημα Άντλησης.', 'Έστω n ο αριθμός του.'], [`Παίρνω w = ${w}. Ανήκει στην L, γιατί έχει ${much(r, 'a')} a και ${level === 2 ? '' : 'μετά '}${much(r, 'b')} b. Και |w| = ${long} ≥ n.`],
      [`Τότε w = xyz με y ≠ ε, |xy| ≤ n, και xy^iz ∈ L για κάθε i ≥ 0. Τα πρώτα n γράμματα είναι ${letter}, άρα y = ${y} με r ≥ 1.`],
      [`Για i = ${i}: ${cut} = ${out}. Τα ${letter} ${edge ? `δεν είναι πια περισσότερα από τα ${other}` : `είναι ${less ? 'λιγότερα' : 'περισσότερα'} από τα ${other}`}, άρα δεν ανήκει στην L.`, 'Άτοπο, γιατί το θεώρημα λέει ότι ανήκει. Άρα η L δεν είναι κανονική.']]
  };
}
