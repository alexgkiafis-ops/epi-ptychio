/* The small notations of the book for machines (docs/book-format.md, «Μηχανές»), turned into the plain data of src/theory. No page.

     automaton(lines, { alphabet, place }) → { machine, names, notes, seats, missing, complaints }
         > ((q0)) «άρτια a»   a → q1   b → q0          > the start, ((…)) a final state, «…» what it remembers, letter → where it goes
         (q1)?                a → ?                    ? an arrow, or whether it is final, that the reader has to find
         names    id → as maths.js writes it, 'q_0'     notes  id → words     missing  { arrows: [[state, letter]…], finals: [state…] }
         seats    id → [column, row], from `place` or from as many as there are
     pushdown({ start, final, moves, alphabet, stack }) → { machine, notes: [words of each move], names, complaints }      moves: ((s, a, ε), (s, A))
     turing({ start, halt, moves, diagram, alphabet }) → { machine, notes, names, complaints }       moves: (s, a) → (q, ⊔)      or the text of a diagram, as build() of turing.js
     rules(lines, alphabet) → { grammar, notes: { S: words }, complaints }            S → aSb | ε «έξω έξω»
     written(machine) → the same machine in the notation of the first: for an answer that is shown
   complaints: [{ line, what, fix }…]. A line is { text, line }. Alphabets are arrays, or undefined for whatever letters are met. */
import { terminals } from '../theory/grammar.js';
import { build, problems as turingProblems } from '../theory/turing.js';
import { grammarOf } from './lang.js';
import { idOf, letters, signOf } from './names.js';
import { seated } from './strokes.js';

const arrows = t => t.replace(/[-−–—=]+>|⟶|⇒/g, ' → ').replace(/→/g, ' → ');
const empty = s => s === 'ε' || s === 'e' ? '' : s;
const NOTE = /«([^»]*)»/;
/** Names of states: f0 is one, and not two letters. */
const listed = f => String(f?.value ?? '').replace(/[{}]/g, ' ').split(/[\s,]+/).filter(Boolean);

export function automaton(lines, { alphabet, place } = {}) {
  const complaints = [], states = [], names = {}, notes = {}, finals = [], open = [], moves = [], lost = [], seen = new Set(), at = {};
  let start = null;
  const complain = (line, what, fix) => complaints.push({ line, what, fix });
  for (const { text, line } of lines ?? []) {
    if (!text.trim()) continue;
    const m = /^\s*(>)?\s*(?:\(\((.+?)\)\)(?!\))|\(([^()]+)\))\s*(\?)?\s*(?:«([^»]*)»)?\s*(.*)$/.exec(text);
    if (!m) { complain(line, `Δεν διαβάζεται σαν κατάσταση: «${text.trim().slice(0, 40)}».`, '(q0) για μια κατάσταση, ((q0)) για τελική, > μπροστά στην αρχική: > ((q0)) a → q1, b → q0'); continue; }
    const name = m[2] ?? m[3], id = idOf(name);
    if (states.includes(id)) { complain(line, `Η κατάσταση ${name} υπάρχει ήδη στη γραμμή ${at[id]}.`, 'Μία γραμμή για κάθε κατάσταση, με όλα τα βέλη της.'); continue; }
    states.push(id); at[id] = line; names[id] = signOf(name.trim());
    if (m[1]) { if (start !== null) complain(line, 'Δύο αρχικές καταστάσεις.', 'Το > μπαίνει μπροστά σε μία μόνο.'); else start = id; }
    if (m[2] !== undefined) finals.push(id);
    if (m[4]) open.push(id);
    if (m[5]) notes[id] = m[5].trim();
    const cut = [[]];
    for (const [, q, t] of arrows(m[6]).matchAll(/'([^'])'|(\{[^}]*\}|\([^()]*\)|[^\s,;()]+)/g)) if (t === '→') cut.push([]); else cut.at(-1).push(q ?? t);
    if (cut.length < 2 && cut[0].length) { complain(line, `Λείπει το βέλος στο «${m[6].trim().slice(0, 30)}».`, 'Γράμμα, βέλος, πού πάει: a → q1'); continue; }
    let read = cut[0];
    for (const [to, ...next] of cut.slice(1)) {
      if (to === undefined) { complain(line, 'Ένα βέλος δεν λέει πού πάει.', 'a → q1, ή a → ? αν το βρίσκει ο αναγνώστης.'); break; }
      if (!read.length) complain(line, `Το βέλος προς την ${to} δεν έχει γράμμα.`, 'a → q1. Για κενή κίνηση ε → q1');
      for (const u of read) { const l = empty(u); if (l !== 'Σ') for (const c of l) seen.add(c); if (to === '?') lost.push([id, l]); else moves.push([id, l, idOf(to.replace(/^\((.*)\)$/, '$1')), line]); }
      read = next;
    }
    if (read.length) complain(line, `Περισσεύει το «${read.join(' ')}» στο τέλος.`, 'Κάθε γράμμα θέλει βέλος και κατάσταση: a → q1');
  }
  const sigma = alphabet?.length ? [...alphabet] : [...seen].sort();
  if (!states.length) complain(lines?.[0]?.line ?? 0, 'Το αυτόματο δεν έχει καμία κατάσταση.', '> ((q0)) a → q1, b → q0');
  else if (start === null) complain(at[states[0]], 'Δεν φαίνεται ποια είναι η αρχική κατάσταση.', 'Βάλε > μπροστά της.');
  const all = moves.flatMap(([p, l, q, line]) => l === 'Σ' && !sigma.includes('Σ') ? sigma.map(a => [p, a, q, line]) : [[p, l, q, line]]);
  for (const [p, l, q, line] of all) {
    if (!states.includes(q)) complain(line, `Από την ${p} με ${l || 'ε'} πάει στην ${q}, που δεν υπάρχει.`, `Υπάρχουν: ${states.join(', ')}.`);
    for (const c of l) if (!sigma.includes(c)) complain(line, `Το γράμμα ${c} δεν είναι στο αλφάβητο.`, `alphabet: ${[...sigma, c].join(' ')}`);
  }
  const seats = seated(states, place, complain), missing = { arrows: lost.flatMap(([p, l]) => l === 'Σ' ? sigma.map(a => [p, a]) : [[p, l]]), finals: open };
  return { machine: { alphabet: sigma, states, start, finals, moves: all.map(t => t.slice(0, 3)) }, names, notes, seats, missing, complaints };
}

