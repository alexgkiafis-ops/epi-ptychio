/* The book inside the game: it lies over the picture, and one press goes back. Nothing of it is downloaded before it is opened the first time.

     open(at, { sound, shut, left }) → Promise     at: 'dfa-design', 'dfa-design#memory', '' for where one was last (or the contents, the first time). sound(name): the sounds of the
                                             game: page, tick, stamp, back, wrong. shut(): called after it has closed. left: where he had been reading, if at is another chapter (page.js). Whoever opens it holds the game still meanwhile. The promise is
                                             kept when the sheet lies there, and broken when it could not be downloaded: then nothing lies there, and shut() has been called
     close()        opened()      soon()     soon: only the download, so that it opens at once later on

   While it is open every key belongs to it: they are taken before the game sees them. Esc closes. */
import { keep } from './keep.js';

let sheet = null, before = null;
const line = new Map();   /* chapter → how far down it stood when he shut it: the same line is there again, until the page of the game is loaded anew */
export const opened = () => !!sheet;
/* The look comes along: on its own address the page itself asks for it (vivlio/index.html). */
const bring = () => Promise.all([import('./page.js'), import('./book.css').then(() => import('./basic.css'))]).then(([page]) => page);
export const soon = () => { bring().catch(() => {}); };

export async function open(at = '', { sound = () => {}, shut = () => {}, left = '' } = {}) {
  if (sheet) return sheet.go(at);
  before = document.activeElement;
  const desk = document.createElement('div'), paper = document.createElement('div');
  desk.className = 'vivlio-desk'; paper.className = 'vivlio in-game'; desk.append(paper);
  desk.tabIndex = -1; desk.setAttribute('role', 'dialog'); desk.setAttribute('aria-modal', 'true'); desk.setAttribute('aria-label', 'Το βιβλίο της Κ25');
  const mine = sheet = { go: () => {}, remove() { desk.remove(); }, shut };
  try {
    const { mount } = await bring();
    if (sheet !== mine) return;
    (document.getElementById('ui') ?? document.body).append(desk);
    Object.assign(mine, mount(paper, { mode: 'game', at, left, y: at ? null : line.get(keep.at().split('#')[0]) ?? null, sound, shut: close, scroller: desk })); const { remove } = mine; mine.remove = () => { remove(); desk.remove(); };
    sound('page'); desk.focus({ preventScroll: true });
  } catch (e) { sheet = null; desk.remove(); shut(); throw e; }
}
export function close() {
  if (!sheet) return;
  const { remove, shut, at, top } = sheet; sheet = null;
  if (at && top) line.set(at().split('#')[0], top());
  remove(); if (before?.isConnected) before.focus?.({ preventScroll: true });
  shut();
}
