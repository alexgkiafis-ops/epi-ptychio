/* Every word that is said in the Κάμπος, station by station in the order of the way, word for word as docs/script-plain.md has it. The rules for a line are at the top of
   docs/script.md. Whoever needs another line writes it there first, and then here: test/script-plain.test.js compares the two.
   Each waits for E. EXIT.whistle is split at the throw. A list is said one after the other, by whom the station says, or [who, text]: null is what the pigeon thinks. Whoever talks can be seen.
   A list of [line, line…] after a wrong answer: the first time, the second, the third.
   Never more than 45 words before the player does something again, and never more than 14 in a line: test/plain.test.js counts them.
   named gives each part of a lesson or introduction its own name, so it can be rewritten or moved between visits. */
import { named } from '../lines.js';

/* ---------- What there is to do ----------
   text: what he does now. want: how it is to be in the end, in words of somebody who has never heard of circles and arrows. why: what he gets from it. play.js says when */
const G = (text, want, why) => ({ text, want, why });
const TOWER = ['Θέλουμε να φτάσουμε στον πύργο, να δούμε γιατί δεν απαντάει. Πρώτα με το τρένο ως το Βουνό.', 'Στο Βουνό πάνε μόνο οι γραμμές του τρένου. Δρόμος δεν υπάρχει.'], COMES = ['Να μπει το τρένο στον σταθμό.', 'Με αυτό θα πάμε στο Βουνό.'];
const ORDER = 'Να μπαίνουν τα τρένα με τους επιβάτες μπροστά και το φορτίο πίσω.', YES = ['ΝΑΙ, αν η σειρά των βαγονιών είναι σωστή.', 'Τότε το σήμα ανάβει πράσινο και μπαίνει το τρένο.'];
const ONLY = [TOWER[0], 'Μόνο με αυτό το τρένο πάμε στο Βουνό, και στέκεται έξω από τον σταθμό.'], TAKES = 'Κάθε κύκλος θέλει ένα βέλος a και ένα b. Αλλιώς το σήμα ρωτάει πάλι τον πύργο.';
const TELL = ['Να πούμε στο Βουνό ποια τρένα δεχόμαστε: μπροστά επιβάτες, πίσω φορτίο.', 'Μόλις το μάθει, ανάβει πράσινο για το Βουνό.'], SIGNS = 'Να δεις ποια τρένα βγαίνουν από αυτό που γράφει η ταμπέλα.', WHICH = 'Έτσι θα ξέρεις ποιο σημάδι να βάλεις.';
const LEAVE = 'Να φύγουμε για το Βουνό.', BACK = ['Όσα τρένα μπήκαν, να μπορούν και να βγουν.', 'Βγαίνουν με την όπισθεν, κι έτσι το σήμα τα βλέπει ανάποδα.'], ROUND = ['Να διαβάζουμε κάθε τρένο από το τέλος προς την αρχή.', 'Έτσι το βλέπει το σήμα όταν βγαίνει.'];
const BEGIN = ['Κάθε τρένο να ξεκινάει από εκεί που τελείωνε πριν.', 'Όσα τρένα μπήκαν, τελείωσαν σε έναν από αυτούς τους δύο κύκλους.'], LAMP = ['Στο σιλό όσα τρένα έχουν μόνο φορτίο, στο Βουνό όλα τα άλλα.', 'Το δικό μας έχει και επιβάτες, άρα θέλει το φως για το Βουνό.'];
const LIGHT = ['Να ανάψει το φως για το Βουνό.', 'Χωρίς αυτό ο μηχανοδηγός δεν περνάει.'], WHEAT = ['Να φορτώσει το τρένο σιτάρι.', 'Μετά φεύγουμε για το Βουνό.'], PEBBLES = ['Να μπουν στο βαγόνι όσα σακιά κατέβηκαν.', 'Τότε ο Τάσος αφήνει το τρένο να φύγει.'];
const OFF = ['Το Βουνό άναψε πράσινο. Το τρένο ξεκινάει μόλις σφυρίξεις.', 'Το σήμα άναψε πράσινο.', 'Το σιτάρι φορτώθηκε, και για το Βουνό έχει πράσινο.'], BOARD = 'Μπες στο τρένο, στο ανοιχτό βαγόνι', BLOW = 'Σφύριξε, να ξεκινήσει το τρένο', REST = G('Ξεκουράσου ώσπου να σταματήσει το τρένο', ...TOWER);
export const GOALS = {
  /* go: nobody knows anything about the train yet, and no word here gives it away. ask: he has seen it stand there. red: the driver or the signal has told him why */
  road: { go: G('Πήγαινε στον σταθμό, να πάρουμε το τρένο', ...TOWER), ask: G('Ρώτα στην αποβάθρα γιατί το τρένο δεν μπαίνει στον σταθμό', ...ONLY), red: G('Ρώτα στην αποβάθρα γιατί το σήμα μένει κόκκινο', ...ONLY) },
  entry: {
    go: G('Πήγαινε στο σχέδιο του σήματος, απέναντι από την αποβάθρα', ...COMES),
    /* he is the signal himself: five small trains. eye: the fourth and the fifth go by as the signal sees them */
    lever: G('Πιάσε τον μοχλό, δίπλα στην πινακίδα «Σωστή σειρά;»', ORDER, 'Πρώτα αποφασίζεις εσύ, για πέντε μικρά τρένα. Μετά θα αποφασίζει το σήμα.'), judge: n => G(`Απάντησε με τον μοχλό: μπαίνει αυτό το μικρό τρένο; (${n} από 5)`, ORDER, 'Μπαίνει αν κανένας επιβάτης δεν είναι πίσω από φορτίο. Αλλιώς μένει έξω.'), eye: G('Δες: το μικρό τρένο περνάει, ένα βαγόνι τη φορά', ORDER, 'Έτσι το βλέπει το σήμα. Στο τέλος απαντάς εσύ.'),
    stand: G('Στάσου στον κύκλο «Χωρίς φορτίο»', ORDER, 'Αλλιώς ο γερανός δεν φτάνει το φορτίο.'),
    tap: G('Πάτα το βέλος b, και μετά τον κύκλο όπου πάει', ORDER, TAKES),   /* the first one, for whoever has a phone */
    take: (letter, name) => G(`Πιάσε το βέλος ${letter}, δίπλα στον κύκλο «${name}»`, ORDER, TAKES),
    lay: (asks, to = null) => G(!to ? 'Βάλε το σε έναν κύκλο, ή σε άδεια θέση για καινούργιο' : to === 'fresh' ? 'Βάλε το σε μια άδεια θέση' : `Βάλε το στον κύκλο «${CIRCLES[to]}»`, asks, 'Αν δεν αλλάζει τίποτα, ίδιος κύκλος. Αν αλλάζει, άλλος, κι αν λείπει, καινούργιος.'),   /* to: grandma has said where, the third time */
    finals: [G('Κάνε διπλό έναν κύκλο που παίρνει ΝΑΙ', ...YES), G('Κάνε διπλό και τον άλλον κύκλο που παίρνει ΝΑΙ', ...YES)], comes: G('Δες: το τρένο μπαίνει', ...COMES)
  },
  wire: {
    go: G('Πήγαινε στον τηλέγραφο, στον τοίχο της αποθήκης', 'Να ανάψει πράσινο και για το Βουνό.', 'Το κόκκινο το κρατάει το Βουνό. Από χθες μας ρωτάει κάτι στον τηλέγραφο.'),
    /* the four small lines: first the one with the star, then the others in any order. n: how many remain */
    star: G('Περπάτα τη μικρή γραμμή με την ταμπέλα a*', 'Να πούμε στο Βουνό ποια τρένα δεχόμαστε, όλα μαζί.', 'Ένα ένα δεν τελειώνουν ποτέ. Με τα σημάδια τα γράφεις όλα μαζί.'), try: n => G(n === 1 ? 'Περπάτα και την τελευταία μικρή γραμμή' : `Περπάτα και τις άλλες ${n === 3 ? 'τρεις' : 'δύο'} μικρές γραμμές`, SIGNS, 'Με αυτά τα σημάδια θα γράψεις στον τηλέγραφο. Αν τα ξέρεις, γράψε τώρα.'),
    begin: G('Στάσου στην αρχή της μικρής γραμμής, αριστερά', SIGNS, WHICH), walk: G('Περπάτα πάνω στη μικρή γραμμή ως την άκρη', SIGNS, WHICH), straight: G('Πήγαινε στην αρχή και πέρνα ίσια, χωρίς γύρο', SIGNS, 'Να δεις τι βγαίνει όταν δεν κάνεις κανέναν γύρο.'), round: G('Κάνε και έναν γύρο στο αστέρι', SIGNS, 'Αλλιώς δεν βλέπεις τι κάνει το *.'), write: G('Γράψε στον τηλέγραφο ποια τρένα δεχόμαστε', ...TELL), fix: G('Διόρθωσε αυτό που έγραψες στον τηλέγραφο', 'Ή περπάτα το πρώτα: η μεγάλη γραμμή δίπλα είναι αυτό που έγραψες.', TELL[1]), trial: G('Δες: τι τρένο βγαίνει από αυτό που έγραψες', ...TELL),
    back: G('Γύρνα στη Λένα, στην αποβάθρα', LEAVE, 'Πήγε να πει στον μηχανοδηγό ότι άναψε πράσινο.'), paper: G('Δείξε στη Λένα πώς βρίσκεις τους κύκλους', 'Να μπορεί να φτιάξει μόνη της το επόμενο σήμα που θα κολλήσει.', 'Εσύ φεύγεις με το τρένο, κι αυτή μένει στον σταθμό.')
  },
  hour: {
    go: G('Πήγαινε στους Ρολογάδες, από το πέρασμα των γραμμών', 'Να γράφει η πινακίδα 7:12, την ώρα που δείχνει το ρολόι.', 'Ο μηχανοδηγός δεν φεύγει πριν από την ώρα της πινακίδας, και το ρολόι κόλλησε.'),
    hang: G('Κρέμασε την πινακίδα «7:12» κάτω από το ρολόι της αποβάθρας', 'Να γράφει η πινακίδα 7:12, την ώρα που δείχνει το ρολόι.', 'Ο μηχανοδηγός φεύγει μόλις η πινακίδα γράψει την ώρα του ρολογιού.')
  },
  exit: {
    board: G(BOARD, LEAVE, OFF[0]), blow: G(BLOW, LEAVE, OFF[0]), ride: G('Δες: το σήμα διαβάζει το τρένο από πίσω', LEAVE, 'Αν ανάψει ΝΑΙ, το τρένο βγαίνει.'),
    go: G('Κατέβα και πήγαινε δίπλα στον δρόμο, για το δεύτερο σχέδιο', ...BACK), there: G('Πήγαινε δίπλα στον δρόμο, για το δεύτερο σχέδιο', ...BACK), copy: G('Αντίγραψε εδώ το πρώτο σχέδιο', ...BACK),
    turn: [G('Γύρνα ανάποδα ένα βέλος ανάμεσα σε δύο κύκλους', ...ROUND), G('Γύρνα ανάποδα και το άλλο βέλος', ...ROUND)],
    away: G('Βγάλε τον κύκλο «Λάθος σειρά»', ROUND[0], 'Κανένα βέλος δεν πάει πια εκεί από άλλον κύκλο.'), begin: G('Βάλε έναν καινούργιο κύκλο με το >', BEGIN[0], 'Οι διπλοί είναι δύο, και το > δείχνει μόνο έναν κύκλο.'), start: [G('Βάλε ένα βέλος ε σε διπλό κύκλο', ...BEGIN), G('Βάλε και το άλλο βέλος ε στον άλλον διπλό κύκλο', ...BEGIN)],
    single: G('Άφησε διπλό μόνο τον κύκλο όπου ξεκινούσαν πριν τα τρένα', 'Διπλός να μείνει μόνο ο «Χωρίς φορτίο».', 'Κάθε τρένο τελειώνει τώρα εκεί που ξεκινούσε πριν.'),
    trial: G('Δες: το φανάρι διαβάζει το abb', BACK[0], 'Αν ανάψει ΝΑΙ, φεύγουμε.')
  },
  switch: {
    board: G(BOARD, LEAVE, OFF[1]), blow: G(BLOW, LEAVE, OFF[1]), ride: REST, go: G('Κατέβα και πήγαινε στα δύο σχέδια, δίπλα στις γραμμές', ...LIGHT), there: G('Πήγαινε στα δύο σχέδια, δίπλα στις γραμμές', ...LIGHT),
    finals: [G('Κάνε διπλό έναν κύκλο για το Βουνό', ...LAMP), G('Κάνε διπλό και τον άλλον κύκλο για το Βουνό', ...LAMP)]
  },
  silo: {
    go: G('Πήγαινε στη στάση, λίγο πιο κάτω στις γραμμές', ...WHEAT), talk: G('Μίλα στον Τάσο, στη στάση', ...WHEAT), floor: G('Πήγαινε στο σχέδιο, μπροστά στη στάση', 'Να βρούμε γιατί η μηχανή του σιλό κάνει λάθος.', 'Ο Τάσος δεν αφήνει το τρένο να φύγει αν λείπουν σακιά.'),
    fool: G('Βρες μια λέξη όπου η μηχανή απαντάει λάθος', 'Να πει ΝΑΙ κι ας έμεινε σακί στη ράμπα.', 'Έτσι θα δούμε τι δεν μπορεί να κάνει.'), grow: G('Βάλε τον κύκλο «3»', 'Να μετράει και τρία σακιά.', 'Στα τρία μπερδεύτηκε, γιατί δεν είχε κύκλο για αυτά.'),
    again: G('Βρες πάλι μια λέξη όπου απαντάει λάθος', 'Να δούμε αν φτάνει ένας κύκλος παραπάνω.', 'Αν φτάνει, ο Τάσος φορτώνει και φεύγουμε.'), ramp: G('Μίλα στον Τάσο, στη ράμπα με τα σακιά', ...WHEAT),
    round: G('Στείλε το φανάρι στον γύρο, όσες φορές θέλεις', 'Να δούμε τι απαντάει η μηχανή όταν ο γύρος γίνεται πολλές φορές.', 'Αυτό θα γράψει το γράμμα για το Βουνό.'),
    letter: G('Γράψε το γράμμα του Τάσου για το Βουνό', 'Να εξηγήσουμε γιατί κανένα τέτοιο σχέδιο δεν μετράει όσα σακιά κι αν έρθουν.', 'Στο Βουνό θα ρωτήσουν γιατί τα μετράει ο Τάσος και όχι η μηχανή.'),
    put: n => G(`Βάλε ένα πετραδάκι για κάθε σακί που κατεβαίνει (${n} από 5)`, ...PEBBLES), take: n => G(`Βγάλε ένα πετραδάκι για κάθε σακί που μπαίνει (${n} από 5)`, ...PEBBLES)
  },
  leave: { board: G('Μπες στο τρένο για το Βουνό, στο ανοιχτό βαγόνι', TOWER[0], OFF[2]), blow: G(BLOW, TOWER[0], OFF[2]), ride: REST }
};

