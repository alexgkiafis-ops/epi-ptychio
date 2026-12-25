/* The drawings of the book as HTML, readable and printable before any script runs. src/book/live makes them work on top of that. No page needed. The names of the
   classes are those of the style sheet of the book (book.css). What only a machine needs is in basic.css.

     figure(block, { refs, number, text, alive }) → <figure class="draw" data-kind="automaton" …>      text(sentence) → HTML, from render.js      alive(data) → an attribute that brings its data to the page
     moves(machine, names) → the table of δ          movesOfStack(d) → the numbered moves of a stack machine          formal(machine, names) → K, Σ, δ, s, F
     way(machine, word, names) → the way of a word, state by state          steps(machine, word, names) → (q_0, ab) ⊢ …, as the exam writes it
     growth(tree) → a syntax tree as an svg          venn([[name, [what is in it…]], [name, […]]], show) → two circles, one part of them coloured
     cut([[name, text]…]) → a word in parts          tape(cells, head, state) → boxes in a row          pile(symbols) → a stack, its top on top */
import { accepts, isDeterministic, paths } from '../theory/automata.js';
import { derivation, tree, twoTrees } from '../theory/grammar.js';
import { run as runP } from '../theory/pushdown.js';
import { run as runT } from '../theory/turing.js';
import { maths, plain, safe, signs as split } from '../ui/maths.js';
import { drawn, groups, listed, placesOf, setsOf } from './check.js';
import { raised, signOf, tell as word } from './names.js';
import { field, fields, parts, whole } from './parse.js';
import { machine } from './strokes.js';
import { formula, signs } from './text.js';

