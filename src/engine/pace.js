/* How sharp the picture is and how far one sees. Three steps: low, normal, sharp (LINES in src/config.js).
   The game begins with sharp, «Καθαρή». Nobody chose that, so from a computer that cannot do it the game takes it back: before the curtain opens, if
   already one picture costs too much, and later, if it stays below 50 fps and fewer pixels really help. From then on it is «Αυτόματη».

   «Αυτόματη» begins at normal, where nobody is slower than he ever was. Sharper is only ever tried behind a closed curtain, and only
   where a frame costs so little that there is room for it: so a weak computer never sees it, and a strong one sees nothing else.
   What the frames then really do has the last word.

   createPace({ show, cost, back, fine, reach }) → {       back()   the sharp picture was taken back, for this visit      fine()   it has done well with it for a minute (src/settings.js counts)
     reach           for tools only, a fixed distance multiplier in a sharp picture
     show(step)      draw that sharp from now on          cost()   ms for one picture as sharp as now, until it is really painted
     reset(choice, his)   'auto' or a step. his: the player chose it himself, and then nobody touches it
     look()          behind the curtain, with the scene ready: is there room for a sharper picture?
     tick(dt, crowd) once a frame that was drawn. First give back the extra distance below 45 fps for two seconds.
                     Below 50 fps for two seconds a sharp picture becomes a normal one. Below 33 for
                     four, a normal one becomes a low one, and comes back if that did not help.
                     crowd: others walk by, or two places are in the picture. Then only the distance is judged: it costs most just there, and to
                     give some of it back is hardly seen. How fast this computer is does not show in such a moment, and the picture would stay coarse after it
     rest(secs)      for so long what the frames do does not count: something else holds the computer up, and we know it (src/book/warm.js)
     step            how sharp it is now                    settled   it will not look for less any more */
/** What to draw. Places made on their own (tests and tools) see the usual distance, even in a sharp picture. */
export const detail = { step: 'sharp', reach: 1 };
/** A trial picture must not count as having seen something, or it may stay on after the trial fails. */
export let trial = false;

/* How far one sees: MIDDLE for everybody, LONG in a sharp picture. LIGHT: ms that one picture may cost with it, asked behind the curtain, when the computer has most to do anyway. It is there unless that is
   really too much, and goes back to MIDDLE when he really plays below QUICK. Once the short distances were for everybody whose computer was busy at that moment, and that is what the user saw: «I see little stuff keep
   spawning, ledder just spawns, puzzles just spawn, doesnt feel nice like the first world used to feel». On one core without a card MIDDLE costs a tenth more than nothing at all */
const LONG = 2.5, MIDDLE = 1.6, LIGHT = 25, QUICK = 45, GLIDE = 2;
const ROOM = 7, FULL = 14;        /* ms: a sharp picture may cost this much. A normal one that costs that much: this is not a computer for more */
const SMOOTH = 50, SLOW = 33, HELPS = 1.12, CHANCES = 2, WELL = 15;   /* WELL: so many times four seconds, with one between them */

export function createPace({ show, cost, reach, back = () => {}, fine = () => {} }) {
  const p = {
    step: 'normal', auto: true, ours: false, chances: CHANCES, tried: 0,
    get settled() { return p.tried < 0; }
  };
  let sum = 0, n = 0, wait = 2, bad = 0, well = 0;
  let from = 1, to = 1, elapsed = GLIDE, slow = 0, good = 0;
  const set = r => { from = to = detail.reach = r; elapsed = GLIDE; slow = good = 0; };
  const clear = pause => { sum = n = 0; wait = pause; }, go = step => { bad = 0; clear(1); detail.step = step; set(reach ?? (step === 'sharp' ? LONG : MIDDLE)); if (step !== p.step) { p.step = step; show(step); } };
  p.reset = (choice = 'auto', his = true) => { p.auto = choice === 'auto'; p.ours = !p.auto && !his; p.tried = 0; p.chances = CHANCES; go(p.auto ? 'normal' : choice); };
  const give = () => { p.ours = false; p.auto = true; p.tried = p.chances = 0; go('normal'); back(); };
  p.rest = secs => { slow = good = 0; clear(Math.max(wait, secs)); };
  p.look = () => {
    if (p.step === 'sharp') {
      set(reach ?? MIDDLE);
      /* Judge the pixels at the usual distance. A busy computer gets a second chance. */
      if (p.ours) {
        const base = cost();
        if (base > 1000 / SLOW && cost() > 1000 / SLOW) return give();
      }
    } else {
      if (!p.auto || p.step !== 'normal' || !p.chances) return;
      const now = cost();
      if (now > FULL) p.chances = 0;
      if (now > ROOM * .7) return;
      go('sharp'); set(reach ?? MIDDLE);
      if (cost() > ROOM) return go('normal');
    }
    if (reach !== undefined) return;
    /* The curtain is still closed. Both pictures must fit, including the extra things themselves. */
    bad = 0; clear(1);
    trial = true;
    try {
      set(LONG);
      if (cost() > LIGHT && cost() > LIGHT) set(MIDDLE);
    } finally { trial = false; }
  };
  p.tick = (dt, crowd = false) => {
    if (dt > .25) return;
    if (elapsed < GLIDE) {
      elapsed += dt;
      if (elapsed >= GLIDE - 1e-9) set(to);
      else detail.reach = from + (to - from) * elapsed / GLIDE;
      return;
    }
    const longer = reach === undefined && to > MIDDLE;
    if (crowd && !longer) return p.rest(1);
    if (!longer && !p.auto && !p.ours || p.auto && p.step !== 'sharp' && p.tried < 0) return;
    if (wait > 1e-9) { wait -= dt; return; }
    sum += dt; n++;
    const fps = n / sum;
    if (longer) {
      if (sum < 1 - 1e-9) return;
      slow = fps < QUICK - 1e-9 ? slow + 1 : 0;
      clear(0);
      /* The original sharp picture still earns its good minute, including the second between samples. */
      if (p.ours && !slow && ++good === 5) { good = 0; if (++well === WELL) fine(); }
      if (slow === 2) { slow = good = elapsed = 0; from = to; to = MIDDLE; }
      return;
    }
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
