/* An automaton as strokes: the svg of the book, for what is printed and for what the reader draws himself. The measures are those of src/ui/drawing.js. Where the arrows, the letters
   and the notes find room says room.js: no word lies on anything. Where they find none the rows move apart, and never the columns, because a phone is not wider. No page.

     seated(states, place?) → id → [column, row]     from the lines of `place:`, or from as many as there are
     placed(d) → the states as layout() of drawing.js wants them          d: { machine, names?, notes?, seats?, missing? }, as machines.js gives it
     strokes(d, { free, on }) → { inside, view, wide, L }      free: room for every arrow there may ever be, so that nothing jumps while somebody draws. on: the L of the
                  last time, when only arrows have changed since: then nothing has to be measured again. d.wait: [[from, letter]…] arrows that may come, to whatever circle
     machine(d) → <svg class="machine">. Its parts carry names for whoever brings it to life:
          g.state[data-q] (.final .open)   g.arrow[data-from][data-to][data-l="a b"] with path.line and path.tip   path.start   g.token   g.hole: what is asked for
     aloud(d) → the same in words */
import { layout } from '../ui/drawing.js';
import { plain, safe } from '../ui/maths.js';
import { idOf, signOf } from './names.js';
import { room, ROW } from './room.js';

const GAP = 5.9, R = 1.7, U = 100, K = U / R, PAD = 15;
const n = v => +v.toFixed(1), line = pts => 'M' + pts.map(p => `${n(p[0])} ${n(p[1])}`).join('L');
const label = l => l === '' ? 'ε' : l;

