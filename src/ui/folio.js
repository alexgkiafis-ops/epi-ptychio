/* The open book that the pigeon holds: it comes up from below, lies over the world, which stays in sight round it, and goes down again. Two pages side by side where there
   is room, one where there is not. What is in it is one long text that flows from page to page by itself (CSS columns), so nothing in here knows what a chapter is: the book
   of the course (src/book/index.js) and grandma's manuals (reader.js) both lie in it. Look: folio.css. Only one can be open.

     openFolio({ kind, label, tabs, theme, sound, shut, key, esc, over, turned, tab, back }) → folio
       kind     'vivlio' | 'reader': whose text it is. The page that holds it gets the class of that text (book.css, reader.css)
       tabs     [{ id, label, short, icon, word, tool, name }…], or null for a gap. They stand up from the upper edge. tab(id) is called when one is pressed. short: on a narrow
                screen. icon: 'all' | 'find' | 'lamp', with its word beside it if word. tool: a dark one, for what is no part of the book. name: said to whoever cannot see it
       key(e)   → true if the text used the key. It is asked first, also while something is written        esc(e) → true if Esc shut something of the text, and the book stays
       back()   the ribbon was pressed
       over(way) → he turned past the last page (1) or before the first (−1). → false if there is nothing there
       turned() the pages in sight have changed, or their number        shut() after it has gone down
     folio.flow     where the text goes        folio.sheet   the page that holds it: what lies over the text (a box that looks for a word) goes in here
     folio.go(to, way) → Promise     to: a page from 0 (or from the end: −1 is the last), an element, { el, plus } (so many pages after the one it begins on), or a function that puts another text into the flow and
                                     gives back one of those. It may take its time. way: 1 or −1 if a leaf goes over for it, 0 if it is just there, 'auto': the way it lies
     folio.page  .pages  .span       the first page in sight from 0, how many there are, how many are seen at once
     folio.pageOf(el)  .endOf(el)    on which page it begins, and on which it ends        folio.sees(el)   does it begin on the pages in sight?
     folio.top() → { el, plus }      the first piece of text on the pages in sight, of blocks(). plus: how many pages before this one it began
     folio.blocks = () => [el…]      the pieces of the text in their order, from whoever fills it: what he reads stays in sight when the text above it grows
     folio.head(left, right)         what stands over the pages, as HTML
     folio.ends(before, after)       is there another text before the first page, and after the last? over() brings it
     folio.read(0…1)                 how far through the whole book: the leaves at its sides        folio.tab(id)   which tab stands out
     folio.ribbon(null | { label, way })   it lies in the fold, or its end hangs out, before (−1) or after (1), with these words on it
     folio.theme('dark' | 'light')   folio.wait(text | null)   a line on the empty page        folio.close()

   Keys, taken before the game sees them: E, D, →, PageDown, Space: the next pages. Q, A, ←, PageUp: the ones before. Home and End: the first and the last of this text. Esc and
   B put it away. The wheel of a mouse turns too, and so does a press on the outer edge of a page or beside the book, and a finger that pushes the page aside. Where something
   is written, its letters belong to that.
   The back button of a phone puts it away as well: its step in the history stays for the next time, because taking it back would be one more step back. */
import './folio.css';
import { detail } from '../engine/pace.js';
import { pixels } from './keys.js';

/* The tip of a wing, as he sees it himself: five flight feathers in the greys of the pigeon (src/player/pigeon.js), dark at their ends, and the small feathers over their roots.
   It comes in from the lower corner of the screen, and the corner of the book is at 20, 12 of it. */
