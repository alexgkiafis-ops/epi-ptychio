/* Grandma's manuals (docs/adventure.md, «Βιβλία»): which there are, in the order of the shelf, and who fetches their pages.
   Only this list is in the first download. The pages come when a book is picked up or opened.
     BOOKS   id → { title, about, where, load }   about: what it is about, in a few words, under its title on the shelf
                  load() → the module of the book, with PAGES (what a page is made of: src/ui/pages.js) */
export const BOOKS = {
  words: { title: 'Λέξεις και γλώσσες', about: 'Γράμματα στη σειρά, και πώς τα γράφει η εξέταση', where: 'k25/coast', load: () => import('./words.js') },
  automaton: { title: 'Το πεπερασμένο αυτόματο', about: 'Οι κύκλοι και τα βέλη, σημάδι σημάδι', where: 'k25/coast', load: () => import('./automaton.js') }
};
