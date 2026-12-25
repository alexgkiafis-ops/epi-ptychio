/* The books of the world as things one picks up (docs/places/coast.md, 7). For whoever builds a place:

     import { collectBook, hasBook, openBook } from '../../../ui/books.js';
     { id: 'book-words', x, z, w, d, reach, verb: 'Πάρε', title: 'Βιβλίο', when: () => !hasBook(game, 'words'), do: () => collectBook(game, 'words') }

     collectBook(game, id) → true the first time   it goes into the notebook, on its sheet «Βιβλία», with a sound, and a slip on the
                  screen says so and offers to open it at once: key B, or a press on the slip. The slip goes by itself
     openBook(game, id)     opens it on the spot: the game stands still behind it, and Esc, B or «Κλείσε» goes straight back to the game
     slip(title, open, says) → away()   the slip itself, for whoever has something else to open: the book of the course (src/book/ingame.js). title: HTML. says: the line under it,
                            [with keys, under a finger]. away() takes it back, if it is still there
     hasBook(game, id)      is it on the shelf? For whether it still lies there, and for grandma's own shelf
   The ids are in src/courses/k25/books/list.js: 'words' (the telegraph office), 'automaton' (the booth of the turnstile).
   What is remembered is game.shared.books: { words: 1 }, 2 once it has been opened.

   For the notebook (book.js), which has no place around it:
     shelf() → [{ id, title, about, fresh }]   what has been found, in the order of the list. Nothing here says how many there are
     read(id, { sound, shut })                 opens the reader (reader.js, fetched the first time) and remembers that it was opened */
import { save } from '../game/save.js';
import { BOOKS } from '../courses/k25/books/list.js';
import { pixels } from './keys.js';

const ALL = 17, STAY = 9000;   /* how many books the finished course has (docs/adventure.md). ms: how long the slip stays */
const mem = () => save.course('k25').places['k25/land']?.books ?? {};   /* the same object as game.shared.books */
const PIC = pixels(['.kkkkkkkk', 'krrrrrrrk', 'krryyyrrk', 'krryryrrk', 'krryyyrrk', 'krrrrrrrk', 'kkkkkkkkk', 'kccccccck', '.kkkkkkkk'], { k: '#1c1208', r: '#c8322a', y: '#e0a82e', c: '#fff2cf' });

export const hasBook = (game, id) => !!game.shared.books?.[id];
export const shelf = () => Object.entries(BOOKS).filter(([id]) => mem()[id]).map(([id, b]) => ({ id, title: b.title, about: b.about, fresh: mem()[id] === 1 }));

export async function read(id, { sound = () => {}, shut = () => {} } = {}) {
  const [{ openReader }, { PAGES }] = await Promise.all([import('./reader.js'), BOOKS[id].load()]);
  const books = mem();
  if (books[id] === 1) { books[id] = 2; save.keep(); }
  openReader({ id, title: BOOKS[id].title, pages: PAGES }, { sound, shut });
}

export function openBook(game, id) {
  away?.();
  game.pause();
  return read(id, { sound: n => game.sound(n), shut: () => game.resume() }).catch(e => { console.error(e); game.resume(); });
}

/* The slip of the one that was just picked up. One at a time. */
let away = null;
export function collectBook(game, id) {
  if (hasBook(game, id)) return false;
  (game.shared.books ??= {})[id] = 1; game.keep(); game.sound('book');
  BOOKS[id].load();   /* so that B opens it without a wait */
  if (Object.keys(BOOKS).length >= ALL && Object.keys(BOOKS).every(b => hasBook(game, b))) game.award('manuals');
  slip(BOOKS[id].title, () => openBook(game, id));
  return true;
}
export function slip(title, open, says = ['<kbd>B</kbd> Άνοιξέ το. Αλλιώς θα το βρεις στο μενού, στα «Βιβλία».', 'Άγγιξέ το για να ανοίξει. Αλλιώς θα το βρεις στο μενού, στα «Βιβλία».']) {
  away?.();
  const root = document.getElementById('ui'), box = document.createElement('button');
  box.className = 'book-slip'; box.type = 'button'; box.tabIndex = -1;
  box.innerHTML = `<i>${PIC}</i><span><b>${title}</b><small>${says[root.dataset.hands === 'touch' ? 1 : 0]}</small></span>`;
  const playing = () => root.dataset.screen === 'play' && !root.hasAttribute('data-asking');
  const key = e => { if (e.code !== 'KeyB' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !playing()) return; e.preventDefault(); e.stopImmediatePropagation(); open(); };
  const timer = setTimeout(() => away?.(), STAY);
  const mine = away = () => { away = null; clearTimeout(timer); removeEventListener('keydown', key, true); box.classList.add('out'); setTimeout(() => box.remove(), 220); };
  addEventListener('keydown', key, true);
  box.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); };
  box.onpointerup = e => { e.stopPropagation(); open(); };   /* no click ever comes from a finger here (ui.js, the touchstart of the .hud) */
  (root.querySelector('.toasts') ?? root).prepend(box);
  return () => { if (away === mine) mine(); };
}