/* ---------- From the bridge to the station ---------- */
/** Before they get to the station nobody knows that something is wrong with the train, neither he nor grandma (the user, 26/12/2026): no line, no goal, no picture and no slip of paper says so.
    bridge: at its end, with the Mountain and the Tower over the wheat, and no train in the picture. seen: as soon as he has got to the station, from whatever side: first he sees it himself, then grandma, if she is
    beside him. early: he goes to the train first, and nobody gets on. window: the second time one sees the scarecrow. lena: at the western end of the platform. With the second line one sees the signal and the
    train behind it, with the last the drawing with its one circle */
export const ROAD = {
  bridge: ['Για τον πύργο περνάμε από το μοβ βουνό. Ως εκεί πάμε με τρένο.'], seen: named({ train: [null, 'Το τρένο στέκεται έξω από τον σταθμό, μπροστά σε κόκκινο.'], ask: ['granny', 'Κόλλησε κι αυτό; Πάμε να ρωτήσουμε.'] }),
  early: { driver: 'Έχω κόκκινο από χθες. Χωρίς πράσινο δεν μπαίνω στον σταθμό.', window: ['Ήρθαμε από το Βουνό. Έξω από τον σταθμό δεν ανοίγουν οι πόρτες.', 'Από χθες βλέπω μόνο αυτό το σκιάχτρο.'], board: 'Μην ανεβείς ακόμα. Πρώτα θα κατέβει ο κόσμος, στον σταθμό.' },
  lena: named({ hello: ['lena', 'Γεια σας! Εγώ προσέχω τον σταθμό, ώσπου να γυρίσει η σταθμάρχισσα.'], signal: ['lena', 'Το σήμα ρωτάει τον πύργο για κάθε βαγόνι. Από χθες περιμένει απάντηση.'],
    drawing: ['granny', 'Όταν το έστησα, αποφάσιζε μόνο του. Πού είναι το σχέδιό του;'], where: ['lena', 'Απέναντι, δίπλα στις γραμμές. Του έμεινε ένας κύκλος.'] }),
  again: 'Το σχέδιο είναι απέναντι, δίπλα στις γραμμές. Έρχομαι κι εγώ.'
};

