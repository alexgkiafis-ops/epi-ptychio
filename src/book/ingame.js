/* The book in the hands of the player: who has it, how it comes over the game, what the menu and the notebook say of it, and the slips that offer a page.
   It lies in the bag that grandma gives him, in the yard or in the village (src/content/bag.js). So whoever has the bag has the book, also from an older save.

     hasTheBook()            has he got it?
     openAt(game, station)   he takes it out, open at the page of that station (stations.js). Without one: at the chapter for what he has before him, the first time he opens it
                             there, and after that at the very page where he was reading. The game stands still, and no menu comes. Where he can he sits down with it, and
                             the pages are seen out of his own eyes, in his lap (lap.js): any key or press on the way there is at the pages at once. Where he cannot,
                             he reads as he is, and the pages come over the last picture. Esc, B, «Κλείσε» or the back button of a phone goes straight back to where he
                             stood: into the game, the menu or the notebook.
                             → false if it stays shut: he has none, or he is between two places. B is this, everywhere (src/main.js), and so are B on a slip and the little book
                             beside the button for the pause (src/ui/ui.js)
     tellPage(game, station) a small slip «Στο βιβλίο: …». It waits until nobody speaks, and goes by itself after nine seconds. Whoever begins to speak sends it
                             away, and it comes back afterwards if there was no time to read it
     attach(game)            once, from src/main.js: the card that says he has it and which key opens it, once for everybody, also for whoever comes with an older save; a slip at
                             each station of BY_ITSELF; and the little book on the screen as long as he has it
     fromMenu(sound)         the same book from the menu or the notebook, where he was reading. sound(name): 'page', 'back'
     mine()                  what they say of it: { at: { chapter, section } | null, read, chapters, solved, problems, lived }, or null as long as he has none. Before the list of
                             the chapters has come it is only { at, waits: true }, and onChange tells when it is there
     onChange(f)             f() when the list has come, and each time the book was closed: something may have been read
     counts(chapters, keep, lived)   those numbers, from any list. For mine() and the tests
     SAYS                    every word of the slips. They stand in docs/script.md as well
   There is no other way to it (user, 25/12/2026: «I really only want them to be able to open it inside the game only»).
   Nothing of it is downloaded with the game: the book comes a little after he has got it, a chapter when he opens it, and what was made of the chapters is thrown away when he
   shuts it. */
import { hasBag } from '../content/bag.js';
import { slip } from '../ui/books.js';
import { maths } from '../ui/maths.js';
import { close, open, opened, soon } from './index.js';
import { keep, parse } from './keep.js';
import { lived } from './lived.js';
import { BY_ITSELF, around, page } from './stations.js';

/* Under a title: [with keys, under a finger]. */
export const SAYS = {
  title: 'Το βιβλίο της Κ25', page: 'Στο βιβλίο:',
  got: ['Άνοιξέ το, τώρα ή όποτε θέλεις.', 'Άγγιξέ το για να ανοίξει. Αλλιώς πάτα το μικρό κόκκινο βιβλίο, πάνω δεξιά.'],
  there: ['Άνοιξέ το σε αυτή τη σελίδα.', 'Άγγιξέ το για να ανοίξει εκεί.']
};
const STAY = 9000, READ = 4000, CALM = 600, TICK = 200, AHEAD = 4000;   /* ms a slip stays, after which it has been read, of silence before it comes, between two looks, after which the book is fetched once he has it */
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
/* All that lap.js is told of the pages: where the paper lies on the screen, once it is there, and (comes) that this is the moment to be seen. Whatever stands in the place of these
   pages one day gives the same two. Until then #ui[data-lap=comes] keeps them out of sight, though they are laid out where they will be (folio.css). */
const paper = () => {
  const f = ui().querySelector('.folio.on'), r = f?.querySelector('.folio-block')?.getBoundingClientRect();
  return r?.width ? { left: r.left, top: r.top, width: r.width, height: r.height, span: f.dataset.pages === '1' ? 1 : 2 } : null;
};
/** Out of the bag, over whatever is there (src/ui/folio.js holds the rest still). The game is not drawn while he reads: its last picture stays.
    sit(o) → { sits, skip(), up() } of game.read(): where he walks about. Without it the book lies over the menu or the notebook. */