const HIDE = t => t.replace(/'\('/g, '\ue000').replace(/'\)'/g, '\ue001').replace(/','/g, '\ue002'), SHOW = t => t.replace(/\ue000/g, '(').replace(/\ue001/g, ')').replace(/\ue002/g, ',');

export function pushdown({ start, final, moves = [], alphabet, stack } = {}) {
  const complaints = [], notes = [], out = [], names = {}, states = [], seen = new Set(), pile = new Set();
  const meet = q => { const id = idOf(q); if (!states.includes(id)) { states.push(id); names[id] = signOf(q.trim()); } return id; };
  if (start?.value) meet(start.value);
  for (const { text, line } of moves) {
    if (!text.trim()) continue;
    const note = NOTE.exec(text)?.[1] ?? '', m = /^\(?\s*\(\s*([^,()]+?)\s*,\s*([^,()]+?)\s*,\s*([^,()]+?)\s*\)\s*(?:,|→)\s*\(\s*([^,()]+?)\s*,\s*([^,()]+?)\s*\)\s*\)?$/.exec(HIDE(arrows(text.replace(NOTE, '')).trim()).replace(/\s+/g, ' '));
    if (!m) { complaints.push({ line, what: `Δεν διαβάζεται σαν κίνηση: «${text.trim().slice(0, 40)}».`, fix: '((κατάσταση, τι διαβάζει, τι βγάζει), (πού πάει, τι βάζει)), π.χ. ((s, a, ε), (s, A))' }); continue; }
    const [p, u, off, q, on] = m.slice(1).map(SHOW), t = [meet(p), empty(u), empty(off), meet(q), empty(on)];
    for (const c of t[1]) seen.add(c); for (const c of t[2] + t[4]) pile.add(c);
    out.push(t); notes.push(note.trim());
  }
  const finals = listed(final).map(meet), sigma = alphabet?.length ? [...alphabet] : [...seen].sort();
  if (!start?.value) complaints.push({ line: moves[0]?.line ?? 0, what: 'Δεν λέει ποια είναι η αρχική κατάσταση.', fix: 'start: s' });
  if (!finals.length) complaints.push({ line: moves[0]?.line ?? 0, what: 'Δεν λέει ποιες είναι οι τελικές καταστάσεις.', fix: 'final: f' });
  for (const c of seen) if (!sigma.includes(c)) complaints.push({ line: moves[0].line, what: `Το γράμμα ${c} δεν είναι στο αλφάβητο.`, fix: `alphabet: ${[...sigma, c].join(' ')}` });
  return { machine: { alphabet: sigma, stack: [...new Set([...letters(stack?.value), ...pile])], states, start: start?.value ? idOf(start.value) : null, finals, moves: out }, notes, names, complaints };
}

