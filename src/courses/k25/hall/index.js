/* The amphitheatre: the exam itself (docs/places/hall.md). Here is what happens. How it looks and who sits there: room.js. What is said: lines.js. What is remembered and
   what the goal says: play.js. The proctor continues an interrupted explanation nearby. A passed exam points to the lower door even after a cut during marking. The papers, the sheet and the examiner: papers/. Try it: ?place=k25/hall. From elsewhere: game.travel('k25/hall', { with: { exam, door } })
     exam   true: the lecture is over, and this is the real one. It stays so. Not told: whether the professor has ended his lecture (`answered` of the classroom)
     door   'up' (if not told) or 'down': where he comes in
   A paper goes with him wherever he walks: Q stands up, and he goes on from any seat. The notebook stays shut while he writes. During marking the desk waits for the correction. Entry clears even an interrupted marking. The rules follow the paper until read. */
import { createLessons } from '../story.js';
import { role, CAST } from '../../../people/cast.js';
import { person } from '../../../people/people.js';
import { save as store } from '../../../game/save.js';
import { maths } from '../../../ui/marking.js';
import { HONOURS, SEATS as CLASS } from '../class/seats.js';
import { CHALK, HER, LINES } from './lines.js';
import { PAPERS, paperOf, partsOf } from './papers/list.js';
import { mark, num } from './papers/mark.js';
import { createSheet } from './papers/sheet.js';
import { filled, touched } from './papers/write.js';
import { begin, best, draftOf, goal, hand, hold, known, LIMIT, note, suggest, tear, tries, verdict, white } from './play.js';
import { createRoom } from './room.js';

/* The invigilator, until src/people/cast.js has her as «proctor». */
const LOOK = { species: 'dog', build: { tall: 1.5, round: .55 }, fur: '#c9a27a', top: ['sweater', '#5a7a6a', '#e8d6b0'], bottom: ['skirt', '#4a4038'], shoes: ['loafers', '#5a3a22', '#f2c230'], extras: ['glasses'], frames: '#2a2430', face: { lids: .24 } };
const FACE = 1.35, KEEP = 10;   /* how high her face is, for the arrow. Seconds between two savings of the clock */

