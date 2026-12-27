/* The book in the hands of the player: who has it, how it comes over the game, what the menu and the notebook say of it, and the slips that offer a page.
   It lies in the bag that grandma gives him, in the yard or in the village (src/content/bag.js). So whoever has the bag has the book, also from an older save.

     hasTheBook()            has he got it?
     openAt(game, station)   he takes it out, open at the page of that station (stations.js). Without one: the very first time at its title, then at the chapter for what he has before
                             him, the first time he opens it there, and after that at the very page where he was reading. The story waits. Where he can he
                             sits down with it, and the lens goes round behind him and over the pages (lap.js). On a moving ride he can still drag the view behind the pages.
                             Out of the menu and the notebook it is the same: they go, and he takes it out where he stands, open where he was reading (the user, 25/12/2026:
                             «the animation should play when I select the book from the menu too»). Esc, B, «Κλείσε» or the back button of a phone puts it away: he gets up, and
                             the game goes on.
                             On the way there and back Esc, Enter, Space, B, a press anywhere and «Παράλειψη ›» go to the end at once.
                             → false if it stays shut: he has none, or he is between two places. B is this, everywhere (src/main.js), and so are B on a slip and the little book
                             beside the button for the pause (src/ui/ui.js)
     tellPage(game, station) a small slip «Στο βιβλίο: …». It waits until nobody speaks, and goes by itself after nine seconds. Whoever begins to speak sends it
                             away, and it comes back afterwards if there was no time to read it
     attach(game)            once, from src/main.js: the card that says he has it and which key opens it, once for everybody, also for whoever comes with an older save; a slip at
                             each station of BY_ITSELF; and the little book on the screen as long as he has it
     mine()                  what they say of it: { at: { chapter, section } | null, read, chapters, solved, problems, lived }, or null as long as he has none. Before the list of
                             the chapters has come it is only { at, waits: true }, and onChange tells when it is there
     onChange(f)             f() when the list has come, and each time the book was closed: something may have been read
     counts(chapters, keep, lived)   those numbers, from any list. For mine() and the tests
     SAYS                    every word of the slips. They stand in docs/script.md as well
   There is no other way to it (user, 25/12/2026: «I really only want them to be able to open it inside the game only»).
   Nothing of it is downloaded with the game: the book comes at a pause after he has got it, a chapter when he opens it, and what was made of the chapters is thrown away when he
   shuts it. */
import { hasBag } from '../content/bag.js';
import { slip } from '../ui/books.js';
import { maths } from '../ui/maths.js';
import { open, soon } from './index.js';
import { keep, parse } from './keep.js';
import { lived } from './lived.js';
import { BY_ITSELF, around, page } from './stations.js';

/* Under a title: [with keys, under a finger]. */
export const SAYS = {
  title: 'Το βιβλίο της Κ25', page: 'Στο βιβλίο:',
  got: ['Μπορείς να το ανοίξεις τώρα ή όποτε το χρειαστείς.', 'Άγγιξέ το για να το ανοίξεις τώρα. Αν το θέλεις αργότερα, πάτα το μικρό κόκκινο βιβλίο που είναι πάνω δεξιά.'],
  there: ['Άνοιξέ το σε αυτή τη σελίδα.', 'Άγγιξέ το για να ανοίξει το βιβλίο σε αυτή τη σελίδα.'],
  lost: 'Δεν ανοίγει το βιβλίο. Μάλλον δεν έχω ίντερνετ.'   /* he gets up again with nothing in his wings, and says why */
};
const STAY = 9000, READ = 4000, CALM = 600, TICK = 200;   /* ms a slip stays, after which it has been read, of silence before it comes, and between two looks */
const ui = () => document.getElementById('ui');

export const hasTheBook = hasBag;

/* ---------- What is in it, and what he has done with it ---------- */
const heard = new Set();
const tell = () => { for (const f of heard) f(); };
export const onChange = f => { heard.add(f); };

