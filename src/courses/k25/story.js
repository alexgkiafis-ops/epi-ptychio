/* The plain and Ρολογάδες share a queue of lines, the pictures that go with them, an action or a paper at a time, a panel and a goal.
   tell, ask, act, film, exam, panel: as in plain/index.js. WHO is the cast by name. camera(0) puts the picture up with the very first letter.
   goal(dt, next, ride) asks next() for the goal when nothing else has the screen. point(at) finds its arrow. tag labels an optional goal, including the paper. exam can name its reader (by) separately from its save (id). tell with hideGoal puts it away until the last word. With linger, a gap keeps the last line.
   tell with holds: he stands still for as long as the picture is somewhere else. With the key held down he ran on blindly, and saw himself again at the other end of the square.
   clear() on entering: a scene cut short by leaving has no more lines to say and cannot clear the new scene on return. */
import { steady } from './coast/play.js';

export function createStory(game, WHO, { camera, point, createAnswer, createExam, occupied = () => false, later = () => null, linger = true, always = false }) {
  const { mem } = game, keep = () => game.keep();
  let hung = null;
  /* ---------- Talk: one after the other ---------- */
  const line = [];
  let talking = false, speaker = null, hide = false, held = false;
  /** On a phone the stick goes with it: it would lie there and do nothing. */
  function hold(yes) { if (held === yes) return; held = yes; game.hero.freeze(yes ? 'calm' : false); game.ui?.keys?.(yes); }
  function tell(by, lines, { between, shows, still, first = false, hideGoal = false, holds = false } = {}) {
    const all = [lines].flat().map(l => Array.isArray(l) ? l : [by, l]);
    if (!all.length) return Promise.resolve();
    return new Promise(done => { line[first ? 'unshift' : 'push']({ all, between, shows, still, hideGoal, holds, done }); talk(); });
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
          if (t.options) t.done(await s.ask(WHO[by] ?? null, text, t.options)); else await s.say(WHO[by] ?? null, text);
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
  const busy = () => !!doing || !!paper || occupied();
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
      const got = await game.scene('sheet', async s => {
        panel(null); paper = sheet.machine ? createExam(game, sheet, sheet.machine) : createAnswer(game, sheet, { reader: 'Η γιαγιά', beside: true, keep: kept => { mem.drafts = { ...mem.drafts, [name]: { kept } }; keep(); } });   /* whoever leaves by the menu finds it as it was */
        paper.view = view; paper.tag = tag;
        try { const r = await paper.write(s, mem.drafts?.[name]?.kept); return sheet.machine ? { ...r, done: !!r } : r; } finally { paper.remove(); paper = null; hung = null; }
      }, { free: true });
      for (const w of got.wrong ?? []) if (w.skill) game.lost([w.skill], { spot: `sheet-${name}` });
      mem.drafts = { ...mem.drafts, [name]: { kept: got.kept } };
      if (!got.done) { keep(); const word = later(id); if (word) await tell(id, word); return false; }
      if (key) mem[key] = true; else mem.sheets = { ...mem.sheets, [id]: true };
      keep(); if (award) game.award(award); if (seat) game.rescue(seat); if (skills.length) game.won(skills, { spot: `sheet-${name}`, hard: 2 });
      await tell(by, after);
      return true;
    } finally { exam.on = false; }
  }

  function panel(id_, make) { if (hung === (id_ ?? null)) return; hung = id_ ?? null; game.panel(id_ ? make() : null); }
  const picture = v => !v ? null : typeof v === 'function' ? v(document.documentElement.clientWidth, document.documentElement.clientHeight) : v.frame ?? v;
  let want = null, last = null;
  const target = { at: () => point(want), want: null, why: null }, card = steady();
  function goal(dt, next, ride = null) {
    const g = paper ? paper.goal && (typeof paper.goal === 'string' ? { text: paper.goal, at: null } : paper.goal) : ride ? { ...ride, at: null } : doing?.goal ? { at: null, ...doing.goal } : next();
    if (hide || g === false || !g && !linger) { last = want = target.want = target.why = null; card.clear(); game.goal?.(null); return; }
    last = g ?? (last && { ...last, at: null }); if (!last) return;
    const c = card.show(last, dt, !!paper || !linger); want = c.at; target.want = c.want ?? null; target.why = c.why ?? null; target.tag = paper?.tag ?? c.tag ?? null; game.goal(doing?.film ? null : c.text, target);
  }

  return { tell, ask, pause, act, film, exam, busy, panel, picture, goal,
    get talking() { return talking; }, get speaker() { return speaker; }, get doing() { return doing; }, get shown() { return shown; }, get paper() { return paper; }, get want() { return want; },
    get asks() { const at = point(want); return { want: target.want, why: target.why, at: at && { ...at } }; },
    clear() { line.length = 0; hold(false); talking = hide = exam.on = false; doing = paper = speaker = shown = hung = last = want = null; card.clear(); }
  };
}
