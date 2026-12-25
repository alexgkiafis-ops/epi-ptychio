/* The first ten orders of the workshops (docs/practice.md, 8), as data, and what holds them against src/theory: the answer of each has exactly the words of its
   language, every wrong answer falls first on the word that is written beside it, a drawing or a line that somebody brings is wrong first on the word to be found,
   whatever else a player builds gets a sentence that is true of its word, and whoever repairs only what is red always comes to a right drawing. No line has more than
   14 words, and every line stands in the document as it is here: whoever changes a word changes it in both.

   Whoever builds src/courses/k25/practice/orders.js moves ORDERS, said() and red() there as they are and imports them here: the tests stay.

   An order
     id  region 'coast' | 'plain'   who: as the place calls him (SAY of coast/life.js, WHO of plain/index.js)
     kind    'find'   a drawing or a line of the Director lies there, from the back of his card (docs/spine.md, 7), and he says a word on which it is wrong       given, word: the shortest, lamp, tries: what one says first, fine(word, lamp), found(word)
             'build'  circles and arrows                                                            wrongs [{ what, built, word, lamp, says }]
             'write'  a line from tiles                                                             wrongs [{ what, built | fill, word, lamp, says }]
     step    how much lies there already: 'find' · 'arrows' (written circles, some arrows) · 'circles' (written circles, more than are needed) · 'part' (a line with a hole) · 'blank' ·
             'paper' (a question of a past exam on stamped paper, no trial)
     letters { a, b } what the two letters are, the same for this thing in every order      asks: the question over ΝΑΙ and ΟΧΙ
     language  an id of src/theory/languages.js, or has(word) with signs: how the exam writes it        asked: the exam it comes from, as languages.js writes it
     says    what he says in the talk box, the first time        wish    what stands on the slip while he works        yes, no: words on the slip
     answer  a machine of automata.js, or the text of an expression: exactly the language. lamp: what the wrong thing says to the word (for a line: does it make it)
     written { circle: words }   means { circle: what it remembers }, in ink when it is right      remember, help: what he says after the second trial that fell      thanks, stays
     skills  for game.won(): hard 1, .5 after the third help, 2 for a paper that is right the first time */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { examples } from '../src/courses/k25/coast/village-play.js';
import { skill } from '../src/courses/k25/skills/index.js';
import * as FA from '../src/theory/automata.js';
import { parse, toNFA } from '../src/theory/regex.js';
import { LANGUAGES } from '../src/theory/languages.js';
import { show, upTo } from '../src/theory/words.js';
import { asked } from '../src/ui/sheet.js';

const AB = ['a', 'b'];
/** A machine from a table: circle → [where a leads, where b leads]. null: that arrow is not there. */
const dfa = (start, finals, table) => ({ alphabet: AB, states: Object.keys(table), start, finals, moves: Object.entries(table).flatMap(([q, to]) => AB.map((s, i) => [q, s, to[i]]).filter(m => m[2])) });

/* The drawings that are right, each the smallest there is. */
const SWEET = dfa('q0', ['q3'], { q0: ['q1', 'q2'], q1: ['q1', 'q3'], q2: ['q3', 'q2'], q3: ['q3', 'q3'] });
const RINSE = dfa('clean', ['clean'], { clean: ['wants', 'clean'], wants: ['soap', 'clean'], soap: ['soap', 'soap'] });
const PORT = dfa('none', ['none', 'one', 'two'], { none: ['one', 'off'], one: ['two', 'none'], two: ['off', 'one'], off: ['off', 'off'] });
const RINSES = dfa('q0', ['q0'], { q0: ['q1', 'q0'], q1: ['q3', 'q2'], q2: ['q3', 'q0'], q3: ['q3', 'q3'] });
const TWO = dfa('q0', ['q0', 'q1', 'q2'], { q0: ['q1', 'q0'], q1: ['q2', 'q1'], q2: ['q3', 'q2'], q3: ['q3', 'q3'] });

const COFFEE = { a: 'μια κουταλιά καφές', b: 'μια κουταλιά ζάχαρη' }, WASH = { a: 'μια πλύση', b: 'ένα ξέβγαλμα' }, BOATS = { a: 'μπαίνει ξένη βάρκα', b: 'βγαίνει ξένη βάρκα' };
const TRAIN = { a: 'βαγόνι με φορτίο', b: 'βαγόνι με επιβάτες' };

