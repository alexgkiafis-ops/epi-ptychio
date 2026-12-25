/* Κεφάλαιο 7, «Εξισώσεις με λέξεις». Κάθε εξίσωση σαν γλώσσα: μια λέξη x ανήκει όταν, αν μπει σε κάθε x,
   τα δύο μέλη βγαίνουν ίδια λέξη. Έτσι το check δοκιμάζει κάθε «είναι λύση», «δεν είναι λύση» και κάθε τύπο του κειμένου. */
const R = w => [...w].reverse().join('');
const eq = (left, right) => ({ alphabet: ['a', 'b'], has: x => left(x) === right(x) });

export default {
  xababx: eq(x => x + 'ab', x => 'ab' + x), // xab = abx
  xxx: eq(x => x + x, x => x), // xx = x
  axbxbb: eq(x => 'a' + x + 'b', x => x + 'bb'), // axb = xbb
  axbbxa: eq(x => 'a' + x + 'b', x => 'b' + x + 'a'), // axb = bxa
  xxabab: eq(x => x + x, () => 'abab'), // xx = abab
  xbaabxr: eq(x => x + 'ba', x => 'ab' + R(x)), // xba = abx^R
  xraabaabx: eq(x => R(x) + 'aab', x => 'aab' + x), // x^Raab = aabx
  abxxbb: eq(x => 'ab' + x, x => x + 'bb'), // abx = xbb
  bxaxab: eq(x => 'b' + x + 'a', x => x + 'ab'), // bxa = xab
  xaax: eq(x => x + 'a', x => 'a' + x), // xa = ax
  xabx: eq(x => x + 'a', x => 'b' + x), // xa = bx
  axxb: eq(x => 'a' + x, x => x + 'b'), // ax = xb
  xbaaaabx: eq(x => x + 'baa', x => 'aab' + x), // xbaa = aabx
  axrax: eq(x => 'a' + R(x), x => 'a' + x), // ax^R = ax
  xaabbaax: eq(x => x + 'aab', x => 'baa' + x), // xaab = baax
  xbbx: eq(x => x + 'b', x => 'b' + x), // xb = bx
  xaabbx: eq(x => x + 'aa', x => 'bb' + x), // xaa = bbx
  xbxbxb: eq(x => x + 'b' + x, x => 'b' + x + 'b'), // xbx = bxb
  abxxba: eq(x => 'ab' + x, x => x + 'ba'), // abx = xba
  xrbaabx: eq(x => R(x) + 'ba', x => 'ab' + x), // x^Rba = abx
  xrabbxa: eq(x => R(x) + 'ab', x => 'b' + x + 'a'), // x^Rab = bxa
  xabbbbax: eq(x => x + 'abb', x => 'bba' + x), // xabb = bbax
  xaabbababx: eq(x => x + 'aabb', x => 'abab' + x), // xaabb = ababx
  xbabaaabbx: eq(x => x + 'baba', x => 'aabb' + x), // xbaba = aabbx
  xrababx: eq(x => R(x) + 'ab', x => 'ab' + x), // x^Rab = abx
  xxa: eq(x => x + x, () => 'a'), // uu = w, με w = a
  xxaa: eq(x => x + x, () => 'aa'), // uu = w, με w = aa
  xax: eq(x => x + 'a', x => x) // ua = wu, με w = ε
};
