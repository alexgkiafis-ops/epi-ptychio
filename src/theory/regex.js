/* Regular expressions, the course's «κανονικές εκφράσεις» (slides 2). An expression is a tree of plain data:

     ['none'] ∅   ['eps'] ε   ['sym', 'a'] a   ['or', t, …] t ∪ …   ['cat', t, …] t…   ['star', t] t*

   A symbol is one character, also one that JS keeps in two places, like 🐦. Trees that are half built are welcome everywhere: a
   place that is still empty (null, ['star'], ['sym', null]) counts as ∅ and is printed so, and a letter of an alphabet that is
   not chosen yet is left out.

   parse(text, alphabet)   → tree. The course's notation: ∪, juxtaposition (or ◦), *, parentheses, ∅, ε, powers a^3 a^{12} a³ (ab)^2,
                    and a⁺ or a^+ for aa*. Also what people type: | + U u V v for ∪, e for ε, spaces and
                    invisible characters anywhere, Σ for any symbol, capitals, and Greek letters that look like a symbol or share
                    its key (α → a). A character of the alphabet always means itself first. If the alphabet has parentheses, as
                    in the slides' (*)*, [ ] do the grouping. Throws { name: 'RegexError', at: place in the text, kind, message: in Greek, for the player }
                    side    ∪ or ◦ with nothing next to it          star    * or a power with nothing before it
                    open    ( that never closes                     close   ) that never opened
                    empty   no text, or ()                          power   an exponent that is not a clear number
                    symbol  not in the alphabet                     foreign a sign from elsewhere: ∩ ? [ ] { } ,
                    big     more than 300 symbols and signs once the powers are written out, or 100 parentheses deep
   print(tree, alphabet?)  the text, with only the parentheses it needs and a power where that is much shorter. parse reads it
                    back to the same language. Give it the alphabet when that has signs of the notation as letters: then other signs
                    that parse knows take their place, x⋆ over {x, *} and [()]* over {(, )}. null when none is left, as for a group
                    over {(, [}
   size(tree)       how many symbols and signs it has: ab* ∪ ε is 5. Juxtaposition and parentheses are free
   symbols(tree)    the symbols in it, in order
   accepts(tree, word)     boolean, straight from the definition of L(α)
   toNFA(tree, alphabet?)  → a machine of automata.js without ε moves: q0, and one state for each symbol as written, left to right
   fromMachine(m, { limit = 1000 })   → a tree for L(m) that a person can read, moves that are not finished left out. It removes states like
                    the course, but from up to four machines for the same language and in many orders, keeps the shortest and
                    then drops whatever is not needed. Exact, never a guess. null when it gives up: everything it found is longer than `limit` characters, which
                    takes a tangle of 12 states and 3 symbols, or the language needs more than 128 states
   simplify(tree, { limit })          → a shorter tree for the same language, or the same tree when it finds none. Shorter means that both
                    size() and the characters print() writes, spaces aside, are no more than before, and one of them is less */
import { canonical, problems } from './automata.js';

const LIMIT = 300, DEEP = 100, RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/* What people type for each sign. The first that is not a letter of the alphabet is the one we write. */
const SIGNS = { '∪': '∪|∨⋃+UuVv', '◦': '◦∘·•∙⋅.', '*': '*⋆∗＊', '⁺': '⁺', '^': '^', ε: 'εϵɛ', '∅': '∅Øø⌀' };
/* Latin letters a Greek one may stand for: the one it looks like, then the one on the same key. */
const LATIN = {
  α: 'a', β: 'b', γ: 'ygc', δ: 'd', ζ: 'z', η: 'nh', θ: 'u', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'vn', ξ: 'j',
  ο: 'o', π: 'p', ρ: 'pr', σ: 's', ς: 'cws', τ: 't', υ: 'uy', φ: 'f', χ: 'x', ψ: 'c', ω: 'wv'
};

/* What nobody sees in pasted text: zero-width spaces, soft hyphens, marks of direction, the mark after an emoji. */
const HIDDEN = /[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}]/gu;

const width = text => { let n = 0; for (const _ of text) n++; return n; };
const isSymbol = s => typeof s === 'string' && s !== '' && s.length < 3 && width(s) === 1;
const letters = alphabet => Array.from(alphabet ?? []).filter(isSymbol);

/* ---------- Trees ---------- */

/* A node as it counts: ∅ in place of what is still empty. */
const filled = t => {
  const kind = Array.isArray(t) ? t[0] : null;
  if (kind === 'sym') return isSymbol(t[1]) ? t : ['none'];
  if (kind === 'star') return t.length > 1 ? t : ['star', null];
  return kind === 'or' || kind === 'cat' || kind === 'eps' ? t : ['none'];
};

/* One node of this kind out of many, opening up those of the same kind. */
const join = (kind, list) => {
  const flat = list.flatMap(t => t[0] === kind ? t.slice(1) : [t]);
  return flat.length > 1 ? [kind, ...flat] : flat[0] ?? [kind === 'or' ? 'none' : 'eps'];
};
const tidy = t => { const [kind, ...kids] = filled(t); return kind === 'or' || kind === 'cat' ? join(kind, kids.map(tidy)) : kind === 'star' ? [kind, tidy(kids[0])] : [kind, ...kids]; };

export function symbols(tree) {
  const [kind, ...kids] = filled(tree);
  return kind === 'sym' ? kids : [...new Set(kids.flatMap(symbols))].sort();
}

