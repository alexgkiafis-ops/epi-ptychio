/* Every line spoken in the game. A list is said one by one, and starts over at the end.
   voice: how it sounds (src/audio/voice.js). No `who` means it is the pigeon's own thought.
   Course codes and names: official study guide 2025-26. No names of real people anywhere. */

export const COURSES = {
  k25: { code: 'Κ25', name: 'Θεωρία Υπολογισμού' },

  /* A shut door does not talk: there is a paper on it, and it says plainly that the class is not open yet (docs/rules.md). */
  k04: { code: 'Κ04', name: 'Εισαγωγή στον Προγραμματισμό', voice: 'paper', says: ['«Το μάθημα δεν άνοιξε ακόμα. Οι ασκήσεις παραδίδονται κανονικά.»'] },
  k08: { code: 'Κ08', name: 'Δομές Δεδομένων', voice: 'paper', says: ['«Το μάθημα δεν άνοιξε ακόμα. Όποιος βρει ομπρέλα στην αίθουσα, είναι του βοηθού.»'] },
  k17: { code: 'Κ17', name: 'Αλγόριθμοι και Πολυπλοκότητα', voice: 'paper', says: ['«Το μάθημα δεν άνοιξε ακόμα. Μη χτυπάτε, δεν είναι κανείς μέσα.»'] },
  k16: { code: 'Κ16', name: 'Δίκτυα Επικοινωνιών Ι', voice: 'paper', says: ['«Το μάθημα δεν άνοιξε ακόμα. Το Wi-Fi δεν πιάνει ούτε μέσα.»'] },
  k22: { code: 'Κ22', name: 'Λειτουργικά Συστήματα', voice: 'paper', says: ['«Το μάθημα δεν άνοιξε ακόμα. Ο προτζέκτορας κάνει ενημέρωση από την Τρίτη.»'] },
  k24: { code: 'Κ24', name: 'Προγραμματισμός Συστήματος', voice: 'paper', says: ['«Το μάθημα δεν άνοιξε ακόμα. Η προθεσμία της εργασίας δεν αλλάζει.»'] },
  k29: { code: 'Κ29', name: 'Σχεδίαση και Χρήση Βάσεων Δεδομένων', voice: 'paper', says: ['«Το μάθημα δεν άνοιξε ακόμα. Οι δηλώσεις ομάδων γίνονται στο χαρτί από κάτω.»'] },
  k01: { code: 'Κ01', name: 'Ανάλυση Ι', voice: 'paper', says: ['«Το μάθημα δεν άνοιξε ακόμα. Φέτος θα χρειαστούμε μεγαλύτερη αίθουσα.»'] },
  k06: { code: 'Κ06', name: 'Ανάλυση ΙΙ', voice: 'paper', says: ['«Το μάθημα δεν άνοιξε ακόμα. Ναι, χρειάζεται και η Ανάλυση Ι.»'] },
  office: { code: '', name: 'Γραμματεία', voice: 'office', says: [
    'Δεχόμαστε 11:00 με 11:05. Για το τι ώρα είναι, ρωτήστε τη Γραμματεία.',
    'Για να μπείτε χρειάζεται βεβαίωση ότι είστε έξω. Τη δίνουμε μέσα.',
    'Έχετε το νούμερο 3.141. Εξυπηρετούμε το 3.'
  ] }
};

/** What stops you at the edges of the yard, and what it says when you insist. `desks` and `gate` are added by src/world/yard.js,
    with the first line of `cleaner`: what they say depends on how much of the pile is left (desks.js, doors.js, guard.js). */
export const BARRIERS = {
  van: [
    { who: 'Χαρτί στο παρμπρίζ', voice: 'paper', text: '«Έρχομαι σε 5 λεπτά.»' },
    { text: 'Το χαρτί έχει κιτρινίσει. Κάτω δεξιά γράφει: Οκτώβριος 2009.' },
    { text: 'Παίρνεις το τηλέφωνο που αφήνει. Χτυπάει κάτι μέσα στο βαν.', sound: 'phone' },
    { text: 'Πέρασαν πέντε λεπτά. Το χαρτί εξακολουθεί να έχει δίκιο.' }
  ],
  cleaner: [
    { who: 'Φρουρός της Στοάς', voice: 'guard', text: 'Μόλις σφουγγάρισα.' },
    { who: 'Φρουρός της Στοάς', voice: 'guard', text: 'Δεν περνάει κανείς. Ούτε εγώ. Γι’ αυτό είμαι ακόμα εδώ.' },
    { who: 'Φρουρός της Στοάς', voice: 'guard', text: 'Έβγαλα τα θρανία για να κάνω την αίθουσα. Τώρα κάνω τη στοά, για να ξαναμπούν τα θρανία.' },
    { who: 'Φρουρός της Στοάς', voice: 'guard', text: 'Θρανίο δίνω μόνο σε όποιον είναι ξύπνιος. Οι άλλοι δεν μπορούν να υπογράψουν.' },
    { who: 'Φρουρός της Στοάς', voice: 'guard', text: 'Στεγνώνει. Από το πρωί. Μη ρωτάς ποιο.' }
  ],
  slip: [
    { who: 'Φρουρός της Στοάς', voice: 'guard', text: 'Ε! Πατημασιές!' },
    { who: 'Φρουρός της Στοάς', voice: 'guard', text: 'Πίσω. Στα στεγνά.' },
    { who: 'Φρουρός της Στοάς', voice: 'guard', text: 'Με τα παπούτσια; Σοβαρά τώρα;' },
    { who: 'Φρουρός της Στοάς', voice: 'guard', text: 'Τώρα πρέπει να το ξανακάνω από την αρχή.' }
  ]
};

