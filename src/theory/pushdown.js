/* Stack machines (αυτόματα στοίβας), as in slides 5 from page 10 on. A machine is plain data:

     { alphabet: ['a', 'b'], stack: ['a'], states: ['s', 'f'], start: 's', finals: ['f'],
       moves: [['s', 'a', '', 's', 'a'], ['s', 'b', 'a', 'f', ''], …] }

   The move [p, u, β, q, γ] is the course's ((p, u, β), (q, γ)): in state p read u, take β off the top, go to q, put γ on.
   u, β and γ are strings of any length and '' is ε. The first character of a stack is its top. A word is accepted when some run
   reads all of it and ends in a final state with an empty stack. Half-built machines are welcome everywhere: a move with an
   unknown state or symbol, or with null where something is not chosen yet, is never taken, and a machine without a start accepts
   nothing. A symbol is one character, and an emoji counts as one. A word that is not a string is never accepted.

     problems(p)       what keeps it from being a legal machine, [] when nothing does: [{ kind, move?, state?, symbol?, message }]
                       kind: 'no-start' | 'unknown-state' | 'unknown-symbol' | 'unknown-stack'. move is an index in p.moves.
                       A read part that is not chosen yet is an 'unknown-symbol' without symbol, a stack part an 'unknown-stack'
     accepts(p, word)  true or false, always exact. ε moves that push forever do no harm, so it never has to give up
     run(p, word, { limit })       { ok, trace: [{ state, left, stack, move }, …] }. The trace is a run with the fewest moves that
                       accepts, otherwise one that got furthest: most letters read, then a final state if that was the whole word,
                       then the fewest symbols left on the stack, then the fewest moves. left is the unread part, move the index
                       in p.moves of the move that led there, null at the start. ok is what accepts says, or null when the
                       word is accepted but no run was found within `limit` points of the search (10000), which takes a machine
                       far bigger than anyone draws. A trace stops after 1000 moves, and then there is also cut: true
     words(p, max, { limit })      every accepted word up to that length, shortlex in the order of p.alphabet. null when there are
                       more than `limit` words to look at (100000)
     fromGrammar(g)    the course's machine for a grammar: s puts the start symbol on the stack, f replaces a variable on top by
                       a right side, or matches a letter. Its alphabet is terminals(g), in that order. A stack symbol is one
                       character, so a variable like S1 gets a free letter and names: { 'A': 'S1' } says which. The key is there
                       only when needed. A rule with something not chosen yet (null) is left out, and without a start symbol
                       there is nothing to put on the stack, so no move from s
     differ(p, other, max = 8, { limit, alphabet })   null when both agree on every word up to max letters, else the
                       shortlex-first word on which they do not: { word, a: does p accept it, b: does the other }. other: a stack
                       machine, an automaton, a grammar, or a function word → boolean. alphabet is for a function that knows more
                       letters than p. After `limit` words (100000) it gives up: { word: null, a: null, b: null }. The order of the
                       letters is `alphabet` if given, then that of the other when it is a machine, then p.alphabet with the
                       letters of a grammar in between. So a grammar and its machine meet the same first word */
import { terminals, variables } from './grammar.js';

const LONG = 1000, GIVEN_UP = { word: null, a: null, b: null };

/* ---------- Looking ---------- */

