/* How sharp the picture is. Three steps: low, normal, sharp (LINES in src/config.js).
   The game begins with sharp, «Καθαρή». Nobody chose that, so from a computer that cannot do it the game takes it back: before the curtain opens, if
   already one picture costs too much, and later, if it stays below 50 fps and fewer pixels really help. From then on it is «Αυτόματη».

   «Αυτόματη» begins at normal, where nobody is slower than he ever was. Sharper is only ever tried behind a closed curtain, and only
   where a frame costs so little that there is room for it: so a weak computer never sees it, and a strong one sees nothing else.
   What the frames then really do has the last word.

   createPace({ show, cost, back, fine }) → {       back()   the sharp picture was taken back, for this visit      fine()   it has done well with it for a minute (src/settings.js counts)
     show(step)      draw that sharp from now on          cost()   ms for one picture as sharp as now, until it is really painted
     reset(choice, his)   'auto' or a step. his: the player chose it himself, and then nobody touches it
     look()          behind the curtain, with the scene ready: is there room for a sharper picture?
     tick(dt)        once a frame that was drawn. Below 50 fps for two seconds a sharp picture becomes a normal one. Below 33 for
                     four, a normal one becomes a low one, and comes back if that did not help
     rest(secs)      for so long what the frames do does not count: something else holds the computer up, and we know it (src/book/warm.js)
     step            how sharp it is now                    settled   it will not look for less any more */
/** How sharp it is now, for whoever draws: where it is not sharp, what would be smaller than a dot is left out (sieve.js). It changes together with the picture and never by itself, so nobody sees
    it go. All is there until a pace says something: for tests, and for tools that make a place by themselves. */
export const detail = { step: 'sharp' };

const ROOM = 7, FULL = 14;        /* ms: a sharp picture may cost this much. A normal one that costs that much: this is not a computer for more */
const SMOOTH = 50, SLOW = 33, HELPS = 1.12, CHANCES = 2, WELL = 15;   /* WELL: so many times four seconds, with one between them */

export function createPace({ show, cost, back = () => {}, fine = () => {} }) {
  const p = {
    step: 'normal', auto: true, ours: false, chances: CHANCES, tried: 0,
    get settled() { return p.tried < 0; }
  };
  let sum = 0, n = 0, wait = 2, bad = 0, well = 0;
  const clear = pause => { sum = n = 0; wait = pause; }, go = step => { bad = 0; clear(1); detail.step = step; if (step !== p.step) { p.step = step; show(step); } };
  p.reset = (choice = 'auto', his = true) => { p.auto = choice === 'auto'; p.ours = !p.auto && !his; p.tried = 0; p.chances = CHANCES; go(p.auto ? 'normal' : choice); };
  const give = () => { p.ours = false; p.auto = true; p.tried = p.chances = 0; go('normal'); back(); };
  p.rest = secs => clear(Math.max(wait, secs));
  p.look = () => {
    /* Asked twice, because a computer that is busy with something else for a moment is not a weak one. */
    if (p.ours && p.step === 'sharp') { if (cost() > 1000 / SLOW && cost() > 1000 / SLOW) give(); return; }
    if (!p.auto || p.step !== 'normal' || !p.chances) return;
    const now = cost();
    if (now > FULL) p.chances = 0;
    /* About twice as many pixels, and not everything is pixels. The second look is at the sharp picture itself. */
    if (now > ROOM * .7) return;
    go('sharp');
    if (cost() > ROOM) go('normal');
  };
  p.tick = dt => {
    if (!p.auto && !p.ours || dt > .25 || p.auto && p.step !== 'sharp' && p.tried < 0) return;
    if (wait > 0) { wait -= dt; return; }
    sum += dt; n++;
    const fps = n / sum;
    if (p.ours) {
      if (sum < 4) return;
      clear(1);
      if (p.step === 'sharp') { if (fps < SMOOTH) { p.tried = fps; go('normal'); } else if (++well === WELL) fine(); }
      else if (fps >= p.tried * HELPS) give();
      else { p.ours = false; go('sharp'); }   /* it was not the pixels. He gets them back, and is left alone */
      return;
    }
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
