/* The open book of the course, as Codex designed it and the user approved it (25/12/2026: «I approve this design … Reuse Codex's implementation wherever possible»): reader.js of the
   prototype, with its markup, its measures and its numbers. Look: held.css. Its leaves are cut once and for all (leaves.js), so every page has the same number on every screen: two pages
   where there is room, one where there is not. It lies in a shadow root on one element in #ui: no rule of the game comes in and none of these goes out.

     lay(w, h) → how the book leaves room for the view: two, two-left, one, low or band
     hold({ at, start, left, sound, shut, chat, busy, trial }) → { host, ready, paper(), picture(), show(looks), aside(on), hide(), go(at), close() }
       at      where it opens: 'automata', 'automata#run/3' (keep.js), or '' for where he was: in the same visit the very page, as he left it, and else the page that was kept. Whoever
               has never read anything gets the title page. A chapter he was reading already opens at the very page too
       start   the chapter to which «Άρχισε το διάβασμα» leads him then, for what he has before him
       left    where he had been reading, when the game opens another chapter for him: «Πίσω» leads there
       sound(name)     'page' when a leaf turns, and what the exercises say of themselves        shut()   he wants to put it away: Esc, B, «Κλείσε», the back button of a phone. Nothing has
                       happened yet: whoever holds the book does the rest
       chat()   he pressed /        busy(ms)   let a slow picture of the world wait for the leaf
       aside(on)   he holds the world to look round, or lets go. Only when show(true) has offered it
       trial   nobody is going to read it: it is only laid out, and leaves nothing behind (warm.js)
       host    its element in #ui
       ready   a promise: the pages are laid out, with their letters and everything that works on them. Broken when the chapter could not be downloaded
       paper() → { left, top, width, height, span, side, lay } | null     where the paper lies in the window, in pixels of CSS. span: how many pages are seen. side: if it is one, 0 for the left
                       one of the book (odd) and 1 for the right one. null before it is ready
       picture() → Promise of a canvas with exactly that part of the window, or null where the browser cannot (picture.js)
       show()  it appears, in .32 s. Until then it is laid out and nobody sees it, and it takes nothing        hide()  the paper takes its place at once
       go(at)  as if he had followed a link there        close()  as if he had pressed «Κλείσε»

   Keys: → E PageDown and ← Q PageUp turn, F looks for a word, / opens chat, Esc and B put it away. Whatever has the focus on the page gets its letters first. The game hears none of them.
   Not from the prototype: its films and what stands behind the book (lap.js and the game's own picture), and its localStorage (keep.js). The boxes «Στο παιχνίδι» say whether he has
   lived it. */
import LEAVES from '../courses/k25/book/leaves.json';
import basicCss from './basic.css?inline';
import bookCss from './book.css?inline';
import front from './frontispiece.svg?raw';
import heldCss from './held.css?inline';
import { detail } from '../engine/pace.js';
import { maths } from '../ui/maths.js';
import { keep, parse } from './keep.js';
import { bind, fragment, lift } from './leaves.js';
import { CHAPTERS, fetchSoon, forget, load, words } from './library.js';
import { enliven } from './live/index.js';
import { lived } from './lived.js';
import { createPicture } from './picture.js';
import { PARTS, lexicon } from './shell.js';

