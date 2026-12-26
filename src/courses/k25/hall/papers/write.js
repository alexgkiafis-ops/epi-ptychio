/* What is written on a paper of the hall, without a page: test/hall.test.js plays it in Node, sheet.js shows it. A paper: list.js. All of it is plain data, `kept`:

     { mix, [piece id]: what stands there }      mix: the number of the attempt. The cards and the choices lie differently each time
       verdict    0 | 1                              language   { machine: { states, start, finals, moves }, regex: [tiles] }   one of them is enough
       grammar    { S: [tiles], A, B }               proof      [{ id, gap? }]  from top to bottom. gap: which choice stands in its hole
       truth      { α: true | false }                stamp-3    true: «ΔΕΝ ΓΝΩΡΙΖΩ» stands on question 3
     fresh(paper, mix) · ours(paper, mix)   a white paper · our own answer
     act(paper, kept, id, verb, …)          changes kept and says true, or false when that cannot be done. Everything can be done and undone until the paper is handed in:
       verdict    'say' n          the same again takes it back
       truth      'say' item, true | false      the same again takes it back
       proof      'put' card  'drop' card  'up' card  'down' card  'fill' card, n        n: null empties the hole
       language   'circle'  'uncircle' q  'start' q  'final' q  'arrow' from, letter, to (again: takes it away)  'tile' at, sign  'untile' at
       grammar    'tile' row, at, sign   'untile' row, at
       stamp-3    'say'            only on a question that is white
     whole(piece, kept)   is nothing missing in it?     touched(piece, kept)   has anything been written?     waiting(paper, kept, n)   has question n still something white?
     filled(paper, kept)   nothing still white on any page, as at hand-in
     shelf(piece, mix)    the cards in the order they lie    choices(piece, step, mix)   → [{ text, n }], n: its place in the data
     ruled(rows)          the tiles of a grammar as a grammar of src/theory */
export { ruled } from '../../../../ui/marking.js';

export const CIRCLES = 10, ROWS = ['S', 'A', 'B'], LONG = { regex: 64, grammar: 24 };
export const tiles = { language: p => [...p.alphabet, 'ε', '∪', '*', '(', ')'], grammar: p => [...p.alphabet, 'S', 'A', 'B', '|', 'ε'] };
const EMPTY = { verdict: () => null, truth: () => ({}), proof: () => [], language: () => ({ machine: { states: [], start: null, finals: [], moves: [] }, regex: [] }), grammar: () => ({ S: [], A: [], B: [] }) };
export const signsOf = text => [...text.replace(/\s/g, '')];

const pieces = paper => paper.questions.flatMap(q => q.parts.flatMap(p => p.pieces.map(x => [q, x])));
export const pieceOf = (paper, id) => pieces(paper).find(([, x]) => x.id === id)?.[1] ?? null;
const cards = p => [...p.steps, ...p.wrong];
export const cardOf = (p, id) => cards(p).find(c => c.id === id);

