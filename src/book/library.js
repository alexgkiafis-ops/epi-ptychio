/* The chapters as they reach the page. They were made while the site was built (tools/book/vite.mjs): the list is small and comes with the page, a chapter comes when it is opened.
     CHAPTERS   [{ id, number, part, title, short, about, minutes, sections: [{ id, no, title }…], problems: [{ id, kind, level, title, n }…], lived: 'skills' }…] in order
     PLAN       [{ number, id, part, title }…] of the chapters that are not written yet
     load(id) → Promise of { html, pieces, … } as render() of render.js gives it, or null when there is none of that name. Asked for once
     forget()   the pages that were made are given back to the computer: the game calls it when the book is shut (page.js)
     fetchSoon(id)   only the download          words() → Promise of { terms, signs }: the glossary */
import { CHAPTERS, PLAN } from 'virtual:book';
export { CHAPTERS, PLAN };

const files = import.meta.glob('../courses/k25/book/[0-9]*.md', { import: 'default' }), here = new Map();
const file = id => Object.keys(files).find(f => f.replace(/^.*\/\d+-|\.md$/g, '') === id);
export function load(id) {
  const f = file(id);
  if (!f) return Promise.resolve(null);
  if (!here.has(id)) here.set(id, files[f]().catch(e => { here.delete(id); throw e; }));
  return here.get(id);
}
export const fetchSoon = id => { if (id && !here.has(id)) load(id).catch(() => {}); };
export const forget = () => here.clear();
export const words = () => import('virtual:book-words').then(m => m.WORDS);
