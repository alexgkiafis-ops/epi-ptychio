/* What stands behind «language:» in the book: a language as code can ask about it. The same for the checker, for the page and for whoever tries an answer.

     language(source, { alphabet, also, refs, named }) → { alphabet, has(word) → boolean, exact, machine?, grammar?, source }    throws { message, fix } in Greek when it cannot be read
       source     regex (a ∪ b)*ab            a regular expression                 grammar S → aSb | ε      a grammar, also over many lines
                  words ε, a, ab              only these                           automaton #id · grammar #id · pushdown #id · #id      what is drawn there: refs(kind, id) → machine or grammar
                  {a^i b^j c^k | i = j or j = k}     letters with exponents, and what holds for them
                  {w | #a = 2 · #b and not has(ab)}  what one can count or see in a word
                  not …                       every other word                     anbn       a name: of src/theory/languages.js or of a langs.js of the book. named(name) → entry or undefined
       alphabet   if it is not given: the letters that the source shows, and those in `also`, the letters of the words that somebody asks about
       machine    an automaton for it where there is one: then answers are compared exactly      grammar    where there is one
     grammarOf(text, alphabet) → the grammar of a text. S is the start, but a new one that stands first, S′ → S | …, is it
     differ(lang, other, upTo) → { word, there, here } | null | undefined      the first word (shortlex) on which `other` is not that language. other: { machine } | { grammar } | { has }.
                  there: is it in the language. undefined: nobody could tell. Exact when both have a machine, else every word of up to upTo letters
     reach(alphabet) → how long the words are that are all tried: about four thousand of them
     firsts(lang, n) → the first n words that are in it */
import { accepts as runs, complement, determinize, differ as differM, words as wordsM } from '../theory/automata.js';
import { accepts as makes, differ as differG, parse as readG, terminals, words as wordsG } from '../theory/grammar.js';
import { accepts as takes } from '../theory/pushdown.js';
import { parse as regexOf, print, toNFA } from '../theory/regex.js';
import { count, shortlex } from '../theory/words.js';
import { unword } from './names.js';

const wrong = (message, fix = '') => Object.assign(new Error(message), { fix });
/** A grammar and a stack machine take their time over a word, and the same words come again with every answer: each is asked about once. */
export const once = has => { const seen = new Map(); return w => { let x = seen.get(w); if (x === undefined) { if (seen.size > 20000) seen.clear(); seen.set(w, x = has(w)); } return x; }; };

