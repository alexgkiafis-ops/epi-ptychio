/* The book of the course in the open book that the pigeon holds (src/ui/folio.js). A chapter is one text that flows from page to page, and after its last page comes the
   chapter after it: the contents first, then every chapter, then the glossary. Its look in there: book.css, «In the game». What it shares with the page on its own
   address (page.js) is in reading.js.

     hold({ at, left, sound, shut }) → { go(at), close() }
       at      'dfa-design#memory', 'dfa-design', 'lexiko#automato', '' for where he was last: the very page (or the contents, the first time). A chapter he was
               reading already opens at the very page too
       left    'proofs#cases/2.4': where he had been reading, when the game opens another chapter for him. The ribbon hangs out there, and a press on it goes back
       shut()  after it has gone down

   The ribbon marks where he reads. Whoever follows a link, a tab or a word he looked for leaves it behind: its end hangs out of the book with «Είχες μείνει στο …» on it, and
   a press goes back there. It stays behind until he does, or comes there by himself, or shuts the book. Where he has only looked something up, without turning a page, he
   has not been reading: from there it is not moved.
   Where he is, is written down as 'dfa-design#memory/3.2+1': the chapter, the section, and the very piece of text (the third thing in the article, the second in that, one
   page after its first), so that the same page is there again after a reload and on another screen.
   A section counts as read when its end was in sight and he stayed on its pages as long as it takes to read it fast.
   Keys of its own: / looks for a word, and Esc shuts that again. The others are the book's (folio.js). */
import { openFolio } from '../ui/folio.js';
import { CHAPTERS, fetchSoon, forget, load, words } from './library.js';
import { keep, parse, theme } from './keep.js';
import { alive, BOX, by, dress, finder, leads, listed, solutions, state } from './reading.js';
import { contents, heading, lexicon, nameOf, PARTS } from './shell.js';
import { maths } from '../ui/maths.js';

const HASTE = 9, IDLE = 60, SOON = 700;   /* words that nobody reads faster in a second. Seconds without a move after which nobody sits there. ms before the place is written down */
const SHORT = { 'Πριν αρχίσεις': 'Πριν', 'Στο τέλος': 'Τέλος' }, TABS = [{ id: '', label: 'Περιεχόμενα', icon: 'all', word: true, short: '' }, ...PARTS.map(([p], i) => ({ id: `part-${i}`, label: p === 'Στο τέλος' ? 'Διαγωνίσματα' : p, short: SHORT[p] ?? p.replace('Θέμα ', 'Θ') })), null, { id: 'find', label: 'Ψάξε', icon: 'find', word: true, short: '', tool: true }, { id: 'lamp', label: 'Σκούρο ή ανοιχτό χαρτί', icon: 'lamp', tool: true }];
const order = () => ['', ...CHAPTERS.map(c => c.id), 'lexiko'];

