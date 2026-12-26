/* The music of the country while he walks about: it comes a moment after he has, plays for a minute and a half, and leaves, so that for a while one hears the wind, the sea and the cicadas, and then it is back. First of
   all the calm layer of the place, and over it every layer that something he has repaired has brought: they come and go together. («I do not hear music as I explore … the world is quiet», the user, 26/12/2026: the calm layer
   had been written for that and nobody had turned it on.) It goes on from place to place: the tune does not begin anew at every bridge.

     const breath = createBreath(game, layers)     layers() → the names of the layers that are his by now, ['calm', …], or [] as long as there is to be none (he has just woken up)
     breath.start()                                he has come in, after the place has set its own layers
     breath.tick(dt, still)                        every frame in which he plays there. still: not now, somebody else has the word about the music (a machine that is running)
     breath.level                                  1 while it plays, 0 while it rests: for whoever turns the music down for a moment and back up                                                                               */
const WAIT = 5, PLAYS = 95, RESTS = 45, IN = 3, OUT = 7;
let on = false, left = WAIT;
export function createBreath(game, layers) {
  let had = 0, said = null;
  return {
    get level() { return +on; },
    start() { had = layers().length; said = null; if (!on) left = Math.min(left, WAIT); },
    tick(dt, still = false) {
      const all = layers(); if (still || !all.length) return;
      if (all.length > had && had) { on = true; left = PLAYS; said = null; }   /* something works again: now one hears all of it */
      had = all.length;
      if ((left -= dt) <= 0) { on = !on; left = on ? PLAYS : RESTS; }
      if (said === on) return;
      said = on; for (const l of all) game.audio?.layer(l, +on, on ? IN : OUT);
    }
  };
}
/** For tests: as if nobody had been anywhere. */
export const fresh = () => { on = false; left = WAIT; };