/* ---------- The signal: which trains come in ---------- */
/** what his circles are called: `clear` is there from the beginning, and each other one has its name from the first arrow that led to it */
export const CIRCLES = { clear: 'Χωρίς φορτίο', cargo: 'Με φορτίο', mess: 'Λάθος σειρά' };
const SAME = 'Δεν αλλάζει τίποτα, άρα το βέλος γυρίζει στον ίδιο κύκλο.', NEEDLESS = ['granny', 'Θα δούλευε κι έτσι, αλλά δεν χρειάζεται: από εδώ και πέρα δεν αλλάζει τίποτα.'], BEHIND = ['lena', 'Έτσι μπαίνουν τρένα με επιβάτες πίσω, εκεί που ξεφορτώνει ο γερανός.'];
export const ENTRY = {
  asks: 'Σωστή σειρά;', sign: ['Μπροστά οι επιβάτες, πίσω το φορτίο.', 'a: φορτίο · b: επιβάτες'],
  /* as soon as he is at the drawing. With the first line one sees the crane, with the second the small line, the board and its lever */
  hello: named({ crane: ['lena', 'Το φορτίο πρέπει να είναι πίσω: εκεί το ξεφορτώνει ο γερανός.'], lever: ['granny', 'Εδώ το δοκίμαζα, με μικρά τρένα. Πρώτα αποφάσισε εσύ ποια μπαίνουν.'] }),
  /* He is the signal himself. word: what the small train is, and TRAINS says in which order they come. no: what Lena sees when he has answered wrong, and she lets them in. letters: when the first one stands there.
     eye: before the fourth. look: grandma, the second time. together: the third, and then only that button is left. over: when the fifth has gone */
  judge: {
    yes: 'ΝΑΙ, μπαίνει', no: 'ΟΧΙ, μένει έξω', more: 'Ξανά', empty: 'η κενή λέξη: κανένα βαγόνι', letters: 'Κάθε βαγόνι είναι ένα γράμμα: η λέξη αρχίζει από τη μηχανή.', eye: 'Το σήμα τα βλέπει αλλιώς: ένα βαγόνι τη φορά.',
    wrong: {
      bba: 'Αυτό μπαίνει: επιβάτες μπροστά, φορτίο πίσω, όπως το μεγάλο.', ab: 'Όχι αυτό! Έχει επιβάτες πίσω από το φορτίο.', '': 'Κι αυτό μπαίνει: χωρίς βαγόνια, τίποτα δεν είναι σε λάθος σειρά.', aa: 'Αυτό μπαίνει: ήταν το aa. Μόνο φορτίο, και κανένας επιβάτης πίσω του.',
      bab: 'Όχι αυτό! Ήταν το bab: στο τέλος ήρθαν επιβάτες, πίσω από φορτίο.'
    },
    look: 'Κοίτα μόνο ένα πράγμα: έχει επιβάτες πίσω από φορτίο;', together: { yes: 'Πάμε μαζί. Αυτό μπαίνει.', no: 'Πάμε μαζί. Αυτό μένει έξω.' }, over: 'Εσύ θυμόσουν αν πέρασε φορτίο. Το σήμα θυμάται με κύκλους.'
  },
  /* on the first circle, before he takes the first arrow: a small wagon has gone by, and the card over the drawing asks. With the second line the empty places glow */
  first: named({ same: 'Αν δεν αλλάζει τίποτα, το βέλος γυρίζει στον ίδιο κύκλο.', other: 'Αν αλλάζει, πάει σε άλλον κύκλο. Αν δεν υπάρχει, σε άδεια θέση.' }),
  /* A small wagon with the letter rolls past, and nobody says what it is: one sees it. asks: it stands there as long as he thinks. yes: when it is right. no: by where he has laid it, `fresh` in a new circle. What an
     arrow does to the trains is said by Lena, who lets them in, what is only about the drawing by grandma. hint: grandma, the second time. Then `together` or `fresh` */
  arrows: {
    'clear b': { asks: 'Πέρασαν επιβάτες. Αλλάζει κάτι από εδώ και πέρα;', yes: [['lena', 'Σωστά, δεν αλλάζει τίποτα: μπορούν να έρθουν κι άλλοι επιβάτες, ή φορτίο.']], no: { fresh: NEEDLESS }, hint: SAME },
    'clear a': { asks: 'Πέρασε φορτίο. Αλλάζει κάτι από εδώ και πέρα;', yes: named({ cargo: ['lena', 'Σωστά, αλλάζει: πίσω από το φορτίο δεν επιτρέπονται επιβάτες.'], memory: ['granny', 'Το όνομα λέει τι θυμάται ο κύκλος: ότι πέρασε φορτίο.'] }), no: { clear: ['lena', 'Έτσι το σήμα ξεχνάει ότι πέρασε φορτίο, και μετά αφήνει να περάσουν επιβάτες.'] }, hint: 'Πριν μπορούσαν να έρθουν και επιβάτες. Τώρα όχι. Θέλει καινούργιο κύκλο.' },
    'cargo a': { asks: 'Πέρασε κι άλλο φορτίο. Αλλάζει κάτι από εδώ και πέρα;', yes: [['lena', 'Σωστά, δεν αλλάζει τίποτα: και πριν και τώρα επιτρέπεται μόνο φορτίο.']], no: { clear: ['lena', 'Έτσι το σήμα ξεχνάει το φορτίο, και μετά αφήνει να περάσουν επιβάτες.'], fresh: NEEDLESS }, hint: SAME },
    'cargo b': { asks: 'Πέρασαν επιβάτες πίσω από φορτίο. Αλλάζει κάτι από εδώ και πέρα;', yes: [['lena', 'Σωστά, αλλάζει: αυτό το τρένο δεν μπαίνει πια, ό,τι κι αν έρθει μετά.']], no: { cargo: BEHIND, clear: BEHIND }, hint: 'Η σειρά είναι λάθος και δεν διορθώνεται. Θέλει καινούργιο κύκλο.' }
  },
  together: name => `Πάμε μαζί. Βάλ’ το στον κύκλο «${name}».`, fresh: 'Πάμε μαζί. Βάλ’ το σε μια άδεια θέση.', trap: 'Είναι παγίδα, όπως ο συναγερμός στα διόδια: από εδώ δεν φτάνεις ποτέ σε ΝΑΙ.',
  finals: { say: 'Διπλός γίνεται ο κύκλος που λέει ΝΑΙ, αν το τρένο τελειώσει εκεί.', yes: { clear: 'Σωστά. Μπαίνει και η σκέτη μηχανή.', cargo: 'Σωστά. Το φορτίο είναι πίσω.' }, no: ['Εδώ η σειρά είναι λάθος. Άρα ΟΧΙ.', 'ΟΧΙ παίρνει μόνο η «Λάθος σειρά». Οι άλλοι δύο γίνονται διπλοί.'] },
  comes: named({ green: ['lena', 'Πράσινο! Μπαίνει!'], passenger: ['marina', 'Επιτέλους! Από χθες έβλεπα από το παράθυρο το ίδιο σκιάχτρο.'], complete: ['granny', 'Τώρα το αυτόματο του σήματος είναι ολόκληρο. Δεν ρωτάει πια τον πύργο.'] })
};

