/* Question 1(α) of June 2026, as the player writes it on the floor of the tolls (docs/places/coast.md, 6, moment 10). The formula is word for word that
   of the exam, the wording round it is ours. Every sentence here is checked against the machine, and stands in docs/script.md: test/paper.test.js. For src/ui/exam.js:

     id        under this name the place remembers how far he has got, and «Πρόοδος» finds the finished sheet (list.js): it is the name of its award
     formula   the pieces of the line, [id, text]. steps: which come with each E, and the pencil note that comes with them. id 'set' stands twice: both brackets come together
     plaque    the notice of the tolls, that slides over the piece `over`      asks   the question, pieces with an id have a note too
     terms     what the exam calls the circle that is asked for, for whoever never heard it
     names     what the circles are called on paper                            blank  the arrows that he draws himself, [from, to], in this order
     wrong     what is said when a circle is not the start or not a final. word: what the dot reads to show it, start: from where. Without one for a circle: tells() of flat.js finds a word
     verdict   what is wrong when his drawing takes this word (yes) or does not, and why it should be the other way, from the rule itself
     help      the same mistake again, by what was asked ('start', 'finals', 'open b'): the second time the rule in the words of the tolls, the third time the circle */
export const JUNE_1A = {
  id: 'june-1a', head: 'Θεωρία Υπολογισμού', title: 'Θέμα 1(α)', points: '15 μονάδες', stamp: 'ΙΟΥΝ 2026',
  given: 'Έστω η γλώσσα',
  formula: [['L', 'L'], ['is', ' = '], ['set', '{'], ['w', 'w'], ['in', ' ∈ '], ['all', '{a,b}* '], ['bar', '| '], ['rule', 'κάθε a στην w εμφανίζεται αμέσως μετά από b'], ['set', '}']],
  steps: [
    { show: ['L', 'is', 'set'], note: ['L = {…}', 'L είναι το όνομα της γλώσσας. Μέσα της είναι όλες οι λέξεις που παίρνουν ΝΑΙ, και καμία άλλη'] },
    { show: ['w', 'in', 'all'], note: ['w ∈ {a,b}*', 'w είναι μια οποιαδήποτε λέξη με γράμματα a και b. Μπορεί να είναι και η κενή λέξη ε'] },
    { show: [], note: ['λέξη', 'στα διόδια, η λέξη είναι ό,τι έγινε, με τη σειρά. Για παράδειγμα, η ba σημαίνει ότι κάποιος πλήρωσε και μετά πέρασε'] },
    { show: ['bar', 'rule'], note: ['|', 'διαβάζεται «τέτοια ώστε». Μετά από αυτό γράφει τι πρέπει να ισχύει για τη λέξη w, για να είναι μέσα στη γλώσσα'] }
  ],
  over: 'rule', plaque: 'κάθε a αμέσως μετά από b', same: 'Είναι το ίδιο με τα διόδια: για να περάσει κάποιος, πρέπει να έχει πληρώσει ακριβώς πριν.',
  asks: [[null, 'Είναι η L '], ['regular', 'κανονική'], [null, '; Αν ναι, δώσε '], ['regex', 'κανονική έκφραση'], [null, ' ή αυτόματο. Αν όχι, απόδειξέ το.']],
  asked: [['κανονική', 'έτσι λέμε μια γλώσσα όταν υπάρχει ένα πεπερασμένο αυτόματο που τη δέχεται, δηλαδή ένα σχέδιο σαν αυτό που έφτιαξες στα διόδια. Το λέμε πεπερασμένο επειδή δεν έχει άπειρες καταστάσεις, δηλαδή άπειρους κύκλους'], ['κανονική έκφραση', 'είναι ένας άλλος τρόπος να περιγράψεις μια γλώσσα, και θα τον δούμε αργότερα. Εδώ θα απαντήσουμε με αυτόματο']],
  names: { locked: 'q_0', open: 'q_1', alarm: 'q_2' }, named: 'Αυτοί είναι οι τρεις κύκλοι από τα διόδια. Στο χαρτί τους λέμε καταστάσεις και τους δίνουμε πιο σύντομα ονόματα: q_0, q_1 και q_2.',
  terms: { start: 'Ο κύκλος με το > λέγεται αρχική κατάσταση, γιατί από εκεί ξεκινάει κάθε λέξη.', finals: 'Οι διπλοί κύκλοι λέγονται τελικές καταστάσεις. Αν μια λέξη τελειώσει σε έναν από αυτούς, παίρνει ΝΑΙ, και τότε λέμε ότι είναι αποδεκτή.' },
  blank: [['open', 'open'], ['locked', 'alarm'], ['alarm', 'alarm']],
  wrong: {
    start: {
      open: { word: 'a', says: 'Αν ξεκινάς από το q_1, το αυτόματο δέχεται τη λέξη a. Δεν έπρεπε όμως να τη δεχτεί, γιατί πριν από το a δεν υπάρχει b.' },
      alarm: { word: '', says: 'Αν ξεκινάς από το q_2, το αυτόματο δεν δέχεται την κενή λέξη ε. Έπρεπε όμως να τη δεχτεί: δεν έχει κανένα a, άρα κανείς δεν πέρασε χωρίς να πληρώσει.' }
    },
    final: { alarm: { word: 'a', says: 'Έτσι, το αυτόματο δέχεται τη λέξη a. Δεν έπρεπε όμως να τη δεχτεί, γιατί πριν από το a δεν υπάρχει b.' } }
  },
  verdict(word, yes) {
    const bad = [...word].findIndex((l, i) => l === 'a' && word[i - 1] !== 'b'), many = word.split('a').length > 2;
    const why = !word.includes('a') ? ': δεν έχει κανένα a, άρα κανείς δεν πέρασε χωρίς να πληρώσει.' : bad < 0 ? `, γιατί ακριβώς πριν από ${many ? 'κάθε' : 'το'} a υπάρχει b.`
      : bad ? ', γιατί ένα a της δεν είναι αμέσως μετά από b.' : `, γιατί πριν από το ${many ? 'πρώτο ' : ''}a δεν υπάρχει b.`;
    return `Έτσι, το αυτόματο ${yes ? '' : 'δεν '}δέχεται ${word ? 'τη λέξη' : 'την κενή λέξη'} ${word || 'ε'}. ${yes ? 'Δεν έπρεπε' : 'Έπρεπε'} όμως να τη δεχτεί${why}`;
  },
  help: {
    start: ['Σκέψου τα διόδια πριν έρθει ο πρώτος. Η μπάρα είναι ακόμα κάτω, άρα ποια κατάσταση είναι αυτή;', 'Ας το κάνουμε μαζί. Πριν έρθει κανείς η μπάρα είναι κάτω, άρα αρχική κατάσταση είναι το q_0.'],
    finals: ['Θυμήσου πότε φτάνεις στον «Συναγερμό»: όταν κάποιος έχει περάσει χωρίς να πληρώσει. Άρα όποια λέξη τελειώνει εκεί πρέπει να παίρνει ΟΧΙ.', 'Ας το κάνουμε μαζί. Τελικές είναι το q_0 και το q_1, γιατί εκεί έχουν πληρώσει όλοι όσοι πέρασαν.'],
    'open b': ['Σκέψου τα διόδια: η μπάρα είναι ήδη πάνω και κάποιος πληρώνει άλλη μία φορά. Τότε η μπάρα μένει πάνω, όπως ήταν.', 'Ας το κάνουμε μαζί. Όταν πληρώνει κάποιος ξανά, η μπάρα μένει πάνω, άρα το βέλος b από το q_1 γυρίζει στο q_1.'],
    'locked a': ['Σκέψου τα διόδια: η μπάρα είναι κάτω και κάποιος περνάει χωρίς να πληρώσει. Τότε χτυπάει συναγερμός.', 'Ας το κάνουμε μαζί. Όταν περνάει κάποιος χωρίς να πληρώσει, χτυπάει συναγερμός, άρα το βέλος a από το q_0 πάει στο q_2.'],
    'alarm a': ['Θυμάσαι τι ζήτησε η Φανή; Ο συναγερμός δεν σταματάει με τίποτα, ούτε όταν περάσει κι άλλος.', 'Ας το κάνουμε μαζί. Ο συναγερμός συνεχίζει να χτυπάει όποιος κι αν περάσει, άρα το βέλος a από το q_2 γυρίζει στο q_2.'],
    'alarm b': ['Θυμάσαι τι ζήτησε η Φανή; Ο συναγερμός δεν σταματάει με τίποτα, ούτε όταν πληρώσει κάποιος.', 'Ας το κάνουμε μαζί. Ο συναγερμός συνεχίζει να χτυπάει ακόμα κι αν πληρώσει κάποιος, άρα το βέλος b από το q_2 γυρίζει στο q_2.']
  },
  answer: 'Ναι, είναι κανονική, γιατί τη δέχεται αυτό το πεπερασμένο αυτόματο:'
};
