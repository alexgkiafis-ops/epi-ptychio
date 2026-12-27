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

/** What stops you at the edges of the yard, and what it says when you insist.
    desks: the old pile across the way to the arcade. It has nothing to do with any class, nobody counts it, and it never gets lower. */
export const BARRIERS = {
  van: [
    { who: 'Χαρτί στο παρμπρίζ', voice: 'paper', text: '«Έρχομαι σε 5 λεπτά.»' },
    { text: 'Το χαρτί έχει κιτρινίσει. Κάτω δεξιά γράφει: Οκτώβριος 2009.' },
    { text: 'Παίρνω το τηλέφωνο που γράφει από κάτω. Κάτι χτυπάει μέσα στο βαν.', sound: 'phone' },
    { text: 'Πέρασαν πέντε λεπτά. Το χαρτί εξακολουθεί να έχει δίκιο.' }
  ],
  cleaner: [
    { who: 'Φρουρός της Στοάς', voice: 'guard', text: 'Μόλις σφουγγάρισα.' },
    { who: 'Φρουρός της Στοάς', voice: 'guard', text: 'Δεν περνάει κανείς. Ούτε εγώ. Γι’ αυτό είμαι ακόμα εδώ.' },
    { who: 'Φρουρός της Στοάς', voice: 'guard', text: 'Τα παλιά θρανία περιμένουν το φορτηγό. Ο οδηγός είπε ότι έρχεται σε πέντε λεπτά.' },
    { who: 'Φρουρός της Στοάς', voice: 'guard', text: 'Στεγνώνει από το πρωί. Από ποιο πρωί, μη με ρωτάς.' }
  ],
  desks: [
    { text: 'Παλιά θρανία, το ένα πάνω στο άλλο. Κλείνουν τον δρόμο για τη στοά.' },
    { text: 'Φτάνουν ως τα τρία μέτρα. Από εδώ δεν περνάω.' },
    { text: 'Σε ένα από αυτά κάποιος έχει χαράξει: «Φέτος τελειώνω. 1998».' }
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

/** Γιαγιά, on the kerb of the bed with the big trees (src/world/granny.js). Word for word as docs/script.md has it, «Αυλή»: whoever needs another
    line writes it there first.
    first: to whoever talks to her. Then she holds out the bag. then: as soon as he has taken it. turns: for whoever talks to her again, one for
    each E, the last one from then on. calls: after whoever goes to the class without it. book: what he thinks when he presses B before he has it. goals: what the goal line says in the yard. */
export const GRANNY = {
  title: 'Γιαγιά', verb: 'Μίλα', bag: { title: 'Τσάντα', verb: 'Πάρε' },
  /* The user's own idea, 24/12/2026, final (docs/world.md, moment 0): she knows the other world and speaks of it as of anything else, and the
     pigeon thinks that she has mixed something up. Every word of hers turns out to be literally so. { me }: what the pigeon thinks. */
  first: ['Καλώς το παιδί μου! Έφυγες τόσο βιαστικά που ξέχασες την τσάντα σου στο σπίτι.', 'Έλα, πάρ’ την, σου την έφερα εγώ. Σου έβαλα μέσα το βιβλίο για το μάθημα και λίγα κέρματα, να έχεις.'],
  then: ['Άντε, πήγαινε τώρα στο μάθημα, γιατί έχεις αργήσει.', 'Κι ύστερα έλα να με βρεις, γιατί από χθες έχουν κολλήσει όλες οι μηχανές και δεν ξέρουμε τι να κάνουμε.', { me: 'Ποιες μηχανές, βρε γιαγιά;' }, 'Άσ’ το τώρα, θα σου τα πω όλα μετά. Θα σε περιμένω στον λόφο, κάτω από το πεύκο.', { me: 'Ποιον λόφο λέει; Εδώ γύρω δεν έχει κανέναν λόφο.' }, { me: 'Μάλλον κάτι μπέρδεψε. Άσε, πάω στο μάθημα, γιατί έχω ήδη αργήσει.' }],
  calls: ['Στάσου, πού πας χωρίς την τσάντα σου; Την ξέχασες στο σπίτι και σου την έφερα.', 'Έλα να την πάρεις, γιατί έχει μέσα το βιβλίο για το μάθημα.'],
  book: 'Α, το βιβλίο το έχω στην τσάντα μου. Πρέπει να πάω να την πάρω από τη γιαγιά.',
  turns: ['Ακόμα εδώ είσαι; Άντε, πήγαινε στο μάθημα, έχεις αργήσει.', 'Βλέπεις εκείνη την πόρτα με το φως; Από εκεί θα μπεις.', 'Για πες μου, έφαγες τίποτα το πρωί ή έφυγες πάλι με άδειο στομάχι;', 'Πήγαινε εσύ στο μάθημά σου και μη με σκέφτεσαι. Εγώ θα κάτσω εδώ να πλέξω λίγο.'],
  goals: { talk: 'Μίλα στη γιαγιά σου, που σε περιμένει δίπλα στα δέντρα', bag: 'Πάρε την τσάντα σου από τη γιαγιά', door: 'Μπες στο μάθημα της Κ25 από την πόρτα με το φως' },
  /* What goes with a goal, for game.goal(text, { at, want, why }). bag: until he has it. door: the first time. again: he has been in the other country. Where that is by now, what
     is new there, and what comes when he has done all there is to do for now, src/courses/k25/sofar.js knows. */
  wants: {
    talk: { want: 'Ήρθε ως τη σχολή για να σε βρει πριν μπεις στο μάθημα.', why: 'Μάλλον κάτι σου έφερε.' },
    bag: { want: 'Την ξέχασες στο σπίτι και η γιαγιά σού την έφερε ως εδώ.', why: 'Έχει μέσα το βιβλίο για το μάθημα και λίγα κέρματα.' },
    door: { want: 'Το μάθημα έχει ήδη αρχίσει.', why: 'Δεν έχεις περάσει ακόμα την Κ25 και η εξέταση είναι σήμερα.' },
    again: { want: 'Αν ξανακοιμηθείς στο θρανίο σου, θα γυρίσεις στο χωριό.', why: 'Θα συνεχίσεις από εκεί που είχες μείνει.' },
    awake: { want: 'Στην τάξη ξύπνησαν ο Αργύρης και η Φανή.', why: 'Φαίνεται πως είδαν στον ύπνο τους το ίδιο μέρος με εσένα.' }
  },
  /* He has been there and is awake again, for the first time. told: she had said here that she would wait on the hill. new: he had walked past her. */
  woke: {
    told: ['Καλώς το παιδί μου! Σου το είχα πει ότι θα σε περιμένω στον λόφο, κι εκεί ήμουν, κάτω από το πεύκο.', { me: 'Μα πώς γίνεται, γιαγιά; Εσύ δεν ήσουν εδώ, στην αυλή, όλη την ώρα;' }, 'Ε, με πήρε κι εμένα λίγο ο ύπνος, εδώ που καθόμουν κι έπλεκα.'],
    new: ['Καλώς το παιδί μου! Βγήκες κιόλας από το μάθημα;', { me: 'Γιαγιά, εσύ δεν ήσουν πριν από λίγο στον λόφο, κάτω από το πεύκο;' }, 'Ε, με πήρε κι εμένα λίγο ο ύπνος, εδώ που καθόμουν κι έπλεκα.']
  },
  /* did: what she says then, once for each thing he has got going again, in the order of the road, one for each E (`lit` of
     src/courses/k25/land/country.js). back: every other time. */
  did: {
    lighthouse: 'Μπράβο σου για τον φάρο! Γύρισαν όλες οι βάρκες και ησυχάσαμε.', tolls: 'Κατέβηκε επιτέλους η γέφυρα και περνάει πάλι ο κόσμος. Μπράβο σου!', train: 'Έμαθα ότι ξεκίνησε το τρένο. Τα κατάφερες πάλι, μπράβο σου!',
    cable: 'Το έφτιαξες και το τελεφερίκ; Μπράβο σου! Εγώ με τα πόδια δεν θα ανέβαινα ποτέ ως εκεί πάνω.', lights: 'Είδα που άναψαν τα φώτα στο Οροπέδιο και χάρηκα πολύ. Μπράβο σου!'
  },
  back: 'Θες να ξαναπάς εκεί που ήσουν πριν; Πήγαινε μέσα, κάτσε στο θρανίο σου και κλείσε λίγο τα μάτια σου.',
  /* The scarf (docs/world.md, «Το κασκόλ»): a stripe for each region that is done, in the order of the road, by what of `lit` says so. She says
     nothing of it: it grows. */
  stripes: ['tolls', 'train', 'cable', 'lights', 'sun'],
  /* The end of the story. The lecture is over: she has finished it, and it is his. She tells it, he takes it, he goes to the exam, and she waits for him. */
  end: {
    wait: ['Το κασκόλ κοντεύει να τελειώσει. Πήγαινε πρώτα στον πίνακα, σε περιμένουν.'],
    first: ['Το κασκόλ τελείωσε. Είναι για σένα.', 'Στο αμφιθέατρο κάνει κρύο. Φόρεσέ το και πήγαινε να γράψεις.'],
    scarf: { title: 'Κασκόλ', verb: 'Πάρε' },
    turns: ['Σου πάει πολύ. Πήγαινε τώρα να γράψεις, κι εγώ εδώ θα είμαι.', 'Τα φώτα που άναψες φαίνονται ακόμα. Τα βλέπω από την πλατεία.', 'Έφαγες, έτσι; Με άδειο στομάχι δεν γράφει κανείς.'],
    asks: 'Σε περίμενα. Πώς πήγε η εξέταση;', passed: 'Πέρασες! Μπράβο, παιδί μου.', warm: 'Και το κασκόλ σού πάει πολύ. Κράτα το, κάνει κρύο.',
    after: ['Νύχτωσε εκεί. Κοιμούνται όλοι με αναμμένα φώτα, χάρη σε σένα.', 'Αν θέλεις να τους δεις, κάθισε πάλι στο θρανίο σου.', 'Έλα όποτε θέλεις. Εδώ είμαι.'],
    goals: { board: 'Μπες στην Κ25: ο καθηγητής σε περιμένει στον πίνακα', talk: 'Μίλα στη γιαγιά σου: τελείωσε το κασκόλ', scarf: 'Πάρε το κασκόλ από τη γιαγιά', hall: 'Πήγαινε στο αμφιθέατρο: η πράσινη πόρτα πριν από τη στοά', back: 'Μίλα στη γιαγιά σου, στο παρτέρι', free: 'Γράψε άλλο φύλλο στο αμφιθέατρο, ή γύρνα στην Κ25' },
    wants: {
      board: { want: 'Ο καθηγητής σε περιμένει στον πίνακα της Κ25. Θέλει την απάντησή σου στην ερώτησή του.', why: 'Με την απάντησή σου τελειώνει το μάθημα.' },
      talk: { want: 'Η γιαγιά σου τελείωσε το κασκόλ που έπλεκε. Θέλει να σου το δώσει πριν από την εξέταση.', why: 'Στο αμφιθέατρο κάνει κρύο.' },
      hall: { want: 'Το μάθημα τελείωσε. Η εξέταση της Κ25 γίνεται τώρα, στο αμφιθέατρο.', why: 'Αν περάσεις την εξέταση, πέρασες την Κ25.' },
      back: { want: 'Η γιαγιά σου σε περίμενε όσο έγραφες. Θέλει να μάθει πώς πήγε η εξέταση.', why: 'Θα σου δείξει τι κατάφερες από την αρχή ως εδώ.' }
    }
  }
};

/** The one who makes the game (src/world/maker.js, and src/trials, where he is too). He alone says that it is one (docs/script.md, «Ο Δημιουργός και οι Δοκιμές»). The user, 27/12/2026, of what he said before: «sounds so weird»,
    «nobody ever assumed it is graded», «would rather he just say a longer sentence». So he talks: whole sentences, as long as one would say them, nothing that nobody has asked, and where he has nothing to say he says nothing.
    first, ask: the first time one talks to him, and the question that ends it. again: every later time only that. lost: the floor did not come. page: on the sheet while it takes long.
    back: whoever comes back the first time. floor: the same words over there. comes: as one arrives there the first time. Later nothing is said, neither here nor there. */
export const MAKER = {
  first: ['Γεια! Μισό λεπτό να τελειώσω αυτό το δέντρο, γιατί το έχω σβήσει ήδη τρεις φορές.', 'Να σου πω, σου αρέσουν οι γρίφοι; Έχω φτιάξει μερικούς για ένα παιχνίδι και δεν ξέρω αν είναι καλοί.'],
  ask: 'Θέλεις να τους δοκιμάσεις και να μου πεις αν σου άρεσαν;', again: 'Γεια! Θες να πάμε να δοκιμάσεις τους γρίφους;',
  answers: ['Ναι, πάμε!', 'Όχι τώρα, ίσως μετά.'], no: 'Εντάξει, αν θες κάποια άλλη στιγμή, πες μου.', lost: 'Κάτσε, δεν φορτώνει, μάλλον κόπηκε το ίντερνετ.', page: 'Γυρίζω σελίδα…',
  back: ['Ευχαριστώ που ήρθες, ήθελα πολύ να τους δει και κάποιος άλλος.'],
  /* The task line, for as long as one talks with him: what the yard asks would not fit then. */
  goals: { hear: { text: 'Άκου τον Δημιουργό' }, answer: { text: 'Απάντησε στον Δημιουργό' } },
  floor: {
    comes: [['Το καθένα από αυτά τα πατώματα έχει άλλον γρίφο. Πάτα πάνω σε όποιο θες.']],
    ask: 'Θες να γυρίσουμε στην αυλή;', answers: ['Ναι, πάμε πίσω.', 'Θα μείνω λίγο ακόμα.'], no: 'Ωραία, πες μου όταν θες να φύγουμε.'
  }
};

/** Buttons and labels. */
export const WORDS = {
  hall: 'Αμφιθέατρο', open: 'Άνοιξε', enter: 'Μπες', leave: 'Βγες', yard: 'Αυλή'
};
