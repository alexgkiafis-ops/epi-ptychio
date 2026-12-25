/* The first ten orders of the workshops (docs/practice.md, 8), as data, and what holds them against src/theory: the answer of each has exactly the words of its
   language, every wrong answer falls first on the word that is written beside it, a drawing or a line that somebody brings is wrong first on the word to be found,
   and no line that is said has more than 14 words. Whoever changes an order changes it here and in the document.

   Whoever builds src/courses/k25/practice/orders.js moves ORDERS there as it is and imports it here: the tests stay.

   An order
     id  region 'coast' | 'plain'   who: as the place calls him (SAY of coast/life.js, WHO of plain/index.js)
     kind    'find'   a drawing or a line lies there, and he says the shortest word on which it is wrong       given, word, lamp, tries, fine(word, lamp), found
             'build'  circles and arrows                                                                       wrongs [{ what, built, word, lamp, says }]
             'write'  a line from tiles                                                                        wrongs [{ what, built | fill, word, lamp, says }]
     step    how much lies there already: 'find' · 'arrows' (written circles, some arrows) · 'circles' (written circles, more than are needed) · 'blank' · 'part' (a line with a hole) ·
             'paper' (a question of a past exam on stamped paper, no trial)
     letters { a, b } what the two letters are, the same for this thing in every order      asks: the board over ΝΑΙ and ΟΧΙ
     language  an id of src/theory/languages.js, or has(word) with signs: how the exam writes it        asked: the exam it comes from, as languages.js writes it
     says    what he says in the talk box, the first time        wish    what stands on the strip while he works        yes, no: words on the slip
     answer  a machine of automata.js, or the text of an expression: exactly the language. lamp: what the wrong thing says to the word (for a line: does it make it)
     written { circle: words }   means { circle: what it remembers }, in ink when it is right      remember: the help after the second trial that fell      thanks, stays */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as FA from '../src/theory/automata.js';
