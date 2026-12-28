/* Scenes: somebody talks, the camera turns, a gate falls. A scene is an async function that waits with `await s.…`.
   Its only clock is update(dt), so a paused game holds it and nobody needs a timer.

   Several can run side by side: a parade marches on while you talk to somebody else. The player, the camera and the black bars
   belong to one of them at a time, the last that asked for the player. The others go on, but wait for their turn to speak.
   Speaking, filming and walking are done by `crew` (src/main.js), so the tests play scenes in Node.

     play(id, script, { once, free, always })   A promise of what the script returns. It settles only when the script reaches its end:
                  what follows `await game.scene(…)` never happens after the player has left. null: it was for once, and has been seen.
                  once: one time for ever. free: the player keeps walking, without bars. always: what one does as often as one likes, as looking through
                  the telescope: it is as new every time, so E sends on the line and never the whole scene. A scene that is already on does not start again.
     walk()  a new walking press ends the current insert without advancing the line. An abandoned question has no answer.
     update(dt, feet, jump)   a jump or three metres on foot end the picture of a free talk. Its words go on, line by line, as long as he can hear whoever speaks. use(spot) goes on with what he left behind out of earshot,
                  or when somebody else took the word, while its task and setting still hold.
     released   cut straight back to him this frame if he left a picture on foot
     expire()   after the place has acted, before drawing the frame: forget what was left behind about a task it just finished.
     next()   what E does: the rest of the words, then the next line. true if there was something to do
     skip()       a scene that has been seen before: every `await s.…` is over at once, so the world ends up as if it had been watched.
                  A question stops the hurry, because nobody answers in place of the player. true if there was something to skip
     cut()        the player leaves. Each script stops at the `await` where it is, and its `finally` still runs. A walk cut short cannot put its actor back afterwards.
     playing      a scene is running, even if he can walk     holds    a scene has the player     asking   the player has to choose     rushing   being skipped: nobody should hear it */

