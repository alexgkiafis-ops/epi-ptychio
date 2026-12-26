/* Question 1(α) of June 2021, 15:00: the words without abb (docs/material.md). It is the rule of the signal of the Κάμπος with one letter more, and here nobody gives him the circles: he finds them,
   with the question he knows from the signal, does it change anything for what comes next. For src/ui/exam.js, checked in test/plain-papers.test.js. Every sentence stands in docs/script-plain.md.
     machine   the automaton as it will stand on the paper. Its states are in the order in which he finds them, and the name of each is what it remembers: large enough to be read on a phone (tall)
     finds     the arrows he is asked for, [from, letter], in this order. The others come by themselves as soon as their circle is there
     comes     what is written when a new circle has come, and why a word may end there or not         needless   when he wants one more and none is needed         named terms because help   as in june.js */
const NEW = 'Πάμε μαζί. Θέλει καινούργιο κύκλο: πάτα το +.';
export const JUN21_1A = {
  id: 'june21-1a', head: 'Θεωρία Υπολογισμού', title: 'Θέμα 1(α)', points: '15 μονάδες', stamp: 'ΙΟΥΝ 2021',
  given: 'Έστω η γλώσσα', formula: [['L', 'L = {'], ['w', 'w ∈ {a,b}*'], ['bar', ' | '], ['no', 'η w δεν περιέχει το abb'], ['end', '}']],
  asks: [[null, 'Είναι η L '], ['regular', 'κανονική'], [null, '; Αν ναι, δώσε κανονική έκφραση ή αυτόματο. Αν όχι, απόδειξέ το.']],
  steps: [
    { show: ['w'], note: ['{a,b}*', 'όλες οι λέξεις με a και b, και η κενή. Το γράφουν και Σ*, με Σ = {a,b}'] },
    { show: ['no'], note: ['abb', 'τα τρία γράμματα κολλητά: η abab ανήκει στην L, η babb όχι'] },
    { show: ['regular'], note: ['κανονική', 'υπάρχει αυτόματο που δέχεται ακριβώς τις λέξεις της, ή έκφραση που τις δίνει'] }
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
  named: 'Ένας κύκλος υπάρχει ήδη: το q_0, πριν έρθει a. Τους άλλους τους βρίσκεις εσύ.',
  terms: { arrow: 'Αν όχι, μένεις στον ίδιο κύκλο. Αν ναι, πας σε όποιον ταιριάζει, ή στο + για καινούργιο.' },
  comes: { q1: 'Καινούργιος κύκλος. Είναι διπλός, γιατί η a ανήκει στην L.', q2: 'Διπλός κι αυτός: η ab ανήκει στην L.', q3: 'Μονός: η abb δεν ανήκει στην L. Είναι παγίδα, όπως η «Λάθος σειρά».' },
  needless: 'Θα δούλευε κι έτσι, αλλά δεν χρειάζεται: από εδώ και πέρα δεν αλλάζει τίποτα.',
  because: word => word === 'abb' ? 'Είναι η ίδια η abb, άρα πρέπει να πάρει ΟΧΙ.' : word.includes('abb') ? 'Περιέχει το abb, άρα πρέπει να πάρει ΟΧΙ.' : 'Δεν περιέχει το abb, άρα πρέπει να πάρει ΝΑΙ.',
  help: {
    'q0 b': ['Το abb αρχίζει με a. Όσο δεν έχει έρθει a, το b δεν αλλάζει τίποτα.', 'Πάμε μαζί. Το βέλος b από το q_0 γυρίζει στο q_0.'],
    'q0 a': ['Τώρα δύο b στη σειρά χαλάνε τη λέξη. Πριν δεν τη χαλούσαν.', NEW],
    'q1 a': ['Η λέξη τελειώνει πάλι σε a. Αυτό το θυμάται ήδη το q_1.', 'Πάμε μαζί. Το βέλος a από το q_1 γυρίζει στο q_1.'],
    'q1 b': ['Τώρα φτάνει ένα b ακόμα για να βγει το abb. Πριν χρειάζονταν δύο.', NEW],
    'q2 b': ['Βγήκε το abb. Ό,τι κι αν έρθει μετά, δεν διορθώνεται.', NEW],
    'q2 a': ['Η λέξη τελειώνει πάλι σε a. Ποιος κύκλος το θυμάται αυτό;', 'Πάμε μαζί. Το βέλος a από το q_2 πάει στο q_1.']
  },
  answer: 'Ναι, είναι κανονική, γιατί τη δέχεται αυτό το πεπερασμένο αυτόματο:'
};
