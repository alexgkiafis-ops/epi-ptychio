/* Where the road ends today. Behind the wooden gate after the bridge no place is open yet (src/game/places.js), so whoever has written the sheet of June and made the
   lighthouse shine has nothing more to do over there. He wakes up, speaks with those who woke up with him, and from then on the class, the yard and the village say the same.
   None of them sends him to another, but he may sleep and wake up as often as he likes. When the next region opens this goes, or asks for more.
   Word for word as docs/script.md has it («Το τέλος, για την ώρα»).
     SOFAR            goal, want, why (none): the goal line. granny: what she says then, in the yard and in the village
     through(course)  he has walked as far as the road goes      ended(course)  and has spoken with everybody who is awake (`met` in the memory of the class)
                      course: save.course('k25') */
import { resumeAt } from '../../game/places.js';
import { SAVED } from './class/seats.js';

export const SOFAR = {
  goal: 'Αυτά ήταν για την ώρα', want: 'Ο δρόμος μετά τη γέφυρα δεν είναι έτοιμος. Η πρόοδός σου έχει σωθεί.', why: null,   /* nothing is to be done, so there is no reason for it either */
  granny: 'Ο δρόμος μετά τη γέφυρα δεν άνοιξε ακόμα. Θα σου πω εγώ.'
};
export function through({ at, places, awards }) {
  const { sheet, lamp } = places['k25/coast'] ?? {};
  return !!(sheet && lamp) && !awards.sunset && !places.k25?.end && ['k25', 'k25/coast'].includes(resumeAt('k25', at));
}
export function ended(course) {
  if (!through(course)) return false;
  const awake = Object.keys(SAVED).filter(id => course.saved[id]);
  return awake.length > 0 && awake.every(id => course.places.k25?.met?.[id]);
}
