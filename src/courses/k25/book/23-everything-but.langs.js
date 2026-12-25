/* Languages of chapter 23 that the short notation cannot say. */
const reverse = w => [...w].reverse().join('');

export default {
  /* Odd length, and the letter in the middle is b. */
  midB: { alphabet: ['a', 'b'], has: w => w.length % 2 === 1 && w[(w.length - 1) / 2] === 'b' },
  /* Not a palindrome, although the first and the last letter are the same. */
  sameEndsNotPalindrome: { alphabet: ['a', 'b'], has: w => w.length > 0 && w[0] === w[w.length - 1] && w !== reverse(w) },
  /* x#y with x, y over {0, 1}, where y is not x read backwards. */
  notMirror: {
    alphabet: ['0', '1', '#'],
    has: w => { const parts = w.split('#'); return parts.length === 2 && parts[1] !== reverse(parts[0]); }
  }
};
