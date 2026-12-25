/* The book inside the game: it lies over the picture, and one press goes back. Nothing of it is downloaded before it is opened the first time.

     open(at, { sound, shut }) → Promise     at: 'dfa-design', 'dfa-design#memory', '' for where one was last (or the contents, the first time). sound(name): the sounds of the
                                             game, 'page' and 'back' are used. shut(): called after it has closed. Whoever opens it holds the game still meanwhile
     close()        opened()      soon()     soon: only the download, so that it opens at once later on

   While it is open every key belongs to it: they are taken before the game sees them. Esc closes. */
let sheet = null, before = null;
export const opened = () => !!sheet;
export const soon = () => { import('./page.js').catch(() => {}); };

export async function open(at = '', { sound = () => {}, shut = () => {} } = {}) {
  if (sheet) return sheet.go(at);
  before = document.activeElement;
  const desk = document.createElement('div'), paper = document.createElement('div');
  desk.className = 'vivlio-desk'; paper.className = 'vivlio in-game'; desk.append(paper);
  desk.tabIndex = -1; desk.setAttribute('role', 'dialog'); desk.setAttribute('aria-modal', 'true'); desk.setAttribute('aria-label', 'Το βιβλίο της Κ25');
  const mine = sheet = { go: () => {}, remove() { desk.remove(); }, shut };
  try {
    const { mount } = await import('./page.js');
    if (sheet !== mine) return;
    (document.getElementById('ui') ?? document.body).append(desk);
    Object.assign(mine, mount(paper, { mode: 'game', at, sound, shut: close, scroller: desk })); const { remove } = mine; mine.remove = () => { remove(); desk.remove(); };
    sound('page'); desk.focus({ preventScroll: true });
  } catch (e) { sheet = null; desk.remove(); shut(); throw e; }
}
export function close() {
  if (!sheet) return;
  const { remove, shut } = sheet; sheet = null;
  remove(); if (before?.isConnected) before.focus?.({ preventScroll: true });
  shut();
}
