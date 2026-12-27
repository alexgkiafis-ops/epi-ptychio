/* Every place of the game and every course. A place is a module with createPlace(game) (docs/engine.md). It is downloaded and built
   the first time somebody goes there, and kept from then on. A new place is one line here, and test/places.test.js checks that line.

   PLACES    name → { load, name, mood, course }
     load()    the module with its createPlace
     name      what the player calls it
     mood      which layer of the music plays there. The place itself can say something else
     inner     true: nobody comes back into the middle of it. The course is resumed at the place before
     course    whose progress it belongs to. The course is resumed at the last of its places, so a place without one is only passed through
   COURSES   id → { code, name, first, seats, saved, awards, written }. The map of its skills is always src/courses/<id>/skills/index.js
     first     where its door leads, until the player has got any further
     asleep    () => Promise of its eyelids. Its adventure is lived asleep, in the classroom `first` (docs/world.md). So its door always leads there, and there one sits down
               to go on where one was. Whoever leaves for it wakes up: the menu says so (wakes()), and the eyelids close first
     land      the country its places lie in. Its name and theirs are written at the bottom left as one gets there
     seats     how many can be rescued
     saved     id → { name, line }   who, and what he says in the notebook, in the order they sit
     awards    id → { name, text }   what for, in one sentence
     now       the awards that can be won in what is open today. Only these are listed as still to be had, and all that he has: nobody is promised what no place gives yet
     way       awards that are steps of its story, whether their place is open already or not: with the seats they are the progress bar
     written   award → { exam, points, needs }   it stands for a question of a past exam that the player has written: how much of that exam it is,
               0 to 1, and the skills it needs, as in src/courses/<id>/skills/exams.js (the test compares them)

   While we work on it (npm run dev, tools/play.mjs) nobody has to be on the list: every src/courses/<course>/<folder>/index.js can be
   visited as '<course>/<folder>', see unlisted(). For the players it has to be here. */
import { COURSES as DOORS } from '../content/talk.js';
import { HONOURS, dreams } from '../courses/k25/class/seats.js';

export const PLACES = {
  yard: { name: 'Αυλή', mood: 'yard', load: () => import('../world/spots.js') },
  k25: { name: 'Αίθουσα', mood: 'inside', course: 'k25', inner: true, load: () => import('../courses/k25/class/index.js') },
  'k25/coast': { name: 'Χωριό', mood: 'coast', course: 'k25', load: () => import('../courses/k25/coast/index.js') },
  'k25/plain': { name: 'Κάμπος', mood: 'plain', course: 'k25', load: () => import('../courses/k25/plain/index.js') },
  'k25/town': { name: 'Ρολογάδες', mood: 'silence', course: 'k25', load: () => import('../courses/k25/town/index.js') },
  'k25/wheel': { name: 'Τροχός', mood: 'plain', course: 'k25', load: () => import('../courses/k25/wheel/index.js') },
  'k25/hall': { name: 'Αμφιθέατρο', mood: 'silence', course: 'k25', inner: true, load: () => import('../courses/k25/hall/index.js') },
  trials: { name: 'Δοκιμές', mood: 'inside', load: () => import('../trials/index.js') }
};
/** The places that are open to the players: the names above, and not what unlisted() adds while we work on it. A region asks here whether the next one is there. */
export const OPEN = Object.keys(PLACES);

/** The awards that each place gives, once it is open. */
const GIVES = { 'k25/coast': ['june-1a'], 'k25/plain': ['june21-1a', 'sept-1b', 'sept-1b-no'] };
export const COURSES = {
  k25: { ...DOORS.k25, first: 'k25', land: 'Ναιόχι', asleep: () => import('../courses/k25/class/eyes.js'), seats: 12, saved: dreams(OPEN), awards: HONOURS, now: OPEN.flatMap(p => GIVES[p] ?? []), way: ['june-1a', 'sep19-1a', 'june21-1a', 'sept-1b', 'june-2a', 'june-2b', 'june-3', 'sept21-3', 'sept24-3', 'sunset', 'passed'], written: {
    'june-1a': { exam: '2026-06', points: .15, needs: ['for-every', 'regex-tiles', 'dfa-pattern', 'exam-regular-answer'] }, 'june21-1a': { exam: '2021-06-1500', points: .2, needs: ['regex-tiles', 'dfa-design', 'dfa-pattern', 'exam-regular-answer'] },
    'sept-1b': { exam: '2025-09', points: .1, needs: ['reverse-word', 'new-definition', 'unknown-automaton', 'rewire-arrows', 'exam-regular-property'] }, 'sept-1b-no': { exam: '2019-09', points: .15, needs: ['looks-like-counting', 'pumping-choose-word', 'pumping-choose-i', 'pumping-write-proof'] }
  } }
};

