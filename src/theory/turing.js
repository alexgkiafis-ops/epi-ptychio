/* Turing machines, as in slides 7 and 8. A machine is plain data:

     { symbols: ['a', 'b'], states: ['q0', 'q1', 'h'], start: 'q0', halts: ['h'], moves: [['q0', 'a', 'q1', '→'], …] }

   The move [q, a, p, b] is the course's δ(q, a) = (p, b): either the head moves, when b is → or ←, or it writes the symbol b. Never
   both. ▷ (left end) and ⊔ (blank) always exist and need not be in symbols. On ▷ the only legal act is →, and nobody writes ▷. A
   symbol is one character, also one that JS keeps in two places, like 🐦, but never → or ←. An emoji put together from many
   characters (a flag, 🕊 with its invisible mark) cannot be a symbol. A configuration is { state, tape: '▷⊔ab', head: 1 }. head
   counts symbols, so what it reads is [...tape][head], and as in the slides the tape never ends in blanks after the head.
   Half-built machines are welcome everywhere: an illegal move, or one with null where something is not chosen yet, is never taken,
   and of two moves for the same state and symbol only the first is.

   problems(m)        what keeps it from being a legal machine, [] when nothing does: [{ kind, move?, state?, symbol?, message }].
                      move is an index in m.moves. kind: 'no-start' | 'unknown-state' | 'unknown-symbol' (without move when it is
                      in m.symbols but cannot be a symbol, like → or ab) | 'edge' (on ▷ it does not go right) | 'writes-edge' |
                      'from-halt' | 'double' | 'missing' (δ says nothing for a state and symbol, ▷ too: in the slides it is a
                      total function. But a machine can work without the moves it never meets, so show these as hints and not as
                      errors. They are last in the list)
   begin(m, word)     the start of the slides: (s, ▷⊔w) with the head on that ⊔
   step(m, c)         the next configuration, or null when it has halted or has no move
   run(m, word, { limit = 20000, trace = false })   { end, state, tape, head, steps, trace? }. end: 'halted' | 'stuck' (no move) |
                      'loop' (it certainly never halts: it repeats itself, or repeats itself further and further to the right, or
                      ran to the limit and no way leads from its state to a halt) | 'limit' (nobody knows). trace is every
                      configuration from the first, at most 1001 of them
   answer(m, word, { limit })   'yes' | 'no' | 'loop' | null. States yes, y or ναι and no, n or όχι answer, also in capitals and
                      without accents. A machine without a no says 'yes' wherever it halts, which is what «ημιαποφασίζει» asks.
                      null: stuck, not known, or it halted in h although it has a no
   output(c)          the word on the tape, without the blanks around it. Blanks inside stay
   isOutput(c)        whether it stands as the course wants a result: ▷⊔u, the head on that ⊔ and no blank inside u
   show(c)            '(q0, ▷⊔̲ab)', the symbol under the head underlined
   build(text, symbols = ['a', 'b'])   the machine of a diagram of simple machines. Letters that the text names are added to symbols.
                      Greek ones that look Latin become Latin, unless they are in symbols: R —α→ asks for a. Ρ and Λ are on the
                      keys of R and L and mean those. But Ρ is P when there is a P in symbols or in the text. Invisible characters,
                      which pasted text often has, are skipped

   The text of a diagram
     R L a ⊔          go right, go left, write a, write ⊔. One after the other: Ra⊔L
     R_⊔ L_⊔ R_a      go at least one square, until that symbol. R_⊔̄ or R_≠⊔: until any other. R_{a,b} or R_a,b: until one of
                      them, R_≠a,b: until none of them. Without { } no space after the comma, and R or L there needs { }
     R^2 R² R_⊔²      twice. R¹² is R^12, and R^5^5 is (R^5)^5
     yes no           stop there and answer. Also Yes and NO, as a phone writes them
     A → B            B after A. Also -> => −→ ⟶ ⇒ and the like, and any dash will do for the — of the next ones. Other arrows,
                      like ← or ↓, are an error and never a letter, unless they are in symbols
     A —a→ B          only if the head is on a. Also -a->, with many symbols a,b, and with all but some: ≠⊔  ≠a,b  ⊔̄
     A —∀a∈Σ→ B       whatever the head is on, so the same as A → B. Also with only ∀ or Σ on it
     A —x≠⊔→ B        only if it is not on ⊔, and x is that symbol from there on: xRx writes it twice. A name in use hides the
                      letter of that name, as in the book, where it is always a. When x is used and the symbol is ▷, the arrow
                      is not taken
     loop: R  …  @loop   a name for a machine, and an arrow to or from it. A line for every chain. The first machine is the start,
                      or the one with > in front, and only one can have it. A name has letters, digits, _ and ′,
                      and M_1, M₁, M_{1} and M1 are one name.
                      The name without @ is an error, unless it makes sense as a machine: Ra may be the name of Ra, when a is in
                      symbols or on an arrow
   ∀ ∈ Σ ε and raised or lowered digits are signs and not letters, unless they are in symbols.
   When no arrow fits, it halts in h. So the copying machine C is
     L_⊔ → loop: R —x≠⊔→ ⊔R_⊔²xL_⊔²x → @loop
     @loop —⊔→ R_⊔
   A second arrow from the same machine needs its name: s: R —a→ yes and then @s —b→ no. The lines R —a→ yes and R —b→ no are two
   machines, and nothing can ever lead to the second, which is an error. A chain with a name may still wait for its arrow: until
   it gets one it is left out.
   Mind where the head stops when it ends on ▷. Looking at what is there takes a state, and out of a state on ▷ δ only goes →. So L
   ends on ▷, but L_≠b, or L —b→ R when the arrow does not fit, ends one square to the right of it. The tape is the same.
   As in slide 12 of 7, every simple machine that starts on ▷ just goes right, and L_⊔ with no blank on its left never ends.
   Throws { name: 'BuildError', at: place in the text, kind, message: in Greek, for the player }
     empty   no machine            piece       a character with no meaning     arrow   a machine is missing at one end of it
     name    unknown, twice, no @, @ or : in the wrong place, or a character that a name cannot have
     alone   a chain without a name that is not the start, or something after yes or no: it would never be done
     start   > in front of two machines            condition   nothing readable on the arrow     power   not a number from 1 to 20
     double  two arrows for the same symbol        value   x is used where it has none           big     more than 500 states */

