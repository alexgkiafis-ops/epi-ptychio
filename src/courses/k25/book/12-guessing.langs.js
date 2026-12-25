/* Languages of chapter 12 that are said in words in the text, written directly from those words, so that the automata and
   the expressions of the chapter are checked against the description and not against each other. */
const text = w => (Array.isArray(w) ? w.join('') : String(w ?? ''));

export default {
  /** The third letter from the end is a. */
  thirdlast: { alphabet: ['a', 'b'], has: w => { const s = text(w); return s.length >= 3 && s[s.length - 3] === 'a'; } },
  /** The second letter from the end is b. */
  secondlastb: { alphabet: ['a', 'b'], has: w => { const s = text(w); return s.length >= 2 && s[s.length - 2] === 'b'; } },
  /** There are two a with an even number of letters between them (none counts as even). */
  evengap: {
    alphabet: ['a', 'b'],
    has: w => {
      const s = text(w);
      for (let i = 0; i < s.length; i++) {
        if (s[i] !== 'a') continue;
        for (let j = i + 1; j < s.length; j++) if (s[j] === 'a' && (j - i - 1) % 2 === 0) return true;
      }
      return false;
    }
  }
};