const ORDERS = [
  /* ---------- Χωριό: the floor before grandma's workshop ---------- */
  { id: 'coast-1', region: 'coast', who: 'cafe', kind: 'find', step: 'find', letters: COFFEE, asks: 'Είναι γλυκός;', language: 'bothLetters', asked: '2014-07 1α',
    says: ['Εσύ έφτιαξες τα διόδια; Κοίτα και την καφετιέρα μου.', 'Ο Διευθυντής μού άφησε αυτή την κάρτα. Πίσω έχει ένα σχέδιο.'],
    wish: ['Πρέπει να λέει ΝΑΙ όταν μπήκε και καφές και ζάχαρη.', 'Κάπου κάνει λάθος. Περπάτα μια λέξη που το δείχνει.'],
    yes: ['ab', 'ba', 'aab'], no: ['', 'a', 'bb'], answer: SWEET,
    written: { none: 'Τίποτα ακόμα', coffee: 'Μπήκε καφές', both: 'Μπήκαν και τα δύο' },
    given: dfa('none', ['both'], { none: ['coffee', 'none'], coffee: ['coffee', 'both'], both: ['both', 'both'] }),
    word: 'ba', lamp: false, found: w => `Στην ${show(w)} είπε ΟΧΙ. Έχει όμως και ζάχαρη και καφέ!`,
    tries: ['ab', 'a', 'b'], fine: (w, lamp) => `Στην ${show(w)} είπε ${lamp ? 'ΝΑΙ' : 'ΟΧΙ'}, και σωστά. Ψάξε άλλη.`,
    help: ['Δοκίμασε τις μικρές λέξεις με τη σειρά: ε, a, b, aa.', 'Ρίξε πρώτα ζάχαρη και μετά καφέ.'],
    thanks: 'Αυτό ήταν! Φέρνω την καφετιέρα, να της το φτιάξεις σωστά.', stays: 'Η κάρτα του Διευθυντή κρέμεται στον τοίχο του εργαστηρίου, με τη λέξη σου από κάτω.',
    skills: ['dfa-run'] },

  { id: 'coast-2', region: 'coast', who: 'washing', kind: 'build', step: 'arrows', letters: WASH, asks: 'Βγήκαν καθαρά;', language: 'bAfterA', asked: '2018-06 1α',
    says: ['Το πλυντήριό μου έχει τρία λαμπάκια. Τα έγραψα στους κύκλους.'],
    wish: ['Μετά από κάθε πλύση θέλει αμέσως ένα ξέβγαλμα. Αλλιώς μένει σαπούνι.'],
    yes: ['', 'b', 'ab', 'abab'], no: ['a', 'aab', 'ba'], answer: RINSE,
    written: { clean: 'Καθαρά', wants: 'Θέλει ξέβγαλμα', soap: 'Έμεινε σαπούνι' },
    given: [['clean', 'b', 'clean'], ['soap', 'a', 'soap'], ['soap', 'b', 'soap']],
    wrongs: [
      { what: 'η δεύτερη πλύση μένει στο «Θέλει ξέβγαλμα»', built: dfa('clean', ['clean'], { clean: ['wants', 'clean'], wants: ['wants', 'clean'], soap: ['soap', 'soap'] }), word: 'aab', lamp: true,
        says: ['Δύο πλύσεις, ένα ξέβγαλμα, και είπε ΝΑΙ. Η πρώτη έμεινε χωρίς ξέβγαλμα.'] },
      { what: 'η δεύτερη πλύση γυρίζει στο «Καθαρά»', built: dfa('clean', ['clean'], { clean: ['wants', 'clean'], wants: ['clean', 'clean'], soap: ['soap', 'soap'] }), word: 'aa', lamp: true,
        says: ['Έκανα δύο πλύσεις στη σειρά, και είπε ΝΑΙ. Ξέβγαλμα δεν έγινε.'] },
      { what: 'το ξέβγαλμα μένει στο «Θέλει ξέβγαλμα»', built: dfa('clean', ['clean'], { clean: ['wants', 'clean'], wants: ['soap', 'wants'], soap: ['soap', 'soap'] }), word: 'ab', lamp: false,
        says: ['Έκανα πλύση και ξέβγαλμα, και είπε ΟΧΙ. Τα ρούχα όμως είναι καθαρά.'] }],
    remember: 'Αν έρθει πλύση πάνω σε πλύση, το σαπούνι δεν φεύγει πια.',
    thanks: 'Μοσχομύρισαν! Να ’σαι καλά.', stays: 'Τρίτο σκοινί με μπουγάδα στον κεντρικό δρόμο.',   /* two hang there today: LINES of coast/life.js */
    skills: ['dfa-state-meaning'] },

  { id: 'coast-3', region: 'coast', who: 'harbour', kind: 'build', step: 'circles', letters: BOATS, asks: 'Όλα καλά στο λιμάνι;', asked: null,
    has: w => { let n = 0; for (const c of w) { n += c === 'a' ? 1 : -1; if (n < 0 || n > 2) return false; } return true; },
    signs: 'L = {w ∈ {a,b}* | σε κάθε αρχικό τμήμα της w τα a είναι όσα τα b, ή ένα ή δύο περισσότερα}',
    says: ['Κόλλησε η καμπάνα του λιμανιού. Για τις ξένες βάρκες έχω δύο θέσεις.'],
    wish: ['Θέλω ΟΧΙ αν βρεθούν τρεις μέσα, ή αν βγει βάρκα που δεν μπήκε.'],
    yes: ['', 'a', 'aab', 'aaba'], no: ['b', 'aaa', 'abb'], answer: PORT,
    written: { none: 'Καμία μέσα', one: 'Μία μέσα', two: 'Δύο μέσα', off: 'Κάτι πήγε στραβά', three: 'Τρεις μέσα', just: 'Μόλις μπήκε μία' },
    wrongs: [
      { what: 'η τρίτη βάρκα μένει στο «Δύο μέσα»', built: dfa('none', ['none', 'one', 'two'], { none: ['one', 'off'], one: ['two', 'none'], two: ['two', 'one'], off: ['off', 'off'] }), word: 'aaa', lamp: true,
        says: ['Μπήκε και τρίτη βάρκα, και είπε ΝΑΙ. Πού θα δέσει;'] },
      { what: 'το b στο «Καμία μέσα» γυρίζει στον ίδιο κύκλο', built: dfa('none', ['none', 'one', 'two'], { none: ['one', 'none'], one: ['two', 'none'], two: ['off', 'one'], off: ['off', 'off'] }), word: 'b', lamp: true,
        says: ['Έβγαλα βάρκα από άδειο λιμάνι, και είπε ΝΑΙ. Ποια βάρκα έφυγε;'] },
      { what: 'από το «Τρεις μέσα» το b γυρίζει στο «Δύο μέσα»', built: dfa('none', ['none', 'one', 'two'], { none: ['one', 'off'], one: ['two', 'none'], two: ['three', 'one'], three: ['off', 'two'], off: ['off', 'off'] }), word: 'aaab', lamp: true,
        says: ['Μπήκαν τρεις, βγήκε μία, και είπε ΝΑΙ. Η τρίτη δεν είχε θέση.'] }],
    remember: 'Εγώ μετράω πόσες είναι μέσα: καμία, μία ή δύο. Τίποτα άλλο.',
    thanks: 'Τώρα η καμπάνα δεν ρωτάει κανέναν. Πάω να βάψω τη βάρκα μου.', stays: 'Μια ξένη βάρκα, με άλλο χρώμα, δένει στην προκυμαία.',
    skills: ['dfa-design'] },

  { id: 'coast-4', region: 'coast', who: 'cafe', kind: 'build', step: 'blank', letters: COFFEE, asks: 'Είναι γλυκός;', language: 'bothLetters', asked: '2014-07 1α',
    says: ['Έφερα την καφετιέρα. Τώρα φτιάξ’ της το σχέδιο από την αρχή.'],
    wish: ['Θέλω ΝΑΙ μόνο στον γλυκό: έχει και καφέ και ζάχαρη.'],
    yes: ['ab', 'ba', 'aab'], no: ['', 'a', 'bb'], answer: SWEET,
    means: { q0: 'τίποτα ακόμα', q1: 'μόνο καφές', q2: 'μόνο ζάχαρη', q3: 'και τα δύο' },
    wrongs: [
      { what: 'τρεις κύκλοι στη σειρά, όπως το σχέδιο στην κάρτα', built: dfa('q0', ['q2'], { q0: ['q1', 'q0'], q1: ['q1', 'q2'], q2: ['q2', 'q2'] }), word: 'ba', lamp: false,
        says: ['Έριξα ζάχαρη, μετά καφέ, και είπε ΟΧΙ. Έχει όμως και τα δύο.'] },
      { what: 'ένας κύκλος για κάθε κουταλιά, ό,τι κι αν είναι', built: dfa('q0', ['q2'], { q0: ['q1', 'q1'], q1: ['q2', 'q2'], q2: ['q2', 'q2'] }), word: 'aa', lamp: true,
        says: ['Έριξα δύο καφέδες, και είπε ΝΑΙ. Ζάχαρη δεν μπήκε.'] },
      { what: 'από το «και τα δύο» τα βέλη φεύγουν ξανά', built: dfa('q0', ['q3'], { q0: ['q1', 'q2'], q1: ['q1', 'q3'], q2: ['q3', 'q2'], q3: ['q1', 'q2'] }), word: 'aba', lamp: false,
        says: ['Έριξα καφέ, ζάχαρη, καφέ, και είπε ΟΧΙ. Η ζάχαρη είναι ακόμα μέσα.'] }],
    remember: 'Εγώ θυμάμαι δύο πράγματα: αν μπήκε καφές, και αν μπήκε ζάχαρη.',
    thanks: 'Γλυκός, όπως πρέπει! Πέρνα από το καφενείο, κερνάω.', stays: 'Φλιτζάνια που αχνίζουν στα τραπέζια κάτω από τον πλάτανο. Στον πίνακα του καφενείου, με κιμωλία: «ΓΛΥΚΟΣ».',   /* the tables stand there today, empty: coast/town.js */
    skills: ['dfa-design', 'dfa-two-things'] },

  { id: 'coast-5', region: 'coast', who: 'washing', kind: 'build', step: 'blank', letters: WASH, asks: 'Βγήκαν καθαρά;', language: 'twoBAfterA', asked: '2019-06 1α',
    says: ['Τα χοντρά ρούχα θέλουν πιο πολύ νερό.'],
    wish: ['Μετά από κάθε πλύση θέλω αμέσως δύο ξεβγάλματα, ή και παραπάνω.'],
    yes: ['', 'b', 'abb', 'abbb'], no: ['a', 'ab', 'aabb'], answer: RINSES,
    means: { q0: 'καθαρά', q1: 'θέλει δύο ξεβγάλματα', q2: 'θέλει ένα ακόμα', q3: 'έμεινε σαπούνι' },
    wrongs: [
      { what: 'κάθε πλύση ξαναρχίζει το μέτρημα, τρεις κύκλοι', built: dfa('q0', ['q0'], { q0: ['q1', 'q0'], q1: ['q1', 'q2'], q2: ['q1', 'q0'] }), word: 'aabb', lamp: true,
        says: ['Δύο πλύσεις, δύο ξεβγάλματα, και είπε ΝΑΙ. Η πρώτη πλύση δεν πήρε κανένα.'] },
      { what: 'το σχέδιο της προηγούμενης: φτάνει ένα ξέβγαλμα', built: dfa('q0', ['q0'], { q0: ['q1', 'q0'], q1: ['q2', 'q0'], q2: ['q2', 'q2'] }), word: 'ab', lamp: true,
        says: ['Πλύση και ένα ξέβγαλμα, και είπε ΝΑΙ. Θέλω δύο.'] },
      { what: 'ο κύκλος με το > δεν είναι διπλός', built: dfa('q0', ['q4'], { q0: ['q1', 'q4'], q4: ['q1', 'q4'], q1: ['q3', 'q2'], q2: ['q3', 'q4'], q3: ['q3', 'q3'] }), word: '', lamp: false,
        says: ['Δεν έβαλα τίποτα, και είπε ΟΧΙ. Άδειο πλυντήριο δεν έχει σαπούνι.'] }],
    remember: 'Εγώ μετράω πόσα ξεβγάλματα χρωστάει ακόμα: δύο, ένα ή κανένα.',
    thanks: 'Ούτε ίχνος από σαπούνι. Σου χρωστάω ένα γλυκό του κουταλιού.', stays: 'Γλάστρες και ανοιχτά παντζούρια στο σπίτι της.',
    skills: ['dfa-design', 'dfa-pattern'] },

  { id: 'coast-6', region: 'coast', who: 'harbour', kind: 'build', step: 'paper', letters: null, asks: null, language: 'atMostTwoA', asked: '2012-02 1α',
    says: ['Ένας φοιτητής ξέχασε αυτό το χαρτί στο παγκάκι μου.'],
    wish: ['Γράψ’ το όπως ζητάει, χωρίς δοκιμή. Θα το βρει έτοιμο.'],
    yes: ['', 'b', 'aba', 'bab'], no: ['aaa', 'abaa'], answer: TWO,
    means: { q0: 'κανένα a', q1: 'ένα a', q2: 'δύο a', q3: 'πάνω από δύο' },
    wrongs: [
      { what: 'τρεις κύκλοι, και το τρίτο a μένει στον τελευταίο', built: dfa('q0', ['q0', 'q1', 'q2'], { q0: ['q1', 'q0'], q1: ['q2', 'q1'], q2: ['q2', 'q2'] }), word: 'aaa', lamp: true,
        says: ['Στην aaa είπε ΝΑΙ. Η aaa έχει τρία a.'] },
      { what: 'διπλός μόνο ο κύκλος «δύο a»', built: dfa('q0', ['q2'], { q0: ['q1', 'q0'], q1: ['q2', 'q1'], q2: ['q3', 'q2'], q3: ['q3', 'q3'] }), word: '', lamp: false,
        says: ['Στην ε είπε ΟΧΙ. Δεν έχει κανένα a, και αυτό επιτρέπεται.'] },
      { what: '«το πολύ δύο» σαν «λιγότερα από δύο»', built: dfa('q0', ['q0', 'q1'], { q0: ['q1', 'q0'], q1: ['q2', 'q1'], q2: ['q2', 'q2'] }), word: 'aa', lamp: false,
        says: ['Στην aa είπε ΟΧΙ. Το πολύ δύο σημαίνει και ακριβώς δύο.'] }],
    remember: 'Μέτρα τα a όπως μετράω τις βάρκες: κανένα, ένα, δύο, πάρα πολλά.',
    thanks: 'Σωστό, και χωρίς δοκιμή! Το αφήνω στο παγκάκι, να το βρει.', stays: 'Το χαρτί, σφραγισμένο, στο παγκάκι της προκυμαίας. Στην «Πρόοδο»: «Χωρίς δοκιμή: Φεβ 2012 · 1α».',
    skills: ['dfa-design', 'exam-regular-answer'] },

  /* ---------- Κάμπος: the telegraph and the fifth line. A train is a word, whoever asks ---------- */
  { id: 'plain-1', region: 'plain', who: 'driver', kind: 'find', step: 'find', letters: TRAIN, asks: 'Το τραβάει η μηχανή;', asked: null,
    has: w => !w.includes('aa'), signs: 'L = {w ∈ {a,b}* | μέσα στη w δεν υπάρχει το aa}',
    says: ['Ο Διευθυντής έγραψε στην κάρτα του ποια τρένα παίρνω. Κάποιο σωστό λείπει.'],
    wish: ['Δύο φορτία κολλητά δεν τα τραβάω, σπάει ο γάντζος.', 'Γράψε ένα τρένο που το τραβάω και λείπει.'],
    yes: ['', 'a', 'ab', 'bab'], no: ['aa', 'baa'], answer: '(b ∪ ab)*(a ∪ ε)',
    given: '(b ∪ ab)*', word: 'a', lamp: false, found: w => w === 'a' ? 'Το a είναι ένα φορτίο μόνο του. Το τραβάω, και λείπει!' : `Το ${show(w)} το τραβάω, και λείπει!`,
    tries: ['b', 'ab', 'aa'], fine: (w, lamp) => lamp ? `Το ${show(w)} το έχει ήδη. Ψάξε άλλο.` : `Το ${show(w)} δεν το έχει, και σωστά. Ψάξε άλλο.`,
    help: ['Δοκίμασε τα μικρά τρένα με τη σειρά.', 'Βάλε το φορτίο τελευταίο.'],
    thanks: 'Αυτό ήταν! Το γράφω πάνω στην κάρτα, να το δει κι αυτός.', stays: 'Η κάρτα του Διευθυντή είναι καρφωμένη στον τοίχο της αποθήκης, με τη λέξη σου από κάτω.',
    skills: ['regex-match', 'regex-check'] },

  { id: 'plain-2', region: 'plain', who: 'carter', kind: 'write', step: 'part', letters: TRAIN, asks: 'Κρατάει στην ανηφόρα;', language: 'twoBAfterA', asked: '2019-06 1α',
    says: ['Στην ανηφόρα το φορτίο κυλάει πίσω. Φρένο έχουν μόνο τα βαγόνια με επιβάτες.'],
    wish: ['Μετά από κάθε φορτίο θέλω αμέσως δύο βαγόνια επιβάτες, ή και παραπάνω.'],
    yes: ['', 'b', 'abb', 'babb'], no: ['a', 'ab', 'aabb'], hole: '(b ∪ □)*', fill: 'abb', answer: '(b ∪ abb)*',
    wrongs: [
      { what: 'ένα βαγόνι επιβάτες αντί για δύο', fill: 'ab', word: 'ab', lamp: true, says: ['Βγήκε το ab. Μετά το φορτίο έχει μόνο ένα βαγόνι επιβάτες.'] },
      { what: 'το φορτίο μόνο του', fill: 'a', word: 'a', lamp: true, says: ['Βγήκε το a. Ένα φορτίο μόνο του, χωρίς επιβάτες πίσω του.'] },
      { what: 'οι επιβάτες πριν από το φορτίο', fill: 'bba', word: 'abb', lamp: false, says: ['Το abb το θέλω και δεν βγαίνει. Οι επιβάτες μπαίνουν μετά το φορτίο.'] }],
    remember: 'Το κομμάτι που λείπει είναι ένα φορτίο μαζί με τους επιβάτες του.',
    thanks: 'Τώρα κρατάει. Φορτώνω τα κασόνια μου ήσυχος.', stays: 'Τα κασόνια του κάρου είναι πάνω στο βαγόνι του φορτίου.',
    skills: ['regex-tiles'] },

  { id: 'plain-3', region: 'plain', who: 'driver', kind: 'write', step: 'blank', letters: TRAIN, asks: 'Το τραβάει η μηχανή;', asked: null,
    has: w => !w.includes('aa'), signs: 'L = {w ∈ {a,b}* | μέσα στη w δεν υπάρχει το aa}',
    says: [], wish: ['Δύο φορτία κολλητά δεν τα τραβάω. Γράψε ποια τρένα παίρνω.'],
    yes: ['', 'a', 'ab', 'bab'], no: ['aa', 'baa'], answer: '(b ∪ ab)*(a ∪ ε)', also: ['(a ∪ ε)(b ∪ ba)*'],
    wrongs: [
      { what: 'η γραμμή στην κάρτα: λείπει το a στο τέλος', built: '(b ∪ ab)*', word: 'a', lamp: false, says: ['Ένα φορτίο μόνο του το τραβάω. Η γραμμή σου δεν το βγάζει.'] },
      { what: 'όλα τα τρένα', built: '(a ∪ b)*', word: 'aa', lamp: true, says: ['Βγήκε το aa: δύο φορτία κολλητά. Αυτό δεν το τραβάω.'] },
      { what: 'το a στο τέλος μπαίνει πάντα', built: '(b ∪ ab)*a', word: '', lamp: false, says: ['Και το άδειο τρένο το τραβάω. Η γραμμή σου δεν το βγάζει.'] }],
    remember: 'Κάθε φορτίο θέλει επιβάτες πίσω του. Μόνο το τελευταίο γίνεται και χωρίς.',
    thanks: 'Αυτά τα τραβάω όλα. Σφύριξε όποτε θες.', stays: 'Η έκφρασή του μένει στην πινακίδα της πέμπτης γραμμής, και πίσω της το τρενάκι b a b a.',
    skills: ['regex-write'] },

  { id: 'plain-4', region: 'plain', who: 'reaper', kind: 'write', step: 'paper', letters: null, asks: null, language: 'noAbb', asked: '2021-06-1500 1α',
    says: ['Το πήρε ο αέρας από το τρένο και έπεσε στα στάχυα μου.'],
    wish: ['Γράψ’ το όπως ζητάει, χωρίς δοκιμή. Όποιος το έχασε θα το ψάχνει.'],
    yes: ['', 'b', 'ab', 'ba', 'aab'], no: ['abb', 'babb'], answer: 'b*(a ∪ ab)*',
    wrongs: [
      { what: 'χωρίς τα b μπροστά', built: '(a ∪ ab)*', word: 'b', lamp: false, says: ['Το b δεν έχει μέσα abb, και η γραμμή σου δεν το βγάζει.'] },
      { what: 'η γραμμή του σταθμού, που είναι για το «χωρίς ab»', built: 'b*a*', word: 'ab', lamp: false, says: ['Το ab δεν έχει μέσα abb, και η γραμμή σου δεν το βγάζει.'] },
      { what: 'τα b στο τέλος αντί για την αρχή', built: '(a ∪ ab)*b*', word: 'ba', lamp: false, says: ['Το ba δεν έχει μέσα abb, και η γραμμή σου δεν το βγάζει.'] }],
    remember: 'Πρώτα όσα b θέλεις. Μετά, κάθε a παίρνει το πολύ ένα b.',
    thanks: 'Σωστό, και χωρίς δοκιμή! Το κρεμάω στο σκιάχτρο, να το βρει.', stays: 'Το χαρτί κρέμεται στο σκιάχτρο. Στην «Πρόοδο»: «Χωρίς δοκιμή: Ιούν 2021 (15:00) · 1α».',
    skills: ['regex-write', 'regex-tiles', 'exam-regular-answer'] }
];