export function size(tree) {
  const [kind, ...kids] = filled(tree);
  return kind === 'sym' || !kids.length ? 1 : kids.reduce((n, t) => n + size(t), kind === 'cat' ? 0 : kind === 'or' ? kids.length - 1 : 1);
}

/* ---------- Text ---------- */

const brackets = alphabet => alphabet.includes('(') || alphabet.includes(')') ? '[]' : '()';

const written = (sign, alphabet) => Array.from(SIGNS[sign]).find(c => !alphabet.includes(c));

/* A tree or the name of a sign for one typed character, undefined for a stranger. */
function meaning(ch, alphabet) {
  if (alphabet.includes(ch)) return ['sym', ch];
  for (const sign in SIGNS) if (SIGNS[sign].includes(ch)) return sign === 'ε' ? ['eps'] : sign === '∅' ? ['none'] : sign;
  if (brackets(alphabet).includes(ch)) return '(['.includes(ch) ? '(' : ')';
  if (/\s/.test(ch)) return ' ';
  const low = ch.toLowerCase(), twin = [low, ch.toUpperCase(), ...LATIN[low] ?? ''].find(c => alphabet.includes(c));
  if (twin) return ['sym', twin];
  return low === 'e' || low === 'ε' ? ['eps'] : ch === 'Σ' ? join('or', alphabet.map(s => ['sym', s])) : low === 'υ' || low === 'ν' ? '∪' : undefined;
}

export function parse(text, alphabet = ['a', 'b']) {
  alphabet = letters(alphabet);
  text = String(text ?? '').replace(HIDDEN, c => alphabet.includes(c) ? c : ' '.repeat(c.length));
  const [open, close] = brackets(alphabet), [or, many, empty] = ['∪', '*', 'ε'].map(s => written(s, alphabet)), either = list => open + list.join(` ${or} `) + close, group = open === '[' ? ['Η αγκύλη', 'Οι αγκύλες'] : ['Η παρένθεση', 'Οι παρενθέσεις'];
  const stack = [], [a = 'a', b = empty] = alphabet, all = (alphabet.length > 1 ? either(alphabet) : a) + many;
  /* The group being read: finished alternatives, and the factors of the one under way. gap is the place of a ∪ or ◦ that still waits for its right side. */
  let top = { at: 0, or: [], cat: [] }, gap = -1, starred = false, total = 0;

  const fail = (kind, at, message) => { throw Object.assign(new Error(message), { name: 'RegexError', at, kind }); };
  const by = at => { const past = [...text.slice(0, at).trim()]; return past.length ? `μετά το «${past.length > 8 ? '…' : ''}${past.slice(-8).join('')}»` : 'στην αρχή'; };
  const grow = (n, at) => { if ((total += n) > LIMIT) fail('big', at, `Η έκφραση γίνεται τεράστια ${by(at)}. Δοκίμασε κάτι μικρότερο.`); };
  const put = t => { top.cat.push(t); gap = -1; starred = false; };
  const side = at => fail('side', at, `Το ${text[at]} ${by(at)} θέλει κάτι και από τις δύο μεριές.${text[at] === '+' ? ' Το «μία ή περισσότερες φορές» γράφεται ^+.' : ''}`);
  /* f of the factor just read as text, for a message about it. null when it is too long, `other` when there is none. */
  const shown = (f, other) => { const t = gap < 0 && top.cat.at(-1), s = t && print(f(t), alphabet); return !t ? other : s && width(s) < 17 ? s : null; };
  const exponent = at => {
    const some = shown(t => ['star', t], a + many);
    fail('power', at, `Ο εκθέτης ${by(at)} πρέπει να είναι αριθμός, όπως ${some ? some.slice(0, -1) : a}^3. Το «όσα θέλεις» γράφεται ${some ?? `με ${many}`}.`);
  };
  /* The factor just read, for a star or an exponent to act on. */
  const last = at => gap < 0 && top.cat.pop() || fail('star', at, `Το ${text[at]} ${by(at)} δεν έχει τι να επαναλάβει. Το «οτιδήποτε» γράφεται ${all}.`);
  const star = at => { const again = starred, t = last(at); if (!again) grow(1, at); put(again ? t : ['star', t]); starred = true; };
  const plus = at => { const t = last(at); grow(size(t) + 1, at); put(join('cat', [t, ['star', t]])); };
  const power = (n, at) => { const t = last(at); if (n > 1) grow((n - 1) * size(t), at); put(join('cat', Array(n).fill(t))); };
  const whole = () => { if (gap >= 0) side(gap); return join('or', [...top.or, join('cat', top.cat)]); };

  for (let at = 0, ch; at < text.length; at += ch.length) {
    ch = String.fromCodePoint(text.codePointAt(at));
    const is = meaning(ch, alphabet);
    if (is === ' ') continue;
    if (Array.isArray(is)) { grow(size(is), at); put(is); }
    else if (is === '∪' || is === '◦') {
      if (gap >= 0 || !top.cat.length) side(at);
      gap = at;
      if (is === '∪') { grow(1, at); top.or.push(join('cat', top.cat)); top.cat = []; }
    } else if (is === '(') {
      if (stack.push(top) > DEEP) fail('big', at, `${group[1]} ${by(at)} είναι πάρα πολλές, η μία μέσα στην άλλη.`);
      top = { at, or: [], cat: [] }; gap = -1;
    } else if (is === ')') {
      if (!stack.length) fail('close', at, `${group[0]} που κλείνει ${by(at)} δεν άνοιξε πουθενά.`);
      if (gap < 0 && !top.cat.length) fail('empty', top.at, `${group[1]} ${by(top.at)} είναι άδειες. Η κενή λέξη γράφεται ${empty}.`);
      const t = whole();
      top = stack.pop(); put(t);
    } else if (is === '*') star(at);
    else if (is === '⁺') plus(at);
    else if (RAISED.includes(ch)) {
      const [run] = /^[⁰¹²³⁴-⁹]+/.exec(text.slice(at));
      power(Number(Array.from(run, c => RAISED.indexOf(c)).join('')), at);
      at += run.length - 1;
    } else if (is === '^') {
      const m = /^\^\s*(?:\{\s*(\d+|[*∗+⁺])\s*\}|\(\s*(\d+|[*∗+⁺])\s*\)|(\d+|[*∗+⁺]))/.exec(text.slice(at)), what = m && (m[1] ?? m[2] ?? m[3]);
      if (!m) exponent(at);
      if (m[3] && [...m[3]].some((d, i) => i && alphabet.includes(d)))
        fail('power', at, `Δεν φαίνεται πού τελειώνει ο εκθέτης ${by(at)}. Γράψε ^{${what}} ή ^${what[0]} ${what.slice(1)}.`);
      if (/\d/.test(what)) power(Number(what), at); else if (/[+⁺]/.test(what)) plus(at); else star(at);
      at += m[0].length - 1;
    } else if (/[ʰ-ʸᴬ-ᵪⁱⁿ]/.test(ch)) exponent(at);
    else if ('{},'.includes(ch)) fail('foreign', at, `Το ${ch} ${by(at)} είναι για σύνολα. Το «${a} ή ${b}» γράφεται ${either([a, b])}.`);
    else if ('[]'.includes(ch)) fail('foreign', at, `Η αγκύλη ${ch} ${by(at)} δεν σημαίνει κάτι εδώ. Βάλε παρένθεση.`);
    else if ('()'.includes(ch)) fail('foreign', at, `Η παρένθεση ${ch} ${by(at)} δεν είναι στο αλφάβητο. Για ομάδες βάλε εδώ αγκύλες [ ].`);
    else if (ch === '?') fail('foreign', at, `Το ? ${by(at)} δεν υπάρχει εδώ. Το «μία φορά ή καμία» γράφεται ${either([shown(t => t, a) ?? '…', empty])}.`);
    else if ('∩&∧−-–\\¬~!'.includes(ch)) fail('foreign', at, `Το ${ch} ${by(at)} δεν υπάρχει στις κανονικές εκφράσεις. Έχεις ${or}, παράθεση και ${many}.`);
    else fail('symbol', at, `Το ${ch} ${by(at)} δεν είναι στο αλφάβητο {${alphabet.join(', ')}}.${/\d/.test(ch) ? ` Η δύναμη γράφεται ^${ch}.` : ''}`);
  }
  if (gap >= 0) side(gap);
  if (stack.length) fail('open', top.at, `${group[0]} που ανοίγει ${by(top.at)} δεν κλείνει πουθενά.`);
  if (!top.cat.length) fail('empty', 0, `Δεν έχεις γράψει τίποτα ακόμα. Η κενή λέξη γράφεται ${empty}.`);
  return whole();
}

