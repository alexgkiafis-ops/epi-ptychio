/* Question 1(α) of June 2021, 15:00: the words without abb (docs/material.md). It is the rule of the signal of the Κάμπος with one letter more, and here nobody gives him the circles: he finds them,
   with the question he knows from the signal, does it change anything for what comes next. For src/ui/exam.js, checked in test/plain-papers.test.js. Every sentence stands in docs/script-plain.md.
     machine   the automaton as it will stand on the paper. Its states are in the order in which he finds them, and the name of each is what it remembers: large enough to be read on a phone (tall)
     finds     the arrows he is asked for, [from, letter], in this order. The others come by themselves as soon as their circle is there
     comes     what is written when a new circle has come, and why a word may end there or not         needless   when he wants one more and none is needed         named terms verdict help   as in june.js */
const NEW = 'Ας το κάνουμε μαζί. Εδώ χρειάζεσαι καινούργιο κύκλο, οπότε πάτα το +.';
export const JUN21_1A = {
  id: 'june21-1a', head: 'Θεωρία Υπολογισμού', title: 'Θέμα 1(α)', points: '15 μονάδες', stamp: 'ΙΟΥΝ 2021',
  given: 'Έστω η γλώσσα', formula: [['L', 'L = {'], ['w', 'w ∈ {a,b}*'], ['bar', ' | '], ['no', 'η w δεν περιέχει το abb'], ['end', '}']],
  asks: [[null, 'Είναι η L '], ['regular', 'κανονική'], [null, '; Αν ναι, δώσε κανονική έκφραση ή αυτόματο. Αν όχι, απόδειξέ το.']],
  steps: [
    { show: ['w'], note: ['{a,b}*', 'Είναι όλες οι λέξεις που φτιάχνονται με a και b, μαζί με την κενή. Θα το δεις να το γράφουν και Σ*, με Σ = {a,b}.'] },
    { show: ['no'], note: ['abb', 'Μετράει μόνο όταν τα τρία γράμματα είναι κολλητά. Η abab ανήκει στην L, γιατί δεν έχει πουθενά abb, ενώ η babb δεν ανήκει.'] },
    { show: ['regular'], note: ['κανονική', 'Μια γλώσσα είναι κανονική όταν υπάρχει πεπερασμένο αυτόματο που δέχεται ακριβώς τις λέξεις της, ή κανονική έκφραση που δίνει ακριβώς αυτές.'] }
  ],
  tall: .46, machine: {
    alphabet: ['a', 'b'], start: 'q0', finals: ['q0', 'q1', 'q2'],
    states: [
      { id: 'q0', name: 'κανένα a', x: 0, y: 0, loop: 0, side: 1, stubs: { a: 130, b: 45 } }, { id: 'q1', name: 'τελειώνει σε a', x: 7.6, y: 0, loop: 90, side: -1, stubs: { a: 90, b: 220 } },
      { id: 'q2', name: 'τελειώνει σε ab', x: 7.6, y: 6.4, loop: 90, side: 1, stubs: { a: 235, b: 315 } }, { id: 'q3', name: 'έχει abb', x: 0, y: 6.4, loop: 270, side: 1 }
    ],
    moves: [['q0', 'b', 'q0'], ['q0', 'a', 'q1'], ['q1', 'a', 'q1'], ['q1', 'b', 'q2'], ['q2', 'b', 'q3'], ['q3', 'a', 'q3'], ['q3', 'b', 'q3'], ['q2', 'a', 'q1']]
  },
  finds: [['q0', 'b'], ['q0', 'a'], ['q1', 'a'], ['q1', 'b'], ['q2', 'b'], ['q2', 'a']],
  named: 'Ο πρώτος κύκλος είναι έτοιμος, είναι το q_0. Εκεί είσαι όσο δεν έχει έρθει κανένα a. Τους υπόλοιπους θα τους βρεις εσύ.',
  terms: { arrow: 'Αν δεν αλλάζει τίποτα, δείξε τον ίδιο κύκλο. Αν αλλάζει, δείξε τον κύκλο που ταιριάζει, ή πάτα το + για να φτιάξεις καινούργιο.' },
  comes: { q1: 'Έφτιαξες καινούργιο κύκλο, το q_1. Είναι διπλός, γιατί η λέξη a ανήκει στην L.', q2: 'Κι αυτός ο κύκλος είναι διπλός, γιατί και η λέξη ab ανήκει στην L.', q3: 'Αυτός ο κύκλος είναι μονός, γιατί η λέξη abb δεν ανήκει στην L. Είναι παγίδα, όπως ήταν και η «Λάθος σειρά», γιατί όποια λέξη μπει εδώ δεν ξαναβγαίνει.' },
  needless: 'Και με καινούργιο κύκλο θα δούλευε, αλλά δεν τον χρειάζεσαι, γιατί έχεις ήδη έναν κύκλο που θυμάται το ίδιο πράγμα.',
  verdict: (word, yes) => `Με αυτό το βέλος, η ${word || 'κενή λέξη ε'} ${yes ? 'θα' : 'δεν θα'} ήταν αποδεκτή. ${word === 'abb' ? 'Αυτή όμως είναι ακριβώς η λέξη που δεν θέλουμε να υπάρχει πουθενά, άρα πρέπει να πάρει ΟΧΙ.' : word.includes('abb') ? 'Περιέχει όμως το abb, άρα πρέπει να πάρει ΟΧΙ.' : 'Δεν περιέχει όμως το abb, άρα πρέπει να πάρει ΝΑΙ.'}`,
  help: {
    'q0 b': ['Το abb αρχίζει με a, οπότε όσο δεν έχει έρθει κανένα a, ένα b δεν αλλάζει τίποτα.', 'Ας το κάνουμε μαζί. Το βέλος b που φεύγει από το q_0 γυρίζει πάλι στο q_0.'],
    'q0 a': ['Τώρα που ήρθε a, αν έρθουν αμέσως μετά δύο b θα βγει το abb. Πριν έρθει το a, δύο b στη σειρά δεν πείραζαν.', NEW],
    'q1 a': ['Η λέξη τελειώνει πάλι σε a, και αυτό το θυμάται ήδη το q_1.', 'Ας το κάνουμε μαζί. Το βέλος a που φεύγει από το q_1 γυρίζει πάλι στο q_1.'],
    'q1 b': ['Τώρα φτάνει ένα b ακόμα για να βγει το abb, ενώ πριν χρειάζονταν δύο.', NEW],
    'q2 b': ['Μόλις βγήκε το abb, και ό,τι κι αν έρθει μετά, η λέξη θα το έχει πάντα μέσα της.', NEW],
    'q2 a': ['Η λέξη τελειώνει πάλι σε a. Ποιος από τους κύκλους που έχεις το θυμάται ήδη αυτό;', 'Ας το κάνουμε μαζί. Το βέλος a που φεύγει από το q_2 πάει στο q_1.']
  },
  answer: 'Ναι, είναι κανονική, γιατί τη δέχεται αυτό το πεπερασμένο αυτόματο:'
};
