/* How far the road goes today, for whoever is awake: the class and the yard. A region is open when it is on the list of src/game/places.js, and behind the last one that is there is nothing more to do
   over there: in the village the wooden gate after the bridge stays shut, in the plain the train leaves for a Mountain that nobody has built yet, and he falls asleep in it. So whoever has done
   all there is wakes up, speaks with those who woke up with him, and from then on the class, the yard and the last region say the same. None of them sends him to another, but he may sleep and wake
   up as often as he likes.
   Word for word as docs/script.md («Το τέλος, για την ώρα») and docs/script-plain.md («Από το χωριό στον Κάμπο», «Φεύγουμε για το Βουνό») have it.
     ENDS             by region: goal, want, why: the goal line at its end. granny: what she says then, in the yard and over there. done(mem): has he done all of it? And of whatever comes after
                      the village, for which class/lines.js and content/talk.js have the words: asleep: where he goes when he falls asleep. awake(ids): who woke up, by name.
                      opened: she says it once, in the yard, to whoever stood before its shut gate
     SOFAR            the one of the last region that is open
     through(course)  he has walked as far as the road goes      ended(course)  and has spoken with everybody who is awake (`met` in the memory of the class)
     asleep(course)   awake(course)   → what goes with a goal there, { want, why }, where it is another than in the village: where he goes now when he falls asleep, and who woke up and waits for him
     opened(course)   her line for whoever has not been in the region that is new, or null
                      course: save.course('k25') */
import { OPEN, resumeAt } from '../../game/places.js';
import { SAVED } from './class/seats.js';

const NOW = { goal: 'Αυτά ήταν για την ώρα', why: 'Η πρόοδός σου έχει σωθεί και συνεχίζεις όταν ανοίξει.' }, HE = ['argyris', 'pump'];
const names = ids => { const all = ids.map(id => `${HE.includes(id) ? 'ο' : 'η'} ${SAVED[id].name}`); return all.length > 1 ? `${all.slice(0, -1).join(', ')} και ${all.at(-1)}` : all[0]; };
export const ENDS = {
  'k25/coast': {
    ...NOW, want: 'Ο δρόμος μετά τη γέφυρα δεν είναι έτοιμος ακόμα.', granny: 'Ο δρόμος μετά τη γέφυρα δεν άνοιξε ακόμα. Θα σου πω εγώ.', done: ({ sheet, lamp }) => !!(sheet && lamp)
  },
  'k25/plain': {
    ...NOW, want: 'Το Βουνό δεν είναι έτοιμο ακόμα.', granny: 'Το Βουνό δεν άνοιξε ακόμα. Θα σου πω εγώ.', asleep: 'Στον Κάμπο πας όταν σε παίρνει ο ύπνος.',
    awake: ids => `Στην τάξη ${ids.length > 1 ? 'ξύπνησαν' : 'ξύπνησε'} ${names(ids)}.`, opened: 'Άνοιξε ο δρόμος μετά τη γέφυρα! Κάθισε στο θρανίο σου.', done: ({ gone }) => !!gone
  }
};
const REGIONS = Object.keys(ENDS), LAST = REGIONS.findLast(id => OPEN.includes(id));
export const SOFAR = ENDS[LAST];
const all = course => ['loop', 'union', 'pump', ...Object.keys(SAVED)].filter((id, i, l) => course.saved[id] && l.indexOf(id) === i), left = course => all(course).filter(id => !course.places.k25?.met?.[id]);
export function through({ at, places, awards }) {
  return SOFAR.done(places[LAST] ?? {}) && !awards.sunset && !places.k25?.end && ['k25', ...REGIONS].includes(resumeAt('k25', at));
}
export const ended = course => through(course) && all(course).length > 0 && !left(course).length;
export const asleep = course => (want => want && { want })(ENDS[resumeAt('k25', course.at)]?.asleep);
export const awake = course => SOFAR.awake && left(course).length ? { want: SOFAR.awake(left(course)), why: SOFAR.want } : null;
export function opened({ places }) { const i = REGIONS.indexOf(LAST); return i > 0 && !Object.keys(places[LAST] ?? {}).length && ENDS[REGIONS[i - 1]].done(places[REGIONS[i - 1]] ?? {}) ? SOFAR.opened : null; }
