/* An automaton as strokes: the svg of the book, for what is printed and for what the reader draws himself. The measures are those of src/ui/drawing.js, which finds the
   places. No page.

     seated(states, place?) → id → [column, row]     from the lines of `place:`, or from as many as there are
     placed(d) → the states as layout() of drawing.js wants them          d: { machine, names?, notes?, seats?, missing? }, as machines.js gives it
     strokes(d, { free, on }) → { inside, view, wide, L }      free: room for every arrow there may ever be, so that nothing jumps while somebody draws. on: the L of the
                  last time, when only arrows have changed since: then nothing has to be measured again
     machine(d) → <svg class="machine">. Its parts carry names for whoever brings it to life:
          g.state[data-q] (.final .open)   g.arrow[data-from][data-to][data-l="a b"] with path.line and path.tip   path.start   g.token   g.hole: what is asked for
     aloud(d) → the same in words */
import { layout, along } from '../ui/drawing.js';
import { plain, safe } from '../ui/maths.js';
import { idOf, signOf } from './names.js';

const GAP = 5.9, R = 1.7, U = 100, HEAD = 30, K = U / R;
const n = v => +(v * K).toFixed(1), at = p => `${n(p[0] ?? p.x)} ${n(p[1] ?? p.y)}`, line = pts => 'M' + pts.map(at).join('L');
const label = l => l === '' ? 'ε' : l;

export function placed(d) {
  const seats = d.seats ?? seated(d.machine.states), all = Object.values(seats), rows = Math.max(...all.map(s => s[1])), cols = Math.max(...all.map(s => s[0])), beside = (x, y) => all.some(s => s[0] === x && s[1] === y);
  /* A loop stands where nobody is: above in the first row, below in the last, at the side in between. */
  const loop = ([x, y]) => y === 0 ? 0 : y === rows ? 180 : x === cols || !beside(x + 1, y) ? 90 : 270, noted = Object.keys(d.notes ?? {}).length > 0;
  return d.machine.states.map(id => { const s = seats[id] ?? [0, 0]; return { id, name: d.names?.[id] ?? signOf(id), note: d.notes?.[id], x: s[0] * GAP, y: s[1] * (noted ? GAP + .8 : GAP - .3), loop: loop(s) }; });
}
/** The strokes of an automaton as text, piece by piece: machine() puts them together, and so does whoever lets the reader draw (live/editor.js). */
export function strokes(d, { free = false, on = null } = {}) {
  const m = d.machine, sort = l => { const i = m.alphabet.indexOf(l); return i < 0 ? 99 : i; }, all = new Map();
  for (const [p, l, q] of m.moves) { const k = `${p}>${q}`; if (!m.states.includes(p) || !m.states.includes(q)) continue; if (!all.has(k)) all.set(k, { from: p, to: q, letters: [] }); if (!all.get(k).letters.includes(l)) all.get(k).letters.push(l); }
  const L = on ?? layout({ states: placed(d), alphabet: m.alphabet.length ? m.alphabet : ['a'], r: R, turn: 13, pad: .25, may: free ? null : [...all.values()].map(a => [a.from, a.to]) });
  const tip = (pts, long) => { const e = along(pts, long), b = along(pts, Math.max(0, long - R * .2)), a = Math.atan2(e.y - b.y, e.x - b.x), p = t => `${(n(e.x) - Math.cos(a + t) * HEAD).toFixed(1)} ${(n(e.y) - Math.sin(a + t) * HEAD).toFixed(1)}`; return `M${p(.48)}L${n(e.x)} ${n(e.y)}L${p(-.48)}`; };
  const text = t => { let out = ''; const all = [...String(t).matchAll(/([^_]+)(?:_(\d+))?/g)]; all.forEach(([, base, low], i) => { out += safe(base) + (low ? `<tspan class="sub" dy="13">${low}</tspan>${i < all.length - 1 ? '<tspan dy="-13">\u200b</tspan>' : ''}` : ''); }); return out; };
  const arrows = [...all.values()].map(a => {
    a.letters.sort((x, y) => sort(x) - sort(y));
    const way = L.route(a.from, a.to), shown = a.letters.map(label), spot = L.label(a.from, a.to, [...shown.join('')]);
    return `<g class="arrow" data-from="${safe(a.from)}" data-to="${safe(a.to)}" data-l="${safe(shown.join(' '))}"><path class="line" d="${line(way.pts)}"/><path class="tip" d="${tip(way.pts, way.length)}"/><text x="${n(spot.x)}" y="${(n(spot.y) + 14).toFixed(1)}">${shown.map(l => `<tspan data-l="${safe(l)}">${safe(l)}</tspan>`).join(', ')}</text></g>`;
  });
  const holes = (d.missing?.arrows ?? []).map(([p, l]) => { const t = L.stub(p, label(l)); return t ? `<g class="hole" data-from="${safe(p)}" data-l="${safe(label(l))}"><path class="line" d="${line(t.pts)}"/><text x="${n(t.label.x)}" y="${n(t.label.y) + 14}">${safe(label(l))}</text><circle cx="${n(t.ask.x)}" cy="${n(t.ask.y)}" r="${n(t.ask.r)}"/><text class="asks" x="${n(t.ask.x)}" y="${n(t.ask.y) + 14}">?</text></g>` : ''; });
  const circles = L.states.map(s => `<g class="state${m.finals.includes(s.id) ? ' final' : ''}${d.missing?.finals?.includes(s.id) ? ' open' : ''}" data-q="${safe(s.id)}" transform="translate(${n(s.x)} ${n(s.y)})"><circle class="rim" r="${U}"/><circle class="twice" r="83"/><text class="name" y="17"${[...s.name.replace(/_/g, '')].length > 4 ? ` textLength="${Math.min(150, [...s.name].length * 22)}" lengthAdjust="spacingAndGlyphs"` : ''}>${text(s.name)}</text>${s.tag ? `<text class="note" x="${n(s.tag.x - s.x)}" y="${n(s.tag.y - s.y) + 12}">${safe(s.note)}</text>` : ''}</g>`);
  const first = L.state(m.start), { box } = L;
  return { L, inside: `${arrows.join('')}${holes.join('')}${first ? `<path class="start" d="${line(first.mark.pts)}"/>` : ''}${circles.join('')}<g class="token"><circle r="21"/></g>`, view: `${n(box.x)} ${n(box.y)} ${n(box.w)} ${n(box.h)}`, wide: +(box.w / R).toFixed(2) };
}
export function machine(d) { const s = strokes(d); return `<svg class="machine" viewBox="${s.view}" style="--w:${s.wide}" role="img" aria-label="${safe(aloud(d))}">${s.inside}</svg>`; }
/** The same in words, for whoever does not see it. */
export function aloud(d) {
  const m = d.machine, q = id => plain(d.names?.[id] ?? signOf(id));
  return `Αυτόματο με ${m.states.length} ${m.states.length === 1 ? 'κατάσταση' : 'καταστάσεις'}. Αρχική ${m.start === null ? 'καμία' : q(m.start)}. Τελικές: ${m.finals.map(q).join(', ') || 'καμία'}. ${m.moves.map(([p, l, r]) => `Από ${q(p)} με ${label(l)} στην ${q(r)}`).join('. ')}.`;
}

