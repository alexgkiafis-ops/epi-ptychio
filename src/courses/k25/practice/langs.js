/* The languages that practice throws dice for: each one a sentence, a machine whose states mean something, and an expression. test/practice.test.js
   holds the three against each other.

     { key, alphabet, all, is, isnt, has(word), machine, means: { q0: '…' }, regex, kind }
        all    «τελειώνουν σε ab», after «όσες λέξεις»       is, isnt   «τελειώνει σε ab», «δεν τελειώνει σε ab», after the name of a word
        machine  { alphabet, states: ['q0'…], start, finals, moves } as src/theory/automata.js has them, with the fewest states there can be
        means    what is so of the word read up to here, exactly when the machine stands there
     ends has hasnt starts mod atleast atmost exactly length after before order     make one. two(A, B)  both at once: a state for each pair
     draw(r, level)       one of them            tell(L, w)   «τελειώνει σε ab» or «δεν τελειώνει σε ab», whichever is so
     picture(machine, { miss, id })   the same machine as floor.js and drawing.js want it: states [{ id, name: 'q_0', x, y, loop }],
                          and ε on the arrows that read nothing. To look at, not for src/theory
     table(machine, miss)             its arrows as text, a line for each state
     wrong(L, machine)    the shortest word on which another machine fails L, as a sentence. null: it is right */
import { accepts, differ } from '../../../theory/automata.js';
import { count } from '../../../theory/words.js';
import { ε, num } from './kit.js';

const AB = ['a', 'b'], other = x => x === 'a' ? 'b' : 'a', ANY = '(a ∪ b)*', id = i => `q${i}`;
export const name = q => q.replace(/^q/, 'q_');
/** next(i, letter) → place of the state it goes to */
const build = (n, next, finals, start = 0) => {
  const states = Array.from({ length: n }, (_, i) => id(i));
  return { alphabet: AB, states, start: id(start), finals: states.filter((_, i) => finals(i)), moves: states.flatMap((q, i) => AB.map(l => [q, l, id(next(i, l))])) };
};
const lang = (L, means) => ({ alphabet: AB, isnt: `δεν ${L.is}`, ...L, means: Object.fromEntries(means.map((m, i) => [id(i), m])) });
const LOST = 'άρα δεν σώζεται πια, ό,τι κι αν ακολουθήσει';

/* The longest beginning of p that ends the word p[0…i) + letter. */
const slide = (p, i, l) => { const w = p.slice(0, i) + l; let k = Math.min(p.length, w.length); while (!w.endsWith(p.slice(0, k))) k--; return k; };
const begun = (p, whole = true) => [...p].map((_, i) => {
  if (!i) return `δεν τελειώνει σε ${p[0]}`;
  const more = [...p].map((_, j) => p.slice(0, j + 1)).filter(t => t.length > i && (whole || t !== p) && t.endsWith(p.slice(0, i)));
  return `τελειώνει σε ${p.slice(0, i)}${more.length ? `, αλλά όχι σε ${more.join(' ούτε σε ')}` : ''}`;
});

export const ends = p => lang({ key: `ends ${p}`, kind: 'pattern', all: `τελειώνουν σε ${p}`, is: `τελειώνει σε ${p}`, has: w => w.endsWith(p), regex: ANY + p,
  machine: build(p.length + 1, (i, l) => slide(p, i, l), i => i === p.length) }, [...begun(p), `τελειώνει σε ${p}`]);
export const has = p => lang({ key: `has ${p}`, kind: 'pattern', all: `έχουν κάπου μέσα το ${p}`, is: `έχει μέσα το ${p}`, has: w => w.includes(p), regex: ANY + p + ANY,
  machine: build(p.length + 1, (i, l) => i === p.length ? i : slide(p, i, l), i => i === p.length) }, [...begun(p, false).map(m => `δεν έχει ακόμα το ${p}, και ${m}`), `έχει ήδη μέσα το ${p}`]);