/* ---------- An automaton ---------- */
const label = l => l === '' ? 'ε' : l;
const set = (ids, names) => ids.length ? `{${ids.map(q => names?.[q] ?? signOf(q)).join(', ')}}` : '∅';
export function moves(m, names) {
  const one = isDeterministic(m), labels = [...new Set([...m.alphabet, ...m.moves.map(t => t[1])])];
  return `<table class="moves"><thead><tr><th scope="col">δ</th>${labels.map(l => `<th scope="col">${maths(label(l))}</th>`).join('')}</tr></thead><tbody>${m.states.map(q => `<tr data-q="${safe(q)}"><th scope="row"><span class="q${q === m.start ? ' start' : ''}${m.finals.includes(q) ? ' final' : ''}"><span>${maths(names?.[q] ?? signOf(q))}</span></span></th>${labels.map(l => { const to = m.moves.filter(t => t[0] === q && t[1] === l).map(t => t[2]); return `<td data-l="${safe(label(l))}">${maths(one ? names?.[to[0]] ?? signOf(to[0] ?? '') : set(to, names))}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
}
const row = (sign, says) => `<div><dt>${maths(sign)}</dt><dd>${says}</dd></div>`;
export const formal = (m, names) => `<dl class="signs-of formal"><div><dt>${maths('M = (K, Σ, δ, s, F)')}</dt><dd>το αυτόματο</dd></div>${row(`K = ${set(m.states, names)}`, 'οι καταστάσεις')}${row(`Σ = {${m.alphabet.join(', ')}}`, 'το αλφάβητο')}${row(`s = ${names?.[m.start] ?? signOf(m.start)}`, 'η αρχική κατάσταση')}${row(`F = ${set(m.states.filter(q => m.finals.includes(q)), names)}`, 'οι τελικές καταστάσεις')}${row('δ', 'ποιο βέλος πάει πού: όσα έχει ο πίνακας')}</dl>`;

export const verdict = yes => `<span class="verdict ${yes ? 'yes' : 'no'}">${yes ? 'ΝΑΙ' : 'ΟΧΙ'}</span>`;
export const chain = (list, sign, name = 'derivation') => `<p class="${name}">${list.map((c, i) => `<span>${i ? `${sign}\u00a0` : ''}${maths(c)}</span>`).join('')}</p>`;
/** One way of a word through a machine: that which accepts, or that which gets furthest. [{ state, left, read }…] */
function walked(m, w) {
  const all = paths(m, w), best = all.find(p => p.ok) ?? all.reduce((a, b) => b.left.length < a.left.length ? b : a, all[0]), out = [{ state: m.start, left: w, read: null }];
  for (const i of best?.moves ?? []) { const [, l, to] = m.moves[i]; out.push({ state: to, left: out.at(-1).left.slice(l.length), read: l }); }
  return out;
}
export const way = (m, w, names) => `<p class="way"><span class="signs">${maths(word(w))}</span>${walked(m, w).map(s => `${s.read === null ? '' : `<i>${safe(label(s.read))}</i>`}<b${m.finals.includes(s.state) ? ' class="final"' : ''}><span>${maths(names?.[s.state] ?? signOf(s.state))}</span></b>`).join('')}${verdict(accepts(m, w))}</p>`;
export const steps = (m, w, names) => chain(walked(m, w).map(s => `(${names?.[s.state] ?? signOf(s.state)}, ${word(s.left)})`), '⊢');

/** The moves of a stack machine, numbered, and which states it begins and ends in. */
export function movesOfStack(d) {
  const m = d.machine, e = s => s === '' ? 'ε' : s, q = id => d.names?.[id] ?? signOf(id), says = d.notes?.some(Boolean);
  return `<div class="holds"><table class="moves of-stack"><thead><tr><th scope="col"></th><th scope="col">Κίνηση</th>${says ? '<th scope="col">Τι κάνει</th>' : ''}</tr></thead><tbody>${m.moves.map(([p, u, off, r, on], i) => `<tr data-move="${i}"><th scope="row">${i + 1}</th><td>${maths(`((${q(p)}, ${e(u)}, ${e(off)}), (${q(r)}, ${e(on)}))`)}</td>${says ? `<td class="does">${maths(d.notes[i])}</td>` : ''}</tr>`).join('')}</tbody></table><p class="who">${maths(`Αρχική ${q(m.start)}. ${m.finals.length === 1 ? 'Τελική' : 'Τελικές'} ${m.finals.map(q).join(', ')}.`)}</p></div>`;
}

/* ---------- Grammars ---------- */
export const formOf = f => f.form.length ? f.form.map((s, i) => i === f.at ? `<u>${maths(s)}</u>` : maths(s)).join('') : 'ε';
export const derived = list => `<p class="derivation">${list.map((f, i) => `<span>${i ? '⇒\u00a0' : ''}${formOf(f)}</span>`).join('')}</p>`;
export function rulesOf(g, notes = {}) {
  const left = [...new Set(g.rules.map(r => r[0]))];
  return `<ul class="grammar">${left.map(a => `<li><b>${maths(a)}</b><i>→</i><span>${g.rules.filter(r => r[0] === a).map(r => maths(r[1].join('') || 'ε')).join('<i>|</i>')}${notes[a] ? `<small>${maths(notes[a])}</small>` : ''}</span></li>`).join('')}</ul>`;
}
export function growth(root) {
  const marks = [], lines = []; let column = 0, deep = 0;
  const lay = (t, y) => { deep = Math.max(deep, y); const kids = t.children?.length ? t.children.map(k => lay(k, y + 1)) : null, x = kids ? (kids[0] + kids.at(-1)) / 2 : column++; kids?.forEach(k => lines.push(`<line x1="${(x * 42).toFixed(1)}" y1="${y * 54 + 11}" x2="${(k * 42).toFixed(1)}" y2="${y * 54 + 36}"/>`)); const s = String(t.symbol || 'ε'), m = /^(.+?)_\{?(\w+)\}?$/.exec(s); marks.push(`<text class="${t.children ? 'var' : 'leaf'}" x="${(x * 42).toFixed(1)}" y="${y * 54 + 6}">${m ? `${safe(m[1])}<tspan class="sub" dy="4">${safe(m[2])}</tspan>` : safe(s)}</text>`); return x; };
  lay(root, 0);
  const w = Math.max(1, column) * 42, h = deep * 54 + 34;
  return `<svg class="fig tree" viewBox="-21 -17 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Συντακτικό δέντρο">${lines.join('')}${marks.join('')}</svg>`;
}

/* ---------- Two sets ---------- */
const ARCS = { out: 'M4 4H356V186H4ZM180 31.6A75 75 0 1 0 180 158.4A75 75 0 1 0 180 31.6', a: 'M180 31.6A75 75 0 1 0 180 158.4A75 75 0 0 1 180 31.6', b: 'M180 31.6A75 75 0 1 1 180 158.4A75 75 0 0 0 180 31.6', both: 'M180 31.6A75 75 0 0 1 180 158.4A75 75 0 0 1 180 31.6' };
export function venn([[a, A], [b, B]], show = '') {
  const seats = { a: A.filter(x => !B.includes(x)), both: A.filter(x => B.includes(x)), b: B.filter(x => !A.includes(x)) }, mid = { a: 104, both: 180, b: 256 }, on = show ? placesOf(show, [a, b]) ?? [] : [];
  const name = (s, x) => { const m = /^(.+?)_\{?(\w+)\}?$/.exec(s); return `<text class="var" x="${x}" y="40">${m ? `${safe(m[1])}<tspan class="sub" dy="4">${safe(m[2])}</tspan>` : safe(s)}</text>`; };
  const put = (list, x) => { const two = list.length > 3, tall = two ? Math.ceil(list.length / 2) : list.length; return list.map((t, i) => `<text x="${x + (two ? i % 2 ? 17 : -17 : 0)}" y="${(101 + ((two ? Math.floor(i / 2) : i) - (tall - 1) / 2) * 24).toFixed(1)}">${safe(t)}</text>`).join(''); };
  return `<svg class="fig venn" viewBox="0 0 360 190" width="360" height="190" role="img" aria-label="${safe(`Δύο σύνολα: ${plain(a)} = {${A.join(', ')}}, ${plain(b)} = {${B.join(', ')}}${show ? `. Χρωματισμένο: ${plain(show)}` : ''}`)}">${on.map(p => `<path class="wash" fill-rule="evenodd" d="${ARCS[p]}"/>`).join('')}${on.includes('out') ? '<rect x="4" y="4" width="352" height="182"/>' : ''}<circle cx="140" cy="95" r="75"/><circle cx="220" cy="95" r="75"/>${name(a, 56)}${name(b, 304)}${Object.entries(seats).map(([k, l]) => put(l, mid[k])).join('')}</svg>`;
}

/* ---------- Words, tapes, stacks ---------- */
/** The letters of a piece of a word, a box for each. With a power or a space in it, what stands together is one box. */
const boxed = t => /[\s^_…]/.test(t) ? t.split(/\s+/).filter(Boolean) : t === 'ε' ? [] : [...t];
export const cut = list => `<p class="tape${list.reduce((n, [, w]) => n + boxed(w).length, 0) > 8 ? ' many' : ''}">${list.map(([name, w]) => `<span class="part${/^[vy]/.test(name) ? ' y' : ''}" data-name="${safe(raised(name))}">${boxed(w).map(c => `<b>${maths(c)}</b>`).join('')}</span>`).join('')}</p>`;
export const tape = (cells, head = -1, q = '', turing = true) => `<p class="tape${turing ? ' turing' : ''}${cells.length > 8 ? ' many' : ''}">${cells.map((c, i) => `<b${i === head ? ` class="at"${q ? ` data-q="${safe(raised(signOf(q)))}"` : ''}` : c === '⊔' ? ' class="blank"' : ''}>${maths(c)}</b>`).join('')}</p>`;
export const pile = list => `<ol class="stack">${list.length ? list.map(c => `<li>${maths(c)}</li>`).join('') : '<li class="none">άδεια</li>'}</ol>`;

/** Has it a state that says yes? Else all it can do is stop. */
export const saysYes = m => m.halts.some(h => /^(yes|y|ναι)$/i.test(h));

/* ---------- All of them ---------- */
export const chips = (b, yes, no) => ['in', 'out'].map(k => { const w = fields(b, k).flatMap(listed); return w.length ? `<p class="words ${k === 'in' ? 'yes' : 'no'}"><b>${k === 'in' ? yes : no}</b> ${w.map(x => `<span class="signs">${maths(word(x))}</span>`).join(' ')}</p>` : ''; }).join('');
const stage = (html, more = '') => html ? `<div class="stage${more}">${html}</div>` : '', runs = b => fields(b, 'run').flatMap(listed), cellsOf = t => t.trim().split(/\s+/), rows = b => b.raw.filter(l => l.text.trim());

const KIND = {
  automaton(b, d) {
    const show = (field(b, 'show')?.value ?? 'drawing').split(/\s+/), m = d.machine;
    return `${show.includes('drawing') ? stage(machine(d)) : ''}${show.includes('table') ? stage(moves(m, d.names)) : ''}${show.includes('formal') ? formal(m, d.names) : ''}${chips(b, 'Δέχεται', 'Δεν δέχεται')}${runs(b).map(w => way(m, w, d.names) + (show.includes('steps') ? steps(m, w, d.names) : '')).join('')}`;
  },
  pushdown(b, d) {
    const m = d.machine, q = id => d.names[id] ?? signOf(id);
    return `${stage(movesOfStack(d))}${chips(b, 'Δέχεται', 'Δεν δέχεται')}${runs(b).map(w => { const r = runP(m, w); return stage(`<table class="moves run-of"><caption>Με τη λέξη ${signs(word(w))} ${verdict(!!r.ok)}</caption><thead><tr><th scope="col">Κατάσταση</th><th scope="col">Μένει</th><th scope="col">Στοίβα</th><th scope="col">Κίνηση</th></tr></thead><tbody>${r.trace.map(t => `<tr><td>${maths(q(t.state))}</td><td>${maths(word(t.left))}</td><td>${maths(word(t.stack))}</td><td>${t.move === null ? '' : t.move + 1}</td></tr>`).join('')}</tbody></table>`); }).join('')}`;
  },
  turing(b, d) {
    const m = d.machine, q = id => d.names[id] ?? signOf(id), says = d.notes.some(Boolean), answers = saysYes(m);   /* with H = {h} it says nothing, it only stops */
    const table = d.text ? `<div class="formula diagram">${d.text.split('\n').map(l => `<span>${formula(l)}</span>`).join('')}</div>` : stage(`<div class="holds"><table class="moves of-tape"><thead><tr><th scope="col">q</th><th scope="col">σ</th><th scope="col">δ(q, σ)</th>${says ? '<th scope="col">Τι κάνει</th>' : ''}</tr></thead><tbody>${m.moves.map(([p, a, r, x], i) => `<tr data-move="${i}"><td>${maths(q(p))}</td><td>${maths(a)}</td><td>${maths(`(${q(r)}, ${x})`)}</td>${says ? `<td class="does">${maths(d.notes[i])}</td>` : ''}</tr>`).join('')}</tbody></table><p class="who">${maths(`Αρχική ${q(m.start)}. Σταματάει στην ${m.halts.map(q).join(' ή στην ')}.`)}</p></div>`);
    return `${table}${chips(b, ...answers ? ['Λέει ναι', 'Δεν λέει ναι'] : ['Σταματάει', 'Δεν σταματάει'])}${runs(b).map(w => { const r = runT(m, w, { limit: 400, trace: true }), t = r.trace ?? [], short = t.length > 14 ? [...t.slice(0, 9), null, t.at(-1)] : t; return chain(short.map(c => c ? shown({ ...c, state: q(c.state) }) : '…'), '⊢') + (r.end === 'loop' ? '<p class="who">Και έτσι συνεχίζει για πάντα.</p>' : ''); }).join('')}`;
  },
  grammar: (b, d) => `${stage(rulesOf(d.grammar, d.notes))}${chips(b, 'Βγάζει', 'Δεν βγάζει')}`,
  derivation(b, d, refs) { const own = field(b, 'steps'), g = grammarOf(b, refs); return own ? chain(whole(own).split(/⇒|=>/).map(s => s.trim()), '⇒') : derived(derivation(g, listed(field(b, 'word'))[0] ?? '') ?? []); },
  tree(b, d, refs) { const g = grammarOf(b, refs), w = listed(field(b, 'word'))[0] ?? '', all = field(b, 'trees')?.value === '2' ? twoTrees(g, w) : [tree(g, w)]; return stage((all ?? []).filter(Boolean).map(growth).join(''), ' trees'); },
  word: b => groups(b.raw).map(g => { const [w, names] = g.map(l => l.text.split(' | ').map(t => t.trim())); return stage(cut(w.map((x, i) => [names?.[i] ?? '', x]))); }).join(''),
  stack: b => stage(`<ul class="snaps">${rows(b).map(l => { const [s, note] = l.text.split(' | '); return `<li>${pile(s.trim() === 'ε' ? [] : cellsOf(s))}${note ? `<small>${maths(note.trim())}</small>` : ''}</li>`; }).join('')}</ul>`),
  tape: b => `<ol class="tapes">${rows(b).map(l => { const [s, q, note] = l.text.split(' | ').map(t => t.trim()), all = cellsOf(s), head = all.findIndex(c => c[0] === '['); return `<li>${tape(all.map((c, i) => i === head ? c.slice(1, -1) : c), head, q)}${note ? `<small>${maths(note)}</small>` : ''}</li>`; }).join('')}</ol>`,
  sets(b) { const show = field(b, 'show')?.value ?? ''; return `${stage(venn(setsOf(b), show))}${show ? `<p class="who">Χρωματισμένο: ${signs(show)}</p>` : ''}`; },
  classes: b => rows(b).reduceRight((inside, l) => { const [name, ex] = parts(l.text); return `<div class="class"><p><b>${maths(name)}</b>${ex ? ` <span class="signs">${maths(ex)}</span>` : ''}</p>${inside}</div>`; }, ''),
  flow: b => rows(b).map(l => `<p class="flow">${l.text.trim().split(/\s*(?:→|->)\s*/).map((t, i) => `${i ? '<i aria-label="μετά">→</i>' : ''}${/^\[.*\]$/.test(t) ? `<b>${maths(t.slice(1, -1))}</b>` : `<span>${maths(t)}</span>`}`).join(' ')}</p>`).join(''),
  grid(b) { const all = rows(b).filter(l => l.text.trim().startsWith('|')).map(l => l.text.trim().replace(/^\||\|$/g, '').split('|').map(t => t.trim())).filter(r => !r.every(c => /^:?-+:?$/.test(c))), on = /diag/.test(field(b, 'mark')?.value ?? ''); return stage(`<table class="moves grid"><thead><tr>${all[0].map(c => `<th scope="col">${maths(c)}</th>`).join('')}</tr></thead><tbody>${all.slice(1).map((r, y) => `<tr>${r.map((c, x) => x ? `<td${on && x === y + 1 ? ' class="on"' : ''}>${maths(c)}</td>` : `<th scope="row">${maths(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>`); }
};
/** (q_0, ▷⊔̲ab), in signs that maths.js can set. */
const shown = c => { const all = [...c.tape]; while (all.length <= c.head) all.push('⊔'); return `(${c.state}, ${all.map((s, i) => i === c.head ? s + '\u0332' : s).join('')})`; };
const grammarOf = (b, refs) => { const f = field(b, 'grammar'); return f.value.startsWith('#') ? refs('grammar', f.value.slice(1)) : drawn({ kind: 'grammar', fields: [], raw: [...f.value ? [{ text: f.value, line: f.line }] : [], ...f.lines] }).grammar; };

export function figure(b, { refs, number = '', text = maths, alive = () => '' } = {}) {
  let inside, live = ''; const d = drawn(b);
  try {
    inside = d.complaints.length ? `<p class="broken">Το σχέδιο έχει λάθος: ${safe(d.complaints[0].what)}</p>` : KIND[b.kind](b, d, refs);
    if (!d.complaints.length) live = b.kind === 'grammar' ? alive({ kind: b.kind, grammar: d.grammar }) : ['automaton', 'pushdown', 'turing'].includes(b.kind) ? alive({ kind: b.kind, machine: d.machine, names: d.names, word: runs(b)[0] ?? '' }) : '';
  } catch (e) { inside = `<p class="broken">Το σχέδιο δεν βγήκε: ${safe(e.message)}</p>`; }
  const own = b.title && !/[.;!:]$/.test(b.title) ? `${b.title}.` : b.title, caption = [number && `<b>${number}</b>`, own && text(own), ...field(b, 'caption')?.nodes.map(x => x.text ? text(x.text) : '') ?? []].filter(Boolean).join(' ');
  return `<figure class="draw" data-kind="${b.kind}"${b.id ? ` id="${b.id}"` : ''}${live}>${inside}${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;
}
export { split };