/* ---------- The telegraph and the four lines with the boards ---------- */
const HILL = 'ΒΟΥΝΟ: ', MISSING = w => `${HILL}ΛΕΙΠΕΙ ΤΟ ${w}. ΔΕΝ ΤΟ ΔΕΧΕΣΤΕ;`;
const THAT = w => w ? `το ${w}` : 'η σκέτη μηχανή', ENGINE = w => w ? `Το ${w}` : 'Η σκέτη μηχανή';
export const WIRE = {
  try: 'Δες ένα τρένο',
  /* call: where she stands, as soon as the train is in. With the first line one sees both arms. Then she runs. tape: the two lines on the wall since yesterday, what the Mountain asks and what Lena has sent so far.
     ribbon: hers, on the ground along the wall, as far as she has got. asks: with the first line one sees the tape on the wall, with the second her ribbon, with the last the six keys. ask: hers. no: one sees the
     four small lines, and the board with the star is lit. keys: under the letters he writes with */
  call: named({ red: 'Για το Βουνό όμως έχει ακόμα κόκκινο.', desk: 'Το κρατάει το Βουνό. Έλα στον τηλέγραφο.' }), tape: ['ΒΟΥΝΟ: Ο ΠΥΡΓΟΣ ΔΕΝ ΑΠΑΝΤΑΕΙ. ΚΡΑΤΑΩ ΚΟΚΚΙΝΟ. ΠΟΙΑ ΤΡΕΝΑ ΔΕΧΕΣΤΕ;', 'ε, b, a, bb, ba, aa, bbb, bba, baa, aaa, … ΒΟΥΝΟ: ΚΙ ΑΛΛΑ;'], ribbon: 'ε, b, a, bb, ba, aa, bbb, bba, baa, aaa, bbbb, bbba, bbaa, baaa, aaaa, …',
  asks: [['lena', 'Τα τρένα για εδώ τα ετοιμάζουν στο Βουνό. Ρωτάνε ποια δεχόμαστε.'], ['lena', 'Τους τα γράφω ένα ένα από χθες. Δεν τελειώνουν.'], [null, 'Να τους στείλουμε το σχέδιο;'], ['granny', 'Σχέδιο δεν περνάει από το σύρμα. Με αυτά τα σημάδια τα γράφεις όλα μαζί.']],
  ask: 'Εγώ δεν τα ξέρω τα σημάδια. Εσύ;', options: ['Όχι ακόμα.', 'Ναι, τα ξέρω.'], no: [['granny', 'Τα δείχνουν οι μικρές γραμμές. Πρώτα αυτή με το a*.']], yes: 'Τότε γράψε εσύ ποια τρένα δεχόμαστε.', again: 'Γράψε με a, b και σημάδια: μπροστά οι επιβάτες, πίσω το φορτίο.',
  /* what grandma says at the end of a small line, by the word he has made. Each once, until the place is entered again (tells() of wire-text.js says when). The one with a* counts once he has gone round
     and straight, the one with (ba)* once he has gone round: round, straight, for whoever still has to, and none, full if he comes there again without having done it. twice: ba once more. other: the
     other letter of a ∪ b, same: the same one again. more, ever: once the line counts, the first train it had not made yet, and the next. gives: with chalk under its board, as soon as it counts: all
     the trains it makes. Nobody says that */
  signs: {
    ba: () => ['Το ένα δίπλα στο άλλο: πρώτα το b, μετά το a.'], 'a ∪ b': () => ['Το ∪ σημαίνει «ή»: ή το a ή το b. Το λένε ένωση.'],
    'a*': w => [w ? 'Κάθε γύρος βάζει ένα a. Το * σημαίνει: όσες φορές θέλεις.' : 'Χωρίς γύρο δεν μπήκε κανένα a: βγήκε η κενή λέξη ε.'],
    '(ba)*': w => w ? named({ pair: 'Η παρένθεση κρατάει μαζί το ba: κάθε γύρος βάζει και τα δύο.', single: 'Αν έγραφε ba*, θα ξαναπερνούσε μόνο το a.' }) : ['Χωρίς γύρο βγαίνει η κενή λέξη ε.']
  },
  gives: { ba: 'ba', 'a ∪ b': 'a, b', 'a*': 'ε, a, aa, aaa, …', '(ba)*': 'ε, ba, baba, …' },
  round: 'Τώρα γύρνα στο αστέρι και κάνε έναν γύρο.', none: 'Πάλι χωρίς γύρο. Γύρνα στο αστέρι και κάνε έναν.', straight: 'Τώρα πήγαινε στην αρχή και πέρνα ίσια, χωρίς γύρο.', full: 'Το τρένο δεν άδειασε. Πήγαινε στην αρχή και πέρνα ίσια.',
  twice: 'Πάλι το ba. Από αυτή την ταμπέλα δεν βγαίνει άλλο τρένο.', other: w => `Τώρα βγήκε το ${w}. Κάθε φορά περνάς μόνο από τον έναν δρόμο.`, same: (w, o) => `Πάλι το ${w}. Το ${o} βγαίνει από τον άλλο δρόμο.`,
  more: (w, sign) => `Και το ${w} βγαίνει από το ${sign}.`, ever: 'Με κάθε γύρο ακόμα βγαίνει καινούργιο τρένο. Γι’ αυτό δεν τελειώνουν ποτέ.',
  /* and Lena, to a train of his own expression that is let in: the first one, the second, and one that needs no more words. Never «σωστά»: that one train is right does not say that all of them are */
  lets: { first: w => `${ENGINE(w)} μπαίνει. Δες τι άλλο δίνει αυτό που έγραψες.`, second: w => `Και ${THAT(w)} μπαίνει. Μπορείς να φτιάξεις το bba, που μόλις μπήκε;`, also: w => `Και ${THAT(w)} μπαίνει.` },
  send: 'Στείλε', keys: { a: 'φορτίο', b: 'επιβάτες' },
  /* what comes back on the tape for what he has sent, and what Lena says to it. w: the word on which the two differ (wire-text.js). extra: his own gives a train that nobody lets in. The others: a train that is let in is missing */
  replies: {
    extra: w => [`${HILL}ΣΑΣ ΣΤΕΛΝΩ ΚΑΙ ΤΟ ${w};`, 'Όχι αυτό! Έχει επιβάτες πίσω από το φορτίο.'], bba: w => [MISSING(w), 'Κάτι λείπει ακόμα. Αυτό που έγραψες δεν δίνει το bba, που μόλις μπήκε.'], cargo: w => [MISSING(w), 'Κάτι λείπει ακόμα. Μπαίνουν και τρένα μόνο με φορτίο.'], people: w => [MISSING(w), 'Κάτι λείπει ακόμα. Μπαίνουν και τρένα μόνο με επιβάτες.'],
    other: w => [MISSING(w), 'Κάτι λείπει ακόμα. Κι αυτό έχει μπροστά επιβάτες και πίσω φορτίο.'], empty: () => [`${HILL}ΛΕΙΠΕΙ ΤΟ ΤΡΕΝΟ ΧΩΡΙΣ ΒΑΓΟΝΙΑ. ΔΕΝ ΤΟ ΔΕΧΕΣΤΕ;`, 'Κάτι λείπει ακόμα. Δεχόμαστε και τρένο χωρίς βαγόνια, δηλαδή την κενή λέξη ε.'], right: () => [`${HILL}ΕΝΤΑΞΕΙ. ΑΝΑΒΩ ΠΡΑΣΙΝΟ.`, 'Πράσινο για το Βουνό! Πάω να το πω στον μηχανοδηγό.']
  },
  unread: `${HILL}ΔΕΝ ΜΠΟΡΩ ΝΑ ΤΟ ΔΙΑΒΑΣΩ.`, faults: { open: 'Η παρένθεση δεν κλείνει.', star: 'Το * θέλει κάτι μπροστά του.', or: 'Το ∪ θέλει κάτι και από τις δύο μεριές.' },
  /* which of them, and when: hint() of wire-text.js. star: with the second time, for whoever has neither written a star nor gone round one */
  hints: ['Πρώτα όσοι επιβάτες θέλεις. Ποιο σημάδι σημαίνει «όσες φορές θέλεις»;', 'Οι επιβάτες γράφονται b*. Δίπλα βάλε το φορτίο, με τον ίδιο τρόπο.', 'Πάμε μαζί: b, *, a, *.'], star: 'Το σημάδι που σου λείπει το δείχνει η μικρή γραμμή a*.',
  right: named({ expression: 'Αυτό που έγραψες λέγεται κανονική έκφραση.', language: 'Τα τρένα που δεχόμαστε είναι μια γλώσσα. Έχει έκφραση και αυτόματο: λέγεται κανονική.' }), simpler: 'Γράφεται και πιο απλά: b*a*. Και οι δύο δίνουν τις ίδιες λέξεις.'
};

