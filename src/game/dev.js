/* Places that only we can visit, while the game runs with npm run dev: ?place=k25/demo at the end of the address, or
   p.travel('k25/demo') in tools/play.mjs. src/main.js adds them to the list of places.js, and leaves them out of the built game.
     k25/demo   everything that docs/engine.md promises, used once. tools/play/demo.mjs plays it
     gallery    everybody of src/people/cast.js in two rows */
export const PLACES = {
  'k25/demo': { name: 'Δοκιμαστήριο', mood: 'inside', course: 'k25', load: () => import('../courses/k25/demo/index.js') },
  gallery: { name: 'Φωτογραφία τμήματος', mood: 'inside', load: () => import('../people/gallery.js') }
};
