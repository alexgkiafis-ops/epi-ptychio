/* How far the road goes today, for whoever is awake: the class and the yard. A region is open when it is on the list of src/game/places.js, and behind the last one that is there is nothing more to do
   over there: in the plain the train leaves for a Mountain that nobody has built yet, and he falls asleep in it. (Were the plain not on the list, the wooden gate after the bridge would be shut, and the
   road would end in the village.) So whoever has done all there is wakes up, speaks with those who woke up with him, and from then on the class, the yard and every region say the same. None of them sends
   him to another, but he may sleep and wake up as often as he likes. And whoever had come to the end before the road went on hears that it does: on the start screen, in the class and in the yard.
   Word for word as docs/script.md («Το τέλος, για την ώρα») and docs/script-plain.md («Από το χωριό στον Κάμπο», «Φεύγουμε για το Βουνό») have it.
     ENDS             by region: goal, want, why: the goal line at its end. granny: what she says then, in the yard and over there. done(mem): has he done all of it? asleep: that he goes there when he falls
                      asleep. sits: the same for whoever is in the class already, still: beside the news, where they have words of their own. rise: to whoever sits at his desk and is told to get up. awake(ids): who woke up, by name. here(ids): the same, in the class itself. And of whatever comes after the village: news: that it is there now, in one sentence. opened: the same as she says it, once, in the yard
     SOFAR            the one of the last region that is open
     through(course)  he has walked as far as the road goes      ended(course)  and has spoken with everybody who is awake (`met` in the memory of the class)
     over(region, course)   is there nothing more to do for whoever is in this region? In the last one that is when he has ended, in those before it when he is through: no goal sends him on from there
     asleep(course, where)   awake(course, here)   → what goes with a goal in the class and in the yard, { want, why }: where he goes when he falls asleep, and before that what is new there; who woke up
                      and waits for him. where: 'rise', he has just woken up at his desk, 'sits', he is in the class, and nothing in the yard. here: he is in the class
     news(course)     opened(course)  for whoever has done all there was and has not been in the region that is new since. Else null
                      course: save.course('k25') */
import { OPEN, resumeAt } from '../../game/places.js';
import { SAVED } from './class/seats.js';

const HE = ['argyris', 'epsilon', 'halt', 'pump', 'stack', 'tape'], men = ids => ids.some(id => HE.includes(id)), names = ids => { const all = ids.map(id => `${HE.includes(id) ? 'ο' : 'η'} ${SAVED[id].name}`); return all.length > 1 ? `${all.slice(0, -1).join(', ')} και ${all.at(-1)}` : all[0]; };
const NOW = {
  goal: 'Η ιστορία φτάνει ως εδώ για την ώρα, και μπορείς να τριγυρίσεις όσο θες', why: null,   /* nothing is to be done, so there is no reason for it either */
  awake: ids => `Στην τάξη ${ids.length > 1 ? 'ξύπνησαν' : 'ξύπνησε'} ${names(ids)}.`,
  here: ids => { const all = names(ids), one = ids.length < 2; return `${all[0].toUpperCase()}${all.slice(1)} ${one ? 'ξύπνησε' : 'ξύπνησαν'} κι ${men(ids) ? one ? 'αυτός' : 'αυτοί' : one ? 'αυτή' : 'αυτές'}.`; }
}, DREAMT = ids => `Φαίνεται πως ${ids.length > 1 ? 'είδαν στον ύπνο τους' : `είδε στον ύπνο ${men(ids) ? 'του' : 'της'}`} το ίδιο μέρος με εσένα.`;
export const ENDS = {
  'k25/coast': {
    ...NOW, want: 'Ο δρόμος μετά τη γέφυρα δεν είναι έτοιμος. Η πρόοδός σου έχει σωθεί.', granny: 'Ο δρόμος μετά τη γέφυρα δεν άνοιξε ακόμα. Θα σου πω εγώ.',
    asleep: 'Αν ξανακοιμηθείς στο θρανίο σου, θα γυρίσεις στο χωριό.', sits: 'Μόλις σε πάρει ο ύπνος, θα γυρίσεις στο χωριό.', still: 'Αν κοιμηθείς πάλι στο θρανίο σου, θα γυρίσεις στο χωριό.', rise: 'Όποτε θελήσεις να γυρίσεις στο χωριό, μπορείς να ξανακαθίσεις εδώ και να κοιμηθείς.', done: ({ sheet, lamp }) => !!(sheet && lamp)
  },
  'k25/plain': {
    ...NOW, want: 'Το Βουνό δεν είναι έτοιμο ακόμα. Η πρόοδός σου έχει σωθεί.', granny: 'Δεν μπορούμε να πάμε ακόμα στο Βουνό. Μόλις μπορέσουμε, θα σου το πω.',
    asleep: 'Αν κοιμηθείς πάλι στο θρανίο σου, θα γυρίσεις στον Κάμπο.', rise: 'Για να γυρίσεις στον Κάμπο, κάθισε πάλι στο θρανίο σου.',
    news: 'Η γέφυρα στο χωριό κατέβηκε, και τώρα μπορείς να περάσεις απέναντι.', opened: ['Θυμάσαι τη γέφυρα στο χωριό; Τώρα μπορούμε να περάσουμε απέναντι.', 'Αν θες να πάμε, κάθισε στο θρανίο σου και κοιμήσου λίγο.'], done: ({ gone }) => !!gone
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
export function asleep(course, where = 'asleep') { const now = news(course), at = ENDS[resumeAt('k25', course.at)] ?? ENDS['k25/coast'], there = at[now && where !== 'rise' ? 'still' : where] ?? at.asleep; return now ? { want: now, why: there } : { want: there }; }
export const awake = (course, here = false) => { const ids = left(course); return ids.length ? { want: SOFAR[here ? 'here' : 'awake'](ids), why: DREAMT(ids) } : null; };