/* ---------- The papers of the exam ---------- */
/** give: before, by whoever has it. after: when it is written. LATER: he puts it away, and it stays with them. Only the paper of Lena is on the way. Marina says that she has one (EXIT.offer), and
    whoever wants it asks for it */
export const LENA_SHEET = { give: ['Φεύγεις, κι αν κολλήσει άλλο σήμα θα είμαι μόνη μου.', 'Δείξε μου πώς βρίσκεις τους κύκλους, σε αυτό το παλιό θέμα.', 'Μοιάζει με το σήμα: εκεί δεν έπρεπε να υπάρχει πουθενά ab, εδώ abb.'], after: ['Α, σε κάθε γράμμα ρωτάς το ίδιο! Τώρα μπορώ κι εγώ.'] };
export const MARINA_SHEET = { give: ['Έπεσε τον Σεπτέμβριο του 2025. Εγώ δεν ήξερα τι να γράψω.'], after: ['Τώρα το κατάλαβα! Πάω να περπατήσω λίγο, πιάστηκα στο τρένο.'] };
/** the one that Tasos leaves in the empty box, for whoever wants it */
export const BOX_SHEET = { verb: 'Πάρε', title: 'Θέμα, Σεπτέμβριος 2019', after: [['granny', 'Το έλυσες! Έτσι το γράφεις και στην εξέταση.']] };
export const LATER = 'Το χαρτί σε περιμένει εδώ, όποτε θέλεις.';

/* ---------- The time of departure ---------- */
export const HOUR = {
  first: named({
    ready: ['lena', 'Ξεφόρτωσαν, κι έχεις πράσινο. Μπορείς να ξεκινήσεις!'],
    sign: ['driver', 'Όχι ακόμα. Η πινακίδα γράφει: αναχώρηση 7:15.'],
    clock: ['driver', 'Το ρολόι λέει 7:12. Πριν από την ώρα μου δεν φεύγω.'],
    stuck: [null, 'Το ρολόι κόλλησε. Δεν θα πάει ποτέ 7:15.'],
    errand: ['lena', 'Τότε ας αλλάξουμε την πινακίδα. Τις βάφει ο Μάστορας, στους Ρολογάδες.']
  }),
  along: 'Έρχομαι κι εγώ. Τον Μάστορα τον ξέρω από παλιά.',
  driver: ['Με πινακίδα που γράφει 7:12, φεύγω αμέσως.', 'Κρέμασέ την εκεί που τη βλέπω: κάτω από το ρολόι.'],
  lena: ['Οι Ρολογάδες είναι πίσω από τον σταθμό. Πέρνα τις γραμμές στην άκρη της αποβάθρας.', 'Κρέμασέ την κάτω από το ρολόι, πάνω στο 7:15.'],
  hang: 'Κρέμασε', title: 'Πινακίδα 7:12', ready: 'Αναχώρηση 7:12. Είμαστε ακριβώς στην ώρα μας.'
};