const EDGE = '▷', BLANK = '⊔', RIGHT = '→', LEFT = '←', TRACE = 1000, BIG = 500, TOO_BIG = `Αυτή η μηχανή θέλει πάνω από ${BIG} καταστάσεις.`;

/* ---------- One machine ---------- */

const legal = s => typeof s === 'string' && [...s].length === 1 && s !== RIGHT && s !== LEFT;

const tapeSymbols = m => new Set([EDGE, BLANK, ...m.symbols.filter(legal)]);

/* What is wrong with a move by itself, as [kind, message, where], or null. */
function fault(m, symbols, [from, read, to, act]) {
  for (const [state, does, where] of [[from, 'ξεκινά από', 'από πού ξεκινά'], [to, 'πάει σε', 'πού πάει']]) if (!m.states.includes(state)) return ['unknown-state', state == null ? `δεν λέει ${where}.` : `${does} κατάσταση που δεν υπάρχει: «${state}».`, { state }];
  if (m.halts.includes(from)) return ['from-halt', `ξεκινά από την «${from}», αλλά εκεί η μηχανή έχει ήδη σταματήσει.`, { state: from }];
  if (read == null || act == null) return ['unknown-symbol', `δεν λέει τι ${read == null ? 'διαβάζει' : 'κάνει'}.`, {}];
  if (!symbols.has(read)) return ['unknown-symbol', `διαβάζει «${read}», που δεν είναι στο αλφάβητο.`, { symbol: read }];
  if (read === EDGE && act !== RIGHT) return ['edge', 'πρέπει να πάει δεξιά: στο ▷ δεν γίνεται τίποτα άλλο.', { state: from, symbol: read }];
  if (act === EDGE) return ['writes-edge', 'γράφει ▷, που υπάρχει μόνο στην αρχή της ταινίας.', { state: from, symbol: read }];
  if (act !== RIGHT && act !== LEFT && !symbols.has(act)) return ['unknown-symbol', `γράφει «${act}», που δεν είναι στο αλφάβητο.`, { symbol: act }];
  return null;
}

