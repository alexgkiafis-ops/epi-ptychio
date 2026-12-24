/* Where the skills of the three papers are learned (docs/places/hall.md, 5): what the pencil writes beside a mistake. In the words of the notebook, which knows the
   regions. The people of the hall never say these names. The spots are those of docs/places/*.md. When the shared code of the country has a where() of its own
   (hall.md, 12), it takes the place of this list.
     where(skill) → { place: 'k25/plain', region: 'Κάμπος', spot, book, text }      text: «Κάμπος, στον περιστερώνα δίπλα στο σιλό. Βιβλίο: Το Θεώρημα Άντλησης.» */
import { BOOKS } from '../../books/list.js';

const REGION = { coast: 'Ακτή', plain: 'Κάμπος', mountain: 'Βουνό', plateau: 'Οροπέδιο', tower: 'Πύργος' };
const SPOTS = {
  coast: { memory: ['στο καφενείο, στο χωριό', 'dfa-pattern dfa-two-things dfa-digits'], words: ['στο τηλεγραφείο, στον μόλο', 'equation-answer'], basics: ['στη γιαγιά, στα βασικά', 'implication'] },
  plain: { expressions: ['στον πάγκο του σταθμού', 'exam-regular-answer letter-groups regex-check star-compare'], closure: ['στην αλλαγή γραμμής, εκεί που στρίβει το τρένο', 'exam-regular-property change-arrows closure-way-back regular-closure'],
    pumping: ['στο σιλό', 'pumping-choose-i hide-in-lengths one-letter-lengths nonregular-by-closure'] },
  mountain: { grammars: ['στον πάγκο της μαστόρισσας', 'exam-grammar-answer grammar-split-sum grammar-outside-in grammar-at-most grammar-either-or grammar-one-bad-pair'],
    classes: ['στον σταθμό του τελεφερίκ', 'exam-closure-answer cf-meets-regular cf-not-closed palindrome-ties-ends uvxyz-write-proof'], stack: ['στο αναβατόριο', 'deterministic-stack'] },
  plateau: { countable: ['στα ράφια του Αρχείου', 'countable-or-not finite-description uncountable-inside'], recursive: ['στο φυλάκιο', 'both-sides endless-search'] },
  tower: { halting: ['στη σκάλα του πύργου', 'dovetailing halting-verdict machines-as-members always-a-value enumeration sorted-output'],
    reductions: ['στο τελευταίο πλατύσκαλο της σκάλας', 'write-reduction reduction-arrow picky-helper machine-proof-answer test-on-extremes grammar-questions easy-partner'] }
};
const LIST = new Map(Object.entries(SPOTS).flatMap(([id, books]) => Object.entries(books).flatMap(([book, [spot, skills]]) => skills.split(' ').map(s =>
  [s, { place: `k25/${id}`, region: REGION[id], spot, book, text: `${REGION[id]}, ${spot}. Βιβλίο: ${BOOKS[book].title}.` }]))));
export const where = skill => LIST.get(skill) ?? null;