export function problems(p) {
  const states = new Set(p.states), letters = new Set(p.alphabet), stack = new Set(p.stack), out = [];
  const add = (kind, message, where) => out.push({ kind, ...where, message });
  if (!states.has(p.start)) add('no-start', 'Λείπει η αρχική κατάσταση.');
  for (const q of p.finals) if (!states.has(q)) add('unknown-state', `Η τελική κατάσταση «${q}» δεν υπάρχει.`, { state: q });
  p.moves.forEach(([from, read, off, to, on], move) => {
    const n = `Η κίνηση ${move + 1}`;
    if (!states.has(from)) add('unknown-state', from == null ? `${n} δεν λέει από πού ξεκινά.` : `${n} ξεκινά από την «${from}», που δεν υπάρχει.`, { move, state: from });
    if (!states.has(to)) add('unknown-state', to == null ? `${n} δεν λέει πού πάει.` : `${n} πάει στην «${to}», που δεν υπάρχει.`, { move, state: to });
    if (!chosen(read)) add('unknown-symbol', `${n} δεν λέει τι διαβάζει.`, { move });
    else for (const s of new Set(read)) if (!letters.has(s)) add('unknown-symbol', `${n} διαβάζει «${s}», που δεν είναι στο αλφάβητο.`, { move, symbol: s });
    if (!chosen(off, on)) add('unknown-stack', `${n} δεν λέει τι ${chosen(off) ? 'βάζει στη στοίβα' : chosen(on) ? 'παίρνει από τη στοίβα' : 'κάνει στη στοίβα'}.`, { move });
    for (const s of new Set([off, on].filter(part => chosen(part)).join(''))) if (!stack.has(s)) add('unknown-stack', `${n} έχει στη στοίβα «${s}», που δεν είναι στο αλφάβητό της.`, { move, symbol: s });
  });
  return out;
}

/* A part of a move that is not chosen yet is no string. That is not ε. */
const chosen = (...parts) => parts.every(part => typeof part === 'string');

/* ---------- One word: the shortest run ---------- */

/* The machine as steps that take off at most one symbol, with extra nodes in between. Nodes below final.length are the states.
   Only the first step of a move carries its index, the rest have -1. `dot` numbers the symbols that steps put on, from 2 up;
   a step that puts nothing has 0, or 1 if it takes one off. `rise` is how much higher the stack gets. */
function compile(p) {
  const id = new Map(p.states.map((q, i) => [q, i])), letters = new Set(p.alphabet), stack = new Set(p.stack), steps = [];
  let nodes = p.states.length, dots = 2;
  p.moves.forEach(([from, read, takes, to, puts], move) => {
    if (!chosen(read, takes, puts) || !id.has(from) || !id.has(to) || [...read].some(s => !letters.has(s))) return;
    const off = [...takes], on = [...puts];
    if ([...off, ...on].some(s => !stack.has(s))) return;
    for (let i = 0, node = id.get(from); i < Math.max(1, off.length); i++) {
      const last = i >= off.length - 1, put = last ? on : [], next = last ? id.get(to) : nodes++;
      steps.push({ from: node, read: i ? '' : read, off: off[i] ?? '', to: next, put, dot: put.length ? dots : off.length ? 1 : 0, rise: put.length - (off.length ? 1 : 0), move: i ? -1 : move });
      dots += put.length; node = next;
    }
  });
  return { nodes, steps, start: id.get(p.start), final: p.states.map(q => p.finals.includes(q)) };
}

/* A queue that gives the entry with the smallest a, then b, then the oldest. */
function line() {
  const heap = [], first = (x, y) => (x.a - y.a || x.b - y.b || x.n - y.n) < 0;
  let n = 0;
  return {
    add(it, a, b) {
      const entry = { it, a, b, n: n++ };
      let i = heap.length;
      for (let up; i && first(entry, heap[up = i - 1 >> 1]); i = up) heap[i] = heap[up];
      heap[i] = entry;
    },
    next() {
      const top = heap[0], entry = heap.pop();
      if (heap.length) {
        let i = 0;
        for (let kid; (kid = 2 * i + 1) < heap.length; i = kid) {
          if (kid + 1 < heap.length && first(heap[kid + 1], heap[kid])) kid++;
          if (!first(heap[kid], entry)) break;
          heap[i] = heap[kid];
        }
        heap[i] = entry;
      }
      return top;
    }
  };
}

/* The search. A floor is all that can happen from one node and one place in the word while the same symbol stays on top. What lies
   deeper makes no difference, so floors are shared, and a machine that pushes forever still has only a few. A point on a floor is
     dot 0    a node and a place, with the stack as the floor found it
     dot 1    the same, just after the top symbol went: the floor ends, and whoever called it goes on from there
     dot 2…   in the middle of what a step put on: the symbol number `dot` is on top now, and the floor above it is called
   It was reached from the point `back` by `step`, or by the end `inner` of the floor above. Points are settled in the order of the
   moves since the start of the whole run (Dijkstra), so the first one that accepts is the shortest run. */
