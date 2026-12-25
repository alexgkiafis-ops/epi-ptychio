/* The languages of chapter 27 that the notation of the book cannot write. */
const reverse = w => [...w].reverse().join('');
const many = (w, letter) => [...w].filter(c => c === letter).length;
const ab = ['a', 'b'];
const bits = ['0', '1'];

/** 0ⁿ10ⁿ10ᵐ: the first two groups of 0 are equal, the third is free. */
const twoTied = w => { const m = /^(0*)1(0*)1(0*)$/.exec(w); return !!m && m[1] === m[2]; };
/** aⁿbⁿaᵐ and aᵐbⁿaⁿ with n ≥ 1. */
const firstTwo = w => { const m = /^(a*)(b+)(a*)$/.exec(w); return !!m && m[1].length === m[2].length; };
const lastTwo = w => { const m = /^(a*)(b+)(a*)$/.exec(w); return !!m && m[2].length === m[3].length; };
/** Every word that has the letters of `word`, in any order. */
const shuffleOf = (w, word) => w.length === word.length && many(w, 'a') === many(word, 'a') && many(w, 'b') === many(word, 'b');

export default {
  // {aⁿwbⁿ | n ≥ 0, w ∈ {a, b}*}: with n = 0 the w is any word
  paddedAnyWord: {
    alphabet: ab,
    has: w => { for (let n = 0; 2 * n <= w.length; n++) if (w.startsWith('a'.repeat(n)) && w.endsWith('b'.repeat(n))) return true; return false; }
  },
  // the palindromes of even length, without ε
  evenPalindromesNotEmpty: { alphabet: ab, has: w => w.length > 0 && w.length % 2 === 0 && w === reverse(w) },
  // b in the third place from the start, and even length
  thirdIsBAndEven: { alphabet: ab, has: w => w[2] === 'b' && w.length % 2 === 0 },
  // {w ∈ L | wᴿ ∈ L} for L = {0ⁿ10ⁿ10ᵐ}
  staysBothWays: { alphabet: bits, has: w => twoTied(w) && twoTied(reverse(w)) },
  // {aⁿbⁿaᵐ | n ≥ 1} ∩ {aᵐbⁿaⁿ | n ≥ 1}
  bothTies: { alphabet: ab, has: w => firstTwo(w) && lastTwo(w) },
  // the same two languages when n = 0 is allowed: the intersection holds all of a*
  bothTiesFromZero: {
    alphabet: ab,
    has: w => {
      const one = /^(a*)(b*)(a*)$/.exec(w);
      if (!one) return false;
      if (one[2] === '') return true;
      return one[1].length === one[2].length && one[2].length === one[3].length;
    }
  },
  // L_perm for L = {ab, abb} and for L = {ab, aab}
  shuffledAbAbb: { alphabet: ab, has: w => shuffleOf(w, 'ab') || shuffleOf(w, 'abb') },
  shuffledAbAab: { alphabet: ab, has: w => shuffleOf(w, 'ab') || shuffleOf(w, 'aab') }
};
