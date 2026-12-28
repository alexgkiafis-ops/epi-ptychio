/* Lessons name the lines and their pictures. Only first introductions are remembered. createTalk runs one conversation with its pictures. The plain and Ρολογάδες also share actions, papers, panels and goals.
   tell, ask, act, film, exam, panel: as in plain/index.js. WHO is the cast by name. camera(0) puts the picture up with the very first letter.
   goal(dt, next, ride) asks next() for the goal when nothing else has the screen. point(at) finds its arrow. tag labels an optional goal, including the paper. exam can name its reader (by) separately from its save (id). The next goal waits until the conversation ends. With linger, a gap keeps the last line.
   A new walking press releases the insert alone. keep() limits a reply to the setting it describes. It never interrupts a reader. Only films can take the controls.
   clear() on entering: a scene cut short by leaving has no more lines to say and cannot clear the new scene on return. */
import { steady } from './coast/play.js';
import { nameOf } from './lines.js';

/* A named passage is performed once, here and now. Stage keeps an interrupted
   answer with the speaker until the task changes. No return can run its effects. */
export function createLessons(game, tell) {
  const { mem } = game, book = new Map(), heard = id => !!mem.intros?.[id];
  function once(id, f) {
    if (heard(id)) return;
    mem.intros = { ...mem.intros, [id]: true }; game.keep(); f?.();
  }
  function forget(names) { if (mem.intros) for (const id of names.split(' ')) delete mem.intros[id]; game.keep(); }
  function add(by, talks) { for (const [id, lines] of Object.entries(talks)) book.set(id, { by, lines }); }
  function moment(names, how) { for (const id of names.split(' ')) book.set(id, { ...book.get(id), ...how }); }
  async function say(name, options) {
    const [id, arg] = name.split(':'), t = { ...book.get(id), ...options };
    if (t.once && heard(id)) return;
    if (t.once) once(id);
    const lines = typeof t.lines === 'function' ? t.lines(arg) : t.lines;
    if (!lines) return;
    const keys = lines.parts ? Object.keys(lines.parts).map(nameOf) : [], all = [lines].flat();
    t.before?.(arg);
    const done = await tell(t.by, all, {
      keep: t.keep, first: t.first, still: t.still && (i => t.still(keys[i])),
      shows: t.shows ?? all.map((_, i) => t.views?.[keys[i]] ?? t.picture?.() ?? t.view),
      between: i => { if (!i || !keys[i] || keys[i] !== keys[i - 1]) t.between?.(keys[i], arg); }
    });
    t.finish?.(arg);
    return done;
  }
  return { add, moment, heard, once, forget, say };
}

/* A cue is part of the current conversation. Stamp it when somebody wants to
   speak, before a previous speaker can finish or the player do the next task. */
export function createTalk(game, actor, speaking, { always, show, end, release, unframe, action } = {}) {
  const cues = [];
  let on = false, scene = null;
  function tell(by, lines, o = {}) {
    const all = [lines].flat().map(l => Array.isArray(l) ? l : [by, l]);
    if (!all.length) return Promise.resolve();
    const { task: topic, site } = game.place ?? {}, task = topic?.(), here = site?.();
    const keep = o.keep ?? o.still;
    if (site) o = { ...o, fits: o.keep, keep: () => site() === here && (!keep || keep()) };   /* fits: is it still true, wherever he has gone meanwhile? */
    return new Promise(done => {
      const owner = action?.(), go = () => done(o.options ? undefined : false);
      if (owner?.left) go(); else owner?.waits?.add(go);   /* he has left what this belongs to: it goes on without him at once, and the words in their own time */
      cues[o.first ? 'unshift' : 'push']({ all, task, done, o, owner }); talk();
    });
  }
  function talk() {
    if (on || !cues.length) return;
    on = true; speaking(true, null);
    game.scene('talk', async s => {
      scene = s;
      while (cues.length) {
        const { all, task, done, o, owner } = cues.shift();
        /* Something newer waits behind it already, and what it is about is over: that one is not said any more. The last word always is. */
        if (o.options ? owner?.left : cues.length && task !== game.place?.task?.()) { done(o.options ? undefined : false); continue; }
        const late = () => cues.length > 0 && cues.at(-1).task !== task;   /* he has done something since, and somebody has a word about that */
        s.picture(release, task, { talk: true, action: owner, unframe, hurry: late, keep: o.keep ?? o.still });
        for (const [i, [by, text]] of all.entries()) {
          if (o.still && !o.still(i) || i && (o.fits && !o.fits() || late())) break;
          const who = actor(by);
          if (by && !who) continue;
          speaking(true, by);
          if (!s.left) { o.between?.(i); if (s.off) unframe?.(); else show?.(o, i); }   /* whoever walks on keeps his own lens, and the line counts as said all the same */
          if (o.options) done(await s.ask(who, text, o.options));
          else await s.say(who, text, o.shows?.[i] && !s.off ? { framed: true } : undefined);
        }
        end?.(); if (!o.options) done(!s.left);
        await 0; speaking(true, cues[0]?.all[0][0] ?? null);
        await s.wait(.05);
      }
    }, { free: true, always }).then(() => { on = false; scene = null; speaking(false, null); talk(); });
  }
  const ask = (by, text, options) => tell(by, text, { options });
  /* listens: somebody speaks, and he stands there and hears it. Once he walks on the goal is there again, whatever is still being said */
  return { tell, ask, listens: () => on && !scene?.off, clearTalk() { cues.length = 0; on = false; scene = null; speaking(false, null); } };
}