export function print(tree, alphabet = symbols(tree)) {
  const [open, close] = brackets(alphabet), gap = alphabet.includes(' ') ? '' : ' ', flat = [open, close].some(s => alphabet.includes(s)), powers = !flat && !alphabet.some(s => RAISED.includes(s));
  let lost = false;
  const sign = s => { const c = written(s, alphabet); lost ||= !c; return c ?? s; };
  const wrap = s => { lost ||= flat; return open + s + close; };
  const show = ([kind, ...kids]) => kind === 'sym' ? kids[0] : kind === 'star' ? base(kids[0]) + sign('*') : kind === 'or' ? kids.map(show).join(gap + sign('∪') + gap) : kind === 'cat' ? row(kids) : sign(kind === 'eps' ? 'ε' : '∅');
  const base = t => t[0] === 'star' || t[0] === 'cat' || t[0] === 'or' ? wrap(show(t)) : show(t);
  const row = kids => {
    const parts = kids.map(t => t[0] === 'or' ? wrap(show(t)) : show(t));
    let text = '';
    for (let i = 0; i < parts.length;) {
      /* The power that saves most, if any starts here and saves more than three characters. */
      let best = 3, wide = 1, times = 1, unit = parts[i];
      for (let w = 1; powers && i + 2 * w <= parts.length; w++) {
        let end = i + w;
        while (end < parts.length && parts[end] === parts[end - w]) end++;
        const n = Math.floor((end - i) / w);
        if (n < 2) continue;
        const piece = parts.slice(i, i + w).join(''), short = w > 1 ? wrap(piece) : base(kids[i]), save = width(piece) * n - width(short) - String(n).length;
        if (save > best) { best = save; wide = w; times = n; unit = short; }
      }
      text += times > 1 ? unit + Array.from(String(times), d => RAISED[d]).join('') : unit;
      i += wide * times;
    }
    return text;
  };
  const text = show(tidy(tree));
  return lost ? null : text;
}

/* ---------- Words and machines ---------- */

