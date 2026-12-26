/* The tests that lie on the test floor (index.js), one line each. A new one is a line here and a folder beside this file, and whoever drops one takes both away: nothing else knows of it.
     id     the name of its folder, and what its scenes and its memory are called after
     name   what the player calls it
     x, z   the middle of its square on the floor, which goes from −30 to 30 both ways. North is −z, and one comes in from the south, at 0, 22: so its front is its south side
     size   [w, d], metres from west to east and from north to south. Two squares keep two metres between them, and the front of each stays free
     load   () => import('./<id>/index.js'), the module with its createTrial */
export const TRIALS = [
  { id: 'empty', name: 'Άδεια δοκιμή', x: 0, z: 0, size: [14, 14], load: () => import('./empty/index.js') }
];
