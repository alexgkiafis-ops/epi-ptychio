/* What stands behind «language:» in the book: a language as code can ask about it. The same for the checker, for the page and for whoever tries an answer.

     language(source, { alphabet, refs, named }) → { alphabet, has(word) → boolean, exact, machine?, grammar?, source }    throws { message, fix } in Greek when it cannot be read
       source     regex (a ∪ b)*ab            a regular expression                 grammar S → aSb | ε      a grammar, also over many lines
                  words ε, a, ab              only these                           automaton #id · grammar #id · pushdown #id      what is drawn there: refs(kind, id) → machine or grammar
                  {a^i b^j c^k | i = j or j = k}     letters with exponents, and what holds for them
                  {w | #a = 2 · #b and not has(ab)}  what one can count or see in a word
                  not …                       every other word                     anbn       a name: of src/theory/languages.js or of a langs.js of the book. named(name) → entry or undefined
       machine    an automaton for it where there is one: then answers are compared exactly      grammar    where there is one
     differ(lang, other, upTo) → { word, there, here } | null | undefined      the first word (shortlex) on which `other` is not that language. other: { machine } | { grammar } | { has }.
                  there: is it in the language. undefined: nobody could tell. Exact when both have a machine, else every word of up to upTo letters
     reach(alphabet) → how long the words are that are all tried: about four thousand of them
     firsts(lang, n) → the first n words that are in it */
import { accepts as runs, complement, differ as differM, words as wordsM } from '../theory/automata.js';
import { accepts as makes, differ as differG, parse as grammarOf, terminals } from '../theory/grammar.js';
import { accepts as takes } from '../theory/pushdown.js';
import { parse as regexOf, print, toNFA } from '../theory/regex.js';
import { count, shortlex } from '../theory/words.js';
import { unword } from './names.js';


const wrong = (message, fix = '') => Object.assign(new Error(message), { fix });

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

