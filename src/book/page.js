/* The book on its own address, as a page that scrolls, only for us while we work: the contents, one chapter at a time, the glossary, and the way between them. In the game
   the same chapters lie on the leaves of the open book that the pigeon holds (held.js).

     mount(root) → { go(at), at() → 'dfa-design#memory', remove() }
       root      the body. The address of the browser says where one is, /vivlio/dfa-design/#memory, and what is already written in the page (tools/book/vite.mjs) stays
       at        'dfa-design#memory', 'dfa-design', 'lexiko#automato', 'ola' (everything, for paper), '' for the contents

   Keys: ← → the chapter before and after, / looks for a word, Esc shuts that again. A finger pushes the chapter aside. What is read, solved and written: keep.js.
   A section counts as read when its end was on the screen and somebody stayed as long as it takes to read it fast. */
import { CHAPTERS, fetchSoon, load, words } from './library.js';
import { keep, parse, theme } from './keep.js';
import { alive, BOX, by, dress, finder, leads, listed, solutions, state } from './reading.js';
import { chapterOf, contents, heading, lexicon, nameOf, running, thumb } from './shell.js';
import { maths } from '../ui/maths.js';

const OTHER = { lexiko: 'Λεξικό', ola: 'Όλο το βιβλίο' };   /* what is no chapter and still has a page: the glossary, and everything at once for paper */
const HASTE = 9, IDLE = 60, SOON = 700;   /* words that nobody reads faster in a second. Seconds without a move after which nobody sits there. ms before the place is written down */

