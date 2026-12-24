/* Grandma's manuals (docs/adventure.md, «Βιβλία»): which there are, in the order of the shelf, and who fetches their pages.
   Only this list is in the first download. The pages come when a book is picked up or opened.
     BOOKS   id → { title, about, where, load }   about: what it is about, in a few words, under its title on the shelf
                  load() → the module of the book, with PAGES (what a page is made of: src/ui/pages.js) */
export const BOOKS = {
  words: { title: 'Λέξεις και γλώσσες', about: 'Γράμματα στη σειρά, και πώς τα γράφει η εξέταση', where: 'k25/coast', load: () => import('./words.js') },
  automaton: { title: 'Το πεπερασμένο αυτόματο', about: 'Οι κύκλοι και τα βέλη, σημάδι σημάδι', where: 'k25/coast', load: () => import('./automaton.js') },
  memory: { title: 'Τι πρέπει να θυμάμαι', about: 'Από μια πρόταση στους κύκλους και τα βέλη', where: 'k25/coast', load: () => import('./memory.js') },
  basics: { title: 'Τα βασικά', about: 'Σύνολα, «για κάθε», «υπάρχει», και πώς γράφεις μια απόδειξη', where: 'k25/coast', load: () => import('./basics.js') },
  expressions: { title: 'Κανονικές εκφράσεις', about: 'Μια γλώσσα γραμμένη με γράμματα, ∪ και *', where: 'k25/plain', load: () => import('./expressions.js') },
  guessing: { title: 'Μαντεύω', about: 'Μη ντετερμινιστικά αυτόματα: πολλοί δρόμοι για την ίδια λέξη', where: 'k25/plain', load: () => import('./guessing.js') },
  closure: { title: 'Τι μένει κανονικό', about: 'Ένωση, τομή, συμπλήρωμα και οι άλλες πράξεις', where: 'k25/plain', load: () => import('./closure.js') },
  pumping: { title: 'Το Θεώρημα Άντλησης', about: 'Πώς αποδεικνύεις ότι μια γλώσσα δεν είναι κανονική', where: 'k25/plain', load: () => import('./pumping.js') },
  grammars: { title: 'Γραμματικές χωρίς συμφραζόμενα', about: 'Κανόνες που φτιάχνουν λέξεις', where: 'k25/mountain', load: () => import('./grammars.js') },
  stack: { title: 'Το αυτόματο στοίβας', about: 'Ένα αυτόματο που θυμάται με μια στοίβα', where: 'k25/mountain', load: () => import('./stack.js') },
  classes: { title: 'Χωρίς συμφραζόμενα ή όχι', about: 'Πώς λες το ναι, και πώς αποδεικνύεις το όχι', where: 'k25/mountain', load: () => import('./classes.js') },
  turing: { title: 'Η μηχανή Turing', about: 'Μια ταινία που γράφεται και σβήνεται, βήμα βήμα', where: 'k25/plateau', load: () => import('./turing.js') },
  recursive: { title: 'Απαντά πάντα, ή μόνο στο ναι', about: 'Αναδρομικές και αναδρομικά απαριθμήσιμες γλώσσες', where: 'k25/plateau', load: () => import('./recursive.js') },
  countable: { title: 'Μετράω το άπειρο', about: 'Ποια σύνολα μπαίνουν σε λίστα και ποια όχι', where: 'k25/plateau', load: () => import('./countable.js') },
  halting: { title: 'Τι δεν λύνεται', about: 'Η κωδικοποίηση μιας μηχανής και ο τερματισμός', where: 'k25/tower', load: () => import('./halting.js') },
  reductions: { title: 'Αναγωγές', about: 'Πώς δείχνεις ότι ούτε ένα καινούργιο πρόβλημα λύνεται', where: 'k25/tower', load: () => import('./reductions.js') },
  truefalse: { title: 'Σωστό ή Λάθος', about: 'Οι δέκα προτάσεις του θέματος 4', where: 'k25/class', load: () => import('./truefalse.js') }
};
