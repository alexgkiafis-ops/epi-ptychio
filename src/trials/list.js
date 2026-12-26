/* The tests that lie on the test floor (index.js), one line each, in the order of their numbers. A new one is a line here and a folder beside this file, and whoever drops one takes both away: nothing
   else knows of it, and the others move up. Where each lies follows from its place in the list (lay() in look.js): 10 × 10 m, three to a row.
     id      the name of its folder, and what its scenes and its memory are called after
     name    what the player calls it: on its sign, in capitals. Up to nine letters stand in one line, more in two
     levels  how many it has: a little square on its sign for each. won() of the test fills them
     load    () => import('./<id>/index.js'), the module with its createTrial */
export const TRIALS = [
  { id: 'empty', name: 'Άδεια δοκιμή', levels: 1, load: () => import('./empty/index.js') }
];