/** Things you can look at. */
export const THINGS = {
  board: { name: 'Πίνακας ανακοινώσεων', verb: 'Διάβασε', says: [
    { who: 'Ανακοίνωση', voice: 'paper', text: 'Η εξέταση της Πέμπτης μεταφέρεται. Ζητούνται δύο άτομα με γερή μέση.' },
    { who: 'Μικρή αγγελία', voice: 'paper', text: 'Πωλούνται σημειώσεις Ανάλυσης. Σχεδόν αμεταχείριστες.' },
    { who: 'Απώλεια', voice: 'paper', text: 'Χάθηκε όρεξη για διάβασμα. Όποιος τη βρει, ας την κρατήσει.' },
    { who: 'Μικρή αγγελία', voice: 'paper', text: 'Ζητείται συγκάτοικος. Δεκτά και περιστέρια, χωρίς παπούτσια στο σπίτι.' }
  ] },
  parked: { name: 'Παρκαρισμένο', verb: 'Κοίτα', says: [
    { text: 'Κάτω από τρεις πινακίδες που απαγορεύουν τη στάθμευση. Τις έχει διαβάσει όλες.' },
    { text: 'Έχει τρεις κλήσεις στο τζάμι. Η τρίτη είναι για τις άλλες δύο.' }
  ] },
  guard: { name: 'Φρουρός της Στοάς', verb: 'Μίλα', barrier: 'cleaner' },
  note: { name: 'Χαρτί στο παρμπρίζ', verb: 'Διάβασε', barrier: 'van' }
};

/** Γιαγιά, on the kerb of the bed with the big trees (src/world/granny.js). In the order somebody needs it who knows nothing: who she is,
    what has happened, what is asked of him, where he goes. One fact in a line (docs/places/coast.md, 6.0).
    first: to whoever talks to her. Then she holds out the bag. then: as soon as he has taken it. turns: for whoever stays with her, one for
    each E, the last one from then on. goals: what the goal line says in the yard. */
export const GRANNY = {
  title: 'Γιαγιά', verb: 'Μίλα', bag: { title: 'Τσάντα', verb: 'Πάρε' },
  /* The user's own idea, 24/12/2026, final (docs/world.md, moment 0): she knows the other world and tells the plain truth about it, and the
     pigeon thinks she has lost it. No riddles: every word of hers turns out to be literally so. { me }: what the pigeon thinks. */
  first: [
    'Έλα, παιδί μου. Σου έφερα την τσάντα σου.',
    'Θα τη χρειαστείς. Χάλασε ο Παντογνώστης και σταμάτησαν τα τρένα.',
    'Είναι μια μηχανή που απαντάει ΝΑΙ ή ΟΧΙ σε όλα.',
    'Θα πας να τον φτιάξεις. Θα σου δείξω πώς.',
    { me: 'Μα τα τρένα δουλεύουν. Με το μετρό ήρθα.' }
  ],
  then: [
    'Πήγαινε τώρα στο μάθημα της Κ25. Είναι η πόρτα με το φως.',
    'Αν σε πάρει ο ύπνος, μην ντραπείς. Έτσι πας εκεί.',
    'Θα σε περιμένω πάνω στον λόφο, κάτω από το πεύκο.',
    { me: 'Η γιαγιά τα έχει χάσει λίγο. Πάω στο μάθημά μου.' }
  ],
  turns: [
    'Δεν με πιστεύεις. Δεν πειράζει, ούτε η μάνα σου με πίστευε.',
    'Παλιά έφτιαχνα εγώ όλες τις μηχανές εκεί. Με το χέρι.',
    'Το πλεκτό; Κασκόλ. Στον λόφο φυσάει.',
    'Πήγαινε, παιδί μου. Έφαγες, έτσι;'
  ],
  goals: { talk: 'Μίλα στη γιαγιά σου, στο παρτέρι δίπλα σου', bag: 'Πάρε την τσάντα από τη γιαγιά', door: 'Μπες στο μάθημα της Κ25: η πόρτα με το φως' },
  /* He has been there and is awake again. did: what she says once, of the last thing he has repaired (`lit` of src/courses/k25/land/country.js).
     back: whatever else she says then, one for each E, and then from the beginning. */
  did: {
    lighthouse: 'Άναψε ο φάρος. Σε είδα από την πλατεία.', tolls: 'Περνάνε πάλι κάρα από τη γέφυρα.', train: 'Σφύριξε το τρένο. Ωραία δουλειά, παιδί μου.',
    cable: 'Ανεβαίνει πάλι η καμπίνα. Μπράβο, παιδί μου.', lights: 'Άναψαν τα φώτα στο Οροπέδιο. Φαίνονται ως την πλατεία.'
  },
  back: ['Πώς πάει το μάθημα; Το κασκόλ πάντως μεγαλώνει.', 'Στην πλατεία σε περιμένω. Κι εδώ, όπως βλέπεις.', 'Αν φύγεις, εγώ θα θυμάμαι πού έμεινες.']
};

/** Buttons and labels. */
export const WORDS = {
  open: 'Άνοιξε', enter: 'Μπες', leave: 'Βγες', yard: 'Αυλή'
};
