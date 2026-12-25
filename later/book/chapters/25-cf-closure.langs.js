/* Chapter 25: languages that neither exponents nor counting can write. Each one is said in the chapter with words. */
const half = (w, x, y) => { const n = w.length / 2; return Number.isInteger(n) && w === x.repeat(n) + y.repeat(n); };
const anbn = w => half(w, 'a', 'b');
const bnan = w => half(w, 'b', 'a');
const onlyA = w => /^a*$/.test(w);
/** A word of the first language and behind it a word of the second. */
const cut = (w, first, second) => [...Array(w.length + 1).keys()].some(i => first(w.slice(0, i)) && second(w.slice(i)));
/** Words of one language in a row, as many as one likes, or none. */
const star = one => function has(w) { return w === '' || [...Array(w.length).keys()].some(i => one(w.slice(0, i + 1)) && has(w.slice(i + 1))); };
const count = (w, l) => [...w].filter(c => c === l).length;
const AB = ['a', 'b'];

export default {
  /** {aⁿbⁿ} ∪ {bⁿaⁿ} */
  anbnOrBnan: { alphabet: AB, has: w => anbn(w) || bnan(w) },
  /** {aⁿbⁿ} ◦ {bᵐaᵐ} */
  anbnThenBnan: { alphabet: AB, has: w => cut(w, anbn, bnan) },
  /** {aⁿbⁿ}* */
  anbnStar: { alphabet: AB, has: star(anbn) },
  /** {aⁿbⁿ} ◦ a* */
  anbnThenAs: { alphabet: AB, has: w => cut(w, anbn, onlyA) },
  /** Problem 10: the a are a multiple of 3, the third letter is b, and the word does not end in aa. */
  threeChecks: { alphabet: AB, has: w => count(w, 'a') % 3 === 0 && w[2] === 'b' && !w.endsWith('aa') }
};