/* ---------- The train leaves, and stops: which trains go out ---------- */
export const EXIT = {
  whistle: named({ take: 'Πάρε τη σφυρίχτρα της σταθμάρχισσας.', board: 'Ανέβα και σφύριξε, να ξεκινήσει.' }), blow: 'Σφύριξε',
  red: named({ red: ['driver', 'Κόκκινο; Μα από εδώ μόλις μπήκαμε!'], reverse: ['granny', 'Τώρα το τρένο βγαίνει με την όπισθεν. Το τελευταίο βαγόνι περνάει πρώτο.'], order: ['granny', 'Το σήμα είδε πρώτα φορτίο και μετά επιβάτες. Λάθος σειρά.'], drawing: ['granny', 'Για τα τρένα που βγαίνουν θέλει δεύτερο σχέδιο. Πάμε να το φτιάξουμε.'] }),
  lena: 'Το πρώτο σχέδιο δουλεύει. Για όσα φεύγουν δεν έχουμε ακόμα κανένα.', asks: 'Σωστή σειρά, ανάποδα;',
  /* with the first line one sees the train as the signal reads it now: a, b, b, engine. With the second her on her suitcase before it, with the last the first drawing */
  hello: named({ train: ['granny', 'Το τρένο βγαίνει με την όπισθεν, άρα το σήμα διαβάζει abb.'], reverse: ['marina', 'Μα αυτό είναι το bba ανάποδα!'], copy: ['granny', 'Γι’ αυτό δεν ξαναρχίζουμε. Αντίγραψε το πρώτο σχέδιο, και θα το γυρίσουμε ανάποδα.'] }),
  copied: 'Το τρένο διαβάζεται από το τέλος. Άρα και τα βέλη γυρίζουν ανάποδα.', loop: 'Αυτό γυρίζει στον ίδιο κύκλο. Ανάποδα είναι το ίδιο.',
  /* after each of them he does it himself. trap: he takes «Λάθος σειρά» out. from: he puts a new circle there. start: it has the > and two arrows ε, and he lays them. self, twice: laid where it does not belong */
  trap: 'Στη «Λάθος σειρά» δεν πάει πια βέλος από άλλον κύκλο. Βγάλ’ τη.', from: named({ finals: 'Κάθε τρένο που μπήκε τελείωσε σε διπλό κύκλο. Τώρα ξεκινάει από εκεί.', start: 'Το > είναι ένα, κι εμείς έχουμε δύο διπλούς. Βάλε έναν καινούργιο κύκλο.' }),
  start: named({ epsilon: 'Από ένα βέλος ε το φανάρι περνάει χωρίς να διαβάσει γράμμα.', arrows: 'Βάλε ένα βέλος ε σε κάθε διπλό κύκλο.' }), self: 'Από εδώ φεύγει. Πρέπει να πάει σε διπλό κύκλο.', twice: 'Εκεί πάει ήδη το ένα. Βάλ’ το στον άλλον διπλό κύκλο.',
  ends: named({ old: 'Πριν, όλα τα τρένα ξεκινούσαν από το «Χωρίς φορτίο».', newEnd: 'Τώρα τελειώνουν εκεί, και μόνο εκεί.' }), stays: 'Από αυτόν ξεκινούσαν όλα τα τρένα. Αυτός μένει διπλός.',
  /* the lantern reads abb by itself. two: at the arrows ε. a: when the first letter is read. yes: at the end */
  trial: 'Έτοιμο. Πάμε να το δούμε με το abb.', run: { two: 'Δύο βέλη ε, άρα και δύο φανάρια.', a: 'Όποιο δεν έχει βέλος για το γράμμα, σβήνει. Όποιο έχει δύο, γίνεται δύο.', yes: 'Ένα τελείωσε σε διπλό κύκλο. Φτάνει ένα, άρα ΝΑΙ.' }, green: 'Πράσινο! Ελάτε όποτε θέλετε.',
  /* before the picture leaves the drawing: the circle with the two arrows a is lit, and so are they */
  name: 'Αυτός ο κύκλος έχει δύο βέλη a. Τέτοιο αυτόματο λέγεται μη ντετερμινιστικό.',
  /* Marina on the platform until the train leaves, and then on her suitcase until the signal is mended. offer: once it is, when he comes past her */
  marina: ['Περιμένω να κατεβάσουν και τη βαλίτσα μου.', 'Ευτυχώς που κατέβηκα. Πάλι κόλλησε;'], offer: named({ paper: 'Στάσου! Αυτό με τα ανάποδα βέλη έπεσε στην εξέταση.', together: 'Το έχω εδώ. Αν θέλεις, το γράφουμε μαζί πριν φύγεις.' })
};

/* ---------- Where the lines part ---------- */
export const SWITCH = {
  waits: 'Περιμένω να ανάψει πράσινο.', road: 'Ξεκουράσου λίγο, ώσπου να φτάσουμε.', stops: named({ junction: 'Εδώ χωρίζουν οι γραμμές: δεξιά για το σιλό, ίσια για το Βουνό.', goods: 'Στο σιλό στρίβω μόνο αν έχω σκέτο φορτίο.', light: 'Το φως για το Βουνό είναι σβηστό. Χωρίς αυτό δεν περνάω.' }), again: 'Περιμένω το φως για το Βουνό.',
  circles: { engine: 'Μόνο η μηχανή', cargo: 'Μόνο φορτίο', people: 'Έχει επιβάτες' }, asks: { silo: 'Πάει στο σιλό;', mountain: 'Πάει στο Βουνό;' }, hello: named({ silo: 'Το σχέδιο για το σιλό δουλεύει. Του άλλου λείπουν οι διπλοί κύκλοι.', mountain: 'Κάνε διπλούς τους κύκλους όπου το τρένο πάει στο Βουνό.' }),
  yes: { people: 'Σωστά. Δεν έχει μόνο φορτίο, άρα πάει στο Βουνό.', engine: 'Σωστά. Δεν έχει φορτίο, άρα δεν πάει στο σιλό.' }, more: 'Υπάρχει άλλος ένας.', no: ['Αυτά τα τρένα πάνε στο σιλό. Δεν πάνε και στο Βουνό.', 'Στο σιλό διπλός είναι ο «Μόνο φορτίο». Εδώ γίνονται διπλοί οι άλλοι.'],
  /* what it is called and when it works is said before the driver speaks of his wheat */
  done: named({ swap: ['granny', 'Όπου το ένα έχει διπλό, το άλλο έχει μονό. Άρα δέχεται όλα τα υπόλοιπα.'], complement: ['granny', 'Αυτό λέγεται συμπλήρωμα και γράφεται L̅.'], total: ['granny', 'Το συμπλήρωμα γίνεται μόνο αν κάθε κύκλος έχει ένα βέλος για κάθε γράμμα.'], stop: ['driver', 'Άναψε! Σταματάω λίγο πιο κάτω, να φορτώσει ο Τάσος σιτάρι.'] }),
  /* on the way to the stop, while he walks: what the exam asks about two languages */
  walk: named({ missing: 'Στο σχέδιο της εξόδου δεν γίνεται συμπλήρωμα: από έναν κύκλο λείπει το a.', intersection: 'Τομή λέμε τα κοινά τρένα δύο σχεδίων. Αυτά τα δύο δεν έχουν κανένα.', closure: 'Από κανονικές γλώσσες βγαίνει πάντα κανονική: με ένωση, τομή ή συμπλήρωμα.' })
};

