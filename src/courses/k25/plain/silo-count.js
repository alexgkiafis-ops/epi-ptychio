/* What there is to know at the silo without a picture (silo.js makes it happen, test/silo.test.js reads it in Node): what the end of a word means, and what grandma says to somebody who does not find
   the word that fools the machine. The machine itself is land/counter.js.

     verdict({ yes, real })     which line of L.SILO.end: 'yesEmpty' 'noLeft' the machine was right, 'yesLeft' 'noEmpty' it was wrong
     fools({ yes, real })       was it wrong?
     hint(rights, upto, first)  after so many words that it answered right: null, or [a key of L.SILO, which of them]. first: it has not been fooled yet. Then she says to try more sacks before she names a
                                word that does it, and the second time, when he knows that, she names it at once
     fooling(upto)              the shortest word that fools a machine that counts as far as upto: one sack more than it can count, and as many into the wagon as it believes there are */
/** A sack, as the chalk of land/counter.js draws it: [x, y], y up from its foot is negative */
export const SACK = [[-.3, 0], [-.42, -.3], [-.32, -.54], [-.12, -.68], [-.2, -.9], [.2, -.9], [.12, -.68], [.32, -.54], [.42, -.3], [.3, 0]];
export const fools = ({ yes, real }) => yes !== (real === 0);
export const verdict = ({ yes, real }) => yes ? real ? 'yesLeft' : 'yesEmpty' : real ? 'noLeft' : 'noEmpty';
export const hint = (rights, upto, first) => rights < 2 ? null : first ? ['more', rights > 2 ? 1 : 0] : ['over', upto];
export const fooling = upto => 'a'.repeat(upto + 1) + 'b'.repeat(upto);
