/* Finite automata and what the course does with them. A machine is plain data:

     { alphabet: ['a', 'b'], states: ['q0', 'q1'], start: 'q0', finals: ['q1'], moves: [['q0', 'a', 'q1'], …] }

   A move is [from, label, to]. The label '' is an ε move, and a longer label reads many symbols at once, because the course
   has Δ ⊆ K × Σ* × K. Half-built machines are welcome everywhere: a move with an unknown state or symbol is never taken, nor one
   whose label is not chosen yet (null, or anything that is not a string), the same move twice counts once, a place of the
   alphabet that is still empty (null or '') is left out, and a machine without a start accepts nothing. No function changes what it is given. A symbol is one character, also one that JS keeps in two
   places, like 🐦. An emoji put together from many characters (a flag, 🕊 with its invisible mark) cannot be a symbol: its moves
   are never taken, and problems calls its parts unknown-symbol.

   Looking
     problems(m)          what keeps it from being a legal deterministic machine, [] when nothing does: [{ kind, state?, symbol? }].
                          In this order: no-start · unknown-state · unknown-symbol, epsilon, long (state the move leaves, and the
                          symbol or the whole label. A label not chosen yet is an unknown-symbol without symbol) · then state by
                          state double and missing (state, symbol). Nothing is called missing where a long label begins with it
     isDeterministic(m)   no problems: exactly one move for each state and symbol, no ε, no long labels
   Running
     accepts(m, word)     boolean
     run(m, word)         [{ at: [states], read }, …] the states it may be in after each symbol, ε moves included, and what it has
                          read by then. A copy in the middle of a long label is in no state: run split(m) to see those too
     paths(m, word, limit = 200)   its copies, each until it accepts or is stuck: [{ moves: [index in m.moves, …], end: state,
                          left: 'unread part', ok: boolean }]. The list is cut at `limit`, so one of that length may not be
                          all of them, but if the word is accepted, a copy that accepts is always in it
     loop(m, word)        { x, y, z, state } at the first state the run visits twice, or null. A nondeterministic machine is
                          followed along a run that accepts
   Making another machine. Added states get ′ after their name when it is taken
     split(m)             «Βήμα 1» of the course: labels of at most one symbol, with new states p1, p2 … on the way
     determinize(m)       «Βήμα 2»: the sets of states it can really be in, named 'q0', '{q0,q1}', '∅', plus
                          sets: { name: [old states] }, where the old states are those of split(m)
     complete(m)          a sink '∅' where moves are missing. The same machine when none are
     complement(m)        a deterministic machine only swaps its finals, any other is completed or determinized first
     product(a, b, how)   how: 'and' | 'or' | 'minus' | 'xor'. The pairs it can reach, named 'p,q'
     minimize(m)          smallest deterministic one. Each state keeps the name of the first old one it stands for, plus
                          sets: { name: [old states that do this same job] }
     canonical(m)         the same with states q0, q1 … in shortlex order of first visit and the alphabet sorted, so equal
                          languages of one alphabet give equal JSON
     union(a, b) · concat(a, b) · star(m) · reversal(m)   the ε constructions of the course. New start state: s
     relabel(m, { a: 'b', b: '' })   other symbols on the moves. '' deletes one, 'ab' writes two, the rest stay
   Asking about the language
     shortest(m)          shortlex-first accepted word, or null
     words(m, n, { limit = 100000 })   the first n accepted words, fewer when there are no more. null when it gives up, because
                          they have more than `limit` letters in all. With two letters that is about 9000 words, but a* has only
                          one word of each length, so there it is 447, and fewer when the lengths have gaps.
                          100 words take about 1 ms, and giving up 10 to 20
     counts(m, n)         [how many accepted words have length 0, 1 … n], exact below 2^53
     isEmpty(m) · isFinite(m) · isAll(m)
     differ(a, b)         null when both accept the same, else { word, a: boolean, b: boolean } with the shortlex-first word on
                          which they disagree. Different alphabets are put together

   Following all copies of n states at once can take 2ⁿ sets. So determinize, minimize, canonical, complement, product, isAll,
   counts and differ take { limit } last and give up beyond it with null, or differ with { word: null, a: null, b: null }. The
   usual limit of 4096 is enough for any one machine of 12 states without long labels, and for the product of any two that are
   deterministic. The product of two that are not may need more.

   What a player builds almost never comes near that limit, but some machines of 12 states do reach all 4096 sets. One call of
   determinize, minimize or complement then takes 5 to 8 ms on a fast computer and 25 to 45 ms the first time, and more on a weak
   one. So whatever runs on every click passes { limit: 512 }: it gives up on such a machine in about 2 ms, the first time too. */