const WING = pixels([
  '..........kkkk......................................',
  '.........kbbbbk.......kkk...........................',
  '........kbbbbbk......kbbbk..........................',
  '........kbbbbbk.....kbbbbk......k...................',
  '.......kdddbbbk....kbbbbbbk...kkbk..................',
  '.......kldddddk...kddbbbbk..kkbbbbk.................',
  '.......klmdmdk...kldddbbbk.kbbbbbbk.................',
  '......kllddmmk..kllmdddbk.kdbbbbbbk....kkk..........',
  '......klmdmmk...kllddddk.kdddbbbbbk.kkkbbbk.........',
  '......klmdmmk..kllmdmmmkklldddbbbk.kbbbbbbk.........',
  '.....klldmmmk.kllmdmmmkkllmddddbk.kdbbbbbbk.........',
  '.....klmdmmk.kllmdmmmkkllmddmddkkkddbbbbbbk.........',
  '.....klmdmmk.klmddmmkkllmdmmmmkklldddbbbbk..kkkk....',
  '....klldmmk.kllmdmmmkllmdmmmmkkllmddddbbkkkkbbbbk...',
  '....klmdmmkkllmdmmmkllmdmmmmklllmdddddkkkbbbbbbbk...',
  '....klddmk.klmdmmmkllmdmmmkkllmddmmmdkkdddbbbbbbk...',
  '...klldmmkklmdmmmkllmdmmmklllmddmmmkklldddbbbbbk....',
  '...klmdmmkllddmmkllmdmmmkllmddmmmmklllmmdddbbbk.....',
  '..kkldmmkklmdmmkllddmmmkllmddmmmkkllmmdddddbkk......',
  'kkwwkkmmklmdmmkllddmmmkllmdmmmmkllmmddmmmddk........',
  'kwwwwwkklldmmmklddmmmklmddmmmkkllmddmmmmmkk.........',
  'kwwwwkwwkkdmmkmddmmkklmdmmmmkllmddmmmmkkk...........',
  'kwwwkwwwwwkmkmddmmklmddmmmkklmddmmmmkk..............',
  'wkkwkwwwwkkkkdmmmklmdmmmmklmddmmmmkk................',
  'wwwkkwwwkwwwwkmmklddmmmkkmddmmmmkk..................',
  'wwkkwkkkwwwwkkkkmddmmkkmddmmmmkk....................',
  'wkwwwwwkkwwkwwwwkkmmkmddmmmmkk......................',
  'wkwwwwkkwkkkwwwkkwkkddmmmmkk........................',
  'kkwwwkwwwwwkwwkwwwwwkmmkkk..........................',
  'lkkwwkwwwwwwkwkwwwwwwkk.............................',
], { k: '#1c1208', w: '#ccd6de', l: '#abb8c9', m: '#8f9db4', d: '#58657d', b: '#3f4a60' });

const SETTLES = 3000, FEW = 9;   /* ms in which what he pressed, or where he was sent, stays in sight while the text round it still changes. Pictures that a leaf needs on its way over to look like one: 26 a second */
const PRESSED = 'button, a, input, textarea, select, label, summary, [role=button], [tabindex="0"], svg .can';
const NEXT = ['KeyE', 'KeyD', 'ArrowRight', 'PageDown', 'Space'], BACK = ['KeyQ', 'KeyA', 'ArrowLeft', 'PageUp'];
const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 900px) and (min-height: 481px)');
let lies = null, jerky = 0;   /* jerky: how many leaves in a row went over in too few pictures on this computer. After two no leaf goes over any more, and the pages are just there */

