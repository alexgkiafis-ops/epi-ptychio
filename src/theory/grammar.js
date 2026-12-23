/* Context-free grammars, the course's G(V, Σ, R, S) (slides 5 and 6). A grammar is plain data:

     { start: 'S', rules: [['S', ['a', 'S', 'b']], ['S', []]] }          S → aSb | ε

   Whatever appears on a left side, or starts with a capital letter, is a variable, the course's «μη τερματικό». Any other symbol
   is a letter, one character. [] is ε. Half-built grammars are welcome everywhere: a variable without rules just never ends, and a
   rule with a part that is not chosen yet, like ['S', null] or ['S', ['a', null]], is as if it were not there. It still counts in
   the numbers of the rules. No function changes what it is given.

   Text
     parse(text, alphabet?)   → grammar. A rule per line, or with , or ; between them: 'S → aSb | ε', also with -> and with a line
                          that goes on from |. The slides' R = {S → 0S1, S → ε} works as it is. The start is S if it has a rule,
                          otherwise the first left side. S1, S_1, S_{12}, S′ are one variable, and S1 is the same one as S_1. But
                          if S1 has no rule and S has, S1 is S and then the letter 1, as the slide above means it. A space always
                          separates: S 1. Greek letters that look Latin become Latin, and the slides' ∗ − ♯ become * - #, unless
                          they are themselves in the alphabet. A lone e is ε when e is nowhere a letter and the text has
                          no ε. With an alphabet, letters outside it are errors, and e is ε unless it is in it. If , or ; or |
                          is in it, that one is a letter and separates nothing, and an arrow that is in it can be on a right side.
                          Throws { name: 'GrammarError', at: place in the text, kind, message: in Greek, for the player }
                          empty   no rule at all                 left    not exactly one variable before the arrow
                          arrow   no arrow, or two               right   nothing after the arrow or next to a |
                          name    S_ without a number or {…}     power   an exponent           symbol   not a letter one can use
     print(g)             text, a line for each variable, the start first. A start without rules is written S → S, which makes
                          nothing either. No rules at all give ''. parse(print(g), terminals(g)) makes the same words as g, if
                          g has a rule and its start is S or S has no rules. Without terminals(g) the letter e may come back
                          as ε, letters like α as a, and , ; | do not come back. ε, spaces and invisible characters can never be
                          letters in a text. A name that parse would take for another one gets a prime, S_1 next to S1 is
                          written S_1′, and what is no name at all goes in Q_{…}
     variables(g)         names, the start first, also those that have no rules yet
     terminals(g)         letters and digits in order, then the other symbols
   One word. All but step take { limit } last, and give up on what would take too long: accepts then says null and the others
   undefined. Words of 14 letters never do. Of 300 only those of very ambiguous grammars do, like S → SS | a.
     accepts(g, word)     true | false | null
     tree(g, word)        a syntax tree with the fewest rules, or null if there is none: { symbol: 'S', rule: 0,
                          children: [{ symbol: 'a' }, …] }. rule is the index in g.rules. Leaves have only a symbol, '' for ε
     derivation(g, word)  the leftmost derivation of that tree, or null. Each form with what is done to it next, so that
                          step(g, form, at, rule) is the next form: [{ form: ['S'], rule: 0, at: 0 }, { form: ['a', 'S', 'b'],
                          rule: 1, at: 1 }, { form: ['a', 'b'], rule: null, at: null }]
     step(g, form, at, rule)   the form after one rule, or null when that rule is not for the symbol there
     twoTrees(g, word)    [tree, another tree] when there is another one, so the grammar is ambiguous (διφορούμενη), or null
   The language
     words(g, max, { limit, alphabet })   every word of up to max letters, shortlex. Never more than `limit` (32768, more than all the
                          words of 14 letters from {a, b}): a list of exactly that many may be cut there. max is at most 255.
                          On every click ask for up to 10 letters from {a, b}, 8 from three letters or 7 from four, or pass
                          { limit: 1000 } and ask for up to 14: 20 dense rules then take 1 to 5 ms. With the usual limit
                          10 letters from {a, b, c} can take 25, and 14 from {a, b} more than 10
     differ(g, other, max = 8, { limit, alphabet })   null when both agree on every word of up to max letters, else the
                          shortlex-first word on which they do not: { word, a: is it in L(g), b: is it in the other }. other: a
                          grammar, a machine of automata.js, an entry of languages.js, or a function word → boolean. A bare
                          function is only asked about letters of g, unless `alphabet` says more. Grammars and machines are
                          compared as wholes, a function costs a call for every word. After `limit` steps (65536) or 255
                          letters it gives up: { word: null, a: null, b: null, upTo: how long the words are on which they surely
                          agree }. The order of the letters is `alphabet` if given, then that of the other, then terminals(g).
                          Letters of an alphabet that are not chosen yet, '' or null, are left out. For four letters or more
                          ask for up to 7 on every click
     isEmpty(g) · isFinite(g)   exact
     useless(g)           the variables that appear in no derivation of a word
   Regular ones
     isRegularGrammar(g)  the course's «κανονική γραμματική»: every right side is letters and then at most one variable
     toNFA(g)             the course's machine for it: the variables are the states, those with a rule A → ε are final, and f is
                          one more for rules like A → ab. null for any other grammar
     fromDFA(m)           the opposite, for any machine of automata.js: q0 becomes Q0, and '{q0,q1}' becomes Q_{q0,q1}. null
                          when a move reads a capital letter, because here that is always a variable
   Making another grammar
     intersect(g, m, { limit })   L(g) ∩ L(m), exactly. A_{p,q} makes the words of A that take the machine from p to q. undefined
                          when it needs more than `limit` rules (32768). Every rule it has takes part in some word, so the
                          language is empty exactly when there are none: ask rules.length, isEmpty and words take far longer
                          when there are thousands
     union(a, b) · concat(a, b) · star(g)   as in the course: S → S_1 | S_2, S → S_1S_2, S → S_1S | ε. Other names stay unless
                          both grammars have them */