import { letters, reverse } from './words.js';

const LIMIT = 4096;

/* ---------- Looking ---------- */

export function problems(m) {
  const states = new Set(m.states), symbols = new Set(letters(m.alphabet)), out = new Map();
  const add = (kind, state, symbol) => out.set(JSON.stringify([kind, state, symbol]), { kind, ...state !== undefined && { state }, ...symbol !== undefined && { symbol } });
  if (!states.has(m.start)) add('no-start');
  for (const q of m.finals) if (!states.has(q)) add('unknown-state', q);
  for (const [p, , q] of m.moves) for (const s of [p, q]) if (!states.has(s)) add('unknown-state', s);
  for (const [p, u] of m.moves) if (!chosen(u)) add('unknown-symbol', p); else for (const s of u) if (!symbols.has(s)) add('unknown-symbol', p, s);
  const moves = m.moves.filter(t => chosen(t[1]));
  for (const [p, u] of moves) if (u === '') add('epsilon', p, u);
  for (const [p, u] of moves) if (isLong(u)) add('long', p, u);
  const place = places(m), goes = new Map(), twice = new Set(), long = new Set();
  for (const [p, u, q] of moves) {
    const i = place(p, head(u));
    if (isLong(u)) long.add(i); else if (!goes.has(i)) goes.set(i, q); else if (goes.get(i) !== q) twice.add(i);
  }
  for (const q of states) for (const s of symbols) {
    const i = place(q, s);
    if (twice.has(i)) add('double', q, s); else if (!goes.has(i) && !long.has(i)) add('missing', q, s);
  }
  return [...out.values()];
}

export const isDeterministic = m => !problems(m).length;

/* An arrow that was drawn before its letter was chosen has no label yet. That is not ε. */
const chosen = label => typeof label === 'string';

/* The length of 🐦 is 2, so labels are counted in characters. */
const head = label => [...label][0], isLong = label => label.length > 1 && label !== head(label);

/* One number for each pair of a state and a symbol, NaN when either is unknown. */
function places({ states, alphabet }) {
  const row = new Map(states.map((q, i) => [q, i])), column = new Map(alphabet.map((s, c) => [s, c]));
  return (q, s) => row.get(q) * alphabet.length + column.get(s);
}

/* ---------- Running ---------- */

/* The states after each part of the word, straight from the definition: (q, uw′) ⊢ (q′, w′) when (q, u, q′) ∈ Δ. */
function reach(m, word) {
  const at = Array.from({ length: word.length + 1 }, () => []), out = new Map(m.states.map(q => [q, []]));
  for (const t of m.moves) if (chosen(t[1]) && out.has(t[2])) out.get(t[0])?.push(t);
  let edge = 0; /* nothing gets past a symbol that is not in the alphabet */
  for (const s of word) if (m.alphabet.includes(s)) edge += s.length; else break;
  if (out.has(m.start)) at[0].push(m.start);
  at.forEach((here, i) => {
    for (const p of here) for (const [, u, q] of out.get(p)) { /* `here` grows while ε moves are followed */
      const j = i + u.length;
      if (j <= edge && word.startsWith(u, i) && !at[j].includes(q)) at[j].push(q);
    }
  });
  return at;
}

export function accepts(m, word) {
  const end = reach(m, word)[word.length];
  return m.finals.some(q => end.includes(q));
}

export function run(m, word) {
  const at = reach(m, word);
  let i = 0;
  return ['', ...word].map(s => { const here = at[i += s.length]; return { at: m.states.filter(q => here.includes(q)), read: word.slice(0, i) }; });
}

