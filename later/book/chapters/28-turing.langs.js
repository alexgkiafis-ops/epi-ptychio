/* Languages of chapter 28 that the notation of the book cannot say. */
export default {
  /* {w#w | w ∈ {0, 1}*}: the same word before and after the one #. */
  sameTwice: {
    alphabet: ['0', '1', '#'],
    has: w => { const parts = w.split('#'); return parts.length === 2 && parts[0] === parts[1]; }
  }
};
