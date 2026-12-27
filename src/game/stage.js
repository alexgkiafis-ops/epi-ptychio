/* Scenes: somebody talks, the camera turns, a gate falls. A scene is an async function that waits with `await s.…`.
   Its only clock is update(dt), so a paused game holds it and nobody needs a timer.

   Several can run side by side: a parade marches on while you talk to somebody else. The player, the camera and the black bars
   belong to one of them at a time, the last that asked for the player. The others go on, but wait for their turn to speak.
   Speaking, filming and walking are done by `crew` (src/main.js), so the tests play scenes in Node.

     play(id, script, { once, free, always })   A promise of what the script returns. It settles only when the script reaches its end:
                  what follows `await game.scene(…)` never happens after the player has left. null: it was for once, and has been seen.
                  once: one time for ever. free: the player keeps walking, without bars. always: what one does as often as one likes, as looking through
                  the telescope: it is as new every time, so E sends on the line and never the whole scene. A scene that is already on does not start again.
     update(dt)   next()   what E does: the rest of the words, then the next line. true if there was something to do
     skip()       a scene that has been seen before: every `await s.…` is over at once, so the world ends up as if it had been watched.
                  A question stops the hurry, because nobody answers in place of the player. true if there was something to skip
     cut()        the player leaves. Each script stops at the `await` where it is, and its `finally` still runs. A walk cut short cannot put its actor back afterwards.
     playing      a scene is running, even if he can walk     holds    a scene has the player     asking   the player has to choose     rushing   being skipped: nobody should hear it */

const CUT = Symbol('cut');
const ENDLESS = 500;   /* waits in one skipped scene. More is a loop, and it would never give the browser back. */
const WORDS = 45;      /* before the player does something again (docs/rules.md) */
const never = () => new Promise(() => {}), count = text => text.trim().split(/\s+/).length;