const SHEETS = [bookCss, basicCss, heldCss], FRONT = `data:image/svg+xml,${encodeURIComponent(front)}`;
const SLOW = 350;   /* ms: after which a chapter that is on its way says so. */
const labels = ['Πριν αρχίσεις', 'Θέμα 1', 'Θέμα 2', 'Θέμα 3', 'Θέμα 4', 'Διαγωνίσματα'];
const topics = ['Από την αρχή στην εξέταση', 'Κανονικές γλώσσες', 'Γλώσσες χωρίς συμφραζόμενα', 'Μηχανές Turing και υπολογισιμότητα', 'Σωστό ή λάθος', 'Τρία διαγωνίσματα και ευρετήριο'];
const colours = ['#efcf91', '#aaceaf', '#a4c6de', '#d4b8db', '#eaba87', '#ebaa98'];
const glyphs = {
  index: 'M4 5h16M4 12h16M4 19h16', back: 'M9 5l-6 6 6 6M3 11h12q6 0 6 5t-6 5h-3',
  search: 'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l6 6', exit: 'M5 5l14 14M5 19 19 5',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14', start: 'M3 12h17m-6-6 6 6-6 6'
};
const icon = k => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[k]}"/></svg>`;
const tabNames = ['Περιεχόμενα', ...labels];
const PAGE = `<main id="reader" aria-label="Το βιβλίο του μαθήματος" tabindex="-1">
  <div id="binding">
    <nav id="tabs" aria-label="Μέρη του βιβλίου"></nav>
    <div id="paper"><div id="spread"></div><div id="fold"></div><button id="mark" aria-label="Βάλε σελιδοδείκτη" title="Βάλε σελιδοδείκτη"></button></div>
    <button id="prev" class="turn" aria-label="Προηγούμενη σελίδα">‹</button>
    <button id="next" class="turn" aria-label="Επόμενη σελίδα">›</button>
  </div>
  <footer id="controls">
    <button id="index" title="Κεφάλαια και σελιδοδείκτες"></button>
    <button id="back" title="Πίσω στο προηγούμενο σημείο" disabled></button>
    <button id="position" title="Πήγαινε στη σελίδα"></button>
    <button id="search" title="Αναζήτηση (F)"></button>
    <button id="exit" title="Κλείσε το βιβλίο (B)"></button>
  </footer>
  <p id="hint" role="status" hidden></p>
</main>
<dialog id="drawer" aria-label="Πλοήγηση"><div class="bar"><strong></strong><button aria-label="Κλείσε">×</button></div><div id="panel"></div></dialog>`;

