/* Languages of chapter 32 that need code. */
export default {
  /* The words over {0, 1} that are their own reverse: a helper that accepts only such a word has the "with every word its reverse" property already. */
  mirror01: { alphabet: ['0', '1'], has: w => w === [...w].reverse().join('') }
};