export function accepts(tree, word) {
  /* A set of places in the word is the bits of one number, so every operator acts on all of them at once. */
  const one = word.length < 31 ? 1 : 1n, zero = one ^ one, at = new Map();
  let end = one;
  for (const s of word) { at.set(s, (at.get(s) ?? zero) | end); end <<= one; }
  const go = (tree, from) => {
    const [kind, ...kids] = filled(tree);
    if (kind === 'eps') return from;
    if (kind === 'sym') return (from & (at.get(kids[0]) ?? zero)) << one;
    if (kind === 'cat') return kids.reduce((f, t) => go(t, f), from);
    if (kind === 'or') return kids.reduce((f, t) => f | go(t, from), zero);
    if (kind === 'none') return zero;
    let all = from;
    for (let next = from; next = go(kids[0], next) & ~all;) all |= next;
    return all;
  };
  return !!(go(tree, one) & end);
}

/* The same language with no ∅ inside, null when nothing is left. */
function lean(tree) {
  const [kind, ...kids] = filled(tree);
  if (kind === 'none') return null;
  if (kind === 'eps' || kind === 'sym') return [kind, ...kids];
  const rest = kids.map(lean), live = rest.filter(Boolean);
  if (kind === 'star') return rest[0] ? ['star', rest[0]] : ['eps'];
  if (kind === 'cat') return live.length === rest.length ? ['cat', ...rest] : null;
  return live.length ? ['or', ...live] : null;
}

export function toNFA(tree, alphabet = symbols(tree)) {
  const label = [''], after = [new Set()], link = (from, to) => { for (const p of from) for (const q of to) after[p].add(q); };
  /* The states a piece can begin and end with, and whether it can be ε. */
  const go = ([kind, ...kids]) => {
    if (kind === 'sym') { const i = label.push(kids[0]) - 1; after.push(new Set()); return { first: [i], last: [i], empty: false }; }
    if (kind === 'star') { const p = go(kids[0]); link(p.last, p.first); return { ...p, empty: true }; }
    if (kind === 'or') { const all = kids.map(go); return { first: all.flatMap(p => p.first), last: all.flatMap(p => p.last), empty: all.some(p => p.empty) }; }
    let row = { first: [], last: [], empty: true };
    for (const t of kids) {
      const p = go(t);
      link(row.last, p.first);
      row = { first: row.empty ? [...row.first, ...p.first] : row.first, last: p.empty ? [...row.last, ...p.last] : p.last, empty: row.empty && p.empty };
    }
    return row;
  };
  const { first, last, empty } = go(lean(tree) ?? ['or']), q = i => 'q' + i;
  link([0], first);
  return { alphabet, states: label.map((_, i) => q(i)), start: 'q0', finals: [...empty ? [0] : [], ...last].map(q), moves: after.flatMap((to, p) => Array.from(to, i => [q(p), label[i], q(i)])) };
}

/* ---------- Short expressions ---------- */

const lowest = x => 31 - Math.clz32(x & -x);
const count = x => { let n = 0; for (; x; x &= x - 1) n++; return n; };

/* Expressions that shorten themselves as they are put together. Equal ones are the same object, so === compares them and every
   result is worked out once. A node is { id, kind, kids, letter, len: characters without spaces, eps: can it be ε, marks }. */
