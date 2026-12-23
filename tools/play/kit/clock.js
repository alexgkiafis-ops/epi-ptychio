/* The page's clock, in our hands. It goes into the page as text, before any of the page's own code (`before` in browser.mjs),
   so it may use nothing from outside itself. Until hold() time flows as usual. After it, no timer rings and performance.now()
   stands still until pass(ms), which lets that much time go by at once and rings whatever was due on the way, in its order.
   Words that appear letter by letter, curtains and messages therefore keep in step with a game that is played faster than real time.
   Math.random gives the same numbers every time for the same seed, so a run that went wrong goes wrong again. */
export function takeClock(w, seed) {
  const frame = w.requestAnimationFrame?.bind(w), clock = {
    held: false,
    /** The real ones, for whoever has to wait for a download. */
    real: { now: w.performance.now.bind(w.performance), after: w.setTimeout.bind(w), every: w.setInterval.bind(w) },
    hold() { at = clock.real.now(); clock.held = true; },
    pass(ms) { const end = at + ms; ring(end); at = end; }
  };
  const list = new Map();
  let at = 0, last = 0;
  const now = () => clock.held ? at : clock.real.now();
  /* At least one millisecond, as in a browser. With less, a timer that is a hair too early asks for itself again for ever. */
  const add = (every, f, ms, args) => { ms = Math.max(1, +ms || 0); list.set(++last, { f, args, due: now() + ms, every: every && ms }); return last; };
  function ring(until) {
    for (;;) {
      let id = 0, t = null;
      for (const [k, v] of list) if (v.due <= until && (!t || v.due < t.due)) { id = k; t = v; }
      if (!t) return;
      if (clock.held) at = Math.max(at, t.due);
      /* An interval that was asleep for long rings once, not once for every time it missed. */
      if (t.every) t.due = Math.max(t.due + t.every, clock.held ? 0 : until); else list.delete(id);
      try { t.f(...t.args); } catch (e) { clock.real.after(() => { throw e; }); }
    }
  }
  w.setTimeout = (f, ms, ...args) => add(false, f, ms, args);
  w.setInterval = (f, ms, ...args) => add(true, f, ms, args);
  w.clearTimeout = w.clearInterval = id => { list.delete(id); };
  w.performance.now = now;
  if (frame) w.requestAnimationFrame = f => frame(() => f(now()));
  clock.real.every(() => { if (!clock.held) ring(now()); }, 4);
  w.Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return w.clock = clock;
}