export function createStage(crew) {
  const on = [], after = [];   /* after: scripts that ended before something they had started */
  let asker = null, holder = null, shown = null;

  /* Who has the player now? The bars and the camera follow. */
  function settle(secs) {
    const was = holder;
    holder = null;
    for (const c of on) if (!c.free) holder = c;
    if (holder !== was) crew.hold(!!holder, !!holder?.old);
    let shot = holder?.shot ?? null;
    if (!holder) for (const c of on) shot = c.shot ?? shot;
    if (shot === shown) return 0;
    shown = shot;
    return crew.look(shot && shot.target, secs === undefined ? shot?.o ?? {} : { ...shot?.o, secs });
  }

  /* There is one talk box. Whoever has the player may always speak. Anybody else pushes away only words older than his scene. */
  const may = c => !asker && (holder ? holder === c : !crew.saying || crew.line <= c.born || crew.line === c.line);

  /* ---------- Waiting ---------- */
  /* w: begin() starts it, tick(dt) says when it is over, end() gets there at once. Without end() it cannot be hurried. */
  function until(c, w) {
    if (c.dead) return quiet(Promise.reject(CUT));
    if (c.rush && w.end) {
      if (++c.rushed > ENDLESS) { drop(c); settle(); return quiet(Promise.reject(CUT)); }
      w.end();
      return Promise.resolve(w.value);
    }
    c.waits.push(w);
    const p = quiet(new Promise((ok, no) => { w.ok = ok; w.no = no; }));
    w.begin?.();
    return p;
  }
  /* A script need not wait for everything it starts, and what it leaves alone must not complain when the scene is cut. */
  const quiet = p => { p.catch(() => {}); return p; };
  function over(waits, w) { const i = waits.indexOf(w); if (i >= 0) { waits.splice(i, 1); w.ok(w.value); } }
  function tick(waits, dt) { for (let i = 0; i < waits.length;) { const w = waits[i]; if (w.tick(dt)) over(waits, w); if (waits[i] === w) i++; } }
  function drop(c) {
    c.dead = true; c.rush = false;
    for (const w of c.waits.splice(0)) { if (w === asker) asker = null; w.no(CUT); }
    const i = on.indexOf(c);
    if (i >= 0) on.splice(i, 1);
  }
  function hurry(c) {
    c.rush = true; c.rushed = 0;
    for (const w of c.waits.filter(w => w.end)) { w.end(); over(c.waits, w); }
  }

  /** What a script gets. who: a character, { who, voice }, or null for the pigeon's own thought. */
  const tools = c => ({
    /** Over when it has been read, or with E. */
    say(who, text, more) {
      if (!c.free && (c.words += count(text)) > WORDS) { crew.long?.(c.id, c.words); c.words = -Infinity; }
      const w = { line: 0, whole: false,
        begin() { if (may(c)) w.line = c.line = crew.say(who, text, more); },
        tick() {
          if (!w.line) w.begin();
          else if (crew.line !== w.line) { if (w.whole) return true; w.line = 0; }   /* pushed away: said again later, unless it had been read */
          else if (!crew.saying) return true;
          else w.whole = !crew.typing;
          return false;
        },
        end() { if (w.line && crew.line === w.line) crew.hush(); }
      };
      return until(c, w);
    },
    /** Which one: 0 for the first. */
    ask(who, text, options) {
      for (const o of on) o.rush = false;
      if (!c.free && (c.words += count(text)) > WORDS) crew.long?.(c.id, c.words);
      c.words = 0;
      const w = {
        begin() {
          if (!may(c)) return;
          asker = w; c.line = crew.line + 1;
          crew.ask(who, text, options).then(i => { if (asker !== w) return; asker = null; w.value = i; over(c.waits, w); });
        },
        tick() { if (!asker) w.begin(); return false; }
      };
      return until(c, w);
    },
    /** target: a character, a point { x, y, z } or a camera of your own { from, at }. null: back behind the player. */
    look(target, o = {}) {
      let left = 0;
      return until(c, {
        begin() { c.shot = target ? { target, o } : null; left = settle(target ? undefined : o.secs); },
        tick: dt => (left -= dt) <= 0,
        end() { c.shot = target ? { target, o } : null; settle(.4); }
      });
    },
    /** Whoever cannot get there is put there in the end, so nobody waits for ever behind a chair. */
    walk(who, x, z, o) {
      let left = 0, there = false;
      return until(c, {
        begin() { left = crew.limit(who, x, z, o); crew.walk(who, x, z, o).then(arrived => {
          if (!c.dead && arrived === false && !who.walking) crew.put(who, x, z, o);
          there = true;
        }); },
        tick: dt => there || (left -= dt) < 0 && (crew.put(who, x, z, o), true),
        end: () => crew.put(who, x, z, o)
      });
    },
    pose(who, pose) { if (!c.dead) crew.pose(who, pose); },
    /** each(k): on every frame, with k from 0 to 1 and always 1 in the end. For whatever moves meanwhile. */
    wait(secs, each) {
      let t = 0;
      return until(c, { tick(dt) { t += dt; each?.(t < secs ? t / secs : 1); return t >= secs; }, end: () => each?.(1) });
    },
    /** true while it is being skipped, for a script that waits for something of its own */
    get skipped() { return c.rush; }
  });

  /* ---------- From start to end ---------- */
  async function run(c) {
    on.push(c); settle();
    let value, whole = false;
    try { value = await c.script(tools(c)); whole = !c.dead; } catch (e) { if (e !== CUT) crew.fail(c.id, e); }
    if (c.dead) return;
    on.splice(on.indexOf(c), 1);
    if (c.waits.length) after.push(c);
    c.shot = null; c.rush = false; settle();
    if (whole) { crew.saw(c.id); c.done(value); }
  }

  return {
    play(id, script, { once = false, free = false, always = false } = {}) {
      if (on.some(c => c.id === id)) return never();
      const old = !always && !!crew.seen(id);
      if (once && old) return Promise.resolve(null);
      const c = { id, script, free, old, born: crew.line, line: 0, words: 0, waits: [], shot: null, dead: false, rush: old && on.some(o => o.rush), rushed: 0 };
      if (!c.rush) for (const o of on) o.rush = false;   /* something new inside a skipped scene is worth watching */
      return new Promise(done => { c.done = done; run(c); });
    },
    update(dt) {
      for (let i = 0; i < on.length; i++) tick(on[i].waits, dt);
      for (let i = after.length; i--;) { tick(after[i].waits, dt); if (!after[i]?.waits.length) after.splice(i, 1); }
    },
    next() {
      if (crew.typing) { crew.finish(); return true; }
      if (crew.saying) for (const c of on) for (const w of c.waits) if (w.line && w.line === crew.line) { crew.hush(); over(c.waits, w); return true; }
      return false;
    },
    skip() {
      if (!holder?.old || asker) return false;
      for (const c of [...on]) if (!c.free && c.old) hurry(c);
      return true;
    },
    cut() {
      /* A scene that has the player can only end this way if it sent him off itself. */
      for (const c of [...on]) { if (!c.free) crew.saw(c.id); drop(c); }
      for (const c of after.splice(0)) drop(c);
      settle(0);
    },
    get playing() { return !!on.length; },
    get holds() { return !!holder; },
    get asking() { return !!asker; },
    get rushing() { return on.some(c => c.rush); }
  };
}
