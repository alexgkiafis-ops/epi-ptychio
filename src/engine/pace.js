/* How sharp the picture is and how far one sees. Three steps (LINES in src/config.js): sharp, «Καθαρή», all of it. normal, «Κανονική»: the same near him, and the simple shapes of what is far away begin sooner.
   low, «Πρόχειρη»: that, and drawn with half as many dots, which is what costs where there is no graphics card.
   The game begins with sharp, «Καθαρή», and what somebody has he keeps, however slow his computer is: nobody but he changes it (the user, 26/12/2026: «I had said settings should be best quality by default so I do not
   know why you keep changing that». Three times a rule of ours had taken it away because the computer was busy for a moment). Whoever has a slideshow for ten seconds is told once that there is a lighter picture: heavy().

   «Αυτόματη» is for whoever chooses it. It begins with normal. Behind the curtain it tries sharp where a frame costs so little that there is room for it, and goes to low where one costs far too much. What the frames then
   really do has the last word.

   createPace({ show, cost, heavy, reach }) → {
     heavy(step)     it has not run for ten seconds, with the picture that he keeps. Said once. hard: is it like that here
     reach           for tools only, a fixed distance multiplier
     show(step)      draw that sharp from now on          cost()   ms for one picture as sharp as now, until it is really painted
     reset(choice)   'auto' or a step
     look()          behind the curtain, with the scene ready: «Αυτόματη» asks whether there is room for a sharper picture
     tick(dt, crowd) once a frame that was drawn. «Αυτόματη»: first give back the extra distance below 45 fps for two seconds. Below 50 fps for two seconds a sharp picture becomes a normal one. Below 33 for
                     four, a normal one becomes a low one, and comes back if that did not help.
                     crowd: others walk by, or two places are in the picture. Then only the distance is judged: it costs most just there, and to
                     give some of it back is hardly seen. How fast this computer is does not show in such a moment, and the picture would stay coarse after it
     rest(secs)      for so long what the frames do does not count: something else holds the computer up, and we know it (src/book/warm.js)
     step            how sharp it is now                    settled   it will not look for less any more */
/** What to draw. Places made on their own (tests and tools) see the usual distance, even in a sharp picture. */
export const detail = { step: 'sharp', reach: 1 };
/** A trial picture must not count as having seen something, or it may stay on after the trial fails. */
export let trial = false;

/* How far one sees: MIDDLE for everybody, LONG in a sharp picture. LIGHT: ms that one picture may cost with it, asked behind the curtain, when the computer has most to do anyway. With «Αυτόματη» it is there unless that is
   really too much, and goes back to MIDDLE when he really plays below QUICK. Once the short distances were for everybody whose computer was busy at that moment, and that is what the user saw: «I see little stuff keep
   spawning, ledder just spawns, puzzles just spawn, doesnt feel nice like the first world used to feel». On one core without a card MIDDLE costs a tenth more than nothing at all */
const LONG = 2.5, MIDDLE = 1.6, LIGHT = 25, QUICK = 45, GLIDE = 2;
const ROOM = 7, FULL = 30;        /* ms: a sharp picture may cost this much. A normal one that costs that much: this is a computer for low */
const SMOOTH = 50, SLOW = 33, HELPS = 1.12, CHANCES = 2;
const HARD = 24, TELLS = 10;      /* below so many fps for so many seconds: then he hears of the lighter picture */

export function createPace({ show, cost, reach, heavy = () => {} }) {
  const p = {
    step: 'normal', auto: true, chances: CHANCES, tried: 0,
    get settled() { return p.tried < 0; }, get hard() { return told || p.auto && p.step === 'low'; }
  };
  let sum = 0, n = 0, wait = 2, bad = 0, from = 1, to = 1, elapsed = GLIDE, slow = 0, told = false;
  const set = r => { from = to = detail.reach = r; elapsed = GLIDE; slow = 0; };
  const clear = pause => { sum = n = 0; wait = pause; }, go = step => { bad = 0; clear(1); detail.step = step; set(reach ?? (step === 'sharp' ? LONG : MIDDLE)); if (step !== p.step) { p.step = step; show(step); } };
  p.reset = (choice = 'sharp') => { p.auto = choice === 'auto'; p.tried = 0; p.chances = CHANCES; go(p.auto ? 'normal' : choice); };
  p.rest = secs => { slow = 0; clear(Math.max(wait, secs)); };
  p.look = () => {
    if (!p.auto) return;
    if (p.step === 'sharp') set(reach ?? MIDDLE);
    else {
      if (p.step !== 'normal' || !p.chances) return;
      const now = cost();
      if (now > FULL) { p.chances = 0; go('low'); p.tried = -1; return; }
      if (now > ROOM * 2) p.chances = 0;   /* and not asked again at every door */
      if (now > ROOM) return;
      go('sharp'); set(reach ?? MIDDLE);
    }
    if (reach !== undefined) return;
    /* The curtain is still closed. A busy computer gets a second chance. */
    bad = 0; clear(1);
    trial = true;
    try {
      set(LONG);
      if (cost() > LIGHT && cost() > LIGHT) set(MIDDLE);
    } finally { trial = false; }
  };
  /** He keeps what he has. Only whoever hardly moves is told, once. */
  function keeps(dt, crowd) {
    if (told || crowd || dt > 2) return;
    if (wait > 1e-9) { wait -= dt; return; }
    sum += dt; n++;
    if (sum < 1 - 1e-9) return;
    slow = n / sum < HARD ? slow + sum : 0; clear(0);
    if (slow >= TELLS) { told = true; heavy(p.step); }
  }
  p.tick = (dt, crowd = false) => {
    if (!p.auto) return keeps(dt, crowd);
    if (dt > .25) return;
    if (elapsed < GLIDE) {
      elapsed += dt;
      if (elapsed >= GLIDE - 1e-9) set(to);
      else detail.reach = from + (to - from) * elapsed / GLIDE;
      return;
    }
    const longer = reach === undefined && to > MIDDLE;
    if (crowd && !longer) return p.rest(1);
    if (p.step !== 'sharp' && p.tried < 0) return;
    if (wait > 1e-9) { wait -= dt; return; }
    sum += dt; n++;
    const fps = n / sum;
    if (longer) {
      if (sum < 1 - 1e-9) return;
      slow = fps < QUICK - 1e-9 ? slow + 1 : 0;
      clear(0);
      if (slow === 2) { slow = elapsed = 0; from = to; to = MIDDLE; }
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