const SIGN = c => ({ '->': '→', '<-': '←', R: '→', L: '←', _: '⊔', '|>': '▷' })[c] ?? c;
export function turing({ start, halt, moves = [], diagram, alphabet } = {}) {
  const complaints = [], notes = [], names = {};
  if (diagram) {
    const text = [diagram.value, ...diagram.lines.map(l => l.text)].filter(t => t.trim()).join('\n').trim();
    try { const m = build(text, alphabet?.length ? alphabet : ['a', 'b']); for (const q of m.states) names[q] = signOf(q); return { machine: m, notes, names, text, complaints }; } catch (e) { return { machine: null, notes, names, text, complaints: [{ line: diagram.line, what: `Το διάγραμμα δεν διαβάζεται: ${e.message}`, fix: 'Όπως στις διαφάνειες: R —a→ ⊔L ή loop: R —≠⊔→ @loop' }] }; }
  }
  const states = [], out = [], seen = new Set(), meet = q => { const id = idOf(q); if (!states.includes(id)) { states.push(id); names[id] = signOf(q.trim()); } return id; };
  if (start?.value) meet(start.value);
  for (const { text, line } of moves) {
    if (!text.trim()) continue;
    const note = NOTE.exec(text)?.[1] ?? '', m = /^δ?\s*\(\s*([^,()]+?)\s*,\s*([^,()]+?)\s*\)\s*(?:→|=|->)\s*\(\s*([^,()]+?)\s*,\s*([^,()]+?)\s*\)$/.exec(HIDE(text.replace(NOTE, '').trim()));
    if (!m) { complaints.push({ line, what: `Δεν διαβάζεται σαν κίνηση: «${text.trim().slice(0, 40)}».`, fix: '(κατάσταση, σύμβολο) → (νέα κατάσταση, τι κάνει), π.χ. (s, a) → (q, ⊔) ή (q, ⊔) → (s, →)' }); continue; }
    const [p, a, q, b] = m.slice(1).map(SHOW), t = [meet(p), SIGN(a), meet(q), SIGN(b)];
    for (const c of [t[1], t[3]]) if (!'→←▷⊔'.includes(c)) seen.add(c);
    out.push(t); notes.push(note.trim());
  }
  const halts = listed(halt).map(meet), machine = { symbols: [...new Set([...alphabet ?? [], ...seen])], states, start: start?.value ? idOf(start.value) : null, halts, moves: out };
  if (!start?.value) complaints.push({ line: moves[0]?.line ?? 0, what: 'Δεν λέει ποια είναι η αρχική κατάσταση.', fix: 'start: s' });
  if (!halts.length) complaints.push({ line: moves[0]?.line ?? 0, what: 'Δεν λέει πού σταματάει.', fix: 'halt: h, ή halt: y, n αν απαντάει' });
  if (start?.value && halts.length) for (const p of turingProblems(machine)) if (p.kind !== 'missing') complaints.push({ line: moves[p.move]?.line ?? moves[0]?.line ?? 0, what: p.message, fix: 'Σε κάθε βήμα ή γράφει ή κινείται. Στο ▷ πάει πάντα δεξιά.' });
  return { machine, notes, names, complaints };
}

export function rules(lines, alphabet) {
  const notes = {}, complaints = [], kept = [];
  for (const { text, line } of lines ?? []) {
    if (!text.trim()) continue;
    const note = NOTE.exec(text)?.[1], bare = text.replace(NOTE, '').trim(), left = /^(\S+?)\s*(?:→|->)/.exec(bare)?.[1];
    if (note && left) notes[left] = notes[left] ? `${notes[left]}. ${note.trim()}` : note.trim();
    kept.push({ text: bare, line });
  }
  try { const grammar = grammarOf(kept.map(l => l.text).join('\n'), alphabet?.length ? alphabet : undefined); return { grammar, notes, alphabet: alphabet?.length ? [...alphabet] : terminals(grammar), complaints }; } catch (e) {
    let n = e.at ?? 0, k = 0; while (k < kept.length - 1 && n > kept[k].text.length) n -= kept[k++].text.length + 1;
    return { grammar: null, notes, alphabet: alphabet ?? [], complaints: [{ line: kept[k]?.line ?? lines?.[0]?.line ?? 0, what: `Η γραμματική δεν διαβάζεται: ${e.message}`, fix: 'S → aSb | ε, μία γραμμή για κάθε μη τερματικό.' }] };
  }
}

export function written(m, names = {}) {
  const quote = l => l === '' ? 'ε' : '()'.includes(l) ? `'${l}'` : l, called = q => (/[,]/.test(names[q] ?? q) ? `(${q})` : q);
  return m.states.map(q => {
    const to = new Map(); for (const [p, l, r] of m.moves) if (p === q) to.set(r, [...to.get(r) ?? [], quote(l)]);
    return `${q === m.start ? '> ' : '  '}${m.finals.includes(q) ? `((${q}))` : `(${q})`} ${[...to].map(([r, ls]) => `${ls.join(' ')} → ${called(r)}`).join(', ')}`.trimEnd();
  }).join('\n');
}
