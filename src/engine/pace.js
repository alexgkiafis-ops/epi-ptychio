/* How sharp the picture is, when the player leaves it to the game («Αυτόματη»). Three steps: low, normal, sharp (LINES in src/config.js).
   It begins at normal, where nobody is slower than he ever was. Sharper is only ever tried behind a closed curtain, and only
   where a frame costs so little that there is room for it: so a weak computer never sees it, and a strong one sees nothing else.
   What the frames then really do has the last word.

   createPace({ show, cost }) → {
     show(step)      draw that sharp from now on          cost()   ms for one picture as sharp as now, until it is really painted
     reset(choice)   'auto' or a step: what the player chose
     look()          behind the curtain, with the scene ready: is there room for a sharper picture?
     tick(dt)        once a frame that was drawn. Below 50 fps for two seconds a sharp picture becomes a normal one. Below 33 for
                     four, a normal one becomes a low one, and comes back if that did not help
     step            how sharp it is now                    settled   it will not look for less any more */
const ROOM = 7, FULL = 14;        /* ms: a sharp picture may cost this much. A normal one that costs that much: this is not a computer for more */
const SMOOTH = 50, SLOW = 33, HELPS = 1.12, CHANCES = 2;

export function createPace({ show, cost }) {
  const p = {
    step: 'normal', auto: true, chances: CHANCES, tried: 0,
    get settled() { return p.tried < 0; }
  };
  let sum = 0, n = 0, wait = 2, bad = 0;
  const clear = pause => { sum = n = 0; wait = pause; }, go = step => { bad = 0; clear(1); if (step !== p.step) { p.step = step; show(step); } };
  p.reset = (choice = 'auto') => { p.auto = choice === 'auto'; p.tried = 0; p.chances = CHANCES; go(p.auto ? 'normal' : choice); };
  p.look = () => {
    if (!p.auto || p.step !== 'normal' || !p.chances) return;
    const now = cost();
    if (now > FULL) p.chances = 0;
    /* About twice as many pixels, and not everything is pixels. The second look is at the sharp picture itself. */
    if (now > ROOM * .7) return;
    go('sharp');
    if (cost() > ROOM) go('normal');
  };
  p.tick = dt => {
    if (!p.auto || dt > .25 || p.step !== 'sharp' && p.tried < 0) return;
    if (wait > 0) { wait -= dt; return; }
    sum += dt; n++;
    const fps = n / sum;
    if (p.step === 'sharp') {
      if (sum < 1) return;
      bad = fps < SMOOTH ? bad + 1 : 0;
      clear(0);
      if (bad === 2) { p.chances--; go('normal'); }
      return;
    }
    if (sum < 4) return;
    clear(1);
    if (p.tried) { if (fps < p.tried * HELPS) go('normal'); p.tried = -1; }
    else if (fps < SLOW) { p.tried = fps; go('low'); }
  };
  return p;
}
