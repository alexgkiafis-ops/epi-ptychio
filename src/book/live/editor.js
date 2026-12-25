/* An automaton that the reader draws himself, with a finger, a mouse or the keys. He takes a tool (an arrow with a letter, the double circle, the start) and presses circles.
   The table of δ below is the same machine, and fills itself while he draws. Only on the page.

     editor({ alphabet, loose, most, value, changed, sound }) → { el, value() → machine, set(machine), show(word) → Promise, remove() }
          loose: more than one arrow with a letter, and ε, are allowed          most: how many circles there may be
     holes({ given, names, notes, seats, holes, value, changed, sound }) → the same for a machine that is finished but for a few arrows, and whether some circles are double */
import { strokes } from '../strokes.js';
import { signOf } from '../names.js';
import { button, el, maths, safe } from './parts.js';
import { walk } from './run.js';

const label = l => l === '' ? 'ε' : l;

/** The svg, drawn anew for every change, on the same sheet as long as the circles are the same. */
function board(press) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'machine'); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', 'Το αυτόματο που φτιάχνεις');
  let sheet = null, key = '';
  const hit = e => { const g = e.target.closest?.('.state.can'); if (g) press(g.dataset.q); };
  svg.addEventListener('click', hit); svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const g = e.target.closest?.('.state.can'); if (g) { e.preventDefault(); e.stopPropagation(); press(g.dataset.q); } } });
  return {
    svg,
    draw(d, { can = () => true, from = null } = {}) {
      const k = d.machine.states.join(), focus = document.activeElement?.closest?.('.state')?.dataset.q, s = strokes(d, { free: true, on: k === key ? sheet : null }); sheet = s.L; key = k;
      svg.setAttribute('viewBox', s.view); svg.style.setProperty('--w', s.wide); svg.innerHTML = s.inside;
      for (const g of svg.querySelectorAll('.state')) {
        const q = g.dataset.q; if (!can(q)) continue;
        g.classList.add('can'); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', `${signOf(q).replace('_', ' ')}${d.machine.finals.includes(q) ? ', τελική' : ''}${d.machine.start === q ? ', αρχική' : ''}`);
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('class', 'take'); c.setAttribute('r', 128); g.append(c); g.classList.toggle('from', q === from);
      }
      if (focus && svg.isConnected) svg.querySelector(`.state[data-q="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
    }
  };
}

export function editor({ alphabet, loose = false, most = 4, value = null, changed = () => {}, sound = () => {} }) {
  const names = Array.from({ length: Math.max(1, most) }, (_, i) => `q${i}`), tools = [...alphabet.map(l => [`l:${l}`, `βέλος ${l}`]), ...loose ? [['l:', 'βέλος ε']] : [], ['final', 'διπλός κύκλος'], ['start', 'αρχική']];
  let m = value ?? { alphabet, states: names.slice(0, Math.min(2, names.length)), start: 'q0', finals: [], moves: [] }, tool = tools[0][0], from = null, turn = 0;
  const box = el('div', 'builder'), stage = el('div', 'stage'), bar = el('div', 'keys tools'), said = el('p', 'said'), row = el('div', 'keys'), table = el('div', 'stage'), b = board(press);
  said.setAttribute('aria-live', 'polite'); bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Τι βάζεις');
  const tool_ = tools.map(([id, name]) => { const t = button(maths(name), 'key', () => { tool = id; from = null; paint(); }); t.dataset.tool = id; return t; }); bar.append(...tool_);
  const more = button('+ κύκλος', 'quiet', () => { const q = names.find(q => !m.states.includes(q)); if (q) change({ states: [...m.states, q] }); }, 'Κι άλλος κύκλος'), less = button('− κύκλος', 'quiet', () => { const q = m.states.at(-1); if (m.states.length > 1) change({ states: m.states.slice(0, -1), start: m.start === q ? 'q0' : m.start, finals: m.finals.filter(f => f !== q), moves: m.moves.filter(([p, , r]) => p !== q && r !== q) }); }, 'Ένας κύκλος λιγότερος');
  const wipe = button('από την αρχή', 'quiet', () => change({ finals: [], moves: [], start: 'q0' }));
  row.append(more, less, wipe); stage.append(b.svg); box.append(bar, stage, said, row, table);
  function change(o) { turn++; m = { ...m, ...o }; from = null; sound('tick'); paint(); changed(); }
  function press(q) {
    if (tool === 'start') return change({ start: q });
    if (tool === 'final') return change({ finals: m.finals.includes(q) ? m.finals.filter(f => f !== q) : [...m.finals, q] });
    const l = tool.slice(2);
    if (from === null) { turn++; from = q; sound('tick'); return paint(); }
    const has = m.moves.some(t => t[0] === from && t[1] === l && t[2] === q), rest = m.moves.filter(t => !(t[0] === from && t[1] === l && (t[2] === q || !loose)));
    change({ moves: has ? rest : [...rest, [from, l, q]] });
  }
  function paint() {
    for (const t of tool_) t.setAttribute('aria-pressed', t.dataset.tool === tool);
    b.draw({ machine: m }, { from }); more.disabled = m.states.length >= names.length; less.disabled = m.states.length < 2;
    const l = label(tool.slice(2));
    said.innerHTML = maths(tool === 'start' ? 'Πάτα τον κύκλο από όπου αρχίζει.' : tool === 'final' ? 'Πάτα έναν κύκλο για να γίνει διπλός, ή πάλι μονός.' : from === null ? `Πάτα τον κύκλο από όπου φεύγει το ${l}.` : `Φεύγει από την ${signOf(from)}. Πάτα πού πάει. Για να μείνει εκεί, πάτα πάλι την ίδια.`);
    const labels = [...alphabet, ...loose ? [''] : []];
    table.innerHTML = `<table class="moves small"><thead><tr><th scope="col">δ</th>${labels.map(x => `<th scope="col">${maths(label(x))}</th>`).join('')}</tr></thead><tbody>${m.states.map(q => `<tr><th scope="row"><span class="q${q === m.start ? ' start' : ''}${m.finals.includes(q) ? ' final' : ''}"><span>${maths(signOf(q))}</span></span></th>${labels.map(x => { const to = m.moves.filter(t => t[0] === q && t[1] === x).map(t => signOf(t[2])); return `<td>${to.length ? maths(loose && to.length > 1 ? `{${to.join(', ')}}` : to[0]) : loose ? maths('∅') : '<span class="gap">?</span>'}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
  }
  paint();
  return { el: box, value: () => ({ ...m, alphabet }), set(x) { m = { ...m, ...x, alphabet }; from = null; paint(); }, async show(word) { const mine = ++turn; from = null; paint(); return walk(b.svg, { ...m, alphabet }, word, { sound, still: () => mine === turn, say: f => { said.innerHTML = maths(f.says); } }); }, remove() { turn++; } };
}

export function holes({ given, names, notes, seats, holes: lost, value = null, changed = () => {}, sound = () => {} }) {
  const jobs = [...lost.arrows.map(([p, l]) => ({ p, l })), ...lost.finals.map(q => ({ q }))], name = q => names?.[q] ?? signOf(q), box = el('div', 'builder'), stage = el('div', 'stage'), list = el('div', 'options jobs'), said = el('p', 'said');
  let to = value?.to ?? jobs.map(() => null), at = to.findIndex(v => v === null), turn = 0;
  const b = board(q => { const j = jobs[at]; if (!j || !j.p) return; put(q); });
  said.setAttribute('aria-live', 'polite'); stage.append(b.svg); box.append(stage, said, list); list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Ό,τι λείπει');
  function put(v) { turn++; to = to.map((x, i) => i === at ? v : x); const next = to.findIndex(x => x === null); at = next < 0 ? at : next; sound('tick'); paint(); changed(); }
  const machine = () => ({ alphabet: given.alphabet, states: given.states, start: given.start, finals: [...given.finals.filter(q => !lost.finals.includes(q)), ...jobs.flatMap((j, i) => j.q && to[i] === true ? [j.q] : [])], moves: [...given.moves, ...jobs.flatMap((j, i) => j.p && to[i] !== null ? [[j.p, j.l, to[i]]] : [])] });
  function paint() {
    const j = jobs[at], m = machine();
    b.draw({ machine: m, names, notes, seats, wait: lost.arrows, missing: { arrows: jobs.filter((x, i) => x.p && to[i] === null).map(x => [x.p, x.l]), finals: jobs.filter((x, i) => x.q && to[i] === null).map(x => x.q) } }, { can: () => !!j?.p, from: j?.p ?? j?.q ?? null });
    said.innerHTML = !j ? '' : j.p ? maths(`Πού πάει το ${label(j.l)} από την ${name(j.p)}; Πάτα τον κύκλο.`) : maths(`Είναι τελική η ${name(j.q)};`);
    if (j?.q) { const keys = el('span', 'keys'); keys.append(...[[true, 'Ναι'], [false, 'Όχι']].map(([v, t]) => button(t, 'key', () => put(v)))); said.append(keys); }
    list.replaceChildren(...jobs.map((x, i) => { const v = to[i], k = button(`<span>${x.p ? maths(`Από την ${name(x.p)} με ${label(x.l)}: `) : maths(`Η ${name(x.q)} είναι τελική: `)}<b>${v === null ? '?' : x.p ? maths(name(v)) : v ? 'ναι' : 'όχι'}</b></span>`, 'quiet', () => { at = i; paint(); }); k.setAttribute('aria-pressed', i === at); return k; }));
  }
  if (at < 0) at = 0; paint();
  return { el: box, value: machine, whole: () => to.every(v => v !== null), state: () => ({ to }), async show(word) { const mine = ++turn; return walk(b.svg, machine(), word, { names, sound, still: () => mine === turn, say: f => { said.innerHTML = maths(f.says); } }); }, remove() { turn++; } };
}
export { safe };
