/* What is written on the test floor and what the pigeon thinks there. What the maker says is MAKER in src/content/talk.js, and what a test says is in its own folder.
   All of it stands in docs/script.md, «Ο Δημιουργός και οι Δοκιμές», too (npm test compares). */
/** Where he is, as he arrives. */
export const AREA = 'Δοκιμές · πρόχειρο';
/** While no test runs. It carries what somebody must know who has read no line, and names what he sees from where he stands: the sign, on which the arrow is, and the ground beside it.
    From there a frame on the ground is a dark strip, and nobody knew what «the square with the black outline» was (27/12/2026). text(t): t is the line of the test in list.js */
export const GOAL = { tag: 'Αν θέλεις', text: t => `${t.ground?.startsWith('ως ') ? 'Περπάτα' : 'Πάτα'} ${t.ground ?? 'στο τετράγωνο'}, δίπλα στην πινακίδα «${t.name}»`, want: 'Εδώ δοκιμάζονται ιδέες για το παιχνίδι, πριν χτιστούν. Τίποτα δεν είναι τελικό.', why: 'Δεν βαθμολογείται πουθενά. Στην αυλή γυρίζεις από τον Δημιουργό ή από τη ζωγραφιά του.' };
/** The way back: the drawing on his easel, and the words under the row of the menu. */
export const BACK = { verb: 'Βγες', title: 'Αυλή' };
export const LEAVE = 'Γυρίζεις στην αυλή, δίπλα στον Δημιουργό. Δεν χάνεις τίποτα.';
export const EDGE = 'Εδώ τελειώνει το χαρτί.';
export const EMPTY = 'Άδειο. Εδώ δεν έχει μπει τίποτα ακόμα.';
export const LATE = 'Αυτή η δοκιμή δεν ήρθε. Μάλλον φταίει το δίκτυο, ξαναπροσπαθεί μόνη της.';
/** On the sign of a test, before its number. */
export const SIGN = 'ΔΟΚΙΜΗ';
/** The row of the menu, for a test that says no words of its own. */
export const AGAIN = { name: 'Ξεκίνα τη δοκιμή από την αρχή', sub: 'ξεχνιέται μόνο ό,τι έκανες σε αυτό το τετράγωνο' };
