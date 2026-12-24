/* Question 1(α) of June 2026, as the player writes it on the floor of the tolls (docs/places/coast.md, 6, moment 10). The formula is word for word that
   of the exam, the wording round it is ours. Every sentence here is checked against the machine in test/paper.test.js. For src/ui/exam.js:

     formula   the pieces of the line, [id, text]. steps: which come with each E, and the pencil note that comes with them. id 'set' stands twice: both brackets come together
     plaque    the notice of the tolls, that slides over the piece `over`      asks   the question, pieces with an id have a note too
     names     what the circles are called on paper                            blank  the arrows that he draws himself, [from, to], in this order
     wrong     what is said when a circle is not the start or not a final. word: what the dot reads to show it, start: from where. Without one for a circle: tells() of flat.js finds a word */
export const JUNE_1A = {
  head: 'Θεωρία Υπολογισμού', title: 'Θέμα 1(α)', points: '15 μονάδες', stamp: 'ΙΟΥΝ 2026',
  given: 'Έστω η γλώσσα',
  formula: [['L', 'L'], ['is', ' = '], ['set', '{'], ['w', 'w'], ['in', ' ∈ '], ['all', '{a,b}* '], ['bar', '| '], ['rule', 'κάθε a στην w εμφανίζεται αμέσως μετά από b'], ['set', '}']],
  steps: [
    { show: ['L', 'is', 'set'], note: ['L = {…}', 'L λέγεται η γλώσσα: όλες οι λέξεις που παίρνουν ΝΑΙ'] },
    { show: ['w', 'in', 'all'], note: ['w ∈ {a,b}*', 'κάθε λέξη w με γράμματα a και b, ακόμα και η κενή λέξη ε'] },
    { show: ['bar', 'rule'], note: ['|', 'που ακολουθεί αυτόν τον κανόνα'] }
  ],
  over: 'rule', plaque: 'κάθε a αμέσως μετά από b', same: 'Είναι ο κανόνας των διοδίων: κάθε πέρασμα αμέσως μετά από πληρωμή.',
  asks: [[null, 'Είναι η L '], ['regular', 'κανονική'], [null, '; Αν ναι, δώσε '], ['regex', 'κανονική έκφραση'], [null, ' ή αυτόματο. Αν όχι, απόδειξέ το.']],
  asked: [['κανονική', 'τη δέχεται ένα πεπερασμένο αυτόματο: οι καταστάσεις του είναι μετρημένες'], ['κανονική έκφραση', 'ένας άλλος τρόπος, για πιο μετά. Εμείς δίνουμε αυτόματο']],
  names: { locked: 'q_0', open: 'q_1', alarm: 'q_2' }, named: 'Οι τρεις κύκλοι των διοδίων. Στο χαρτί οι καταστάσεις λέγονται q_0, q_1 και q_2.',
  blank: [['open', 'open'], ['locked', 'alarm'], ['alarm', 'alarm']],
  wrong: {
    start: {
      open: { word: 'a', says: 'Αν ξεκινούσε από το q_1, η a θα ήταν αποδεκτή. Όμως πριν από το a της δεν υπάρχει b.' },
      alarm: { word: '', says: 'Αν ξεκινούσε από το q_2, η κενή λέξη ε δεν θα ήταν αποδεκτή. Δεν έχει κανένα a, άρα κανένα λάθος.' }
    },
    final: { alarm: { word: 'a', says: 'Η a θα ήταν αποδεκτή. Όμως πριν από το a της δεν υπάρχει b.' } }
  },
  answer: 'Ναι, είναι κανονική, γιατί τη δέχεται αυτό το πεπερασμένο αυτόματο:'
};
