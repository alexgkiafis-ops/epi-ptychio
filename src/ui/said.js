/* What was said. Every line of talk is written down as it comes, in the conversation it belongs to, with the place and with
   what the player was asked to do at that moment. Two things read it: the talk box, which can turn back to the lines before
   in the conversation that is going on (speech.js), and the page «Τι ειπώθηκε», which shows all of this visit, the newest
   at the bottom, and under it what is wanted now. The page lies over the menu like the notebook. Style: style.css, «What was said».

   createRecord({ store, now }) → {
     add({ who, text, mine }, { where, task }) → the conversation it went into: { where, old, lines: [{ who, text, task, mine }] }
                    who: '' for a thought of the pigeon. mine: what the player answered. where: the name of the place.
                    task: the goal line then, or null. A new conversation begins in another place, and after APART seconds
                    in which nothing was on the screen. What was said several times in a row, one line or a few of them, stands there once
     rest()         the box is empty now: the silence is counted from here
     talk           the conversation that is going on, or null     talks   all of them, the oldest first
     clear()        everything is forgotten, also what is kept
   }
   The last LAST lines are kept in the browser, so a page that is loaded again still has them: they come back marked `old`.
   store: () => a localStorage. now: () => seconds.

   createSaid(root, { record, sound, shut, task }) → { open(), close(), reading }
     task(): { text, want, why, parts } as the goal stands now (goal.js), for the foot of the page. shut(): the player asked to close it.
     Keys while it is open, before the game sees them: Esc, Backspace or L closes, W S and the arrows scroll, Home and End jump. */
import { maths } from './maths.js';

const KEEP = 'study-project/said', APART = 8, MOST = 600, LAST = 60, AGAIN = 6;
const text = v => typeof v === 'string' ? v.slice(0, 2000) : '';

export function createRecord({ store = () => globalThis.localStorage, now = () => performance.now() / 1000 } = {}) {
  const talks = [];
  let open = null, last = -Infinity, count = 0;
  try {
    for (const t of JSON.parse(store().getItem(KEEP)) ?? []) {
      const lines = (Array.isArray(t?.lines) ? t.lines : []).filter(l => text(l?.text)).map(l => ({ who: text(l.who), text: text(l.text), task: text(l.task) || null, ...(l.mine && { mine: true }) }));
      if (lines.length) { talks.push({ where: text(t.where), old: true, lines }); count += lines.length; }
    }
  } catch { /* a private window, or something else wrote there: nothing came back */ }
  /** The end of it: whole conversations where they fit, and of the one that does not, its last lines. */
  const tail = n => {
    const out = [];
    for (let i = talks.length; i-- && n > 0;) { const lines = talks[i].lines.slice(-n); n -= lines.length; out.unshift({ where: talks[i].where, lines }); }
    return out;
  };
  const same = (a, b) => a.length === b.length && a.every((l, i) => l.who === b[i].who && l.text === b[i].text && !l.mine === !b[i].mine);
  /** Whoever presses E once too often hears the same again. The end of a conversation that repeats what stands right before it goes. */
  function once(lines) { for (let n = 1; n <= AGAIN && 2 * n <= lines.length; n++) if (same(lines.slice(-n), lines.slice(-2 * n, -n))) { lines.length -= n; count -= n; return; } }
  const keep = () => { try { store().setItem(KEEP, JSON.stringify(tail(LAST))); } catch { /* then it lasts as long as the page */ } };
  return {
    talks,
    get talk() { return open; },
    add(line, { where = '', task = null } = {}) {
      const t = now();
      if (!open || open.where !== where || t - last > APART) talks.push(open = { where, lines: [] });
      open.lines.push({ who: line.who ?? '', text: String(line.text ?? ''), task: task || null, ...(line.mine && { mine: true }) });
      last = Infinity;   /* it is on the screen: no silence yet */
      count++; once(open.lines);
      for (; count > MOST && talks[0] !== open;) count -= talks.shift().lines.length;
      keep();
      return open;
    },
    rest() { if (last === Infinity) last = now(); },
    clear() { talks.length = 0; open = null; count = 0; try { store().removeItem(KEEP); } catch { /* nothing was kept */ } }
  };
}