export function hold({ at = '', left = '', sound = () => {}, shut = () => {} } = {}) {
  let here = { id: null, at: '' }, turn = 0, live = null, gone = false, box = null, found = [], ribbon = null, came = '', later = 0, moved = Date.now(), inSight = [];
  const folio = openFolio({ kind: 'vivlio', label: 'Το βιβλίο της Κ25', tabs: TABS, theme: theme(), sound, key, esc: e => unfind() || !!live?.key?.(e), over, turned, tab, back, shut() { remove(); shut(); } });
  const { flow, sheet } = folio, $ = q => flow.querySelector(q), $$ = q => [...flow.querySelectorAll(q)];
  folio.blocks = () => [...(flow.firstElementChild?.children ?? [])].flatMap(e => e.matches('section') && e.children.length ? [...e.children] : [e]);

  /* ---------- Where one is ---------- */
  const article = () => flow.firstElementChild, chapter = () => CHAPTERS[by(here.id)];
  /** The very piece of the text, as two numbers and how many pages after its first: '3.2+1'. */
  const spotOf = ({ el, plus }) => { const a = article(), own = el.parentElement === a ? el : el.parentElement; return own?.parentElement === a ? `${[...a.children].indexOf(own)}${own === el ? '' : `.${[...own.children].indexOf(el)}`}+${plus}` : ''; };
  const atSpot = spot => { const m = /^(\d+)(?:\.(\d+))?\+(\d+)$/.exec(spot), own = m && article()?.children[m[1]], el = own && (m[2] === undefined ? own : own.children[m[2]]); return el ? { el, plus: +m[3] } : null; };
  const place = () => { const top = folio.top(), sec = top?.el.closest('.chapter>section[id]'), spot = top ? spotOf(top) : ''; return `${here.id}${sec || spot && spot !== '0+0' ? `#${sec?.id ?? ''}` : ''}${spot && spot !== '0+0' ? `/${spot}` : ''}`; };
  const named = id => { const c = CHAPTERS[by(id)]; return c ? `${c.number}: ${maths(c.short)}` : id === 'lexiko' ? 'Λεξικό' : ''; };

  /** Goes to a place. way: a leaf goes over for it, forwards (1) or backwards (−1). jump: he leaves where he reads, and the ribbon stays there. */
  async function go(target, { way = 0, jump = false, first = false } = {}) {
    const want = typeof target === 'string' ? parse(target) : { spot: '', ...target }, mine = ++turn, from = here.id && here.id !== 'wait' ? place() : '';
    if (want.id && want.id !== 'lexiko' && by(want.id) < 0) { want.at = want.id; want.id = ''; }   /* not written yet, or never heard of: the contents, at its line */
    const c = CHAPTERS[by(want.id)], same = want.id === here.id;
    const there = () => {
      const el = atSpot(want.spot) || want.at && flow.querySelector(`[id="${CSS.escape(want.at)}"]`) || want.part !== undefined && $$('.part')[want.part] || null, one = el?.el ?? el;
      for (let d = one?.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
      if (one && !one.matches('section, .part') && !want.spot) { one.classList.remove('shown-now'); void one.offsetWidth; one.classList.add('shown-now'); }
      return el ?? (want.end ? -1 : 0);
    };
    if (jump && (chapter() || here.id === 'lexiko') && (!ribbon || from !== came)) ribbon = { at: from, id: here.id };
    if (same) { unfind(); await folio.go(there(), way || 'auto'); came = place(); return; }
    /* A slip says that it is on its way: at once the first time, when the pages are still empty, and else only if the line is slow. */
    const waits = () => { if (mine === turn && !gone) folio.wait('Ανοίγει…'); }, slow = first ? void waits() : setTimeout(waits, 350);
    try {
      const got = want.id === 'lexiko' ? await words() : want.id ? await load(want.id) : null;
      if (mine !== turn || gone) return;
      const i = order().indexOf(want.id), was = order().indexOf(here.id);
      await folio.go(async () => {
        clearTimeout(slow); folio.wait(null); unfind(); live?.remove(); live = null;
        flow.innerHTML = !want.id ? contents(CHAPTERS, state()) : want.id === 'lexiko' ? lexicon(got, CHAPTERS) : got.html;
        here = { id: want.id, at: want.at };
        /* Everything that works in it is there before the pages are counted: a piece that came alive later would push every page after it. */
        if (c) { dress(flow, c); live = await alive(article(), c.id, got.pieces, { sound, whole: true, still: () => mine === turn && !gone }); await live?.ready; }
        return there();
      }, first ? 0 : way || (was >= 0 ? Math.sign(i - was) : 0));
      if (mine !== turn || gone) return;
      came = place();
      if (c) { keep.stand(place()); setTimeout(() => { if (!gone) for (const d of [1, -1]) fetchSoon(CHAPTERS[by(c.id) + d]?.id); }, 1500); }
    } catch (e) {
      if (mine !== turn || gone) return;
      console.error(e); clearTimeout(slow); folio.wait(null);
      flow.innerHTML = '<main class="contents"><p class="wait">Το κεφάλαιο δεν ήρθε. Μάλλον φταίει το δίκτυο.</p><p><button class="go" type="button" data-again>Ξαναδοκίμασε</button></p></main>'; here = { id: 'wait', at: '', want }; folio.go(0);
    }
  }
  /** Where the ribbon lies from here: before (−1) or after (1). */
  const wayTo = r => { const all = order(), d = all.indexOf(r.id) - all.indexOf(here.id), el = !d && atSpot(parse(r.at).spot); return Math.sign(d || (el ? folio.pageOf(el.el) + el.plus - folio.page : -1)) || -1; };
  function back() { if (!ribbon) return; const r = ribbon; ribbon = null; go(r.at, { way: wayTo(r) }); }
  /** Past the last page of a chapter comes the next one, and before its first the end of the one before. */
  function over(way) {
    const all = order(), i = all.indexOf(here.id), next = i < 0 ? undefined : all[i + way];
    if (next === undefined) return false;
    go({ id: next, at: '', end: way < 0 }, { way });
  }

  /* ---------- What stands round the pages, and what is written down ---------- */
  function turned() {
    moved = Date.now();
    const c = chapter(), all = order(), i = Math.max(0, all.indexOf(here.id)), top = folio.top(), sec = top?.el.closest('.chapter>section[id]');
    folio.read((i + (folio.page + folio.span) / Math.max(folio.span, folio.pages)) / all.length); folio.ends(i > 0, i < all.length - 1);
    folio.tab(c ? `part-${PARTS.findIndex(([p]) => p === c.part)}` : here.id === 'lexiko' ? `part-${PARTS.length - 1}` : here.id === '' ? '' : null);
    if (ribbon?.at === place()) ribbon = null;   /* he has come back to it by himself */
    folio.ribbon(ribbon && { label: `Είχες μείνει στο ${named(ribbon.id)}`, way: wayTo(ribbon) });
    /* Over the left page the chapter, over the right one the section that is read there. */
    const secs = c ? $$('.chapter>section[id]') : [], last = folio.page + folio.span - 1;
    inSight = secs.map(el => ({ el, from: folio.pageOf(el), to: folio.endOf(el) })).filter(s => s.to >= folio.page && s.from <= last).map(s => ({ el: s.el, ends: s.to <= last }));
    const shown = inSight.at(-1)?.el ?? sec, s = c?.sections.find(s => s.id === shown?.id);
    folio.head(c ? `<b>${c.number}</b> · ${maths(c.short)}` : here.id === 'lexiko' ? 'Λεξικό' : 'Το βιβλίο της Κ25', s ? `${s.no} ${heading(s.title)}` : c ? maths(c.part) : 'Θεωρία Υπολογισμού');
    for (const a of $$('.sections a')) if (a.dataset.at === sec?.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    rolls();
    clearTimeout(later); if (c) later = setTimeout(() => { if (!gone && chapter() === c) { keep.stand(place()); here.at = folio.top()?.el.closest('.chapter>section[id]')?.id ?? ''; } }, SOON);
  }
  /** A table or a drawing that is higher than a page rolls inside it: it is marked while there is more of it below. */
  const rolls = () => { for (const el of $$('.table, .stage')) el.classList.toggle('more', el.scrollHeight - el.clientHeight - el.scrollTop > 8); };
  flow.addEventListener('scroll', rolls, { capture: true, passive: true });
  /** Once a second: whoever sits here is reading what is in sight. */
  function measure() {
    const c = chapter();
    if (!c || document.hidden || Date.now() - moved > IDLE * 1000) return;
    for (const { el, ends } of inSight) {
      el.spent = (el.spent ?? 0) + 1; el.words ??= (el.innerText.match(/\S+/g) ?? []).length; if (ends) el.over = true;
      if (el.over && el.spent >= Math.min(90, el.words / HASTE) && keep.seen(c.id, el.id)) $$('.sections a').find(a => a.dataset.at === el.id)?.classList.add('read');
    }
  }
  const clock = setInterval(measure, 1000);

  /* ---------- Looking for a word: a slip over the page ---------- */
  async function find() {
    if (box) return void box.querySelector('input').focus();
    box = document.createElement('div'); box.className = 'search'; box.setAttribute('role', 'search'); box.innerHTML = BOX;
    sheet.append(box); const input = box.querySelector('input'), list = box.querySelector('ol'); input.focus({ preventScroll: true });
    const look = await finder(), show = () => { found = look(input.value); list.innerHTML = listed(found, input.value.trim()); };
    input.oninput = show; show();
  }
  const unfind = () => { if (!box) return false; box.remove(); box = null; found = []; return true; };

  /* ---------- Fingers, mouse and keys ---------- */
  sheet.addEventListener('click', e => {
    moved = Date.now();
    const b = e.target.closest('button'), a = e.target.closest('a');
    if (b && 'shut' in b.dataset) return void unfind();
    if (b && 'again' in b.dataset) return void go(here.want ?? '');
    if (!a) return;
    e.preventDefault();
    if (a.dataset.found) return void go(found[a.dataset.found].go, { jump: true });
    if (a.closest('.resume') && keep.at()) return void go(keep.at(), { jump: true });
    if (a.closest('.whole')) return void Promise.all(CHAPTERS.map(c => load(c.id))).then(all => { if (!gone) { paper(all.map(c => c.html).join('')); print(); } }, console.error);
    const to = leads(a, here.id);
    if (to) go(to, { jump: true });
  });
  function key(e) {
    moved = Date.now();
    const on = document.activeElement;
    if (box?.contains(on)) { if (e.key !== 'Enter' || !found[0] || !on.matches('input')) return false; go(found[0].go, { jump: true }); return true; }
    if (on?.closest?.('input, textarea, select, [contenteditable]')) return false;
    if (live?.key?.(e)) return true;
    if (e.key === '/') { find(); return true; }
    return false;
  }
  function tab(id) {
    if (id === 'find') return void (unfind() || find());
    if (id === 'lamp') { const next = (theme() || 'light') === 'dark' ? 'light' : 'dark'; theme(next); folio.theme(next); return; }
    go(id ? { id: '', at: '', part: +id.slice(5) } : '', { jump: true });
  }
  /* ---------- On paper ---------- */
  /** The printer gets no open book but a plain sheet beside the game (book.css, «On paper»): the chapter he reads, as it stands, or all of them. It goes when the printer has it. */
  let sheets = null;
  function paper(html) {
    unpaper(); sheets = Object.assign(document.createElement('div'), { className: 'vivlio-in for-paper' });   /* the fence round it: the rules of the game end here too */
    sheets.innerHTML = `<div class="vivlio"><div class="whole-book">${html}</div></div>`; solutions(sheets); document.body.append(sheets);
  }
  const unpaper = () => { sheets?.remove(); sheets = null; }, ahead = () => { if (!sheets && chapter()) paper(article().outerHTML); };
  addEventListener('beforeprint', ahead); addEventListener('afterprint', unpaper);
  function remove() { gone = true; turn++; clearTimeout(later); clearInterval(clock); if (chapter() && folio.top()) keep.stand(place()); live?.remove(); live = null; stop(); forget(); unpaper(); removeEventListener('beforeprint', ahead); removeEventListener('afterprint', unpaper); }
  const stop = keep.on(why => { if (why === 'tab' || why === 'merge' || why === 'reset') { const c = chapter(); if (c) dress(flow, c); } });

  /* ---------- Begin ---------- */
  /* The chapter that the game asks for, and in it the very page if he was reading that chapter already. */
  const last = parse(keep.at()), asked = parse(at), begin = at && !(asked.id === last.id && !asked.at) ? asked : last, was = parse(left);
  if (CHAPTERS[by(was.id)] && was.id !== begin.id) ribbon = { at: left, id: was.id };
  go(begin, { first: true });
  return { go: at => go(at, { jump: true }), close: () => folio.close() };
}
