/* Every place of the game and every course. A place is a module with createPlace(game) (docs/engine.md). It is downloaded and built
   the first time somebody goes there, and kept from then on. A new place is one line here, and test/places.test.js checks that line.

   PLACES    name → { load, name, mood, course }
     load()    the module with its createPlace
     name      what the player calls it
     mood      which layer of the music plays there. The place itself can say something else
     course    whose progress it belongs to. The course is resumed at the last of its places, so a place without one is only passed through
   COURSES   id → { code, name, first, seats, saved, awards }. The map of its skills is always src/courses/<id>/skills/index.js
     first     where its door leads, until the player has got any further
     seats     how many can be rescued
     saved     id → { name, line }   who, and what he says in the notebook, in the order they sit
     awards    id → { name, text }   what for, in one sentence */
import { COURSES as DOORS } from '../content/talk.js';
import { HONOURS, SAVED } from '../courses/k25/class/seats.js';

export const PLACES = {
  yard: { name: 'Αυλή', mood: 'yard', load: () => import('../world/spots.js') },
  k25: { name: 'Αίθουσα', mood: 'inside', course: 'k25', load: () => import('../courses/k25/class/index.js') }
};

export const COURSES = {
  k25: { ...DOORS.k25, first: 'k25', seats: 12, saved: SAVED, awards: HONOURS }
};

/** Where to go on in a course. at: the place the player was last in. It may be gone by now, or belong to a newer version of the game. */
export const resumeAt = (course, at, places = PLACES, courses = COURSES) => Object.hasOwn(places, at ?? '') && places[at].course === course ? at : courses[course].first;

/** get(name) → the place, made once however many ask for it. One that did not arrive is asked for again the next time.
    get.ready(name): is it here already?   get.fetch(name): only the download, so that the door opens at once later on */
export function keeper(make, places = PLACES) {
  const asked = Object.create(null), here = Object.create(null);
  const get = name => asked[name] ??= (async () => {
    if (!Object.hasOwn(places, name)) throw new Error(`There is no place called «${name}» in src/game/places.js`);
    return here[name] = await make(name, await places[name].load());
  })().catch(e => { delete asked[name]; throw e; });
  get.ready = name => here[name];
  get.fetch = name => { if (!asked[name]) places[name]?.load().catch(() => {}); };
  return get;
}
