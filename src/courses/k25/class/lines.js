/* What is said and written in the classroom of Κ25, word for word as docs/script.md has it («Αίθουσα»): whoever needs another line writes it there first.
   The rest is with whoever sits there (seats.js) and on the board (board.js). Nobody here knows of the other country, and nobody speaks of desks:
   everybody has one. Only the goal card, which is the game's own voice, names it and what is not built yet.
     goals     what the goal line says: sit (the first time), listen, on (he has been there), seated (he has just woken up at his desk, and one E
               takes him back), and when the other country has nothing more to do for now: rest (at his desk), meet (on his feet)
     WANTS     what goes with a goal, for game.goal(text, { at, want, why }): lecture (until he sits), sleep (from the lecture on; where he goes by now, and what is new there: asleep() of ../sofar.js), wait (nothing more
               is built over there: ../sofar.js), board, exam. want: what is asked of him in the end, why: what he gets from it, if there is more to say than the goal does
     hello     the professor, as one comes in and walks to his desk
     LECTURE   [{ text, draw }]: line by line. draw: how much of the sketch is on the board when the line is over (chalk() of board.js)
     sleepy    the last line. His voice drops and slows with it
     END       the end of the story: asks (what he wakes up to, the end of the very sentence at which he fell asleep), come (to the board),
               go, lamp, write (the goal line; touch: with a finger), done (the three lines for his answer), door, after (goals), exam (whoever talks to him then)
     back      what he says when one wakes up for the first time, and rules: whoever talks to him then hears this. waking: in place of the first of them, once more than three are awake
   named gives each part of a lesson its own name, so it can be rewritten or moved between visits. */
import { named } from '../lines.js';

export const TEXT = {
  goals: { sit: 'Κάθισε στο άδειο θρανίο', listen: 'Άκου τον καθηγητή', on: 'Κάθισε στο θρανίο σου για να ξανακοιμηθείς',
    seated: 'Σήκω από το θρανίο σου',
    rest: 'Σήκω από το θρανίο σου και μίλα σε όσους ξύπνησαν', meet: 'Μίλα σε όσους ξύπνησαν' },
  chair: { verb: 'Κάθισε', first: 'Άδειο θρανίο', title: 'Το θρανίο σου', again: 'Κοιμήσου ξανά', up: 'Σήκω' },
  professor: 'Ο Καθηγητής', asleep: 'Κοιμάται τόσο βαθιά που ούτε με άκουσε. Καλά, ας κοιμηθεί λίγο ακόμα.',
  hello: ['Καλώς ήρθες. Μόλις αρχίσαμε.', 'Κάθισε εκεί πίσω, έχει ένα άδειο θρανίο.'],
  sleepy: 'Μη μου απαντήσετε αμέσως. Σκεφτείτε το λίγο, με την ησυχία σας.',
  back: 'Α, ξύπνησες; Μην ανησυχείς, δεν έχασες και πολλά.',
  rules: ['Μη σε νοιάζει που σε πήρε ο ύπνος. Σχεδόν όλοι κοιμούνται, το έχω συνηθίσει πια.', 'Αν νυστάζεις ακόμα, κάτσε λίγο στο θρανίο σου, δεν με πειράζει.'], waking: 'Επιτέλους, αρχίζετε και ξυπνάτε! Είχα αρχίσει να πιστεύω ότι μιλάω μόνος μου.',
  pass: 'ΒΑΣΗ'
};
export const WANTS = {
  lecture: { want: 'Το μάθημα έχει ήδη αρχίσει.' },
  wait: { want: 'Ο Αργύρης και η Φανή ξύπνησαν κι αυτοί.', why: 'Φαίνεται πως είδαν στον ύπνο τους το ίδιο μέρος με εσένα.' },
  sleep: { want: 'Μόλις σε πάρει ο ύπνος, θα γυρίσεις στο χωριό.', why: 'Θα συνεχίσεις από εκεί που είχες μείνει.' },
  rise: { want: 'Όποτε θελήσεις να γυρίσεις στο χωριό, μπορείς να ξανακαθίσεις εδώ και να κοιμηθείς.', why: 'Θα συνεχίσεις από εκεί που είχες μείνει.' },
  board: { want: 'Ο καθηγητής ρώτησε αν υπάρχει μηχανή που απαντάει σωστά σε όλα. Θέλει να γράψεις την απάντησή σου στον πίνακα.', why: 'Με την απάντησή σου τελειώνει το μάθημα.' },
  exam: { want: 'Το μάθημα τελείωσε. Η εξέταση της Κ25 γίνεται τώρα, στο αμφιθέατρο.', why: 'Αν περάσεις την εξέταση, πέρασες την Κ25.' }
};
export const END = {
  asks: '…σωστά σε όλα;', come: 'Εσύ που μόλις ξύπνησες: τι λες; Έλα στον πίνακα.',
  go: 'Πήγαινε στον πίνακα και γράψε την απάντηση',
  lamp: { keys: 'Ζωγράφισε στο κουτί μια τρίτη λάμπα: σύρε την κιμωλία, ή κράτα το E', touch: 'Ζωγράφισε στο κουτί μια τρίτη λάμπα, με το δάχτυλό σου' },
  write: { keys: 'Γράψε δίπλα της ΔΕΝ ΓΝΩΡΙΖΩ: σύρε την κιμωλία, ή κράτα το E', touch: 'Γράψε δίπλα της ΔΕΝ ΓΝΩΡΙΖΩ, με το δάχτυλό σου' },
  later: 'Άσ’ το για λίγο',
  done: named({ impossible: 'Σωστά. Μηχανή που απαντάει σωστά σε όλα δεν υπάρχει.', unknown: 'Σε κάποιες ερωτήσεις, και η καλύτερη μηχανή λέει μόνο ΔΕΝ ΓΝΩΡΙΖΩ.', exam: 'Το μάθημα τελείωσε. Η εξέταση είναι τώρα, στο αμφιθέατρο.' }),
  door: 'Βγες στην αυλή: η εξέταση είναι τώρα, στο αμφιθέατρο', exam: 'Η εξέταση είναι τώρα, στο αμφιθέατρο. Η πόρτα του είναι έξω, στην αυλή.',
  after: 'Μίλα στην τάξη, ή κάθισε στο θρανίο σου'
};
export const LECTURE = [
  { text: 'Λοιπόν, σε αυτό το μάθημα θα ασχοληθούμε με μηχανές που τους κάνεις μια ερώτηση και σου απαντάνε.', draw: 1 },
  { text: 'Μη φανταστείτε μεγάλες κουβέντες, θα απαντάνε μόνο με ένα ΝΑΙ ή με ένα ΟΧΙ.', draw: 3 },
  { text: 'Θα ξεκινήσουμε από τις πιο απλές μηχανές και σιγά σιγά θα πάμε στις πιο δύσκολες.', draw: 4 },
  { text: 'Και θέλω ως το τέλος να μπορείτε να μου απαντήσετε σε μια ερώτηση που είναι πιο δύσκολη απ’ όσο ακούγεται.', draw: 4 },
  { text: 'Υπάρχει μηχανή που απαντάει σωστά σε όλα;', draw: 5 }
];
