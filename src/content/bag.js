/* The player's bag, wherever it changes hands: granny gives it in the yard (src/world/spots.js), or on the square of the coast to whoever walked
   past her. There are coins in it. No number of anything is shown.
     hasBag()     has the player got it? True for good, in every place and after closing the page
     takeBag(game)   now he has: it is on his back, it sounds, and it is remembered. Does nothing the second time
     wear(game)   puts it on his back if it is his. The yard does it at the start, so nobody else has to
   goneAhead(), leave(): has granny left the yard for the village? She leaves when the player walks into Κ25. */
import { save } from '../game/save.js';

const mem = () => save.course('campus').places.yard ??= {};   /* what the yard remembers: game.mem there. `pack`, because `bag` was the one with the envelopes */

export const hasBag = () => !!mem().pack;
export const wear = game => { if (hasBag()) game.hero.bag(true); };
export function takeBag(game) {
  if (hasBag()) return;
  mem().pack = true; game.keep(); wear(game); game.sound('bag');
}
export const goneAhead = () => !!mem().gone;
export function leave(game) { if (!goneAhead()) { mem().gone = true; game.keep(); } }
