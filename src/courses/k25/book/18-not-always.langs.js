/* Languages of chapter 18 that the short forms cannot say: the words whose letters, put in order, give a word of a small language, and the matched brackets written as a and b. */
const sorted = w => [...w].sort().join('');
export default {
  /** All orders of the letters of ab and of abb. */
  permsmall: { alphabet: ['a', 'b'], has: w => ['ab', 'abb'].includes(sorted(w)) },
  /** Matched brackets, a for the open one and b for the closed one. */
  matched: { alphabet: ['a', 'b'], has: w => { let open = 0; for (const c of w) { open += c === 'a' ? 1 : -1; if (open < 0) return false; } return open === 0; } }
};
