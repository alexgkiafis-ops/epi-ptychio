/* What the player has done: one object of plain JSON, kept in this browser, and in a file for the next computer.
   It never throws, it trusts nothing that it reads, and it never swaps one progress for another. It joins them.

   save.course('k25')   the progress in one course. The same object every time, so a place can hold on to its own part of it:
     at       'k25/gate', where to continue from, or null before the first visit. That place may be gone by now
     doing    { place, text }            where he was last and what was asked of him there, for the start screen
     places   { 'k25/gate': { … } }      what each place remembers (game.mem). The newest list of unread lessons replaces the older one.
     skills   { 'dfa-build': { … } }     src/game/learn.js
     notes    { 'dfa-build': 1 }         written in the notebook: 1 fresh, 2 the player has seen it there
     saved    { porter: 1798031160000 }  who was rescued, and when (ms)
     awards   { 'first-word': 17980… }   which, and when
     seen     { 'meet-porter': true }    scenes
   save.keep()          call it after every change. Writes a moment later, or at once when the page is being hidden
   save.text()          everything, as JSON a person can read        save.fileName()   epi-ptychio-2026-12-23.json
   save.read(text)      { ok, error?, summary? }   is this a save, and what is in it? Changes nothing
   save.merge(text)     { ok, error?, summary? }   joins it with what is here. The summary says what came.
                        error and summary are sentences for the player. ok: false changed nothing, neither here nor in the browser
   save.reset()         { ok, error?, text? }   forgets everything. text is what was forgotten, so merge(text) is «undo»
   save.trouble         null, or a sentence for the player: this browser is not keeping the progress, and what to do
   save.on(fn)          fn(why) after a change that did not come from playing here: 'merge', 'reset', 'trouble', or 'tab' when the
                        game is open twice and the other tab did something. Returns a function that stops it.
                        A place was built from what it knew when it opened, so after 'merge' and 'reset' load the page again
   save.data            { game, version, when: last change, wiped: last reset, courses }

   Two saves are joined like this: true wins, the larger number wins, two lists of names become one with all of them, of any other
   two lists the longer wins, objects are joined key by key, and of two texts the one written last wins. For saved and awards the
   first time counts. So a place may only remember things that grow, and whatever makes sense only as a whole, like a machine that
   the player built, it remembers as one text: JSON.stringify(machine).
   If the player goes on changing it, it is { n, text } with n one higher every time. Once it is right, whole: true says so, inside it
   or beside it: { built: { n, text, whole: true } } or { built: { n, text }, whole: true }.
   Of two such, one wins with all it has: the whole one, however often the other was tried, and otherwise the larger n. */

const KEY = 'study-project/progress', GAME = 'epi-ptychio', VERSION = 2;
const SOON = 400;   /* ms */
const DEEP = 24;    /* nobody nests this deep, except to break something */
const PARTS = ['places', 'skills', 'notes', 'saved', 'awards', 'seen'];
const SAY = {
  empty: 'Δεν έχει τίποτα μέσα. Διάλεξε το αρχείο που πήρες από την άλλη συσκευή.',
  foreign: `Η Γραμματεία δεν αναγνωρίζει αυτό το αρχείο. Το σωστό λέγεται ${GAME}-….json.`,
  half: 'Λείπει ένα κομμάτι του. Πάρε την πρόοδο ξανά από την άλλη συσκευή, ολόκληρη.',
  newer: 'Είναι από νεότερη έκδοση του παιχνιδιού. Ανανέωσε τη σελίδα και ξαναδοκίμασε.',
  shut: 'Ο browser δεν κρατάει την πρόοδό σου. Πριν φύγεις, πάρ’ την σε αρχείο από την παύση.',
  old: 'Την πρόοδό σου την έγραψε νεότερη έκδοση του παιχνιδιού. Ανανέωσε τη σελίδα, αλλιώς ό,τι κάνεις εδώ δεν θα μείνει.',
  lost: 'Η πρόοδος σε αυτόν τον browser χάλασε. Αν την έχεις σε αρχείο, φέρ’ την από την παύση.'
};

const is = v => typeof v === 'object' && v !== null && !Array.isArray(v);
const own = (o, k) => Object.hasOwn(o, k) ? o[k] : undefined;

/* ---------- Joining ---------- */
const names = list => list.every(v => typeof v === 'string') && new Set(list).size === list.length;
const first = (a, b) => a > 0 && b > 0 ? Math.min(a, b) : Math.max(a, b);