export function mount(root) {
  const offs = [], $ = q => root.querySelector(q), $$ = q => [...root.querySelectorAll(q)];
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  const top = () => scrollY, tall = () => innerHeight, whole = () => document.documentElement.scrollHeight;
  const to = (y, smooth) => scrollTo({ top: y, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
  const home = (/^(.*\/vivlio)(\/|$)/.exec(location.pathname)?.[1] ?? location.pathname.replace(/\/$/, '')) + '/';
  let here = { id: null, at: '' }, turn = 0, live = null, gone = false, box = null;

  /* ---------- Where one is ---------- */
  const address = ({ id, at }) => home + (id ? `${id}/` : '') + (at ? `#${at}` : ''), title = id => id ? OTHER[id] ?? CHAPTERS[by(id)]?.title : null;
  const now = () => { const rest = decodeURIComponent(location.pathname).slice(home.length).replace(/\/.*$|index\.html$/g, ''), a = location.hash.slice(1); if (rest) return { id: rest, at: decodeURIComponent(a) }; const to = parse(a); return by(to.id) >= 0 || to.id in OTHER ? to : { id: '', at: to.id }; };

  function write(main, { id, part = '', chapter = '', under = '' }) {
    live?.remove(); live = null;
    const old = $('.running');
    if (!old) root.innerHTML = running({ up: id ? '../' : '', part, chapter });
    else { old.nextElementSibling && [...root.children].forEach(e => { if (e !== old && e.tagName !== 'SCRIPT') e.remove(); }); label(part, chapter); }
    $('.running').insertAdjacentHTML('afterend', main + under);
  }
  function label(part, chapter, section = '') { const w = $('.where'); w.innerHTML = `${part ? `<span class="in-part">${maths(part)}</span>` : ''}<span class="in-chapter">${chapter ? maths(chapter) : 'Το βιβλίο'}</span><span class="in-section"${section ? '' : ' hidden'}>${heading(section)}</span>`; }

  /** Goes to a place. y: how far down, for whoever comes back. */
  async function go(target, { push = true, y = null, first = false } = {}) {
    const want = typeof target === 'string' ? parse(target) : target, mine = ++turn, same = want.id === here.id && !first;
    if (want.id && !(want.id in OTHER) && by(want.id) < 0) { want.at = want.id; want.id = ''; }   /* not written yet, or never heard of: the contents, at its line */
    if (!first && push) { history.replaceState({ y: top() }, ''); history.pushState({}, '', address(want)); }
    if (same) { here.at = want.at; if (y !== null) to(y); else show(want.at, true); return; }
    const c = CHAPTERS[by(want.id)], stands = first && $('.running') && ($('.chapter')?.dataset.id ?? ($('.lexicon') ? 'lexiko' : $('.contents') && !$('.wait') ? '' : null)) === want.id;
    if (!first) measure();
    let slow = 0;
    try {
      const got = want.id === 'lexiko' ? await waited(words()) : want.id === 'ola' ? await waited(Promise.all(CHAPTERS.map(c => load(c.id)))) : want.id ? await waited(load(want.id)) : null;
      if (mine !== turn || gone) return;
      const i = by(want.id);
      if (!want.id) write(contents(CHAPTERS, state()), { id: '' });
      else if (want.id === 'lexiko') { if (!stands) write(lexicon(got, CHAPTERS), { id: 'lexiko', chapter: OTHER.lexiko }); }
      else if (want.id === 'ola') write(`<div class="whole-book">${got.map(c => c.html).join('')}</div>`, { id: 'ola', chapter: OTHER.ola });
      else if (!stands) write(chapterOf(got, CHAPTERS[i - 1], CHAPTERS[i + 1]), { id: c.id, part: c.part, chapter: nameOf(c), under: thumb(CHAPTERS[i - 1], CHAPTERS[i + 1]) });
      here = { ...want };
      document.title = want.id ? `${title(want.id)} · Το βιβλίο της Κ25` : 'Το βιβλίο της Κ25 · Θεωρία Υπολογισμού'; if (first) history.replaceState(history.state ?? {}, '', address(want));
      if (c) { dress(root, c); live = await alive($('.chapter'), c.id, got.pieces, { still: () => mine === turn && !gone }); if (mine !== turn || gone) return; setTimeout(() => { if (!gone) fetchSoon(CHAPTERS[i + 1]?.id); }, 1500); }
      if (want.id === 'ola') solutions(root);
      if (y !== null) to(y); else if (want.at) show(want.at); else if (!first) to(0);
      if (!first) ($('main') ?? $('.chapter') ?? $('.whole-book'))?.setAttribute('tabindex', '-1');
      where();
    } catch (e) {
      if (mine !== turn || gone) return;
      console.error(e);
      write(`<main class="contents"><p class="wait">Το κεφάλαιο δεν ήρθε. Μάλλον φταίει το δίκτυο.</p><p><button class="go" type="button" data-again>Ξαναδοκίμασε</button></p></main>`, { id: want.id }); here = { id: null, at: '', want };
    } finally { clearTimeout(slow); root.removeAttribute('data-waiting'); }
    function waited(p) { slow = setTimeout(() => { if (mine === turn) root.setAttribute('data-waiting', ''); }, 350); return p; }
  }
  /** The place with this name comes to the top of the page. */
  function show(at, smooth = false) {
    const el = at && root.querySelector(`[id="${CSS.escape(at)}"]`);
    if (!el) return void to(0, smooth);
    for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    const head = $('.running')?.offsetHeight ?? 0, y = el.getBoundingClientRect().top + top() - head - 14;
    to(y, smooth && Math.abs(y - top()) < 3 * tall());
    if (!el.matches('section[id]:has(>h2)')) { el.classList.remove('shown-now'); void el.offsetWidth; el.classList.add('shown-now'); }
  }

  /* ---------- Reading ---------- */
  let current = null, waiting = false, spent = new Map(), moved = Date.now(), later = 0;
  function where() {
    waiting = false;
    if (gone) return;
    const y = top(), room = whole() - tall(), c = CHAPTERS[by(here.id)], secs = c ? $$('.chapter>section[id]') : [], line = tall() * .35;
    $('.read-line')?.style.setProperty('--read', c ? Math.min(1, Math.max(0, y / (room || 1))).toFixed(3) : 0);
    if (!c) return;
    let sec = null; for (const s of secs) if (s.getBoundingClientRect().top < line) sec = s;
    if (sec !== current) {
      current = sec; const s = c.sections.find(s => s.id === sec?.id), t = $('.in-section');
      if (t) { t.innerHTML = s ? heading(s.title) : ''; t.hidden = !s; }
      for (const a of $$('.sections a')) if (a.dataset.at === sec?.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    }
    clearTimeout(later); later = setTimeout(() => { keep.stand(sec ? `${c.id}#${sec.id}` : c.id); if (here.id === c.id) history.replaceState({ y: top() }, '', address({ id: c.id, at: sec?.id ?? '' })); here.at = sec?.id ?? ''; }, SOON);
  }
  /** Once a second: whoever sits here is reading. */
  function measure() {
    if (!current || document.hidden || Date.now() - moved > IDLE * 1000) return;
    const id = here.id, k = `${id}#${current.id}`, s = (spent.get(k) ?? 0) + 1, edge = tall(); spent.set(k, s);
    current.words ??= (current.innerText.match(/\S+/g) ?? []).length;
    if (current.getBoundingClientRect().bottom < edge + 60) current.over = true;
    if (current.over && s >= Math.min(90, current.words / HASTE) && keep.seen(id, current.id)) $$('.sections a').find(a => a.dataset.at === current.id)?.classList.add('read');
  }
  const clock = setInterval(measure, 1000); offs.push(() => clearInterval(clock));
  let was = 0;
  on(window, 'scroll', () => { moved = Date.now(); const y = top(); if (tall() < 480) $('.thumb')?.classList.toggle('away', y > was && y > 80); was = y; if (!waiting) { waiting = true; requestAnimationFrame(where); } }, { passive: true });
  on(window, 'resize', where);

  /* ---------- Looking for a word ---------- */
  let found = [];
  async function find() {
    if (box) return void box.querySelector('input').focus();
    box = document.createElement('div'); box.className = 'search'; box.setAttribute('role', 'search');
    box.innerHTML = BOX;
    $('.running').after(box); const input = box.querySelector('input'), list = box.querySelector('ol'); input.focus();
    const look = await finder(), show = () => { found = look(input.value); list.innerHTML = listed(found, input.value.trim()); };
    input.oninput = show; show();
  }
  const unfind = () => { if (!box) return false; box.remove(); box = null; $('.find')?.focus({ preventScroll: true }); return true; };

  /* ---------- Fingers, mouse and keys ---------- */
  on(root, 'click', e => {
    moved = Date.now();
    const b = e.target.closest('button'), a = e.target.closest('a');
    if (b?.classList.contains('find')) return void (unfind() || find());
    if (b?.classList.contains('theme')) { const set = document.documentElement.dataset, dark = set.theme ? set.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches, next = dark ? 'light' : 'dark'; set.theme = next; theme(next); return; }
    if (b && 'shut' in b.dataset) return void unfind();
    if (b && 'again' in b.dataset) return void go(here.want ?? '', { push: false });
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    if (a.dataset.found) { e.preventDefault(); const x = found[a.dataset.found]; unfind(); return void go(x.go); }
    if ('go' in a.dataset) { e.preventDefault(); return void go(a.dataset.go); }
    const to = leads(a, here.id);
    if (to) { e.preventDefault(); go(to); }
  });
  const beside = way => { const i = by(here.id); return i < 0 ? null : CHAPTERS[i + way]; }, step = way => { const c = beside(way); if (c) go(c.id); return !!c; };
  const writes = el => !!el?.closest?.('input, textarea, select, [contenteditable]');
  function key(e) {
    moved = Date.now();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { if (unfind() || live?.key?.(e)) e.preventDefault(); return; }
    if (box?.contains(document.activeElement)) { if (e.key === 'Enter' && found[0] && document.activeElement.matches('input')) { e.preventDefault(); const x = found[0]; unfind(); go(x.go); } return; }
    if (writes(document.activeElement)) return;
    if (live?.key?.(e)) return void e.preventDefault();
    if (e.key === '/') { e.preventDefault(); find(); } else if (e.key === 'ArrowRight' && !e.repeat) { if (step(1)) e.preventDefault(); } else if (e.key === 'ArrowLeft' && !e.repeat) { if (step(-1)) e.preventDefault(); }
  }
  on(window, 'keydown', key, true);
  let from = null;
  const slides = el => { for (let p = el; p && p !== root; p = p.parentElement) if (p.scrollWidth > p.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(p).overflowX)) return true; return false; };
  on(root, 'pointerdown', e => { from = e.pointerType === 'touch' && !e.target.closest('button, input, textarea, label, summary, .machine, .run, .answer') && !slides(e.target) ? { x: e.clientX, y: e.clientY, id: e.pointerId, t: Date.now() } : null; });
  on(root, 'pointerup', e => { if (!from || from.id !== e.pointerId) return; const dx = e.clientX - from.x, dy = e.clientY - from.y, quick = Date.now() - from.t < 600; from = null; if (quick && Math.abs(dx) > 90 && Math.abs(dx) > 3 * Math.abs(dy)) step(dx < 0 ? 1 : -1); });
  on(root, 'pointercancel', () => { from = null; });

  /* ---------- On paper ---------- */
  on(window, 'beforeprint', () => solutions(root));

  /* ---------- Begin ---------- */
  /* The address changes while one turns the pages, and with it what «../favicon.svg» would mean. */
  for (const l of document.querySelectorAll('link[rel=icon]')) l.setAttribute('href', l.href);
  history.scrollRestoration = 'manual'; on(window, 'popstate', e => go(now(), { push: false, y: e.state?.y ?? null })); on(window, 'hashchange', () => { const n = now(); if (n.id !== here.id || n.at !== here.at) go(n, { push: false }); });
  offs.push(keep.on(why => { if (why === 'tab' || why === 'merge' || why === 'reset') { const c = CHAPTERS[by(here.id)]; if (c) dress(root, c); else if (here.id === '') go('', { push: false, y: top(), first: true }); } }));
  go(now(), { first: true, push: false, y: history.state?.y ? history.state.y : null });
  return {
    go: at => go(at), at: () => `${here.id ?? ''}${here.at ? `#${here.at}` : ''}`,
    remove() { gone = true; turn++; clearTimeout(later); live?.remove(); live = null; for (const off of offs) off(); root.replaceChildren(); }
  };
}