let list = null, coming = null;
/** The chapters, a small list. It is fetched when somebody asks for it and not with the game. */
const chapters = () => coming ??= import('./library.js').then(m => list = m.CHAPTERS).catch(e => { coming = null; throw e; });

export function counts(all, keep, lived) {
  const { id, at: section } = parse(keep.at()), here = all.find(c => c.id === id), hard = c => c.problems.filter(p => p.kind === 'problem'), sum = f => all.reduce((n, c) => n + f(c), 0);
  return {
    at: here ? { chapter: `${here.number} · ${here.short}`, section: here.sections.find(s => s.id === section)?.title ?? '' } : null,
    chapters: all.length, read: sum(c => { const got = keep.read(c.id); return +(got.size > 0 && c.sections.every(s => got.has(s.id))); }),
    problems: sum(c => hard(c).length), solved: sum(c => hard(c).filter(p => keep.solved(c.id, p.id) === 2).length),
    lived: sum(c => +lived(c.lived))
  };
}
export function mine() {
  if (!hasTheBook()) return null;
  if (list) return counts(list, keep, lived);
  chapters().then(tell, () => {});
  return { at: keep.at() ? { chapter: '', section: '' } : null, waits: true };
}

/* ---------- Open and shut ---------- */
/* What one may press while he sits down and while he gets up again: these go to the end at once, as a click does and the button «Παράλειψη ›». The others do nothing. */
const SKIPS = ['Escape', 'Enter', 'Space', 'KeyB'], LAST = 300;   /* ms he waits for a picture of the pages when he shuts the book. After that the one before will do */
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
/** While it comes and while it goes nobody but this hears a key or a press. skip(): he does not want to wait. → off() */
function guard(skip, films) {
  const button = films && Object.assign(document.createElement('button'), { type: 'button', className: 'lap-skip', textContent: 'Παράλειψη ›' }); let down = false;
  const key = e => { if (SKIPS.includes(e.code)) { e.preventDefault(); if (!e.repeat) skip(e); } if (e.key !== 'Tab') e.stopImmediatePropagation(); };
  /* A press is a finger that lands and leaves again: over the picture of the game no click follows it. The one that opened the book has landed before (ui.js), and its leaving is no
     press. A click that does follow is for nobody: the pages may be there by then. */
  const press = e => {
    if (down || !/up|cancel/.test(e.type)) e.stopPropagation();   /* the little red book has to hear that the finger has left it */
    if (e.type === 'pointerdown') down = true; else if (e.type === 'pointercancel') down = false;
    else if (e.type === 'click') { e.preventDefault(); if (films && !e.detail) skip(e); }   /* no finger and no mouse: whoever has the screen read to him */
    else if (down) { down = false; if (films) { swallow(); skip(e); } }
  };
  const TYPES = ['pointerdown', 'pointerup', 'pointercancel', 'click'];
  addEventListener('keydown', key, true); for (const t of TYPES) addEventListener(t, press, true);
  if (button) ui().append(button);
  return () => { removeEventListener('keydown', key, true); for (const t of TYPES) removeEventListener(t, press, true); if (button) { button.classList.add('done'); setTimeout(() => button.remove(), 320); } };
}
/** The click that belongs to the press that has just ended, if one comes. */
function swallow() {
  const none = e => { e.stopPropagation(); e.preventDefault(); done(); }, done = () => { removeEventListener('click', none, true); removeEventListener('pointerdown', done, true); clearTimeout(clock); }, clock = setTimeout(done, 500);
  addEventListener('click', none, true); addEventListener('pointerdown', done, true);
}

/** Out of the bag, over whatever is there. sit(o) → { sits, looks, skip(), up(canvas) → Promise, paint?(canvas) } of game.read(): where he walks about. It is called at once, before anything is
    waited for, so no menu can come in between, and one that is there goes.
    The pages are laid out while he sits down, and appear (show) when the paper of the book in his wings lies exactly where theirs is (held.js, paper()). canvas: a picture of the pages for
    that paper, so that the one goes over into the other. */