const CUT = Symbol('cut');
const ENDLESS = 500;   /* waits in one skipped scene. More is a loop, and it would never give the browser back. */
const never = () => new Promise(() => {});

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

  /* A speaker can finish one interrupted answer on request. The task is a
     name supplied by the place, independent of its wording and of the goal card. */
  let released = false;
  const rest = new Map(), id = who => who?.id ?? who?.who ?? who;
  /* 28/12/2026, «I noticed lot of dialuge cut offs that I did not intend to happen». For a day three metres on foot, a jump or the next task took the words away in the middle, also those of grandma, who walks beside him.
     Whoever has begun to speak says it to the end, line by line, while one goes on (main.js lets a line go once there was time to read it). A talk is over only for who is out of earshot, or when somebody else has the word:
     then the rest waits with the speaker, for E. A picture is another matter: after three metres or a jump the lens is his again (off). */
  const EAR = 18, AWAY = 3, ASKS = 5;   /* metres: so far one hears somebody. After so many he is on his way. And further than that from him nobody asks him anything any more */
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const deaf = (who, range = EAR) => !!who?.model && !!crew.feet && far(who, crew.feet) > range;
  function out(c) {
    if (c.off || !c.free || !c.at) return;
    c.off = true;
    if (c.shot) { c.shot = null; settle(0); }
    c.unframe?.(); if (c.talk) c.release?.();   /* also whatever held him there while somebody spoke (the bakery): only the words stay */
  }
  function leave(c) {
    if (c.left || !c.free || !c.at) return;
    out(c); c.left = true; if (!c.talk) c.release?.();
  }
  function mark(c) {
    const p = crew.feet;
    if (c.free && !c.at) c.at = p ? { x: p.x, z: p.z } : {};
    c.first ??= c.at;   /* where the whole conversation began */
  }
  const valid = keep => !keep || keep();
  function save(c, who, text) {
    if (!who || c.dead || c.task !== crew.task?.() || !valid(c.keep)) return;
    const by = id(who), old = rest.get(by); c.group ??= {};
    /* One conversation can change hands, including after the player has left.
       Each speaker keeps only their own words, never the action or its shot. */
    const t = old?.group === c.group && old?.task === c.task ? old : { group: c.group, task: c.task, lines: [] };
    t.lines.push({ who, text, keep: c.keep }); rest.set(by, t);
  }

  /** What a script gets. who: a character, { who, voice }, or null for the pigeon's own thought. A call may carry further than ordinary speech (range). */
  const tools = c => ({
    get left() { return !!c.left; },
    /** he has walked on while somebody still speaks: the lens and the goal are his again */
    get off() { return !!c.off; },
    get dead() { return c.dead; },
    /** talk: words, which go on when he walks out of their picture. Without it: something he only looks on at, and that is over for him then. */
    picture(release, task, { action, keep, unframe, hurry, talk = false } = {}) {
      c.unframe = unframe; c.talk = talk; c.hurry = hurry;
      c.keep = keep; c.group = action ?? (c.reply ??= {});
      if (task != null && (!c.left || c.task !== task)) {
        c.task = task; c.at = null; c.left = c.off = false;
      }
      mark(c); c.release = release;
      if (action?.left && !talk) leave(c);
    },
    /** Never put displaced words back over a new talk. */
    say(who, text, more) {
      mark(c);
      if (!c.free || c.task == null) c.task = crew.task?.();
      const gone = () => c.free && !c.shot && !more?.framed && deaf(who, more?.range);
      if (gone()) leave(c);
      if (c.left) { save(c, who, text); return Promise.resolve(false); }
      const w = { line: 0,
        begin() { if (!c.left && may(c)) w.line = c.line = crew.say(who, text, more, c.task); },
        tick() {
          if (asker) return false;
          if (w.line && crew.line === w.line) return !crew.saying || !!c.hurry?.() && !!crew.read;   /* it stands there until it has been read, or, with somebody waiting to speak of what he has done since, until there was time to */
          if (w.line || gone()) leave(c);   /* somebody else has the word now, or he hears nobody any more */
          if (c.left) { save(c, who, text); w.value = false; return true; }
          if (w.line) return true;
          w.begin(); return false;
        },
        end() { if (w.line && crew.line === w.line) crew.hush(); }
      };
      return until(c, w);
    },
    /** Which one: 0 for the first, undefined if he left before the question. */
    ask(who, text, options) {
      if (c.left) return Promise.resolve();
      /* A return visit can open directly with a question. It has the
         same task as the words that would have introduced it. */
      mark(c); c.task ??= crew.task?.();
      for (const o of on) o.rush = false;
      const w = {
        begin() {
          if (c.free && c.first && crew.feet && far(crew.feet, c.first) >= AWAY && deaf(who, ASKS)) leave(c);   /* whoever has walked off is asked nothing, and nothing takes his feet */
          if (c.left || !may(c)) return;
          asker = w; c.line = crew.line + 1;
          crew.ask(who, text, options).then(i => { if (asker !== w) return; asker = null; w.value = i; over(c.waits, w); });
        },
        tick() { if (c.left && asker !== w) return true; if (!asker) w.begin(); return false; }
      };
      return until(c, w);
    },
    /** target: a character, a point { x, y, z } or a camera of your own { from, at }. null: back behind the player. */
    look(target, o = {}) {
      if (c.left || target && c.off) return Promise.resolve();
      if (target) mark(c);
      let left = 0;
      return until(c, {
        begin() { c.shot = target ? { target, o } : null; left = settle(target ? undefined : o.secs); },
        tick: dt => (left -= dt) <= 0,
        end() { c.shot = target ? { target, o } : null; settle(.4); }
      });
    },
    /** A blocked walk ends in place when the destination is optional and the actor still in sight. */
    walk(who, x, z, o) {
      let left = 0, there = false;
      const finish = () => o?.optional ? who.walk(who.x, who.z) : crew.put(who, x, z, o);
      return until(c, {
        begin() { left = crew.limit(who, x, z, o); crew.walk(who, x, z, o).then(arrived => {
          if (!c.dead && arrived === false && !who.walking && !o?.optional) finish();
          there = true;
        }); },
        tick: dt => there || (left -= dt) < 0 && (finish(), true),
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

  const stage = {
    use(spot) {
      const who = spot.speaker ?? spot.who ?? spot.id, verb = typeof spot.verb === 'function' ? spot.verb() : spot.verb;
      /* The offer was accepted now. Never ask when() again during the quiet
         second after a line, and never turn a handover into a conversation. */
      if (verb === 'Μίλα' && !spot.due?.() && stage.again(who, () => spot.resume ? spot.resume() : spot.do())) return;
      rest.delete(id(who));
      return spot.do();
    },
    again(who, answer) {
      const by = id(who), t = rest.get(by);
      if (!t || t.task !== crew.task?.() || crew.saying) return false;
      rest.delete(by);
      if (!t.lines.some(l => valid(l.keep))) return false;
      return stage.play('continue-' + by, async s => {
        for (const l of t.lines) if (valid(l.keep)) {
          s.picture(null, t.task, { keep: l.keep }); await s.say(l.who, l.text);
        }
        if (!s.left && t.task === crew.task?.()) await answer?.();
      }, { free: true });
    },
    walk() {
      if (!stage.reading || holder) return false;
      for (const c of on) if (c.line === crew.line) {
        if (c.shot) { c.shot = null; settle(0); }
        c.unframe?.();
      }
      return true;
    },
    play(id, script, { once = false, free = false, always = false } = {}) {
      if (on.some(c => c.id === id)) return never();
      const old = !always && !!crew.seen(id);
      if (once && old) return Promise.resolve(null);
      const c = { id, script, free, old, born: crew.line, line: 0, waits: [], shot: null, dead: false, rush: old && on.some(o => o.rush), rushed: 0 };
      if (!c.rush) for (const o of on) o.rush = false;   /* something new inside a skipped scene is worth watching */
      return new Promise(done => { c.done = done; run(c); });
    },
    expire() {
      if (rest.size) for (const [by, t] of rest) if (t.task !== crew.task?.()) rest.delete(by);
      else {
        for (let i = t.lines.length; i--;) if (!valid(t.lines[i].keep)) t.lines.splice(i, 1);
        if (!t.lines.length) rest.delete(by);
      }
    },
    get released() { return released; },
    update(dt, feet, jump) {
      released = false;
      if (feet && !asker && !holder) {
        for (const c of on) if (c.at && !c.left && !c.off && (jump || far(feet, c.at) >= AWAY)) { if (c.release && !c.talk) leave(c); else out(c); released = true; }
      }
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
      rest.clear();
      /* A scene that has the player can only end this way if it sent him off itself. */
      for (const c of [...on]) { if (!c.free) crew.saw(c.id); drop(c); }
      for (const c of after.splice(0)) drop(c);
      settle(0);
    },
    get reading() { return !asker && crew.saying && on.some(c => c.free && !c.left && !c.off && c.line === crew.line); },
    get playing() { return !!on.length; },
    get holds() { return !!holder; },
    get asking() { return !!asker; },
    get rushing() { return on.some(c => c.rush); }
  };
  return stage;
}