export function createPlace(game) {
  const { mem } = game, h = game.hero, room = createRoom(game), { points: P, doors, world } = room;
  const her = game.actor({ ...(CAST.proctor ? role('proctor') : { id: 'proctor', name: HER, voice: 'office', model: person(LOOK) }), x: P.proctor.x, z: P.proctor.z, yaw: P.proctor.yaw, give: 0 });
  her.pose('sit'); her.seat(P.proctor.seat); her.look('hero');

  /* draft: the paper he has with him. seat: where he sits. sheet: what is open. sat: he has sat with it at this visit. result: of the paper handed in at this visit */
  let draft = null, seat = null, sheet = null, sat = false, result = null, kept = 0, shown = null, here = false, talking = false;
  const course = () => store.course('k25'), has = id => !!course().awards[id], exam = () => !!mem.exam || !!course().places.k25?.answered, written = () => ['june-1a', 'june-2a', 'june-2b', 'june-3', 'sept24-3'].filter(has);
  const isNew = () => { const p = game.progress?.('k25'); return !p?.saved && !(p?.bar > 0); };
  const award = id => { if (HONOURS[id]) game.award(id); };   /* those that seats.js does not know yet are asked for in docs/places/hall.md, 12 */
  const save = () => { hold(mem, draft); game.keep(); kept = draft?.secs ?? 0; };
  const say = (s, lines) => lines.reduce((p, t) => p.then(() => s.say(her, t)), Promise.resolve());

  const lessons = createLessons(game, (who, lines, { lesson, after }) => game.scene(lesson, async s => {
    if (lesson === 'rules') await s.look(who, { dist: 3.4, height: 1.6, side: .5 });
    for (const [i, line] of lines.entries()) { await s.say(who, line); after(i); }
    mem[lesson] = true; game.keep();
  }, { always: true }));
  lessons.add(her, { rules: LINES.rules, page: LINES.page });

  /* ---------- The sheet ---------- */
  function open() {
    const paper = paperOf(draft.paper);
    sheet = createSheet(game, paper, { kept: draft.kept, clock: () => draft?.secs ?? 0, changed: save, leave: rise });
    room.sheet?.(seat?.n ?? null);
  }
  async function sit(s) {
    seat = s; h.place(s.x, s.z, s.yaw, s.y); h.freeze('calm'); h.act('sit');
    if (!mem.rules) await lessons.say('rules');
    if (!mem.page) await lessons.say('page');
    if (seat === s && draft && !sheet) { sat = true; open(); }
  }
  function rise() {
    if (!sheet || !seat) return;
    save(); sheet.remove(); sheet = null; room.sheet?.(null);
    const b = seat.back; seat = null; h.act(null); h.place(b.x, b.z, Math.PI, b.y);
  }

  /* ---------- What he does ---------- */
  const met = () => { mem.met = true; if (exam()) mem.metExam = true; game.keep(); };
  /* A scene that was seen can be skipped with one press. So whatever says something new has a name of its own. */
  const talk = () => game.scene(exam() && !mem.metExam ? 'talk-exam' : mem.met ? 'talk' : 'talk-first', async s => {
    talking = true;
    try {
      await s.look(her, { dist: 3.4, height: 1.6, side: .5 });
      if (exam() && !mem.metExam) await say(s, LINES.exam);
      else if (!mem.met) await say(s, isNew() ? LINES.meetNew : LINES.meet);
      else await say(s, LINES.again[draft ? sat ? 'write' : 'sit' : result ? result.pass ? 'pass' : 'fail' : 'take']);
      met();
    } finally { talking = false; }
  });
  function take(paper) {
    game.sound('page', P.table);
    draft = begin(mem, paper); sat = false; result = null; game.keep();
    if (!mem.rules) lessons.say('rules');
  }
  async function give() {
    const paper = paperOf(draft.paper), left = white(paper, draft.kept);
    const yes = await game.scene(`hand-${mem.draft.n}`, async s => {
      await s.look(her, { dist: 3.4, height: 1.6, side: .5 });
      if (left) await s.say(her, left);
      return await s.ask(her, LINES.hand, [LINES.handYes, LINES.handNo]) === 0;
    });
    if (!yes || !draft) return;
    const r = mark(paper, draft.kept), was = draft.kept, real = exam();
    hand(mem, draft, r, real); draft = null; sat = false; result = r;
    room.sheet?.('table');
    if (r.won.length) game.won(r.won, { spot: 'hall', hard: 2 });
    if (r.missed.length) game.lost(r.missed, { spot: 'hall' });

    for (const p of r.parts) { const a = partsOf(paper).find(x => x.id === p.id).award; if (a && p.got === p.of) award(a); }
    if (r.pass) award(real ? 'passed' : 'mock');
    if (r.points === 100) award('clean');
    game.keep();
    /* She takes it and looks at it. The mouse, that the question gave back, needs that moment too: a sheet that opens at once would not get it. */
    await game.scene('mark', async s => {
      talking = true;
      try { await s.wait(.6); } finally { talking = false; }
    }, { free: true });
    review(paper, was, r, () => after(paper, r, real));
  }
  function review(paper, was, r, then = () => {}) {
    sheet = createSheet(game, paper, { kept: was, result: r, note: note(r), leave() { sheet?.remove(); sheet = null; room.sheet?.(null); then(); } });
  }
  const after = (paper, r, real) => game.scene(`verdict-${mem.done.length}`, async s => {
    await s.look(her, { dist: 3.4, height: 1.6, side: .5 });
    if (r.pass && real) { room.knock?.(3); game.sound('stamp', P.table); }
    await say(s, verdict(paper, r, real));
    if (r.pass) s.pose(h, 'cheer');
  });
  /** Whoever writes lifts his head and nods. The first time she says why nobody answers. */
  function hush(s) { room.nod?.(s.id); if (!mem.hushed) { mem.hushed = true; game.keep(); game.say(LINES.quiet, { who: her }); } }
  /** The newest corrected sheet, once more. */
  function again() {
    const d = mem.done?.at(-1), paper = d && paperOf(d.paper), t = paper && mem.last?.[d.paper]?.text; if (!t) return;
    const was = JSON.parse(t); review(paper, was, mark(paper, was));
  }

  /* ---------- Where ---------- */
  const idle = () => here && !talking && !sheet && !seat;
  /** The stack he stands before: the panel and the E mean the same one. -1: he is not at the table. */
  const before = () => Math.abs(h.z - P.stacks[0].z) > 2 || Math.abs(h.x - P.stacks[1].x) > 1.6 ? -1 : P.stacks.reduce((a, s, k) => Math.abs(s.x - h.x) < Math.abs(P.stacks[a].x - h.x) ? k : a, 0);
  const spots = [
    { id: 'proctor', x: P.table.x, z: P.table.z, w: .8, d: .9, reach: 2, verb: 'Μίλα', title: 'Επιτηρήτρια', when: () => idle() && !draft && !mem.met || idle() && exam() && !mem.metExam, do: () => lessons.update(her) || talk() },
    { id: 'chat', x: P.proctor.x - 2.1, z: P.proctor.z + .6, w: .5, d: .8, reach: 1.5, verb: 'Μίλα', title: 'Επιτηρήτρια', when: () => idle() && !!mem.met, do: () => lessons.update(her) || talk() },
    { id: 'hand', x: P.table.x, z: P.table.z, w: 2.4, d: .9, reach: 1.9, verb: 'Παράδωσε', title: 'Φύλλο', when: () => idle() && !!draft, do: give },
    ...PAPERS.map((p, i) => ({ id: `stack-${i}`, x: P.stacks[i].x, z: P.stacks[i].z, w: .4, d: .4, reach: 1.7, verb: 'Πάρε', title: `Φύλλο ${p.of}`, when: () => idle() && !draft && !!mem.met && (!exam() || !!mem.metExam) && [-1, i].includes(before()), do: () => take(p) })),
    { id: 'read', x: P.tray.x + .7, z: P.tray.z, w: .3, d: .6, reach: 1.3, verb: 'Διάβασε', title: 'Διορθωμένο φύλλο', when: () => idle() && !draft && !!mem.done?.length, do: again },
    ...room.seats.map(s => ({ id: `seat-${s.n}`, x: s.x, z: s.z, w: 1, d: .4, y: s.floor, reach: 1.2, verb: 'Κάθισε', title: 'Θέση', when: () => idle() && !!draft && free().includes(s), do: () => sit(s) }))
  ];
  const free = () => room.free?.() ?? room.seats, nearest = () => room.nearest?.(h.x, h.z, h.y) ?? room.seats.reduce((a, b) => Math.hypot(b.x - h.x, b.z - h.z) < Math.hypot(a.x - h.x, a.z - h.z) ? b : a);

  const over = (p, up) => ({ x: p.x, y: p.y + up, z: p.z });
  function aim() {
    if (sheet || seat) return [sheet?.goal ?? null, null];
    const [text, where] = goal({ met: !!mem.met && (!exam() || !!mem.metExam), isNew: isNew() && !exam() && !mem.done?.length, draft, sat, filled: !!draft && filled(paperOf(draft.paper), draft.kept), result: result ?? (has('passed') ? { pass: true } : null), exam: exam(), ended: !!mem.ended });
    const s = where === 'seat' && nearest();
    return [text, { desk: () => over(her, FACE + .5), stack: () => over(P.stacks[PAPERS.indexOf(suggest(written()))], .45), seat: () => s && { x: s.x, y: s.y + 1, z: s.z }, upper: () => doors.up.top, lower: () => doors.down.top }[where]?.() ?? null];
  }

  /* ---------- What the panel says before a stack ---------- */
  function card(p) {
    const e = document.createElement('div'), q = known(p, written()), n = tries(mem, p); e.className = 'hall-stack';
    e.innerHTML = `<b>${p.name}</b><span>Τέσσερα θέματα, 100 μονάδες.</span>${q.length ? `<span>Έχεις ήδη λύσει ${q.length > 1 ? 'τα' : 'το'} ${q.map(maths).join(', ')}.</span>` : ''}<span>${n ? `Καλύτερος βαθμός σου: ${num(best(mem, p))}.` : 'Δεν το έχεις γράψει ακόμα.'}</span>`;
    return e;
  }
  function near() {
    const i = !idle() || draft || !mem.met || game.mode !== 'play' ? -1 : before();
    if (i === shown) return;
    shown = i; game.panel(i < 0 ? null : card(PAPERS[i]));
  }

  let second = -1, board = '';
  function dress() {
    const c = CHALK[exam() ? 'exam' : 'mock']; if (c.join() !== board) { board = c.join(); room.board?.(c); }
    room.ribbons?.(PAPERS.map(p => p.name));
    /* The class sits here only at the real exam. When the sun has set in the other country, all twelve are awake (class/index.js). */
    if (exam()) room.fill?.({ saved: Object.keys(course().saved).filter(id => course().saved[id]), count: has('sunset') || course().places.k25?.end ? CLASS.length : game.progress?.('k25')?.saved ?? 0 }); else room.fill?.({ count: 0 });
    for (let i = spots.length - 1; i >= 0; i--) if (spots[i].sitter) spots.splice(i, 1);
    for (const s of room.sitters ?? []) spots.push({ id: `sitter-${s.id}`, sitter: true, x: s.x, z: s.z, w: .6, d: .6, y: s.y, reach: 1.3, verb: 'Μίλα', title: s.name, when: idle, do: () => hush(s) });
  }

  return {
    scene: room.scene, world, spots, mood: 'silence', lightAt: room.lightAt,
    spawn: (from, w) => room.spawn(w?.door === 'down' ? 'down' : 'up'),
    exit: { ...doors.up, to: 'yard' }, leave: { to: 'yard' },
    start(from, w) {
      talking = false; here = true; if (w?.exam) { mem.exam = true; game.keep(); }
      draft = draftOf(mem); kept = draft?.secs ?? 0; sat = !!draft && partsOf(paperOf(draft.paper)).some(p => p.pieces.some(x => touched(x, draft.kept)));
      result = null; second = -1; shown = null; board = ''; dress(); lessons.clear();
    },
    stop() {
      if (draft) save();
      sheet?.remove(); sheet = null; seat = null; here = false; h.act(null); h.freeze(false); room.sheet?.(null); game.panel(null); shown = null;
    },
    /** Tears up the paper that is being written. What was handed in stays. */
    restart() { lessons.forget('rules page'); draft = null; tear(mem); game.keep(); },
    update(dt, time, who) {
      room.update(dt, time, who);
      if (sheet && draft && seat) {
        const was = draft.secs; draft.secs += dt;
        if (draft.secs - kept > KEEP) save();
        if (was < LIMIT && draft.secs >= LIMIT) game.say(LINES.time, { who: her });
      }
      const now = Math.floor(draft?.secs ?? 0); if (now !== second) { second = now; room.clock?.(now); }
      if (!here) return;
      if (idle()) lessons.update();
      const [text, at] = aim(); game.goal(talking ? null : text, at ? { at } : {});
      near();
      if (!sheet && room.out(who) === 'down') { if (has('passed') && exam() && !mem.ended) { mem.ended = true; game.keep(); } here = false; game.travel('yard', { with: { from: 'hall', door: 'down' } }); }
    },
    on: {},
    probe: { lessons, get draft() { return draft; }, get sheet() { return sheet; }, get result() { return result; }, get seat() { return seat; }, room, her, sit, rise, mem }
  };
}