/* ---------- The silo ---------- */
const COUNT = ['', 'ένα', 'δύο', 'τρία', 'τέσσερα', 'πέντε', 'έξι', 'εφτά', 'οχτώ', 'εννιά', 'δέκα', 'έντεκα', 'δώδεκα'];
/** before: until the train is there. hello: with the second line one sees ΝΑΙ lit, with the third the one sack on the ramp, and he points at it. With the last he puts it into the wagon, and the ramp is empty */
export const SILO = {
  before: 'Περιμένω το τρένο, να το φορτώσω.', hello: named({ wait: ['tasos', 'Περιμένετε, μη φύγετε ακόμα!'], verdict: ['tasos', 'Η μηχανή του σιλό λέει ότι μπήκαν όλα τα σακιά στο βαγόνι.'], sack: ['tasos', 'Κι όμως έμεινε ένα εδώ. Το βλέπεις;'], help: ['tasos', 'Αυτό το βάζω με τα χέρια. Έρχονται όμως κι άλλα.'] }), again: 'Δεν μπορώ να σας αφήσω να φύγετε αν λείπουν σακιά.',
  asks: 'Μπήκαν όλα;', astray: 'Λάθος', sign: ['a: κατεβαίνει σακί στη ράμπα · b: μπαίνει σακί στο βαγόνι'], floor: named({ sacks: ['tasos', 'Κάθε σακί που κατεβαίνει το γράφω a, κάθε σακί που μπαίνει b.'], count: ['granny', 'Ο κύκλος γράφει πόσα σακιά νομίζει η μηχανή ότι έχει η ράμπα.'], task: ['granny', 'Βρες μια λέξη όπου η μηχανή απαντάει λάθος.'] }),
  /* at the end of a word: what the machine says, and what is left on the ramp. none: b, and there is no sack */
  end: { yesEmpty: 'Μπήκαν όλα και λέει ΝΑΙ. Σωστά απάντησε.', noLeft: 'Έμεινε σακί και λέει ΟΧΙ. Σωστά απάντησε.', yesLeft: 'Λέει ΝΑΙ, κι όμως έμεινε σακί στη ράμπα!', noEmpty: 'Μπήκαν όλα, κι όμως λέει ΟΧΙ!' }, none: 'Δεν έχει σακί να φορτώσω.', more: ['Δοκίμασε με περισσότερα σακιά.', 'Κατέβασε τρία και φόρτωσε δύο.'],
  /* fooled: n sacks he has sent down, and with as many as the last circle counts he stood on it as well */
  fooled: n => named({ collision: ['granny', `Κοίτα: και με δύο σακιά και με ${COUNT[n]} ήσουν στον κύκλο «2».`], forgotten: ['granny', `Μετά από εκεί η μηχανή δεν ξέρει αν ήταν δύο ή ${COUNT[n]}.`], another: [null, 'Να της βάλουμε κι άλλον κύκλο;'] }), three: 'Τώρα μετράει ως το τρία. Βρες πάλι μια λέξη όπου απαντάει λάθος.', four: 'Τώρα μετράει ως το τέσσερα.', over: { 3: 'Κατέβασε τέσσερα και φόρτωσε τρία.', 4: 'Κατέβασε πέντε και φόρτωσε τέσσερα.' },
  never: named({ finite: ['granny', 'Όσους κύκλους κι αν βάλεις, κάποτε θα έρθουν περισσότερα σακιά.'], impossible: ['granny', 'Μόνο με κύκλους και βέλη δεν γίνεται.'], regular: ['granny', 'Οι λέξεις όπου μπαίνουν όλα τα σακιά δεν είναι κανονική γλώσσα.'], arrows: ['tasos', 'Δηλαδή δεν φταίει κανένα βέλος.'], pebbles: ['tasos', 'Τότε θα τα μετράω με πετραδάκια, ένα για κάθε σακί.'] })
};
/** The lantern walks a word of its own that fools the machine, and he sends it round at the last circle, before he writes about it. circle: n, that circle. after: so many sacks are left on the ramp, one for each round */
export const ROUNDS = {
  before: 'Κοίτα πρώτα το φανάρι. Θα ξεγελάσει κι αυτό τη μηχανή.', circle: n => `Στον κύκλο «${n}» το a κάνει γύρο. Στείλε εκεί το φανάρι.`, more: 'Κάνε έναν γύρο', enough: 'Φτάνει',
  after: n => named({ result: ['tasos', `Έμειναν ${COUNT[n]} σακιά, και λέει ΝΑΙ!`], loop: ['granny', 'Όσους γύρους κι αν κάνεις, η μηχανή λέει το ίδιο.'], repeat: ['granny', 'Με περισσότερα γράμματα από κύκλους, από κάποιον κύκλο περνάς δεύτερη φορά.'], theorem: ['granny', 'Αυτό λέγεται Θεώρημα Άντλησης. Με αυτό θα γράψεις το γράμμα.'] })
};
export const LETTER = { give: ['Στο Βουνό θα ρωτήσουν γιατί δεν τα μετράει η μηχανή.', 'Μου γράφεις ένα γράμμα; Να καταλάβουν ότι δεν γίνεται.'], after: ['Ωραία. Με αυτό δεν μπορεί να διαφωνήσει κανείς.'] };
/** in: five sacks come down, and he puts a pebble into the box for each. out: they go into the wagon, and he takes one out for each. done: Tasos goes, and what he leaves in the box is for whoever wants it */
export const PEBBLES_SAID = { in: 'Μένουν πέντε. Βάζε εσύ ένα πετραδάκι για κάθε σακί που κατεβαίνει.', out: 'Τώρα τα φορτώνω. Βγάζε ένα για κάθε σακί που μπαίνει.', done: named({ empty: 'Άδειασε το κουτί, άρα μπήκαν όλα. Μπορείτε να φύγετε!', mills: 'Πάω να ανοίξω τους μύλους. Στο κουτί σού αφήνω ένα παλιό θέμα.' }) };

/* ---------- Off to the Mountain ---------- */
/** sleep: as long as the Mountain is not open: the train leaves, and he falls asleep in it. waits: the driver says so to whoever comes back after that. ride: once it is */
export const LEAVING = { ready: 'Φορτώσαμε! Ανεβείτε.', waits: 'Το Βουνό δεν άνοιξε ακόμα. Μόλις ανοίξει, φεύγουμε.', sleep: 'Έχουμε πολύ δρόμο ως το Βουνό. Κλείσε λίγο τα μάτια σου.', ride: ['Στο Βουνό ένα ασανσέρ μετράει όσους ορόφους κι αν κατέβει.', 'Για κάθε όροφο βάζει ένα βάρος σε μια στοίβα, όπως εσύ τα πετραδάκια.'] };

