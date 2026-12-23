/* Words. A word is a JS string, one character per symbol, and '' is ε. An alphabet is an array of symbols, ['a', 'b'].
   A symbol twice counts once, and a place that is still empty (null or '') is skipped everywhere.
   The order is always the course's «λεξικογραφική» one (shortlex): shorter first, then by the order of the alphabet.

   letters(alphabet)       the symbols it really has, each once: ['a', null, 'a'] → ['a']
   shortlex(alphabet)      generator of every word: ε, a, b, aa, ab …
   upTo(alphabet, n, limit = 100000)   array of every word of length ≤ n, or null when they are more than `limit`. They grow
                           like |Σ|ⁿ (ten digits pass it at length 5), so to look at many words use shortlex and stop when you like
   count(word, sub)        how many times sub occurs, overlapping ones too: count('aaa', 'aa') is 2. ε occurs |word| + 1 times
   reverse(word)           wᴿ
   show(word)              the word as people write it, 'ε' for ''
   nth(alphabet, n, limit = 10000)     the word in place n, starting from 0 with ε. null when n is not a natural number, and when
                           it gives up: the word has more than `limit` letters (only one letter: aⁿ is in place n) or n is
                           2^53 or more, where numbers are not exact
   index(alphabet, word)   its place, so index(Σ, nth(Σ, n)) === n. -1 when a symbol is not in the alphabet. Exact below 2^53 */

export const letters = alphabet => [...new Set(alphabet)].filter(s => typeof s === 'string' && s);

export function* shortlex(alphabet) {
  yield '';
  alphabet = letters(alphabet);
  const k = alphabet.length;
  for (let n = 1; k; n++) {
    /* An odometer: part[i] is the word up to its i-th symbol, so a step rewrites only what turned over. */
    const digit = Array(n).fill(0), part = [''];
    for (let i = 0; i >= 0;) {
      for (; i < n; i++) part[i + 1] = part[i] + alphabet[digit[i]];
      yield part[n];
      for (i = n - 1; i >= 0 && ++digit[i] === k; i--) digit[i] = 0;
    }
  }
}

export function upTo(alphabet, n, limit = 100000) {
  const all = n < 0 ? [] : [''];
  alphabet = letters(alphabet);
  for (let from = 0, length = 1; length <= n && from < all.length; length++) {
    const end = all.length;
    if (end + (end - from) * alphabet.length > limit) return null;
    for (; from < end; from++) for (const s of alphabet) all.push(all[from] + s);
  }
  return all;
}

export function count(word, sub) {
  let n = 0;
  for (let i = 0; i + sub.length <= word.length; i++) if (word.startsWith(sub, i)) n++;
  return n;
}

export const reverse = word => [...word].reverse().join('');

export const show = word => word === '' ? 'ε' : word;

export function nth(alphabet, n, limit = 10000) {
  alphabet = letters(alphabet);
  const k = alphabet.length;
  if (!Number.isSafeInteger(n) || n < 0 || (n && !k)) return null;
  if (k === 1) return n > limit ? null : alphabet[0].repeat(n);
  let word = '';
  for (; n; n = Math.floor((n - 1) / k)) word = alphabet[(n - 1) % k] + word;
  return word;
}

export function index(alphabet, word) {
  let n = 0;
  alphabet = letters(alphabet);
  for (const s of word) {
    const i = alphabet.indexOf(s);
    if (i < 0) return -1;
    n = n * alphabet.length + i + 1;
  }
  return n;
}
