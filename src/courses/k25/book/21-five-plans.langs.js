// Γλώσσες του κεφαλαίου 21 που δεν γράφονται με εκθέτες: δύο λέξεις από 0 και 1 με ένα # ανάμεσα, και παλίνδρομα.
const bits = /^[01]*$/;
const reverse = s => [...s].reverse().join('');
/** Τα δύο μέρη μιας x#y, ή null αν η λέξη δεν έχει αυτή τη μορφή. */
const halves = w => {
  const parts = w.split('#');
  return parts.length === 2 && bits.test(parts[0]) && bits.test(parts[1]) ? parts : null;
};
/** x#y με |y| = |x| + more. */
const longer = more => w => {
  const parts = halves(w);
  return !!parts && parts[1].length === parts[0].length + more;
};
const marked = ['0', '1', '#'];
const ab = ['a', 'b'];
const count = (w, letter) => [...w].filter(c => c === letter).length;

export default {
  sameLength: { alphabet: marked, has: longer(0) },
  oneMore: { alphabet: marked, has: longer(1) },
  twoMore: { alphabet: marked, has: longer(2) },
  // ίδια μήκη, αλλά η δεξιά λέξη δεν είναι η αριστερή διαβασμένη ανάποδα
  sameLengthNotMirrored: {
    alphabet: marked,
    has: w => { const parts = halves(w); return !!parts && parts[0].length === parts[1].length && parts[1] !== reverse(parts[0]); }
  },
  mirrored: {
    alphabet: marked,
    has: w => { const parts = halves(w); return !!parts && parts[1] === reverse(parts[0]); }
  },
  allPalindromes: { alphabet: ab, has: w => /^[ab]*$/.test(w) && w === reverse(w) },
  palindromesTwoA: { alphabet: ab, has: w => /^[ab]*$/.test(w) && w === reverse(w) && count(w, 'a') >= 2 },
  // (ab)^n (bc)^m (ac)^n
  abBcAc: {
    alphabet: ['a', 'b', 'c'],
    has: w => {
      let n = 0;
      while (w.startsWith('ab'.repeat(n + 1)) && w.endsWith('ac'.repeat(n + 1)) && 4 * (n + 1) <= w.length) n++;
      for (let k = n; k >= 0; k--) {
        const middle = w.slice(2 * k, w.length - 2 * k);
        if (w.startsWith('ab'.repeat(k)) && w.endsWith('ac'.repeat(k)) && /^(bc)*$/.test(middle)) return true;
      }
      return false;
    }
  }
};