let lies = null;   /* the time he holds it now, { phase: 'comes' | 'open' | 'goes', book }, or null */
function lay(at, { sound, shut, sit, lost, chat, busy, centre, left = '', start = '' }) {
  if (lies) { if (lies.phase === 'open') lies.book.go(at); return; }
  const me = { phase: 'comes', book: null }; let off = null, painted = null, hurry = false, skipped = 0;
  const show = () => {
    if (lies !== me || me.phase !== 'comes' || !me.book) return;
    me.phase = 'open'; off(); ui().dataset.lap = 'open'; ui().removeAttribute('data-tome-comes'); me.book.show(sat.sits || sat.looks); sound('page');
    place(); addEventListener('resize', place);
  };
  /* The chat has the column to the left of the book, before its arrow. Where that is too narrow to read in, it lies below the pages, to the left of the bar (data-lap-low). Beside one page of a phone on its side: to the right of it. */
  const place = () => {
    const r = me.book.paper(); if (!r) return;
    const set = (k, v) => v == null ? ui().style.removeProperty(k) : ui().style.setProperty(k, Math.round(v) + 'px');
    const x = r.lay === 'low' ? r.left + r.width + 34 : null, beside = r.left - 110, under = r.lay === 'two' && beside < 230;
    set('--world', x); set('--room', x ? innerWidth - x - 96 : r.lay !== 'two' ? null : under ? innerWidth / 2 - 290 : beside); ui().toggleAttribute('data-lap-low', under);
  };
  const end = () => {
    off(); lies = null; ui().removeAttribute('data-lap'); removeEventListener('resize', place);
    for (const k of ['--world', '--room']) ui().style.removeProperty(k); ui().removeAttribute('data-lap-low');
    shut(); tell(); if (me.lost) lost();
  };
  /** He shuts it, or it never came. */
  async function back() {
    if (lies !== me || me.phase === 'goes') return;
    const seen = me.phase === 'open'; if (!seen) off();
    /* 27/12/2026. Two quick Esc presses mean skip both ways, even when
       the pages finished loading between the two key events. */
    me.phase = 'goes'; hurry = hurry && (!seen || performance.now() - skipped < 500); ui().removeAttribute('data-tome-comes');
    if (seen) await centre?.();   /* his head comes back to the middle first, with the pages still there */
    off = guard(() => { hurry = true; sat.skip(); }, sat.sits); ui().dataset.lap = 'goes';
    const last = seen && sat.sits ? await Promise.race([me.book.picture(), sleep(LAST)]) ?? painted : null;
    /* 27/12/2026. A second page over the moving paper doubled every letter. Hand it back in the same frame. */
    const up = sat.up(last); me.book?.hide(); if (hurry) sat.skip();
    await up; end();
  }
  const sat = sit({ asideBook: on => me.book?.aside(on), pages: () => me.book?.paper() ?? null, show }); lies = me;
  /* A chapter that never comes, over a bad line, must not hold him: a second Esc calls it off, and where there is nothing to skip the first. */
  off = guard(e => { if (sat.sits && !hurry) { hurry = true; skipped = e.code === 'Escape' ? performance.now() : -Infinity; sat.skip(); } else if (e.code === 'Escape') back(); }, sat.sits);
  ui().setAttribute('data-tome-comes', ''); ui().dataset.lap = 'comes';   /* the little red book is lit meanwhile (bookcard.css) */
  offer?.();
  open({ at, start, left, sound, shut: back, chat, busy }).then(async book => {
    if (lies !== me || me.phase !== 'comes') return book.hide();
    me.book = book; await book.ready;
    if (!sat.sits) return show();
    painted = await book.picture(); if (lies === me && painted) sat.paint(painted);
  }).catch(e => { console.error(e); me.lost = true; back(); });
}