/* Copies of a machine on a word. A copy is { state, read, move, from }: how much it has read, and the move and the copy it came from. */
function copies(m, word) {
  const works = usable(m), finals = new Set(m.finals), seen = new Set(), moves = [];
  m.moves.forEach(([p, u, q], i) => { const key = JSON.stringify([p, u, q]); if (works([p, u, q]) && !seen.has(key)) { seen.add(key); moves.push([p, u, q, i]); } });
  const been = (c, state, read) => { for (; c && c.read === read; c = c.from) if (c.state === state) return true; return false; };
  return {
    first: m.states.includes(m.start) ? [{ state: m.start, read: 0, move: -1, from: null }] : [],
    wins: c => c.read === word.length && finals.has(c.state),
    next: c => moves.filter(([p, u, q]) => p === c.state && word.startsWith(u, c.read) && (u || !been(c, q, c.read)))
      .map(([, u, q, move]) => ({ state: q, read: c.read + u.length, move, from: c }))
  };
}

export function paths(m, word, limit = 200) {
  const { first, wins, next } = copies(m, word), out = [], stack = [...first];
  const tell = c => {
    const moves = [];
    for (let k = c; k.from; k = k.from) moves.push(k.move);
    return { moves: moves.reverse(), end: c.state, left: word.slice(c.read), ok: wins(c) };
  };
  while (stack.length && out.length < limit) {
    const c = stack.pop(), on = wins(c) ? [] : next(c);
    if (on.length) stack.push(...on.reverse()); else out.push(tell(c));
  }
  if (stack.length && !out.some(p => p.ok)) {
    const seen = new Set(), queue = [...first];
    for (const c of queue) {
      if (wins(c)) { out.splice(-1, 1, tell(c)); break; }
      for (const d of next(c)) if (!seen.has(d.read + ' ' + d.state)) { seen.add(d.read + ' ' + d.state); queue.push(d); }
    }
  }
  return out;
}

export function loop(m, word) {
  const some = paths(m, word, 2), path = some.find(p => p.ok) ?? (some.length === 1 ? some[0] : null), seen = new Map([[m.start, 0]]);
  let read = 0;
  for (const i of path?.moves ?? []) {
    const [, u, q] = m.moves[i], from = seen.get(q);
    read += u.length;
    if (from !== undefined) return { x: word.slice(0, from), y: word.slice(from, read), z: word.slice(read), state: q };
    seen.set(q, read);
  }
  return null;
}

/* ---------- Machines as numbers ---------- */

/* Can this move ever be taken? Only when its states and symbols exist. */
function usable(m) {
  const states = new Set(m.states), symbols = new Set(m.alphabet);
  return ([p, u, q]) => { if (!chosen(u)) return false; for (const s of u) if (!symbols.has(s)) return false; return states.has(p) && states.has(q); };
}

/* A copy with only what can be used. A start that does not exist becomes null. */
function tidy(m) {
  const states = new Set(m.states);
  return {
    alphabet: letters(m.alphabet), states: [...states], start: states.has(m.start) ? m.start : null,
    finals: [...new Set(m.finals)].filter(q => states.has(q)), moves: m.moves.filter(usable(m)).map(t => [...t])
  };
}

/* The names, with ′ added to those already used by an earlier one. */
function distinct(names) {
  const seen = new Set();
  return names.map(q => { for (const { size } = seen; seen.add(q).size === size;) q += '′'; return q; });
}
const fresh = (states, name) => distinct([...states, name]).at(-1);
const together = (a, b) => letters([...a.alphabet, ...b.alphabet]);

const NONE = [];

/* States and symbols by their place. to[q * k + c] lists the states after q reads symbol c, and begin those before anything is
   read, with the ε moves that follow included. That way ε moves never have to be looked at again. */