export const hasnt = p => { const L = has(p), n = p.length, x = p[0], y = other(x);
  return { ...L, key: `hasnt ${p}`, all: `δεν έχουν πουθενά το ${p}`, is: `δεν έχει μέσα το ${p}`, isnt: `έχει μέσα το ${p}`, has: w => !w.includes(p),
    regex: p === x + x ? `(${y} ∪ ${x}${y})*(${x} ∪ ε)` : p === x + y ? `${y}*${x}*` : null, machine: { ...L.machine, finals: L.machine.states.slice(0, n) } }; };
export const starts = p => lang({ key: `starts ${p}`, kind: 'phase', all: `αρχίζουν με ${p}`, is: `αρχίζει με ${p}`, has: w => w.startsWith(p), regex: p + ANY,
  machine: build(p.length + 2, (i, l) => i > p.length || i === p.length ? i : l === p[i] ? i + 1 : p.length + 1, i => i === p.length) },
  [...[...p].map((_, i) => i ? `είναι ακριβώς ${p.slice(0, i)}` : 'είναι η ε, δεν διαβάστηκε τίποτα'), `αρχίζει με ${p}`, `δεν αρχίζει με ${p}, ${LOST}`]);

const left = (x, m, k) => m === 2 ? `έχει ${k ? 'περιττό' : 'άρτιο'} πλήθος ${x}` : k ? `έχει πλήθος ${x} που με το ${m} αφήνει υπόλοιπο ${k}` : `έχει πλήθος ${x} πολλαπλάσιο του ${m}`;
const many = text => text.replace(/^έχει/, 'έχουν');
export const mod = (x, m, k = 0) => { const y = other(x), one = `${x}${y}*`;
  return lang({ key: `mod ${x} ${m} ${k}`, kind: 'remainder', all: many(left(x, m, k)), is: left(x, m, k), ...m === 2 ? { isnt: left(x, 2, 1 - k) } : {}, has: w => count(w, x) % m === k,
    regex: `${y}*${one.repeat(k)}(${one.repeat(m)})*`, machine: build(m, (i, l) => l === x ? (i + 1) % m : i, i => i === k) }, Array.from({ length: m }, (_, i) => left(x, m, i))); };
export const length = (m, k = 0) => { const say = i => m === 2 ? `έχει ${i ? 'περιττό' : 'άρτιο'} μήκος` : i ? `έχει μήκος που με το ${m} αφήνει υπόλοιπο ${i}` : `έχει μήκος πολλαπλάσιο του ${m}`;
  return lang({ key: `length ${m} ${k}`, kind: 'remainder', all: many(say(k)), is: say(k), ...m === 2 ? { isnt: say(1 - k) } : {}, has: w => w.length % m === k,
    regex: `${'(a ∪ b)'.repeat(k)}(${'(a ∪ b)'.repeat(m)})*`, machine: build(m, i => (i + 1) % m, i => i === k) }, Array.from({ length: m }, (_, i) => say(i))); };

const stairs = (x, k, last) => [...Array.from({ length: k + 1 }, (_, i) => i ? `έχει ακριβώς ${num(i)} ${x}` : `δεν έχει κανένα ${x}`).slice(0, last ? k : k + 1), last ? `έχει ${num(k)} ${x} ή περισσότερα` : `έχει πάνω από ${num(k)} ${x}`];
export const atleast = (x, k) => { const y = other(x);
  return lang({ key: `atleast ${x} ${k}`, kind: 'phase', all: `έχουν τουλάχιστον ${num(k)} ${x}`, is: `έχει τουλάχιστον ${num(k)} ${x}`, has: w => count(w, x) >= k, regex: `${(y + '*' + x).repeat(k)}${ANY}`,
    machine: build(k + 1, (i, l) => l === x ? Math.min(k, i + 1) : i, i => i === k) }, stairs(x, k, true)); };
export const atmost = (x, k) => { const y = other(x);
  return lang({ key: `atmost ${x} ${k}`, kind: 'phase', all: `έχουν το πολύ ${num(k)} ${x}`, is: `έχει το πολύ ${num(k)} ${x}`, isnt: `έχει πάνω από ${num(k)} ${x}`, has: w => count(w, x) <= k, regex: `${y}*${`(${x} ∪ ε)${y}*`.repeat(k)}`,
    machine: build(k + 2, (i, l) => l === x ? Math.min(k + 1, i + 1) : i, i => i <= k) }, stairs(x, k)); };