export function problems(m) {
  const symbols = tapeSymbols(m), out = [], seen = new Set(), add = (kind, message, where) => out.push({ kind, ...where, message });
  if (!m.states.includes(m.start)) add('no-start', 'Λείπει η αρχική κατάσταση.');
  for (const state of m.halts) if (!m.states.includes(state)) add('unknown-state', `Η κατάσταση τερματισμού «${state}» δεν υπάρχει.`, { state });
  for (const symbol of new Set(m.symbols)) {
    if (symbol == null || symbol === '') add('unknown-symbol', 'Ένα σύμβολο του αλφαβήτου δεν έχει διαλεχτεί ακόμα.');
    else if (!legal(symbol)) add('unknown-symbol', `Το «${symbol}» δεν μπορεί να είναι σύμβολο: ${symbol === RIGHT || symbol === LEFT ? 'σημαίνει κίνηση της κεφαλής' : 'κάθε τετράγωνο χωράει έναν χαρακτήρα'}.`, { symbol });
  }
  m.moves.forEach((it, move) => {
    const bad = fault(m, symbols, it), [state, symbol] = it, key = state + '\n' + symbol;
    if (bad) add(bad[0], `Η κίνηση ${move + 1} ${bad[1]}`, { move, ...bad[2] });
    if (state != null && symbol != null && seen.has(key) && bad?.[0] !== 'from-halt') add('double', `Στην «${state}» με «${symbol}» υπάρχουν δύο κινήσεις. Μία επιτρέπεται.`, { move, state, symbol });
    seen.add(key);
  });
  for (const state of m.states) if (!m.halts.includes(state)) for (const symbol of symbols) if (!seen.has(state + '\n' + symbol)) add('missing', `Η «${state}» δεν ξέρει τι να κάνει όταν βλέπει «${symbol}».`, { state, symbol });
  return out;
}

/* ---------- Running ---------- */

export const begin = (m, word) => ({ state: m.start, tape: EDGE + BLANK + word.replace(/⊔+$/, ''), head: 1 });

/* The tape up to its last symbol that is not blank, or up to the head. */
const trim = (cells, head) => { let end = cells.length; while (end > head + 1 && cells[end - 1] === BLANK) end--; return cells.slice(0, end).join(''); };

export function step(m, { state, tape, head }) {
  const symbols = tapeSymbols(m), cells = [...tape], read = cells[head] ?? BLANK, move = m.moves.find(it => it[0] === state && it[1] === read && !fault(m, symbols, it));
  if (!move) return null;
  const [, , to, act] = move, at = head + (act === RIGHT) - (act === LEFT);
  while (cells.length <= Math.max(head, at)) cells.push(BLANK);
  if (at === head) cells[head] = act;
  return { state: to, tape: trim(cells, at), head: at };
}

/* δ as rules[state][symbol] = the move. */
function table(m) {
  const symbols = tapeSymbols(m), rules = new Map(m.states.map(q => [q, new Map()]));
  for (const it of m.moves) if (!fault(m, symbols, it) && !rules.get(it[0]).has(it[1])) rules.get(it[0]).set(it[1], it);
  return { rules, size: symbols.size };
}

/* No way from here, whatever is on the tape, to a halt or to a missing move. */
function trapped(m, { rules, size }, state) {
  const seen = new Set([state]);
  for (const q of seen) {
    if (rules.get(q).size < size) return false;
    for (const [, , to] of rules.get(q).values()) seen.add(to);
  }
  return true;
}

