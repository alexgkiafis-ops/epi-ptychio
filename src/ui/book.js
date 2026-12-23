/* The notebook: three papers on a dark desk, «Το σκονάκι» (what you have understood, written as you would write it yourself),
   «Βιβλία» (the ones you have picked up in the world: books.js, and reader.js opens them over the notebook) and «Πρόοδος» (what the Γραμματεία would print about you). The papers themselves are made in sheet.js; this file puts
   them on the page and makes keys, mouse and fingers work. It is built the first time it is opened. Style: book.css.

   createBook(root, { sound, shut }) → { open(model, tab), close(), reading, tab }
     tab: 'notes', 'books' or 'progress'. Without one it opens where it was. shut(): the player asked to close it.
   Keys while it is open, taken before the game sees them: Esc or Backspace closes, Q and E turn to the paper before and after,
   A D or the arrows change area, or go from book to book, and Enter opens one, W S or the arrows scroll. Tab walks through the buttons, and through what opens with a press
   («και άλλα …», a <summary>), and stays inside. */
import { read, shelf } from './books.js';
import { books, first, notes, progress } from './sheet.js';

const TABS = [['notes', 'Σκονάκι'], ['books', 'Βιβλία'], ['progress', 'Πρόοδος']];

export function createBook(root, { sound, shut }) {
  let box = null, desk = null, model = null, tab = 'notes', area = null, reading = false, before = null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const draw = () => {
    desk.innerHTML = tab === 'notes' ? notes(model, area) : tab === 'books' ? books(shelf()) : progress(model);
    desk.scrollTop = 0;
    desk.setAttribute('aria-label', TABS.find(t => t[0] === tab)[1]);
    for (const b of box.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', b.dataset.tab === tab);
    box.dataset.tab = tab; box.querySelector('.how u').textContent = tab === 'books' ? 'βιβλίο' : 'ενότητα';
  };
  const turn = to => { if (to === tab) return; tab = to; sound('click'); draw(); };
  const next = way => turn(TABS[Math.max(0, Math.min(TABS.length - 1, TABS.findIndex(t => t[0] === tab) + way))][0]);
  const open = id => read(id, { sound, shut() { if (!reading) return; draw(); desk.querySelector(`[data-read="${id}"]`)?.focus({ preventScroll: true }); } }).catch(console.error);
  const flip = step => {
    if (tab === 'books') {
      const all = [...desk.querySelectorAll('[data-read]')], i = all.indexOf(document.activeElement);
      if (all.length) { all[i < 0 ? step > 0 ? 0 : all.length - 1 : (i + step + all.length) % all.length].focus(); sound('hover'); }
      return;
    }
    const n = model?.notes?.length ?? 0;
    if (tab !== 'notes' || n < 2) return;
    area = ((area + step) % n + n) % n; sound('click'); draw();
  };
  const scroll = k => desk.scrollBy({ top: k * desk.clientHeight * .6, behavior: calm.matches ? 'auto' : 'smooth' });

  function build() {
    box = document.createElement('section');
    box.className = 'book'; box.inert = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Το σκονάκι, τα βιβλία και η πρόοδος');
    box.innerHTML = `<header>
        <div class="tabs" role="tablist">${TABS.map(([id, name], i) => `<button role="tab" data-tab="${id}">${i === 1 ? '' : `<kbd aria-hidden="true">${i ? 'E' : 'Q'}</kbd>`}<span>${name}</span></button>`).join('')}</div>
        <p class="how" aria-hidden="true"><span><kbd>A</kbd><kbd>D</kbd> <u></u></span><span><kbd>W</kbd><kbd>S</kbd> πάνω, κάτω</span></p>
        <button class="shut"><kbd aria-hidden="true">Esc</kbd><span>Πίσω</span></button>
      </header>
      <div class="desk" role="tabpanel" tabindex="-1"></div>`;
    desk = box.querySelector('.desk');
    root.append(box);
    box.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (e.target.closest('summary')) sound('click');
      if (!b) return;
      if (b.dataset.tab) turn(b.dataset.tab);
      else if (b.dataset.read) open(b.dataset.read);
      else if (b.dataset.area) { area = +b.dataset.area; sound('click'); draw(); desk.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); }
      else if (b.classList.contains('shut')) shut();
    });
    box.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && e.target.closest('button, summary') && !e.relatedTarget?.closest?.('button, summary')) sound('hover'); });
    /* Before the game's own keys: Esc must close the paper, not the whole menu, and W must not be anything else. */
    addEventListener('keydown', e => {
      if (!reading || root.dataset.reader !== undefined || e.ctrlKey || e.metaKey || e.altKey) return;
      const take = then => { e.preventDefault(); e.stopImmediatePropagation(); then(); };
      if (e.code === 'Escape' || e.code === 'Backspace') take(shut);
      else if (e.code === 'KeyQ' || e.code === 'KeyE') take(() => next(e.code === 'KeyQ' ? -1 : 1));
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') take(() => flip(-1));
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') take(() => flip(1));
      else if (e.code === 'ArrowUp' || e.code === 'KeyW') take(() => scroll(-1));
      else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'Space' && !e.target.closest?.('button, summary')) take(() => scroll(1));
      else if (e.code === 'Tab') {
        const stops = [...box.querySelectorAll('button, summary')], i = stops.indexOf(document.activeElement), to = i + (e.shiftKey ? -1 : 1);
        take(() => stops[(to + stops.length) % stops.length].focus());
      } else if (e.code === 'KeyP') take(() => {});   /* P would start the game again behind the paper */
    }, true);
  }

  return {
    open(m, t) {
      if (!box) build();
      model = m;
      tab = TABS.some(x => x[0] === t) ? t : tab;
      /* It opens on whatever is new, and after that it stays where you left it. */
      if (!reading) { const fresh = first(model); area = fresh >= 0 ? fresh : area ?? 0; }
      draw();
      if (reading) return;
      reading = true; before = document.activeElement;
      box.inert = false; box.classList.add('on'); root.dataset.book = '';
      desk.focus({ preventScroll: true });
    },
    close() {
      if (!reading) return;
      reading = false;
      box.inert = true; box.classList.remove('on'); delete root.dataset.book;
      if (before?.isConnected) before.focus({ preventScroll: true });
      before = null;
    },
    get reading() { return reading; },
    get tab() { return tab; }
  };
}