function workshop() {
  const made = new Map();
  let total = 0;
  const node = (kind, kids, letter) => {
    let hash = kind === 'sym' ? 1e6 + letter.codePointAt(0) : kind.charCodeAt(0);
    for (const k of kids) hash = Math.imul(hash, 31) + k.id | 0;
    for (let n = made.get(hash); n; n = n.twin) if (n.kind === kind && n.letter === letter && n.kids.length === kids.length && n.kids.every((k, i) => k === kids[i])) return n;
    /* all, first and last are the letters it has anywhere, can begin and can end with, ten bits each. */
    let len = 1, eps = kind === 'eps' || kind === 'star', all = 0, first = 0, last = 0;
    if (kind === 'sym') all = first = last = 1 << letter.codePointAt(0) % 10;
    if (kind === 'star') { len = kids[0].len + (kids[0].kind === 'sym' ? 1 : 3); ({ all, first, last } = kids[0]); }
    if (kind === 'or') { len = kids.length - 1; for (const k of kids) { len += k.len; all |= k.all; first |= k.first; last |= k.last; eps ||= k.eps; } }
    if (kind === 'cat') {
      len = 0; eps = true;
      for (const k of kids) { len += k.len + (k.kind === 'or' ? 2 : 0); all |= k.all; if (eps) first |= k.first; last = k.eps ? last | k.last : k.last; eps &&= k.eps; }
    }
    const n = { id: total++, kind, kids, letter, len, eps, all, first, last, marks: all << 20 | first << 10 | last, star: null, tight: null, twin: made.get(hash) };
    made.set(hash, n);
    return n;
  };
  const once = f => {
    const known = new Map();
    return (p, q) => {
      let mine = known.get(p.id), r;
      if (!mine) known.set(p.id, mine = new Map());
      if ((r = mine.get(q.id)) === undefined) mine.set(q.id, r = f(p, q));
      return r;
    };
  };
  const NONE = node('none', []), EPS = node('eps', []), sym = s => node('sym', [], s);
  const factors = n => n.kind === 'cat' ? n.kids : n === EPS ? [] : [n];
  const alternatives = n => n.kind === 'or' ? n.kids : [n];
  const row = list => list.length > 1 ? node('cat', list) : list[0] ?? EPS;
  const edge = (p, last) => { const f = factors(p); return last ? f[f.length - 1] : f[0]; };

  /* Surely L(p) ⊆ L(q)? false may also mean that it does not show. */
  const within = (p, q) => p === q || p === NONE || (p === EPS ? q.eps : (q.eps || !p.eps) && !(p.marks & ~q.marks) && q.kind !== 'sym' && look(p, q));
  const look = once((p, q) => {
    if (p.kind === 'or') return p.kids.every(k => within(k, q));
    if (q.kind === 'or') return q.kids.some(k => within(p, k));
    if (q.kind === 'star') return within(p, q.kids[0]) || (p.kind === 'star' ? within(p.kids[0], q) : p.kind === 'cat' && p.kids.every(k => within(k, q)));
    const P = factors(p), Q = q.kids;
    const go = (i, j) => j === Q.length ? i === P.length : (Q[j].eps && go(i, j + 1)) || (i < P.length && within(P[i], Q[j]) && (go(i + 1, j + 1) || (Q[j].kind === 'star' && go(i + 1, j))));
    return P.length + Q.length < 16 && go(0, 0);
  });

  /* ε ∪ x(yx)*y = (xy)* */
  const wrapped = n => {
    if (n.kind === 'cat') for (let i = 0; i < n.kids.length; i++) if (n.kids[i].kind === 'star') {
      const inner = factors(n.kids[i].kids[0]), x = n.kids.slice(0, i), y = n.kids.slice(i + 1);
      if (inner.length === n.kids.length - 1 && [...y, ...x].every((k, j) => k === inner[j])) return star(row([...x, ...y]));
    }
    return null;
  };
  /* fx ∪ fy = f(x ∪ y), or from the other end */
  const pull = (group, f, last) => {
    const inner = group.map(p => row(last ? factors(p).slice(0, -1) : factors(p).slice(1))).reduce(or);
    return last ? glue(inner, f) : glue(f, inner);
  };
  const union = list => {
    let alts = [...new Set(list)];
    for (let again = true; again && alts.length > 1;) {
      again = false;
      for (let i = alts.length - 1; i >= 0; i--) if (alts.some((q, j) => j !== i && within(alts[i], q))) alts.splice(i, 1);
      const some = alts.includes(EPS);
      if (some) for (const p of alts) {
        const s = wrapped(p);
        if (s) { alts = [...new Set(alts.map(q => q === p ? s : q))].filter(q => q !== EPS); again = true; break; }
      }
      if (!again) for (const last of [false, true]) {
        const groups = new Map();
        for (const p of alts) if (p !== EPS) { const f = edge(p, last); if (groups.has(f)) groups.get(f).push(p); else groups.set(f, [p]); }
        if (groups.size < alts.length - some) for (const [f, group] of groups) if (group.length > 1) {
          const whole = pull(group, f, last);
          if (whole.len <= group.reduce((s, p) => s + p.len + 1, -1)) { alts = [...new Set([...alts.filter(p => !group.includes(p)), ...alternatives(whole)])]; again = true; break; }
        }
        if (again) break;
      }
    }
    return alts.length > 1 ? node('or', alts.sort((p, q) => p.id - q.id)) : alts[0];
  };
  const orAny = once((p, q) => union([...alternatives(p), ...alternatives(q)]));
  const or = (p, q) => p === q || q === NONE ? p : p === NONE ? q : p.id < q.id ? orAny(p, q) : orAny(q, p);

  /* Inside a row (fx ∪ fy) needs parentheses, so f(x ∪ y) may be shorter there although it is not alone. */
  const tight = n => {
    if (n.kind !== 'or' || n.tight) return n.tight ?? n;
    n.tight = n;
    for (const last of [false, true]) {
      const f = edge(n.kids[0], last), whole = f && n.kids.every(p => p !== EPS && edge(p, last) === f) && pull(n.kids, f, last);
      if (whole && whole.kind !== 'or' && whole.len < n.tight.len + (n.tight === n ? 2 : 0)) n.tight = whole;
    }
    return n.tight;
  };
  const cat = (p, q) => p === NONE || q === NONE ? NONE : p === EPS ? q : q === EPS ? p : catAny(p, q);
  const catAny = once((p, q) => {
    const ways = [glue(tight(p), tight(q))];
    if (p.kind === 'or' && (p.kids.length - 1) * q.len < 7) ways.push(p.kids.map(k => glue(k, q)).reduce(or));
    if (q.kind === 'or' && (q.kids.length - 1) * p.len < 7) ways.push(q.kids.map(k => glue(p, k)).reduce(or));
    return ways.reduce((a, b) => b.len < a.len ? b : a);
  });
  const glue = (p, q) => p === EPS ? q : q === EPS ? p : p === NONE || q === NONE ? NONE : glueAny(p, q);
  const glueAny = once((p, q) => {
    const f = [...factors(p)];
    for (const next of factors(q)) {
      /* a*(ε ∪ a) = a* = (ε ∪ a)a* */
      let needed = true;
      while (f.length) {
        const top = f[f.length - 1];
        if (top.kind === 'star' && next.eps && within(next, top)) { needed = false; break; }
        if (next.kind !== 'star' || !top.eps || !within(top, next)) break;
        f.pop();
      }
      if (!needed) continue;
      f.push(next);
      /* (xy)*xy = xy(xy)*, one way to write both */
      let at = f.length - 2;
      while (at >= 0 && f[at].kind !== 'star') at--;
      if (at >= 0) { const inner = factors(f[at].kids[0]); if (inner.length === f.length - 1 - at && inner.every((k, j) => k === f[at + 1 + j])) f.push(...f.splice(at, 1)); }
      /* s(ε ∪ xs) = s(ε ∪ x)s for a star s, and that may get shorter still */
      const n = f.length;
      if (n > 1) for (const last of [false, true]) {
        const s = f[last ? n - 1 : n - 2], o = f[last ? n - 2 : n - 1];
        if (s.kind !== 'star' || o.kind !== 'or' || !o.kids.includes(EPS) || !o.kids.every(k => k === EPS || k === s || (k.kind === 'cat' && edge(k, !last) === s))) continue;
        const inner = o.kids.map(k => k === EPS || k === s ? EPS : row(last ? k.kids.slice(1) : k.kids.slice(0, -1))).reduce(or);
        f.length = n - 2; f.push(...factors(glue(glue(s, inner), s)));
        break;
      }
    }
    return row(f);
  });
  const star = n => n.star ??= n === NONE || n === EPS ? EPS : n.kind === 'star' ? n : repeat(n);
  const repeat = n => {
    if (n.kind === 'cat' && n.kids.length === 2) { const [x, y] = n.kids; if (y.kind === 'star' && x === y.kids[0]) return y; if (x.kind === 'star' && y === x.kids[0]) return x; }
    if (n.kind === 'or' && n.kids.includes(EPS)) return star(n.kids.filter(k => k !== EPS).reduce(or));
    return node('star', [n]);
  };

  /* Back to plain data, the alternatives in the order a person would write them: ε, then shorter first. */
  const tree = n => {
    if (n.kind === 'sym') return ['sym', n.letter];
    const kids = n.kids.map(tree);
    if (n.kind !== 'or') return [n.kind, ...kids];
    const key = new Map(kids.map((t, i) => [t, [t[0] === 'eps' ? 0 : n.kids[i].len, print(t, [])]]));
    return ['or', ...kids.sort((s, t) => { const [i, x] = key.get(s), [j, y] = key.get(t); return i - j || (x < y ? -1 : 1); })];
  };
  const from = t => build(filled(t)), build = ([kind, ...kids]) => kind === 'sym' ? sym(kids[0]) : kind === 'eps' ? EPS : kind === 'none' ? NONE : kind === 'star' ? star(from(kids[0])) : kids.map(from).reduce(kind === 'or' ? or : cat, kind === 'or' ? NONE : EPS);
  return { NONE, EPS, sym, or, cat, star, row, tree, from };
}