function explore(p, word, limit) {
  const { nodes, steps, start, final } = compile(p), n = word.length, out = Array.from({ length: nodes }, () => []), floors = new Map(), queue = line();
  let best = null, left = limit;
  if (start === undefined) return { ok: false, best };
  for (const s of steps) out[s.from].push(s);
  const reach = (floor, dot, node, at, cost, back, step, inner) => {
    const key = (dot * nodes + node) * (n + 1) + at, old = floor.points.get(key);
    if (old && (old.done || old.cost <= cost)) return;
    if (old) old.done = true;
    const point = { floor, dot, node, at, cost, back, step, inner, done: false };
    floor.points.set(key, point);
    queue.add(point, floor.base + cost, 0);
  };
  const enter = (node, at, top, from, base) => {
    const key = top + (at * nodes + node), old = floors.get(key);
    if (old) return old;
    const floor = { top, from, base, height: 0, points: new Map(), calls: [], ends: [] };
    floors.set(key, floor);
    reach(floor, 0, node, at, 0);
    return floor;
  };
  const resume = (call, end) => {
    const { put, off, dot } = call.step, more = call.dot + 1 < dot + put.length;
    reach(call.floor, more ? call.dot + 1 : off ? 1 : 0, end.node, end.at, call.cost + end.cost, call, call.step, end);
  };

  const ground = enter(start, 0, '', null, 0);
  for (let entry; (entry = queue.next());) {
    const point = entry.it;
    if (point.done) continue;
    if (!left--) return { ok: null, best: lowest(ground, best, n, final) };
    point.done = true;
    const { floor, dot, node, at, cost, step } = point;
    if (dot > 1) {
      const above = point.above = enter(node, at, step.put[dot - step.dot], point, floor.base + cost);
      above.calls.push(point);
      for (const e of above.ends) resume(point, e);
    } else if (dot) {
      floor.ends.push(point);
      for (const c of floor.calls) resume(c, point);
    } else {
      if (node < final.length) {
        if (floor === ground && at === n && final[node]) return { ok: true, best: point };
        if (!best || at > best.at) best = point;
      }
      for (const s of out[node]) if ((!s.off || s.off === floor.top) && word.startsWith(s.read, at)) reach(floor, s.dot, s.to, at + s.read.length, cost + (s.move < 0 ? 0 : 1), point, s);
    }
  }
  return { ok: false, best: lowest(ground, best, n, final) };
}

/* Of the points where most of the word is read, the one to show. The search came to each floor by the fewest moves; now each is
   entered again from where the stack is lowest, so `from`, `base` and `height` of the floors change. */
function lowest(ground, best, n, final) {
  if (!best) return best;
  const most = best.at, queue = line(), seen = new Set(), better = (a, b) => (most === n && final[a.node] - final[b.node] || b.floor.height - a.floor.height || b.floor.base + b.cost - a.floor.base - a.cost) > 0;
  best = null;
  queue.add({ floor: ground, from: null }, 0, 0);
  for (let entry; (entry = queue.next());) {
    const { it: { floor, from }, a: height, b: base } = entry;
    if (seen.has(floor)) continue;
    seen.add(floor);
    Object.assign(floor, { from, height, base });
    for (const p of floor.points.values()) {
      if (p.above) queue.add({ floor: p.above, from: p }, height + p.step.rise - (p.dot - p.step.dot), base + p.cost);
      else if (p.done && !p.dot && p.at === most && p.node < final.length && (!best || better(p, best))) best = p;
    }
  }
  return best;
}

export function accepts(p, word) {
  if (!chosen(word)) return false;
  const { ok } = explore(p, word, Math.max(1000, 10 * word.length));
  if (ok !== null) return ok;
  let n = 0;
  for (const found of solve(p, places(word))) if (n++ === word.length) return found.some(at => at === 1 || at === 1n);
}