/** All that is in a or in b. a grows in place, because places hold on to it. newer: b was written after a. sure: what a and b lie in is whole. */
function join(a, b, newer, number = Math.max, sure = [false, false]) {
  if (typeof a === 'number' && typeof b === 'number') return number(a || 0, b);
  if (!b) return a ?? b;
  if (!a) return b;
  if (is(a) && is(b)) {
    if (a.n >= 0 && b.n >= 0 && 'text' in a && 'text' in b) {
      const more = (sure[1] || !!b.whole) - (sure[0] || !!a.whole) || b.n - a.n;
      return more > 0 || newer && !more ? Object.assign(a, b) : a;
    }
    const both = [a.whole === true, b.whole === true];   /* now, because a.whole is about to be joined too */
    for (const k of Object.keys(b)) {
      /* Unlike awards, unread lines go away. A union would read them all twice after a merge. */
      if (k === 'owed' && Array.isArray(a[k]) && Array.isArray(b[k])) { if (newer) a[k] = b[k]; }
      else a[k] = join(own(a, k), b[k], newer, number, both);
    }
    return a;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const [long, short] = b.length > a.length || newer && b.length === a.length ? [b, a] : [a, b];
    const all = names(a) && names(b) ? new Set([...long, ...short]) : [...long];
    a.length = 0;
    for (const v of all) a.push(v);
    return a;
  }
  return newer ? b : a;
}

const done = course => PARTS.reduce((n, part) => n + Object.keys(course[part]).length, 0);
function joinCourse(a, b, newer) {
  /* Whoever brings a file wants to go on from where they had got to, not from the door they have just walked through to do it. */
  const more = done(b) - done(a), at = a.at && b.at ? (more ? more > 0 : newer) ? b.at : a.at : a.at ?? b.at;
  for (const k of Object.keys(b)) if (k !== 'at') a[k] = join(own(a, k), b[k], newer, k === 'saved' || k === 'awards' ? first : Math.max);
  a.at = at;
}

/* ---------- Reading ---------- */
const time = v => v > 0 && v < 4e12 ? +v : 0;
const tooDeep = (v, n = 0) => typeof v === 'object' && v !== null && (n > DEEP || Object.values(v).some(w => tooDeep(w, n + 1)));
const whole = (c = {}) => ({ ...c, at: typeof c.at === 'string' && c.at || null, ...Object.fromEntries(PARTS.map(part => [part, is(c[part]) ? c[part] : {}])) });

/* Version 1 had another beginning of Κ25: doors that talked, a lodge under the classroom, twelve envelopes. Nothing of it happens any more, so
   whoever has played it starts the new one from its first minute, and keeps what he has learned and the notes in his notebook. */
const OLD = { k25: { places: ['k25', 'k25/doors', 'k25/lodge', 'k25/head'], saved: ['argyris'], awards: ['june-1a', 'first-try', 'nobody', 'novel'] } };
function renew(id, c) {
  const old = own(OLD, id);
  if (!old) return c;
  for (const [part, ids] of Object.entries(old)) for (const i of ids) delete c[part][i];
  c.seen = {}; if (old.places.includes(c.at)) c.at = null;
  return c;
}

/** Text to { data } or { error }. Whatever has the wrong shape is left out. If the shape ever changes, raise VERSION and bring old data up to it here. */
function unpack(text) {
  /* Mail programs turn spaces into hard ones, and people copy a little more than they should. */
  const t = String(text ?? '').replace(/\u00a0/g, ' ');
  if (!t.trim()) return { error: SAY.empty };
  let d;
  try { d = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1), (k, v) => k === '__proto__' ? undefined : v); } catch { return { error: t.includes(GAME) ? SAY.half : SAY.foreign }; }
  if (!is(d) || d.game !== GAME || tooDeep(d)) return { error: SAY.foreign };
  if (d.version > VERSION) return { error: SAY.newer, newer: true };
  if (!(d.version >= 1) || !is(d.courses)) return { error: SAY.half };
  const courses = Object.fromEntries(Object.entries(d.courses).filter(([, c]) => is(c)).map(([id, c]) => [id, d.version < 2 ? renew(id, whole(c)) : whole(c)]));
  return { data: { when: time(d.when), wiped: time(d.wiped), courses } };
}

/* ---------- Writing ---------- */
/** Plain JSON of v. If somebody remembers something that is not JSON, only that is left out, and the console names it. */
function plain(v, name = 'save', deep = 0) {
  try { return JSON.parse(JSON.stringify(v) ?? 'null'); } catch (e) {
    if (is(v) && deep < 5) return Object.fromEntries(Object.entries(v).map(([k, w]) => [k, plain(w, `${name}.${k}`, deep + 1)]));
    console.error(`${name} cannot be saved:`, e.message);
    return null;
  }
}
/** A line for each thing, down to `deep` levels, and all that is inside it on that same line. */
function pretty(v, deep, line = '\n') {
  if (Array.isArray(v)) return `[${v.map(w => pretty(w, 0)).join(', ')}]`;
  if (!is(v)) return JSON.stringify(v);
  const all = Object.entries(v).map(([k, w]) => `${JSON.stringify(k)}: ${pretty(w, deep - 1, line + '  ')}`);
  if (!all.length) return '{}';
  return deep > 0 ? `{${all.map(s => `${line}  ${s}`).join(',')}${line}}` : `{ ${all.join(', ')} }`;
}

