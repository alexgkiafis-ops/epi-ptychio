/* Κεφάλαιο 27, «Το 2α και το 2β ολόκληρα». Γλώσσες που δεν γράφονται με εκθέτες ή με μετρήματα:
   παλίνδρομα με συνθήκη, και ομάδες από a που εμφανίζονται δύο φορές στην ίδια λέξη. */

const ab = ['a', 'b'];
const count = (w, letter) => [...w].filter(c => c === letter).length;
const palindrome = w => w === [...w].reverse().join('');
/** Ταιριάζει η λέξη στο σχήμα, και είναι ίσες οι δύο ομάδες που κρατάει; */
const equal = pattern => w => { const m = pattern.exec(w); return !!m && m[1].length === m[2].length; };

export default {
  /* Σεπτέμβριος 2024, 2α: παλίνδρομα με τουλάχιστον δύο a. */
  paltwoa: { alphabet: ab, has: w => palindrome(w) && count(w, 'a') >= 2 },
  /* Παλίνδρομα άρτιου μήκους εκτός από την ε. */
  evenpal: { alphabet: ab, has: w => w.length > 0 && w.length % 2 === 0 && palindrome(w) },
  /* a^n b a^n b a^m, με n, m ≥ 0. */
  pairthenfree: { alphabet: ab, has: equal(/^(a*)b(a*)ba*$/) },
  /* a^n b^n a^m, με n ≥ 1 και m ≥ 0. */
  firsttwo: { alphabet: ab, has: equal(/^(a*)(b+)a*$/) },
  /* a^m b^n a^n, με n ≥ 1 και m ≥ 0. */
  lasttwo: { alphabet: ab, has: equal(/^a*(b+)(a*)$/) }
};
