/* What is said and written in the classroom of Κ25 (docs/world.md, moments 1 and «Ξυπνάς επίτηδες»). The rest is with whoever sits there (seats.js) and on
   the board (board.js). Nobody here knows of the other country, and nobody speaks of desks: everybody has one. Only the goal card, which is
   the game's own voice, names the country and what is not built yet.
     goals     what the goal line says: sit (the first time), listen, on (he has been there and nobody is awake yet), talk (somebody is),
               seated (he has just woken up at his desk, and one E takes him back), and when the other country has nothing more to do for now:
               rest (at his desk), meet (on his feet)
     WANTS     what goes with a goal, for game.goal(text, { at, want, why }): lecture (until he sits), listen (while the professor speaks),
               sleep (from then on), wait (nothing more is built over there), board, exam.
               want: what is asked of him in the end, why: what he gets from it
     hello     the professor, as one comes in and walks to his desk
     LECTURE   [{ text, draw }]: line by line. draw: how much of the sketch is on the board when the line is over (chalk() of board.js)
     sleepy    the last line. His voice drops and slows with it
     END       the end of the story: asks (what he wakes up to, the end of the very sentence at which he fell asleep), come (to the board),
               go, lamp, write (the goal line; touch: with a finger), done (the three lines for his answer), door, after (goals), exam (whoever talks to him then)
     back      what he says when one wakes up for the first time, and rules: whoever talks to him then hears this */
export const TEXT = {
  goals: { sit: 'Κάθισε στο άδειο θρανίο, δίπλα στον διάδρομο', listen: 'Άκου τον καθηγητή', on: 'Κάθισε στο θρανίο σου για να συνεχίσεις', talk: 'Μίλα σε όσους ξύπνησαν, ή κάθισε στο θρανίο σου',
    seated: 'Κοιμήσου ξανά για να συνεχίσεις, ή σήκω από το θρανίο σου',
    rest: 'Σήκω από το θρανίο σου και μίλα σε όσους ξύπνησαν', meet: 'Μίλα σε όσους ξύπνησαν' },
  chair: { verb: 'Κάθισε', first: 'Άδειο θρανίο', title: 'Το θρανίο σου', again: 'Κοιμήσου ξανά' },
  professor: 'Ο Καθηγητής', asleep: 'Κοιμάται βαθιά. Δεν ξυπνάει με τίποτα.',
  hello: ['Καλώς ήρθες. Μόλις αρχίσαμε.', 'Κάθισε εκεί πίσω, έχει ένα άδειο θρανίο.'],
  sleepy: 'Σκεφτείτε το λίγο.',
  back: 'Ξύπνησες; Δεν έχασες και πολλά.',
  rules: ['Κοιμούνται σχεδόν όλοι. Το έχω συνηθίσει.', 'Αν νυστάζεις ακόμα, κάθισε στο θρανίο σου.'],
  pass: 'ΒΑΣΗ'
};
export const WANTS = {
  lecture: { want: 'Ο καθηγητής έχει αρχίσει το μάθημα της Κ25. Θέλει να καθίσεις στο θρανίο σου και να τον ακούσεις.', why: 'Όταν καθίσεις, το μάθημα συνεχίζεται.' },
  listen: { want: 'Ο καθηγητής λέει με τι ασχολείται η Κ25. Εσύ κάθεσαι και ακούς.', why: 'Στο τέλος κάνει την ερώτηση που θα απαντήσεις εσύ.' },
  wait: { want: 'Έφτασες ως εκεί που είναι έτοιμο το παιχνίδι. Ο Κάμπος, πίσω από τη γέφυρα, φτιάχνεται ακόμα.', why: 'Η πρόοδός σου έχει σωθεί, και συνεχίζεις όταν βγει ο Κάμπος.' },
  sleep: { want: 'Στο Ναιόχι πας όταν σε παίρνει ο ύπνος στο θρανίο σου. Συνεχίζεις από εκεί που είχες μείνει.', why: 'Όποιον βοηθάς εκεί ξυπνάει εδώ, στην τάξη.' },
  board: { want: 'Ο καθηγητής ρώτησε αν υπάρχει μηχανή που απαντάει σωστά σε κάθε ερώτηση. Θέλει να γράψεις την απάντησή σου στον πίνακα.', why: 'Με την απάντησή σου τελειώνει το μάθημα.' },
  exam: { want: 'Το μάθημα τελείωσε. Η εξέταση της Κ25 γίνεται τώρα, στο αμφιθέατρο.', why: 'Αν περάσεις την εξέταση, πέρασες την Κ25.' }
};
export const END = {
  asks: '…σε κάθε ερώτηση;', come: 'Εσύ που μόλις ξύπνησες: τι λες; Έλα στον πίνακα.',
  go: 'Πήγαινε στον πίνακα και γράψε την απάντηση',
  lamp: { keys: 'Ζωγράφισε στο κουτί μια τρίτη λάμπα: σύρε την κιμωλία, ή κράτα το E', touch: 'Ζωγράφισε στο κουτί μια τρίτη λάμπα, με το δάχτυλό σου' },
  write: { keys: 'Γράψε δίπλα της ΔΕΝ ΓΝΩΡΙΖΩ: σύρε την κιμωλία, ή κράτα το E', touch: 'Γράψε δίπλα της ΔΕΝ ΓΝΩΡΙΖΩ, με το δάχτυλό σου' },
  later: 'Άσ’ το για λίγο',
  done: ['Σωστά. Μηχανή που απαντάει σωστά σε κάθε ερώτηση δεν υπάρχει.', 'Σε κάποιες ερωτήσεις, και η καλύτερη μηχανή λέει μόνο ΔΕΝ ΓΝΩΡΙΖΩ.', 'Το μάθημα τελείωσε. Η εξέταση είναι τώρα, στο αμφιθέατρο.'],
  door: 'Βγες στην αυλή: η εξέταση είναι τώρα, στο αμφιθέατρο', exam: 'Η εξέταση είναι τώρα, στο αμφιθέατρο. Η πόρτα του είναι έξω, στην αυλή.',
  after: 'Μίλα στην τάξη, ή κάθισε στο θρανίο σου'
};
export const LECTURE = [
  { text: 'Σε αυτό το μάθημα μιλάμε για μηχανές που απαντούν σε ερωτήσεις.', draw: 1 },
  { text: 'Τους κάνεις μια ερώτηση, και απαντούν ΝΑΙ ή ΟΧΙ.', draw: 3 },
  { text: 'Θα ξεκινήσουμε από τις πιο απλές.', draw: 4 },
  { text: 'Και στο τέλος θα απαντήσουμε σε κάτι δύσκολο.', draw: 4 },
  { text: 'Υπάρχει μηχανή που απαντάει σωστά σε κάθε ερώτηση;', draw: 5 }
];