function number(m, alphabet = letters(m.alphabet)) {
  const { states, start, finals, moves } = split(m), k = alphabet.length, last = new Set(finals), to = Array(states.length * k).fill(NONE);
  const row = new Map(states.map((q, i) => [q, i])), column = new Map(alphabet.map((s, c) => [s, c]));
  const near = states.map((_, q) => [q]), free = states.map(() => []);
  for (const [p, u, q] of moves) if (!u) free[row.get(p)].push(row.get(q));
  for (const list of near) for (const q of list) for (const r of free[q]) if (!list.includes(r)) list.push(r); /* the list grows meanwhile */
  for (const [p, u, q] of moves) if (u) {
    const i = row.get(p) * k + column.get(u), more = near[row.get(q)];
    to[i] = to[i] === NONE ? more : [...new Set([...to[i], ...more])];
  }
  return { alphabet, k, names: states, to, begin: start === null ? NONE : near[row.get(start)], final: states.map(q => last.has(q)) };
}

/* All copies of a machine at once, as a deterministic table that is worked out only as far as it is asked for. Its states are
   numbers in the order they are met, 0 is the start: ends[i] says if state i accepts, go(i, c) what follows, sets[i] where the copies are. */
function follow(m, symbols) {
  const x = number(m, symbols), { alphabet, k } = x, { start, step, wins, members } = x.names.length < 32 ? asBits(x) : asText(x);
  const sets = [], ends = [], next = [], who = [], ids = new Map();
  const meet = set => {
    let i = ids.get(set);
    if (i === undefined) { ids.set(set, i = sets.length); sets.push(set); ends.push(wins(set)); }
    return i;
  };
  meet(start);
  return {
    alphabet, k, sets, ends, next, go: (i, c) => next[i * k + c] ??= meet(step(sets[i], c)), members: i => who[i] ??= members(sets[i]),
    name: i => { const some = who[i] ??= members(sets[i]); return some.length > 1 ? `{${some.join()}}` : some[0] ?? '∅'; }
  };
}

/* Two ways to write a set of states down so that equal sets are ===. Up to 31 states are the bits of one number, which is by far the fastest … */
function asBits({ k, names, to, begin, final }) {
  const bits = list => { let b = 0; for (const q of list) b |= 1 << q; return b; }, after = to.map(bits), last = final.reduce((b, yes, q) => yes ? b | 1 << q : b, 0);
  return {
    start: bits(begin), wins: set => (set & last) !== 0, members: set => { const out = []; for (; set; set &= set - 1) out.push(names[31 - Math.clz32(set & -set)]); return out; },
    step(set, c) { let b = 0; for (; set; set &= set - 1) b |= after[(31 - Math.clz32(set & -set)) * k + c]; return b; }
  };
}
/* … and more, up to 55 thousand, are a string with one character for each, in order. */
function asText({ k, names, to, begin, final }) {
  const mark = new Int32Array(names.length), found = new Uint16Array(names.length);
  let now = 1, size = 0;
  const add = list => { for (const q of list) if (mark[q] !== now) { mark[q] = now; found[size++] = q; } };
  const text = () => {
    const all = String.fromCharCode(...size > 1 ? found.subarray(0, size).sort() : found.subarray(0, size));
    now++; size = 0;
    return all;
  };
  add(begin);
  return {
    start: text(), members: set => Array.from(set, s => names[s.charCodeAt(0)]),
    wins(set) { for (let i = 0; i < set.length; i++) if (final[set.charCodeAt(i)]) return true; return false; },
    step(set, c) { for (let i = 0; i < set.length; i++) add(to[set.charCodeAt(i) * k + c]); return text(); }
  };
}

/* The whole table, or null when it is too big. */
function whole(m, { limit = LIMIT } = {}, symbols) {
  const d = follow(m, symbols);
  for (let i = 0; i < d.sets.length; i++) {
    if (d.sets.length > limit) return null;
    for (let c = 0; c < d.k; c++) d.go(i, c);
  }
  return d;
}

/* The same table without states that do the same job (Moore): of[i] is the new number of state i, first[j] an old number of state j.
   New numbers follow the order of the old ones, so the order of first visit is kept. */