export function run(p, word, { limit = 10000 } = {}) {
  if (!chosen(word)) return { ok: false, trace: [] };
  const { ok, best } = explore(p, word, limit), trace = [], told = ok ?? (accepts(p, word) ? null : false);
  if (!best) return { ok: told, trace };
  let now = { state: p.start, left: word, stack: '', move: null };
  trace.push(now);
  /* What is still to be told, last thing first: points to unfold, and moves. */
  const todo = [best];
  for (let f = best.floor; f.from; f = f.from.floor) todo.push(f.from);
  while (todo.length) {
    const t = todo.pop();
    if (typeof t === 'object') { if (t.back) todo.push(t.inner ?? t.step.move, t.back); continue; }
    if (t < 0) continue;
    if (trace.length > LONG) return { ok: told, trace, cut: true };
    const [, read, off, state, on] = p.moves[t];
    trace.push(now = { state, left: now.left.slice(read.length), stack: on + now.stack.slice(off.length), move: t });
  }
  return { ok: told, trace };
}

/* ---------- All words, or all places of one word, at once ---------- */

/* The machine as equations between sets of words, solved for the words of length 0, 1, 2 … in turn:
     level[f, q]     what leads from f to q and leaves the stack as it was, for every f where a run can sit on a new floor
     hops[p, q]      the same, in one move and what it takes to get rid of all that it put on
     pops[f, c, q]   what leads from f to q and takes off the c that was on top
   Every equation is a union of parts a · read · b. What a set is depends on `kind`, below. Each turn yields, for the final states,
   the accepted words of that length. */
function* solve(p, kind) {
  const { nodes: N, steps, start, final } = compile(p), sign = new Map(p.stack.map((c, i) => [c, i])), S = p.stack.length, sets = [], queue = [];
  const fresh = n => Array.from({ length: n }, () => { const s = { at: [], parts: [], uses: [], units: [], live: false, waits: false }; sets.push(s); return s; });
  const level = fresh(N * N), hops = fresh(N * N), pops = fresh(N * S * N), [ONE] = fresh(1);
  const row = (q, c) => { const i = (q * S + sign.get(c)) * N; return pops.slice(i, i + N); };
  const add = (into, a, read, b) => { const part = { into, a, read: kind.read(read), b }; a.uses.push(part); if (b !== a) b.uses.push(part); };

  const floors = new Set(start === undefined ? [] : [start]), landings = steps.filter(s => s.dot === 1).map(s => s.to);
  for (const s of steps) if (s.put.length) { floors.add(s.to); if (s.put.length > 1) landings.forEach(q => floors.add(q)); }
  for (const s of steps) {
    let tail = s.put.length ? row(s.to, s.put[0]).map((set, q) => [q, set]) : [[s.to, ONE]];
    for (const c of s.put.slice(1)) {
      const next = fresh(N);
      for (const [q, set] of tail) if (floors.has(q)) row(q, c).forEach((b, r) => add(next[r], set, '', b));
      tail = next.map((set, q) => [q, set]);
    }
    for (const [q, set] of tail) {
      if (!s.off) add(hops[s.from * N + q], ONE, s.read, set);
      else for (const f of floors) add(row(f, s.off)[q], level[f * N + s.from], s.read, set);
    }
  }
  const moving = new Set(steps.filter(s => !s.off).map(s => s.from));
  for (const f of floors) for (const m of moving) for (let q = 0; q < N; q++) add(level[f * N + q], level[f * N + m], '', hops[m * N + q]);

  /* Which sets have any word at all, and which have ε. */
  const spread = (has, give, through) => {
    for (const s of [ONE, ...[...floors].map(f => level[f * N + f])]) { give(s); queue.push(s); }
    for (const s of queue) for (const t of s.uses) if (through(t) && !has(t.into) && has(t.a) && has(t.b)) { give(t.into); queue.push(t.into); }
    queue.length = 0;
  };
  spread(s => s.live, s => { s.live = true; }, () => true);
  spread(s => s.at[0], s => { s.at[0] = kind.full(0); }, t => !t.read.size);
  /* A part with ε on one side hands over the other side whole: those go through the queue, the rest are done once for each length. */
  for (const s of sets) for (const t of s.uses) if (s === t.a && s.live && t.b.live) {
    t.into.parts.push(t);
    if (t.read.size) continue;
    if (t.b.at[0] && t.a !== t.into) t.a.units.push(t.into);
    if (t.a.at[0] && t.b !== t.into) t.b.units.push(t.into);
  }
  const todo = sets.filter(s => s.parts.length), good = final.flatMap((ok, q) => ok && start !== undefined ? [level[start * N + q]] : []);
  for (let n = 0; ; n++) {
    const full = kind.full(n);
    if (n) for (const s of todo) {
      for (const { a, read, b } of s.parts) {
        const rest = n - read.size, unit = read.size ? 0 : 1, most = Math.min(rest - unit, a.at.length - 1);
        for (let i = Math.max(unit, rest - b.at.length + 1); i <= most; i++) if (a.at[i] && b.at[rest - i]) kind.join(s.at, n, a.at[i], i, read, b.at[rest - i], rest - i);
        if (s.at[n] === full) break;
      }
      if (s.at[n]) queue.push(s);
    }
    for (const s of queue) {
      s.waits = false;
      for (const t of s.units) if (t.at[n] !== full && kind.merge(t.at, n, s.at[n]) && !t.waits) { t.waits = true; queue.push(t); }
    }
    queue.length = 0;
    yield good.flatMap(s => s.at[n] ? [s.at[n]] : []);
  }
}