export function createStory(game, WHO, { camera, point, createAnswer, createExam, occupied = () => false, later = () => null, release, linger = true, always = false }) {
  const { mem } = game, keep = () => game.keep();
  let hung = null;
  /* ---------- Talk: one after the other ---------- */
  let talking = false, speaker = null;
  const { tell, ask, listens, clearTalk } = createTalk(game, by => WHO[by] ?? null, (on, by) => { talking = on; speaker = by; }, {
    always, action: () => doing,
    show(o, i) { shown = o.shows?.[i] ?? null; camera(0); },
    end() { shown = null; }, unframe() { shown = null; },
    release() { shown = null; release?.(); if (!paper && !occupied()) panel(null); }
  });
  const lessons = createLessons(game, tell);
  const pause = secs => game.scene(`pause ${++pauses % 8}`, s => s.wait(secs), { free: true });
  let pauses = 0;
  /* ---------- Something happens, and he looks on ---------- */
  let doing = null, paper = null, shown = null;   /* doing: { goal, view }. shown: a picture, for as long as somebody speaks of it */
  const busy = () => !!doing || !!paper || !!occupied();
  function act(goal, f, view = null) {
    if (doing) return Promise.resolve(null);
    const action = { goal, view, waits: new Set() }; doing = action; panel(null);
    return game.scene('act', async s => {
      s.picture(() => { action.left = true; action.goal = action.view = null; panel(null); for (const go of action.waits) go(); action.waits.clear(); });
      try { return await f(s); } finally { if (doing === action) doing = null; } }, { free: true });
  }
  async function film(s, shots) {
    let free = false;   /* the E that closed the last line, or one too many, does not take the film away */
    const ready = game.time + .7, go = () => { free = game.time >= ready; }, was = doing;
    panel(null); game.keys({ KeyE: go, Enter: go, Space: go }, { free: false });
    if (was) was.film = true;
    try {
      for (const { from, at, across, secs, hold = 0, each } of shots) {
        if (free || s.left) { each?.(1); continue; }
        s.look({ from, at, across }, { secs });
        for (let t = 0; t < secs + hold && !free && !s.left && !s.skipped; t += .1) { await s.wait(.1); each?.(Math.min(1, t / (secs + hold))); }
        each?.(1);
      }
    } finally { game.keys(null); if (was) was.film = false; }
  }
  /** key: another name in mem than sheets[id], for the letter, which is no question of an exam */
  async function exam(id, sheet, { by = id, tag = null, give = [], shows, after = [], award, written: onWrite, seat, skills = [], view = null, key = null } = {}) {
    const name = key ?? id;
    if (exam.on || busy()) return false;
    exam.on = true;
    try {
      if (!mem.drafts?.[name] && give.length) tell(by, give, { shows, keep: () => !!paper });
      /* The town can be built on its own, without paying for the exam pages on the walk in. */
      if (sheet.machine) createExam ??= (await import('../../ui/exam.js')).createExam;
      else createAnswer ??= (await import('../../ui/answer.js')).createAnswer;
      const written = kept => {
        if (key ? mem[key] : mem.sheets?.[id]) return;
        if (kept) mem.drafts = { ...mem.drafts, [name]: { kept } };
        if (key) mem[key] = true; else mem.sheets = { ...mem.sheets, [id]: true };
        keep();
        onWrite?.(); if (award) game.award(award); if (skills.length) game.won(skills, { spot: 'sheet-' + name, hard: 2 });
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
      if (seat) game.rescue(seat);
      if (after.length) await tell(by, after);
      return true;
    } finally { exam.on = false; }
  }

  function panel(id_, make) { if (id_ && doing?.left) return; if (hung === (id_ ?? null)) return; hung = id_ ?? null; game.panel(id_ ? make() : null); }
  const picture = v => !v ? null : typeof v === 'function' ? v(document.documentElement.clientWidth, document.documentElement.clientHeight) : v.frame ?? v;
  let want = null, last = null;
  const aim = () => point(want), target = { at: aim, want: null, why: null }, card = steady();
  function goal(dt, next, ride = null) {
    const g = paper ? paper.goal && (typeof paper.goal === 'string' ? { text: paper.goal, at: null } : paper.goal) : ride ? { ...ride, at: null } : doing?.goal ? { at: null, ...doing.goal } : next();
    if (talking && listens() && !paper || g === false || !g && !linger) { last = want = target.want = target.why = null; card.clear(); game.goal?.(null); return; }
    last = g ?? (last && { ...last, at: null }); if (!last) return;
    const c = card.show(last, dt, !!paper || !linger); want = c.at; target.want = c.want ?? null; target.why = c.why ?? null; target.at = want ? aim : null; target.tag = paper?.tag ?? c.tag ?? null; game.goal?.(doing?.film && !doing.left ? null : c.text, target);
  }

  return { lessons, tell, ask, pause, act, film, exam, busy, panel, picture, goal,
    get talking() { return talking; }, get speaker() { return speaker; }, get doing() { return doing; }, get shown() { return shown; }, get paper() { return paper; }, get want() { return want; },
    get asks() { const at = point(want); return { want: target.want, why: target.why, at: at && { ...at } }; },
    clear() { clearTalk(); talking = exam.on = false; doing = paper = speaker = shown = hung = last = want = null; card.clear(); }
  };
}
