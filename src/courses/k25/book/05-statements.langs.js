/* Languages of chapter 05-statements that the short writing of the book cannot say: a property of a word together with «is (not) a palindrome». */
const ab = ['a', 'b'];
const palindrome = w => w === [...w].reverse().join('');

export default {
  /* «Αν μια λέξη έχει άρτιο μήκος, είναι παλίνδρομο»: its counterexamples */
  evenNotPalindrome: { alphabet: ab, has: w => w.length % 2 === 0 && !palindrome(w) },
  /* «Αν η w αρχίζει και τελειώνει με το ίδιο γράμμα, είναι παλίνδρομο»: its counterexamples. The shortest is aaba */
  sameEndsNotPalindrome: { alphabet: ab, has: w => w.length > 0 && w[0] === w.at(-1) && !palindrome(w) },
  /* Palindromes that do not begin with a. The problem asks for length 3: bab, bbb */
  palindromeNotFromA: { alphabet: ab, has: w => palindrome(w) && !w.startsWith('a') },
  /* Words that have both letters */
  bothLetters05: { alphabet: ab, has: w => w.includes('a') && w.includes('b') }
};