/* ---------- What the world answers, whatever he builds ---------- */
const go = (m, q, l) => m.moves.find(([p, k]) => p === q && k === l)?.[2] ?? null;
/** What he says about a word on which the player's thing is wrong: the line that is written for this word, or one that is true of any. */
const said = (o, word, lamp) => {
  const own = o.wrongs?.find(w => w.word === word)?.says, w = show(word);
  if (own) return own;
  if (o.kind === 'build') return [`Στην ${w} είπε ${lamp ? 'ΝΑΙ' : 'ΟΧΙ'}, και έπρεπε να πει ${lamp ? 'ΟΧΙ' : 'ΝΑΙ'}.`];
  if (!o.letters) return [lamp ? `Βγήκε το ${w}, και δεν ανήκει στην L.` : `Το ${w} ανήκει στην L, και η γραμμή σου δεν το βγάζει.`];
  return [lamp ? `Βγήκε το ${word ? w : 'άδειο τρένο'}, και δεν το θέλω.` : `Το ${word ? w : 'άδειο τρένο'} το θέλω, και η γραμμή σου δεν το βγάζει.`];
};
/** What turns red when a drawing falls on a word: the arrow along which the word comes into a circle that stands for something else already, the socket of an arrow that is
    missing, or else the ring of the circle where it ends. (judge() of coast/village-play.js often blames a piece that this word never came to, and wants every arrow.) */
