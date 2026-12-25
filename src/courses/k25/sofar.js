/* How far the road goes today, for whoever is awake: the class and the yard. A region is open when it is on the list of src/game/places.js, and behind the last one that is there is nothing more to do
   over there: in the plain the train leaves for a Mountain that nobody has built yet, and he falls asleep in it. (Were the plain not on the list, the wooden gate after the bridge would be shut, and the
   road would end in the village.) So whoever has done all there is wakes up, speaks with those who woke up with him, and from then on the class, the yard and every region say the same. None of them sends
   him to another, but he may sleep and wake up as often as he likes. And whoever had come to the end before the road went on hears that it does: on the start screen, in the class and in the yard.
   Word for word as docs/script.md («Το τέλος, για την ώρα») and docs/script-plain.md («Από το χωριό στον Κάμπο», «Φεύγουμε για το Βουνό») have it.
     ENDS             by region: goal, want, why: the goal line at its end. granny: what she says then, in the yard and over there. done(mem): has he done all of it? asleep: that he goes there when he falls
                      asleep. awake(ids): who woke up, by name. And of whatever comes after the village: news: that it is there now, in one sentence. opened: the same as she says it, once, in the yard
     SOFAR            the one of the last region that is open
     through(course)  he has walked as far as the road goes      ended(course)  and has spoken with everybody who is awake (`met` in the memory of the class)
     over(region, course)   is there nothing more to do for whoever is in this region? In the last one that is when he has ended, in those before it when he is through: no goal sends him on from there
     asleep(course)   awake(course)   → what goes with a goal in the class and in the yard, { want, why }: where he goes when he falls asleep, and before that what is new there; who woke up and waits for him
     news(course)     opened(course)  for whoever has done all there was and has not been in the region that is new since. Else null
                      course: save.course('k25') */
import { OPEN, resumeAt } from '../../game/places.js';
import { SAVED } from './class/seats.js';

const HE = ['argyris', 'epsilon', 'halt', 'pump', 'stack', 'tape'], names = ids => { const all = ids.map(id => `${HE.includes(id) ? 'ο' : 'η'} ${SAVED[id].name}`); return all.length > 1 ? `${all.slice(0, -1).join(', ')} και ${all.at(-1)}` : all[0]; };
const NOW = { goal: 'Αυτά ήταν για την ώρα', why: 'Η πρόοδός σου έχει σωθεί και συνεχίζεις όταν ανοίξει.', awake: ids => `Στην τάξη ${ids.length > 1 ? 'ξύπνησαν' : 'ξύπνησε'} ${names(ids)}.` };
export const ENDS = {
  'k25/coast': {
    ...NOW, want: 'Ο δρόμος μετά τη γέφυρα δεν είναι έτοιμος ακόμα.', granny: 'Ο δρόμος μετά τη γέφυρα δεν άνοιξε ακόμα. Θα σου πω εγώ.', asleep: 'Στο χωριό πας όταν σε παίρνει ο ύπνος.', done: ({ sheet, lamp }) => !!(sheet && lamp)
  },
  'k25/plain': {
    ...NOW, want: 'Το Βουνό δεν είναι έτοιμο ακόμα.', granny: 'Το Βουνό δεν άνοιξε ακόμα. Θα σου πω εγώ.', asleep: 'Στον Κάμπο πας όταν σε παίρνει ο ύπνος.',
    news: 'Άνοιξε ο δρόμος μετά τη γέφυρα!', opened: 'Άνοιξε ο δρόμος μετά τη γέφυρα! Κάθισε στο θρανίο σου.', done: ({ gone }) => !!gone
  }
};
const REGIONS = Object.keys(ENDS), LAST = REGIONS.findLast(id => OPEN.includes(id));
export const SOFAR = ENDS[LAST];
const all = course => ['loop', 'union', 'pump', ...Object.keys(SAVED)].filter((id, i, l) => course.saved[id] && l.indexOf(id) === i), left = course => all(course).filter(id => !course.places.k25?.met?.[id]);
export function through({ at, places, awards }) {
  return SOFAR.done(places[LAST] ?? {}) && !awards.sunset && !places.k25?.end && ['k25', ...REGIONS].includes(resumeAt('k25', at));
}
export const ended = course => through(course) && !left(course).length;
export const over = (region, course) => region === LAST ? ended(course) : through(course);
/** He has done all there was before the last region came, and has never set foot in it. */
function unseen({ at, places }) { const i = REGIONS.indexOf(LAST); return i > 0 && at !== LAST && !Object.keys(places[LAST] ?? {}).length && ENDS[REGIONS[i - 1]].done(places[REGIONS[i - 1]] ?? {}); }
export const news = course => unseen(course) ? SOFAR.news : null, opened = course => unseen(course) ? SOFAR.opened : null;
export function asleep(course) { const now = news(course), there = (ENDS[resumeAt('k25', course.at)] ?? ENDS['k25/coast']).asleep; return now ? { want: now, why: there } : { want: there }; }
export const awake = course => left(course).length ? { want: SOFAR.awake(left(course)), why: SOFAR.want } : null;
