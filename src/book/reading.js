/* What reading the book is, wherever it is read: on its own address as a page that scrolls (page.js), and in the open book that the pigeon holds in the game (held.js).

     by(id) → its place in CHAPTERS, −1 if there is none
     state() → what the contents show of this reader (contents() of shell.js)
     dress(root, chapter)        a chapter as this reader left it: what he has read and solved, what he has lived through, and his own drawings
     alive(article, id, pieces, { sound, whole, still }) → Promise of { key(e), remove(), ready } | null    what works in it (src/book/live). whole: all of it at once. still(): is it still wanted?
     finder() → Promise of look(text) → [{ html, go }…]           the nine best places for a word: terms, signs, titles
     BOX   the box that looks for a word, as HTML        listed(found, text) → the list under it, as HTML: every line an <a data-found="its number">
     leads(a, here) → { id, at } | null                            where a link of the text leads, from the chapter with the id here
     solutions(root)             for paper: what is under each problem on the screen stands at the end of its chapter, hints, solutions, and what the corrector wants to see */
import { CHAPTERS, PLAN, words } from './library.js';
import { keep, parse } from './keep.js';
import { lived, mine } from './lived.js';
import { slug } from './names.js';
import { heading, nameOf } from './shell.js';
import { maths, safe } from '../ui/maths.js';

export const by = id => CHAPTERS.findIndex(c => c.id === id);

const readOf = c => { const got = keep.read(c.id), n = c.sections.filter(s => got.has(s.id)).length; return !got.size ? 'none' : n >= c.sections.length ? 'all' : 'some'; };
export const state = () => ({ plan: PLAN, read: id => readOf(CHAPTERS[by(id)]), solved: id => CHAPTERS[by(id)].problems.filter(p => p.kind === 'problem' && keep.solved(id, p.id) === 2).length, lived: id => lived(CHAPTERS[by(id)].lived), here: keep.at() ? parse(keep.at()) : null });

export function dress(root, c) {
  const got = keep.read(c.id);
  for (const a of root.querySelectorAll('.sections a')) a.classList.toggle('read', got.has(a.dataset.at));
  for (const p of c.problems) if (keep.solved(c.id, p.id) === 2) root.querySelector(`[id="${p.id}"]`)?.setAttribute('data-done', '');
  for (const g of root.querySelectorAll('.game[data-skills]')) {
    const was = lived(g.dataset.skills); g.classList.toggle('waiting', !was); g.classList.toggle('lived', was);
    if (!g.querySelector('.when')) g.querySelector('.label')?.insertAdjacentHTML('afterend', '<span class="when"></span>'); const w = g.querySelector('.when'); if (w) w.textContent = was ? 'Το έζησες.' : 'Δεν το έχεις ζήσει ακόμα.';
    const h = g.closest('.chapter>section')?.querySelector('h2'); if (was && h && !h.querySelector('.lived')) h.insertAdjacentHTML('beforeend', '<i class="lived" role="img" aria-label="Το έζησες στο παιχνίδι"></i>');
    const m = was && mine(g.dataset.skills); if (m && !g.previousElementSibling?.matches('.mine')) { const f = document.createElement('figure'); f.className = 'mine'; f.innerHTML = `${m.html}<figcaption>${maths(m.caption ?? 'Το δικό σου')}</figcaption>`; g.before(f); }
  }
}

export async function alive(article, id, pieces, { sound, whole = false, still = () => true }) {
  if (!article || !Object.keys(pieces ?? {}).length) return null;
  const { enliven } = await import('./live/index.js');
  return still() ? enliven(article, pieces, { id, keep, sound, whole }) : null;
}

export async function finder() {
  const all = await words().catch(() => ({ terms: [], signs: [] })), places = CHAPTERS.flatMap(c => [{ key: slug(c.title), html: `<b>${maths(nameOf(c))}</b>`, go: c.id }, ...c.sections.map(s => ({ key: slug(s.title), html: `<b>${heading(s.title)}</b> <small>${s.no}</small>`, go: `${c.id}#${s.id}` }))]);
  const items = [...all.terms.map(t => ({ key: `${t.slug} ${slug(t.en)}`, html: `<b>${maths(t.lemma)}</b>${t.en ? ` <small lang="en">${safe(t.en)}</small>` : ''}<span>${t.html}</span>`, go: `${t.at.chapter}${t.at.id ? `#${t.at.id}` : ''}` })), ...all.signs.map(s => ({ key: s.sign.replace(/`/g, ''), sign: true, html: `<b>${maths(s.sign.replace(/`/g, ''))}</b><span>${s.html}</span>`, go: `${s.chapter}${s.id ? `#${s.id}` : ''}` })), ...places];
  return text => {
    const raw = text.trim(), q = slug(raw);
    return !raw ? [] : items.map(x => { const at = x.sign ? x.key.includes(raw) ? x.key === raw ? 0 : 2 : -1 : !q ? -1 : x.key.startsWith(q) ? 0 : x.key.includes(`-${q}`) || x.key.includes(` ${q}`) ? 1 : x.key.includes(q) ? 3 : -1; return { x, at }; }).filter(r => r.at >= 0).sort((a, b) => a.at - b.at).slice(0, 9).map(r => r.x);
  };
}
/** The list under the box that looks for a word. */
export const listed = (found, raw) => found.map((x, i) => `<li><a href="#" data-found="${i}">${x.html.replace(/<\/?a\b[^>]*>/g, '')}</a></li>`).join('') || (raw ? '<li class="none">Δεν βρήκα τίποτα. Δοκίμασε την αρχή της λέξης.</li>' : '');
export const BOX = '<label class="sr" for="book-find">Ψάξε στο βιβλίο</label><input type="text" id="book-find" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Όρος, σημάδι ή τίτλος"><button class="quiet" type="button" data-shut>Κλείσε</button><ol aria-live="polite"></ol>';

export function leads(a, here) {
  const m = /^(\.\/|\.\.\/)?(?:([a-z0-9-]+)\/)?(?:#(.*))?$/.exec(a.getAttribute('href') ?? '');
  return m && { id: m[2] ?? (m[1] ? '' : here), at: decodeURIComponent(m[3] ?? '') };
}

export function solutions(root) {
  for (const a of root.querySelectorAll('.chapter')) {
    if (a.querySelector('.solutions')) continue;
    const all = [...a.querySelectorAll('.problem, .try')].map(p => { const s = p.querySelector('.solution'), n = p.querySelector('.label')?.innerHTML ?? '', h = p.querySelector('h3')?.innerHTML; if (!s) return ''; const inside = [...s.children].filter(x => x.tagName !== 'SUMMARY').map(x => x.outerHTML).join(''); if (!inside) return ''; const hints = [...p.querySelectorAll('.hint>div')].map(x => `<li>${x.innerHTML}</li>`).join(''); return `<article><p class="label">${n}</p>${h ? `<h3>${h}</h3>` : ''}${hints ? `<ol class="hint-list">${hints}</ol>` : ''}${inside}</article>`; }).join('').replace(/ (id|data-live)="[^"]*"/g, '');
    if (all) a.insertAdjacentHTML('beforeend', `<section class="solutions" aria-hidden="true"><h2>Υποδείξεις και λύσεις</h2>${all}</section>`);
  }
}
