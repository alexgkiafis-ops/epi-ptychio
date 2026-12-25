/* Somebody who has walked as far as the road goes today, whichever region is the last one that is open (src/courses/k25/sofar.js). So a test of the end holds for the next region too.
     walked({ but })  → { places, last, before }   places: all he remembers of the regions, for save.course('k25').places or `met` of kit/place.js. last: the last region. before: the one before it, or null
                        but: 'last': he has done all there was before the last region was open, and has not been in it */
import { ENDS, SOFAR } from '../../src/courses/k25/sofar.js';

const rails = { 'locked a': true, 'locked b': true, 'open a': true, 'open b': true };
const VILLAGE = { seen: true, hill: 'told', heard: true, met: true, pier: true, hands: 4, rails, letters: true, walked: 6, called: true, lamp: true, wish: true, told: true, tried: { alarm: true, pass: true }, bridge: true, sheet: true, at: { n: 3, text: 'tolls' } };
export async function walked({ but = null } = {}) {
  const ids = Object.keys(ENDS), last = ids.find(id => ENDS[id] === SOFAR), way = ids.slice(0, ids.indexOf(last) + (but === 'last' ? 0 : 1)), places = {};
  for (const id of way) {
    places[id] = id === 'k25/coast' ? structuredClone(VILLAGE) : { ...(await import(`../../src/courses/${id}/play.js`)).before('leave'), gone: true };   /* every region after the village ends at a station that is called so */
    if (!ENDS[id].done(places[id])) throw new Error(`${id}: test/kit/road.js does not know what is remembered of it when all of it is done (done() in src/courses/k25/sofar.js)`);
  }
  return { places, last, before: ids[ids.indexOf(last) - 1] ?? null };
}