const red = (m, right, word) => {
  const first = examples(m), means = q => [...first[q]].reduce((r, l) => go(right, r, l), right.start);
  let q = m.start, r = right.start;
  for (const l of word) {
    const to = go(m, q, l); r = go(right, r, l);
    if (!to) return { socket: [q, l] };
    if (means(to) !== r) return { arrow: [q, l] };
    q = to;
  }
  return { final: q };
};

/* ---------- What reads them ---------- */
const WORDS = upTo(AB, 10), SHORT = WORDS.filter(w => w.length < 8), machine = x => typeof x === 'string' ? toNFA(parse(x, AB), AB) : x, has = o => o.language ? LANGUAGES[o.language].has : o.has;
const built = (o, w) => machine(w.fill ? o.hole.replace('□', w.fill) : w.built), about = o => `${o.id} (${o.who})`;
/** Words as somebody reads them aloud: a letter, a word of the language and ε count, a dash or a colon alone does not. */
const count = line => line.split(/\s+/).filter(t => /[\p{L}\p{N}]/u.test(t)).length;
/** The words on which what somebody brings is wrong. */
const holes = o => SHORT.filter(w => FA.accepts(machine(o.given), w) !== has(o)(w));
const lines = o => [...o.says, ...o.wish, ...(o.wrongs ?? []).flatMap(w => w.says), ...(o.help ?? []), o.remember, o.thanks, ...(o.found ? holes(o).map(o.found) : []), ...(o.tries ?? []).map(w => o.fine(w, FA.accepts(machine(o.given), w)))].filter(Boolean);
const make = ORDERS.filter(o => o.kind !== 'find'), find = ORDERS.filter(o => o.kind === 'find'), draw = ORDERS.filter(o => o.kind === 'build');
/** The same dice every time. */
const dice = seed => n => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.floor(((t ^ (t >>> 14)) >>> 0) / 4294967296 * n); };