/* The smallest deterministic machine as a table: from state q, letter number c leads to next[q * k + c]. The start is 0. */
function table(m) {
  const c = canonical(m);
  if (!c) return null;
  const place = new Map(c.states.map((q, i) => [q, i])), finals = new Set(c.finals);
  return { alphabet: c.alphabet, k: c.alphabet.length, next: c.moves.map(([, , q]) => place.get(q)), final: c.states.map(q => finals.has(q)) };
}

/* Machines to remove states from are { n, start: [states], final: [states], edges: [[p, expression, q], …] }. First the table
   itself, without the states that lead nowhere. */
function plain({ k, next, final }, letters) {
  const back = final.map(() => []), live = new Set(final.flatMap((yes, q) => yes ? q : []));
  next.forEach((q, i) => back[q].push(Math.floor(i / k)));
  for (const q of live) for (const p of back[q]) live.add(p); /* the set grows meanwhile */
  const at = new Map([...live].sort((p, q) => p - q).map((q, i) => [q, i]));
  return {
    n: at.size, start: [0], final: final.flatMap((yes, q) => yes ? at.get(q) : []),
    edges: next.flatMap((q, i) => live.has(q) && live.has(Math.floor(i / k)) ? [[at.get(Math.floor(i / k)), letters[i % k], at.get(q)]] : [])
  };
}

/* The machine as it was drawn, without the states that are in no accepting run. */
function drawn(m, w) {
  const known = new Set(m.states), legal = new Set(m.alphabet), moves = m.moves.filter(([p, u, q]) => known.has(p) && known.has(q) && typeof u === 'string' && [...u].every(s => legal.has(s)));
  const reach = (from, a, b) => { const seen = new Set(from), out = new Map(); for (const t of moves) { if (!out.has(t[a])) out.set(t[a], []); out.get(t[a]).push(t[b]); } for (const p of seen) for (const q of out.get(p) ?? []) seen.add(q); return seen; };
  const live = reach(m.finals, 2, 0), at = new Map([...reach([m.start], 0, 2)].filter(q => live.has(q)).map((q, i) => [q, i]));
  const on = q => at.has(q) ? at.get(q) : [];
  return { n: at.size, start: [m.start].flatMap(on), final: [...new Set(m.finals)].flatMap(on), edges: moves.filter(([p, , q]) => at.has(p) && at.has(q)).map(([p, u, q]) => [at.get(p), w.row(Array.from(u, w.sym)), at.get(q)]) };
}

/* Does a nondeterministic machine of bits accept exactly what the table does? to[p * k + c] are the states after p reads letter c. */
function agrees({ start, final, to }, { k, next, final: ends }) {
  const seen = new Set([start * 32]), todo = [start, 0];
  while (todo.length) {
    const q = todo.pop(), s = todo.pop();
    if (!!(s & final) !== ends[q]) return false;
    for (let c = 0; c < k; c++) {
      let t = 0;
      for (let r = s; r; r &= r - 1) t |= to[lowest(r) * k + c];
      const p = next[q * k + c], key = t * 32 + p;
      if (!seen.has(key)) { seen.add(key); todo.push(t, p); }
    }
  }
  return true;
}

/* Two more machines for the same language, often much smaller than the table: the one that reads words backwards, turned round, and one
   with as few states as it can find. For every machine of the language, the words that lead to a state are together those of a set of states of
   the table, and the sets that count are the intersections of the backward ones (the «universal automaton»). So take the
   largest of them, all moves that are allowed between them, and drop one thing after the other as long as the language stays. */
