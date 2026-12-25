/* Languages of chapter 31 that need code. A code is written in the book as the course writes it, (q0, a000, q1, a011), but the
   lists of in: and out: are cut at commas, so in a check block the same word stands without brackets, commas and blanks:
   q0a000q1a011. Nothing is lost: q and a say where each name begins.

   The agreement of the chapter: a state is q and digits, the start state the one with only zeros. A sign is a and digits, and
   the first four are always ⊔ ▷ ← →. From the fifth on come the letters of the tape, in the order of `letters` below.
   A state that begins no line is a halting state. */

const SIGNS = ['q', 'a', '0', '1'];
const BLANK = 0, EDGE = 1, LEFT = 2, RIGHT = 3;

/* q0a000q1a011 → [['0', '000', '1', '011']], or null when the word is not lines one after the other */
const lines = w => {
  if (!/^(q[01]+a[01]+q[01]+a[01]+)+$/.test(w)) return null;
  return [...w.matchAll(/q([01]+)a([01]+)q([01]+)a([01]+)/g)].map(m => m.slice(1));
};
const num = digits => parseInt(digits, 2);

/* one line of some table: δ : (K − H) × Σ → K × (Σ ∪ {←, →}). It reads a sign of the tape and never an arrow, on ▷ it goes right, and nobody writes ▷ */
const legal = ([, a, , b]) => num(a) !== LEFT && num(a) !== RIGHT && num(b) !== EDGE && (num(a) !== EDGE || num(b) === RIGHT);
const isLine = w => { const l = lines(w); return !!l && l.length === 1 && legal(l[0]); };

/* a whole table: at least one line, all names of a kind equally long, signs with at least two digits (the four that always exist), no two lines for the same state and sign */
const table = w => {
  const l = lines(w); if (!l || !l.every(legal)) return null;
  const [q, a] = l[0].map(x => x.length);
  if (a < 2 || !l.every(([p, x, r, y]) => p.length === q && r.length === q && x.length === a && y.length === a)) return null;
  const seen = new Set(l.map(([p, x]) => p + ' ' + x)); if (seen.size !== l.length) return null;
  return { q, a, moves: new Map(l.map(([p, x, r, y]) => [num(p) + ' ' + num(x), [num(r), num(y)]])), from: new Set(l.map(([p]) => num(p))) };
};

/* what U does: the steps of the machine with this table on this word, one by one. true when it halts within the limit */
const halts = (w, word, letters, limit = 20000) => {
  const t = table(w); if (!t) return false;
  const tape = [EDGE, BLANK, ...[...word].map(c => { const i = letters.indexOf(c); if (i < 0) throw new Error(`the machine has no sign for ${c}`); return i + 4; })];
  let state = 0, head = 1;
  for (let n = 0; n <= limit; n++) {
    if (!t.from.has(state)) return n;            // a halting state: no line begins with it. n steps were made (n may be 0, which is why callers use !== false)
    const move = t.moves.get(state + ' ' + (tape[head] ?? BLANK)); if (!move) return false;   // stuck: δ says nothing
    const [next, act] = move;
    if (act === RIGHT) head++; else if (act === LEFT) { if (head === 0) return false; head--; } else tape[head] = act;
    state = next;
  }
  return false;
};

/* the code as it stands on the tape: with brackets and commas, without blanks */
export const written = w => (lines(w) ?? []).map(l => `(q${l[0]},a${l[1]},q${l[2]},a${l[3]})`).join('');
export const stepsOf = (w, word, letters) => halts(w, word, letters);
export const OWN = ['(', ')', ',', 'q', 'a', '0', '1', 'b'];

export default {
  line: { alphabet: SIGNS, has: isLine },
  code: { alphabet: SIGNS, has: w => !!table(w) },
  'halts-with-aa': { alphabet: SIGNS, has: w => halts(w, 'aa', ['a']) !== false },
  'halts-with-own-code': { alphabet: SIGNS, has: w => !!table(w) && halts(w, written(w), OWN) !== false },
  'has-one': { alphabet: SIGNS, has: w => w.includes('1') },
  'has-b': { alphabet: [...SIGNS, 'b'], has: w => w.includes('b') }
};