test('ten orders: six of the village and four of the plain, one step of the ladder after the other, and nobody comes twice in a row', () => {
  assert.equal(new Set(ORDERS.map(o => o.id)).size, 10);
  const LADDER = ['find', 'arrows', 'part', 'circles', 'blank', 'paper'];
  for (const [region, n] of [['coast', 6], ['plain', 4]]) {
    const mine = ORDERS.filter(o => o.region === region);
    assert.equal(mine.length, n, region);
    mine.forEach((o, i) => { if (i) { assert.notEqual(o.who, mine[i - 1].who, `${about(o)} comes right after himself`); assert.ok(LADDER.indexOf(o.step) >= LADDER.indexOf(mine[i - 1].step), `${about(o)} is easier than the one before`); } });
    assert.equal(mine[0].step, 'find', `${region} begins with something nobody fails at`);
    assert.equal(mine.at(-1).step, 'paper', `${region} ends with the exam's own question`);
  }
  for (const o of ORDERS) assert.ok(o.language ? LANGUAGES[o.language] && LANGUAGES[o.language].asked.includes(o.asked) : o.signs && o.has && o.asked === null, `${about(o)}: its language`);
  for (const o of ORDERS) for (const other of ORDERS) if (o.who === other.who && o.letters && other.letters) assert.deepEqual(o.letters, other.letters, `${about(o)}: his letters mean something else in ${other.id}`);
  for (const o of ORDERS) { assert.ok(o.skills.length && o.skills.every(id => skill(id)), `${about(o)}: ${o.skills}`); assert.equal(o.skills.includes('exam-regular-answer'), o.step === 'paper', about(o)); }
});