/* For one word: a set of length n is the places where such a piece of the word begins, bit i for place i. */
function places(word) {
  const big = word.length > 30 ? BigInt : Number, none = big(0), one = big(1), L = word.length;
  const fulls = Array.from({ length: L + 1 }, (_, n) => (one << big(L - n + 1)) - one);
  return {
    full: n => fulls[n],
    read(u) { let at = none; for (let i = 0; i <= L; i++) if (word.startsWith(u, i)) at |= one << big(i); return { size: u.length, at }; },
    join(at, n, a, i, u, b) { const v = a & u.at >> big(i) & b >> big(i + u.size); if (v) at[n] = (at[n] ?? none) | v; },
    merge(at, n, a) { const old = at[n] ?? none; at[n] = old | a; return at[n] !== old; }
  };
}

/* For all words: a set of length n has a bit for each word of that length, in the order of the alphabet. A set that has them all
   is the one array full(n), so that it is easy to recognise. */
function everything(alphabet) {
  const k = alphabet.length, fulls = [], blank = n => new Uint32Array(Math.ceil(k ** n / 32));
  const full = n => fulls[n] ??= blank(n).map((_, i) => k ** n - i * 32 >= 32 ? 0xffffffff : 2 ** (k ** n - i * 32) - 1);
  const close = (at, n) => { if (at[n].every((v, i) => v === full(n)[i])) at[n] = full(n); };
  return {
    full,
    read(u) { const digits = [...u].map(s => alphabet.indexOf(s)); return { size: digits.length, times: k ** digits.length, code: digits.reduce((n, d) => n * k + d, 0) }; },
    join(at, n, a, i, u, b, j) { if (at[n] !== full(n)) { mix(at[n] ??= blank(n), a, u.times, u.code, b, k ** j); close(at, n); } },
    merge(at, n, a) {
      if (!at[n]) { at[n] = a === full(n) ? a : a.slice(); return true; }
      const b = at[n];
      let news = 0;
      for (let i = 0; i < a.length; i++) { news |= a[i] & ~b[i]; b[i] |= a[i]; }
      if (news) close(at, n);
      return news !== 0;
    }
  };
}

/* into |= every word x · u · y. A word is its number, so x · u · y is (x · times + code) · size + y. */
function mix(into, a, times, code, b, size) {
  for (let i = 0; i < a.length; i++) for (let bits = a[i]; bits; bits &= bits - 1) {
    const at = ((i * 32 + 31 - Math.clz32(bits & -bits)) * times + code) * size, q = at >>> 5, r = at & 31;
    for (let j = 0; j < b.length; j++) {
      into[q + j] |= b[j] << r;
      const high = r && b[j] >>> 32 - r;
      if (high) into[q + j + 1] |= high;
    }
  }
}