function others(d, letters, most = 200) {
  const { k, next, final } = d, n = final.length, sets = new Map(), back = [], out = [];
  let F = 0;
  final.forEach((yes, q) => { if (yes) F |= 1 << q; });
  sets.set(F, 0);
  for (const s of sets.keys()) for (let c = 0; c < k; c++) {
    let p = 0;
    for (let q = 0; q < n; q++) if (s >> next[q * k + c] & 1) p |= 1 << q;
    if (!p) continue;
    if (!sets.has(p)) { if (sets.size > most) return out; sets.set(p, sets.size); }
    back.push([p, letters[c], s]);
  }
  if (sets.size < 31) out.push({ n: sets.size, start: [...sets.keys()].flatMap((s, i) => s & 1 ? i : []), final: [0], edges: back.map(([p, x, q]) => [sets.get(p), x, sets.get(q)]) });

  const meets = new Set(sets.keys()), columns = [...sets.keys()];
  for (const x of meets) { for (const y of columns) if (x & y) meets.add(x & y); if (meets.size > most) return out; }
  const worth = Array.from(meets, x => { const rows = count(x); return { x, rows, area: rows * columns.reduce((s, y) => s + ((x & y) === x), 0) }; });
  const N = worth.sort((a, b) => (b.x === F) - (a.x === F) || b.area - a.area || b.rows - a.rows).slice(0, 31).map(s => s.x);
  const g = { start: 0, final: 0, to: new Int32Array(N.length * k) };
  N.forEach((x, i) => {
    if (x & 1) g.start |= 1 << i;
    if ((x & F) === x) g.final |= 1 << i;
    for (let c = 0; c < k; c++) {
      let y = 0;
      for (let s = x; s; s &= s - 1) y |= 1 << next[lowest(s) * k + c];
      N.forEach((z, j) => { if ((y & z) === y) g.to[i * k + c] |= 1 << j; });
    }
  });
  if (!agrees(g, d)) return out;
  for (let i = N.length - 1; i >= 0; i--) {
    const { start, to } = g;
    g.start &= ~(1 << i); g.to = to.map(x => x & ~(1 << i));
    if (!agrees(g, d)) Object.assign(g, { start, to });
  }
  let live = g.start;
  for (let before = 0; before !== live;) { before = live; for (let s = live; s; s &= s - 1) for (let c = 0; c < k; c++) live |= g.to[lowest(s) * k + c]; }
  const left = N.flatMap((_, i) => live >> i & 1 ? i : []), drop = (o, key, j) => { if (o[key] >> j & 1) { o[key] &= ~(1 << j); if (!agrees(g, d)) o[key] |= 1 << j; } };
  for (let i = left.length - 1; i >= 0; i--) drop(g, 'start', left[i]);
  for (let i = left.length - 1; i >= 0; i--) drop(g, 'final', left[i]);
  for (const loops of [false, true]) for (const i of left) for (let c = 0; c < k; c++) for (const j of left) if ((i === j) === loops) drop(g.to, i * k + c, j);
  const pack = s => left.flatMap((i, x) => s >> i & 1 ? x : []);
  out.push({ n: left.length, start: pack(g.start), final: pack(g.final), edges: left.flatMap((i, x) => letters.flatMap((a, c) => pack(g.to[i * k + c]).map(y => [x, a, y]))) });
  return out;
}

/* Other numbers for the states, so that the one that costs most to remove is 0 and goes last. */
function ranked({ n, start, final, edges }) {
  const N = n + 1, len = new Float64Array(N * N), left = new Set(Array(n).keys()), order = [];
  for (const [p, , q] of edges) len[p * N + q] += len[p * N + q] ? 2 : 1;
  for (const q of start) len[n * N + q] = .1;
  for (const q of final) len[q * N + n] = .1;
  while (left.size) {
    let last = -1, least = Infinity;
    for (const q of left) {
      let ins = 0, outs = 0, into = 0, out = 0;
      for (const p of [...left, n]) if (p !== q) {
        const x = len[p * N + q], y = len[q * N + p];
        if (x) { ins++; into += x; }
        if (y) { outs++; out += y; }
      }
      const cost = into * (outs - 1) + out * (ins - 1) + len[q * N + q] * (ins * outs - 1);
      if (cost < least) { least = cost; last = q; }
    }
    left.delete(last); order.unshift(last);
    for (const p of [...left, n]) if (len[p * N + last]) for (const q of [...left, n]) if (len[last * N + q]) len[p * N + q] += len[p * N + last] + len[last * N + last] + len[last * N + q];
  }
  const at = [];
  order.forEach((q, i) => { at[q] = i; });
  return { n, start: start.map(q => at[q]), final: final.map(q => at[q]), edges: edges.map(([p, x, q]) => [at[p], x, at[q]]) };
}

/* Removes the states one after the other, as in the course, and gives the shortest expression, null when all are longer than the limit.
   With up to 4 states it tries every order, with 5 the three cheapest choices at every step, up to 8 two, and above that one order. */
