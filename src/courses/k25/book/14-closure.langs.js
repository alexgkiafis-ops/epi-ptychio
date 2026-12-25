/* Κεφάλαιο 14, «Τι μένει κανονικό». Αυτόματα στα οποία κάποιος άλλαξε τις τελικές ενώ δεν έπρεπε:
   μη ντετερμινιστικά, ή χωρίς παγίδα. Το κείμενο λέει ποιες λέξεις δέχονται πριν και μετά, και εδώ αυτό τρέχει στ' αλήθεια. */

/** Δέχεται το αυτόματο τη λέξη; Ακολουθεί όλους τους δρόμους μαζί. Η αρχική είναι πάντα η q0. */
function accepts(moves, finals, word) {
  let now = new Set(['q0']);
  for (const letter of word) {
    const next = new Set();
    for (const [from, read, to] of moves) if (read === letter && now.has(from)) next.add(to);
    now = next;
  }
  return finals.some(q => now.has(q));
}

const ab = ['a', 'b'];
/* «Τελειώνει σε a»: από την q0 με a μένεις ή πας στην q1. Τελική η q1. */
const ENDS_A = [['q0', 'a', 'q0'], ['q0', 'b', 'q0'], ['q0', 'a', 'q1']];
/* «Τελειώνει σε ab»: τελική η q2. */
const ENDS_AB = [['q0', 'a', 'q0'], ['q0', 'b', 'q0'], ['q0', 'a', 'q1'], ['q1', 'b', 'q2']];
/* Μόνο η λέξη a, χωρίς παγίδα: τελική η q1. */
const ONLY_A = [['q0', 'a', 'q1']];

export default {
  swappeda: { alphabet: ab, has: w => accepts(ENDS_A, ['q0'], w) },
  swappedab: { alphabet: ab, has: w => accepts(ENDS_AB, ['q0', 'q1'], w) },
  bothab: { alphabet: ab, has: w => accepts(ENDS_AB, ['q2'], w) && accepts(ENDS_AB, ['q0', 'q1'], w) },
  swappedonlya: { alphabet: ab, has: w => accepts(ONLY_A, ['q0'], w) },
  /* Το συμπλήρωμα της {a} πάνω στο {a, b}: κάθε λέξη εκτός από την a. */
  nota: { alphabet: ab, has: w => w !== 'a' }
};