export const exactly = (x, k) => { const y = other(x);
  return lang({ key: `exactly ${x} ${k}`, kind: 'phase', all: `έχουν ακριβώς ${num(k)} ${x}`, is: `έχει ακριβώς ${num(k)} ${x}`, has: w => count(w, x) === k, regex: `${y}*${`${x}${y}*`.repeat(k)}`,
    machine: build(k + 2, (i, l) => l === x ? Math.min(k + 1, i + 1) : i, i => i === k) }, stairs(x, k)); };

/* Every x has a y right behind it, or right before it. */
export const after = x => { const y = other(x);
  return lang({ key: `after ${x}`, kind: 'phase', all: `έχουν αμέσως μετά από κάθε ${x} ένα ${y}`, is: `έχει αμέσως μετά από κάθε ${x} ένα ${y}`, isnt: `έχει ένα ${x} χωρίς ${y} αμέσως μετά`, has: w => !w.endsWith(x) && !w.includes(x + x), regex: `(${y} ∪ ${x}${y})*`,
    machine: build(3, (i, l) => i === 2 ? 2 : l === y ? 0 : i + 1, i => i === 0) }, [`είναι σωστή ως εδώ, και δεν τελειώνει σε ${x}`, `είναι σωστή ως εδώ, αλλά τελειώνει σε ${x} και περιμένει ένα ${y}`, `έχει ένα ${x} με ${x} αμέσως μετά, ${LOST}`]); };
export const before = x => { const y = other(x);
  return lang({ key: `before ${x}`, kind: 'phase', all: `έχουν αμέσως πριν από κάθε ${x} ένα ${y}`, is: `έχει αμέσως πριν από κάθε ${x} ένα ${y}`, isnt: `έχει ένα ${x} χωρίς ${y} αμέσως πριν`, has: w => !w.startsWith(x) && !w.includes(x + x), regex: `(${y} ∪ ${y}${x})*`,
    machine: build(3, (i, l) => i === 2 ? 2 : l === y ? 1 : i ? 0 : 2, i => i < 2) }, [`είναι σωστή ως εδώ, και δεν τελειώνει σε ${y}`, `είναι σωστή ως εδώ, και τελειώνει σε ${y}`, `έχει ένα ${x} χωρίς ${y} αμέσως πριν, ${LOST}`]); };
export const order = x => { const y = other(x);
  return lang({ key: `order ${x}`, kind: 'phase', all: `έχουν όλα τα ${x} πριν από όλα τα ${y}`, is: `έχει όλα τα ${x} πριν από όλα τα ${y}`, isnt: `έχει ένα ${x} μετά από ${y}`, has: w => !w.includes(y + x), regex: `${x}*${y}*`,
    machine: build(3, (i, l) => i === 2 ? 2 : l === y ? 1 : i ? 2 : 0, i => i < 2) }, [`δεν έχει ακόμα κανένα ${y}`, `έχει ήδη ${y}, και μετά από αυτό κανένα ${x}`, `έχει ένα ${x} μετά από ${y}, ${LOST}`]); };

/** Both at once. The pairs it can reach, in the order it meets them. */
export function two(A, B) {
  const to = (m, q, l) => m.moves.find(([p, c]) => p === q && c === l)[2], pairs = [[A.machine.start, B.machine.start]], moves = [];
  const at = ([p, q]) => { let i = pairs.findIndex(x => x[0] === p && x[1] === q); if (i < 0) i = pairs.push([p, q]) - 1; return id(i); };
  for (let i = 0; i < pairs.length; i++) for (const l of AB) moves.push([id(i), l, at([to(A.machine, pairs[i][0], l), to(B.machine, pairs[i][1], l)])]);
  const L = lang({ key: `${A.key} & ${B.key}`, kind: 'two', all: `${A.all} και ${B.all}`, is: `${A.is} και ${B.is}`, isnt: 'δεν τα έχει και τα δύο', has: w => A.has(w) && B.has(w), regex: null, parts: [A, B],
    machine: { alphabet: AB, states: pairs.map((_, i) => id(i)), start: 'q0', finals: pairs.flatMap(([p, q], i) => A.machine.finals.includes(p) && B.machine.finals.includes(q) ? [id(i)] : []), moves } },
  pairs.map(([p, q]) => `${A.means[p]} και ${B.means[q]}`));
  return { ...L, pairs };
}

