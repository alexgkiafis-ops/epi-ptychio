/* Question 1(α) of June 2026, as the player writes it on the floor of the tolls (docs/places/coast.md, 6, moment 10). The formula is word for word that
   of the exam, the wording round it is ours. Every sentence here is checked against the machine in test/paper.test.js. For src/ui/exam.js:

     formula   the pieces of the line, [id, text]. steps: which come with each E, and the pencil note that comes with them
     plaque    the notice of the tolls, that slides over the piece `over`      asks   the question, pieces with an id have a note too
     names     what the circles are called on paper                            blank  the arrows that stand there with a «?», [from, to], in this order
     wrong     what is said when a circle is not the start or not a final. word: what the dot reads to show it, start: from where. Without one for a circle: tells() of flat.js finds a word */
export const JUNE_1A = {
  head: 'Θεωρία Υπολογισμού', title: 'Θέμα 1(α)', points: '15 μονάδες', stamp: 'ΙΟΥΝ 2026',
  given: 'Έστω η γλώσσα',
  formula: [['L', 'L'], ['is', ' = '], ['set', '{'], ['w', 'w'], ['in', ' ∈ {a,b}* '], ['bar', '| '], ['rule', 'κάθε a στην w εμφανίζεται αμέσως μετά από b'], ['set', '}']],
  steps: [
    { show: ['L', 'is'], note: ['L', 'όλες οι λέξεις που παίρνουν ΝΑΙ, και μόνο αυτές'] },
    { show: ['w'], note: ['w', 'μια λέξη, όποια να ’ναι'] },
    { show: ['in'], note: ['∈ {a,b}*', 'από a και b, όσα γράμματα θες, και κανένα'] },
    { show: ['bar', 'rule'], note: ['|', 'τέτοια που'] },
    { show: ['set'], note: ['{ }', 'όλες μαζί'] }
  ],
  over: 'rule', plaque: 'κάθε a αμέσως μετά από b', same: 'Αυτό γράφει και η πινακίδα των διοδίων. Είναι οι ίδιες λέξεις.',
  asks: [[null, 'Είναι η L '], ['regular', 'κανονική'], [null, '; Αν ναι, δώσε '], ['regex', 'κανονική έκφραση'], [null, ' ή αυτόματο. Αν όχι, απόδειξέ το.']],
  asked: [['κανονική', 'υπάρχει πεπερασμένο αυτόματο που τη δέχεται'], ['κανονική έκφραση', 'άλλος τρόπος, τον μαθαίνεις στον Κάμπο']],
  names: { locked: 'q_0', open: 'q_1', alarm: 'q_2' }, named: 'Οι τρεις κύκλοι των διοδίων. Τα ονόματα τα διαλέγεις εσύ.',
  blank: [['open', 'open'], ['locked', 'alarm'], ['alarm', 'alarm']],
  wrong: {
    start: {
      open: { word: 'a', says: 'Αν ξεκινούσε από το q_1, η a θα ήταν αποδεκτή. Το a της δεν έρχεται μετά από b.' },
      alarm: { word: '', says: 'Αν ξεκινούσε από το q_2, η ε δεν θα ήταν αποδεκτή. Δεν έχει κανένα a, άρα κανένα λάθος.' }
    },
    final: { alarm: { word: 'a', says: 'Η a θα ήταν αποδεκτή. Το a της δεν έρχεται μετά από b.' } }
  },
  answer: 'Ναι, είναι κανονική, γιατί τη δέχεται αυτό το πεπερασμένο αυτόματο:'
};