/** The page as HTML: one block for each conversation, and the task whenever it is another one than in the line before. */
export function roll(talks, now = null) {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let out = '', was = null, old = false, last = null;
  for (const t of talks) {
    if (!t.lines.length) continue;
    /* The same few words again after a while, and nothing in between: they stand there already. */
    const all = `${t.where} ${!!t.old} ${JSON.stringify(t.lines.map(l => [l.who, l.text]))}`;
    if (all === last) continue;
    last = all;
    if (!t.old && old) out += '<p class="since">Από εδώ και κάτω: αυτή τη φορά</p>';
    old = !!t.old;
    out += `<article${t.old ? ' class="old"' : ''}>${t.where || t.old ? `<h3>${esc([t.where, t.old ? 'πριν' : ''].filter(Boolean).join(' · '))}</h3>` : ''}`;
    t.lines.forEach((l, i) => {
      if (l.task && (l.task !== was || !i)) out += `<p class="task"><i></i><span>${maths(l.task)}</span></p>`;
      was = l.task;
      out += `<p class="line${l.mine ? ' mine' : l.who ? '' : ' thought'}">${l.who ? `<b>${esc(l.who)}</b>` : ''}<span>${maths(l.text)}</span></p>`;
    });
    out += '</article>';
  }
  if (!out) out = '<p class="nothing">Δεν έχει μιλήσει κανείς ακόμα. Ό,τι ειπωθεί γράφεται εδώ, για να το ξαναδιαβάσεις όποτε θέλεις.</p>';
  if (now?.text) out += `<section class="wanted"><h3>Τώρα</h3><p class="task"><i></i><span>${maths(now.text)}</span></p>${now.want ? `<p class="want">${maths(now.want)}</p>` : ''}${
    now.parts?.length ? `<ul>${now.parts.map(p => `<li${p.done ? ' class="done"' : ''}>${maths(p.text)}</li>`).join('')}</ul>` : ''}${now.why ? `<p class="why"><b>Γιατί</b> ${maths(now.why)}</p>` : ''}</section>`;
  return out;
}

export function createSaid(root, { record, sound, shut, task = () => null }) {
  let box = null, page = null, reading = false, before = null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const scroll = k => page.scrollBy({ top: k * page.clientHeight * .6, behavior: calm.matches ? 'auto' : 'smooth' });
  function build() {
    box = document.createElement('section');
    box.className = 'said'; box.inert = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'said-name');
    box.innerHTML = `<header><h2 id="said-name">Τι ειπώθηκε</h2>
        <p class="how" aria-hidden="true"><span><kbd>W</kbd><kbd>S</kbd> πάνω, κάτω</span></p>
        <button class="shut"><kbd aria-hidden="true">Esc</kbd><span>Πίσω</span></button>
      </header>
      <div class="roll" tabindex="-1"></div>`;
    page = box.querySelector('.roll');
    root.append(box);
    box.querySelector('.shut').onclick = () => shut();
    addEventListener('keydown', e => {
      if (!reading || e.ctrlKey || e.metaKey || e.altKey) return;
      const take = then => { e.preventDefault(); e.stopImmediatePropagation(); then(); };
      if (e.code === 'Escape' || e.code === 'Backspace' || e.code === 'KeyL') take(shut);
      else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'PageUp') take(() => scroll(-1));
      else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'PageDown' || e.code === 'Space' && !e.target.closest?.('button')) take(() => scroll(1));
      else if (e.code === 'Home') take(() => { page.scrollTop = 0; });
      else if (e.code === 'End') take(() => { page.scrollTop = page.scrollHeight; });
      else if (e.code === 'Tab') take(() => box.querySelector('.shut').focus());
      else if (/^Key[PNMEQ]$/.test(e.code)) take(() => {});   /* none of them may do behind the page what it does in the game */
    }, true);
  }
  return {
    open() {
      if (!box) build();
      page.innerHTML = roll(record.talks, task());
      if (reading) return;
      reading = true; before = document.activeElement;
      box.inert = false; box.classList.add('on'); root.dataset.said = '';
      page.focus({ preventScroll: true });
      page.scrollTop = page.scrollHeight;   /* the newest is at the bottom, and that is where one begins */
    },
    close() {
      if (!reading) return;
      reading = false;
      box.inert = true; box.classList.remove('on'); delete root.dataset.said;
      if (before?.isConnected) before.focus({ preventScroll: true });
      before = null;
    },
    get reading() { return reading; }
  };
}
