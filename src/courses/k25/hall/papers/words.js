/* What the three papers share: how often a piece is in a word, how that is said in Greek, and the two sentences every question 3 and 4 is printed with. */
/** How often `sub` stands in the word, also overlapping: aaa has aa twice. */
export const count = (w, sub) => { let n = 0; for (let i = 0; i + sub.length <= w.length; i++) if (w.startsWith(sub, i)) n++; return n; };
export const times = n => n === 0 ? 'καμία φορά' : n === 1 ? 'μία φορά' : `${n} φορές`;
export const flip = w => [...w].reverse().join('');

export const FIVE = 'Αν γράψεις μόνο «ΔΕΝ ΓΝΩΡΙΖΩ», παίρνεις 5 από τις 25 μονάδες.';
export const RULE = ['Γράψε Σ (Σωστό) ή Λ (Λάθος) δίπλα σε κάθε πρόταση. Δεν υπάρχει αρνητική βαθμολογία.', 'Πρέπει να γράψεις τουλάχιστον τρία Σ και τουλάχιστον τρία Λ. Αλλιώς όλο το θέμα παίρνει 0.'];
export const REGULAR = 'Είναι η L κανονική; Αν ναι, δώσε κανονική έκφραση ή αυτόματο. Αν όχι, απόδειξέ το.';
