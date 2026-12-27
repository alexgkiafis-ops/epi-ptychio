/* What has been read and solved. It lies in the save of the game (src/game/save.js): same browser, same file when the player takes his progress along. Everything in it only
   grows, so two saves join by themselves. It is save.course('k25').book:

     at       'dfa-design#memory/3'                   where one was last: the chapter, the section, and which block of it the page begins with (leaves.js). Never the number of a
                                                      page: another edition has other numbers
     read     { 'dfa-design': { memory: 1 } }         the sections that were really read
     pages    { 'dfa-design': { 'memory/3': 1 } }     the pages of the open book that were, by what stands behind the # of their address, or 0 for the first
     marks    { n: 3, text: '["dfa-design#memory"]' } the pages that have a ribbon, in the order in which they got it. A ribbon can be taken off again, so it is one text (save.js)
     solved   { 'dfa-design/ends-ab': 2 }             2: he did it himself, 1: he looked at the solution first
     wrote    { 'dfa-design/ends-ab': 'a*b' }         what he has written there, as text
     ticks    { 'dfa-design/equal': '1011' }          what he had, point by point, of a proof on paper

     looks    0 to 3                                  how often the line about looking round has come. 3 also when he has done it
     search   1                                       he has seen where search moved
     card     1                                       he has seen the card that says he has it, and which key opens it
     from     'coast/gate'                            the station of the game he opened it at the last time (stations.js)

     parse(at) → { id, at, spot }: 'dfa-design', 'memory', '3'. Any of them may be ''
     keep.at()  keep.stand(at)      keep.from()  keep.come(station)      keep.card() → has he seen it?  keep.carded()      keep.read(id) → Set of sections      keep.seen(id, section)
     keep.turned(address) → was that page read?      keep.turn(address)      keep.marks() → [address…]      keep.mark([address…])      keep.solved(id, piece) → 0 | 1 | 2      keep.solve(id, piece, how)
     keep.text('wrote' | 'ticks', id, piece) → text | ''      keep.write('wrote' | 'ticks', id, piece, text)      keep.on(fn) → stop   something came from elsewhere
     theme() → 'light' | 'dark' | ''      theme('dark')       how he likes his paper: a matter of this browser and not of his progress */
import { save } from '../game/save.js';

export const parse = text => { const [id = '', at = '', spot = ''] = String(text ?? '').replace(/^#/, '').split(/[#/]/); return { id, at: decodeURIComponent(at), spot }; };

const mine = part => { const c = save.course('k25'), b = c.book ??= {}; return part ? b[part] ??= {} : b; };
const known = part => save.data.courses.k25?.book?.[part];

const leaf = address => { const [id, on] = address.split('#'); return [id, on || '0']; };

export const keep = {
  at: () => known('at') ?? '',
  stand(at) { if (keep.at() !== at) { mine().at = at; save.keep(); } },
  hint(key, limit = 1) {
    const n = known(key) ?? 0; if (n >= limit) return false;
    mine()[key] = n + 1; save.keep(); return true;
  },
  looked() { if (known('looks') !== 3) { mine().looks = 3; save.keep(); } },
  card: () => !!known('card'),
  carded() { if (!keep.card()) { mine().card = 1; save.keep(); } },
  from: () => known('from') ?? '',
  come(station) { if (keep.from() !== station) { mine().from = station; save.keep(); } },
  read: id => new Set(Object.keys(known('read')?.[id] ?? {})),
  seen(id, section) { const r = mine('read'); if (r[id]?.[section]) return false; (r[id] ??= {})[section] = 1; save.keep(); return true; },
  turned(address) { const [id, on] = leaf(address); return !!known('pages')?.[id]?.[on]; },
  turn(address) { const [id, on] = leaf(address), all = mine('pages'); if (all[id]?.[on]) return; (all[id] ??= {})[on] = 1; save.keep(); },
  marks() { try { const all = JSON.parse(known('marks')?.text ?? '[]'); return Array.isArray(all) ? all.filter(a => typeof a === 'string') : []; } catch { return []; } },
  mark(all) { const b = mine(); b.marks = { n: (known('marks')?.n ?? 0) + 1, text: JSON.stringify(all) }; save.keep(); },
  solved: (id, piece) => known('solved')?.[`${id}/${piece}`] ?? 0,
  solve(id, piece, how) { const s = mine('solved'), k = `${id}/${piece}`; if ((s[k] ?? 0) >= how) return; s[k] = how; save.keep(); },
  text: (part, id, piece) => known(part)?.[`${id}/${piece}`] ?? '',
  write(part, id, piece, text) { if (keep.text(part, id, piece) === text) return; mine(part)[`${id}/${piece}`] = text; save.keep(); },
  on: fn => save.on(fn)
};

const PLACE = 'study-project/book';
export function theme(want) {
  try { if (want !== undefined) localStorage.setItem(PLACE, JSON.stringify({ theme: want })); return JSON.parse(localStorage.getItem(PLACE) ?? '{}').theme ?? ''; } catch { return want ?? ''; }
}
