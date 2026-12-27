/* createLessons stages each lesson the same way on success and on return. owes(mem, id) also works before the cast is built. The plain and Ρολογάδες share a queue of lines, the pictures that go with them, an action or a paper at a time, a panel and a goal.
   tell, ask, act, film, exam, panel: as in plain/index.js. WHO is the cast by name. camera(0) puts the picture up with the very first letter.
   goal(dt, next, ride) asks next() for the goal when nothing else has the screen. point(at) finds its arrow. tag labels an optional goal, including the paper. exam can name its reader (by) separately from its save (id). tell with hideGoal puts it away until the last word. With linger, a gap keeps the last line.
   tell with holds: he stands still for as long as the picture is somewhere else. With the key held down he ran on blindly, and saw himself again at the other end of the square.
   clear() on entering: a scene cut short by leaving has no more lines to say and cannot clear the new scene on return. */
import { steady } from './coast/play.js';

/* The cast is chosen before the talks are registered. Whoever still owes a line must be there. */
const owed = mem => Array.isArray(mem.owed) ? mem.owed : [];
export const owes = (mem, id) => owed(mem).some(k => k === id || typeof k === 'string' && k.startsWith(id + '#'));

/** Register once per place. moment gives a name its picture (before, views by key or view for all, between, finish),
    its place and existing goal (optional near or radius), or a sequence that runs a demonstration around several readings. Directions play only on the first telling.
    once remembers an introduction by name. forget drops the named lessons when their machine is reset. owe(...names) at the visible result, read(name) when its turn comes, say(name) for both together.
    The save holds just the ids still to be read. A name can include the example (pump:3), never the words or a line number.
    A cut never gets past s.say. Old games owe nothing. resume() on entry, update() while walking. route() points there without holding the player or starting a scene. */