/** Where to go on in a course. at: the place the player was last in. It may be gone by now, or belong to a newer version of the game. */
export const resumeAt = (course, at, places = PLACES, courses = COURSES) => Object.hasOwn(places, at ?? '') && places[at].course === course && !places[at].inner ? at : courses[course].first;

/** Where the door of a course leads. */
export const entrance = (course, at, places = PLACES, courses = COURSES) => courses[course].asleep ? courses[course].first : resumeAt(course, at, places, courses);
/** Does whoever goes from one place to the other wake up in his chair? */
export const wakes = (name, to, places = PLACES, courses = COURSES) => { const c = courses[places[name]?.course]; return !!c?.asleep && name !== c.first && to === c.first; };

/** Does the start screen remember what he was about to do there? In a course, and in the yard, where everybody begins. A place that belongs to nothing is only visited: whoever closes the game in it
    is in the yard the next time, and reads there what he had to do in the yard. */
export const recalled = (name, places = PLACES, first = 'yard') => name === first || !!places[name]?.course;

/** What the menu offers whoever is stuck in a place: { restart, leave }. restart: the place has a restart(), which forgets what was done
    in that room only. Out in a country that is no room: there begun() of the place says what would begin again, { name, sub } for the row of the menu, or null
    while nothing is begun, and then the row is not there. leave: { to, with } for game.travel: what the place says (`leave`, and sub: its own words under the row), else where its own exit leads, else the
    classroom of its course, else the yard. The yard itself has neither: there is nothing to undo there and nowhere to go back to. */
export function ways(name, place, places = PLACES, courses = COURSES, first = 'yard') {
  if (name === first || !place) return { restart: false, leave: null };
  const course = places[name]?.course, home = course && courses[course]?.first !== name ? courses[course]?.first : null;
  const to = place.leave?.to ? { to: place.leave.to, with: place.leave.with, ...place.leave.sub && { sub: place.leave.sub } } : place.exit ? { to: place.exit.to ?? first } : { to: home ?? first };
  return { ...place.papers && { papers: place.papers() }, restart: typeof place.restart === 'function' && (place.begun ? place.begun() ?? false : true), leave: to };
}

/* Folders of a course with an index.js that is no place of its own: the classroom is the place «k25» itself. */
const OTHER = ['class', 'skills'];
/** files: { './courses/k25/gate/index.js': load }. The places among them that are not on the list yet, named after their folder. */
export function unlisted(files, places = PLACES) {
  const found = {};
  for (const [file, load] of Object.entries(files)) {
    const [course, folder] = file.split('/').slice(-3), name = `${course}/${folder}`;
    if (!OTHER.includes(folder) && !Object.hasOwn(places, name)) found[name] = { name: folder, mood: 'inside', course, load };
  }
  return found;
}

/** get(name) → the place, made once however many ask for it. One that did not arrive is asked for again the next time.
    get.ready(name): is it here already?   get.fetch(name): only the download, so that the door opens at once later on */
export function keeper(make, places = PLACES) {
  const asked = Object.create(null), here = Object.create(null);
  const get = name => asked[name] ??= (async () => {
    if (!Object.hasOwn(places, name)) throw new Error(`There is no place called «${name}»: not in src/game/places.js, and no src/courses/${name}/index.js`);
    return here[name] = await make(name, await places[name].load());
  })().catch(e => { delete asked[name]; throw e; });
  get.ready = name => here[name];
  get.fetch = name => { if (!asked[name]) places[name]?.load().catch(() => {}); };
  return get;
}
