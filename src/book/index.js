/* The book of the course inside the game: the pigeon takes it out and holds it open over the world, and one press puts it away. Nothing of it is downloaded before it is
   opened the first time, unless soon() was called.

     open(at, { sound, shut, left }) → Promise     at: 'dfa-design', 'dfa-design#memory', '' for the very page where he was last (or the contents, the first time). sound(name): the
                                             sounds of the game: page, tick, stamp, back, wrong. shut(): called after it has closed. left: where he had been reading, if at is another
                                             chapter (held.js). Whoever opens it holds the game still meanwhile. The promise is kept when the book is in his wings, and broken
                                             when it could not be downloaded: then nothing is there, and shut() has been called
     close()        opened()      soon()     soon: only the download, so that it opens at once later on

   While it is open every key belongs to it (src/ui/folio.js): they are taken before the game sees them. Esc and B close. */
import { fence } from './fence.js';

let book = null;
export const opened = () => !!book;
/* The look comes along, and the fence round it (fence.js): it is never shown without them. On its own address the page itself asks for its look (vivlio/index.html). */
const bring = () => Promise.all([import('./held.js'), import('./looks.js')]).then(([held]) => held);
export const soon = () => { bring().catch(() => {}); };

export async function open(at = '', { sound = () => {}, shut = () => {}, left = '' } = {}) {
  if (book) return book.go(at);
  const mine = book = { go: () => {}, close() { book = null; shut(); } };
  try {
    const { hold } = await bring();
    if (book !== mine) return;
    fence();
    Object.assign(mine, hold({ at, left, sound, shut() { if (book === mine) book = null; shut(); } }));
  } catch (e) { if (book === mine) { book = null; shut(); } throw e; }
}
export const close = () => book?.close();