export function placed(d, more = 0) {
  const seats = d.seats ?? seated(d.machine.states), all = Object.values(seats), rows = Math.max(...all.map(s => s[1])), cols = Math.max(...all.map(s => s[0])), beside = (x, y) => all.some(s => s[0] === x && s[1] === y);
  /* A loop stands where nobody is: above in the first row, below in the last, at the side in between. */
  const loop = ([x, y]) => y === 0 ? 0 : y === rows ? 180 : x === cols || !beside(x + 1, y) ? 90 : 270, noted = Object.keys(d.notes ?? {}).length > 0;
  return d.machine.states.map(id => { const s = seats[id] ?? [0, 0]; return { id, name: d.names?.[id] ?? signOf(id), note: d.notes?.[id], x: s[0] * GAP, y: s[1] * (noted ? GAP + .8 : GAP - .3) + s[1] * more, loop: loop(s) }; });
}
/** The places of everything. The rows move apart only as far as the words need it. */
function sheet(d, arrows, free) {
  const m = d.machine, up = b => ({ x: b.x * K, y: b.y * K, w: b.w * K, h: b.h * K }), known = new Map(arrows.map(a => [`${a.from}>${a.to}`, a])), wait = [], sigma = m.alphabet.length ? m.alphabet : ['a'];
  for (const [p, l] of d.wait ?? (free ? d.missing?.arrows : null) ?? []) for (const q of m.states) { const k = `${p}>${q}`, was = wait.find(a => a.k === k); if (known.get(k)?.letters.includes(l)) continue; if (was) was.letters.push(l); else wait.push({ k, from: p, to: q, letters: [...known.get(k)?.letters ?? [], l] }); }
  const drawn = [...arrows.filter(a => !wait.some(w => w.k === `${a.from}>${a.to}`))].map(said), may = wait.map(said);
  const once = free && !m.states.some(q => d.notes?.[q]); let best = null;   /* the sheet of somebody who draws: it has to be there at once, and no row moves under his finger */
  for (const more of once ? [0] : [0, .8, 1.6, 2.4, 3.2]) {
    const states = placed(d, more), L = layout({ states: states.map(({ note, ...s }) => s), alphabet: sigma, r: R, turn: 13, pad: .25, may: free ? null : arrows.map(a => [a.from, a.to]) }), first = L.state(m.start);
    const stubs = (d.missing?.arrows ?? []).map(([p, l]) => L.stub(p, label(l))).filter(Boolean).map(t => ({ ...t, pts: t.pts.map(p => p.map(v => v * K)), ask: { x: t.ask.x * K, y: t.ask.y * K, r: t.ask.r * K }, label: up({ ...t.label }) }));
    for (const clear of once ? [1.3] : [2.1, 1.3]) {
      const got = room({ states: states.map(s => ({ ...s, x: s.x * K, y: s.y * K })), arrows: drawn, wait: may, stubs, start: first && { id: first.id, deg: first.mark.deg }, free, clear, sides: once ? [1] : undefined });
      if (!best || got.wrong < best.wrong) best = { ...got, states, stubs, big: up(L.box) };
      if (!best.wrong) break;
    }
    if (!best.wrong || new Set(states.map(s => s.y)).size < 2) break;
  }
  const b = best.box, g = free ? best.big : null, x = Math.min(b.x - PAD, g?.x ?? Infinity), y = Math.min(b.y - PAD, g?.y ?? Infinity), box = { x, y, w: Math.max(b.x + b.w + PAD, g ? g.x + g.w : -Infinity) - x, h: Math.max(b.y + b.h + PAD, g ? g.y + g.h : -Infinity) - y };
  return { ...best, box };
}
const said = a => ({ from: a.from, to: a.to, letters: a.letters, text: a.letters.map(label).join(', ') });
/** The strokes of an automaton as text, piece by piece: machine() puts them together, and so does whoever lets the reader draw (live/editor.js). */
export function strokes(d, { free = false, on = null } = {}) {
  const m = d.machine, sort = l => { const i = m.alphabet.indexOf(l); return i < 0 ? 99 : i; }, all = new Map();
  for (const [p, l, q] of m.moves) { const k = `${p}>${q}`; if (!m.states.includes(p) || !m.states.includes(q)) continue; if (!all.has(k)) all.set(k, { from: p, to: q, letters: [] }); if (!all.get(k).letters.includes(l)) all.get(k).letters.push(l); }
  const arrows = [...all.values()]; for (const a of arrows) a.letters.sort((x, y) => sort(x) - sort(y));
  const L = on ?? sheet(d, arrows, free), spots = free || on ? L.letters(arrows.map(said), { tags: L.tags, view: L.box }) : L.set;
  const note = s => { const t = L.tags.get(s.id), x = t && n(t.x - s.x * K); return t ? `<text class="note" x="${x}">${t.rows.map((r, i) => `<tspan x="${x}" y="${n(t.first + i * ROW - s.y * K)}">${text(r, 9)}</tspan>`).join('')}</text>` : ''; };
  const text = (t, low = 13) => { let out = ''; const all = [...String(t).matchAll(/([^_]+)(?:_(\d+))?/g)]; all.forEach(([, base, sub], i) => { out += safe(base) + (sub ? `<tspan class="sub" dy="${low}">${sub}</tspan>${i < all.length - 1 ? `<tspan dy="${-low}">\u200b</tspan>` : ''}` : ''); }); return out; };
  const drawn = arrows.map(a => {
    const way = L.way(a.from, a.to), shown = a.letters.map(label), spot = spots.get(`${a.from}>${a.to}`);
    return `<g class="arrow" data-from="${safe(a.from)}" data-to="${safe(a.to)}" data-l="${safe(shown.join(' '))}"><path class="line" d="${line(way.pts)}"/><path class="tip" d="${line(way.tip)}"/><text x="${n(spot.x)}" y="${n(spot.y + 14)}">${shown.map(l => `<tspan data-l="${safe(l)}">${safe(l)}</tspan>`).join(', ')}</text></g>`;
  });
  const holes = (d.missing?.arrows ?? []).map(([p, l]) => { const t = L.stubs.find(t => t.from === p && t.letter === label(l)); return t ? `<g class="hole" data-from="${safe(p)}" data-l="${safe(label(l))}"><path class="line" d="${line(t.pts)}"/><text x="${n(t.label.x)}" y="${n(t.label.y + 14)}">${safe(label(l))}</text><circle cx="${n(t.ask.x)}" cy="${n(t.ask.y)}" r="${n(t.ask.r)}"/><text class="asks" x="${n(t.ask.x)}" y="${n(t.ask.y + 14)}">?</text></g>` : ''; });
  const circles = L.states.map(s => `<g class="state${m.finals.includes(s.id) ? ' final' : ''}${d.missing?.finals?.includes(s.id) ? ' open' : ''}" data-q="${safe(s.id)}" transform="translate(${n(s.x * K)} ${n(s.y * K)})"><circle class="rim" r="${U}"/><circle class="twice" r="83"/><text class="name" y="17"${[...s.name.replace(/_/g, '')].length > 4 ? ` textLength="${Math.min(150, [...s.name].length * 22)}" lengthAdjust="spacingAndGlyphs"` : ''}>${text(s.name)}</text>${note(s)}</g>`);
  const { box } = L, mark = L.states.some(s => s.id === m.start) && L.mark;
  return { L, inside: `${drawn.join('')}${holes.join('')}${mark ? `<path class="start" d="${line(mark)}"/>` : ''}${circles.join('')}<g class="token"><circle r="21"/></g>`, view: `${n(box.x)} ${n(box.y)} ${n(box.w)} ${n(box.h)}`, wide: +(box.w / U).toFixed(2) };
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
