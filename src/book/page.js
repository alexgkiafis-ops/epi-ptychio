/* The page of the book: the contents, one chapter at a time, the glossary, and the way between them. The same on its own address and laid over the picture of the game.

     mount(root, { mode, at, left, sound, shut, scroller }) → { go(at), at() → 'dfa-design#memory', remove() }
       mode      'page': root is the body and the address of the browser says where one is, /vivlio/dfa-design/#memory. What is already written in it (tools/book/vite.mjs) stays
                 'game': root is the sheet on the desk (index.js), the address does not change, and Esc or «Πίσω στο παιχνίδι» calls shut()
       at        'dfa-design#memory', 'dfa-design', 'lexiko#automato', 'ola' (everything, for paper), '' for the contents. In the game '' is where one was last
       left      'proofs#cases': where he had been reading, when the game opens another chapter for him. A line on top leads back there
       scroller  what scrolls: the window if not told

   Keys: ← → the chapter before and after, / looks for a word, Esc shuts that again (and in the game the book). A finger pushes the chapter aside. What is read, solved and written: keep.js.
   A section counts as read when its end was on the screen and somebody stayed as long as it takes to read it fast. */
import { CHAPTERS, fetchSoon, forget, load, PLAN, words } from './library.js';
import { keep, theme } from './keep.js';
import { lived, mine } from './lived.js';
import { slug } from './names.js';
import { chapterOf, contents, heading, lexicon, nameOf, running, thumb } from './shell.js';
import { maths, safe } from '../ui/maths.js';

