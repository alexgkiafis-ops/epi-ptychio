/* Languages of chapter 10 that the set notation cannot say: numbers read digit by digit.
   The word with no digit counts as the number 0, and zeros in front are allowed. */
const remainder = (w, base, by) => [...w].reduce((r, d) => (base * r + Number(d)) % by, 0);

export default {
  /** Binary numbers that 3 divides. */
  bin3: { alphabet: ['0', '1'], has: w => remainder(w, 2, 3) === 0 },
  /** Binary numbers that 4 divides. */
  bin4: { alphabet: ['0', '1'], has: w => remainder(w, 2, 4) === 0 }
};