test('the answer of every order has exactly the words of its language', () => {
  for (const o of ORDERS) {
    const m = machine(o.answer), bad = WORDS.find(w => FA.accepts(m, w) !== has(o)(w));
    assert.equal(bad, undefined, `${about(o)}: the answer and the language part at «${show(bad ?? '')}»`);
    for (const other of o.also ?? []) assert.equal(FA.differ(machine(other), m), null, `${about(o)}: ${other} is right too`);
    const L = LANGUAGES[o.language], theirs = L && (L.regex !== undefined ? toNFA(parse(L.regex, L.alphabet), L.alphabet) : L.machine);
    if (theirs) assert.equal(FA.differ(m, theirs), null, `${about(o)}: not what languages.js has for ${o.language}`);
  }
});

test('the words on the slip get the answer the slip says', () => {
  for (const o of ORDERS) {
    assert.ok(o.yes.length >= 2 && o.no.length >= 2, about(o));
    for (const w of o.yes) assert.ok(has(o)(w), `${about(o)}: ${show(w)} is not in`);
    for (const w of o.no) assert.ok(!has(o)(w), `${about(o)}: ${show(w)} is in`);
  }
});

test('a drawing has an arrow for every letter at every circle, no circle too many, and room on six places', () => {
  for (const o of ORDERS.filter(o => typeof o.answer !== 'string')) {
    assert.deepEqual(FA.problems(o.answer), [], about(o));
    assert.equal(FA.minimize(o.answer).states.length, o.answer.states.length, `${about(o)}: it can be done with fewer circles`);
    assert.ok(o.answer.states.length <= 6, about(o));
    for (const w of o.wrongs ?? []) assert.ok(w.built.states.length <= 6, `${about(o)}: ${w.what}`);
  }
});