function smallest({ alphabet, k, next, ends }) {
  const n = ends.length, size = 4 << 31 - Math.clz32(n), slots = new Int32Array(size);
  let of = Int32Array.from(ends), first = [];
  const same = (i, j) => { if (of[i] !== of[j]) return false; for (let c = 0; c < k; c++) if (of[next[i * k + c]] !== of[next[j * k + c]]) return false; return true; };
  for (let before = -1; before !== first.length;) {
    before = first.length; first = []; slots.fill(-1);
    const now = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      let h = of[i], at;
      for (let c = 0; c < k; c++) h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d) + of[next[i * k + c]] | 0;
      for (at = Math.imul(h, 0x9e3779b1) >>> 7 & size - 1; slots[at] >= 0 && !same(i, slots[at]); at = at + 1 & size - 1);
      if (slots[at] < 0) { slots[at] = i; now[i] = first.length; first.push(i); } else now[i] = now[slots[at]];
    }
    of = now;
  }
  const least = [];
  for (const i of first) for (let c = 0; c < k; c++) least.push(of[next[i * k + c]]);
  return { alphabet, of, first, ends: first.map(i => ends[i]), next: least };
}

/* A table back as a machine. */
function draw(states, { alphabet, next, ends }) {
  const moves = [];
  for (const q of states) for (const s of alphabet) moves.push([q, s, states[next[moves.length]]]);
  return { alphabet, states, start: states[0], finals: states.filter((_, i) => ends[i]), moves };
}

/* ---------- Making another machine ---------- */

export function split(m) {
  const x = tidy(m);
  if (!x.moves.some(([, u]) => isLong(u))) return x;
  const taken = new Set(x.states), moves = [];
  let i = 0;
  const pass = () => { do i++; while (taken.has('p' + i)); x.states.push('p' + i); return 'p' + i; };
  for (let [p, u, q] of x.moves) {
    const letters = [...u], last = letters.pop() ?? '';
    for (const s of letters) { const r = pass(); moves.push([p, s, r]); p = r; }
    moves.push([p, last, q]);
  }
  return { ...x, moves };
}

export function determinize(m, options) {
  const d = whole(m, options);
  if (!d) return null;
  const states = distinct(d.sets.map((_, i) => d.name(i)));
  return { ...draw(states, d), sets: Object.fromEntries(states.map((q, i) => [q, d.members(i)])) };
}

export function complete(m) {
  const x = tidy(m), place = places(x), goes = new Set(x.moves.map(([p, u]) => place(p, head(u)))), sink = fresh(x.states, '∅');
  const gaps = x.states.flatMap(q => x.alphabet.filter(s => !goes.has(place(q, s))).map(s => [q, s, sink]));
  if (gaps.length) { x.states.push(sink); x.moves.push(...gaps, ...x.alphabet.map(s => [sink, s, sink])); }
  return x;
}

export function complement(m, options) {
  const x = problems(m).every(p => p.kind === 'missing') ? complete(m) : determinize(m, options);
  if (!x) return null;
  const finals = new Set(x.finals);
  return { ...x, finals: x.states.filter(q => !finals.has(q)) };
}

const HOW = { and: (x, y) => x && y, or: (x, y) => x || y, minus: (x, y) => x && !y, xor: (x, y) => x !== y };

export function product(a, b, how, { limit = LIMIT } = {}) {
  const alphabet = together(a, b), k = alphabet.length, A = follow(a, alphabet), B = follow(b, alphabet), row = limit + k + 1;
  const pairs = [[0, 0]], ids = new Map([[0, 0]]), next = [], ends = [];
  for (const [p, q] of pairs) {
    if (pairs.length > limit) return null;
    ends.push(HOW[how](A.ends[p], B.ends[q]));
    for (let c = 0; c < k; c++) {
      const i = A.go(p, c), j = B.go(q, c), key = i * row + j; /* there are never more sets than pairs, so j < row */
      let id = ids.get(key);
      if (id === undefined) { ids.set(key, id = pairs.length); pairs.push([i, j]); }
      next.push(id);
    }
  }
  const left = A.sets.map((_, i) => A.name(i)), right = B.sets.map((_, j) => B.name(j));
  return draw(distinct(pairs.map(([p, q]) => left[p] + ',' + right[q])), { alphabet, next, ends });
}