export function run(m, word, { limit = 20000, trace = false } = {}) {
  const delta = table(m), { rules } = delta, first = begin(m, word), tape = [...first.tape], list = trace ? [first] : null;
  let { state, head } = first, steps = 0, end = null;
  const now = () => ({ state, tape: trim(tape, head), head });

  /* Two memories of an earlier moment, renewed after 1, 2, 4, 8 … more steps. If everything is again as in `past`, it goes round for
     ever; `apart` counts the squares that differ. `mark` is a moment when the head was on a square with nothing but untouched blanks
     from there on. If it comes to such a square again in the same state, and what it has looked at since then (from `low`) is the
     same around both, it will do the same again further right. */
  let past = null, apart = 0, wait = 1, age = 0, mark = null, low = 0, far = tape.length - 1, marks = 0, next = 1;
  while (!end) {
    if (m.halts.includes(state) && rules.has(state)) { end = 'halted'; break; }
    if (past && !apart && past.state === state && past.head === head) { end = 'loop'; break; }
    if (!past || age === wait) { past = { state, head, tape: tape.slice() }; apart = 0; age = 0; wait *= 2; }
    if (head > far) {
      far = head;
      if (mark && mark.state === state) {
        let same = true;
        for (let i = 1; same && i <= mark.head - low; i++) same = mark.tape[mark.head - i] === tape[head - i];
        if (same) { end = 'loop'; break; }
      }
      if (++marks === next) { mark = { state, head, tape: tape.slice() }; low = head; next *= 2; }
    }
    if (steps >= limit) { end = rules.has(state) && trapped(m, delta, state) ? 'loop' : 'limit'; break; }
    const move = rules.get(state)?.get(tape[head]);
    if (!move) { end = 'stuck'; break; }
    const act = move[3];
    state = move[2];
    if (act === RIGHT) { if (++head === tape.length) tape.push(BLANK); }
    else if (act === LEFT) { if (--head < low) low = head; }
    else {
      const old = past.tape[head] ?? BLANK;
      apart += (act !== old) - (tape[head] !== old);
      tape[head] = act;
    }
    steps++; age++;
    if (list && list.length <= TRACE) list.push(now());
  }
  return { end, ...now(), steps, ...list && { trace: list } };
}

/* What a state says by its name, however it is typed: No, ΝΟ in Greek letters, ΌΧΙ. */
function verdict(state) {
  const name = latin(String(state).normalize('NFD').replace(/\p{M}/gu, ''), []).toLowerCase();
  return /^(no?|ox[iι])$/.test(name) ? 'no' : /^(y(es)?|[nν]a[iι])$/.test(name) ? 'yes' : null;
}

export function answer(m, word, { limit } = {}) {
  const { end, state } = run(m, word, { limit });
  if (end !== 'halted') return end === 'loop' ? 'loop' : null;
  return verdict(state) ?? (m.halts.some(q => verdict(q) === 'no') ? null : 'yes');
}

/* ---------- Reading a configuration ---------- */

export const output = ({ tape }) => tape.replace(/^▷?⊔*|⊔+$/g, '');

export const isOutput = ({ tape, head }) => head === 1 && /^▷⊔[^⊔]*$/.test(trim([...tape], head));

export function show({ state, tape, head }) {
  const cells = [...tape];
  while (cells.length <= head) cells.push(BLANK);
  cells[head] += '\u0332';
  return `(${state}, ${trim(cells, head)})`;
}

/* ---------- Diagrams ---------- */

const NOT = /^[\u0304\u0305]/, LETTER = /[^\s—–\-→←>:@^_=≠!,(){}▷\u0300-\u036f]/u, SIGN = /[∀∈Σ∑εϵ⁰¹²³⁴-⁹₀-₉]/, RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const ARROW = /[—–-]+([^—–\->→]*)[—–-]*(?:→|>)|=+>|→/, ARROWS = /[\u2190-\u21ff\u2794\u2798-\u27af\u27b1-\u27be\u27f0-\u27ff\u2900-\u297f\u2b00-\u2b11\u2b30-\u2b4f\u2b5a-\u2b95\u{1f800}-\u{1f8ff}]/u;

/* What can be seen, and spaces. */
const SEEN = /[^\p{Default_Ignorable_Code_Point}\p{Cf}\0-\x08\x0e-\x1f\x7f-\x9f]+/gu;

