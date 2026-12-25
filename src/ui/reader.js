/* Grandma's manuals in the open book that the pigeon holds (folio.js): the same book as the book of the course, with other pages in it. The pages come from
   src/courses/k25/books and are made with pages.js. One follows the other, and the text flows from page to page of the book. The look of the text: reader.css. Whoever has
   a game uses books.js.

     openReader({ id, title, pages }, { sound, shut })   it opens where it was left. shut() after it has closed
   The tabs are its pages, by number. The keys are the book's (folio.js). Where a page has something to try, its letters, Enter and Backspace belong to that while it is in
   sight. */
import './reader.css';
import { openFolio } from './folio.js';
import { maths, safe } from './maths.js';

const left = new Map();   /* book → [which piece of its text was on top, how many pages after its first] */
let open = null;

export function openReader(b, { sound = () => {}, shut = () => {} } = {}) {
  if (open) return;
  let live = [];
  const pressing = e => (e.code === 'Enter' || e.code === 'Space') && !!document.activeElement?.closest?.('.folio button');
  const folio = open = openFolio({
    kind: 'reader', label: b.title, sound, tabs: b.pages.map((p, i) => ({ id: `${i}`, label: `${i + 1}`, name: safe(p.title) })),
    key: e => !pressing(e) && live.some(l => folio.sees(l.el) && l.key(e.code)),
    tab: id => folio.go(pages[id], 'auto'),
    turned() {
      const at = pages.findLast(p => folio.pageOf(p) < folio.page + folio.span) ?? pages[0], i = pages.indexOf(at), top = folio.top();
      folio.head(maths(b.title), maths(b.pages[i].title)); folio.tab(`${i}`); folio.read((folio.page + folio.span) / Math.max(folio.span, folio.pages));
      if (top) left.set(b.id, [folio.blocks().indexOf(top.el), top.plus]);
    },
    shut() { for (const l of live) l.remove(); live = []; open = null; sound('back'); shut(); }
  });
  folio.flow.innerHTML = b.pages.map(p => `<article class="page" aria-label="${safe(p.title)}"><h2>${maths(p.title)}</h2>${p.html}</article>`).join('');
  const pages = [...folio.flow.children], [block, plus] = left.get(b.id) ?? [0, 0];
  folio.blocks = () => pages.flatMap(p => [...p.children]);
  live = b.pages.flatMap((p, i) => { const el = pages[i].querySelector('.live'); return p.live ? [{ el, ...p.live(el, { sound, shut }) }] : []; });
  folio.go({ el: folio.blocks()[block] ?? pages[0], plus });
}