export function grammarOf(text, alphabet) { const g = readG(text, alphabet), first = g.rules[0]?.[0] ?? ''; return first !== g.start && /^S(['′]+|_?\{?0\}?)$/.test(first) ? { ...g, start: first } : g; }

export function reach(alphabet) {
  const k = Math.max(1, alphabet.length); let n = 0, all = 1, row = 1;
  while (n < 40 && all + row * k <= 5000) { row *= k; all += row; n++; }
  return n;
}

/* ---------- { a^i b^j | … } ---------- */
const SMALL = { '≠': '!=', '≤': '<=', '≥': '>=', '·': '*', '×': '*', '−': '-', '–': '-', '∧': 'and', '∨': 'or', 'και': 'and', 'ή': 'or', 'όχι': 'not', '¬': 'not', 'άρτιος': 'even', 'περιττός': 'odd' };
const prime = n => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
const FUNCS = { even: n => n % 2 === 0, odd: n => n % 2 === 1, prime, square: n => Number.isInteger(Math.sqrt(n)), power2: n => n > 0 && (n & n - 1) === 0 };
const LOOKS = { has: (w, u) => w.includes(u), starts: (w, u) => w.startsWith(u), ends: (w, u) => w.endsWith(u) };

/** The letters of {w | …}: those that it speaks of. Who says a means {a, b}, who says 0 means {0, 1}. */
const meant = seen => { const s = [...seen].sort(), all = ['ab', '01', 'abc', 'abcd'].find(t => s.every(c => t.includes(c))); return all ? [...all] : s; };
/** A condition as a function of { w, i, j … }. vars collects the numbers that it speaks of, seen the letters. */
function condition(text, vars, seen = new Set()) {
  const all = [...text.replace(/[≠≤≥·×−–∧∨¬]|και|ή|όχι/g, c => ` ${SMALL[c]} `).matchAll(/\s*(#[^\s()=<>!+*%,-]+|\|w\||!=|<=|>=|[=<>+*%(),-]|\d+|[A-Za-z_][A-Za-z0-9_]*|\S)/g)].map(m => m[1]);
  let at = 0;
  const peek = () => all[at], next = () => all[at++], want = t => { if (next() !== t) throw wrong(`Η συνθήκη «${text.trim()}» δεν διαβάζεται κοντά στο «${all[at - 1] ?? 'τέλος'}».`, `Περίμενα ${t}. Π.χ. i = j or j = k, #a % 2 = 0, has(ab)`); };
  const either = () => { let f = both(); while (peek() === 'or') { next(); const g = f, h = both(); f = v => g(v) || h(v); } return f; };
  const both = () => { let f = one(); while (peek() === 'and' || peek() === ',') { next(); const g = f, h = one(); f = v => g(v) && h(v); } return f; };
  function one() {
    if (peek() === 'not') { next(); const f = one(); return v => !f(v); }
    if (peek() in LOOKS) { const f = LOOKS[next()]; want('('); let u = ''; while (peek() !== undefined && peek() !== ')') u += next(); want(')'); u = unword(u); for (const c of u) seen.add(c); return v => f(v.w, u); }
    if (peek() in FUNCS) { const f = FUNCS[next()]; want('('); const n = sum(); want(')'); return v => f(n(v)); }
    if (peek() === '(') { const back = at; try { next(); const f = either(); want(')'); if (!/^(!=|<=|>=|[=<>+*%-])$/.test(peek() ?? '')) return f; } catch { /* it is a number in parentheses */ } at = back; }
    /* «n, m ≥ 0» says it of both. */
    let left = [sum()]; const all_ = [], compares = () => /^(=|!=|<|>|<=|>=)$/.test(peek() ?? ''), back = at;
    while (peek() === ',') { next(); left.push(sum()); }
    if (left.length > 1 && !compares()) { left.length = 1; at = back; }
    while (compares()) { const op = next(), a = left, b = sum(); all_.push(v => { const y = b(v); return a.every(f => { const x = f(v); return op === '=' ? x === y : op === '!=' ? x !== y : op === '<' ? x < y : op === '>' ? x > y : op === '<=' ? x <= y : x >= y; }); }); left = [b]; }
    if (!all_.length) throw wrong(`Η συνθήκη «${text.trim()}» δεν συγκρίνει τίποτα.`, 'Π.χ. i = j, #a ≥ 2, |w| % 2 = 0');
    return v => all_.every(f => f(v));
  }
  function sum() { let f = times(); while (peek() === '+' || peek() === '-') { const op = next(), g = f, h = times(); f = op === '+' ? v => g(v) + h(v) : v => g(v) - h(v); } return f; }
  function times() {
    let f = atom();
    for (;;) { const t = peek(); if (t === '*' || t === '%') { next(); const g = f, h = atom(); f = t === '*' ? v => g(v) * h(v) : v => g(v) % h(v); } else if (t !== undefined && /^([a-z]|\()$/.test(t) && f.number) { const g = f, h = atom(); f = v => g(v) * h(v); } else return f; }
  }
  function atom() {
    const t = next();
    if (t === '(') { const f = sum(); want(')'); return f; }
    if (/^\d+$/.test(t ?? '')) return Object.assign(() => +t, { number: true });
    if (t === '|w|') return v => v.w.length;
    if (t?.[0] === '#') { let u = t.slice(1); if (u.endsWith('(w)')) u = u.slice(0, -3); if (peek() === '(' && all[at + 1] === 'w' && all[at + 2] === ')') at += 3; for (const c of u) seen.add(c); return v => count(v.w, u); }
    if (/^[a-z][A-Za-z0-9_]*$/.test(t ?? '')) { vars.add(t); return v => v[t]; }
    throw wrong(`Η συνθήκη «${text.trim()}» δεν διαβάζεται κοντά στο «${t ?? 'τέλος'}».`, 'Π.χ. i = j or j = k, #a % 2 = 0, has(ab), |w| ≥ 3');
  }
  if (!all.length) return () => true;
  const f = either();
  if (at < all.length) throw wrong(`Η συνθήκη «${text.trim()}» δεν διαβάζεται από το «${all.slice(at).join(' ')}» και μετά.`, 'Ένωσέ τα με and, or, not.');
  return f;
}

function builder(text, alphabet, also = []) {
  const inside = /^\{(.*)\}$/s.exec(text.trim())?.[1], cut = inside?.search(/\s\|\s|\s:\s/) ?? -1;
  if (inside === undefined) throw wrong(`Δεν κλείνει η αγκύλη στο «${text}».`, '{a^i b^j | i ≠ j}');
  const head = (cut < 0 ? inside : inside.slice(0, cut)).trim(), vars = new Set(), seen = new Set(also), holds = condition(cut < 0 ? '' : inside.slice(cut + 2), vars, seen);
  if (/^w(\s*∈.*)?$/.test(head)) {
    if (vars.size) throw wrong(`Δεν ξέρω τι είναι το «${[...vars][0]}» στο «${text}».`, '#a για το πλήθος των a, |w| για το μήκος, has(ab), starts(ab), ends(ab).');
    const sigma = /∈\s*\{([^}]*)\}/.exec(head)?.[1], own = alphabet?.length ? alphabet : sigma ? sigma.split(',').map(s => s.trim()) : meant(seen), set = new Set(own);
    return { alphabet: own, has: w => [...w].every(c => set.has(c)) && holds({ w }) };
  }
  const items = [], letters = new Set(also);
  for (const [t, group, power, simple] of head.matchAll(/\s*(\([^()]*\)|[^\s^(){}])(?:\^(\{[^{}]*\}|\([^()]*\)|[A-Za-z]|\d+))?/g)) {
    const u = group.replace(/^\((.*)\)$/, '$1').replace(/\s/g, ''); for (const c of u) letters.add(c);
    if (t === undefined || simple) continue;
    const own = new Set(), e = power === undefined ? null : power.replace(/^[{(](.*)[)}]$/, '$1'), f = e === null ? () => 1 : condition(`${e} = 0`, own) && exponent(e);
    items.push({ u, f, own: [...own] }); for (const v of own) vars.add(v);
  }
  if (!items.length) throw wrong(`Δεν διαβάζεται το «${head}».`, '{a^i b^j c^k | i = j}, ή {w | #a = #b}');
  const names = [...vars], sigma = alphabet?.length ? [...alphabet] : [...letters].sort(), set = new Set(sigma);
  const has = w => {
    if (![...w].every(c => set.has(c))) return false;
    const most = w.length + 3, v = { w };
    /* Every exponent takes as much of the word as it says. A number that is not known yet is tried, but only as far as the letters go. */
    const runs = new Map(), run = (u, at) => { const key = `${u} ${at}`; let n = runs.get(key); if (n === undefined) { n = 0; while (u && w.startsWith(u, at + n * u.length)) n++; runs.set(key, n); } return n; };
    const go = (k, at) => {
      if (k === items.length) { if (at !== w.length) return false; const free = names.find(n => v[n] === undefined); if (free) { for (let n = 0; n <= most; n++) { v[free] = n; if (go(k, at)) { delete v[free]; return true; } } delete v[free]; return false; } return holds(v); }
      const { u, f, own } = items[k], free = own.find(n => v[n] === undefined);
      if (free) { for (let n = 0; n <= most; n++) { v[free] = n; if (go(k, at)) { delete v[free]; return true; } } delete v[free]; return false; }
      const n = f(v);
      return n >= 0 && n <= run(u, at) && go(k + 1, at + n * u.length);
    };
    return go(0, 0);
  };
  return { alphabet: sigma, has };
}
/** The number that an exponent stands for. */
function exponent(text) {
  const terms = [...text.replace(/\s/g, '').replace(/[−–]/g, '-').replace(/[·×]/g, '*').matchAll(/([+-]?)(\d*)\*?([a-z]?)/g)].filter(m => m[0]);
  if (terms.map(m => m[0]).join('') !== text.replace(/\s/g, '').replace(/[−–]/g, '-').replace(/[·×]/g, '*')) throw wrong(`Δεν διαβάζεται ο εκθέτης ${text}.`, 'Μόνο + και −: 2i+1, i+j');
  return v => terms.reduce((n, [, sign, k, x]) => n + (sign === '-' ? -1 : 1) * (k === '' ? 1 : +k) * (x ? v[x] : 1), 0);
}

/* ---------- One of them ---------- */
export function language(source, { alphabet, also = [], refs = () => undefined, named = () => undefined } = {}) {
  const text = String(source ?? '').trim(), kind = /^(regex|grammar|words|automaton|pushdown|not)(?=\s)/.exec(text)?.[1], rest = kind ? text.slice(kind.length).trim() : text, own = alphabet?.length ? [...alphabet] : null;
  if (/^#[a-z][\w-]*$/.test(text)) { const k = ['automaton', 'grammar', 'pushdown'].find(k => refs(k, text.slice(1))); if (k) return language(`${k} ${text}`, { alphabet, refs, named }); }
  if (!text) throw wrong('Λείπει η γλώσσα.', 'language: regex (a ∪ b)*ab, ή language: anbn, ή language: {a^i b^j | i ≠ j}');
  const of = (m, more) => ({ alphabet: m.alphabet, machine: m, has: once(w => runs(m, w)), exact: true, source: text, ...more });
  if (kind === 'not') {
    const l = language(rest, { alphabet, also, refs, named }), set = new Set(l.alphabet), m = l.machine && complement({ ...l.machine, alphabet: l.alphabet });
    return m ? of(m) : { alphabet: l.alphabet, has: w => [...w].every(c => set.has(c)) && !l.has(w), source: text };
  }
  if (kind === 'regex') {
    const sigma = own ?? [...new Set([...rest, ...also].filter(c => /[a-z0-9#$]/.test(c)))].sort();
    let tree; try { tree = regexOf(rest, sigma.length ? sigma : ['a', 'b']); } catch (e) { throw wrong(`Η έκφραση ${rest} δεν διαβάζεται: ${e.message}`, 'Σημάδια: ∪ * ( ) ε ∅. Αν λείπει γράμμα: alphabet: a b c'); }
    return of(toNFA(tree, sigma.length ? sigma : ['a', 'b']), { regex: print(tree) });
  }
  if (kind === 'words') { const list = rest.split(/[\s,]+/).filter(Boolean).map(unword), sigma = own ?? [...new Set([...list.join(''), ...also])].sort(), set = new Set(list); return { alphabet: sigma.length ? sigma : ['a', 'b'], has: w => set.has(w), words: list, machine: tree(list, sigma.length ? sigma : ['a', 'b']), exact: true, source: text }; }
  if ((kind === 'grammar' || kind === 'automaton' || kind === 'pushdown') && rest.startsWith('#')) {
    const got = refs(kind, rest.slice(1));
    if (!got) throw wrong(`Δεν υπάρχει ${kind} με όνομα ${rest} σε αυτό το κεφάλαιο.`, `:::draw ${kind} Τίτλος ${rest}`);
    if (kind === 'automaton') return of({ ...got, alphabet: own ?? got.alphabet }, { source: text });
    if (kind === 'pushdown') return { alphabet: own ?? got.alphabet, has: once(w => takes(got, w)), pushdown: got, source: text };
    return { alphabet: own ?? terminals(got), has: once(w => makes(got, w) === true), grammar: got, source: text };
  }
  if (kind === 'grammar') {
    let g; try { g = grammarOf(rest, own ?? undefined); } catch (e) { throw wrong(`Η γραμματική δεν διαβάζεται: ${e.message}`, 'grammar S → aSb | ε'); }
    return { alphabet: own ?? terminals(g), has: once(w => makes(g, w) === true), grammar: g, source: text };
  }
  if (text.startsWith('{')) return { ...builder(text, own, also), source: text };
  const l = named(text);
  if (!l) throw wrong(`Δεν ξέρω γλώσσα «${text}».`, 'Μπροστά σε έκφραση γράψε regex, σε κανόνες grammar. Αλλιώς ένα όνομα από το src/theory/languages.js.');
  const grammar = typeof l.grammar === 'string' ? grammarOf(l.grammar, l.alphabet) : l.grammar, more = { alphabet: l.alphabet, has: l.has, source: text, name: text, ...grammar && { grammar } };
  return l.regex || l.machine ? { ...more, exact: true, machine: l.machine ?? toNFA(regexOf(l.regex, l.alphabet), l.alphabet) } : more;
}

/** The automaton of a few words: a state for each beginning. */
function tree(list, alphabet) {
  const starts = [...new Set(list.flatMap(w => Array.from({ length: w.length + 1 }, (_, i) => w.slice(0, i))))], id = p => `q${starts.indexOf(p)}`;
  if (!starts.length) return { alphabet, states: ['q0'], start: 'q0', finals: [], moves: [] };
  return { alphabet, states: starts.map(id), start: id(''), finals: [...new Set(list)].map(id), moves: starts.filter(Boolean).map(p => [id(p.slice(0, -1)), p.at(-1), id(p)]) };
}

/** How a language is asked best: a grammar or an automaton as a whole, and only what is code (a name, a condition, a stack machine) word by word. */
const best = (l, alphabet) => l.machine ? { ...l.machine, alphabet } : l.grammar && !l.name ? l.grammar : l.has;
/** An automaton that is asked about thousands of words is made deterministic first. Then it is only a table. */
function table(m) {
  const d = determinize(m, { limit: 600 });
  if (!d) return w => runs(m, w);
  const go = new Map(d.states.map(q => [q, new Map()])), ends = new Set(d.finals); for (const [p, l, q] of d.moves) go.get(p).set(l, q);
  return w => { let q = d.start; for (const c of w) if ((q = go.get(q).get(c)) === undefined) return false; return ends.has(q); };
}
export function differ(lang, other, most) {
  /* a* knows one letter and {w | not has(b)} two: how far the words go is counted with the letters of both. */
  const alphabet = [...new Set([...lang.alphabet, ...other.alphabet ?? []])], upTo = Math.min(most ?? Infinity, reach(alphabet));
  if (lang.machine && other.machine) { const d = differM({ ...lang.machine, alphabet }, { ...other.machine, alphabet }); return d && (d.word === null ? undefined : { word: d.word, there: d.a, here: d.b }); }
  const mine = best(lang, alphabet), theirs = best(other, alphabet);
  if (theirs === other.grammar || mine === lang.grammar) {
    const back = theirs === other.grammar, d = back ? differG(theirs, mine, upTo, { alphabet }) : differG(mine, theirs, upTo, { alphabet });
    if (!d) return null; if (d.word !== null) return { word: d.word, there: back ? d.b : d.a, here: back ? d.a : d.b };
    return upTo > 5 ? differ(lang, other, upTo - 1) : undefined;
  }
  const [a, b] = [mine, theirs].map(x => typeof x === 'function' ? x : table(x));
  for (const w of shortlex(alphabet)) { if (w.length > upTo) return null; const there = !!a(w), here = !!b(w); if (there !== here) return { word: w, there, here }; }
  return null;
}

export function firsts(lang, n, upTo = 14) {
  if (lang.machine) return wordsM(lang.machine, n) ?? [];
  if (lang.grammar && !lang.name) return wordsG(lang.grammar, upTo, { limit: n, alphabet: lang.alphabet });
  const out = []; let left = 60000;
  for (const w of shortlex(lang.alphabet)) { if (out.length >= n || w.length > upTo || !left--) break; if (lang.has(w)) out.push(w); }
  return out;
}