const letter = r => r.of(AB), spell = (r, n) => Array.from({ length: n }, () => letter(r)).join('');
export function draw(r, level = 1) {
  const x = letter(r);
  if (level < 2) return r.of([() => ends(spell(r, 1 + r.int(2))), () => has(spell(r, 2)), () => mod(x, 2, r.int(2)), () => atleast(x, 1 + r.int(2)), () => starts(spell(r, 1 + r.int(2))), () => length(2, r.int(2))])();
  if (level < 3) return r.of([() => ends(spell(r, 2)), () => has(spell(r, 2)), () => hasnt(spell(r, 2)), () => mod(x, 3, r.int(3)), () => atmost(x, 1 + r.int(2)), () => exactly(x, 1 + r.int(2)), () => after(x), () => before(x), () => order(x), () => length(3, r.int(3))])();
  return r.of([() => ends(spell(r, 3)), () => has(spell(r, 3)), () => hasnt(spell(r, 3)), () => mod(x, 3 + r.int(2), r.int(3)), () => atmost(x, 2), () => exactly(x, 2), () => two(mod(x, 2, r.int(2)), mod(other(x), 2, r.int(2)))])();
}
export { spell, letter, other };

export const tell = (L, w) => L.has(w) ? L.is : L.parts ? L.parts.filter(p => !p.has(w)).map(p => p.isnt).join(' και ') : L.isnt;

/* ---------- A machine to look at ---------- */
/* Seven metres from middle to middle, as on the coast. Up to three in a row of two and one, then rows of two or three. */
const SEATS = { 1: [[0, 0]], 2: [[-3.5, 0], [3.5, 0]], 3: [[-3.5, -3.5], [3.5, -3.5], [0, 3.5]], 4: [[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]] };
export function picture(m, { miss = [], id = 'practice' } = {}) {
  const n = m.states.length, wide = Math.ceil(n / 2), seat = i => SEATS[n]?.[i] ?? [(i % wide - (wide - 1) / 2) * 7, i < wide ? -3.5 : 3.5];
  return { ...m, id, miss, moves: m.moves.map(([p, l, q]) => [p, ε(l), q]), states: m.states.map((q, i) => { const [x, y] = seat(i); return { id: q, name: name(q), x, y, loop: y > 0 ? 180 : 0 }; }) };
}
export function table(m, miss = []) {
  const gone = new Set(miss.map(([q, l]) => `${q} ${l}`)), labels = [...new Set([...m.alphabet, ...m.moves.map(x => x[1])])];
  return m.states.map(q => {
    const marks = [q === m.start && 'αρχική', m.finals.includes(q) && 'τελική'].filter(Boolean).join(', ');
    const out = labels.flatMap(l => { const to = m.moves.filter(([p, c]) => p === q && c === l).map(x => name(x[2])); return gone.has(`${q} ${l}`) ? [`με ${ε(l)} ?`] : to.length ? [`με ${ε(l)} ${to.join(' ή ')}`] : []; });
    return `${name(q)}${marks ? ` (${marks})` : ''}: ${out.join(', ') || 'κανένα βέλος'}`;
  }).join('\n');
}
export const seen = (m, more = {}) => ({ kind: 'machine', machine: picture(m, more), text: table(m, more.miss) + (more.word !== undefined ? `\nλέξη: ${ε(more.word)}` : ''), ...more.word !== undefined ? { word: more.word } : {}, ...more.means ? { means: more.means } : {} });

export function wrong(L, m) {
  const d = differ(m, L.machine);
  return d && `Τότε η λέξη ${ε(d.word)} παίρνει ${d.a ? 'ΝΑΙ' : 'ΟΧΙ'}. Όμως η ${ε(d.word)} ${tell(L, d.word)}, άρα πρέπει να πάρει ${d.b ? 'ΝΑΙ' : 'ΟΧΙ'}.`;
}
export const verdict = (m, w) => accepts(m, w) ? 'ΝΑΙ' : 'ΟΧΙ';
