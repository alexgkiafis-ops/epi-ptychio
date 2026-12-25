/* The languages of chapter 16 that the notation of the book cannot say.
   fiveAccepts   what the machine of five circles of problem 2 accepts (the same arrows as the drawing #five)
   fiveLetsIn    the words it accepts although they are not in {a^n b^n}
   zeroWrapped   {0^n w 1^n | n ≥ 0, w ∈ {0,1}*}, said with its definition and not as «every word»
   copy          {w#w | w ∈ {0,1}*}
   borders       {wuw | w, u ∈ {a,b}*, w ≠ ε} */
const AB = ['a', 'b'];
const anbn = w => w.length % 2 === 0 && w === 'a'.repeat(w.length / 2) + 'b'.repeat(w.length / 2);

const FIVE = {
  A: { a: 'B', b: 'X' },
  B: { a: 'C', b: 'F' },
  C: { a: 'C', b: 'B' },
  F: { a: 'X', b: 'X' },
  X: { a: 'X', b: 'X' }
};
const five = w => { let q = 'A'; for (const c of w) q = FIVE[q][c]; return q === 'A' || q === 'F'; };

export default {
  fiveAccepts: { alphabet: AB, text: 'ό,τι δέχεται η μηχανή με τους πέντε κύκλους', has: five },
  fiveLetsIn: { alphabet: AB, text: 'ό,τι δέχεται η μηχανή με τους πέντε κύκλους χωρίς να ανήκει στην {aⁿbⁿ}', has: w => five(w) && !anbn(w) },
  zeroWrapped: {
    alphabet: ['0', '1'], text: '{0ⁿw1ⁿ | n ≥ 0, w ∈ {0,1}*}',
    has: w => { for (let n = 0; 2 * n <= w.length; n++) if (w.startsWith('0'.repeat(n)) && w.endsWith('1'.repeat(n))) return true; return false; }
  },
  copy: {
    alphabet: ['0', '1', '#'], text: '{w#w | w ∈ {0,1}*}',
    has: w => { const parts = w.split('#'); return parts.length === 2 && parts[0] === parts[1]; }
  },
  borders: {
    alphabet: AB, text: '{wuw | w, u ∈ {a,b}*, w ≠ ε}',
    has: w => { for (let n = 1; 2 * n <= w.length; n++) if (w.endsWith(w.slice(0, n))) return true; return false; }
  }
};
