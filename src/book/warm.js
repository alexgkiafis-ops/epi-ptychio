/* What only the very first opening costs, paid before he needs the book. A graphics card that has never painted such pages makes a small program for every kind of shape on them, and all
   pictures of the game wait for it: a whole second in a new browser, just when the film comes to the pages. After that the browser keeps them, also for his next visit.
   So the book is laid out once and its parts are painted one after the other, so faint that nobody sees them, each while nothing moves that he looks at.

     warm(hold, { quiet, busy }) → stop()        hold: of held.js        quiet() → is this such a moment? He reads a line, stands still, or has not begun yet (ingame.js)
                                       busy()   the next second does not say how fast this computer is: we hold it up ourselves (pace.js)
                                       stop()   he takes the book out now: what is not painted yet will be painted then */
const FAINT = .002, TICK = 200, REST = 400;   /* ms between two looks whether it is quiet, and between two parts */
const PARTS = ['#tabs, #tabs *', '#binding', '#paper', '.leaf:first-child, .leaf:first-child *', '.leaf:last-child', '.leaf:last-child .runner *, .leaf:last-child .foot *', '.leaf:last-child *', '#mark, #fold, .turn', '#controls, #controls *', '.yard'];
const rest = ms => new Promise(ok => setTimeout(ok, ms));

export function warm(hold, { quiet, busy = () => {} }) {
  let book = null, gone = false;
  const calm = async () => { while (!gone && !quiet()) await rest(TICK); if (!gone) busy(); return !gone; };
  const stop = () => { gone = true; book?.hide(); book = null; };
  (async () => {
    if (!await calm()) return;
    book = hold(); await book.ready;
    if (!await calm()) return;
    await book.picture(); if (gone) return;
    const only = document.createElement('style'); book.host.shadowRoot.append(only);
    for (const part of PARTS) {
      if (!await calm()) return;
      only.textContent = `:host{opacity:${FAINT}!important;visibility:visible!important;pointer-events:none!important}*{visibility:hidden!important}:is(${part}){visibility:visible!important}`;
      await rest(REST);
    }
  })().catch(e => console.warn('the book was not made ready', e)).finally(stop);
  return stop;
}
