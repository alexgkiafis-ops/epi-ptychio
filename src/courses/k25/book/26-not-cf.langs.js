/* Languages of chapter 26 that the short notation cannot say: three groups of 0 with a 1 between them, and words that read the same from the end. */
const three = (w, ok) => { const m = /^(0*)1(0*)1(0*)$/.exec(w); return !!m && ok(m[1].length, m[2].length, m[3].length); };
const mirror = w => w === [...w].reverse().join('');

export default {
  /** {0ⁿ10ⁿ10ᵐ}: the first two groups are equal, the third is free. */
  twoThenFree: { alphabet: ['0', '1'], has: w => three(w, (i, j) => i === j) },
  /** {0ⁿ10ᵐ10ⁿ}: the first and the last are equal, the middle one is free. */
  freeMiddle: { alphabet: ['0', '1'], has: w => three(w, (i, j, k) => i === k) },
  /** {0ⁿ10ⁿ10ⁿ}: all three are equal. */
  threeEqual: { alphabet: ['0', '1'], has: w => three(w, (i, j, k) => i === j && j === k) },
  /** The palindromes of {0ⁿ10ⁿ10ᵐ}. */
  twoThenFreeMirror: { alphabet: ['0', '1'], has: w => mirror(w) && three(w, (i, j) => i === j) },
  /** The palindromes of {0ⁿ10ᵐ10ⁿ}. */
  freeMiddleMirror: { alphabet: ['0', '1'], has: w => mirror(w) && three(w, (i, j, k) => i === k) },
  /** The palindromes of {aⁿbⁿcᵐ}. */
  abFreeCMirror: { alphabet: ['a', 'b', 'c'], has: w => { const m = /^(a*)(b*)(c*)$/.exec(w); return !!m && m[1].length === m[2].length && mirror(w); } },
  /** As many a as b and as c, in any order. */
  equalAbc: { alphabet: ['a', 'b', 'c'], has: w => { const n = l => [...w].filter(x => x === l).length; return n('a') === n('b') && n('b') === n('c'); } }
};
