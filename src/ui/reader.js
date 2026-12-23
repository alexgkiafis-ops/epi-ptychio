/* An open book on a dark desk: two pages beside each other where there is room, one where there is not. The pages come from src/courses/k25/books and are
   made with pages.js. It lies over everything, also over the notebook, and only one can be open. Style: reader.css. Whoever has a game uses books.js.

     openReader({ id, title, pages }, { sound, shut })   it opens where it was left. shut() after it has closed
     reading()   is one open?
   Keys, taken before anybody else sees them: E, D or → the next page, Q, A or ← the one before, W S or ↑ ↓ up and down, Esc closes.
   Where a page has something to write in, its letters, Enter and Backspace belong to that. A finger turns the page by pushing it aside. */
import './reader.css';
import { maths } from './maths.js';

const left = new Map(), wide = matchMedia('(min-width: 900px) and (min-height: 481px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
let box = null, book = null, tools = null, at = 0, live = [], before = null;
const $ = q => box.querySelector(q);
export const reading = () => !!book;

const span = () => wide.matches ? 2 : 1, pages = () => [...box.querySelectorAll('.page')];
/** A small arrow at the lower edge while there is more to read down there. */
const more = p => p.classList.toggle('more', p.scrollHeight - p.clientHeight - p.scrollTop > 44);
function draw(way = 0) {
  for (const l of live) l.remove();
  live = [];
  const n = span(), all = book.pages, list = all.slice(at -= at % n, at + n);
  $('.leaves').innerHTML = list.map((p, i) => `<article class="page" tabindex="-1" aria-label="${p.title}"><h2>${maths(p.title)}</h2>${p.html}<footer aria-hidden="true">${at + i + 1}</footer><i class="below" aria-hidden="true"></i></article>`).join('');
  $('.leaves').className = `leaves ${n > 1 ? 'two' : 'one'}${way && !calm.matches ? way > 0 ? ' on-next' : ' on-back' : ''}`;
  pages().forEach((el, i) => { if (list[i].live) live.push(list[i].live(el.querySelector('.live'), tools)); });
  for (const p of pages()) { p.onscroll = () => more(p); more(p); }
  const go = (b, i) => { b.disabled = i < 0 || i >= all.length; b.querySelector('span').innerHTML = b.disabled ? '' : maths(all[i].title); };
  go($('.back'), at - 1); go($('.next'), at + n);
  $('.dots').innerHTML = all.map((p, i) => `<button type="button" tabindex="-1" data-page="${i}" aria-label="${p.title}"${i >= at && i < at + n ? ' class="on"' : ''}><i></i></button>`).join('');
  left.set(book.id, at);
}
function turn(way) {
  const to = at + way * span();
  if (to < 0 || to >= book.pages.length) return;
  at = to; tools.sound('page'); draw(way); $('.page').focus({ preventScroll: true });
}
const scroll = k => { for (const p of pages()) p.scrollBy({ top: k * p.clientHeight * .6, behavior: calm.matches ? 'auto' : 'smooth' }); };
function close() {
  if (!book) return;
  for (const l of live) l.remove();
  live = []; book = null;
  box.classList.remove('on'); box.inert = true; $('.leaves').replaceChildren();
  delete document.getElementById('ui').dataset.reader;
  tools.sound('back'); if (before?.isConnected) before.focus({ preventScroll: true });
  tools.shut();
}

function build() {
  box = document.createElement('section');
  box.className = 'reader'; box.inert = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  box.innerHTML = `<header><i class="seal" aria-hidden="true"></i><h1></h1><button type="button" class="shut"><kbd aria-hidden="true">Esc</kbd><span>Πίσω</span></button></header>
    <div class="leaves"></div>
    <nav><button type="button" class="back"><kbd aria-hidden="true">Q</kbd><i aria-hidden="true">‹</i><span></span></button><div class="dots"></div><button type="button" class="next"><span></span><i aria-hidden="true">›</i><kbd aria-hidden="true">E</kbd></button></nav>`;
  document.getElementById('ui').append(box);
  /* A press does not take the focus: the next Enter would press the same letter again. */
  box.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
  box.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('shut')) close();
    else if (b.classList.contains('next')) turn(1);
    else if (b.classList.contains('back')) turn(-1);
    else if (b.dataset.page && !b.classList.contains('on')) { const to = +b.dataset.page, way = Math.sign(to - at); at = to; tools.sound('page'); draw(way); }
  });
  let from = null;
  box.addEventListener('pointerdown', e => { from = e.pointerType !== 'mouse' && e.target.closest('.page') ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null; });
  const lift = e => {
    if (!from || from.id !== e.pointerId) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    from = null;
    if (e.type === 'pointerup' && Math.abs(dx) > 56 && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx < 0 ? 1 : -1);
  };
  box.addEventListener('pointerup', lift); box.addEventListener('pointercancel', lift);
  wide.addEventListener('change', () => { if (book) draw(); });
  addEventListener('keydown', e => {
    if (!book || e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    const on = document.activeElement?.closest?.('.reader button');
    if (on && (e.code === 'Enter' || e.code === 'Space')) return;
    e.preventDefault();
    if (e.code === 'Escape') return void (e.repeat || close());
    if (e.code === 'Tab') {
      const stops = [...box.querySelectorAll('button:not([tabindex="-1"]):not(:disabled)')], i = stops.indexOf(document.activeElement);
      return void stops[i < 0 ? e.shiftKey ? stops.length - 1 : 0 : (i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
    }
    if (live.some(l => l.key(e.code))) return;
    if (['KeyE', 'KeyD', 'ArrowRight', 'PageDown'].includes(e.code)) return void (e.repeat || turn(1));
    if (['KeyQ', 'KeyA', 'ArrowLeft', 'PageUp'].includes(e.code)) return void (e.repeat || turn(-1));
    if (['KeyS', 'ArrowDown', 'Space'].includes(e.code)) scroll(1);
    else if (['KeyW', 'ArrowUp'].includes(e.code)) scroll(-1);
  }, true);
}

export function openReader(b, { sound = () => {}, shut = () => {} } = {}) {
  if (!box) build();
  if (book) return;
  book = b; tools = { sound, shut }; at = left.get(b.id) ?? 0; before = document.activeElement;
  $('h1').textContent = b.title; box.setAttribute('aria-label', b.title);
  box.inert = false; box.classList.add('on'); document.getElementById('ui').dataset.reader = '';
  sound('page'); draw(); $('.page').focus({ preventScroll: true });
}
