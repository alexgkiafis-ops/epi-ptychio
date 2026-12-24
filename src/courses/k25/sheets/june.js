/* Question 1(α) of June 2026, as the player writes it on the floor of the tolls (docs/places/coast.md, 6, moment 10). The formula is word for word that
   of the exam, the wording round it is ours. Every sentence here is checked against the machine, and stands in docs/script.md: test/paper.test.js. For src/ui/exam.js:

     id        under this name the place remembers how far he has got, and «Πρόοδος» finds the finished sheet (list.js): it is the name of its award
     formula   the pieces of the line, [id, text]. steps: which come with each E, and the pencil note that comes with them. id 'set' stands twice: both brackets come together
     plaque    the notice of the tolls, that slides over the piece `over`      asks   the question, pieces with an id have a note too
     terms     what the exam calls the circle that is asked for, for whoever never heard it
     names     what the circles are called on paper                            blank  the arrows that he draws himself, [from, to], in this order
     wrong     what is said when a circle is not the start or not a final. word: what the dot reads to show it, start: from where. Without one for a circle: tells() of flat.js finds a word
     because   why this word has to get its ΝΑΙ or its ΟΧΙ, from the rule itself
     help      the same mistake again, by what was asked ('start', 'finals', 'open b'): the second time the rule in the words of the tolls, the third time the circle */
export const JUNE_1A = {
  id: 'june-1a', head: 'Θεωρία Υπολογισμού', title: 'Θέμα 1(α)', points: '15 μονάδες', stamp: 'ΙΟΥΝ 2026',
  given: 'Έστω η γλώσσα',
  formula: [['L', 'L'], ['is', ' = '], ['set', '{'], ['w', 'w'], ['in', ' ∈ '], ['all', '{a,b}* '], ['bar', '| '], ['rule', 'κάθε a στην w εμφανίζεται αμέσως μετά από b'], ['set', '}']],
  steps: [
    { show: ['L', 'is', 'set'], note: ['L = {…}', 'L λέγεται η γλώσσα: όλες οι λέξεις που παίρνουν ΝΑΙ'] },
    { show: ['w', 'in', 'all'], note: ['w ∈ {a,b}*', 'κάθε λέξη w με γράμματα a και b, ακόμα και η κενή λέξη ε'] },
    { show: [], note: ['λέξη', 'ό,τι έγινε στα διόδια, με τη σειρά. Η ba λέει: κάποιος πλήρωσε και μετά πέρασε'] },
    { show: ['bar', 'rule'], note: ['|', 'που ακολουθεί αυτόν τον κανόνα'] }
  ],
  over: 'rule', plaque: 'κάθε a αμέσως μετά από b', same: 'Είναι ο κανόνας των διοδίων: κάθε πέρασμα αμέσως μετά από πληρωμή.',
  asks: [[null, 'Είναι η L '], ['regular', 'κανονική'], [null, '; Αν ναι, δώσε '], ['regex', 'κανονική έκφραση'], [null, ' ή αυτόματο. Αν όχι, απόδειξέ το.']],
  asked: [['κανονική', 'τη δέχεται ένα πεπερασμένο αυτόματο: οι καταστάσεις του δεν είναι άπειρες'], ['κανονική έκφραση', 'ένας άλλος τρόπος, για πιο μετά. Εμείς δίνουμε αυτόματο']],
  names: { locked: 'q_0', open: 'q_1', alarm: 'q_2' }, named: 'Οι τρεις κύκλοι των διοδίων. Στο χαρτί οι καταστάσεις λέγονται q_0, q_1 και q_2.',
  terms: { start: 'Αρχική λέγεται ο κύκλος με το >. Από εκεί ξεκινάει κάθε λέξη.', finals: 'Τελικές λέγονται οι διπλοί κύκλοι. Όποια λέξη τελειώνει εκεί παίρνει ΝΑΙ: είναι αποδεκτή.' },
  blank: [['open', 'open'], ['locked', 'alarm'], ['alarm', 'alarm']],
  wrong: {
    start: {
      open: { word: 'a', says: 'Αν ξεκινούσε από το q_1, η a θα ήταν αποδεκτή. Πριν από το a δεν υπάρχει b, άρα πρέπει να πάρει ΟΧΙ.' },
      alarm: { word: '', says: 'Αν ξεκινούσε από το q_2, η κενή λέξη ε δεν θα ήταν αποδεκτή. Δεν έχει κανένα a, άρα πρέπει να πάρει ΝΑΙ.' }
    },
    final: { alarm: { word: 'a', says: 'Έτσι, η a θα ήταν αποδεκτή. Πριν από το a δεν υπάρχει b, άρα πρέπει να πάρει ΟΧΙ.' } }
  },
  because(word) {
    const bad = [...word].findIndex((l, i) => l === 'a' && word[i - 1] !== 'b'), many = word.split('a').length > 2;
    if (!word.includes('a')) return 'Δεν έχει κανένα a, άρα πρέπει να πάρει ΝΑΙ.';
    if (bad < 0) return `${many ? 'Κάθε a της' : 'Το a της'} είναι αμέσως μετά από b, άρα πρέπει να πάρει ΝΑΙ.`;
    return `${bad ? 'Ένα a της δεν είναι αμέσως μετά από b' : `Πριν από το ${many ? 'πρώτο ' : ''}a δεν υπάρχει b`}, άρα πρέπει να πάρει ΟΧΙ.`;
  },
  help: {
    start: ['Στα διόδια, πριν έρθει κανείς, η μπάρα είναι κάτω.', 'Πάμε μαζί. Η αρχική είναι το q_0.'],
    finals: ['Στον «Συναγερμό» κάποιος πέρασε χωρίς να πληρώσει. Άρα εκεί η απάντηση είναι ΟΧΙ.', 'Πάμε μαζί. Τελικές είναι το q_0 και το q_1.'],
    'open b': ['Στα διόδια, η μπάρα είναι πάνω και κάποιος πληρώνει ξανά. Μένει πάνω.', 'Πάμε μαζί. Το βέλος b από το q_1 γυρίζει στο q_1.'],
    'locked a': ['Στα διόδια, η μπάρα είναι κάτω και κάποιος περνάει χωρίς να πληρώσει. Χτυπάει συναγερμός.', 'Πάμε μαζί. Το βέλος a από το q_0 πάει στο q_2.'],
    'alarm a': ['Στα διόδια, χτυπάει συναγερμός και κάποιος περνάει. Ο συναγερμός δεν σταματάει με τίποτα.', 'Πάμε μαζί. Το βέλος a από το q_2 γυρίζει στο q_2.'],
    'alarm b': ['Στα διόδια, χτυπάει συναγερμός και κάποιος πληρώνει. Ο συναγερμός δεν σταματάει με τίποτα.', 'Πάμε μαζί. Το βέλος b από το q_2 γυρίζει στο q_2.']
  },
  answer: 'Ναι, είναι κανονική, γιατί τη δέχεται αυτό το πεπερασμένο αυτόματο:'
};