const hash = (text, seed) => { let h = 2166136261 ^ (seed + 1) * 7919; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return (h ^ h >>> 15) >>> 0; };
const mixed = (list, name, seed) => list.map((x, i) => [hash(name(x, i), seed), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
export const shelf = (p, mix) => mixed(cards(p), c => p.id + c.id, mix);
export const choices = (p, step, mix) => mixed(step.hole.choices.map((c, n) => ({ text: c.text, n })), c => p.id + step.id + c.n, mix);

export const fresh = (paper, mix = 1) => ({ mix, ...Object.fromEntries(pieces(paper).map(([, p]) => [p.id, EMPTY[p.kind]()])) });
export function ours(paper, mix = 1) {
  const kept = fresh(paper, mix);
  for (const [, p] of pieces(paper)) kept[p.id] = {
    verdict: () => p.right, truth: () => Object.fromEntries(p.items.map(i => [i.id, i.truth])), language: () => ({ machine: structuredClone(p.machine), regex: signsOf(p.regex) }),
    grammar: () => Object.fromEntries(ROWS.map(a => [a, signsOf(p.model[a] ?? '')])), proof: () => p.steps.map(s => ({ id: s.id, ...s.hole && { gap: s.hole.choices.findIndex(c => c.ok) } }))
  }[p.kind]();
  return kept;
}

export function touched(p, kept) {
  const k = kept[p.id];
  return { verdict: () => k !== null, truth: () => Object.keys(k).length > 0, proof: () => k.length > 0, language: () => k.machine.states.length + k.regex.length > 0, grammar: () => ROWS.some(a => k[a].length) }[p.kind]();
}
export function whole(p, kept) {
  const k = kept[p.id];
  return { verdict: () => k !== null, truth: () => p.items.every(i => i.id in k), proof: () => k.length === p.steps.length && k.every(c => !cardOf(p, c.id)?.hole || c.gap != null), language: () => touched(p, kept), grammar: () => k.S.length > 0 }[p.kind]();
}
const ofQuestion = (paper, n) => pieces(paper).filter(([q]) => q.n === n).map(x => x[1]);
export const stampOf = n => `stamp-${n}`;
export const filled = (paper, kept) => paper.questions.every(q => !waiting(paper, kept, q.n));
export const waiting = (paper, kept, n) => !kept[stampOf(n)] && ofQuestion(paper, n).some(p => !whole(p, kept));

const flip = (list, x, same = y => y === x) => { const i = list.findIndex(same); if (i < 0) list.push(x); else list.splice(i, 1); return true; };
const ACTS = {
  verdict: (p, k, set, verb, n) => verb === 'say' && (set(k === n ? null : n), true),
  truth: (p, k, set, verb, id, v) => { if (verb !== 'say' || !p.items.some(i => i.id === id)) return false; if (k[id] === v) delete k[id]; else k[id] = v; return true; },
  proof(p, k, set, verb, id, n) {
    const at = k.findIndex(c => c.id === id), card = cardOf(p, id); if (!card) return false;
    if (verb === 'put') return at < 0 && k.length < p.steps.length && !!k.push({ id });
    if (at < 0) return false;
    if (verb === 'drop') return k.splice(at, 1).length > 0;
    if (verb === 'fill') { if (!card.hole) return false; if (n == null) delete k[at].gap; else k[at].gap = n; return true; }
    const to = verb === 'up' ? at - 1 : verb === 'down' ? at + 1 : -1; if (to < 0 || to >= k.length) return false;
    [k[at], k[to]] = [k[to], k[at]]; return true;
  },
  language(p, k, set, verb, a, b, c) {
    const m = k.machine, has = q => m.states.includes(q);
    if (verb === 'tile') return k.regex.length < LONG.regex && (k.regex.splice(a, 0, b), true);
    if (verb === 'untile') return k.regex.splice(a, 1).length > 0;
    if (verb === 'circle') { if (m.states.length >= CIRCLES) return false; let i = 0; while (has(`q_${i}`)) i++; m.states.push(`q_${i}`); m.states.sort(); m.start ??= m.states.length === 1 ? `q_${i}` : null; return true; }
    if (!has(a)) return false;
    if (verb === 'uncircle') { m.states = m.states.filter(q => q !== a); m.finals = m.finals.filter(q => q !== a); m.moves = m.moves.filter(t => t[0] !== a && t[2] !== a); if (m.start === a) m.start = null; return true; }
    if (verb === 'start') { m.start = m.start === a ? null : a; return true; }
    if (verb === 'final') return flip(m.finals, a);
    return verb === 'arrow' && has(c) && flip(m.moves, [a, b, c], t => t[0] === a && t[1] === b && t[2] === c);
  },
  grammar(p, k, set, verb, row, at, sign) {
    if (verb === 'tile') return k[row].length < LONG.grammar && (k[row].splice(at, 0, sign), true);
    return verb === 'untile' && k[row].splice(at, 1).length > 0;
  }
};
export function act(paper, kept, id, verb, ...rest) {
  const [, n] = /^stamp-(\d)$/.exec(id) ?? [];
  if (n) {
    const q = paper.questions.find(x => x.n === +n); if (!q?.stamp) return false;
    if (kept[id]) return delete kept[id];
    return ofQuestion(paper, +n).every(p => !touched(p, kept)) && (kept[id] = true);
  }
  const [q, p] = pieces(paper).find(([, x]) => x.id === id) ?? []; if (!p || kept[stampOf(q.n)]) return false;
  return !!ACTS[p.kind](p, kept[id], v => { kept[id] = v; }, verb, ...rest);
}
