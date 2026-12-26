/* The player's bag: granny gives it in the yard (src/world/spots.js), and nobody goes to the class without it. There are coins in it, and the book of the
   course. No number of anything is shown.
     hasBag()     has the player got it? True for good, in every place and after closing the page. Whoever has ever been beyond the yard has it too: there was
                  a time when one could walk past her, and nobody goes back for it now, or is left without his book (25/12/2026)
     takeBag(game)   now he has: it is on his back, it sounds, and it is remembered. Does nothing the second time
     wear(game)   puts the bag on his back if it is his. src/main.js calls it on arrival, so it can also restore Lena's whistle in an old save, even on a direct visit to town */
import { save } from '../game/save.js';

const mem = () => save.course('campus').places.yard ??= {};   /* what the yard remembers: game.mem there. `pack`, because `bag` was the one with the envelopes */

export const hasBag = () => !!mem().pack || !!save.course('k25').at;
export function wear(game) {
  if (hasBag()) game.hero.bag(true);
  const p = save.course('k25').places;
  if (p['k25/plain']?.red && !p['k25/land']?.whistle) { (p['k25/land'] ??= {}).whistle = true; game.keep(); }
}
export function takeBag(game) {
  if (hasBag()) return;
  mem().pack = true; game.keep(); wear(game); game.sound('bag');
}