let lies = null, whole = null;   /* lies: the time he holds it now, from the press that took it out, or null. whole: the game, once attach() knows it */
function lay(at, { sound, shut, left = '', sit = null }) {
  if (lies) { if (opened()) open(at); return; }
  const mine = {}, held = whole?.held, there = () => { removeEventListener('keydown', wait, true); removeEventListener('pointerdown', press, true); ui().removeAttribute('data-tome-comes'); };
  const sat = sit?.({ pages: paper, show() { if (lies === mine) { ui().dataset.lap = 'open'; there(); } } }), lap = !!sat?.sits;
  lies = mine; offer?.(); if (whole && !sat) whole.held = true;
  const back = () => {
    if (lies !== mine) return;
    lies = null; there(); if (whole && !sat) whole.held = held;
    (sat?.up() ?? Promise.resolve()).then(() => { if (!lies) ui().removeAttribute('data-lap'); shut(); tell(); });
  };
  /* Until the pages are there no key does anything behind them. On his way down any key or press is at the pages at once, and Esc calls it off. The first time the book may be on its
     way for a moment: the little red book is lit meanwhile (bookcard.css). */
  const wait = e => { e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); if (opened()) close(); else back(); } else if (!e.repeat) sat?.skip(); };
  const press = e => { e.stopPropagation(); sat?.skip(); };
  addEventListener('keydown', wait, true); ui().setAttribute('data-tome-comes', '');
  if (lap) { addEventListener('pointerdown', press, true); ui().dataset.lap = 'comes'; }
  open(at, { sound, shut: back, left }).then(() => { if (!lap) there(); else ui().removeAttribute('data-tome-comes'); }, e => { console.error(e); back(); });
}
export const fromMenu = sound => lay('', { sound, shut: () => sound('back') });

/** He walks about, and nobody speaks to him, asks him anything or plays a scene. */
const free = game => game.mode === 'play' && !game.ui.saying && !game.ui.asking;
export function openAt(game, station = '') {
  if (!hasTheBook()) return false;
  if (game.ui.listening) game.ui.unsaid();   /* the page of what was said is put away first, and it may lie over the game or the menu */
  const sound = n => game.sound(n);
  if (game.mode === 'menu' || lies) { lay(page(station), { sound, shut: () => sound('back') }); return true; }
  if (game.mode !== 'play' && game.mode !== 'scene') return false;
  const here = station || around(game.name, game.place?.probe?.area), at = station || here !== keep.from() ? page(here) : '', was = keep.at();
  if (here) keep.come(here);
  lay(at, { sound, sit: o => game.read(o), shut: () => game.resume(), left: at && was.split('#')[0] !== at.split('#')[0] ? was : '' });
  return true;
}

/* ---------- The slips ---------- */
let offer = null;   /* takes the one that is there, or still waits, away for good */
/** Where nobody would see it, it does not come either: over a sheet or a machine that has the keys (play.css, «Toasts»). */
const clear = game => free(game) && !['data-keys', 'data-exam', 'data-full'].some(a => ui().hasAttribute(a));
/** after(seen): it is gone for good. seen: it was on the screen. */
function present(game, title, station, [keys, fingers], after) {
  offer?.();
  let drop = null, shown = 0, calm = 0, seen = false;
  const clock = setInterval(() => {
    const now = clear(game);
    calm = now ? calm + TICK : 0;
    if (!drop) { if (calm >= CALM) { seen = true; drop = slip(title, () => openAt(game, station), [`<kbd>B</kbd> ${keys}`, fingers]); } return; }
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
  whole = game;
  const fetched = setInterval(() => { if (hasTheBook()) { clearInterval(fetched); setTimeout(soon, AHEAD); } }, TICK);
  game.won = (ids, o) => { const r = won(ids, o), station = BY_ITSELF[`${game.name}/${o?.spot}`]; if (station) tellPage(game, station); return r; };
  let told = false;   /* he has seen the card, or it is on its way */
  const look = () => {
    const his = hasTheBook();
    if (button && button.hidden === his) { button.hidden = !his; ui().toggleAttribute('data-tome', his); }
    if (!his || keep.card()) told = his;
    else if (!told) { told = true; present(game, SAYS.title, '', SAYS.got, seen => { if (seen) keep.carded(); else told = false; }); }
  };
  look(); setInterval(look, TICK);
}