/* Up to three in a row, because more do not fit on a phone. The rows are read like a snake, so that neighbours stay neighbours. */
const ROWS = { 1: ['0'], 2: ['0 1'], 3: ['0 1 2'], 4: ['0 1', '3 2'], 5: ['0 1 2', '4 . 3'], 6: ['0 1 2', '5 4 3'], 7: ['0 1 2', '5 4 3', '6'], 8: ['0 1 2', '5 4 3', '6 7'] };
export function seated(states, place = null, complain = () => {}) {
  const seats = {}, rows = (place ?? []).filter(l => l.text.trim());
  if (rows.length) {
    rows.forEach((l, y) => l.text.trim().replace(/\{[^}]*\}|\([^)]*\)/g, t => t.replace(/\s/g, '')).split(/\s+/).forEach((n, x) => { const id = idOf(n.replace(/^\((.*)\)$/, '$1')); if (/^[.·-]$/.test(n)) return; if (!states.includes(id)) complain(l.line, `Στο place: υπάρχει η ${n}, που δεν είναι κατάσταση.`, `Καταστάσεις: ${states.join(', ')}. Το κενό γράφεται με τελεία.`); else seats[id] = [x, y]; }));
    for (const q of states) if (!seats[q]) complain(rows[0].line, `Στο place: λείπει η ${q}.`, 'Γράψε όλες τις καταστάσεις, μία φορά την καθεμία.');
  }
  const plan = ROWS[states.length] ?? Array.from({ length: Math.ceil(states.length / 3) }, (_, y) => { const r = [0, 1, 2].map(x => 3 * y + x).map(i => i < states.length ? i : '.'); return (y % 2 ? r.reverse() : r).join(' '); });
  if (states.some(q => !seats[q])) plan.forEach((r, y) => r.split(' ').forEach((i, x) => { if (i !== '.') seats[states[i]] = [x, y]; }));
  return seats;
}