test('every wrong answer falls first on the word that is written beside it, and there are three of them', () => {
  for (const o of make) {
    assert.equal(o.wrongs.length, 3, about(o));
    assert.equal(new Set(o.wrongs.map(w => w.word)).size, 3, `${about(o)}: three wrong answers, three different words`);
    for (const w of o.wrongs) {
      const d = FA.differ(built(o, w), machine(o.answer));
      assert.ok(d, `${about(o)}: «${w.what}» is right`);
      assert.equal(d.word, w.word, `${about(o)}: «${w.what}» falls on ${show(d.word)}`);
      assert.equal(d.a, w.lamp, `${about(o)}: what «${w.what}» says to ${show(w.word)}`);
      assert.equal(has(o)(w.word), !w.lamp);
    }
  }
});

test('what somebody brings is wrong first on the word to be found, right on what is tried before it, and whatever word shows it is a find', () => {
  for (const o of find) {
    const given = machine(o.given), d = FA.differ(given, machine(o.answer));
    assert.deepEqual([d.word, d.a], [o.word, o.lamp], about(o));
    assert.equal(o.tries.length, 3, about(o));
    for (const w of o.tries) assert.equal(FA.accepts(given, w), has(o)(w), `${about(o)}: it is wrong on ${show(w)} already`);
    assert.ok(holes(o).length > 20 && o.help.length === 2, about(o));
    for (const w of holes(o)) { assert.equal(FA.accepts(given, w), o.lamp, `${about(o)}: ${w} shows it the other way round`); assert.ok(o.found(w).includes(` ${w} `), `${about(o)}: ${w} is not named`); }
    if (o.written) assert.deepEqual(Object.keys(o.written).sort(), [...given.states].sort(), about(o));
  }
  /* As the document says it: all b before all a, and both of them · every train that ends in a and has no aa. */
  assert.deepEqual(find.map(holes), [w => /^b+a+$/.test(w), w => w.endsWith('a') && !w.includes('aa')].map(is => SHORT.filter(is)));
});

test('what lies there already is a part of the answer, and what is written on the circles covers it', () => {
  const [arrows, circles, part] = ['coast-2', 'coast-3', 'plain-2'].map(id => ORDERS.find(o => o.id === id)), key = m => m.join(' ');
  const all = new Set(arrows.answer.moves.map(key)), there = new Set(arrows.given.map(key)), open = [...all].filter(k => !there.has(k));
  assert.ok(arrows.given.every(m => all.has(key(m))) && open.length === 3);
  for (const w of arrows.wrongs) {
    const mine = new Set(w.built.moves.map(key));
    assert.ok(arrows.given.every(m => mine.has(key(m))), `${w.what}: an arrow that lay there is gone`);
    assert.equal(open.filter(k => !mine.has(k)).length, 1, `${w.what}: one arrow laid elsewhere, no more`);
  }
  assert.deepEqual(Object.keys(arrows.written).sort(), [...arrows.answer.states].sort());
  assert.equal(Object.keys(circles.written).length, 6);
  for (const w of [circles.answer, ...circles.wrongs.map(w => w.built)]) assert.ok(w.states.every(q => q in circles.written));
  assert.equal(part.hole.replace('□', part.fill), part.answer);
  for (const o of ORDERS.filter(o => o.means)) assert.deepEqual(Object.keys(o.means).sort(), [...o.answer.states].sort(), about(o));
});

test('no line has more than 14 words, no more than 45 come before he does something, and none blames him', () => {
  for (const o of ORDERS) {
    for (const l of lines(o)) assert.ok(count(l) <= 14, `${about(o)}: ${count(l)} words: ${l}`);
    assert.ok([...o.says, ...o.wish].reduce((n, l) => n + count(l), 0) <= 45, about(o));
    for (const l of [...(o.wrongs ?? []).flatMap(w => w.says), ...(o.help ?? []), o.remember, ...(o.found ? [o.found(o.word)] : [])].filter(Boolean)) assert.ok(!/λάθος|ξέχασες|πρόσεξε|πάλι/i.test(l), `${about(o)}: ${l}`);
    assert.ok(count(o.thanks) > 1 && o.stays, about(o));
    /* In this country nothing is broken, it is stuck (docs/feedback.md, 18 and 19). */
    for (const l of [...lines(o), ...Object.values(o.written ?? {}), ...Object.values(o.means ?? {})]) assert.ok(!/χάλασ/i.test(l), `${about(o)}: ${l}`);
  }
});

test('the sentence about a word says what happened to it, for the three likeliest and for every other word', () => {
  for (const o of make) for (const word of SHORT) {
    const lamp = !has(o)(word), own = o.wrongs.some(w => w.word === word), list = said(o, word, lamp), text = list.join(' ');
    if (o.kind === 'build') { const says = text.match(/είπε (ΝΑΙ|ΟΧΙ)/)?.[1]; assert.equal(says, lamp ? 'ΝΑΙ' : 'ΟΧΙ', `${about(o)}: ${text}`); }
    else assert.ok(lamp ? /Βγήκε/.test(text) && !/βγάζει|δεν βγαίν/.test(text) : /δεν (το )?βγάζει|δεν βγαίνει/.test(text), `${about(o)}: ${text}`);
    for (const l of list) assert.ok(count(l) <= 14, `${about(o)}: ${l}`);
    /* On stamped paper nothing is dressed: there the sentence names the word in letters. Elsewhere it may say it in the things of the person, and the word hangs beside the lamps. */
    if (o.step === 'paper' || !own) assert.ok(text.includes(word || (o.letters && o.kind === 'write' ? 'άδειο τρένο' : 'ε')), `${about(o)}: the word is not named: ${text}`);
  }
});