/* ---------- Whoever can be seen has an answer ---------- */
/** The first now, the next once that has changed which is said beside it. carter: when the train has left. driver: at the platform, when it is green for the Mountain, when they have unloaded, at the stop of the silo */
export const PEOPLE = {
  captain: ['Τα ψάρια τσιμπάνε μόνο όσο δύει ο ήλιος. Από χθες δεν έχω σηκωθεί.', 'Ένα τελευταίο και πάω. Της το λέω από χθες.'],
  wife: ['Του φωνάζω από χθες να έρθει να φάει. Δεν αφήνει το καλάμι.', 'Ένα τελευταίο, σου είπε; Το ίδιο έλεγε και χθες.'],
  man: ['Είχα ραντεβού χθες στις οκτώ. Αφού δεν πήγε οκτώ, δεν άργησα.'], woman: ['Δεν έκλεισα μάτι στο τρένο. Θα κάτσω λίγο εδώ, να συνέλθω.'],
  /* in the fields west of the road (farm.js): four with a scythe and the boy with the sheaves */
  reaper: ['Θερίζω ώσπου να νυχτώσει. Δεν νυχτώνει.'], ewe: ['Το ρολόι του σταθμού λέει εφτά και δώδεκα. Το στομάχι μου λέει μεσάνυχτα.'], uncle: ['Εγώ δεν ρωτάω τον πύργο για να θερίσω.'],
  elder: ['Εμένα μη με βιάζεις. Έχουμε όλη τη μέρα, απ’ ό,τι φαίνεται.'], lad: ['Κουβαλάω δεμάτια από χθες. Σταμάτησα να μετράω στα εκατό.'],
  carter: ['Έφερα ψάρια για το Βουνό. Χθες ήταν φρέσκα.', 'Έφυγαν τα ψάρια! Τώρα φορτώνω αλεύρι για το χωριό.'], driver: ['Για το Βουνό έχω ακόμα κόκκινο. Περιμένω τον τηλέγραφο.', 'Ξεφορτώνουν. Αναχώρηση στις 7:15, όπως γράφει η πινακίδα.', 'Είμαστε στην ώρα μας. Ανεβείτε.', 'Περιμένω τον Τάσο.']
};
/** plan: the drawing of the signal, before he has spoken with Lena. later: those of the switch and of the stop, before the train is there. rails: over the ditch in the west, and ditch anywhere else */
export const LOOKS = {
  desk: 'Το Βουνό ρωτάει κάτι. Πρώτα όμως πρέπει να μπει το τρένο.', counter: 'Γράφει «Μπήκαν όλα;». Ας ρωτήσω πρώτα τον Τάσο.',
  start: 'Κάθε λέξη ξεκινάει από τον κύκλο με το >.', empty: 'Δεν έχει σακί στη ράμπα.',
  board: ['Αναχώρηση 7:15.', 'Αναχώρηση 7:12. Η μπογιά είναι ακόμα φρέσκια.'],
  net: 'Δίχτυ. Ό,τι μπει, δεν ξαναβγαίνει.',
  clock: 'Έχει κολλήσει στις εφτά και δώδεκα.', lantern: 'Το φανάρι έμεινε αναμμένο από χθες.', signal: 'Το σήμα του σταθμού. Κόλλησε στο κόκκινο.', plan: 'Έχει μόνο έναν κύκλο. Ας ρωτήσω στον σταθμό.', later: 'Πρώτα πρέπει να φτάσει ως εδώ το τρένο. Ας πάω στον σταθμό.',
  handcar: 'Πήρα το βαγονάκι που πάει με τα χέρια. Πάω στον πύργο. Η σταθμάρχισσα', mill: 'Πήγα στον πύργο με τη σταθμάρχισσα. Το κλειδί το έχει ο Τάσος. Ο μυλωνάς', scarecrow: 'Φοράει ένα παλιό καπέλο σταθμάρχη.', ribbon: 'ε, b, a, bb, ba, aa, bbb… Και δεν σταματάει εκεί.', tank: 'Από εδώ παίρνει νερό το τρένο. Πάνω έχει φωλιά πελαργού.', sacks: 'Σιτάρι για το Βουνό.',
  dovecote: 'Πέντε περιστέρια, τέσσερις τρύπες. Σε μία τρύπα μένουν δύο.', rails: 'Από εδώ περνάει μόνο το τρένο.', ditch: 'Πίσω από το χαντάκι έχει μόνο στάχυα.'
};

/* ---------- Whoever talks to grandma again hears what is to be done now, once more and in other words ---------- */
/** road: until he has seen the train, and then platform. For the arrows of the entry she asks the question of the arrow. book: he has picked up one of hers */
export const IDLE = {
  toTown: 'Οι Ρολογάδες είναι πίσω από τον σταθμό. Περνάμε τις γραμμές και πάμε ίσια.', hang: 'Κρέμασέ την κάτω από το ρολόι της αποβάθρας.',
  road: 'Ο σταθμός είναι εκεί με τα κόκκινα κεραμίδια και το ρολόι.', platform: 'Ρώτα την κοπέλα στην άκρη της αποβάθρας. Κοιτάει κι αυτή το τρένο.', toEntry: 'Το σχέδιο του σήματος είναι απέναντι, πέρα από τις γραμμές.', lever: 'Πιάσε τον μοχλό, δίπλα στην πινακίδα. Έρχονται μικρά τρένα.', judge: 'Έχει επιβάτες πίσω από φορτίο; Τότε ΟΧΙ. Αλλιώς ΝΑΙ.', first: 'Στάσου στον πρώτο κύκλο, τον «Χωρίς φορτίο».', finals: 'Σε ποιους κύκλους η σειρά είναι ακόμα σωστή;',
  toWire: 'Ο τηλέγραφος είναι στον τοίχο της αποθήκης. Πάμε με τη Λένα.', yard: 'Περπάτα πάνω σε μια μικρή γραμμή ως την άκρη. Κάθε πλάκα βάζει ένα βαγόνι.', write: 'Πρώτα όσοι επιβάτες θέλεις, μετά όσο φορτίο θέλεις.', toLena: 'Η Λένα είναι στην αποβάθρα, δίπλα στο τρένο. Πάμε κι εμείς.', lena: 'Η Λένα θέλει να μάθει πώς βρίσκεις τους κύκλους. Δείξ’ της.',
  train: 'Κάθισε στο ανοιχτό βαγόνι και σφύριξε. Έρχομαι δίπλα σου.', exit: 'Το δεύτερο σχέδιο θα το κάνουμε εκεί, δίπλα στον δρόμο.', copy: 'Αντίγραψε εδώ το πρώτο σχέδιο. Μετά θα γυρίσουμε τα βέλη.', turn: 'Κάθε βέλος που πάει σε άλλον κύκλο, το γυρίζουμε ανάποδα.', start: 'Βάλε από ένα βέλος ε σε κάθε διπλό κύκλο.',
  single: 'Διπλός μένει μόνο ο κύκλος απ’ όπου ξεκινούσαν τα τρένα.', lamps: 'Ό,τι δεν πάει στο σιλό, πάει στο Βουνό.',
  toStop: 'Το τρένο σταματάει λίγο πιο κάτω. Πάμε δίπλα του.', tasos: 'Ο Τάσος είναι στη στάση, δίπλα στα σακιά. Ρώτα τον τι έγινε.', silo: 'Δοκίμασε με όσα σακιά θέλεις, και πάτα «Τέλος λέξης».', three: 'Βάλε έναν κύκλο ακόμα, να μετράει και τρία σακιά.', letter: 'Γράψε το γράμμα με τον Τάσο. Θα το πάρει το τρένο.',
  pebbles: 'Ένα πετραδάκι για κάθε σακί. Έτσι δεν χάνεις κανένα.', book: 'Βρήκες το βιβλίο μου! Διάβασέ το όποτε θέλεις.'
};