/* The sample chapter, which is there only while we work, has no pages. The glossary is the last chapter. */
const written = CHAPTERS.filter(c => c.number > 0), chapters = [...written.map(c => ({ ...c })), { number: written.length + 1, id: 'lexiko', part: PARTS.at(-1)[0], title: 'Λεξικό', short: 'Λεξικό', sections: [], problems: [] }];
for (const c of chapters) c.partIndex = PARTS.findIndex(([p]) => p === c.part);
const { pages, total, pageOf, pageAt, addressOf, own, of } = bind(chapters, LEAVES), first = PARTS.map(([p]) => chapters.find(c => c.part === p)?.first ?? 2);
/* 27/12/2026, «should not disconnect you from the outside world so much». Keep room for the view on every screen. */
export const lay = (w, h) => h < 550 ? 'low' : w < 980 ? 'band' : w < 1750 ? 'one' : h < 920 ? 'two-left' : 'two';
const single = matchMedia('(max-width: 1749px), (max-height: 549px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const pageSize = () => single.matches ? 1 : 2, pair = n => single.matches ? n : n - (n - 1) % 2;
const title = c => c.id === 'lexiko' ? 'Λεξικό' : `Κεφάλαιο ${c.number}`, textAt = n => maths(pages[n].c?.short ?? (n === 1 ? 'Τίτλος' : 'Περιεχόμενα'));
const normal = s => s.toLocaleLowerCase('el').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ς', 'σ');
/** Read here, or in the old book, which knew only whole sections. */
const wasRead = n => { const at = addressOf(n), { id, at: section } = parse(at); return keep.turned(at) || !!section && keep.read(id).has(section); };
let before = null;   /* as he left it the last time in this visit: { n, restore, history } */

export function hold({ at = '', start = '', left = '', sound = () => {}, shut = () => {}, chat = () => {}, busy = () => {}, trial = false } = {}) {
  const ui = document.getElementById('ui'), host = document.createElement('div'), root = host.attachShadow({ mode: 'open' }), offs = [], opened = new Map();
  host.className = 'held'; host.inert = true; root.innerHTML = `<style>${SHEETS.join('\n')}</style>${PAGE}`;
  const $ = q => root.querySelector(q), on = (el, type, fn, o) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  const spread = $('#spread'), drawer = $('#drawer'), panel = $('#panel'), reader = $('#reader');
  let current = 1, focusPage = 1, revision = 0, live = [], readTimer = 0, laid = false, shown = false, gone = false, under = [], was = null;
  const historyStack = [];
  const binding = $('#binding'), hint = $('#hint');
  /* Even an idle snapshot made while he looks up needs the paper in its usual place. */
  function rect() {
    const r = spread.getBoundingClientRect(), t = getComputedStyle(binding).transform;
    if (t !== 'none') { const m = new DOMMatrix(t); r.x -= m.e; r.y -= m.f; }
    return r;
  }
  const picture = createPicture({ root, sheets: SHEETS, rect });
  const layout = () => { reader.dataset.lay = lay(innerWidth, innerHeight); };
  layout(); on(window, 'resize', layout);
  const chapter = c => {
    if (!opened.has(c.id)) opened.set(c.id, (c.id === 'lexiko' ? words().then(w => lift(lexicon(w, written, '../'))) : load(c.id).then(m => lift(m.html, m.pieces))).catch(e => { opened.delete(c.id); throw e; }));
    return opened.get(c.id);
  };
  const progress = c => {
    let read = 0; for (let n = c.first; n <= c.last; n++) read += wasRead(n);
    const solved = c.problems.filter(p => keep.solved(c.id, p.id) === 2).length;
    return `${read} / ${c.last - c.first + 1} σελίδες${solved ? ` · ${solved} λύσεις` : ''}`;
  };

  for (const [id, name] of Object.entries({ index: 'Κεφάλαια', back: 'Πίσω', search: 'Αναζήτηση', exit: 'Κλείσε' })) { const el = $(`#${id}`); el.innerHTML = `${icon(id)}<span>${name}</span>`; el.setAttribute('aria-label', name); }
  $('#tabs').innerHTML = tabNames.map((name, i) => `<button style="--shade:${colours[i - 1] || '#f1e4be'}" data-to="${i ? first[i - 1] : 2}" aria-label="${name}"><span>${name}</span><small>${['☰', 'Αρχή', 'Θ1', 'Θ2', 'Θ3', 'Θ4', 'Τεστ'][i]}</small></button>`).join('');

  /* ---------- What stands on a leaf ---------- */
  function titlePage() {
    const last = pageAt(keep.at()), saved = pages[last]?.c, begin = pages[pageAt(start) || first[0]].c;
    return `<div class="front">
      <div class="imprint"><i></i><b>Κ25</b><i></i></div>
      <h1>Θεωρία<br>Υπολογισμού</h1>
      <img src="${FRONT}" alt="Το Πανεπιστήμιο ανάμεσα στα κυπαρίσσια">
      <button class="begin" data-to="${saved ? last : begin.first}">${saved ? 'Συνέχισε το διάβασμα' : 'Άρχισε το διάβασμα'} ${icon('start')}</button>
      <span>${saved ? `${title(saved)} · σελ. ${last}` : `${title(begin)} · ${maths(begin.short)}`}</span>
      <button class="showIndex" data-to="2">Περιεχόμενα →</button></div>`;
  }
  const contentsPage = () => `<div class="partList"><h2>Περιεχόμενα</h2>
      ${labels.map((label, i) => `<button data-to="${first[i]}">
        <i style="--shade:${colours[i]}">${['✦', '1', '2', '3', '4', '✎'][i]}</i>
        <span><b>${label}</b>${topics[i]}</span><em></em><strong>${first[i]}</strong>
      </button>`).join('')}
      <button class="dictionary" data-to="${chapters.at(-1).first}">${icon('book')} Λεξικό<em></em><strong>${chapters.at(-1).first}</strong></button></div>`;
  function review(c) {
    const next = chapters[chapters.indexOf(c) + 1];
    return `<div class="review"><div class="imprint"><i></i>◆<i></i></div><h2>${maths(c.short)}</h2><p>${progress(c)}</p>
     <button data-to="${c.first}">Πίσω στην αρχή του κεφαλαίου</button>
     ${c.sections.some(s => s.id === 'problems') ? `<button data-to="${pageOf(c, 'problems')}">Προβλήματα</button>` : ''}
     <button class="begin" data-to="${next?.first || 2}">${next ? maths(next.short) : 'Περιεχόμενα'} →</button></div>`;
  }
  function leaf(n, book) {
    const { c, type, start, end, section } = pages[n], node = document.createElement('section');
    node.className = 'leaf'; node.dataset.page = n;
    const part = c ? labels[c.partIndex] : 'Κ25', heading = c ? title(c) : n === 1 ? 'Θεωρία Υπολογισμού' : 'Χάρτης του βιβλίου', own = c?.sections.find(s => s.id === section)?.title;
    node.innerHTML = `<header class="runner"><strong>${part}</strong><span>${heading}</span></header>
      <div class="scroll" tabindex="0"></div>
      <footer class="foot"><span>${own ? maths(own) : textAt(n)}</span><b>${n}</b></footer>`;
    const sc = node.querySelector('.scroll');
    if (type) sc.innerHTML = type === 'title' ? titlePage() : type === 'contents' ? contentsPage() : review(c);
    else {
      const article = fragment(book, start, end), block = document.createElement('div');
      block.className = 'vivlio text'; block.append(article); sc.append(block);
      for (const link of article.querySelectorAll('.sections a')) { const page = pageOf(c, link.dataset.at); link.dataset.page = page; if (wasRead(page)) link.classList.add('seen'); }
      for (const el of article.querySelectorAll('[data-live]')) if (keep.solved(c.id, el.dataset.live) === 2) el.dataset.done = '';
      for (const g of article.querySelectorAll('.game[data-skills]')) g.querySelector('.label')?.insertAdjacentHTML('beforeend', `<span class="when">${lived(g.dataset.skills) ? 'Το έχεις παίξει.' : 'Δεν το έχεις παίξει ακόμα.'}</span>`);
    }
    sc.onscroll = () => { measure(node); picture.stale(); };
    return node;
  }
  function measure(node) { const box = node.querySelector('.scroll'); node.classList.toggle('more', box.scrollHeight - box.scrollTop > box.clientHeight + 6); }
  /** A ribbon that was put on one page of a phone is on the two pages of a wide screen as well. */
  const here = a => { const n = pageAt(a); return n > 0 && pair(n) === current; };
  function markState() {
    const marked = keep.marks().some(here), el = $('#mark');
    el.classList.toggle('active', marked); el.setAttribute('aria-pressed', String(marked));
    el.title = marked ? 'Βγάλε τον σελιδοδείκτη' : 'Βάλε σελιδοδείκτη'; el.setAttribute('aria-label', el.title);
    el.textContent = marked ? '★' : '☆';
  }

  /* ---------- Going to a page ---------- */
  const scrolls = () => [...spread.querySelectorAll('.scroll')].map(e => e.scrollTop);
  function fit() {
    spread.querySelectorAll('.leaf').forEach(measure);
    /* 27/12/2026. A table is itself a scroll box. Even when it fits, Chrome used to cancel a swipe on it. */
    for (const el of spread.querySelectorAll('.table,.stage,.formula,.run .tape')) el.classList.toggle('fits', el.scrollWidth <= el.clientWidth);
  }
  async function go(n, { remember = false, anchor = '', restore, quiet = false } = {}) {
    if (!Number.isInteger(n) || !pages[n] || gone) return;
    const ticket = ++revision, from = current, target = pair(n), c = pages[n].c, old = scrolls(), size = pageSize();
    const slow = laid && setTimeout(() => { if (ticket === revision) $('#position').textContent = 'Ανοίγει…'; }, SLOW);
    let book = null;
    try { if (c) book = await chapter(c); } catch (e) {
      if (!laid) throw e;
      if (ticket === revision && !gone) { console.error(e); where(); dialog('Το κεφάλαιο δεν φορτώθηκε', '<p>Μάλλον κόπηκε η σύνδεση. Δοκίμασε ξανά σε λίγο.</p>'); }
      return;
    } finally { clearTimeout(slow); }
    if (ticket !== revision || gone) return;
    if (!quiet && from !== target) busy(400);   /* wait for the turn itself, even when the chapter took time to arrive */
    if (remember && (target !== current || anchor)) historyStack.push({ n: focusPage, restore: old });
    if (drawer.open) drawer.close();
    clearInterval(readTimer);
    live.forEach(l => l.remove()); live = [];
    current = target; focusPage = n;
    const nodes = Array.from({ length: size }, (_, i) => leaf(target + i, book));
    $('#turning')?.remove();
    const prior = [...spread.children];
    spread.replaceChildren(...nodes);
    if (c) keep.stand(addressOf(n));
    where();
    for (const [i, el] of [...$('#tabs').children].entries()) { const active = i === (c ? c.partIndex + 1 : 0); el.classList.toggle('active', active); el.setAttribute('aria-current', active ? 'location' : 'false'); }
    markState();
    if (!quiet && from !== target) {
      sound('page');
      if (!calm.matches && detail.step !== 'low') turnLeaf(prior, nodes, old, target > from, size);
    }
    for (const el of nodes) { const text = el.querySelector('.text'); if (text) live.push(enliven(text, book.pieces ?? {}, { id: c.id, keep, sound, whole: true })); }
    await Promise.all(live.map(l => l.ready));
    if (ticket !== revision || gone) return;
    if (anchor) {
      const el = spread.querySelector(`#${CSS.escape(anchor)}`);
      if (el) { for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    }
    nodes.forEach((node, i) => { if (restore) node.querySelector('.scroll').scrollTop = restore[i] || 0; measure(node); });
    if (c) {
      readTimer = setInterval(() => {
        if (document.hidden || drawer.open || !shown) return;
        for (const node of nodes) if (!node.classList.contains('more')) readPage(+node.dataset.page);
      }, 6000);
      for (const d of [1, -1]) { const near = chapters[chapters.indexOf(c) + d]; if (near && near.id !== 'lexiko') fetchSoon(near.id); }
    }
  }
  /** What stands below: where he is, and whether there is more before, after and behind him. */
  function where() {
    const size = pageSize(), last = current + size - 1, el = $('#position');
    $('#prev').disabled = current === 1; $('#next').disabled = last >= total; $('#back').disabled = !historyStack.length;
    el.textContent = `${size === 1 ? `Σελ. ${current}` : `Σελ. ${current}–${last}`} / ${total}`; el.style.setProperty('--pos', `${last / total * 100}%`);
  }
  function readPage(n) {
    const { c } = pages[n]; if (!c || wasRead(n)) return;
    keep.turn(addressOf(n));
    /* The menu and the notebook count sections (ingame.js): one is read when all its pages are. */
    for (const s of own(n)) if (c.sections.some(x => x.id === s) && of(c, s).every(wasRead)) keep.seen(c.id, s);
  }
  /** Not for whoever wants nothing to move, nor on a computer where the game has gone down to its plainest picture: it would show two or three pictures of it. */
  function turnLeaf(prior, nodes, old, forward, size) {
    if (size === 2 && prior.length === 2) {
      /* Keep the previous spread underneath until the leaf crosses the gutter. */
      const layer = document.createElement('div');
      layer.id = 'turning'; layer.inert = true; layer.append(...prior);
      $('#paper').insertBefore(layer, $('#fold'));
      prior.forEach((leaf, i) => { leaf.querySelector('.scroll').scrollTop = old[i]; });
      const near = forward ? 1 : 0, far = 1 - near, sign = forward ? 1 : -1;
      const edge = degrees => ({ transform: `perspective(1350px) rotateY(${degrees}deg)`, filter: 'brightness(.72)' }), flat = { transform: 'none', filter: 'brightness(1)' };
      prior[near].animate([flat, edge(-90 * sign)], { duration: 160, easing: 'ease-in', fill: 'forwards' });
      nodes[far].style.zIndex = 1;
      nodes[far].animate([edge(90 * sign), flat], { delay: 160, duration: 210, easing: 'ease-out', fill: 'backwards' }).onfinish = () => { layer.remove(); nodes[far].style.zIndex = ''; };
    } else nodes[0].animate([{ transform: `translateX(${forward ? 12 : -12}%)`, opacity: .45 }, { transform: 'none', opacity: 1 }], { duration: 190 });
  }
  const jump = n => go(n, { remember: true }), step = dir => go(current + dir * pageSize());
  $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
  $('#back').onclick = () => { const was = historyStack.pop(); if (was) go(was.n, was); };
  $('#mark').onclick = () => { const all = keep.marks(), rest = all.filter(a => !here(a)); keep.mark(rest.length < all.length ? rest : [...all, addressOf(current)]); markState(); };
  $('#exit').onclick = () => close();
  root.addEventListener('click', event => {
    const button = event.target.closest('[data-to]');
    if (button) return void jump(+button.dataset.to);
    const link = event.target.closest('.text a[href]');
    if (!link) return;
    event.preventDefault();
    const [path, id = ''] = link.getAttribute('href').split('#'), own = path.split('/').filter(x => x && x !== '..' && x !== '.').pop();
    const c = path ? chapters.find(c => c.id === own) : pages[current].c, anchor = decodeURIComponent(id);
    go(c ? pageOf(c, anchor) : 2, { remember: true, anchor });
  });
  spread.addEventListener('toggle', e => { if (!e.target.matches('details')) return; measure(e.target.closest('.leaf')); if (e.target.open) e.target.querySelector('summary').scrollIntoView({ block: 'nearest' }); }, true);

  /* ---------- What changes by itself ---------- */
  const sized = new ResizeObserver(() => { fit(); picture.stale(); }), changed = new MutationObserver(fit), any = new MutationObserver(() => picture.stale());
  sized.observe(spread); changed.observe(spread, { childList: true, subtree: true }); any.observe($('#paper'), { childList: true, subtree: true, attributes: true, characterData: true });
  offs.push(() => { sized.disconnect(); changed.disconnect(); any.disconnect(); });
  for (const t of ['input', 'change']) root.addEventListener(t, () => picture.stale());
  on(single, 'change', () => go(focusPage, { quiet: true }));
  offs.push(keep.on(() => markState()));

  /* ---------- The drawer: chapters, a page by its number, a word ---------- */
  function dialog(name, html) { drawer.querySelector('strong').textContent = name; panel.innerHTML = html; if (!drawer.open) { drawer.showModal(); ui.setAttribute('data-book-drawer', ''); } panel.scrollTop = 0; }
  drawer.onclose = () => { if (!drawer.open) ui.removeAttribute('data-book-drawer'); };
  $('.bar button').onclick = () => drawer.close();
  drawer.onclick = e => { if (e.target === drawer) drawer.close(); };
  const item = (n, label, info = '') => `<button class="entry" data-to="${n}"><span>${label}${info ? `<small>${info}</small>` : ''}</span><b>${n}</b></button>`;
  $('#index').onclick = () => {
    const marks = keep.marks().map(pageAt).filter(n => n > 0);
    let html = marks.length ? `<h3>Σελιδοδείκτες</h3>${marks.map(n => item(n, textAt(n))).join('')}` : '';
    html += item(2, 'Περιεχόμενα');
    for (const [i, name] of labels.entries()) { html += `<h3>${name}</h3>`; for (const c of chapters.filter(c => c.partIndex === i)) html += item(c.first, `${c.id === 'lexiko' ? '' : `${c.number}. `}${maths(c.title)}`, progress(c)); }
    dialog('Κεφάλαια και σελιδοδείκτες', html);
  };
  $('#position').onclick = () => {
    dialog('Πήγαινε στη σελίδα', `<form><input type="number" aria-label="Αριθμός σελίδας" required min="1" max="${total}" value="${focusPage}"><button class="begin">Άνοιξε</button></form>`);
    const input = panel.querySelector('input'); input.focus(); input.select();
    panel.querySelector('form').onsubmit = e => { e.preventDefault(); jump(+input.value); };
  };
  $('#search').onclick = () => {
    dialog('Αναζήτηση', '<input type="search" aria-label="Αναζήτηση" placeholder="Κεφάλαιο, ενότητα ή αριθμός σελίδας"><div class="matches"></div>');
    const input = panel.querySelector('input'); input.focus();
    input.oninput = () => {
      const q = normal(input.value.trim()); let html = Number.isInteger(+q) && +q > 0 && +q <= total ? item(+q, textAt(+q)) : '';
      for (const c of chapters) {
        if (normal(c.title).includes(q)) html += item(c.first, maths(c.title), title(c));
        if (q) for (const s of c.sections) if (normal(s.title).includes(q)) html += item(pageOf(c, s.id), maths(s.title), maths(c.short));
      }
      $('.matches').innerHTML = html || '<p>Δεν βρέθηκε τίποτα. Δοκίμασε με μια πιο σύντομη λέξη.</p>';
    };
    input.oninput(); input.onkeydown = e => { if (e.key === 'Enter') $('.matches button')?.click(); };
  };

  /* ---------- Keys and fingers ---------- */
  /* One line in the view. A first / while the line about drawing is there waits its turn. */
  let clock, waiting = false, looking = false;
  function line(text, ms) {
    hint.textContent = text; hint.hidden = false;
    clock = setTimeout(clear, ms);
  }
  function clear() {
    clearTimeout(clock); hint.hidden = true; looking = false;
    if (waiting) { waiting = false; search(); }
  }
  function search() {
    if (looking) waiting = true;
    else if (keep.hint('search')) line('Η αναζήτηση είναι στο F', 4000);
  }
  function aside(on) {
    if (on) {
      keep.looked(); if (looking) clear();
      const down = ['two', 'band'].includes(reader.dataset.lay);
      host.style.setProperty('--ux', (down ? 0 : 44 - binding.offsetLeft - binding.offsetWidth) + 'px');
      host.style.setProperty('--uy', (down ? innerHeight - binding.offsetTop + 6 : 0) + 'px');
    }
    host.classList.toggle('up', on);
  }
  const pressed = () => { busy(150); picture.defer(); };
  function key(e) {
    pressed();
    const at = e.composedPath()[0], field = at.closest?.('input,textarea,select,[contenteditable]'), ticks = field?.matches('[type=radio],[type=checkbox]');
    if (drawer.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') { e.preventDefault(); return void close(); }
    if (field && !(ticks && !/^(Arrow|Space)/.test(e.code))) return;
    if (live.some(l => l.key(e))) return void e.preventDefault();   /* b is a letter of the word, for whoever is writing one */
    if (e.code === 'KeyB' && !e.repeat) { e.preventDefault(); return void close(); }
    if (e.code === 'Slash' || e.key === '/' || e.key === '?') { e.preventDefault(); if (chat()) search(); return; }
    if (e.code === 'KeyF') { e.preventDefault(); $('#search').click(); }
    if (['ArrowRight', 'KeyE', 'PageDown'].includes(e.code)) { e.preventDefault(); step(1); }
    if (['ArrowLeft', 'KeyQ', 'PageUp'].includes(e.code)) { e.preventDefault(); step(-1); }
  }
  /* The game listens on the window. What happens in the book goes down to its piece first, comes up as far as the book, and ends there. With the focus nowhere it never gets in: then
     it is taken on the way down. */
  const mine = e => e.composedPath().includes(host);
  on(host, 'keydown', e => { if (!shown) return; key(e); e.stopPropagation(); });
  on(window, 'keydown', e => { if (shown && !mine(e) && !e.target.closest?.('.chat')) { key(e); e.stopImmediatePropagation(); } }, true);   /* the field of the chat has its own keys */
  /* 27/12/2026. A picture that begins between pressing and letting go can still hold up the next page. */
  for (const t of ['keyup', 'keypress', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'wheel', 'mousedown', 'mouseup', 'click', 'contextmenu']) on(host, t, e => { e.stopPropagation(); if (/wheel|pointerdown|touchstart|touchmove|keyup/.test(e.type)) pressed(); }, { passive: true });
  let touch = null;
  /* 27/12/2026. Even a small icon used to give a whole leaf to the browser's back gesture. Only a wide figure scrolls sideways. */
  spread.onpointerdown = e => {
    const wide = e.target.closest('.table,.stage,.formula,.run .tape');
    touch = e.pointerType === 'touch' && !e.target.closest('input,textarea') && !(wide && wide.scrollWidth > wide.clientWidth) ? e : null;
  };
  spread.onpointerup = e => { if (touch && Math.abs(touch.clientX - e.clientX) > Math.max(52, 2 * Math.abs(touch.clientY - e.clientY))) step(e.clientX < touch.clientX ? 1 : -1); touch = null; };
  spread.onpointercancel = () => { touch = null; };

  /* ---------- It comes, and it goes ---------- */
  /* The back button of a phone puts the book away, and not the game. Its step in the history stays for the next time: taking it back would be one more step back. */
  if (!trial && !history.state?.vivlio) history.pushState({ ...history.state, vivlio: 1 }, '');
  on(window, 'popstate', () => close());
  const close = () => { if (!gone) shut(); };
  function show(looks = false) {
    if (gone || shown) return;
    shown = true; was = document.activeElement; under = [...ui.children].filter(e => e !== host && !e.inert && !e.classList.contains('hud')); for (const e of under) e.inert = true;   /* the count and the chat stay his */
    if (looks && keep.hint('looks', 3)) { looking = true; line('Σύρε για να κοιτάξεις γύρω', 7000); }
    host.inert = false; host.classList.add('on'); reader.focus({ preventScroll: true }); fit();
  }
  function hide() {
    if (gone) return;
    if (laid && !trial) before = { n: focusPage, restore: scrolls(), history: historyStack };
    clearTimeout(clock); gone = true; revision++; clearInterval(readTimer); picture.stop(); if (drawer.open) drawer.close(); ui.removeAttribute('data-book-drawer');
    for (const off of offs) off();
    live.forEach(l => l.remove()); live = []; opened.clear(); forget();
    host.inert = true; host.classList.remove('on'); for (const e of under) e.inert = false;
    if (was?.isConnected) was.focus({ preventScroll: true });
    host.remove();
  }

  /* ---------- Begin ---------- */
  /* The chapter that the game asks for, and in it the very page if he was reading that chapter already. */
  ui.append(host);
  const last = parse(keep.at()), asked = parse(at), same = !at || asked.id === last.id && !asked.at && !asked.spot;
  const again = before && (!at || same && pages[before.n].c?.id === asked.id) ? before : null, begin = again?.n ?? pageAt(same ? keep.at() || at : at);
  if (before) historyStack.push(...before.history);
  if (left && pageAt(left) && pages[pageAt(left)].c !== pages[begin || 1].c) historyStack.push({ n: pageAt(left), restore: before?.n === pageAt(left) ? before.restore : undefined });
  const ready = go(begin || 1, { quiet: true, restore: again?.restore }).then(() => document.fonts.ready).then(() => { laid = true; fit(); });
  return {
    host, ready, show, aside, hide, close, picture: () => picture.take(), go: at => go(pageAt(at) || 2, { remember: true, anchor: parse(at).spot ? '' : parse(at).at }),
    paper() { if (!laid || gone) return null; const r = rect(); return { lay: reader.dataset.lay, left: r.left, top: r.top, width: r.width, height: r.height, span: pageSize(), side: single.matches ? 1 - current % 2 : 0 }; }
  };
}