test('what turns red lies on the way of the word, and whoever repairs only that always comes to a right drawing', () => {
  const at = (o, i) => red(o.wrongs[i].built, o.answer, o.wrongs[i].word);
  assert.deepEqual(draw.map(o => [0, 1, 2].map(i => JSON.stringify(at(o, i)))), [
    ['{"arrow":["wants","a"]}', '{"arrow":["wants","a"]}', '{"arrow":["wants","b"]}'], ['{"arrow":["two","a"]}', '{"arrow":["none","b"]}', '{"arrow":["three","b"]}'],
    ['{"arrow":["q0","b"]}', '{"final":"q2"}', '{"arrow":["q3","a"]}'], ['{"arrow":["q1","a"]}', '{"arrow":["q1","b"]}', '{"final":"q0"}'], ['{"arrow":["q2","a"]}', '{"final":"q0"}', '{"final":"q2"}']]);
  const throws = dice(25), some = () => { const ids = Array.from({ length: 1 + throws(6) }, (_, i) => `s${i}`); return { alphabet: AB, states: ids, start: 's0', finals: ids.filter(() => throws(2)), moves: ids.flatMap(q => AB.filter(() => throws(5)).map(l => [q, l, ids[throws(ids.length)]])) }; };
  for (const o of draw) for (const start of [...o.wrongs.map(w => w.built), ...Array.from({ length: 80 }, some)]) {
    const m = structuredClone(start), R = o.answer;
    let d, n = 0;
    while ((d = FA.differ(m, R))) {
      assert.ok(n++ < 40, `${about(o)}: he goes round in a circle from ${JSON.stringify(start)}`);
      const x = red(m, R, d.word), way = [...d.word].reduce((w, l) => { const [q] = w.at(-1); return q ? [...w.slice(0, -1), [q, l], [go(m, q, l)]] : w; }, [[m.start]]);
      if (x.final) { assert.equal(way.at(-1)[0], x.final); m.finals = m.finals.includes(x.final) ? m.finals.filter(q => q !== x.final) : [...m.finals, x.final]; continue; }
      /* He lays this one arrow where it belongs: on a circle that stands for the right thing, or on an empty place. */
      const [q, l] = x.arrow ?? x.socket, first = examples(m), means = p => p in first ? [...first[p]].reduce((r, k) => go(R, r, k), R.start) : null, want = go(R, means(q), l);
      assert.ok(way.some(s => s[0] === q && s[1] === l), `${about(o)}: ${q} ${l} is not on the way of ${d.word}`);
      let to = m.states.find(p => means(p) === want);
      if (!to) m.states.push(to = `new${n}`);
      m.moves = [...m.moves.filter(([p, k]) => p !== q || k !== l), [q, l, to]];
    }
  }
});

test('every line, language, answer and wrong word stands in docs/practice.md as it is here', () => {
  const DOC = readFileSync(new URL('../docs/practice.md', import.meta.url), 'utf8'), blocks = DOC.split('\n## 8.')[1].split('\n## 9.')[0].split(/\n(?=\*\*\d+\. )/).slice(1), even = t => t.replace(/\s+/g, ' '), tight = t => t.replace(/\s/g, '');
  assert.equal(blocks.length, ORDERS.length);
  ORDERS.forEach((o, i) => {
    const b = even(blocks[i]), stands = (t, what) => assert.ok(b.includes(t), `${about(o)}: ${what} is not in the document: ${t}`);
    assert.ok(b.startsWith(`**${i + 1}. `), about(o));
    for (const l of [...o.says, ...o.wish, ...(o.help ?? []), o.remember, o.thanks, ...(o.found ? [o.found(o.word), o.fine(o.tries[0], FA.accepts(machine(o.given), o.tries[0]))] : [])].filter(Boolean)) stands(`«${l}»`, 'a line');
    /* A sentence that is the one before it with another word need not stand there twice. */
    (o.wrongs ?? []).forEach((w, k) => { const l = w.says.join(' '), twin = o.wrongs.slice(0, k).some(v => v.says.join(' ').replaceAll(` ${v.word} `, ` ${w.word} `) === l); stands(twin ? `το ίδιο, με το ${w.word}` : `«${l}»`, 'a line'); });
    /* The language, and the exam it is from. Where an earlier order has the same one, its number is enough. */
    const signs = q => q.language ? LANGUAGES[q.language].text : q.signs.replace('L = ', ''), same = ORDERS.findIndex(q => signs(q) === signs(o));
    if (same < i) stands(`Η γλώσσα της ${same + 1}.`, 'the language'); else { stands(signs(o), 'the language'); if (o.asked) stands(`(${asked(o.asked).replace(' · ', ', ')})`, 'the exam'); }
    for (const w of o.wrongs ?? [o]) stands(`**${show(w.word)}**`, 'a word');
    for (const e of [o.found ? null : o.answer, o.given, o.hole, ...(o.wrongs ?? []).flatMap(w => [w.fill, w.built])]) if (typeof e === 'string') assert.ok(tight(b).includes(tight(e)), `${about(o)}: ${e} is not in the document`);
    /* The arrows as the document tells them: a: q_0→q_1, q_2→q_3. b: … The others are loops. */
    const told = b.match(/a: ([^.]*)\. b: ([^.]*)\. Τα άλλα θηλιές/)?.slice(1).map(x => Object.fromEntries(x.replaceAll('_', '').split(', ').map(m => m.split('→'))));
    if (told) assert.deepEqual(o.answer.states.flatMap(q => AB.map((l, k) => [q, l, told[k][q] ?? q])), o.answer.moves, `${about(o)}: other arrows in the document`);
    assert.equal(!!told, ['coast-4', 'coast-5'].includes(o.id), `${about(o)}: its arrows`);
    for (const words of Object.values(o.written ?? {})) stands(`«${words}»`, 'a circle');
    for (const words of Object.values(o.means ?? {})) stands(words, 'what a circle remembers');
  });
});