/* The accepted words of length 0, 1, 2 … in turn, as such bits. */
function* layers(p, alphabet) {
  let n = 0;
  for (const found of solve(p, everything(alphabet))) {
    const all = new Uint32Array(Math.ceil(alphabet.length ** n++ / 32));
    for (const set of found) for (let i = 0; i < all.length; i++) all[i] |= set[i];
    yield all;
  }
}

/* Word number i of length n. */
const spell = (i, n, alphabet) => { let w = ''; for (; n; n--) { w = alphabet[i % alphabet.length] + w; i = Math.floor(i / alphabet.length); } return w; };

export function words(p, max, { limit = 100000 } = {}) {
  const alphabet = [...new Set(p.alphabet)], sets = layers(p, alphabet), out = [];
  for (let n = 0, seen = 0; n <= max && (!n || alphabet.length); n++) {
    const count = alphabet.length ** n;
    if ((seen += count) > limit) return null;
    const all = sets.next().value;
    for (let i = 0; i < count; i++) if (all[i >>> 5] >>> (i & 31) & 1) out.push(spell(i, n, alphabet));
  }
  return out;
}

/* Anything the course has a language for, as a stack machine. */
const asStack = m => m.rules ? fromGrammar(m) : m.stack ? m : { ...m, stack: [], moves: m.moves.map(([from, read, to]) => [from, read, '', to, '']) };

const before = (a, b) => { const [x, y] = [a, b].map(s => /[\p{L}\p{N}]/u.test(s)); return x === y ? a < b : x; };

/* A grammar has no order of its own, so each of its letters goes in front of the first one of p that comes after it. */
function together(p, other, alphabet) {
  const letters = [...p.alphabet];
  if (other.rules) for (const s of terminals(other)) if (!letters.includes(s)) { const i = letters.findIndex(c => before(s, c)); letters.splice(i < 0 ? letters.length : i, 0, s); }
  return [...new Set([...alphabet ?? [], ...other.alphabet ?? [], ...letters])];
}

export function differ(p, other, max = 8, { limit = 100000, alphabet } = {}) {
  if (other.rules) other = whole(other);
  const test = typeof other === 'function' ? other : null, q = test ? null : asStack(other);
  const letters = together(p, other, alphabet), mine = layers(p, letters), theirs = q && layers(q, letters);
  for (let n = 0, seen = 0; n <= max && (!n || letters.length); n++) {
    const count = letters.length ** n;
    if ((seen += count) > limit) return { ...GIVEN_UP };
    const a = mine.next().value, b = theirs?.next().value;
    for (let i = 0; i < count; i++) {
      if (b && !(i & 31) && a[i >>> 5] === b[i >>> 5]) { i += 31; continue; }
      const word = b ? '' : spell(i, n, letters), x = (a[i >>> 5] >>> (i & 31) & 1) === 1, y = b ? (b[i >>> 5] >>> (i & 31) & 1) === 1 : !!test(word);
      if (x !== y) return { word: b ? spell(i, n, letters) : word, a: x, b: y };
    }
  }
  return null;
}

/* ---------- From a grammar ---------- */

/* Without the rules that are not finished. */
const whole = g => ({ ...g, rules: g.rules.filter(([left, right]) => left && Array.isArray(right) && chosen(left, ...right)) });

export function fromGrammar(grammar) {
  const g = whole(grammar), nonterminals = variables(g).filter(v => v), alphabet = terminals(g), all = [...nonterminals, ...alphabet], names = {};
  const free = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZΓΔΘΛΞΠΣΦΨΩ'].filter(c => !all.includes(c));
  const sign = new Map(all.map(s => [s, s]));
  nonterminals.filter(v => [...v].length > 1).forEach((v, i) => { const c = free[i] ?? String.fromCharCode(0x2460 + i); sign.set(v, c); names[c] = v; });
  return {
    alphabet, stack: all.map(s => sign.get(s)), states: ['s', 'f'], start: 's', finals: ['f'],
    moves: [...g.start ? [['s', '', '', 'f', sign.get(g.start)]] : [],
      ...g.rules.map(([left, right]) => ['f', '', sign.get(left), 'f', right.map(s => sign.get(s) ?? s).join('')]),
      ...alphabet.map(a => ['f', a, a, 'f', ''])],
    ...Object.keys(names).length && { names }
  };
}
