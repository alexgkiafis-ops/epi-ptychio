/* createLessons keeps the unread names, shares one reading per lesson and offers the first nearby talk. Only speech reads that list. The plain and Ρολογάδες share a queue of lines, the pictures that go with them, an action or a paper at a time, a panel and a goal.
   tell, ask, act, film, exam, panel: as in plain/index.js. WHO is the cast by name. camera(0) puts the picture up with the very first letter.
   goal(dt, next, ride) asks next() for the goal when nothing else has the screen. point(at) finds its arrow. tag labels an optional goal, including the paper. exam can name its reader (by) separately from its save (id). tell with hideGoal puts it away until the last word. With linger, a gap keeps the last line.
   tell with holds: he stands still for as long as the picture is somewhere else. With the key held down he ran on blindly, and saw himself again at the other end of the square.
   clear() on entering: a scene cut short by leaving has no more lines to say and cannot clear the new scene on return. */
import { steady } from './coast/play.js';

/* A saved name identifies an example and a passage, never its position in the text. A
   fresh success can read it in its own time. update() also offers it on a quiet frame or
   on E at its speaker. when gates the start of an offer, near also decides when he
   walks away. A walk away leaves the open line unread and read() returns false. */
export function createLessons(game, tell, idle = () => true, cast = {}) {
  const { mem, hero } = game, book = new Map(), films = new Map(), stage = new Map();
  const owed = () => Array.isArray(mem.owed) ? mem.owed : [];
  const name = key => key.split(/[:#]/)[0], part = key => key.split('#')[1];
  function moment(names, how) { for (const id of Array.isArray(names) ? names : names.split(' ')) stage.set(id, { ...stage.get(id), ...how }); }
  const place = id => stage.get(name(id))?.place?.();
  const heard = id => !!mem.intros?.[id];
  /* A call to come over expires as soon as he hears it. No unread explanation is attached to it. */
  function once(id, f) {
    if (heard(id)) return;
    mem.intros = { ...mem.intros, [id]: true }; game.keep(); f?.();
  }
  function forget(names) {
    const ids = names.split(' ');
    if (owed().length) mem.owed = owed().filter(k => !ids.includes(name(k)));
    if (mem.intros) for (const id of ids) delete mem.intros[id];
    game.keep();
  }
  const add = (by, talks) => { for (const [id, lines] of Object.entries(talks)) book.set(id, { by, lines }); };
  function parts(id) {
    const [name, arg] = id.split(':'), entry = book.get(name);
    if (!entry) return [];
    const lines = typeof entry.lines === 'function' ? entry.lines(arg) : entry.lines;
    if (!lines) return [];
    if (lines.parts) return Object.entries(lines.parts).map(([key, line]) => [id + '#' + key, line]);
    return [lines].flat().map(line => [id, line]);
  }
  const keepPart = ([key]) => !stage.get(name(key))?.directions?.includes(part(key));
  function owe(...ids) {
    const keys = ids.filter(id => !owed().some(key => typeof key === 'string' && key.split('#')[0] === id)).flatMap(id => films.has(id) ? [id] : parts(id).filter(keepPart).map(([key]) => key));
    mem.owed = [...new Set([...owed(), ...keys])]; game.keep();
  }
  const drop = key => { mem.owed = owed().filter(k => k !== key); game.keep(); };
  let line;
  function near(id, by) {
    const how = stage.get(name(id)), p = how?.place?.() ?? cast[by] ?? by;
    return how?.near ? how.near() : !p || p.x == null || !hero || Math.hypot(hero.x - p.x, hero.z - p.z) < (how?.radius ?? 9);
  }
  /* A machine and the quiet frame can offer the same passage before either
     has finished. Both wait for the same reading, including a queued one. */
  const reading = new Map();
  function read(id, options, fresh = true) {
    if (reading.has(id)) return reading.get(id);
    const task = speak(id, options, fresh);
    reading.set(id, task);
    const done = () => { if (reading.get(id) === task) reading.delete(id); };
    task.then(done, done);
    return task;
  }
  async function speak(id, options, fresh) {
    if (films.has(id)) { if (owed().includes(id)) { await films.get(id)(); drop(id); } return; }
    const how = { ...stage.get(name(id)), ...options }, arg = id.split(':')[1];
    const left = parts(id).filter(item => owed().includes(item[0]) || fresh && !keepPart(item));
    if (!left.length) return;
    const { by } = book.get(name(id));
    let interrupted = false;
    const stop = () => { interrupted = true; line = null; game.ui.hush(); };
    const keys = left.map(([key]) => part(key));
    await tell(by, left.map(([, line]) => line), {
      ...how, lesson: id, keys, still: i => !interrupted && (!how.still || how.still(keys[i])),
      shows: how.views || how.view || how.picture ? keys.map(k => how.views?.[k] ?? how.picture?.() ?? how.view) : how.shows,
      between(i) { line = { id, by, stop, x: hero?.x, z: hero?.z }; if (!i) how.before?.(arg); how.between?.(keys[i], arg); },
      after(i) {
        line = null;
        if (!interrupted && left[i][0] !== left[i + 1]?.[0]) drop(left[i][0]);
      }
    });
    if (!interrupted && !left.some(([key]) => owed().includes(key))) { if (how.once) once(id); how.finish?.(arg); }
    return !interrupted;
  }
  function say(id, options) {
    if (stage.get(name(id))?.once && heard(id)) return Promise.resolve();
    owe(id);
    return read(id, options);
  }
  function update(speaker) {
    if (line && !near(line.id, line.by) && Math.hypot(hero.x - line.x, hero.z - line.z) > 2) line.stop();
    if (line || !owed().length || !idle() || game.stage?.playing || game.ui?.saying) return;
    for (const key of owed()) {
      const id = typeof key === 'string' && key.split('#')[0], by = book.get(name(id || ''))?.by;
      if (!id) { drop(key); continue; }
      if (speaker !== undefined && speaker !== by) continue;
      const how = stage.get(name(id));
      if ((speaker === undefined || how?.near) && !near(id, by)) continue;
      if (how?.when && !how.when()) continue;
      if (!films.has(id) && !parts(id).some(item => item[0] === key && keepPart(item))) { drop(key); continue; }
      return read(id, null, false);
    }
  }
  return { clear() { line = null; reading.clear(); }, update, place, moment, heard, once, forget, add, film: (id, f) => films.set(id, f), owe, read, say };
}

export function createStory(game, WHO, { camera, point, beside, quiet = () => true, createAnswer, createExam, occupied = () => false, later = () => null, linger = true, always = false }) {
  const { mem } = game, keep = () => game.keep();
  let hung = null;
  /* ---------- Talk: one after the other ---------- */
  const line = [];
  let talking = false, speaker = null, hide = false, held = false;
  /** On a phone the stick goes with it: it would lie there and do nothing. */
  function hold(yes) { if (held === yes) return; held = yes; game.hero.freeze(yes ? 'calm' : false); game.ui?.keys?.(yes); }
  const lessons = createLessons(game, tell, () => !busy() && !talking && quiet(), WHO);
  function tell(by, lines, { lesson, after, between, shows, still, first = false, hideGoal = false, holds = false } = {}) {
    const all = [lines].flat().map(l => Array.isArray(l) ? l : [by, l]);
    if (!all.length) return Promise.resolve();
    return new Promise(done => { line[first ? 'unshift' : 'push']({ all, lesson, after, between, shows, still, hideGoal, holds, done }); talk(); });
  }
  const ask = (by, text, options) => new Promise(done => { line.push({ all: [[by, text]], options, done }); talk(); });
  function talk() {
    if (talking || !line.length) return;
    talking = true;
    game.scene('talk', async s => {
      while (line.length) {
        const t = line.shift(); hide = t.hideGoal;
        for (const [i, [by, text]] of t.all.entries()) {
          if (t.still && !t.still(i)) break;
          speaker = by;   /* Her post must not call her back while she walks up to speak. */
          if (t.lesson && by === 'granny') { const walk = beside?.(s); if (walk) await walk; }
          t.between?.(i); shown = t.shows?.[i] ?? null; hold(!!t.holds && !!shown); camera(0);
          if (t.options) t.done(await s.ask(WHO[by] ?? null, text, t.options)); else { await s.say(WHO[by] ?? null, text); t.after?.(i); }
        }
        hold(false); shown = null; hide = false; if (!t.options) t.done();
        await 0; speaker = line.length ? line[0].all[0][0] : null;   /* whoever waited for the end of it may have more to say */
        await s.wait(.05);
      }
    }, { free: true, always }).then(() => { talking = false; speaker = null; talk(); });
  }
  const pause = secs => game.scene(`pause ${++pauses % 8}`, s => s.wait(secs), { free: true });
  let pauses = 0;
  /* ---------- Something happens, and he looks on ---------- */
  let doing = null, paper = null, shown = null;   /* doing: { goal, view }. shown: a picture, for as long as somebody speaks of it */
  const busy = () => !!doing || !!paper || !!occupied();
  function act(goal, f, view = null) {
    if (doing) return Promise.resolve(null);
    const action = { goal, view }; doing = action; panel(null);
    return game.scene('act', async s => { try { return await f(s); } finally { if (doing === action) doing = null; } }, { free: true });
  }
  async function film(s, shots) {
    let free = false, ready = false;   /* the E that closed the last line, or one too many, does not take the film away */
    const go = () => { free = ready; }, was = doing;
    setTimeout(() => { ready = true; }, 700); panel(null); game.keys({ KeyE: go, Enter: go, Space: go }, { free: false });
    if (was) was.film = true;
    try {
      for (const { from, at, across, secs, hold = 0, each } of shots) {
        if (free) { each?.(1); continue; }
        s.look({ from, at, across }, { secs });
        for (let t = 0; t < secs + hold && !free && !s.skipped; t += .1) { await s.wait(.1); each?.(Math.min(1, t / (secs + hold))); }
        each?.(1);
      }
    } finally { game.keys(null); if (was) was.film = false; }
  }
  /** key: another name in mem than sheets[id], for the letter, which is no question of an exam */
  async function exam(id, sheet, { by = id, tag = null, give = [], shows, after = [], award, seat, skills = [], view = null, key = null } = {}) {
    const name = key ?? id;
    if (exam.on || busy()) return false;
    exam.on = true;
    try {
      if (!mem.drafts?.[name]) await tell(by, give, { shows });
      /* The town can be built on its own, without paying for the exam pages on the walk in. */
      if (sheet.machine) createExam ??= (await import('../../ui/exam.js')).createExam;
      else createAnswer ??= (await import('../../ui/answer.js')).createAnswer;
      const written = kept => {
        if (key ? mem[key] : mem.sheets?.[id]) return;
        if (kept) mem.drafts = { ...mem.drafts, [name]: { kept } };
        if (key) mem[key] = true; else mem.sheets = { ...mem.sheets, [id]: true };
        if (after.length) lessons.owe('sheet-' + name); else keep();
        if (award) game.award(award); if (skills.length) game.won(skills, { spot: 'sheet-' + name, hard: 2 });
      };
      const got = await game.scene('sheet', async s => {
        panel(null); const page = paper = sheet.machine ? createExam(game, sheet, sheet.machine, { written }) : createAnswer(game, sheet, { written, reader: 'Η γιαγιά', beside: true, keep: kept => { mem.drafts = { ...mem.drafts, [name]: { kept } }; keep(); } });   /* whoever leaves by the menu finds it as it was */
        paper.view = view; paper.tag = tag;
        try { const r = await page.write(s, mem.drafts?.[name]?.kept); return sheet.machine ? { ...r, done: !!r || !!mem.sheets?.[id] } : r; }
        finally { page.remove(); if (paper === page) paper = hung = null; }
      }, { free: true });
      for (const w of got.wrong ?? []) if (w.skill) game.lost([w.skill], { spot: `sheet-${name}` });
      mem.drafts = { ...mem.drafts, [name]: { kept: got.kept } };
      if (!got.done) { keep(); const word = later(id); if (word) await tell(id, word); return false; }
      written(got.kept); keep();
      if (after.length) await lessons.read('sheet-' + name);
      if (seat) game.rescue(seat);
      return true;
    } finally { exam.on = false; }
  }

  function panel(id_, make) { if (hung === (id_ ?? null)) return; hung = id_ ?? null; game.panel(id_ ? make() : null); }
  const picture = v => !v ? null : typeof v === 'function' ? v(document.documentElement.clientWidth, document.documentElement.clientHeight) : v.frame ?? v;
  let want = null, last = null;
  const aim = () => point(want), target = { at: aim, want: null, why: null }, card = steady();
  function goal(dt, next, ride = null) {
    const g = paper ? paper.goal && (typeof paper.goal === 'string' ? { text: paper.goal, at: null } : paper.goal) : ride ? { ...ride, at: null } : doing?.goal ? { at: null, ...doing.goal } : next();
    if (hide || g === false || !g && !linger) { last = want = target.want = target.why = null; card.clear(); game.goal?.(null); return; }
    last = g ?? (last && { ...last, at: null }); if (!last) return;
    const c = card.show(last, dt, !!paper || !linger); want = c.at; target.want = c.want ?? null; target.why = c.why ?? null; target.at = want ? aim : null; target.tag = paper?.tag ?? c.tag ?? null; game.goal?.(doing?.film ? null : c.text, target);
  }

  return { lessons, tell, ask, pause, act, film, exam, busy, panel, picture, goal,
    get talking() { return talking; }, get speaker() { return speaker; }, get doing() { return doing; }, get shown() { return shown; }, get paper() { return paper; }, get want() { return want; },
    get asks() { const at = point(want); return { want: target.want, why: target.why, at: at && { ...at } }; },
    clear() { lessons.clear(); line.length = 0; hold(false); talking = hide = exam.on = false; doing = paper = speaker = shown = hung = last = want = null; card.clear(); }
  };
}
