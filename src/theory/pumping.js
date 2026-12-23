/* The pumping duel. An opponent claims that a language is regular (or context-free) and names a length p. You play a word
   of the language, long enough. They cut it in parts, you choose how many times the loose parts are repeated, and you win
   if the result is outside the language. A word that wins against every cut proves the opponent wrong.
   The bounds are those of the course, no more and no less:

   regular.*        |w| ≥ p   w = xyz     y ≠ ε, |xy| ≤ p        lecture 4, page 3
   contextFree.*    |w| > p   w = uvxyz   v ≠ ε or y ≠ ε         lecture 6, page 4. It says nothing about |vxy|

   A symbol is one character, also one that JS keeps in two places, like 🐦: p, the bounds and the cuts count symbols.

   splits(word, p, most)             every legal cut, as { x, y, z } or { u, v, x, y, z }. [] if the word is too short,
                                     null if there are more than most (20000: any word of 23 letters is fine)
   pump(split, i)                    xyⁱz or uvⁱxyⁱz. null if i is not a natural number or the word would pass 10⁶ letters
   escape(has, split, max, limit)    the smallest i ≤ max that leaves the language, null if there is none,
                                     undefined if it gave up before max
   opponent(has, word, p, max, limit)
                                     the cut of a perfect opponent: one without an escape if there is one, otherwise the one
                                     that resists longest. null if the word may not be played: too short, or not in the
                                     language. If it gave up, the best cut it had found, with one more key, gaveUp: true
   beats(has, word, p, max, limit)   true if the word may be played and every cut has an escape, null if it gave up

   The regular five are also exported without the prefix. has is any function word → boolean.
   max may be left out. It is then twice the length of xz, or uxz, plus 12. That misses nothing for the languages in languages.js,
   nor in the regular duel for a deterministic machine of up to 12 states. In the other duel the two loose parts may go round
   circles of different sizes, so for such a machine only max = 144 is certain. Elsewhere null and false mean «not up to there».
   limit is the work allowed, about one unit for each letter that has() reads. The usual 1.5 million is plenty for words of
   14 letters of every language in languages.js, reaches aᵏbᵏcᵏ with k = 16, and runs out after a few tens of milliseconds, if has() reads each letter about once. */

const MOST = 20000, LONGEST = 1e6, LIMIT = 1.5e6;

/** How many symbols a text has. */
const long = text => {
  let n = 0;
  for (let i = 0; i < text.length; n++) i += text.codePointAt(i) > 0xffff ? 2 : 1;
  return n;
};

/** The symbols of a word, and where each one starts in the string: symbols i to j − 1 are word.slice(at[i], at[j]). */
const read = word => {
  const symbols = [...word], at = [0];
  for (const s of symbols) at.push(at.at(-1) + s.length);
  return { symbols, at };
};

/** cuts(word, p, purse, all) yields the legal cuts and pays 1 for each one it looks at. Without all it leaves out those that give
    exactly the same words as an earlier one. sizes(split) is [symbols that stay, symbols that are repeated]. */
function duel(cuts, build, sizes) {
  const pump = (split, i, [still, loose] = sizes(split)) => Number.isInteger(i) && i >= 0 && still + loose * i <= LONGEST ? build(split, i) : null;
  const search = (has, split, max, purse) => {
    const size = sizes(split);
    max ??= 2 * size[0] + 12;
    if (!size[1]) max = Math.min(max, 0);
    for (let i = 0; i <= max; i++) {
      const word = purse.left > 0 ? pump(split, i, size) : null;
      purse.reached = i;
      if (word === null) return undefined;
      purse.left -= word.length + 1;
      if (!has(word)) return i;
    }
    return null;
  };
  const hardest = (has, word, p, max, limit) => {
    if (!has(word)) return null;
    /* Many cuts give the same word, and some definitions are slow to check. */
    const seen = new Map([[word, true]]), purse = { left: limit, reached: 0 };
    const asks = w => { if (!seen.has(w)) seen.set(w, has(w)); return seen.get(w); };
    let best = null;
    for (const split of cuts(word, p, purse)) {
      const i = search(asks, split, max, purse);
      if (i === null) return { split, i };
      if (i === undefined) return { split: best && best.i >= purse.reached ? best.split : split, gaveUp: true };
      if (best === null || i > best.i) best = { split, i };
    }
    return purse.left <= 0 ? { ...best, gaveUp: true } : best;
  };
  return {
    pump: (split, i) => pump(split, i),
    splits(word, p, most = MOST) {
      const all = [];
      for (const split of cuts(word, p, { left: Infinity }, true)) if (all.push(split) > most) return null;
      return all;
    },
    escape: (has, split, max, limit = LIMIT) => search(has, split, max, { left: limit }),
    opponent(has, word, p, max, limit = LIMIT) {
      const found = hardest(has, word, p, max, limit);
      return found?.gaveUp ? { ...found.split, gaveUp: true } : found?.split ?? null;
    },
    beats(has, word, p, max, limit = LIMIT) {
      const found = hardest(has, word, p, max, limit);
      return found?.gaveUp ? null : found !== null && found.i !== null;
    }
  };
}

/* When the letter before a loose part is also its last letter, the part can slide one place to the left: b(ab)ⁱ = (ba)ⁱb. */

export const regular = duel(
  function* (word, p, purse, all) {
    const { symbols, at } = read(word);
    if (symbols.length >= p) for (let i = 0; i < p; i++) for (let j = i + 1; j <= p; j++) {
      if (purse.left-- <= 0) return;
      if (all || i === 0 || symbols[i - 1] !== symbols[j - 1]) yield { x: word.slice(0, at[i]), y: word.slice(at[i], at[j]), z: word.slice(at[j]) };
    }
  },
  ({ x, y, z }, i) => x + y.repeat(i) + z,
  ({ x, y, z }) => [long(x) + long(z), long(y)]
);

/* v is the symbols a to b − 1, y those from c to d − 1. Short loose parts come first, because a cut that holds usually has them. */
export const contextFree = duel(
  function* (word, p, purse, all) {
    const { symbols, at } = read(word), n = symbols.length;
    if (n > p) for (let loose = 1; loose <= n; loose++) for (let v = 0; v <= loose; v++) for (let a = 0; a + loose <= n; a++) {
      const b = a + v, y = loose - v;
      /* With one loose part only, it is enough to look at the cuts that call it y and leave u empty. */
      const twin = !all && (y === 0 || (a > 0 && (v === 0 || symbols[a - 1] === symbols[b - 1])));
      if (twin) { if (purse.left-- <= 0) return; continue; }
      for (let c = b, d = b + y; d <= n; c++, d++) {
        if (purse.left-- <= 0) return;
        if (all || c === b || symbols[c - 1] !== symbols[d - 1])
          yield { u: word.slice(0, at[a]), v: word.slice(at[a], at[b]), x: word.slice(at[b], at[c]), y: word.slice(at[c], at[d]), z: word.slice(at[d]) };
      }
    }
  },
  ({ u, v, x, y, z }, i) => u + v.repeat(i) + x + y.repeat(i) + z,
  ({ u, v, x, y, z }) => [long(u) + long(x) + long(z), long(v) + long(y)]
);

export const { splits, pump, escape, opponent, beats } = regular;