export function createLessons(game, tell, idle = () => true) {
  const { mem } = game, book = new Map(), films = new Map(), stage = new Map();
  const name = key => key.split(/[:#]/)[0], part = key => key.split('#')[1];
  function moment(names, how) { for (const id of Array.isArray(names) ? names : names.split(' ')) stage.set(id, { ...stage.get(id), ...how }); }
  const current = () => stage.get(name(owed(mem)[0] ?? ''));
  const place = id => (id ? stage.get(name(id)) : current())?.place?.();
  const heard = id => !!mem.intros?.[id];
  /* A call to come over expires as soon as he hears it. No unread explanation is attached to it. */
  function once(id, f) {
    if (heard(id)) return;
    mem.intros = { ...mem.intros, [id]: true }; game.keep(); f?.();
  }
  function forget(names) {
    const ids = names.split(' ');
    if (mem.owed) mem.owed = owed(mem).filter(k => !ids.includes(name(k)));
    if (mem.intros) for (const id of ids) delete mem.intros[id];
    game.keep();
  }
  const add = (by, talks) => { for (const [id, lines] of Object.entries(talks)) book.set(id, { by, lines }); };
  const has = id => owes(mem, id);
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
    const keys = ids.flatMap(id => films.has(id) ? [id] : parts(id).filter(keepPart).map(([key]) => key));
    mem.owed = [...new Set([...owed(mem), ...keys])]; game.keep();
  }
  function readOne(key) {
    if (!owed(mem).includes(key)) return;
    mem.owed = mem.owed.filter(k => k !== key); game.keep();
  }
  async function read(id, options) {
    /* A station can still call for its usual introduction while he is walking back.
       The entry queue owns those names, in order, until he is there. */
    if (!has(id) || waiting && !returning && [...waiting].some(k => k.split('#')[0] === id)) return;
    if (films.has(id)) { await films.get(id)(); readOne(id); return; }
    const how = { ...stage.get(name(id)), ...options }, arg = id.split(':')[1];
    const left = parts(id).filter(item => owed(mem).includes(item[0]) || !returning && !keepPart(item));
    if (!left.length) return;
    const keys = left.map(([key]) => part(key));
    await tell(book.get(name(id)).by, left.map(([, line]) => line), {
      ...how, lesson: id, hideGoal: true, keys,
      shows: how.views || how.view || how.picture ? keys.map(k => how.views?.[k] ?? how.picture?.() ?? how.view) : how.shows,
      between(i) { if (!i) how.before?.(arg); how.between?.(keys[i], arg); },
      after(i) {
        if (left[i][0] === left[i + 1]?.[0]) return;
        readOne(left[i][0]);
        if (how.once && !has(id)) once(id);
      }
    });
    if (!has(id)) how.finish?.(arg);
  }
  const say = (id, options) => {
    if (stage.get(name(id))?.once && heard(id)) return Promise.resolve();
    if (!has(id)) owe(id);
    return read(id, options);
  };
  /* Only the names brought through the door may start by themselves. A fresh success owns
     its timing (the lantern may still be moving). Walking towards an old one owns no scene. dueAt holds back only the next question there. */
  let returning = false, waiting = null, finished;
  function clear() { returning = false; waiting = finished = null; }
  function ready() {
    const how = current(), p = how?.place?.();
    return how?.near ? how.near() : !p || Math.hypot(game.hero.x - p.x, game.hero.z - p.z) < (how.radius ?? 9);
  }
  function route() {
    if (!waiting || returning || !waiting.has(owed(mem)[0]) || ready()) return null;
    const how = current();
    return { text: how.goal.text, at: how.place() };
  }
  function update() {
    if (!waiting || returning || !idle()) return;
    if (!waiting.has(owed(mem)[0])) { waiting = null; return; }
    if (ready()) return play(waiting);
  }
  async function play(visit) {
    returning = true;
    while (visit === waiting && visit.has(owed(mem)[0]) && ready()) {
      const key = owed(mem)[0], id = key.split('#')[0], how = current();
      if (how?.sequence) await how.sequence(); else await read(id);
      if (visit !== waiting) return;
      if (owed(mem)[0] === key) break;   /* an interrupted demonstration can try again after the action */
      finished?.(id);
    }
    returning = false;
    if (!visit.has(owed(mem)[0])) waiting = null;
  }
  async function resume(after) {
    /* Rewritten passages may have retired a name since the save. */
    clear();
    const known = owed(mem).filter(k => typeof k === 'string' && (films.has(k) || parts(k.split('#')[0]).filter(keepPart).some(([key]) => key === k)));
    if (known.length !== owed(mem).length) { mem.owed = known; game.keep(); }
    if (!known.length) return;
    waiting = new Set(known); finished = after;
    return update();
  }
  return { clear, update, route, dueAt: goal => current()?.goal === goal, get returning() { return returning; }, get pending() { return !!owed(mem).length; }, place, moment, heard, once, forget, add, film: (id, f) => films.set(id, f), owe, has, read, say, resume };
}

export function createStory(game, WHO, { camera, point, createAnswer, createExam, occupied = () => false, later = () => null, linger = true, always = false }) {
  const { mem } = game, keep = () => game.keep();
  let hung = null;
  /* ---------- Talk: one after the other ---------- */
  const line = [];
  let talking = false, speaker = null, hide = false, held = false;
  /** On a phone the stick goes with it: it would lie there and do nothing. */
  function hold(yes) { if (held === yes) return; held = yes; game.hero.freeze(yes ? 'calm' : false); game.ui?.keys?.(yes); }
  const lessons = createLessons(game, tell, () => !busy() && !talking && !game.ui?.saying);
  function tell(by, lines, { after, between, shows, still, first = false, hideGoal = false, holds = false } = {}) {
    const all = [lines].flat().map(l => Array.isArray(l) ? l : [by, l]);
    if (!all.length) return Promise.resolve();
    return new Promise(done => { line[first ? 'unshift' : 'push']({ all, after, between, shows, still, hideGoal, holds, done }); talk(); });
  }
  const ask = (by, text, options) => new Promise(done => { line.push({ all: [[by, text]], options, done }); talk(); });
  function talk() {
    if (talking || !line.length) return;
    talking = true;
    game.scene('talk', async s => {
      while (line.length) {
        const t = line.shift(); hide = t.hideGoal;
        for (const [i, [by, text]] of t.all.entries()) {
          if (t.still && !t.still()) break;
          t.between?.(i); shown = t.shows?.[i] ?? null; speaker = by; hold(!!t.holds && !!shown); camera(0);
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
  const busy = () => lessons.returning || !!doing || !!paper || !!occupied();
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
  const target = { at: () => point(want), want: null, why: null }, card = steady();
  function goal(dt, next, ride = null) {
    const route = lessons.route();
    const g = paper ? paper.goal && (typeof paper.goal === 'string' ? { text: paper.goal, at: null } : paper.goal) : ride ? { ...ride, at: null } : doing?.goal ? { at: null, ...doing.goal } : route ?? next();
    if (hide || lessons.pending && !route || g === false || !g && !linger) { last = want = target.want = target.why = null; card.clear(); game.goal?.(null); return; }
    last = g ?? (last && { ...last, at: null }); if (!last) return;
    const c = card.show(last, dt, !!paper || !!route || !linger); want = c.at; target.want = c.want ?? null; target.why = c.why ?? null; target.tag = paper?.tag ?? c.tag ?? null; game.goal(doing?.film ? null : c.text, target);
  }

  return { lessons, tell, ask, pause, act, film, exam, busy, panel, picture, goal,
    get talking() { return talking; }, get speaker() { return speaker; }, get doing() { return doing; }, get shown() { return shown; }, get paper() { return paper; }, get want() { return want; },
    get asks() { const at = point(want); return { want: target.want, why: target.why, at: at && { ...at } }; },
    clear() { lessons.clear(); line.length = 0; hold(false); talking = hide = exam.on = false; doing = paper = speaker = shown = hung = last = want = null; card.clear(); }
  };
}