const HASTE = 9, IDLE = 60, SOON = 700;   /* words that nobody reads faster in a second. Seconds without a move after which nobody sits there. ms before the place is written down */
const OTHER = { lexiko: 'Λεξικό', ola: 'Όλο το βιβλίο' };
const by = id => CHAPTERS.findIndex(c => c.id === id), parse = text => { const [id = '', at = ''] = String(text ?? '').replace(/^#/, '').split(/[#/]/); return { id, at: decodeURIComponent(at) }; };

export function mount(root, { mode = 'page', at = '', left = '', y = null, sound = () => {}, shut = () => {}, scroller = null } = {}) {
  const game = mode === 'game', offs = [], $ = q => root.querySelector(q), $$ = q => [...root.querySelectorAll(q)], screen = scroller ?? window;
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  const top = () => scroller ? scroller.scrollTop : scrollY, tall = () => scroller ? scroller.clientHeight : innerHeight, whole = () => scroller ? scroller.scrollHeight : document.documentElement.scrollHeight;
  const to = (y, smooth) => screen.scrollTo({ top: y, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
  const home = game ? '' : (/^(.*\/vivlio)(\/|$)/.exec(location.pathname)?.[1] ?? location.pathname.replace(/\/$/, '')) + '/';
  let here = { id: null, at: '' }, turn = 0, live = null, gone = false, box = null;

  /* ---------- Where one is ---------- */
  const address = ({ id, at }) => home + (id ? `${id}/` : '') + (at ? `#${at}` : ''), title = id => id ? OTHER[id] ?? CHAPTERS[by(id)]?.title : null;
  const now = () => { const rest = decodeURIComponent(location.pathname).slice(home.length).replace(/\/.*$|index\.html$/g, ''), a = location.hash.slice(1); if (rest) return { id: rest, at: decodeURIComponent(a) }; const to = parse(a); return by(to.id) >= 0 || to.id in OTHER ? to : { id: '', at: to.id }; };

  function write(main, { id, part = '', chapter = '', under = '' }) {
    live?.remove(); live = null;
    const old = $('.running');
    if (!old) root.innerHTML = running({ mode, up: id ? '../' : '', part, chapter });
    else { old.nextElementSibling && [...root.children].forEach(e => { if (e !== old && e.tagName !== 'SCRIPT') e.remove(); }); label(part, chapter); }
    $('.running').insertAdjacentHTML('afterend', main + under);
  }
  function label(part, chapter, section = '') { const w = $('.where'); w.innerHTML = `${part ? `<span class="in-part">${maths(part)}</span>` : ''}<span class="in-chapter">${chapter ? maths(chapter) : 'Το βιβλίο'}</span><span class="in-section"${section ? '' : ' hidden'}>${heading(section)}</span>`; }

  /** Goes to a place. y: how far down, for whoever comes back. */
  async function go(target, { push = true, y = null, first = false } = {}) {
    const want = typeof target === 'string' ? parse(target) : target, mine = ++turn, same = want.id === here.id && !first;
    if (want.id && !(want.id in OTHER) && by(want.id) < 0) { want.at = want.id; want.id = ''; }   /* not written yet, or never heard of: the contents, at its line */
    if (!first && !game && push) { history.replaceState({ y: top() }, ''); history.pushState({}, '', address(want)); }
    if (same) { here.at = want.at; if (y !== null) to(y); else show(want.at, true); return; }
    const c = CHAPTERS[by(want.id)], stands = first && !game && $('.running') && ($('.chapter')?.dataset.id ?? ($('.lexicon') ? 'lexiko' : $('.contents') && !$('.wait') ? '' : null)) === want.id;
    if (!first) { measure(); sound('page'); }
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
      if (!game) { document.title = want.id ? `${title(want.id)} · Το βιβλίο της Κ25` : 'Το βιβλίο της Κ25 · Θεωρία Υπολογισμού'; if (first) history.replaceState(history.state ?? {}, '', address(want)); }
      if (c && game) keep.stand(want.at ? `${c.id}#${want.at}` : c.id);   /* at once: he may shut it again before he has read a word */
      if (c) { dress(c); live = await alive(c.id, got.pieces, mine); if (mine !== turn || gone) return; setTimeout(() => { if (!gone) fetchSoon(CHAPTERS[i + 1]?.id); }, 1500); }
      if (want.id === 'ola') papers();
      if (y !== null) to(y); else if (want.at) show(want.at); else if (!first || game) to(0);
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
    const head = $('.running')?.offsetHeight ?? 0, y = el.getBoundingClientRect().top - (scroller ? scroller.getBoundingClientRect().top : 0) + top() - head - 14;
    to(y, smooth && Math.abs(y - top()) < 3 * tall());
    if (!el.matches('section[id]:has(>h2)')) { el.classList.remove('shown-now'); void el.offsetWidth; el.classList.add('shown-now'); }
  }

  /* ---------- What the save knows ---------- */
  const readOf = c => { const got = keep.read(c.id), n = c.sections.filter(s => got.has(s.id)).length; return !got.size ? 'none' : n >= c.sections.length ? 'all' : 'some'; };
  const state = () => ({ plan: PLAN, read: id => readOf(CHAPTERS[by(id)]), solved: id => CHAPTERS[by(id)].problems.filter(p => p.kind === 'problem' && keep.solved(id, p.id) === 2).length, lived: id => lived(CHAPTERS[by(id)].lived), here: keep.at() ? parse(keep.at()) : null });
  /** A chapter as this reader left it: what he has read and solved, what he has lived through, and his own drawings. */
  function dress(c) {
    const got = keep.read(c.id);
    for (const a of $$('.sections a')) a.classList.toggle('read', got.has(a.dataset.at));
    for (const p of c.problems) if (keep.solved(c.id, p.id) === 2) root.querySelector(`[id="${p.id}"]`)?.setAttribute('data-done', '');
    for (const g of $$('.game[data-skills]')) {
      const was = lived(g.dataset.skills); g.classList.toggle('waiting', !was); g.classList.toggle('lived', was);
      if (!g.querySelector('.when')) g.querySelector('.label')?.insertAdjacentHTML('afterend', '<span class="when"></span>'); const w = g.querySelector('.when'); if (w) w.textContent = was ? 'Το έζησες.' : 'Δεν το έχεις ζήσει ακόμα.';
      const h = g.closest('.chapter>section')?.querySelector('h2'); if (was && h && !h.querySelector('.lived')) h.insertAdjacentHTML('beforeend', '<i class="lived" role="img" aria-label="Το έζησες στο παιχνίδι"></i>');
      const m = was && mine(g.dataset.skills); if (m && !g.previousElementSibling?.matches('.mine')) { const f = document.createElement('figure'); f.className = 'mine'; f.innerHTML = `${m.html}<figcaption>${maths(m.caption ?? 'Το δικό σου')}</figcaption>`; g.before(f); }
    }
  }
  async function alive(id, pieces, mine) {
    if (!Object.keys(pieces ?? {}).length) return null;
    const { enliven } = await import('./live/index.js');
    return mine === turn && !gone ? enliven($('.chapter'), pieces, { id, keep, sound, screen: scroller }) : null;
  }

  /* ---------- Reading ---------- */
  let current = null, waiting = false, spent = new Map(), moved = Date.now(), later = 0;
  function where() {
    waiting = false;
    if (gone) return;
    const y = top(), room = whole() - tall(), c = CHAPTERS[by(here.id)], secs = c ? $$('.chapter>section[id]') : [], line = tall() * .35, edge = scroller?.getBoundingClientRect().top ?? 0;
    $('.read-line')?.style.setProperty('--read', c ? Math.min(1, Math.max(0, y / (room || 1))).toFixed(3) : 0);
    if (!c) return;
    let sec = null; for (const s of secs) if (s.getBoundingClientRect().top - edge < line) sec = s;
    if (sec !== current) {
      current = sec; const s = c.sections.find(s => s.id === sec?.id), t = $('.in-section');
      if (t) { t.innerHTML = s ? heading(s.title) : ''; t.hidden = !s; }
      for (const a of $$('.sections a')) if (a.dataset.at === sec?.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    }
    clearTimeout(later); later = setTimeout(() => { keep.stand(sec ? `${c.id}#${sec.id}` : c.id); if (!game && here.id === c.id) history.replaceState({ y: top() }, '', address({ id: c.id, at: sec?.id ?? '' })); here.at = sec?.id ?? ''; }, SOON);
  }
  /** Once a second: whoever sits here is reading. */
  function measure() {
    if (!current || document.hidden || Date.now() - moved > IDLE * 1000) return;
    const id = here.id, k = `${id}#${current.id}`, s = (spent.get(k) ?? 0) + 1, edge = (scroller?.getBoundingClientRect().top ?? 0) + tall(); spent.set(k, s);
    current.words ??= (current.innerText.match(/\S+/g) ?? []).length;
    if (current.getBoundingClientRect().bottom < edge + 60) current.over = true;
    if (current.over && s >= Math.min(90, current.words / HASTE) && keep.seen(id, current.id)) $$('.sections a').find(a => a.dataset.at === current.id)?.classList.add('read');
  }
  const clock = setInterval(measure, 1000); offs.push(() => clearInterval(clock));
  let was = 0;
  on(screen, 'scroll', () => { moved = Date.now(); const y = top(); if (tall() < 480) $('.thumb')?.classList.toggle('away', y > was && y > 80); was = y; if (!waiting) { waiting = true; requestAnimationFrame(where); } }, { passive: true });
  on(window, 'resize', where);

  /* ---------- Looking for a word ---------- */
  let found = [];
  async function find() {
    if (box) return void box.querySelector('input').focus();
    box = document.createElement('div'); box.className = 'search'; box.setAttribute('role', 'search');
    box.innerHTML = '<label class="sr" for="book-find">Ψάξε στο βιβλίο</label><input type="text" id="book-find" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Όρος, σημάδι ή τίτλος"><button class="quiet" type="button" data-shut>Κλείσε</button><ol aria-live="polite"></ol>';
    $('.running').after(box); const input = box.querySelector('input'), list = box.querySelector('ol'); input.focus();
    const all = await words().catch(() => ({ terms: [], signs: [] })), places = CHAPTERS.flatMap(c => [{ key: slug(c.title), html: `<b>${maths(nameOf(c))}</b>`, go: c.id }, ...c.sections.map(s => ({ key: slug(s.title), html: `<b>${heading(s.title)}</b> <small>${s.no}</small>`, go: `${c.id}#${s.id}` }))]);
    const items = [...all.terms.map(t => ({ key: `${t.slug} ${slug(t.en)}`, html: `<b>${maths(t.lemma)}</b>${t.en ? ` <small lang="en">${safe(t.en)}</small>` : ''}<span>${t.html}</span>`, go: `${t.at.chapter}${t.at.id ? `#${t.at.id}` : ''}` })), ...all.signs.map(s => ({ key: s.sign.replace(/`/g, ''), sign: true, html: `<b>${maths(s.sign.replace(/`/g, ''))}</b><span>${s.html}</span>`, go: `${s.chapter}${s.id ? `#${s.id}` : ''}` })), ...places];
    const look = () => {
      const raw = input.value.trim(), q = slug(raw);
      found = !raw ? [] : items.map(x => { const at = x.sign ? x.key.includes(raw) ? x.key === raw ? 0 : 2 : -1 : !q ? -1 : x.key.startsWith(q) ? 0 : x.key.includes(`-${q}`) || x.key.includes(` ${q}`) ? 1 : x.key.includes(q) ? 3 : -1; return { x, at }; }).filter(r => r.at >= 0).sort((a, b) => a.at - b.at).slice(0, 9).map(r => r.x);
      list.innerHTML = found.map((x, i) => `<li><a href="#" data-found="${i}">${x.html.replace(/<\/?a\b[^>]*>/g, '')}</a></li>`).join('') || (raw ? '<li class="none">Δεν βρήκα τίποτα. Δοκίμασε την αρχή της λέξης.</li>' : '');
    };
    input.oninput = look; look();
  }
  const unfind = () => { if (!box) return false; box.remove(); box = null; $('.find')?.focus({ preventScroll: true }); return true; };

  /* ---------- Fingers, mouse and keys ---------- */
  on(root, 'click', e => {
    moved = Date.now();
    const b = e.target.closest('button'), a = e.target.closest('a');
    if (b?.classList.contains('find')) return void (unfind() || find());
    if (b?.classList.contains('theme')) { const set = document.documentElement.dataset, dark = game ? root.dataset.theme === 'dark' : set.theme ? set.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches, next = dark ? 'light' : 'dark'; if (game) root.dataset.theme = next; else set.theme = next; theme(next); return; }
    if (b?.classList.contains('to-game')) return void shut();
    if (b && 'shut' in b.dataset) return void unfind();
    if (b && 'again' in b.dataset) return void go(here.want ?? '', { push: false });
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    if (a.dataset.found) { e.preventDefault(); const x = found[a.dataset.found]; unfind(); return void go(x.go); }
    if ('go' in a.dataset) { e.preventDefault(); return void go(a.dataset.go); }
    const m = /^(\.\/|\.\.\/)?(?:([a-z0-9-]+)\/)?(?:#(.*))?$/.exec(a.getAttribute('href') ?? '');
    if (!m) return;
    e.preventDefault(); go({ id: m[2] ?? (m[1] ? '' : here.id), at: decodeURIComponent(m[3] ?? '') });
  });
  const beside = way => { const i = by(here.id); return i < 0 ? null : CHAPTERS[i + way]; }, step = way => { const c = beside(way); if (c) go(c.id); return !!c; };
  const writes = el => !!el?.closest?.('input, textarea, select, [contenteditable]');
  function key(e) {
    moved = Date.now();
    if (game) e.stopImmediatePropagation();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { if (unfind()) return void e.preventDefault(); if (live?.key?.(e)) return void e.preventDefault(); if (game && !e.repeat) { e.preventDefault(); shut(); } return; }
    if (box?.contains(document.activeElement)) { if (e.key === 'Enter' && found[0] && document.activeElement.matches('input')) { e.preventDefault(); const x = found[0]; unfind(); go(x.go); } return; }
    if (writes(document.activeElement)) return;
    if (live?.key?.(e)) return void e.preventDefault();
    if (e.key === '/') { e.preventDefault(); find(); } else if (e.key === 'ArrowRight' && !e.repeat) { if (step(1)) e.preventDefault(); } else if (e.key === 'ArrowLeft' && !e.repeat) { if (step(-1)) e.preventDefault(); }
  }
  on(window, 'keydown', key, true);
  if (game) for (const t of ['keyup', 'keypress']) on(window, t, e => e.stopImmediatePropagation(), true);
  /* In the game nothing that happens on the sheet may reach the picture behind it. */
  if (game) for (const t of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'wheel', 'mousedown', 'mouseup', 'click', 'contextmenu']) on(scroller ?? root, t, e => e.stopPropagation(), { passive: true });
  let from = null;
  const slides = el => { for (let p = el; p && p !== root; p = p.parentElement) if (p.scrollWidth > p.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(p).overflowX)) return true; return false; };
  on(root, 'pointerdown', e => { from = e.pointerType === 'touch' && !e.target.closest('button, input, textarea, label, summary, .machine, .run, .answer') && !slides(e.target) ? { x: e.clientX, y: e.clientY, id: e.pointerId, t: Date.now() } : null; });
  on(root, 'pointerup', e => { if (!from || from.id !== e.pointerId) return; const dx = e.clientX - from.x, dy = e.clientY - from.y, quick = Date.now() - from.t < 600; from = null; if (quick && Math.abs(dx) > 90 && Math.abs(dx) > 3 * Math.abs(dy)) step(dx < 0 ? 1 : -1); });
  on(root, 'pointercancel', () => { from = null; });

  /* ---------- On paper ---------- */
  /** What is under each problem on the screen stands at the end on paper: hints, solutions, and what the corrector wants to see. */
  function papers() {
    for (const a of $$('.chapter')) {
      if (a.querySelector('.solutions')) continue;
      const all = [...a.querySelectorAll('.problem, .try')].map(p => { const s = p.querySelector('.solution'), n = p.querySelector('.label')?.innerHTML ?? '', h = p.querySelector('h3')?.innerHTML; if (!s) return ''; const inside = [...s.children].filter(x => x.tagName !== 'SUMMARY').map(x => x.outerHTML).join(''); if (!inside) return ''; const hints = [...p.querySelectorAll('.hint>div')].map(x => `<li>${x.innerHTML}</li>`).join(''); return `<article><p class="label">${n}</p>${h ? `<h3>${h}</h3>` : ''}${hints ? `<ol class="hint-list">${hints}</ol>` : ''}${inside}</article>`; }).join('').replace(/ (id|data-live)="[^"]*"/g, '');
      if (all) a.insertAdjacentHTML('beforeend', `<section class="solutions" aria-hidden="true"><h2>Υποδείξεις και λύσεις</h2>${all}</section>`);
    }
  }
  on(window, 'beforeprint', papers);

  /* ---------- Begin ---------- */
  /* The address changes while one turns the pages, and with it what «../favicon.svg» would mean. */
  if (!game) for (const l of document.querySelectorAll('link[rel=icon]')) l.setAttribute('href', l.href);
  if (!game) { history.scrollRestoration = 'manual'; on(window, 'popstate', e => go(now(), { push: false, y: e.state?.y ?? null })); on(window, 'hashchange', () => { const n = now(); if (n.id !== here.id || n.at !== here.at) go(n, { push: false }); }); }
  else if (theme()) root.dataset.theme = theme();
  offs.push(keep.on(why => { if (why === 'tab' || why === 'merge' || why === 'reset') { const c = CHAPTERS[by(here.id)]; if (c) dress(c); else if (here.id === '') go('', { push: false, y: top(), first: true }); } }));
  const begin = game ? parse(at || keep.at()) : now();
  go(begin, { first: true, push: false, y: game ? y : history.state?.y ? history.state.y : null }).then(() => {
    const { id, at: there } = parse(left), c = CHAPTERS[by(id)]; if (!c || gone || id === here.id || !$('.running')) return;
    $('.running').insertAdjacentHTML('afterend', `<p class="left-off"><a href="#" data-go="${safe(id + (there ? `#${there}` : ''))}">Είχες μείνει στο ${c.number}: ${maths(c.short)}</a></p>`);
  });
  return {
    go: at => go(at), top, at: () => `${here.id ?? ''}${here.at ? `#${here.at}` : ''}`,
    remove() { gone = true; turn++; clearTimeout(later); live?.remove(); live = null; for (const off of offs) off(); root.replaceChildren(); if (game) forget(); }
  };
}