import { parse, toNFA } from '../src/theory/regex.js';
import { LANGUAGES } from '../src/theory/languages.js';
import { show, upTo } from '../src/theory/words.js';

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
    says: ['Εσύ έφτιαξες τα διόδια; Κοίτα και την καφετιέρα μου.', 'Ζωγράφισα το παλιό της σχέδιο, όπως το θυμόμουν.'],
    wish: ['Πρέπει να λέει ΝΑΙ όταν μπήκε και καφές και ζάχαρη.', 'Κάπου κάνει λάθος. Περπάτα μια λέξη που το δείχνει.'],
    yes: ['ab', 'ba', 'aab'], no: ['', 'a', 'bb'], answer: SWEET,
    written: { none: 'Τίποτα ακόμα', coffee: 'Μπήκε καφές', both: 'Μπήκαν και τα δύο' },
    given: dfa('none', ['both'], { none: ['coffee', 'none'], coffee: ['coffee', 'both'], both: ['both', 'both'] }),
    word: 'ba', lamp: false, found: 'Στην ba είπε ΟΧΙ. Έχει όμως και ζάχαρη και καφέ!',
    tries: ['ab', 'a', 'b'], fine: (w, lamp) => `Στην ${show(w)} είπε ${lamp ? 'ΝΑΙ' : 'ΟΧΙ'}, και σωστά. Ψάξε άλλη.`,
    help: ['Δοκίμασε τις μικρές λέξεις με τη σειρά: ε, a, b, aa, ab, ba.', 'Ρίξε πρώτα ζάχαρη και μετά καφέ.'],
    thanks: 'Αυτό ήταν! Φέρνω την καφετιέρα, να της το φτιάξεις σωστά.', stays: 'Το σχέδιό του κρέμεται στον τοίχο του εργαστηρίου, με το «ba» από κάτω.' },

  { id: 'coast-2', region: 'coast', who: 'washing', kind: 'build', step: 'arrows', letters: WASH, asks: 'Βγήκαν καθαρά;', language: 'bAfterA', asked: '2018-06 1α',
    says: ['Το πλυντήριό μου έχει τρία λαμπάκια. Τα έγραψα στους κύκλους.'],
    wish: ['Μετά από κάθε πλύση θέλει αμέσως ένα ξέβγαλμα. Αλλιώς μένει σαπούνι.'],
    yes: ['', 'b', 'ab', 'abab'], no: ['a', 'aab', 'ba'], answer: RINSE,
    written: { clean: 'Καθαρά', wants: 'Θέλει ξέβγαλμα', soap: 'Έμεινε σαπούνι' },
    given: [['clean', 'b', 'clean'], ['soap', 'a', 'soap'], ['soap', 'b', 'soap']],
    wrongs: [
      { what: 'η δεύτερη πλύση μένει στο «Θέλει ξέβγαλμα»', built: dfa('clean', ['clean'], { clean: ['wants', 'clean'], wants: ['wants', 'clean'], soap: ['soap', 'soap'] }), word: 'aab', lamp: true,
        says: ['Δύο πλύσεις, ένα ξέβγαλμα, και είπε ΝΑΙ. Η πρώτη πλύση έμεινε χωρίς.'] },
      { what: 'η δεύτερη πλύση γυρίζει στο «Καθαρά»', built: dfa('clean', ['clean'], { clean: ['wants', 'clean'], wants: ['clean', 'clean'], soap: ['soap', 'soap'] }), word: 'aa', lamp: true,
        says: ['Έκανα δύο πλύσεις στη σειρά, και είπε ΝΑΙ. Ξέβγαλμα δεν έγινε.'] },
      { what: 'το ξέβγαλμα μένει στο «Θέλει ξέβγαλμα»', built: dfa('clean', ['clean'], { clean: ['wants', 'clean'], wants: ['soap', 'wants'], soap: ['soap', 'soap'] }), word: 'ab', lamp: false,
        says: ['Έκανα πλύση και ξέβγαλμα, και είπε ΟΧΙ. Τα ρούχα όμως είναι καθαρά.'] }],
    remember: 'Αν έρθει πλύση πάνω σε πλύση, το σαπούνι δεν φεύγει πια.',
    thanks: 'Μοσχομύρισαν! Να ’σαι καλά.', stays: 'Δεύτερο σκοινί με μπουγάδα στον κεντρικό δρόμο.' },

  { id: 'coast-3', region: 'coast', who: 'harbour', kind: 'build', step: 'circles', letters: BOATS, asks: 'Όλα καλά στο λιμάνι;', asked: null,
    has: w => { let n = 0; for (const c of w) { n += c === 'a' ? 1 : -1; if (n < 0 || n > 2) return false; } return true; },
    signs: 'L = {w ∈ {a,b}* | σε κάθε πρόθεμα της w τα a είναι όσα τα b, ή ένα ή δύο περισσότερα}',
    says: ['Γύρισαν όλες οι βάρκες μαζί, και ο μετρητής του λιμανιού κόλλησε.', 'Για τις ξένες βάρκες έχω δύο θέσεις.'],
    wish: ['Θέλω ΟΧΙ αν μπει τρίτη, ή αν βγει βάρκα που δεν μπήκε.'],
    yes: ['', 'a', 'aab', 'abab'], no: ['b', 'aaa', 'abb'], answer: PORT,
    written: { none: 'Καμία μέσα', one: 'Μία μέσα', two: 'Δύο μέσα', off: 'Χάλασε το μέτρημα', three: 'Τρεις μέσα', just: 'Μόλις μπήκε μία' },
    wrongs: [
      { what: 'η τρίτη βάρκα μένει στο «Δύο μέσα»', built: dfa('none', ['none', 'one', 'two'], { none: ['one', 'off'], one: ['two', 'none'], two: ['two', 'one'], off: ['off', 'off'] }), word: 'aaa', lamp: true,
        says: ['Μπήκε και τρίτη βάρκα, και είπε ΝΑΙ. Πού θα δέσει;'] },
      { what: 'το b στο «Καμία μέσα» γυρίζει στον ίδιο κύκλο', built: dfa('none', ['none', 'one', 'two'], { none: ['one', 'none'], one: ['two', 'none'], two: ['off', 'one'], off: ['off', 'off'] }), word: 'b', lamp: true,
        says: ['Έβγαλα βάρκα από άδειο λιμάνι, και είπε ΝΑΙ. Ποια βάρκα έφυγε;'] },
      { what: 'διπλός μόνο ο «Καμία μέσα»', built: dfa('none', ['none'], { none: ['one', 'off'], one: ['two', 'none'], two: ['off', 'one'], off: ['off', 'off'] }), word: 'a', lamp: false,
        says: ['Μπήκε μία βάρκα, και είπε ΟΧΙ. Έχω όμως δύο θέσεις.'] }],
    remember: 'Εγώ μετράω πόσες είναι μέσα: καμία, μία ή δύο. Τίποτα άλλο.',
    thanks: 'Τώρα μετράει μόνος του. Βρήκα ώρα να βάψω τη βάρκα μου.', stays: 'Μια ξένη βάρκα, με άλλο χρώμα, δένει στην πρώτη θέση.' },

  { id: 'coast-4', region: 'coast', who: 'cafe', kind: 'build', step: 'blank', letters: COFFEE, asks: 'Είναι γλυκός;', language: 'bothLetters', asked: '2014-07 1α',
    says: ['Έφερα την καφετιέρα. Τώρα φτιάξ’ της το σχέδιο από την αρχή.'],
    wish: ['Θέλω ΝΑΙ μόνο στον γλυκό: έχει και καφέ και ζάχαρη.'],
    yes: ['ab', 'ba', 'aab'], no: ['', 'a', 'bb'], answer: SWEET,
    means: { q0: 'τίποτα ακόμα', q1: 'μόνο καφές', q2: 'μόνο ζάχαρη', q3: 'και τα δύο' },
    wrongs: [
      { what: 'τρεις κύκλοι στη σειρά, όπως το παλιό του σχέδιο', built: dfa('q0', ['q2'], { q0: ['q1', 'q0'], q1: ['q1', 'q2'], q2: ['q2', 'q2'] }), word: 'ba', lamp: false,
        says: ['Έριξα ζάχαρη, μετά καφέ, και είπε ΟΧΙ. Έχει όμως και τα δύο.'] },
      { what: 'ένας κύκλος για κάθε κουταλιά, ό,τι κι αν είναι', built: dfa('q0', ['q2'], { q0: ['q1', 'q1'], q1: ['q2', 'q2'], q2: ['q2', 'q2'] }), word: 'aa', lamp: true,
        says: ['Έριξα δύο καφέδες, και είπε ΝΑΙ. Ζάχαρη δεν μπήκε.'] },
      { what: 'από το «και τα δύο» τα βέλη φεύγουν ξανά', built: dfa('q0', ['q3'], { q0: ['q1', 'q2'], q1: ['q1', 'q3'], q2: ['q3', 'q2'], q3: ['q1', 'q2'] }), word: 'aba', lamp: false,
        says: ['Έριξα καφέ, ζάχαρη, καφέ, και είπε ΟΧΙ. Η ζάχαρη είναι ακόμα μέσα.'] }],
    remember: 'Εγώ θυμάμαι δύο πράγματα: αν μπήκε καφές, και αν μπήκε ζάχαρη.',
    thanks: 'Γλυκός, όπως πρέπει! Πέρνα από το καφενείο, κερνάω.', stays: 'Τραπέζια κάτω από τον πλάτανο. Στον πίνακα του καφενείου, με κιμωλία: «ΓΛΥΚΟΣ».' },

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
    thanks: 'Ούτε ίχνος σαπούνι. Σου χρωστάω ένα γλυκό του κουταλιού.', stays: 'Γλάστρες στο περβάζι της και ανοιχτά παντζούρια.' },

  { id: 'coast-6', region: 'coast', who: 'harbour', kind: 'build', step: 'paper', letters: null, asks: null, language: 'atMostTwoA', asked: '2012-02 1α',
    says: ['Ένας φοιτητής ξέχασε αυτό το χαρτί στο παγκάκι μου.'],
    wish: ['Γράψ’ το του όπως ζητάει, χωρίς δοκιμή. Θα το βρει έτοιμο.'],
    yes: ['', 'b', 'aba', 'bab'], no: ['aaa', 'abaa'], answer: TWO,
    means: { q0: 'κανένα a', q1: 'ένα a', q2: 'δύο a', q3: 'πάνω από δύο' },
    wrongs: [
      { what: 'τρεις κύκλοι, και το τρίτο a μένει στον τελευταίο', built: dfa('q0', ['q0', 'q1', 'q2'], { q0: ['q1', 'q0'], q1: ['q2', 'q1'], q2: ['q2', 'q2'] }), word: 'aaa', lamp: true,
        says: ['Στην aaa είπε ΝΑΙ. Η aaa έχει τρία a.'] },
      { what: 'διπλός μόνο ο κύκλος «δύο a»', built: dfa('q0', ['q2'], { q0: ['q1', 'q0'], q1: ['q2', 'q1'], q2: ['q3', 'q2'], q3: ['q3', 'q3'] }), word: '', lamp: false,
        says: ['Στην ε είπε ΟΧΙ. Κανένα a είναι λιγότερα από δύο.'] },
      { what: '«το πολύ δύο» σαν «λιγότερα από δύο»', built: dfa('q0', ['q0', 'q1'], { q0: ['q1', 'q0'], q1: ['q2', 'q1'], q2: ['q2', 'q2'] }), word: 'aa', lamp: false,
        says: ['Στην aa είπε ΟΧΙ. Το πολύ δύο σημαίνει και ακριβώς δύο.'] }],
    remember: 'Μέτρα τα a όπως μετράω τις βάρκες: κανένα, ένα, δύο, πάρα πολλά.',
    thanks: 'Σωστό, και χωρίς δοκιμή! Το αφήνω στο παγκάκι, να το βρει.', stays: 'Το χαρτί, σφραγισμένο, στο παγκάκι της προκυμαίας. Στην «Πρόοδο»: «Φεβ 2012 · 1α: γραμμένο, χωρίς δοκιμή».' },

  /* ---------- Κάμπος: the telegraph and the fifth line. A train is a word, whoever asks ---------- */
  { id: 'plain-1', region: 'plain', who: 'driver', kind: 'find', step: 'find', letters: TRAIN, asks: 'Το τραβάει η μηχανή;', asked: null,
    has: w => !w.includes('aa'), signs: 'L = {w ∈ {a,b}* | μέσα στη w δεν υπάρχει το aa}',
    says: ['Δύο φορτία κολλητά δεν τα τραβάω. Σπάει ο γάντζος.', 'Έγραψα μόνος μου ποια τρένα παίρνω. Κάποιο σωστό τρένο λείπει.'],
    wish: ['Γράψε ένα τρένο που το τραβάω, και η γραμμή μου δεν το βγάζει.'],
    yes: ['', 'a', 'ab', 'bab'], no: ['aa', 'baa'], answer: '(b ∪ ab)*(a ∪ ε)',
    given: '(b ∪ ab)*', word: 'a', lamp: false, found: 'Το a είναι ένα φορτίο μόνο του. Το τραβάω, και λείπει!',
    tries: ['b', 'ab', 'aa'], fine: (w, lamp) => lamp ? `Το ${show(w)} το βγάζει, και το τραβάω. Ψάξε άλλο.` : `Το ${show(w)} δεν το βγάζει, και σωστά. Ψάξε άλλο.`,
    help: ['Δοκίμασε τα μικρά τρένα με τη σειρά: ε, a, b, aa, ab, ba.', 'Βάλε το φορτίο τελευταίο.'],
    thanks: 'Αυτό ήταν. Σβήνω τη γραμμή μου. Γράψ’ τη εσύ σωστά.', stays: 'Η γραμμή του μένει στην πινακίδα της πέμπτης γραμμής, με το «a» από κάτω.' },

  { id: 'plain-2', region: 'plain', who: 'carter', kind: 'write', step: 'part', letters: TRAIN, asks: 'Χωράει το κάρο;', language: 'twoBAfterA', asked: '2019-06 1α',
    says: ['Φορτώνω τα ψάρια στα βαγόνια του φορτίου, με το κάρο.'],
    wish: ['Μετά από κάθε φορτίο θέλω τουλάχιστον δύο βαγόνια επιβάτες.', 'Αλλιώς το κάρο μου δεν χωράει δίπλα στο επόμενο φορτίο.'],
    yes: ['', 'b', 'abb', 'babb'], no: ['a', 'ab', 'aabb'], hole: '(b ∪ □)*', fill: 'abb', answer: '(b ∪ abb)*',
    wrongs: [
      { what: 'ένα βαγόνι επιβάτες αντί για δύο', fill: 'ab', word: 'ab', lamp: true, says: ['Βγήκε το ab. Μετά το φορτίο έχει μόνο ένα βαγόνι επιβάτες.'] },
      { what: 'το φορτίο μόνο του', fill: 'a', word: 'a', lamp: true, says: ['Βγήκε το a. Ένα φορτίο μόνο του, χωρίς επιβάτες πίσω του.'] },
      { what: 'οι επιβάτες πριν από το φορτίο', fill: 'bba', word: 'abb', lamp: false, says: ['Το abb το θέλω και δεν βγαίνει. Οι επιβάτες μπαίνουν μετά το φορτίο.'] }],
    remember: 'Το κομμάτι που λείπει είναι ένα φορτίο μαζί με τους επιβάτες του.',
    thanks: 'Τώρα χωράει το κάρο. Τα ψάρια φεύγουν σήμερα.', stays: 'Τα κασόνια με τα ψάρια είναι πάνω στο βαγόνι του φορτίου.' },

  { id: 'plain-3', region: 'plain', who: 'driver', kind: 'write', step: 'blank', letters: TRAIN, asks: 'Το τραβάει η μηχανή;', asked: null,
    has: w => !w.includes('aa'), signs: 'L = {w ∈ {a,b}* | μέσα στη w δεν υπάρχει το aa}',
    says: [], wish: ['Δύο φορτία κολλητά δεν τα τραβάω. Γράψε ποια τρένα παίρνω.'],
    yes: ['', 'a', 'ab', 'bab'], no: ['aa', 'baa'], answer: '(b ∪ ab)*(a ∪ ε)', also: ['(a ∪ ε)(b ∪ ba)*'],
    wrongs: [
      { what: 'η δική του γραμμή: λείπει το a στο τέλος', built: '(b ∪ ab)*', word: 'a', lamp: false, says: ['Ένα φορτίο μόνο του το τραβάω. Η γραμμή σου δεν το βγάζει.'] },
      { what: 'όλα τα τρένα', built: '(a ∪ b)*', word: 'aa', lamp: true, says: ['Βγήκε το aa: δύο φορτία κολλητά. Αυτό δεν το τραβάω.'] },
      { what: 'το a στο τέλος μπαίνει πάντα', built: '(b ∪ ab)*a', word: '', lamp: false, says: ['Και το άδειο τρένο το τραβάω. Η γραμμή σου δεν το βγάζει.'] }],
    remember: 'Κάθε φορτίο θέλει επιβάτες πίσω του. Μόνο το τελευταίο μένει μόνο του.',
    thanks: 'Αυτά τα τραβάω όλα. Σφύριξε όποτε θες.', stays: 'Η πινακίδα της πέμπτης γραμμής κρατάει την έκφρασή του. Στην τρίτη γραμμή ένα τρενάκι b a b a.' },

  { id: 'plain-4', region: 'plain', who: 'reaper', kind: 'write', step: 'paper', letters: null, asks: null, language: 'noAbb', asked: '2021-06-1500 1α',
    says: ['Το πήρε ο αέρας από το τρένο και έπεσε στα στάχυα μου.'],
    wish: ['Γράψ’ το όπως ζητάει, χωρίς δοκιμή. Όποιος το έχασε θα το ψάχνει.'],
    yes: ['', 'b', 'ab', 'ba', 'aab'], no: ['abb', 'babb'], answer: 'b*(a ∪ ab)*',
    wrongs: [
      { what: 'χωρίς τα b μπροστά', built: '(a ∪ ab)*', word: 'b', lamp: false, says: ['Το b δεν έχει μέσα abb, και η γραμμή σου δεν το βγάζει.'] },
      { what: 'η γραμμή του σταθμού, που είναι για το «χωρίς ab»', built: 'b*a*', word: 'ab', lamp: false, says: ['Το ab δεν έχει μέσα abb, και η γραμμή σου δεν το βγάζει.'] },
      { what: 'τα b στο τέλος αντί για την αρχή', built: '(a ∪ ab)*b*', word: 'ba', lamp: false, says: ['Το ba δεν έχει μέσα abb, και η γραμμή σου δεν το βγάζει.'] }],
    remember: 'Πρώτα όσα b θέλεις. Μετά, κάθε a παίρνει το πολύ ένα b.',
    thanks: 'Σωστό, και χωρίς δοκιμή! Το κρεμάω στο σκιάχτρο, να το βρει.', stays: 'Το χαρτί κρέμεται στο σκιάχτρο. Στην «Πρόοδο»: «Ιούν 2021 (15:00) · 1α: γραμμένο, χωρίς δοκιμή».' }
];

