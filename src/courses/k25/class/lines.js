/* What is said and written in the classroom of Κ25 (docs/world.md, moments 1 and «Ξυπνάς επίτηδες»). The rest is with whoever sits there (seats.js) and on
   the board (board.js).
     goals     what the goal line says: sit (the first time), listen, go on (he has been there and nobody is awake yet), talk (somebody is)
     hello     the professor, as one comes in and walks to his chair
     LECTURE   [{ text, draw }]: line by line. draw: how much of the sketch is on the board when the line is over (chalk() of board.js)
     sleepy    the last line. His voice drops and slows with it
     back      what he says when one wakes up for the first time, and rules: whoever talks to him then hears this */
export const TEXT = {
  goals: { sit: 'Κάθισε στην άδεια καρέκλα, στην τελευταία σειρά', listen: 'Άκου τον καθηγητή', on: 'Κάθισε στην καρέκλα σου να συνεχίσεις', talk: 'Μίλα σε όσους ξύπνησαν, ή κάθισε να συνεχίσεις' },
  chair: { verb: 'Κάθισε', first: 'Άδεια καρέκλα', title: 'Η καρέκλα σου' },
  professor: 'Ο Καθηγητής', asleep: 'Κοιμάται βαθιά. Δεν ξυπνάει με τίποτα.',
  hello: ['Καλώς ήρθες. Μόλις αρχίσαμε.', 'Τα θρανία είναι ακόμα έξω. Κάθισε στην άδεια καρέκλα, πίσω.'],
  sleepy: 'Σκεφτείτε το με την ησυχία σας.',
  back: 'Καλώς τον. Δεν έχασες τίποτα: στην ίδια πρόταση είμαι.',
  rules: ['Όποιος ξυπνάει φέρνει το θρανίο του από την αυλή.', 'Αν νυστάξεις πάλι, δεν πειράζει. Το μάθημα θα σε περιμένει.'],
  pass: 'ΒΑΣΗ',
  argyris: ['Σελίδα ένα. Δεν βιάζομαι.', 'Από εδώ φαίνεται όλος ο πίνακας. Από τον φάρο φαινόταν μόνο θάλασσα.', 'Ο φάρος φέγγει μόνος του. Εγώ απλώς τον κοίταζα.']
};
export const LECTURE = [
  { text: 'Εδώ μιλάμε για μηχανές που απαντούν σε ερωτήσεις.', draw: 1 },
  { text: 'Η μηχανή διαβάζει μια ερώτηση και απαντάει ΝΑΙ ή ΟΧΙ.', draw: 3 },
  { text: 'Θα αρχίσουμε από τις πιο απλές.', draw: 4 },
  { text: 'Στο τέλος θα ρωτήσουμε κάτι μεγάλο.', draw: 4 },
  { text: 'Υπάρχει μηχανή που απαντάει σωστά σε κάθε ερώτηση;', draw: 5 }
];