/** A condition as a function of { w, i, j … }. vars collects the numbers that it speaks of. */
function condition(text, vars) {
  const all = [...text.replace(/[≠≤≥·×−–∧∨¬]|και|ή|όχι/g, c => ` ${SMALL[c]} `).matchAll(/\s*(#[^\s()=<>!+*%,-]+|\|w\||!=|<=|>=|[=<>+*%(),-]|\d+|[A-Za-z_][A-Za-z0-9_]*|\S)/g)].map(m => m[1]);
  let at = 0;
  const peek = () => all[at], next = () => all[at++], want = t => { if (next() !== t) throw wrong(`Η συνθήκη «${text.trim()}» δεν διαβάζεται κοντά στο «${all[at - 1] ?? 'τέλος'}».`, `Περίμενα ${t}. Π.χ. i = j or j = k, #a % 2 = 0, has(ab)`); };
  const either = () => { let f = both(); while (peek() === 'or') { next(); const g = f, h = both(); f = v => g(v) || h(v); } return f; };
  const both = () => { let f = one(); while (peek() === 'and' || peek() === ',') { next(); const g = f, h = one(); f = v => g(v) && h(v); } return f; };
  function one() {
    if (peek() === 'not') { next(); const f = one(); return v => !f(v); }
    if (peek() in LOOKS) { const f = LOOKS[next()]; want('('); let u = ''; while (peek() !== undefined && peek() !== ')') u += next(); want(')'); return v => f(v.w, unword(u)); }
    if (peek() in FUNCS) { const f = FUNCS[next()]; want('('); const n = sum(); want(')'); return v => f(n(v)); }
    if (peek() === '(') { const back = at; try { next(); const f = either(); want(')'); if (!/^(!=|<=|>=|[=<>+*%-])$/.test(peek() ?? '')) return f; } catch { /* it is a number in parentheses */ } at = back; }
    let left = sum(); const all_ = [];
    while (/^(=|!=|<|>|<=|>=)$/.test(peek() ?? '')) { const op = next(), a = left, b = sum(); all_.push(v => { const x = a(v), y = b(v); return op === '=' ? x === y : op === '!=' ? x !== y : op === '<' ? x < y : op === '>' ? x > y : op === '<=' ? x <= y : x >= y; }); left = b; }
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
    if (t?.[0] === '#') { let u = t.slice(1); if (u.endsWith('(w)')) u = u.slice(0, -3); if (peek() === '(' && all[at + 1] === 'w' && all[at + 2] === ')') at += 3; return v => count(v.w, u); }
    if (/^[a-z][A-Za-z0-9_]*$/.test(t ?? '')) { vars.add(t); return v => v[t]; }
    throw wrong(`Η συνθήκη «${text.trim()}» δεν διαβάζεται κοντά στο «${t ?? 'τέλος'}».`, 'Π.χ. i = j or j = k, #a % 2 = 0, has(ab), |w| ≥ 3');
  }
  if (!all.length) return () => true;
  const f = either();
  if (at < all.length) throw wrong(`Η συνθήκη «${text.trim()}» δεν διαβάζεται από το «${all.slice(at).join(' ')}» και μετά.`, 'Ένωσέ τα με and, or, not.');
  return f;
}

function builder(text, alphabet) {
  const inside = /^\{(.*)\}$/s.exec(text.trim())?.[1], cut = inside?.search(/\s\|\s|\s:\s/) ?? -1;
  if (inside === undefined) throw wrong(`Δεν κλείνει η αγκύλη στο «${text}».`, '{a^i b^j | i ≠ j}');
  const head = (cut < 0 ? inside : inside.slice(0, cut)).trim(), vars = new Set(), holds = condition(cut < 0 ? '' : inside.slice(cut + 2), vars);
  if (/^w(\s*∈.*)?$/.test(head)) {
    if (vars.size) throw wrong(`Δεν ξέρω τι είναι το «${[...vars][0]}» στο «${text}».`, '#a για το πλήθος των a, |w| για το μήκος, has(ab), starts(ab), ends(ab).');
    const sigma = /∈\s*\{([^}]*)\}/.exec(head)?.[1], own = alphabet?.length ? alphabet : sigma ? sigma.split(',').map(s => s.trim()) : ['a', 'b'], set = new Set(own);
    return { alphabet: own, has: w => [...w].every(c => set.has(c)) && holds({ w }) };
  }
  const items = [], letters = new Set();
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
    /* Every exponent takes as much of the word as it says. A number that is not known yet is tried. */
    const go = (k, at) => {
      if (k === items.length) { if (at !== w.length) return false; const free = names.find(n => v[n] === undefined); if (free) { for (let n = 0; n <= most; n++) { v[free] = n; if (go(k, at)) { delete v[free]; return true; } } delete v[free]; return false; } return holds(v); }
      const { u, f, own } = items[k], free = own.find(n => v[n] === undefined);
      if (free) { for (let n = 0; n <= most; n++) { v[free] = n; if (go(k, at)) { delete v[free]; return true; } } delete v[free]; return false; }
      const n = f(v), end = at + n * u.length;
      return n >= 0 && end <= w.length && w.slice(at, end) === u.repeat(n) && go(k + 1, end);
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
export function language(source, { alphabet, refs = () => undefined, named = () => undefined } = {}) {
  const text = String(source ?? '').trim(), kind = /^(regex|grammar|words|automaton|pushdown|not)(?=\s)/.exec(text)?.[1], rest = kind ? text.slice(kind.length).trim() : text, own = alphabet?.length ? [...alphabet] : null;
  if (!text) throw wrong('Λείπει η γλώσσα.', 'language: regex (a ∪ b)*ab, ή language: anbn, ή language: {a^i b^j | i ≠ j}');
  const of = (m, more) => ({ alphabet: m.alphabet, machine: m, has: w => runs(m, w), exact: true, source: text, ...more });
  if (kind === 'not') {
    const l = language(rest, { alphabet, refs, named }), set = new Set(l.alphabet), m = l.machine && complement({ ...l.machine, alphabet: l.alphabet });
    return m ? of(m) : { alphabet: l.alphabet, has: w => [...w].every(c => set.has(c)) && !l.has(w), source: text };
  }
  if (kind === 'regex') {
    const sigma = own ?? [...new Set([...rest].filter(c => /[a-z0-9#$]/.test(c)))].sort();
    let tree; try { tree = regexOf(rest, sigma.length ? sigma : ['a', 'b']); } catch (e) { throw wrong(`Η έκφραση ${rest} δεν διαβάζεται: ${e.message}`, 'Σημάδια: ∪ * ( ) ε ∅. Αν λείπει γράμμα: alphabet: a b c'); }
    return of(toNFA(tree, sigma.length ? sigma : ['a', 'b']), { regex: print(tree) });
  }
  if (kind === 'words') { const list = rest.split(/[\s,]+/).filter(Boolean).map(unword), sigma = own ?? [...new Set(list.join(''))].sort(), set = new Set(list); return { alphabet: sigma.length ? sigma : ['a', 'b'], has: w => set.has(w), words: list, machine: tree(list, sigma.length ? sigma : ['a', 'b']), exact: true, source: text }; }
  if ((kind === 'grammar' || kind === 'automaton' || kind === 'pushdown') && rest.startsWith('#')) {
    const got = refs(kind, rest.slice(1));
    if (!got) throw wrong(`Δεν υπάρχει ${kind} με όνομα ${rest} σε αυτό το κεφάλαιο.`, `:::draw ${kind} Τίτλος ${rest}`);
    if (kind === 'automaton') return of({ ...got, alphabet: own ?? got.alphabet }, { source: text });
    if (kind === 'pushdown') return { alphabet: own ?? got.alphabet, has: w => takes(got, w), pushdown: got, source: text };
    return { alphabet: own ?? terminals(got), has: w => makes(got, w) === true, grammar: got, source: text };
  }
  if (kind === 'grammar') {
    let g; try { g = grammarOf(rest, own ?? undefined); } catch (e) { throw wrong(`Η γραμματική δεν διαβάζεται: ${e.message}`, 'grammar S → aSb | ε'); }
    return { alphabet: own ?? terminals(g), has: w => makes(g, w) === true, grammar: g, source: text };
  }
  if (text.startsWith('{')) return { ...builder(text, own), source: text };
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

export function differ(lang, other, upTo = reach(lang.alphabet)) {
  const alphabet = [...new Set([...lang.alphabet, ...other.alphabet ?? []])];
  if (lang.machine && other.machine) { const d = differM({ ...lang.machine, alphabet }, { ...other.machine, alphabet }); return d && (d.word === null ? undefined : { word: d.word, there: d.a, here: d.b }); }
  if (other.grammar) { const d = differG(other.grammar, lang.machine ? { ...lang.machine, alphabet } : lang.has, upTo, { alphabet }); if (d?.word !== null) return d && { word: d.word, there: d.b, here: d.a }; if (upTo > 5) return differ(lang, other, upTo - 1); return undefined; }
  const has = other.has ?? (w => runs(other.machine, w));
  for (const w of shortlex(alphabet)) { if (w.length > upTo) return null; const a = !!lang.has(w), b = !!has(w); if (a !== b) return { word: w, there: a, here: b }; }
  return null;
}

export function firsts(lang, n, upTo = 14) {
  if (lang.machine) return wordsM(lang.machine, n) ?? [];
  const out = []; let left = 60000;
  for (const w of shortlex(lang.alphabet)) { if (out.length >= n || w.length > upTo || !left--) break; if (lang.has(w)) out.push(w); }
  return out;
}