/* ---------- Symbols ---------- */

/* A rule with a part that is not chosen yet is no rule. */
const whole = r => !!r?.[0] && typeof r[0] === 'string' && Array.isArray(r[1]) && r[1].every(s => typeof s === 'string');
const ready = g => (g.rules ?? []).filter(whole);

const isVariable = g => { const left = new Set(ready(g).map(([a]) => a)); return s => left.has(s) || s === g.start || capital(s); };

const wordy = s => /[\p{L}\p{N}]/u.test(s);
/* An alphabet without the letters that are not chosen yet. */
const chosen = letters => [...new Set(letters ?? [])].filter(c => c && typeof c === 'string');
const inOrder = letters => chosen(letters).sort((a, b) => wordy(b) - wordy(a) || (a < b ? -1 : 1));

/* A grammar cannot have A as a letter, but some machine may read it. */
const capital = c => /^\p{Lu}/u.test(c);

export const variables = g => [...new Set([g.start, ...ready(g).map(([a]) => a), ...ready(g).flatMap(([, body]) => body).filter(isVariable(g))])];

export function terminals(g) {
  const v = isVariable(g);
  return inOrder(ready(g).flatMap(([, body]) => body.filter(s => !v(s))).join(''));
}

/* ---------- Text ---------- */

const NAME = /\p{Lu}(?:\d+|[₀-₉]+|_\d+|_\{[^{}\n]*\}|[′'’‘´`])*/uy, ARROW = /[-−–—=]+>|[-−–—]*[→⟶⇒]|::=/, POWER = /[\^⁰¹²³⁴-⁹ⁿᵐᵏⁱ⁺]/;

/* Nobody can tell these from the ones below them. They stay as they are only in an alphabet that has them. */
const TYPED = 'ΑΒΕΖΗΙΚΜΝΟΡΤΥΧαβοχ∗♯−', MEANT = 'ABEZHIKMNOPTYXabox*#-';
function plain(c, alphabet) {
  const i = TYPED.indexOf(c);
  return i < 0 || alphabet?.includes(c) ? c : MEANT[i];
}

/** One way to write each name: S₁ and S_{1} are S_1, S' is S′. */
const spell = name => plain(name[0]) + name.slice(1).replace(/[₀-₉]+/g, d => '_' + d.replace(/./g, c => c.charCodeAt(0) - 0x2080)).replace(/_\{(\d+)\}/g, '_$1').replace(/['’‘´`]/g, '′');
/** And one for S1 and S_1 together. */
const key = name => spell(name).replace(/_(?=\d)/g, '');

/** The variable at text[i], as { name, size }, or null. Digits that no name in `known` has are letters: T1T is T, 1, T if only T has rules. */
function nameAt(text, i, known, alphabet) {
  NAME.lastIndex = i;
  const all = NAME.exec(text)?.[0], loose = s => /[^_]\d$/.test(s) && (!alphabet || alphabet.includes(s.at(-1)));
  for (let s = all; s; s = loose(s) ? s.slice(0, -1) : '') if (known.has(key(s))) return { name: known.get(key(s)), size: s.length };
  return all ? { name: spell(all), size: all.length } : null;
}

const blank = s => s.replace(/[^\n]/g, ' ');

export function parse(source, alphabet) {
  const fail = (kind, at, message) => { throw Object.assign(new Error(message), { name: 'GrammarError', kind, at }); };
  /* Pasted text can have characters that nobody sees. */
  const text = String(source ?? '').replace(/[\p{Cc}\p{Cf}]/gu, blank).replace(/^(\s*(?:R\s*=\s*)?\{)([^]*)(\}\s*)$/, (_, a, b, c) => blank(a) + b + blank(c));
  const flat = text.replace(/_\{[^{}\n]*\}/g, s => '_'.repeat(s.length)); /* a comma inside S_{p,q} separates nothing */
  const cuts = [...',;|'].filter(c => !alphabet?.includes(c)), known = new Map(), lines = [], empty = ([from, to]) => !flat.slice(from, to).trim();

  /* First the left sides, because they say how to read the right ones. */
  for (const { 0: line, index } of flat.matchAll(new RegExp(`[^\\n${cuts.filter(c => c !== '|').join('')}]+`, 'g'))) {
    if (!line.trim()) continue;
    const arrow = ARROW.exec(line), sides = [], last = lines.at(-1), at = index + line.search(/\S/), end = index + line.length;
    let from = index + (arrow ? arrow.index + arrow[0].length : 0);
    for (let i = from; i <= end; i++) if (i === end || (flat[i] === '|' && cuts.includes('|'))) { sides.push([from, i]); from = i + 1; }
    if (!arrow) {
      if (last && empty(last.sides.at(-1))) last.sides.pop();
      else if (last && flat[at] === '|' && cuts.includes('|')) sides.shift();
      else {
        const said = text.slice(at, end).trim();
        fail('arrow', at, last ? `Το «${said}» δεν έχει βέλος. Αν είναι άλλη μια επιλογή για το ${last.name}, βάλε | μπροστά του.` : `Το «${said}» δεν έχει βέλος. Ένας κανόνας γράφεται όπως S → aSb.`);
      }
      last.sides.push(...sides);
      continue;
    }
    const rest = line.slice(arrow.index + arrow[0].length), again = ARROW.exec(rest);
    if (again && ![...again[0]].every(c => alphabet?.includes(c))) fail('arrow', end - rest.length + again.index, 'Εδώ υπάρχει και δεύτερο βέλος. Κάθε κανόνας θέλει δική του γραμμή.');
    const left = text.slice(at, index + arrow.index).trim(), small = /^\p{Ll}$/u.test(left) && plain(left, alphabet);
    if (!left) fail('left', at, 'Πριν από το βέλος λείπει το μη τερματικό που αντικαθιστά ο κανόνας.');
    if (small && (small === 'ε' || alphabet?.includes(small))) fail('left', at, `Το ${small} δεν αντικαθίσταται, είναι ${small === 'ε' ? 'η κενή λέξη' : 'γράμμα της λέξης'}. Πριν από το βέλος μπαίνει ένα μη τερματικό, όπως το S.`);
    NAME.lastIndex = 0;
    if (!small && NAME.exec(left)?.[0] !== left) fail(...unfinished(left, at) ?? ['left', at, `Πριν από το βέλος μπαίνει ένα μόνο μη τερματικό, όπως το S. Εδώ έχει «${left}».`]);
    const name = small || spell(left);
    if (!known.has(key(name))) known.set(key(name), name);
    lines.push({ name: known.get(key(name)), sides });
  }
  if (!lines.length) fail('empty', 0, 'Δεν υπάρχει κανένας κανόνας ακόμα. Γράψε έναν, όπως S → aSb | ε.');

  let said = false; /* somebody who writes ε does not mean it with e */
  const read = ([from, to]) => {
    const body = [];
    let any = false;
    for (let i = from; i < to;) {
      const c = String.fromCodePoint(text.codePointAt(i)), name = nameAt(text, i, known, alphabet), letter = plain(c, alphabet), ours = alphabet?.includes(letter);
      if (/\s/.test(c)) { i++; continue; }
      any = true;
      if (name) body.push(name.name);
      else if (known.has(letter)) body.push(known.get(letter));
      else if (ours) body.push(letter);
      else if (/[εϵɛ]/.test(c)) said = true;
      else if (alphabet && c === 'e') { /* ε without a Greek keyboard */ }
      else if (c === '_') fail(...unfinished(text.slice(from, i + 2), i));
      else if (POWER.test(c)) fail('power', i, /^\^?[\d²³¹⁰⁴-⁹]/.test(text.slice(i)) ? 'Στους κανόνες δεν μπαίνουν εκθέτες. Γράψε τα γράμματα ένα ένα, όπως aa.' : 'Στους κανόνες δεν μπαίνουν εκθέτες. Όσα a θέλεις τα βγάζει ένας κανόνας όπως S → aS, ένα κάθε φορά.');
      else if (c === '∅') fail('symbol', i, 'Το ∅ είναι γλώσσα χωρίς λέξεις, όχι λέξη. Για την κενή λέξη γράψε ε.');
      else if (c === '∪') fail('symbol', i, 'Στους κανόνες οι επιλογές χωρίζονται με |, όχι με ∪.');
      else if (alphabet) fail('symbol', i, `Το ${c} δεν είναι στο αλφάβητο {${chosen(alphabet).join(', ')}}.`);
      else body.push(letter);
      i += name ? name.size : c.length;
    }
    if (!any) fail('right', from, 'Εδώ δεν γράφει τίποτα. Για την κενή λέξη γράψε ε.');
    return body;
  };
  let rules = lines.flatMap(({ name, sides }) => sides.map(side => [name, read(side)]));
  if (!alphabet && !said && rules.every(([, body]) => body.length < 2 || !body.includes('e'))) rules = rules.map(([a, [s, ...more]]) => [a, s === undefined || (s === 'e' && !known.has('e')) ? [] : [s, ...more]]);
  const seen = new Set();
  return { start: known.has('S') ? 'S' : lines[0].name, rules: rules.filter(r => !seen.has(JSON.stringify(r)) && seen.add(JSON.stringify(r))) };
}

/** What to say about a name like S_ or S_{1, or null. */
function unfinished(text, at) {
  if (!text.includes('_')) return null;
  return ['name', at, /_\{/.test(text) ? 'Η { μετά το _ δεν κλείνει με }.' : 'Μετά το _ μπαίνει αριθμός, όπως S_1.'];
}

/** Can this be written as it is, so that parse reads one name? */
const proper = name => { NAME.lastIndex = 0; return NAME.exec(name)?.[0] === name; };

/** name → how to write it, so that parse never takes two for one: S_1 next to S1 is S_1′. What is no name for parse goes in Q_{…}. */
function apart(names, fine = proper) {
  const owner = new Map(), free = (text, a) => { while (owner.has(key(text))) text += '′'; owner.set(key(text), a); return text; };
  for (const a of names) if (fine(a) && !owner.has(key(a))) owner.set(key(a), a);
  return new Map(names.map(a => [a, fine(a) && owner.get(key(a)) === a ? a : free(fine(a) ? a : `Q_{${a.replace(/[{}\n]/g, '')}}`, a)]));
}

export function print(g) {
  const rules = ready(g);
  if (!rules.length) return '';
  /* S → S makes nothing, but it says that S is the start. */
  const start = g.start ?? 'S', all = rules.some(([a]) => a === start) ? rules : [[start, [start]], ...rules], left = new Set(all.map(([a]) => a));
  const names = apart(variables({ start, rules }), s => proper(s) || (left.has(s) && /^\p{Ll}$/u.test(s) && s !== 'ε' && plain(s) === s));
  const known = new Map([...left].map(a => [key(names.get(a)), a])), sides = new Map([[start, []]]), size = text => nameAt(text, 0, known)?.size ?? 1;
  /* A T1 without rules is T_{1} when T has some, and a space goes where what follows would be read as part of a name. */
  for (const [a, text] of names) if (size(text) < text.length) names.set(a, text.replace(/_?(\d+)$/, '_{$1}'));
  const tail = /^[\d₀-₉_′'’‘´`]/, glued = (texts, i) => texts[i] + texts[i + 1] === '_{' || (tail.test(texts[i + 1] ?? '') && size(texts.slice(i).join('')) > texts[i].length);
  const write = body => body.map(s => names.get(s) ?? s).map((s, i, texts) => glued(texts, i) ? s + ' ' : s).join('') || 'ε';
  for (const [a, body] of all) { if (!sides.has(a)) sides.set(a, []); sides.get(a).push(write(body)); }
  const bar = terminals(g).includes('|'); /* as a letter it cannot separate too */
  return [...sides].map(([a, list]) => `${names.get(a)} → ${list.join(bar ? `\n${names.get(a)} → ` : ' | ')}`).join('\n');
}

/* ---------- Numbers instead of symbols ---------- */

/* What the algorithms below work on. First come the letters, then the variables, then the ends of long right sides, so that
   nothing has more than two parts: S → aSb is S → a·[Sb] and [Sb] → S·b.
     ways[x]    what x can become: { rule, parts }, rule -1 for the end of a right side. Without those that can never finish
     least[x]   the length of its shortest word, Infinity if it has none
     first      where the variables start
     names[x]   of the letters and the variables */
function number(g, letters) {
  const v = isVariable(g), ids = new Map(), ends = new Map(), names = [...letters], ways = letters.map(() => []), first = letters.length;
  const id = s => { if (!ids.has(s)) { ids.set(s, names.length); names.push(s); ways.push([]); } return ids.get(s); };
  const start = id(g.start), foreign = id('');
  const bodies = (g.rules ?? []).map(r => whole(r) && [id(r[0]), r[1].flatMap(s => v(s) ? id(s) : Array.from(s, c => { const i = letters.indexOf(c); return i < 0 ? foreign : i; }))]);
  const end = (list, from) => {
    if (from === list.length - 1) return list[from];
    const what = list.slice(from).join();
    if (!ends.has(what)) { const x = ways.push([]) - 1; ends.set(what, x); ways[x].push({ rule: -1, parts: [list[from], end(list, from + 1)] }); }
    return ends.get(what);
  };
  const seen = new Set();
  bodies.forEach((made, rule) => {
    if (!made) return;
    const [x, list] = made, parts = list.length > 1 ? [list[0], end(list, 1)] : list, what = x + ':' + parts.join();
    if (!seen.has(what)) { seen.add(what); ways[x].push({ rule, parts }); }
  });
  const least = ways.map((_, x) => x < first ? 1 : Infinity);
  for (let more = true; more;) {
    more = false;
    for (let x = ways.length - 1; x >= first; x--) for (const { parts } of ways[x]) {
      let sum = 0;
      for (const y of parts) sum += least[y];
      if (sum < least[x]) { least[x] = sum; more = true; }
    }
  }
  return { first, start, names, least, ways: ways.map(list => list.filter(w => w.parts.every(y => least[y] < Infinity))) };
}

/* ---------- One word ---------- */

/* When to give up: numbers to keep for one word (16 MB), ways to split its parts, symbols in all the forms of a derivation. */
const MOST = 1 << 22, STEPS = 1 << 16, FORMS = 1 << 20;

/* Where symbols lead. leads(x, p, q): does some word of x go from place p to place q? The places are the states of a machine, or the
   gaps between the letters of one word. steps: [from, letter, to]. A row of bits for each x and p says all the q at once.
   undefined when that is more than `limit` numbers to keep or twice as many to join. */
function reach({ first, ways, least }, places, steps, limit = Infinity) {
  const wide = (places + 31) >> 5;
  if (ways.length * places * wide > limit) return undefined;
  let left = 2 * limit / wide;
  const rows = new Int32Array(ways.length * places * wide), row = (x, p) => (x * places + p) * wide;
  let back = false;
  for (const [p, c, q] of steps) { rows[row(c, p) + (q >> 5)] |= 1 << q; back ||= q <= p; }
  least.forEach((l, x) => { if (!l) for (let p = 0; p < places; p++) rows[row(x, p) + (p >> 5)] |= 1 << p; });
  const add = (to, from) => {
    let grew = false;
    for (let k = 0; k < wide; k++) { const all = rows[to + k] | rows[from + k]; if (all !== rows[to + k]) { rows[to + k] = all; grew = true; } }
    return grew;
  };
  /* From the last place to the first, and each until nothing is new. In a word that is all. A machine can also go back. */
  for (let more = true; more;) {
    more = false;
    for (let p = places - 1; p >= 0; p--) for (let again = true; again; more ||= again) {
      if (left < 0) return undefined;
      again = false;
      for (let x = ways.length - 1; x >= first; x--) for (const { parts: [a, b] } of ways[x]) {
        if (a === undefined) continue;
        const to = row(x, p), from = row(a, p);
        if (b === undefined) { if (add(to, from)) again = true; continue; }
        for (let k = 0; k < wide; k++) for (let bits = rows[from + k]; bits; bits &= bits - 1, left--)
          if (add(to, row(b, 32 * k + 31 - Math.clz32(bits & -bits)))) again = true;
      }
    }
    if (!back) break;
  }
  return Object.assign((x, p, q) => (rows[row(x, p) + (q >> 5)] >> q & 1) === 1, { rows, row, wide });
}

/* A word laid out for `reach`: the places are the gaps between its letters. null when it is not in the language, undefined when it
   is too long to say. */
function lay(g, word, limit) {
  const read = [...word], letters = [...new Set(read)], long = read.length;
  if (!letters.every(c => ready(g).some(([, body]) => body.some(s => s.includes(c))))) return null;
  const n = number(g, letters);
  if (n.least[n.start] > long) return null;
  const leads = reach(n, long + 1, read.map((c, i) => [i, letters.indexOf(c), i + 1]), limit);
  return leads && (leads(n.start, 0, long) ? { ...n, leads, long } : null);
}

export function accepts(g, word, { limit = MOST } = {}) {
  const found = lay(g, word, limit);
  return found === undefined ? null : !!found;
}

/* Every syntax tree of a word at once. A spot is a symbol x that becomes the letters from i to j, with all the ways it can: { rule,
   parts: spots }. Its price is the fewest rules it needs, and `best` the first way that costs that. null and undefined as above. */
function forest(g, word, limit) {
  const found = lay(g, word, MOST);
  if (!found) return found;
  const { first, start, names, least, ways, leads, long } = found, side = long + 1, spots = new Map(), all = [];
  const letters = names.slice(0, first).map((_, x) => ({ x, price: 0 }));
  const spot = (x, i, j) => {
    if (x < first) return letters[x];
    const id = (x * side + i) * side + j;
    let s = spots.get(id);
    if (!s) { s = { x, i, j, price: Infinity, ways: [], best: null }; spots.set(id, s); all.push(s); }
    return s;
  };
  const top = spot(start, 0, long);
  for (const { x, i, j, ways: mine } of all) for (const { rule, parts: [a, b] } of ways[x]) { /* it grows while we walk it */
    if (limit-- <= 0) return undefined;
    if (a === undefined) { if (i === j) mine.push({ rule, parts: [] }); continue; }
    if (b === undefined) { if (leads(a, i, j)) mine.push({ rule, parts: [spot(a, i, j)] }); continue; }
    const from = Math.max(i + least[a], b < first ? j - 1 : i), to = Math.min(j - least[b], a < first ? i + 1 : j);
    limit -= Math.max(0, to - from);
    for (let k = from; k <= to; k++) if (leads(a, i, k) && leads(b, k, j)) mine.push({ rule, parts: [spot(a, i, k), spot(b, k, j)] });
  }

  /* The shorter first. Those with the same letters may need each other, so they go round until nothing gets cheaper. */
  const cost = ({ rule, parts }) => parts.reduce((sum, s) => sum + s.price, rule < 0 ? 0 : 1);
  all.sort((s, t) => s.j - s.i - t.j + t.i || s.i - t.i || t.x - s.x);
  for (let from = 0, to = 0; from < all.length; from = to) {
    while (to < all.length && all[to].i === all[from].i && all[to].j === all[from].j) to++;
    for (let more = true; more;) {
      more = false;
      for (let n = from; n < to; n++) for (const way of all[n].ways) if (cost(way) < all[n].price) { all[n].price = cost(way); all[n].best = way; more = true; }
    }
    for (let n = from; n < to; n++) all[n].best = all[n].ways.find(way => cost(way) === all[n].price);
  }

  /* The cheapest tree, but with `way` at `at` the first time it gets there. `met` collects the spots it goes through. */
  const build = ({ at, way } = {}, met = []) => {
    const root = { symbol: names[start] }, todo = [[root, top]];
    const node = s => { const n = { symbol: names[s.x] }; if (s.x >= first) todo.push([n, s]); return n; };
    const pick = s => { met.push(s); if (s !== at) return s.best; at = null; return way; };
    for (const [n, s] of todo) {
      let { rule, parts: [a, b] } = pick(s);
      Object.assign(n, { rule, children: [a ? node(a) : { symbol: '' }] });
      for (; b?.x >= names.length; n.children.push(node(a))) [a, b] = pick(b).parts;
      if (b) n.children.push(node(b));
    }
    return root;
  };
  return { build, cost };
}

export function tree(g, word, { limit = STEPS } = {}) {
  const trees = forest(g, word, limit);
  return trees && trees.build();
}

export function twoTrees(g, word, { limit = STEPS } = {}) {
  const trees = forest(g, word, limit), met = [], one = trees?.build({}, met);
  if (!trees) return trees;
  let other = null, more = Infinity;
  /* Any second tree first differs from this one in one of its choices. */
  for (const at of met) for (const way of at.ways) if (way !== at.best && trees.cost(way) - at.price < more) { more = trees.cost(way) - at.price; other = { at, way }; }
  return other && [one, trees.build(other)];
}

export function derivation(g, word, { limit = STEPS } = {}) {
  const top = tree(g, word, { limit }), out = [];
  if (!top) return top;
  for (let form = [top], size = 0; (size += form.length) <= FORMS;) {
    const at = form.findIndex(n => n.children);
    out.push({ form: form.map(n => n.symbol), rule: at < 0 ? null : form[at].rule, at: at < 0 ? null : at });
    if (at < 0) return out;
    form = [...form.slice(0, at), ...form[at].children.filter(n => n.symbol), ...form.slice(at + 1)];
  }
}

export function step(g, form, at, rule) {
  const r = g.rules?.[rule], [a, body] = whole(r) ? r : [];
  return a !== undefined && form[at] === a ? [...form.slice(0, at), ...body, ...form.slice(at + 1)] : null;
}

/* ---------- All words of a length at once ---------- */

/* Sets of words of the same length, as shared tries. A set is a number: 0 is empty, 1 is { ε }, and any other x has the words of
   rest[x] and, before them in order, the letter sym[x] followed by a word of kid[x]. Equal sets have equal numbers, so {a, b}¹⁴ with its
   16384 words is just 28 nodes, and to compare two languages is to compare two numbers. Throws TIRED after `limit` steps.
   full[x]: x has every word that starts with sym[x] or a later one of the `many` letters. Nothing from there on can be new. */
const TIRED = Symbol('limit'), LONGEST = 255;
function shelf(limit, many) {
  const sym = [0, 0], kid = [0, 0], rest = [0, 0], next = [0, 0], full = [false, true];
  let bits = 10, heads = new Int32Array(1 << bits), memo = new Int32Array(4 << bits), left = limit;
  const hash = (a, b, c) => (Math.imul(a, 0x9E3779B1) ^ Math.imul(b, 0x85EBCA77) ^ Math.imul(c, 0xC2B2AE3D)) >>> 32 - bits;
  const node = (s, k, r) => {
    if (!k) return r;
    for (let i = heads[hash(s, k, r)]; i; i = next[i]) if (kid[i] === k && rest[i] === r && sym[i] === s) return i;
    const x = sym.length;
    sym.push(s); kid.push(k); rest.push(r); next.push(0);
    full.push(full[k] && sym[k] === 0 && (s === many - 1 ? !r : full[r] && sym[r] === s + 1));
    const grow = x >> bits;
    if (grow) { bits += 2; heads = new Int32Array(1 << bits); memo = new Int32Array(4 << bits); }
    for (let i = grow ? 2 : x; i <= x; i++) { const h = hash(sym[i], kid[i], rest[i]); next[i] = heads[h]; heads[h] = i; }
    return x;
  };
  /* z and every word of x followed by every word of y. add(z, 1, y) is z ∪ y. The memo forgets: a new result takes the place of an old one. */
  const add = (z, x, y) => {
    if (!x || !y) return z;
    if (x === 1) {
      if (!z || z === y) return y;
      if (z < y) { const t = z; z = y; y = t; }
      if (full[y] && sym[y] <= sym[z]) return y;
    }
    if (full[z] && sym[z] <= sym[x === 1 ? y : x]) return z;
    const m = 4 * hash(z, x, y);
    if (memo[m] === z && memo[m + 1] === x && memo[m + 2] === y) return memo[m + 3];
    if (!left--) throw TIRED;
    const one = x === 1, w = one ? y : x, a = z ? sym[z] : Infinity, b = sym[w], k = kid[w], r = rest[w];
    const set = a < b ? node(a, kid[z], add(rest[z], x, y))
      : one ? node(b, add(a === b ? kid[z] : 0, 1, k), add(a === b ? rest[z] : z, 1, r))
      : node(b, add(a === b ? kid[z] : 0, k, y), add(a === b ? rest[z] : z, r, y));
    const to = 4 * hash(z, x, y);
    memo[to] = z; memo[to + 1] = x; memo[to + 2] = y; memo[to + 3] = set;
    return set;
  };
  return { sym, kid, rest, node, add };
}

/* n → the words of length n of a grammar, as a set on the shelf. Shorter ones are worked out as they are needed. */
function lengths(g, letters, box, max) {
  const { first, start, ways, least } = number(g, letters), wide = Math.max(0, Math.floor(Math.min(max, LONGEST)) || 0) + 1;
  const all = new Int32Array(ways.length * wide).fill(-1), own = new Int32Array(ways.length * wide).fill(-1);
  /* The symbols that x can turn into while everything around them becomes ε, itself too. They share its words of every length ≥ 1. */
  const same = ways.map((_, x) => {
    const list = new Set([x]);
    for (const y of list) for (const { parts: [a, b] } of ways[y]) {
      if (a !== undefined && (b === undefined || !least[b])) list.add(a);
      if (b !== undefined && !least[a]) list.add(b);
    }
    return [...list];
  });
  /* Words of y made of two parts that are both not ε. */
  const joined = (y, n) => {
    const at = y * wide + n;
    if (own[at] >= 0) return own[at];
    let set = y < first && n === 1 ? box.node(y, 1, 0) : 0;
    for (const { parts: [a, b] } of ways[y]) if (b !== undefined) {
      const low = Math.max(1, least[a], b < first ? n - 1 : 0);
      for (let i = a < first ? 1 : n - Math.max(1, least[b]); i >= low; i--) {
        const x = of(a, i);
        if (x) set = box.add(set, x, of(b, n - i));
      }
    }
    return own[at] = set;
  };
  const of = (x, n) => {
    if (n < least[x]) return 0;
    if (!n) return 1;
    const at = x * wide + n;
    if (all[at] < 0) all[at] = same[x].reduce((set, y) => box.add(set, 1, joined(y, n)), 0);
    return all[at];
  };
  return n => of(start, n);
}

export function words(g, max, { limit = 1 << 15, alphabet } = {}) {
  const letters = chosen([...alphabet ?? [], ...terminals(g)]), box = shelf(Infinity, letters.length), of = lengths(g, letters, box, max), out = [];
  const list = (x, word) => {
    for (; x > 1 && out.length < limit; x = box.rest[x]) list(box.kid[x], word + letters[box.sym[x]]);
    if (x === 1 && out.length < limit) out.push(word);
  };
  for (let n = 0; n <= Math.min(max, LONGEST) && out.length < limit; n++) list(of(n), '');
  return out;
}

/* To compare with a machine that reads A, its A becomes a character that nobody uses. */
const hide = c => capital(c) ? String.fromCodePoint(0xF0000 + c.codePointAt(0)) : c;
const disguise = m => ({ ...m, alphabet: m.alphabet.map(hide), moves: legal(m).map(([p, label, q]) => [p, Array.from(label, hide).join(''), q]) });

export function differ(g, other, max = 8, { limit = 1 << 16, alphabet } = {}) {
  const has = typeof other === 'function' ? other : other.has, h = has ? null : other.moves ? fromDFA(disguise(other)) : other;
  const theirs = chosen(alphabet ?? other.alphabet ?? (h ? [] : terminals(g))), letters = chosen([...theirs, ...inOrder([...terminals(g), ...other.moves ? other.alphabet : h ? terminals(h) : []])]);
  const box = shelf(limit, letters.length), { sym, kid, rest } = box, mine = lengths(g, letters, box, max), yours = h && lengths(h, other.moves ? letters.map(hide) : letters, box, max);

  /* The first word that only one of two different sets has. */
  const first = (x, y, word) => {
    if (x < 2 && y < 2) return { word, a: x === 1, b: y === 1 };
    const a = x ? sym[x] : Infinity, b = y ? sym[y] : Infinity, c = Math.min(a, b), k = a === c ? kid[x] : 0, l = b === c ? kid[y] : 0;
    return k === l ? first(rest[x], rest[y], word) : first(k, l, word + letters[c]);
  };
  /* The same against a function, with `left` letters still to come. A word with a letter that is not theirs is not in their language. */
  const ask = (x, word, left, foreign) => {
    if (foreign && !x) return null;
    if (!left) { const b = !foreign && !!has(word); return b === (x === 1) ? null : { word, a: !b, b }; }
    for (let c = 0; c < letters.length; c++) {
      const mine = x > 1 && sym[x] === c, found = ask(mine ? kid[x] : 0, word + letters[c], left - 1, foreign || c >= theirs.length);
      if (found) return found;
      if (mine) x = rest[x];
    }
    return null;
  };
  for (let n = 0, asked = 0; n <= max; n++) {
    try {
      if (n > LONGEST) throw TIRED;
      if (!h && (asked += theirs.length ** n) > limit) throw TIRED;
      const x = mine(n), y = h ? yours(n) : 0, found = !h ? ask(x, '', n, false) : x === y ? null : first(x, y, '');
      if (found) return found;
    } catch (e) {
      if (e !== TIRED) throw e;
      return { word: null, a: null, b: null, upTo: n - 1 };
    }
  }
  return null;
}

/* ---------- Questions about the language ---------- */

const group = pairs => { const map = new Map(); for (const [a, b] of pairs) if (!map.get(a)?.push(b)) map.set(a, [b]); return map; };

/** The rules that take part in some derivation of a word. Each loop walks a set that grows on the way. */
function useful(g) {
  const v = isVariable(g), all = ready(g), needs = all.map(([, body]) => body.filter(v)), left = needs.map(list => list.length);
  const waits = group(needs.flatMap((list, i) => list.map(s => [s, i]))), ends = new Set(all.filter((_, i) => !left[i]).map(([a]) => a));
  for (const a of ends) for (const i of waits.get(a) ?? []) if (!--left[i]) ends.add(all[i][0]);
  const next = group(all.flatMap(([a], i) => left[i] ? [] : needs[i].map(s => [a, s]))), met = new Set(ends.has(g.start) ? [g.start] : []);
  for (const a of met) for (const s of next.get(a) ?? []) met.add(s);
  return { met, next, rules: all.filter(([a], i) => !left[i] && met.has(a)) };
}

export const useless = g => { const { met } = useful(g); return variables(g).filter(a => !met.has(a)); };

export const isEmpty = g => !useful(g).met.size;

export function isFinite(g) {
  const v = isVariable(g), { met, next, rules } = useful(g), back = group(rules.flatMap(([a, body]) => body.filter(v).map(s => [s, a])));
  const solid = new Set(rules.filter(([, body]) => body.some(s => s && !v(s))).map(([a]) => a)); /* those with a word that is not ε */
  for (const s of solid) for (const a of back.get(s) ?? []) solid.add(a);
  /* Variables that can turn into each other get the same circle: in the order they finish, and then backwards. */
  const order = [], seen = new Set(), circle = new Map();
  for (const top of met) for (const path = seen.has(top) ? [] : [[top, 0]]; path.length;) {
    const last = path.at(-1), s = next.get(last[0])?.[last[1]++];
    seen.add(last[0]);
    if (s === undefined) order.push(path.pop()[0]); else if (!seen.has(s)) path.push([s, 0]);
  }
  for (const top of order.reverse()) if (!circle.has(top)) {
    circle.set(top, top);
    for (const list = [top]; list.length;) for (const a of back.get(list.pop()) ?? []) if (!circle.has(a)) { circle.set(a, top); list.push(a); }
  }
  /* Infinite when a variable can come back with something around it. */
  const weighs = s => v(s) ? solid.has(s) : s !== '';
  return !rules.some(([a, body]) => body.some((s, i) => v(s) && circle.get(s) === circle.get(a) && body.some((t, j) => j !== i && weighs(t))));
}

/* ---------- Regular grammars ---------- */

export function isRegularGrammar(g) {
  const v = isVariable(g);
  return ready(g).every(([, body]) => body.every((s, i) => !v(s) || i === body.length - 1));
}

export function toNFA(g) {
  if (!isRegularGrammar(g)) return null;
  const v = isVariable(g), states = variables(g), finals = new Set(), moves = [];
  let f = 'f';
  while (states.includes(f)) f += '′';
  for (const [a, body] of ready(g)) {
    const goes = body.length > 0 && v(body.at(-1)), label = (goes ? body.slice(0, -1) : body).join('');
    if (goes || label) moves.push([a, label, goes ? body.at(-1) : f]);
    if (!goes) finals.add(label ? f : a);
  }
  if (finals.has(f)) states.push(f);
  return { alphabet: terminals(g), states, start: g.start, finals: [...finals], moves };
}

/** The moves of a half-built machine that have both ends and read letters of its alphabet. */
function legal(m) {
  const states = new Set(m.states), letters = new Set(m.alphabet);
  return m.moves.filter(([from, label, to]) => states.has(from) && states.has(to) && typeof label === 'string' && [...label].every(c => letters.has(c)));
}

export function fromDFA(m) {
  const states = [...new Set([m.start, ...m.states])].filter(q => m.states.includes(q)), names = new Map(), moves = legal(m);
  for (const q of states) {
    const big = String(q)[0]?.toUpperCase() + String(q).slice(1);
    NAME.lastIndex = 0;
    /* S is for the start only, or else whoever reads the grammar starts from the wrong place. */
    let name = NAME.exec(big)?.[0] === big && (big !== 'S' || q === m.start) ? big : `Q_{${String(q).replace(/[{}\n]/g, '')}}`;
    while ([...names.values()].some(other => key(other) === key(name))) name += '′';
    names.set(q, name);
  }
  return moves.some(([, label]) => [...label].some(capital)) ? null : {
    start: names.get(m.start) ?? 'S',
    rules: states.flatMap(p => [
      ...moves.filter(([from]) => from === p).map(([, label, to]) => [names.get(p), [...label, names.get(to)]]),
      ...m.finals.includes(p) ? [[names.get(p), []]] : []
    ])
  };
}

/* ---------- Making another grammar ---------- */

/* A machine without ε moves and long labels: places (its states, and new ones in the middle of long labels), steps [from, letter, to],
   and the places where a word may end. */
function walkable(m) {
  const places = [...new Set(m.states)], direct = [], skips = [];
  const place = s => { const i = places.indexOf(s); return i < 0 ? places.push(s) - 1 : i; };
  for (const [from, label, to] of legal(m)) {
    const read = [...label], after = i => place(!i ? from : i === read.length ? to : `${from}·${read.slice(0, i).join('')}`);
    if (!read.length) skips.push([place(from), place(to)]);
    read.forEach((c, i) => direct.push([after(i), c, after(i + 1)]));
  }
  const near = places.map((_, p) => { const all = new Set([p]); for (const q of all) for (const [a, b] of skips) if (a === q) all.add(b); return all; });
  return {
    places, start: places.indexOf(m.start),
    steps: near.flatMap((all, p) => direct.filter(([a]) => all.has(a)).map(([, c, q]) => [p, c, q])),
    ends: places.flatMap((_, p) => [...near[p]].some(q => m.finals.includes(places[q])) ? [p] : [])
  };
}

export function intersect(g, m, { limit = 1 << 15 } = {}) {
  const { places, start, steps, ends } = walkable(m), letters = [...new Set(steps.map(s => s[1]))], n = number(g, letters), { first, ways, names } = n, k = places.length;
  const leads = reach(n, k, steps.map(([p, c, q]) => [p, letters.indexOf(c), q]), MOST);
  if (!leads) return undefined;
  /* What the names are made of. No two parts look the same to parse, so whole names can only do when a state has a comma. */
  const heads = names.slice(first).map(String), taken = new Set(), marks = [];
  for (let i = 1; heads.length < ways.length - first; i++) if (!heads.includes(`H_${i}`)) heads.push(`H_${i}`);
  const fit = [...apart(heads).values()], keys = fit.map(key), sorts = [];
  for (const s of places) {
    let mark = String(s).replace(/[{}\n]/g, c => c === '{' ? '(' : c === '}' ? ')' : ' ');
    while (taken.has(key('Q' + mark))) mark += '′';
    taken.add(key('Q' + mark)); marks.push(mark); sorts.push(key('Q' + mark));
  }
  const comma = marks.some(s => s.includes(',')), signs = ways.map(() => []), queue = [], rules = [];
  /* The variable for the words of x that go from p to q. The first time it is met, its rules are put in the queue. */
  const sign = (x, p, q) => {
    if (x < first) return letters[x];
    const id = p * k + q;
    if (signs[x][id]) return signs[x][id];
    let name = `${fit[x - first]}_{${marks[p]},${marks[q]}}`;
    if (comma) { let all = `${keys[x - first]}_{${sorts[p]},${sorts[q]}}`; while (taken.has(all)) { all += '′'; name += '′'; } taken.add(all); }
    queue.push([x, p, q, name]);
    return signs[x][id] = name;
  };
  /* How many variables a part has. With more than two in a right side the combinations explode, so its end gets rules of its own. */
  const size = ways.map((_, x) => x < first ? 0 : 1);
  for (let x = ways.length - 1; x >= names.length; x--) size[x] = ways[x].reduce((_, { parts: [a, b] }) => size[a] + size[b], 0);
  const { rows, row, wide } = leads;
  const paths = ([a, b], p, q) => {
    if (a === undefined) return p === q ? [[]] : [];
    if (b === undefined) return leads(a, p, q) ? [[sign(a, p, q)]] : [];
    const out = [], inside = b >= names.length && size[a] + size[b] < 3 && ways[b][0].parts;
    for (let i = 0; i < wide; i++) for (let bits = rows[row(a, p) + i]; bits; bits &= bits - 1) {
      const e = 32 * i + 31 - Math.clz32(bits & -bits);
      if (!leads(b, e, q)) continue;
      const one = sign(a, p, e);
      if (inside) for (const more of paths(inside, e, q)) out.push([one, ...more]); else out.push([one, sign(b, e, q)]);
    }
    return out;
  };
  if (start >= 0) for (const q of ends) if (leads(n.start, start, q)) rules.push(['S', [sign(n.start, start, q)]]);
  for (const [x, p, q, name] of queue) for (const { parts } of ways[x]) {
    for (const body of paths(parts, p, q)) rules.push([name, body]);
    if (rules.length > limit) return undefined;
  }
  return { start: 'S', rules };
}

/** A new start S with these rules, given the old starts, over the rules of all the grammars, with their variables renamed apart. */
function join(list, bodies) {
  const grammars = list.map(g => ({ start: g.start ?? 'S', rules: ready(g) })), all = grammars.map(variables), taken = new Set(['S', ...all.flat(), ...grammars.flatMap(terminals)].map(key)), rules = [];
  const starts = grammars.map((g, i) => {
    /* A small start without rules is a variable in g, but would be a letter under a new start. */
    const names = new Map(all[i].map(a => {
      const small = !capital(a) && !g.rules.some(([b]) => b === a);
      if (!small && key(a) !== 'S' && !grammars.some((h, j) => j !== i && [...all[j], ...terminals(h)].some(s => key(s) === key(a)))) return [a, a];
      let k = i + 1, name;
      while (taken.has(key(name = `${small ? 'S' : a.replace(/_?\d+$/, '')}_${k}`))) k = Math.max(k, grammars.length) + 1;
      taken.add(key(name));
      return [a, name];
    }));
    for (const [a, body] of g.rules) rules.push([names.get(a), body.map(s => names.get(s) ?? s)]);
    return names.get(g.start);
  });
  return { start: 'S', rules: [...bodies(...starts).map(body => ['S', body]), ...rules] };
}

export const union = (a, b) => join([a, b], (s, t) => [[s], [t]]);
export const concat = (a, b) => join([a, b], (s, t) => [[s, t]]);
export const star = g => join([g], s => [[s, 'S'], []]);
