/* The tests that lie on the test floor (index.js), one line each, in the order of their numbers. A new one is a line here and a folder beside this file, and whoever drops one takes both away: nothing
   else knows of it, and the others move up. Where each lies follows from its place in the list (lay() in look.js): 13 × 13 m, three to a row.
     id      the name of its folder, and what its scenes and its memory are called after
     name    what the player calls it: on its sign, in capitals. Up to nine letters stand in one line, more in two
     ground  what one steps on to be in it, as it looks from outside: for the task line. If not told, «στο τετράγωνο»
     levels  how many it has: a little square on its sign for each. won() of the test fills them
     load    () => import('./<id>/index.js'), the module with its createTrial */
export const TRIALS = [
  { id: 'duel', name: 'Μονομαχία', ground: 'ως το σκούρο πάτωμα', levels: 4, load: () => import('./duel/index.js') },
  { id: 'station', name: 'Σταθμός', ground: 'ως το ξύλινο πάτωμα', levels: 3, load: () => import('./station/index.js') },
  { id: 'cuckoo', name: 'Κούκος', ground: 'ως το κεραμιδί πάτωμα', levels: 3, load: () => import('./cuckoo/index.js') }
];