/* ---------- In words ---------- */
const COUNT = { saved: ['σωσμένος', 'σωσμένοι'], notes: ['σημείωση', 'σημειώσεις'], awards: ['διάκριση', 'διακρίσεις'] }, KINDS = Object.keys(COUNT);
const count = courses => Object.fromEntries(KINDS.map(k => [k, Object.values(courses).reduce((n, c) => n + Object.values(c[k]).filter(Boolean).length, 0)]));
const words = n => KINDS.filter(k => n[k]).map(k => `${n[k]} ${COUNT[k][n[k] === 1 ? 0 : 1]}`).join(', ').replace(/, ([^,]*)$/, ' και $1');
const day = ms => new Date(ms).toLocaleDateString('el-GR');

/** store: () => a localStorage. Two of these over one store are two tabs of one browser. */
export function createSave({ store = () => globalThis.localStorage, now = Date.now } = {}) {
  const data = { game: GAME, version: VERSION, when: 0, wiped: 0, courses: {} }, heard = new Set();
  let last = null, dirty = false, locked = false, timer = 0, trouble = null;

  const tell = why => { for (const fn of [...heard]) try { fn(why); } catch (e) { console.error(e); } };
  const fault = text => { if (text !== trouble) { trouble = text; if (text) tell('trouble'); } };
  function take(there) {
    const newer = there.when > data.when;
    for (const [id, c] of Object.entries(there.courses)) if (own(data.courses, id)) joinCourse(data.courses[id], c, newer); else data.courses[id] = c;
    data.when = Math.max(data.when, there.when);
  }

  /** Brings in what is in the browser and did not come from here: the last visit, or another tab. */
  function look() {
    let text = null;
    try { text = store().getItem(KEY); } catch { /* write() will say so */ }
    if (!text || text === last) return;
    const { data: there, newer } = unpack(text);
    last = text; locked = !!newer;
    if (newer) return fault(SAY.old);
    if (!there) {
      try { store().setItem(KEY + '/broken', text); } catch { /* there is no room even for that */ }
      return fault(SAY.lost);
    }
    if (there.wiped < data.wiped) return;   /* from before it was wiped here */
    const wiped = there.wiped > data.wiped && data.when > 0;
    if (there.wiped > data.wiped) Object.assign(data, { wiped: there.wiped, when: 0, courses: {} });
    take(there);
    tell(wiped ? 'reset' : 'tab');
  }
  function write() {
    clearTimeout(timer); timer = 0;
    if (!dirty) return;
    look();
    if (locked) return;
    let text;
    try { text = JSON.stringify(data); } catch { text = JSON.stringify(plain(data)); }
    try { store().setItem(KEY, text); last = text; dirty = false; fault(null); } catch { fault(SAY.shut); }
  }

  const save = {
    data,
    get trouble() { return trouble; },
    course: id => own(data.courses, id) ?? (data.courses[id] = whole()),
    keep() {
      data.when = now(); dirty = true;
      if (globalThis.document?.hidden) write(); else timer ||= setTimeout(write, SOON);
    },
    text: () => pretty(plain(data), 4) + '\n',
    fileName() {
      const d = new Date(now()), two = n => String(n).padStart(2, '0');
      return `${GAME}-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`;
    },
    read(text) {
      const { data: there, error } = unpack(text);
      if (!there) return { ok: false, error };
      return { ok: true, summary: `Πρόοδος${there.when ? ` από ${day(there.when)}` : ''}: ${words(count(there.courses)) || 'μόλις είχες αρχίσει'}.` };
    },
    merge(text) {
      const { data: there, error } = unpack(text);
      if (!there) return { ok: false, error };
      look();
      if (locked) return { ok: false, error: SAY.old };
      const had = count(data.courses), before = JSON.stringify(plain(data.courses));
      take(there);
      if (JSON.stringify(plain(data.courses)) === before) return { ok: true, summary: 'Τα είχες ήδη όλα εδώ.' };
      const have = count(data.courses), came = Object.fromEntries(KINDS.map(k => [k, have[k] - had[k]])), sum = came.saved + came.notes + came.awards;
      data.when = now(); dirty = true;
      write(); tell('merge');
      const summary = sum ? `${sum === 1 ? 'Ήρθε' : 'Ήρθαν'} ${words(came)}.` : 'Ενώθηκε με ό,τι είχες εδώ.';
      return { ok: true, summary: dirty ? `${summary} ${SAY.shut}` : summary };   /* it is here, but the browser did not take it */
    },
    reset() {
      look();
      if (locked) return { ok: false, error: SAY.old };
      const text = save.text();
      Object.assign(data, { when: now(), wiped: Math.max(now(), data.wiped + 1), courses: {} });
      dirty = true;
      write(); tell('reset');
      return { ok: true, text };
    },
    on(fn) { heard.add(fn); return () => heard.delete(fn); }
  };

  look();
  if (globalThis.document) {
    document.addEventListener('visibilitychange', () => document.hidden ? write() : look());
    addEventListener('pagehide', write);
    addEventListener('storage', e => { if (e.key === KEY) look(); });
  }
  return save;
}

export const save = createSave();