/** He walks about, and nobody speaks to him, asks him anything or plays a scene. */
const free = game => game.mode === 'play' && !game.ui.saying && !game.ui.asking;
export function openAt(game, station = '', ready = false) {
  if (!hasTheBook()) return false;
  if (game.ui.listening) game.ui.unsaid();   /* the page of what was said is put away first, and it may lie over the game or the menu */
  const menu = game.mode === 'menu';   /* there it says «Συνέχισε από: …», and that is where it opens */
  if (!menu && !lies && game.mode !== 'play' && game.mode !== 'scene') return false;
  if (!lies && !ready && game.approach?.(() => openAt(game, station, true))) return true;
  /* The very first time it opens at its title, and «Άρχισε το διάβασμα» leads to the chapter for what he has before him. */
  const here = station || around(game.name, game.place?.probe?.area), was = keep.at(), at = station || was && !menu && here !== keep.from() ? page(here) : '';
  if (here && !menu) keep.come(here);
  lay(at, { sound: n => game.sound(n), chat: () => game.chats(), busy: ms => game.rests?.(ms), centre: () => game.centre?.(), start: page(here), sit: o => game.read(o), shut: () => game.resume(), lost: () => game.say({ text: SAYS.lost }), left: at && was.split('#')[0] !== at.split('#')[0] ? was : '' });
  return true;
}

/* ---------- The slips ---------- */
let offer = null;   /* takes the one that is there, or still waits, away for good */
/** Where nobody would see it, it does not come either: over a sheet or a machine that has the keys (play.css, «Toasts»). And as a third one it waits. */
const clear = game => free(game) && !['data-keys', 'data-exam', 'data-full'].some(a => ui().hasAttribute(a));
/** after(seen): it is gone for good. seen: it was on the screen. */
function present(game, title, station, [keys, fingers], after) {
  offer?.();
  let drop = null, shown = 0, calm = 0, seen = false;
  const clock = setInterval(() => {
    const now = clear(game);
    calm = now ? calm + TICK : 0;
    if (!drop) { if (calm >= CALM && (ui().querySelector('.toasts')?.children.length ?? 0) < 2) { seen = true; drop = slip(title, () => openAt(game, station), [`<kbd>B</kbd> ${keys}`, fingers]); } return; }
    shown += TICK;
    if (shown >= STAY || !now && shown >= READ) end(); else if (!now) { drop(); drop = null; }
  }, TICK);
  const end = offer = () => { clearInterval(clock); drop?.(); if (offer === end) offer = null; after?.(seen); };
}
export function tellPage(game, station) {
  const at = page(station);
  if (!at || !hasTheBook()) return;
  chapters().then(all => { const c = all.find(c => c.id === at.split('#')[0]); if (c) { present(game, `${SAYS.page} ${maths(c.title)}`, station, SAYS.there); } }, () => {});
}

export function attach(game) {
  const { won } = game, button = ui().querySelector('.tomekey');
  /* Even during a line of dialogue the road and the people on it move. Only
     in the pause menu can a first book layout or snapshot hold up no frame. */
  const quiet = () => game.mode === 'menu';
  game.won = (ids, o) => { const r = won(ids, o), station = BY_ITSELF[`${game.name}/${o?.spot}`]; if (station) tellPage(game, station); return r; };
  let fetched = false, told = false;   /* he has seen the card, or it is on its way */
  const look = () => {
    const his = hasTheBook();
    if (his && !fetched && quiet()) { fetched = true; soon({ quiet, busy: () => game.pace?.rest(1.5) }); }
    if (button && button.hidden === his) { button.hidden = !his; ui().toggleAttribute('data-tome', his); }
    if (!his || keep.card()) told = his;
    else if (!told) { told = true; present(game, SAYS.title, '', SAYS.got, seen => { if (seen) keep.carded(); else told = false; }); }
  };
  look(); setInterval(look, TICK);
}