/* ---------- What reads them ---------- */
const WORDS = upTo(AB, 10), machine = x => typeof x === 'string' ? toNFA(parse(x, AB), AB) : x, has = o => o.language ? LANGUAGES[o.language].has : o.has;
const built = (o, w) => machine(w.fill ? o.hole.replace('□', w.fill) : w.built), about = o => `${o.id} (${o.who})`;
/** Words as somebody reads them aloud: a letter, a word of the language and ε count, a dash or a colon alone does not. */
const count = line => line.split(/\s+/).filter(t => /[\p{L}\p{N}]/u.test(t)).length;
const lines = o => [...o.says, ...o.wish, ...(o.wrongs ?? []).flatMap(w => w.says), ...(o.help ?? []), o.remember, o.thanks, o.found, ...(o.tries ?? []).map(w => o.fine(w, FA.accepts(machine(o.given), w)))].filter(Boolean);
const make = ORDERS.filter(o => o.kind !== 'find'), find = ORDERS.filter(o => o.kind === 'find');

test('ten orders: six of the village and four of the plain, and nobody comes twice in a row', () => {
  assert.equal(new Set(ORDERS.map(o => o.id)).size, 10);
  for (const [region, n] of [['coast', 6], ['plain', 4]]) {
    const mine = ORDERS.filter(o => o.region === region);
    assert.equal(mine.length, n, region);
    mine.forEach((o, i) => i && assert.notEqual(o.who, mine[i - 1].who, `${about(o)} comes right after himself`));
    assert.equal(mine[0].step, 'find', `${region} begins with something nobody fails at`);
    assert.equal(mine.at(-1).step, 'paper', `${region} ends with the exam's own question`);
  }
  for (const o of ORDERS) assert.ok(o.language ? LANGUAGES[o.language] && LANGUAGES[o.language].asked.includes(o.asked) : o.signs && o.has && o.asked === null, `${about(o)}: its language`);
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

test('what somebody brings is wrong first on the word to be found, and right on what is tried before it', () => {
  for (const o of find) {
    const given = machine(o.given), d = FA.differ(given, machine(o.answer));
    assert.deepEqual([d.word, d.a], [o.word, o.lamp], about(o));
    assert.equal(o.tries.length, 3, about(o));
    for (const w of o.tries) assert.equal(FA.accepts(given, w), has(o)(w), `${about(o)}: it is wrong on ${show(w)} already`);
    assert.ok(o.found.includes(o.word) && o.help.length === 2, about(o));
    if (o.written) assert.deepEqual(Object.keys(o.written).sort(), [...given.states].sort(), about(o));
  }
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
  for (const o of [circles]) for (const w of [o.answer, ...o.wrongs.map(w => w.built)]) assert.ok(w.states.every(q => q in o.written));
  assert.equal(part.hole.replace('□', part.fill), part.answer);
  for (const o of ORDERS.filter(o => o.means)) assert.deepEqual(Object.keys(o.means).sort(), [...o.answer.states].sort(), about(o));
});

test('no line has more than 14 words, no more than 45 come before he does something, and none blames him', () => {
  for (const o of ORDERS) {
    for (const l of lines(o)) assert.ok(count(l) <= 14, `${about(o)}: ${count(l)} words: ${l}`);
    assert.ok([...o.says, ...o.wish].reduce((n, l) => n + count(l), 0) <= 45, about(o));
    for (const l of [...(o.wrongs ?? []).flatMap(w => w.says), ...(o.help ?? []), o.remember, o.found].filter(Boolean)) assert.ok(!/λάθος|ξέχασες|πρόσεξε|πάλι/i.test(l), `${about(o)}: ${l}`);
    assert.ok(count(o.thanks) > 1 && o.stays, about(o));
  }
});

test('the sentence about a word says what happened to it', () => {
  for (const o of make) for (const w of o.wrongs) {
    const said = w.says.join(' ');
    if (o.kind === 'build') assert.ok(said.includes(w.lamp ? 'ΝΑΙ' : 'ΟΧΙ') && !said.includes(w.lamp ? 'ΟΧΙ' : 'ΝΑΙ'), `${about(o)}: ${said}`);
    else assert.ok(w.lamp ? /Βγήκε/.test(said) && !/δεν (το )?βγά|δεν βγαίν/.test(said) : /δεν (το )?βγάζει|δεν βγαίνει/.test(said), `${about(o)}: ${said}`);
    /* On stamped paper nothing is dressed: there the sentence names the word in letters. Elsewhere it says it in the things of the person, and the word hangs on the post. */
    if (o.step === 'paper') assert.ok(said.includes(show(w.word)), `${about(o)}: the word is not named: ${said}`);
  }
});