export function minimize(m, options) {
  const d = whole(m, options);
  if (!d) return null;
  const least = smallest(d), old = distinct(d.sets.map((_, i) => d.name(i))), states = least.first.map(i => old[i]), alike = states.map(() => []);
  old.forEach((q, i) => alike[least.of[i]].push(q));
  return { ...draw(states, least), sets: Object.fromEntries(states.map((q, i) => [q, alike[i]])) };
}

export function canonical(m, options) {
  const d = whole(m, options, letters(m.alphabet).sort());
  if (!d) return null;
  const least = smallest(d);
  return draw(least.first.map((_, i) => 'q' + i), least);
}

/* Both machines tidy, and the second with other names where the first has them already. */
function apart(a, b) {
  const x = tidy(a), y = tidy(b), names = distinct([...x.states, ...y.states]).slice(x.states.length);
  const to = new Map(y.states.map((q, i) => [q, names[i]]));
  return [x, { ...y, states: names, start: to.get(y.start) ?? null, finals: y.finals.map(q => to.get(q)), moves: y.moves.map(([p, u, q]) => [to.get(p), u, to.get(q)]) }];
}
/* ε moves from every state of a list to the start of a machine, if it has one. */
const jump = (from, { start }) => start === null ? [] : from.map(q => [q, '', start]);

export function union(a, b) {
  const [x, y] = apart(a, b), s = fresh([...x.states, ...y.states], 's');
  return {
    alphabet: together(a, b), states: [s, ...x.states, ...y.states], start: s, finals: [...x.finals, ...y.finals],
    moves: [...jump([s], x), ...jump([s], y), ...x.moves, ...y.moves]
  };
}

export function concat(a, b) {
  const [x, y] = apart(a, b);
  return { alphabet: together(a, b), states: [...x.states, ...y.states], start: x.start, finals: y.finals, moves: [...x.moves, ...jump(x.finals, y), ...y.moves] };
}

export function star(m) {
  const x = tidy(m), s = fresh(x.states, 's');
  return { ...x, states: [s, ...x.states], start: s, finals: [s, ...x.finals], moves: [...jump([s], x), ...x.moves, ...jump(x.finals, x)] };
}

/** Turns every move round. The start becomes the only final, and s leads to the old finals unless there is exactly one to begin from. */
export function reversal(m) {
  const x = tidy(m), alone = x.finals.length === 1, s = alone ? x.finals[0] : fresh(x.states, 's');
  return {
    ...x, states: alone ? x.states : [s, ...x.states], start: s, finals: x.start === null ? [] : [x.start],
    moves: [...alone ? [] : x.finals.map(q => [s, '', q]), ...x.moves.map(([p, u, q]) => [q, reverse(u), p])]
  };
}

export function relabel(m, map) {
  const x = tidy(m), put = u => [...u].map(s => map[s] ?? s).join('');
  return { ...x, alphabet: [...new Set(put(x.alphabet))], moves: x.moves.map(([p, u, q]) => [p, put(u), q]) };
}

/* ---------- Asking about the language ---------- */

/* How a machine can end. on[q] lists the states one symbol after q, live(r) marks those that still accept something of exactly r more symbols. */
function endings(m) {
  const { alphabet, k, to, begin, final } = number(m), marks = [final], on = final.map((_, q) => [...new Set(to.slice(q * k, q * k + k).flat())]);
  const live = r => { while (marks.length <= r) { const last = marks.at(-1); marks.push(on.map(list => list.some(q => last[q]))); } return marks[r]; };
  return { alphabet, k, to, begin, final, on, live };
}