/* A name in the text, and the one way of writing it that all the others mean. */
const NAME = "(?:[\\p{L}\\d_₀-₉′'’]|_\\{\\d+\\})+", NAMED = new RegExp(`^@\\s*(${NAME})$`, 'u'), LABEL = new RegExp(`^(${NAME})\\s*:`, 'u'), LABELS = new RegExp(`(?:^|[>→])\\s*(${NAME})\\s*:`, 'gmu');
const plain = name => name.replace(/[₀-₉]/g, d => '₀₁₂₃₄₅₆₇₈₉'.indexOf(d)).replace(/_\{?(\d+)\}?/g, '$1').replace(/['’]/g, '′');

const SECOND = 'Αν θες δεύτερο βέλος από την ίδια μηχανή, δώσε της όνομα: s: R —a→ yes, και στην άλλη γραμμή @s —b→ no.';

/* The character at place i of the text, whole. */
const charAt = (text, i) => i < text.length ? String.fromCodePoint(text.codePointAt(i)) : '';

const isLetter = (c, symbols) => symbols.includes(c) || LETTER.test(c) && !SIGN.test(c) && !ARROWS.test(c);

function fail(at, kind, message) { throw Object.assign(new Error(message), { name: 'BuildError', at, kind }); }

/* One symbol from place i: ⊔, ⊔̄ or ā. */
function symbolAt(text, i) {
  const c = charAt(text, i), whole = c.normalize('NFD'), inside = NOT.test(whole.slice(1)), end = i + c.length, after = NOT.test(text.slice(end));
  return { name: inside ? whole[0] : c, not: inside || after, end: end + after };
}

/* What an arrow, or the _ of R_⊔, asks of the symbol under the head: { not, names, bind }, or null when anything will do. */
function condition(text, at, who, symbols) {
  const body = text.trim();
  if (!symbols.includes(body) && /^(∀(\s*\S\s*∈\s*[Σ∑])?|[Σ∑])$/u.test(body)) return null;
  const [, bind, sign, rest] = body.match(/^(.?)\s*(≠|!=|!)(.*)$/u) ?? [, , , body], names = [];
  let not = !!sign;
  for (const part of rest.split(',').map(t => t.trim())) {
    const s = symbolAt(part, 0);
    if (/[εϵ]/.test(s.name) && !symbols.includes(s.name)) fail(at, 'condition', 'Το ε δεν είναι σύμβολο της ταινίας. Το κενό τετράγωνο γράφεται ⊔.');
    if (!part || s.end < part.length || s.name !== EDGE && !isLetter(s.name, symbols)) fail(at, 'condition', `${body ? `Δεν καταλαβαίνω τι ζητάει ${who}: «${body}».` : `Λείπει τι ζητάει ${who}.`} Γράψε σύμβολα, όπως a,b ή ≠⊔.`);
    if (s.not) { if (sign || rest.includes(',')) fail(at, 'condition', `Η παύλα πάνω από σύμβολο μπαίνει μόνη της: «${body}».`); not = true; }
    names.push(s.name);
  }
  if (bind && (!isLetter(bind, symbols) || bind === BLANK)) fail(at, 'condition', `Το «${bind}» δεν μπορεί να είναι όνομα για σύμβολο.`);
  return { not, names, bind: bind || null };
}

/* Ra⊔L_⊔² → [{ go, until?, at } | { write, at } | { halt, at }, …] */
function pieces(text, from, symbols) {
  const list = [];
  for (let i = 0; i < text.length;) {
    const at = from + i, c = charAt(text, i), word = text.slice(i).match(/^([Yy][Ee][Ss]|[Nn][Oo])(?![a-z])/)?.[0];
    if (/\s/.test(c)) { i++; continue; }
    if (word) { list.push({ halt: word.toLowerCase(), at }); i += word.length; continue; }
    if (!isLetter(c, symbols)) fail(at, 'piece', /[εϵ]/.test(c) ? 'Το ε δεν γράφεται στην ταινία. Το κενό τετράγωνο είναι ⊔.' : c === EDGE ? 'Το ▷ δεν γράφεται πουθενά, υπάρχει μόνο στην αρχή της ταινίας.' : /[_₀-₉]/.test(c) ? `Το ${c} δεν σημαίνει κάτι εδώ. Μια μηχανή με όνομα γράφεται με @, όπως @M_1, και το _ μπαίνει μόνο μετά από R ή L, όπως R_⊔.` : c === '—' || c === '–' || c === '-' ? 'Εδώ αρχίζει ένα βέλος που δεν έχει μύτη. Γράψε R → L ή R —a→ L.' : ARROWS.test(c) ? `Το «${c}» δεν είναι βέλος που ξέρω. Από τη μια μηχανή στην άλλη πάει το →, και η κεφαλή πάει αριστερά με L.` : `Δεν ξέρω μηχανή «${c}». Γράψε R, L ή ένα σύμβολο.`);
    if (symbolAt(text, i).not) fail(at, 'piece', `Η παύλα πάνω από το «${symbolAt(text, i).name}» σημαίνει «όχι αυτό», και δεν γράφεται στην ταινία. Μπαίνει σε βέλος ή στο R_.`);
    const piece = c === 'R' || c === 'L' ? { go: c === 'R' ? RIGHT : LEFT, at } : { write: c, at };
    let times = 1;
    for (i += c.length; ;) {
      const [raised] = text.slice(i).match(/^[⁰¹²³⁴-⁹]+/) ?? [], power = raised ? [raised, Array.from(raised, d => RAISED.indexOf(d)).join('')] : text.slice(i).match(/^\^\{?(\d*)\}?/);
      if (power && !(raised && symbols.includes(text[i]))) {
        if (!(power[1] >= 1 && power[1] <= 20)) fail(from + i, 'power', 'Η δύναμη θέλει αριθμό από 1 έως 20.');
        times *= power[1];
        if (times > BIG) fail(at, 'big', TOO_BIG);
        i += power[0].length;
      } else if (text[i] === '_' && piece.go && !piece.until) {
        const group = text.slice(i + 1).match(/^\{([^}]*)\}/), start = i + 1 + /^(≠|!=|!)?/.exec(text.slice(i + 1))[0].length;
        let { end } = symbolAt(text, start);
        if (group) end = i + 1 + group[0].length;
        else while (text[end] === ',' && isLetter(charAt(text, end + 1) || ',', symbols) && (!/[RL]/.test(text[end + 1]) || symbols.includes(text[end + 1]))) ({ end } = symbolAt(text, end + 1));
        piece.until = condition(group ? group[1] : text.slice(i + 1, end), from + i, `το ${c}_`, symbols);
        i = end;
      } else break;
    }
    while (times--) list.push(piece);
  }
  return list;
}

/* Nobody can tell the Greek ones from the Latin ones below them, except the last two, which are on the same key. */
const TYPED = 'ΑΒΕΖΗΙΚΜΝΟΤΥΧαβοχᾱᾹῙΡΛ', MEANT = 'ABEZHIKMNOTYXaboxāĀĪRL';
const latin = (text, symbols) => text.replace(/[Α-ωᾱᾹῙ]/g, c => {
  const i = TYPED.indexOf(c);
  return i < 0 || symbols.includes(c.normalize('NFD')[0]) ? c : c === 'Ρ' && (symbols.includes('P') || text.includes('P')) ? 'P' : MEANT[i];
});

/* The other arrows to the right and the other dashes, as → and —. */
const drawn = (text, symbols) => text.replace(/[⟶⇒⟹↦⟼⇢⇨⇾➔➙-➠➡➨⭢⮕−‐-―─━]/g, c => symbols.includes(c) ? c : /[−‐-―─━]/.test(c) ? '—' : '→');

/* Whether a text that is also the name of a machine makes sense as simple machines: only symbols that are known from elsewhere, and
   no two written on the same square. */
const sensible = (text, known) => /^(yes|no)$/i.test(text) || [...text.replace(/([RL])_/g, '$1')].every((c, i, all) => /[RL]/.test(c) || known.includes(c) && (!i || /[RL]/.test(all[i - 1])));

/* The text as nodes [{ list, arrows: [{ to, when, at }] }] and the start. Places are the same in `typed` and in `text`. */
function diagram(typed, symbols) {
  const text = drawn(latin(typed, symbols), symbols), nodes = [], named = new Map(), links = [], used = [], heads = [], starts = [];
  const labels = new Set(Array.from(text.matchAll(LABELS), m => plain(m[1]))), known = [...symbols, ...Array.from(text.matchAll(new RegExp(ARROW, 'g')), m => m[1] ?? '').join('')];
  let from = 0;
  for (const line of text.split('\n')) {
    let i = 0, before = null, arrow = null;
    const mark = line.match(/^\s*>/);
    if (mark) i = mark[0].length;
    if (line.trim()) for (; ;) {
      const cut = line.slice(i).match(ARROW), end = cut ? i + cut.index : line.length, raw = line.slice(i, end);
      const at = from + i + raw.search(/\S|$/), body = raw.trim(), name = body.match(NAMED)?.[1], label = body.match(LABEL);
      if (!body) fail(at, 'arrow', before === null && !arrow && !cut ? 'Εδώ λείπει μια μηχανή.' : 'Αυτό το βέλος θέλει μια μηχανή σε κάθε άκρη του.');
      let node;
      if (name) used.push(node = { name: plain(name), at, said: typed.slice(at + 1, at + body.length).trim() });
      else {
        const skip = label ? label[0].length + body.slice(label[0].length).search(/\S|$/) : 0, rest = body.slice(skip);
        const lost = symbols.includes('@') ? -1 : rest.indexOf('@');
        if (lost >= 0) fail(at + skip + lost, 'name', 'Το @ μπαίνει μόνο στην άκρη ενός βέλους, με το όνομα μιας μηχανής: R → @s. Το όνομα το δίνεις χωρίς @, και μετά θέλει μια μηχανή: s: R.');
        if (rest.includes(':') && !symbols.includes(':')) fail(at + skip, 'name', 'Πριν από το : μπαίνει μόνο ένα όνομα, με γράμματα, ψηφία, _ ή ′ και χωρίς κενά, όπως M_1: R.');
        if (labels.has(plain(rest)) && !sensible(rest, known)) { const said = typed.substr(at + skip, rest.length); fail(at + skip, 'name', `Χωρίς @ το «${said}» γράφεται στην ταινία. Εννοείς @${said};`); }
        const list = pieces(rest, at + skip, symbols);
        if (!list.length) fail(at, 'piece', 'Μετά το όνομα χρειάζεται μια μηχανή.');
        node = nodes.push({ list, arrows: [] }) - 1;
        if (label) { if (named.has(plain(label[1]))) fail(at, 'name', `Το όνομα «${typed.substr(at, label[1].length)}» υπάρχει δύο φορές.`); named.set(plain(label[1]), node); }
      }
      if (mark && before === null) starts.push({ node, at: from + mark[0].length - 1 });
      if (!name && !label && !arrow) heads.push({ node, at });
      if (arrow) links.push({ ...arrow, from: before, to: node });
      if (!cut) break;
      const when = cut[1]?.trim(), place = from + end;
      arrow = { when: when ? condition(when, place, 'το βέλος', symbols) : null, at: place };
      before = node; i = end + cut[0].length;
    }
    from += line.length + 1;
  }
  for (const { name, at, said } of used) if (!named.has(name)) fail(at, 'name', `Δεν υπάρχει μηχανή με όνομα «${said}».`);
  if (!nodes.length) fail(0, 'empty', 'Δεν υπάρχει ακόμα καμία μηχανή. Ξεκίνα με ένα R.');
  const find = n => n.name ? named.get(n.name) : n, start = find(starts[0]?.node ?? 0), second = starts.find(s => find(s.node) !== start);
  if (second) fail(second.at, 'start', 'Το > δείχνει πού ξεκινά η μηχανή, και εδώ το έχουν δύο. Κράτα μόνο το ένα.');
  for (const l of links) nodes[find(l.from)].arrows.push({ to: find(l.to), when: l.when, at: l.at });
  for (const { list, arrows } of nodes) {
    const stop = list.findIndex(p => p.halt), after = stop < 0 ? null : list[stop + 1] ?? arrows[0];
    if (after) fail(after.at, 'alone', `Στο ${list[stop].halt} η μηχανή σταματάει, άρα ό,τι γράφεις μετά δεν γίνεται ποτέ. ${SECOND}`);
  }
  const alone = heads.find(h => h.node !== start);
  if (alone) fail(alone.at, 'alone', `Κανένα βέλος δεν φτάνει σε αυτή τη μηχανή, άρα δεν δουλεύει ποτέ. ${SECOND}`);
  return { nodes, start };
}

export function build(source, symbols = ['a', 'b']) {
  const typed = String(source ?? ''), places = [];
  let text = '';
  for (const { 0: part, index } of typed.matchAll(SEEN)) { for (let i = 0; i < part.length; i++) places.push(index + i); text += part; }
  try { return assemble(text, symbols); } catch (e) { if (e.name === 'BuildError') e.at = places[e.at] ?? typed.length; throw e; }
}

function assemble(text, symbols) {
  const { nodes, start } = diagram(text, symbols), arrows = nodes.flatMap(n => n.arrows);
  const bound = new Set(arrows.map(a => a.when?.bind).filter(Boolean)), uses = n => n.list.flatMap(p => p.write ?? p.until?.names ?? []);
  const letters = [...nodes.flatMap(uses), ...arrows.flatMap(a => a.when?.names ?? [])].filter(s => !bound.has(s));
  const given = [...new Set([...symbols, ...letters])].filter(s => s !== BLANK && s !== EDGE), all = [...given.filter(legal), BLANK, EDGE];

  /* The names each node or what follows it still needs. A value is carried only that far. */
  const needs = nodes.map(n => new Set(uses(n)));
  for (let more = true; more;) {
    more = false;
    nodes.forEach((n, i) => {
      const size = needs[i].size;
      for (const { to, when } of n.arrows) for (const s of [...when?.names ?? [], ...[...needs[to]].filter(s => s !== when?.bind)]) needs[i].add(s);
      if (needs[i].size > size) more = true;
    });
  }

  /* A state is a place in the diagram and the values of the names: doing piece i of a node, still looking (R_⊔ after its first
     square), or choosing an arrow. Choosing and finding take no step: the first act of what comes next is done at once, so many of
     these states are never entered, and only those that are get a name. */
  const states = [], known = new Map(), halts = new Set(), moves = [];
  const value = (s, env, at) => env[s] ?? (all.includes(s) ? s : fail(at, 'value', `Εδώ το «${s}» δεν έχει τιμή. Παίρνει τιμή σε βέλος, όπως —${s}≠⊔→.`));
  const fits = (when, symbol, env, at) => !when || when.names.some(s => value(s, env, at) === symbol) !== when.not;
  const state = (kind, node, i, env, at) => {
    const key = [kind, node, i, ...Object.entries(env).sort().flat()].join(' ');
    if (!known.has(key)) known.set(key, { kind, node, i, env, at, name: null });
    return known.get(key);
  };
  const reach = s => {
    if (!s.kind) halts.add(s.name);
    else if (!s.name) {
      if (states.length === BIG) fail(s.at, 'big', TOO_BIG);
      s.name = 'q' + (states.push(s) - 1);
    }
    return s.name;
  };
  const enter = (node, i, env) => {
    const { list, arrows } = nodes[node], piece = list[i];
    if (piece) return piece.halt ? { name: piece.halt } : state('do', node, i, env, piece.at);
    if (!arrows.length) return { name: 'h' };
    if (arrows.length === 1 && !arrows[0].when) return enter(arrows[0].to, 0, keep(arrows[0], env));
    return state('choose', node, i, env, arrows[0].at);
  };
  const keep = ({ to, when }, env, symbol) => {
    const next = when?.bind ? { ...env, [when.bind]: symbol } : env;
    return Object.fromEntries(Object.entries(next).filter(([s]) => needs[to].has(s)));
  };
  /* δ of a state for a symbol, as [the state it goes to, the act]. */
  const act = (s, symbol) => {
    if (!s.kind) return [s, symbol === EDGE ? RIGHT : symbol];
    const { kind, node, i, env } = s, { list, arrows } = nodes[node], piece = list[i];
    if (kind === 'choose') {
      const fit = arrows.filter(a => fits(a.when, symbol, env, a.at) && !(symbol === EDGE && a.when?.bind && needs[a.to].has(a.when.bind)));
      if (fit.length > 1) fail(fit[1].at, 'double', `Με «${symbol}» ταιριάζουν δύο βέλη. Η μηχανή δεν ξέρει ποιο να πάρει.`);
      return act(fit.length ? enter(fit[0].to, 0, keep(fit[0], env, symbol)) : { name: 'h' }, symbol);
    }
    if (kind === 'look' && fits(piece.until, symbol, env, piece.at)) return act(enter(node, i + 1, env), symbol);
    return [piece.until ? state('look', node, i, env, piece.at) : enter(node, i + 1, env), symbol === EDGE ? RIGHT : piece.go ?? value(piece.write, env, piece.at)];
  };
  const first = reach(enter(start, 0, {}));
  for (const s of states) for (const symbol of all) { const [to, does] = act(s, symbol); moves.push([s.name, symbol, reach(to), does]); }
  const ends = ['h', 'yes', 'no'].filter(q => halts.has(q));
  return { symbols: given, states: [...states.map(s => s.name), ...ends], start: first, halts: ends, moves };
}