function remove(w, m, limit) {
  const { NONE, EPS, or, cat, star } = w, { n } = m, N = n + 1, width = n <= 4 ? n : n <= 5 ? 3 : n <= 8 ? 2 : 1;
  /* Row n is the way in and column n the way out. A cell is null when it got too long. */
  const direct = Array(N * N).fill(NONE);
  for (const [p, x, q] of m.edges) direct[p * N + q] = or(direct[p * N + q], x);
  for (const q of m.start) direct[n * N + q] = EPS;
  for (const q of m.final) direct[q * N + n] = EPS;
  const without = (t, k, stay, best) => {
    const loop = t[k * N + k], round = loop && star(loop);
    for (const p of stay) {
      const into = t[p * N + k], head = into && round && into.len + round.len <= limit ? cat(into, round) : null;
      for (const q of stay) {
        const past = t[p * N + q], out = t[k * N + q], at = p * N + q;
        let e = null;
        if (into === NONE || out === NONE) e = past;
        else if (past && head && out && head.len + out.len + past.len <= limit * 2) e = or(past, cat(head, out));
        if (e && e.len <= limit && (!best[at] || e.len < best[at].len)) best[at] = e;
      }
    }
    return best;
  };
  if (width === 1) {
    let t = direct;
    for (let k = n - 1, stay = Array.from(Array(N).keys()); k >= 0; k--) { stay.splice(k, 1); t = without(t, k, stay, Array(N * N).fill(null)); }
    return t[n * N + n];
  }
  const known = new Map([[0, direct]]);
  const gone = S => {
    let best = known.get(S);
    if (best) return best;
    known.set(S, best = Array(N * N).fill(null));
    const stay = Array.from(Array(N).keys()).filter(q => !(S >> q & 1));
    for (let r = S, tried = 0; r && tried < width; r &= r - 1, tried++) without(gone(S & ~(r & -r)), lowest(r), stay, best);
    return best;
  };
  return gone((1 << n) - 1)[n * N + n];
}

/* Drops one piece after the other, a star, a factor or an alternative, as long as the language stays the same. */
function polish(w, n, d, letters) {
  const { NONE, EPS, or, cat, star } = w, { k } = d, code = new Map(letters.map((s, c) => [s, c]));
  /* The machine of toNFA in bits, null when it has more than 30 symbols. */
  const bits = root => {
    const read = new Int32Array(k), after = new Int32Array(31), link = (from, into) => { for (; from; from &= from - 1) after[lowest(from)] |= into; };
    let m = 1;
    const go = n => {
      if (n.kind === 'sym') { if (m > 30) { m = 99; return [0, 0]; } read[code.get(n)] |= 1 << m; return [1 << m, 1 << m++]; }
      if (n.kind === 'star') { const r = go(n.kids[0]); link(r[1], r[0]); return r; }
      let first = 0, last = 0, open = true;
      if (n.kind === 'or') for (const x of n.kids) { const [f, l] = go(x); first |= f; last |= l; }
      if (n.kind === 'cat') for (const x of n.kids) { const [f, l] = go(x); link(last, f); if (open) first |= f; last = x.eps ? last | l : l; open &&= x.eps; }
      return [first, last];
    };
    const [first, last] = go(root);
    if (m > 31) return null;
    after[0] = first;
    return { start: 1, final: last | (root.eps ? 1 : 0), to: Int32Array.from({ length: m * k }, (_, i) => after[Math.floor(i / k)] & read[i % k]) };
  };
  const less = function* (n) {
    if (n.kind === 'star') { const x = n.kids[0]; yield x; if (x.kind === 'cat') yield star(x.kids.reduce(or)); for (const y of less(x)) yield star(y); }
    if (n.kind === 'or' || n.kind === 'cat') for (let i = 0; i < n.kids.length; i++) {
      const put = x => [...n.kids.slice(0, i), x, ...n.kids.slice(i + 1)].reduce(n.kind === 'cat' ? cat : or);
      yield put(n.kind === 'cat' ? EPS : NONE);
      for (const y of less(n.kids[i])) yield put(y);
    }
  };
  if (!bits(n)) return n;
  const seen = new Set();
  for (let again = true, tries = 120; again && tries > 0;) {
    again = false;
    for (const x of less(n)) if (x.len < n.len && !seen.has(x)) {
      seen.add(x);
      if (!tries--) break;
      const g = bits(x);
      if (g && agrees(g, d)) { n = x; again = true; break; }
    }
  }
  return n;
}

/* The shortest expression for L(m), or `best` if that one is already as short. null when there is none within the limit. */
function shortest(w, m, limit, best = null) {
  const d = table(m), letters = d?.alphabet.map(w.sym), small = d && d.final.length < 32;
  if (d && !d.final.includes(true)) return w.NONE;
  /* A deterministic machine as it was drawn is only a longer way to write the table. */
  const tries = d && problems(m).every(p => p.kind === 'missing') ? [] : [drawn(m, w)];
  if (d && d.final.length <= 129) tries.push(plain(d, letters));
  if (small) tries.push(...others(d, letters));
  tries.sort((a, b) => a.n - b.n);
  for (const x of tries) if (x.n <= Math.min(128, tries[0].n + 1)) {
    const e = remove(w, ranked(x), best ? Math.min(limit, best.len) : limit);
    if (e && (!best || e.len < best.len)) best = e;
  }
  return best && small ? polish(w, best, d, letters) : best;
}

export function fromMachine(m, { limit = 1000 } = {}) {
  const w = workshop(), best = shortest(w, { ...m, alphabet: letters(m.alphabet) }, limit);
  return best && w.tree(best);
}

export function simplify(tree, { limit = 1000 } = {}) {
  const w = workshop(), given = tidy(tree), short = w.tree(shortest(w, toNFA(tree), limit, w.from(tree)));
  const less = size(given) - size(short), long = t => width(print(t, []).replaceAll(' ', '')), saved = long(given) - long(short);
  return less >= 0 && saved >= 0 && less + saved ? short : given;
}