export function words(m, n, { limit = 100000 } = {}) {
  const { alphabet, k, to, begin, final, live } = endings(m), out = [], path = [], met = new Map();
  /* A set of states, met once however many words lead to it, with what is known of it: what follows, and how many more symbols it can take. */
  const place = set => { const key = [...set].sort().join(); return met.get(key) ?? met.set(key, { set, next: [], can: [] }).get(key); };
  const go = (p, c) => p.next[c] ??= place(p.set.length === 1 ? to[p.set[0] * k + c] : [...new Set(p.set.flatMap(q => to[q * k + c]))]);
  const can = (p, r) => p.can[r] ??= p.set.some(q => live(r)[q]);
  const first = place(begin);
  let written = 0;
  /* A word as long as there are states goes round a loop, and without it is shorter by that much at most. So after that many lengths with nothing there is nothing more. */
  for (let length = 0, quiet = 0; out.length < n && quiet < final.length && live(length).includes(true); length++) {
    if (!can(first, length)) { quiet++; continue; }
    quiet = 0;
    const stack = [[first, 0, '']];
    while (stack.length && out.length < n) {
      const [p, read, s] = stack.pop(); /* path holds the word up to here, so nothing is copied before it is whole */
      if (read) path[read - 1] = s;
      if (read === length) {
        if ((written += length) > limit) return null;
        out.push(path.slice(0, length).join(''));
      } else for (let c = k - 1; c >= 0; c--) if (can(go(p, c), length - read - 1)) stack.push([go(p, c), read + 1, alphabet[c]]);
    }
  }
  return out;
}

export const shortest = m => words(m, 1, { limit: Infinity })[0] ?? null;
export const isEmpty = m => shortest(m) === null;

/** Infinite exactly when a loop lies on some way from the start to a final state. */
export function isFinite(m) {
  const { begin, final, on } = endings(m), back = on.map(() => []);
  on.forEach((list, p) => { for (const q of list) back[q].push(p); });
  const spread = (from, next) => { const all = new Set(from); for (const q of all) for (const r of next[q]) all.add(r); return all; }; /* the set grows meanwhile */
  const met = spread(begin, on), useful = new Set([...spread(final.flatMap((yes, q) => yes ? q : []), back)].filter(q => met.has(q)));
  /* Take away, again and again, what no other useful state leads to. Only loops, and what follows them, stay. */
  const ways = back.map(list => list.filter(p => useful.has(p)).length), free = [...useful].filter(q => !ways[q]);
  for (const q of free) for (const r of on[q]) if (useful.has(r) && !--ways[r]) free.push(r);
  return free.length === useful.size;
}

export function isAll(m, { limit = LIMIT } = {}) {
  const d = follow(m);
  for (let i = 0; i < d.sets.length; i++) {
    if (!d.ends[i]) return false;
    if (d.sets.length > limit) return null;
    for (let c = 0; c < d.k; c++) d.go(i, c);
  }
  return true;
}

export function counts(m, n, { limit = LIMIT } = {}) {
  const d = follow(m), out = [];
  for (let ways = [1], length = 0; length <= n; length++) {
    const next = [];
    let sum = 0;
    for (let i = 0; i < ways.length; i++) if (ways[i]) {
      if (d.ends[i]) sum += ways[i];
      if (length < n) for (let c = 0; c < d.k; c++) { const j = d.go(i, c); next[j] = (next[j] ?? 0) + ways[i]; }
    }
    if (d.sets.length > limit) return null;
    out.push(sum); ways = next;
  }
  return out;
}

export function differ(a, b, { limit = LIMIT } = {}) {
  const alphabet = together(a, b), A = follow(a, alphabet), B = follow(b, alphabet), queue = [[0, 0, '']];
  /* Two places reached by the same word must do the same job, so they are tied together (Hopcroft and Karp). When a longer word meets
     two that are tied already, any difference after it also shows after one of the shorter words that tied them. */
  const up = [1], root = x => { while (up[x] !== undefined) { if (up[up[x]] !== undefined) up[x] = up[up[x]]; x = up[x]; } return x; };
  for (const [p, q, word] of queue) {
    if (A.ends[p] !== B.ends[q]) return { word, a: A.ends[p], b: B.ends[q] };
    if (A.sets.length > limit || B.sets.length > limit) return { word: null, a: null, b: null };
    for (let c = 0; c < alphabet.length; c++) {
      const i = A.go(p, c), j = B.go(q, c), x = root(2 * i), y = root(2 * j + 1);
      if (x !== y) { up[x] = y; queue.push([i, j, word + alphabet[c]]); }
    }
  }
  return null;
}