export function openFolio({ kind = 'reader', label = '', tabs = [], theme = '', sound = () => {}, shut = () => {}, key = () => false, esc = () => false, over = () => false, turned = () => {}, tab = () => {}, back = () => {} } = {}) {
  lies?.close(true);
  const ui = document.getElementById('ui'), under = [...ui.children].filter(e => !e.inert), was = document.activeElement, offs = [], html = document.documentElement;
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  const box = document.createElement('section');
  box.className = 'folio'; box.tabIndex = -1; if (theme) box.dataset.theme = theme;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', label);
  const tabOf = t => t ? `<button type="button" data-tab="${t.id}"${t.tool ? ' class="tool"' : ''}${t.icon || t.name ? ` aria-label="${t.name ?? t.label}"` : ''}${t.name ? ` title="${t.name}"` : ''}>${t.icon ? `<i class="i-${t.icon}" aria-hidden="true"></i>` : ''}${t.icon && !t.word ? '' : `<span class="long">${t.label}</span><span class="short">${t.short ?? t.label}</span>`}</button>` : '<i class="gap"></i>';
  box.innerHTML = `<i class="folio-side l"></i><i class="folio-side r"></i>
    <button class="folio-out" type="button"><kbd aria-hidden="true">Esc</kbd><span>Κλείσε</span></button>
    <div class="folio-book"><i class="folio-cover"></i><nav class="folio-tabs" aria-label="Τα μέρη του βιβλίου">${tabs.map(tabOf).join('')}</nav>
      <div class="folio-block"><i class="folio-stack l"></i>
        <div class="folio-pages"><div class="folio-leaves"><div class="folio-sheet ${kind === 'vivlio' ? 'vivlio in-game' : kind}"><div class="folio-flow"></div></div></div>
          <p class="folio-top l"><span></span></p><p class="folio-top r"><span></span></p>
          <p class="folio-low l"><button class="folio-turn back" type="button" aria-label="Οι προηγούμενες σελίδες"><kbd aria-hidden="true">Q</kbd><i aria-hidden="true">‹</i></button><b></b><small></small><button class="folio-turn next" type="button" aria-label="Οι επόμενες σελίδες"><i aria-hidden="true">›</i><kbd aria-hidden="true">E</kbd></button></p>
          <p class="folio-low r"><b></b><small></small><button class="folio-turn next" type="button" aria-label="Οι επόμενες σελίδες"><i aria-hidden="true">›</i><kbd aria-hidden="true">E</kbd></button></p>
          <i class="folio-fold"></i><button class="folio-ribbon" type="button" tabindex="-1"><span></span></button><i class="folio-leaf"></i>
          <p class="folio-wait" role="status" hidden></p>
        </div><i class="folio-stack r"></i></div>
      <i class="folio-wing l">${WING}</i><i class="folio-wing r">${WING}</i></div>`;
  const $ = q => box.querySelector(q), flow = $('.folio-flow'), sheet = $('.folio-sheet'), leaves = $('.folio-leaves'), ribbon = $('.folio-ribbon');
  if (kind === 'vivlio') leaves.classList.add('vivlio-in');   /* the rules of the game end here (src/book/fence.js) */
  let spread = 0, cols = 1, span = 1, gone = false, moving = null, mark = null, held = null, sent = null, queued = false, ends = [false, false];

  /* ---------- Where the pages are ---------- */
  /** The text, as it lies: where it begins on the screen, how far one page is from the next, how many are seen. */
  function lay() {
    span = wide.matches ? 2 : 1; if (box.dataset.pages !== `${span}`) box.dataset.pages = span;   /* first, because the pages are as wide as this says (folio.css) */
    const style = getComputedStyle(flow), gap = parseFloat(style.columnGap) || 0, width = parseFloat(style.width) || 1;
    return { left: flow.getBoundingClientRect().left, gap, step: width + gap, pitch: (width + gap) / span };
  }
  const count = g => Math.max(1, Math.round((flow.scrollWidth + g.gap) / g.pitch));
  const first = el => { for (let e = el; e && e !== flow; e = e.parentElement) { const r = e.getClientRects()[0]; if (r) return r; } return null; };
  const last = el => { const r = el.getClientRects(); return r[r.length - 1] ?? first(el); };
  const col = (r, g) => r ? Math.max(0, Math.floor((r.left - g.left + 2) / g.pitch)) : 0;
  const pageOf = (el, g = lay()) => col(first(el), g);
  /** Shows these pages, at once. */
  function place(s, g = lay()) {
    cols = count(g); spread = Math.max(0, Math.min(Math.ceil(cols / span) - 1, s));
    flow.style.transform = spread ? `translateX(${-spread * g.step}px)` : '';
    /* What has the focus and is out of sight now gives it back: its letters would still be its own. */
    const at = document.activeElement; if (flow.contains(at) && Math.floor(pageOf(at) / span) !== spread) box.focus({ preventScroll: true });
    round(); spot(); turned();
  }
  /** What stands round the text: the numbers of the pages, and the corners that turn them. */
  function round() {
    const p = spread * span, [l, r] = box.querySelectorAll('.folio-low');
    l.querySelector('b').textContent = p + 1; r.querySelector('b').textContent = p + 1 < cols ? p + 2 : '';
    (span > 1 ? r : l).querySelector('small').textContent = cols > 1 ? `από ${cols}` : ''; if (span > 1) l.querySelector('small').textContent = '';
    $('.folio-turn.back').disabled = !spread && !ends[0]; for (const b of box.querySelectorAll('.folio-turn.next')) b.disabled = spread >= Math.ceil(cols / span) - 1 && !ends[1];
  }
  /** The first piece of the text in sight: it is what stays in sight when the text before it grows or shrinks. */
  function spot() {
    const all = folio.blocks(), p = spread * span, g = lay();
    let lo = 0, hi = all.length;
    while (lo < hi) { const m = lo + hi >> 1; if (col(last(all[m]), g) < p) lo = m + 1; else hi = m; }
    mark = all[lo] ? { el: all[lo], plus: Math.max(0, p - pageOf(all[lo], g)) } : null;
  }
  /** Something in the text has changed: a hint is open, an answer is judged, a machine has come alive. What he pressed last stays in sight, and else what he was reading. */
  function settle() {
    queued = false;
    if (gone || moving) return;
    const g = lay(), now = performance.now(), mine = held && held.el.isConnected && now - held.at < SETTLES ? held.el : null, to = sent && now < sent.till && sent.el?.isConnected !== false ? sent : mark?.el.isConnected ? mark : null;
    const n = count(g), p = mine ? pageOf(mine, g) : to?.el ? pageOf(to.el, g) + to.plus : to ? n - 1 : null;   /* sent to no piece of the text: to the last page, wherever that is now */
    if (p !== null && Math.floor(p / span) !== spread) place(Math.floor(p / span), g);
    else if (n !== cols) { cols = n; round(); turned(); }
  }
  const soon = () => { if (!queued) { queued = true; requestAnimationFrame(settle); } };
  const watch = new MutationObserver(list => { if (list.some(m => m.target !== flow || m.type !== 'attributes')) soon(); });
  watch.observe(flow, { subtree: true, childList: true, attributes: true, characterData: true });
  on(window, 'resize', () => { if (mark?.el.isConnected) { const g = lay(); place(Math.floor((pageOf(mark.el, g) + mark.plus) / span), g); } else place(spread); });

  /* ---------- Turning ---------- */
  /** The page of a place: a piece of the text, a number from 0, or one from the end (−1 is the last). For a moment after he was sent there the text may still settle, and the
      place stays in sight. */
  const where = t => {
    const g = lay(), el = t?.el ?? (t?.nodeType ? t : null), plus = t?.plus ?? 0;
    sent = el || t < 0 ? { el, plus, till: performance.now() + SETTLES } : null;
    return el ? pageOf(el, g) + plus : typeof t === 'number' ? t < 0 ? count(g) + t : t : 0;
  };
  /** A leaf goes over, if he wants things to move and the browser can take a picture of the pages (a view transition), and if this computer is not too weak for that: one where
      the game has gone down to its plainest picture (pace.js), or where the leaf itself was drawn in too few pictures twice. Else the pages are just there. */
  /** The leaf that is in the air lies down at once: a newer turn is here, or the book goes. */
  const cut = () => { if (moving) { moving.cut = true; moving.skipTransition(); } };
  async function go(to, way = 0) {
    if (gone) return;
    held = null;
    const fills = typeof to === 'function', p = fills ? 0 : where(to), s = Math.floor(p / span);
    way = fills ? way === 'auto' ? 0 : way : s === spread ? 0 : way === 'auto' ? Math.sign(s - spread) : way;
    /* Without a leaf and without a new text the pages are there before this gives back: a key that is held down turns one page for every time it speaks. */
    const put = fills ? async () => { const q = where(await to()); if (!gone) place(Math.floor(q / span)); } : () => place(s);
    if (!way || calm.matches || !document.startViewTransition || moving || jerky > 1 || detail.step === 'low') { cut(); return put(); }
    html.dataset.leaf = way > 0 ? 'next' : 'back'; html.dataset.leafPages = span;
    let seen = 0;
    const count = () => { if (moving === t) { seen++; requestAnimationFrame(count); } };
    const t = moving = document.startViewTransition(put), end = () => { if (moving !== t) return; moving = null; delete html.dataset.leaf; delete html.dataset.leafPages; if (seen && !t.cut) jerky = seen < FEW ? jerky + 1 : 0; soon(); };
    t.ready.then(() => requestAnimationFrame(count), () => { t.cut = true; }); t.finished.then(end, end);
    return t.updateCallbackDone.catch(() => {});   /* a newer turn has taken its place */
  }
  function turn(way, fast = false) {
    const to = spread + way;
    if (to < 0 || to >= Math.ceil(cols / span)) return void (over(way) === false || sound('page'));
    sound('page'); go(to * span, fast ? 0 : way);
  }

  /* ---------- Keys, mouse and fingers ---------- */
  const inside = el => !!el && box.contains(el);
  on(window, 'keydown', e => {
    e.stopImmediatePropagation();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat && !esc(e)) close(); return; }
    if (key(e)) return void e.preventDefault();
    const at = document.activeElement, field = inside(at) ? at.closest('input, textarea, select, [contenteditable]') : null, ticks = field?.matches('input:is([type=checkbox],[type=radio])');
    if (field && !ticks) return;
    if (e.code === 'Tab') return;
    if (ticks && /^(Arrow|Space)/.test(e.code)) return;
    if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && inside(at) && at.matches('button, a, summary, [tabindex="0"]')) return;
    const way = NEXT.includes(e.code) ? 1 : BACK.includes(e.code) ? -1 : 0;
    e.preventDefault();
    if (way) turn(way, e.repeat); else if (e.code === 'KeyB' && !e.repeat) close(); else if (e.code === 'Home') go(0, 'auto'); else if (e.code === 'End') go(-1, 'auto');
  }, true);
  for (const t of ['keyup', 'keypress']) on(window, t, e => e.stopImmediatePropagation(), true);
  /* Nothing that happens on the book reaches the picture behind it. */
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'wheel', 'mousedown', 'mouseup', 'click', 'contextmenu']) on(box, t, e => e.stopPropagation(), { passive: true });
  /* Whatever gets the focus is brought into sight: Tab walks through the whole text. */
  on(flow, 'focusin', e => { if (!moving && Math.floor(pageOf(e.target) / span) !== spread) go(e.target); });
  /* What he presses or writes in stays in sight while the text round it changes: a hint that opens, an answer that is judged. */
  const pressed = e => { const el = e.target.closest?.(PRESSED); if (el && flow.contains(el)) held = { el, at: performance.now() }; };
  on(box, 'click', pressed, true); on(box, 'input', pressed, true);
  /** The outer edge of a page, where nothing else is pressed. */
  const edge = e => {
    if (e.target.closest(PRESSED) || !getSelection().isCollapsed) return 0;
    const r = leaves.getBoundingClientRect(), zone = Math.max(44, r.width / span * .14), x = e.clientX - r.left;
    return x < zone ? -1 : x > r.width - zone ? 1 : 0;
  };
  on(box, 'click', e => {
    const b = e.target.closest('button');
    if (b?.classList.contains('folio-out')) return void close();
    if (b?.classList.contains('folio-turn')) return void turn(b.classList.contains('next') ? 1 : -1);
    if (b?.classList.contains('folio-ribbon')) return void back();
    if (b?.dataset.tab !== undefined && b.closest('.folio-tabs')) return void tab(b.dataset.tab);
    const side = e.target.closest('.folio-side');
    if (side) return void turn(side.classList.contains('r') ? 1 : -1);
    if (leaves.contains(e.target)) { const way = edge(e); if (way) turn(way); }
  });
  on(leaves, 'mousemove', e => { const way = edge(e); leaves.style.cursor = way > 0 ? 'e-resize' : way < 0 ? 'w-resize' : ''; });
  /* A press on a button does not take the focus away from the page. */
  on(box, 'pointerdown', e => { if (e.target.closest('.folio-tabs, .folio-turn, .folio-out, .folio-ribbon')) e.preventDefault(); });
  let from = null, wheeled = 0;
  const slides = (el, dx, dy) => { for (let p = el; p && p !== flow; p = p.parentElement) { const s = getComputedStyle(p); if (dx && p.scrollWidth > p.clientWidth + 4 && /auto|scroll/.test(s.overflowX) || dy && p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(s.overflowY)) return true; } return false; };
  on(box, 'pointerdown', e => { from = e.pointerType !== 'mouse' && !e.target.closest('button, input, textarea, label, summary, svg.machine, .run, .answer, .live') && !slides(e.target, 1, 0) ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null; });
  on(box, 'pointerup', e => { if (!from || from.id !== e.pointerId) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; from = null; if (Math.abs(dx) > 56 && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx < 0 ? 1 : -1); });
  on(box, 'pointercancel', () => { from = null; });
  on(box, 'wheel', e => { if (slides(e.target, 0, 1) || Math.abs(e.deltaY) < 8 || e.timeStamp - wheeled < 280) return; wheeled = e.timeStamp; turn(e.deltaY > 0 ? 1 : -1); }, { passive: true });

  /* ---------- It comes, and it goes ---------- */
  /* The back button of a phone shuts the book and not the game. */
  if (!history.state?.vivlio) history.pushState({ ...history.state, vivlio: 1 }, '');
  on(window, 'popstate', () => close());
  function close(now = false) {
    if (gone) return;
    gone = true; lies = null; cut(); watch.disconnect(); for (const off of offs) off();
    delete ui.dataset.reader; for (const e of under) e.inert = false;
    if (was?.isConnected) was.focus({ preventScroll: true });
    box.inert = true; box.classList.remove('on');
    const away = () => box.remove();
    if (now || calm.matches) away(); else { $('.folio-book').addEventListener('transitionend', away, { once: true }); setTimeout(away, 400); }
    shut();
  }
  ui.dataset.reader = ''; for (const e of under) e.inert = true;
  ui.append(box); void box.offsetWidth; box.classList.add('on'); box.focus({ preventScroll: true }); sound('page');

  const folio = lies = {
    flow, sheet, blocks: () => [...flow.children], go, pageOf: el => pageOf(el), endOf: el => col(last(el), lay()), close,
    get page() { return spread * span; }, get pages() { return cols; }, get span() { return span; },
    sees: el => Math.floor(pageOf(el) / span) === spread,
    top: () => mark,
    ends(before, after) { ends = [before, after]; round(); },
    head(l, r) { const [a, b] = box.querySelectorAll('.folio-top>span'); a.innerHTML = l ?? ''; b.innerHTML = r ?? ''; },
    read(part) { for (const s of box.querySelectorAll('.folio-stack')) s.style.setProperty('--f-read', Math.max(0, Math.min(1, part)).toFixed(3)); },   /* on the two of them, and not on the whole book: every piece of the text would be looked at again */
    tab(id) { for (const b of box.querySelectorAll('.folio-tabs button')) b.classList.toggle('on', b.dataset.tab === id); },
    ribbon(to) { ribbon.classList.toggle('away', !!to); ribbon.tabIndex = to ? 0 : -1; ribbon.querySelector('span').innerHTML = to?.label ?? ''; ribbon.style.setProperty('--f-way', to?.way < 0 ? -1 : 1); },
    theme(t) { if (t) box.dataset.theme = t; else delete box.dataset.theme; },
    wait(text) { const w = $('.folio-wait'); w.hidden = !text; w.textContent = text ?? ''; }
  };
  lay(); round();
  return folio;
}
