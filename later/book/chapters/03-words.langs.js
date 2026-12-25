/* What chapter 03-words says about single words, as sets that the checker can ask (docs/book-format.md, «Γλώσσες»).
   Most of them hold one word: the text says «the xy is the abba», and here the code glues it together and compares.
   palindromeWithBa and commutesWithAb are also asked from the reader (:::try #make-palindrome, :::problem #p-commute). */
const ab = ['a', 'b'];
const reverse = w => [...w].reverse().join('');
const only = (...list) => ({ alphabet: ab, has: w => list.includes(w) });
const where = has => ({ alphabet: ab, has });
const x = 'ab', y = 'ba';

export default {
  /* Names for words, with x = ab and y = ba */
  xa: only(x + 'a'), xbx: only(x + 'b' + x), xy: only(x + y), yx: only(y + x), xx: only(x + x), xyx: only(x + y + x),
  baThenAab: only('ba' + 'aab'), aThenAa: only('a' + 'aa'), aaThenA: only('aa' + 'a'),

  /* Reversal. (xy)^R with x = ab and y = bb, and with three pieces x = a, y = ab, z = bb */
  reverseOfAab: only(reverse('aab')),
  reverseOfAbBb: only(reverse('ab' + 'bb')), eachThenSwapped: only(reverse('bb') + reverse('ab')), eachNotSwapped: only(reverse('ab') + reverse('bb')),
  threeGlued: only('a' + 'ab' + 'bb'), reverseOfThree: only(reverse('a' + 'ab' + 'bb')), threeSwapped: only(reverse('bb') + reverse('ab') + reverse('a')),
  abThreeNotSwapped: only(reverse('a') + reverse('b') + reverse('b')), reverseOfAbb: only(reverse('a' + 'b' + 'b')),
  aroundAb: only('ab' + reverse('ab'), 'ab' + 'a' + reverse('ab'), 'ab' + 'b' + reverse('ab')),
  palindromesOf4: where(w => w.length === 4 && w === reverse(w)), palindromesOf5: where(w => w.length === 5 && w === reverse(w)),
  palindromeWithBa: where(w => w === reverse(w) && w.includes('ba')),

  /* Pieces */
  prefixesOfAab: where(w => 'aab'.startsWith(w)), suffixesOfAab: where(w => 'aab'.endsWith(w)), prefixesOfAba: where(w => 'aba'.startsWith(w)),
  piecesOfAbb: where(w => 'abb'.includes(w)), pairsOfAbba: where(w => w.length === 2 && 'abba'.includes(w)),

  /* xy = yx with x = ab, for a y that is neither ε nor x itself */
  commutesWithAb: where(w => w !== '' && w !== x && x + w === w + x)
};
