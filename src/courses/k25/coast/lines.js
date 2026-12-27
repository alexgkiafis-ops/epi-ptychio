/* Every word that is said on the coast, in the order of the way through it, word for word as docs/script.md has it. The rules for a line are at the
   top of that document. Whoever needs another line writes it there first, and then here.
   Each waits for E. A list is said one after the other, by whom index.js says, or [who, text]: null is what the pigeon thinks. Whoever talks can be seen.
   The country is stuck, not broken, since yesterday afternoon at 7:12 (docs/feedback.md, 18 and 19): «κόλλησε», and never «χάλασε».
   One word for one thing: κύκλος, βέλος, γράμμα, λέξη. A circle is called κατάσταση from LANGUAGE on, because the exam does.
   Never more than 45 words before the player does something again, and never more than 14 in a line: test/coast.test.js counts them.
   named gives each part of a lesson its own name, so it can be rewritten or moved between visits. */
import { named } from '../lines.js';

/* ---------- What each task is for ----------
   want: how it is to be in the end, in words of somebody who has never heard of circles and arrows. It stays the same as long as the task
   lasts. why: what he gets from it. The goal line shows both under what he does now (goal() in play.js) */
export const TASK = {
  way: { want: 'Θέλουμε να φτάσουμε στον πύργο, στην άλλη άκρη του κόλπου.', why: 'Από χθες ο Παντογνώστης δεν απαντάει, κι έτσι κόλλησαν όλες οι μηχανές.' },
  /* from here on every why is the next link of the chain: the lighthouse, the boats, Φανή, the bridge, the tower */
  road: { want: 'Τη γέφυρα την κατεβάζει η Φανή, που είναι έξω με τη βάρκα.', why: 'Γυρίζει μόλις δυναμώσει ο φάρος.' },
  gate: { want: 'Ρίχνεις κέρμα, σπρώχνεις, περνάς.', why: 'Από εδώ πας στον φάρο.' },
  back: { want: 'Θέλει να σου δείξει το σχέδιο για το πορτάκι.', why: 'Αν μάθεις να το διαβάζεις, θα φτιάξεις και τον φάρο.' },
  try: { want: 'Να δεις τι κάνει το κέρμα και τι το σπρώξιμο, και στους δύο κύκλους.', why: 'Αν μάθεις να διαβάζεις το σχέδιο, θα φτιάξεις και τον φάρο.' },
  words: { want: 'Για κάθε γράμμα της λέξης περπατάς ένα βέλος. Στο τέλος βλέπεις αν ανάβει ΝΑΙ ή ΟΧΙ.', why: 'Έτσι ελέγχεις και στην εξέταση αν το αυτόματό σου είναι σωστό.' },
  empty: { want: 'Να δεις τι απαντάει για τη λέξη χωρίς γράμματα.', why: 'Στην εξέταση μετράει κι αυτή και πολλοί την ξεχνάνε.' },
  own: { want: 'Μια λέξη που τελειώνει στον διπλό κύκλο. Τα γράμματα τα διαλέγεις εσύ.', why: 'Στην εξέταση πρέπει να ξέρεις ποιες λέξεις παίρνουν ΝΑΙ και ποιες όχι.' },
  argyris: { want: 'Ο φάρος πρέπει να φέγγει δυνατά για να γυρίσουν οι βάρκες.', why: 'Σε μία από αυτές είναι η Φανή, που κατεβάζει τη γέφυρα.' },
  light: { want: 'Όταν ο φάρος φέγγει χαμηλά και τραβάς «δυνάμωσε», να φέγγει δυνατά.', why: 'Τότε γυρίζουν οι βάρκες και μαζί η Φανή.' },
  fani: { want: 'Να κατέβει η γέφυρα.', why: 'Από εκεί πάμε στον πύργο.' },
  tolls: { want: 'Πληρώνεις, σηκώνεται η μπάρα, περνάς. Χωρίς πληρωμή, συναγερμός που δεν σταματάει.', why: 'Μόλις δουλέψουν τα διόδια, κατεβαίνει η γέφυρα.' },
  start: { want: 'Πώς είναι η μπάρα πριν έρθει κανείς.', why: 'Χωρίς αυτό δεν ξέρεις από πού αρχίζεις.' },
  finals: { want: 'ΝΑΙ, αν έχουν πληρώσει όλοι όσοι πέρασαν.', why: 'Χωρίς διπλό κύκλο, το αυτόματο λέει σε όλα ΟΧΙ.' },
  /* he tries them himself. free: under the bar without paying. pay: as one should. Last: what is left when he has done the other one first */
  free: { want: 'Να δούμε ότι χτυπάει ο συναγερμός.', why: 'Μετά τον κλείνει η Φανή και περνάς κανονικά.' }, freeLast: { want: 'Να δούμε ότι χτυπάει ο συναγερμός.', why: 'Μετά τον κλείνει η Φανή και κατεβαίνει η γέφυρα.' },
  pay: { want: 'Να δούμε ότι ανοίγουν σε όποιον πληρώνει.', why: 'Μετά δοκιμάζεις και χωρίς να πληρώσεις.' }, payLast: { want: 'Να δούμε ότι ανοίγουν σε όποιον πληρώνει.', why: 'Μόλις περάσεις, κατεβαίνει η γέφυρα.' },
  sheet: { want: 'Να γράψεις τα διόδια όπως τα θέλει η εξέταση.', why: 'Είναι αληθινό θέμα και πιάνει 15 μονάδες.' },
  /* a save of an older version, where the tolls came first: the bridge is down, and the boats are still out */
  late: { want: 'Ο φάρος πρέπει να φέγγει δυνατά για να γυρίσουν οι βάρκες.', why: 'Οι βάρκες περιμένουν ακόμα έξω.' },
  /* all is done but for the lesson of the little gate, which he has walked past */
  left: { want: 'Εκεί έμεινε ένα σχέδιο που δεν είδες: τι είναι λέξη και τι γλώσσα.', why: 'Τα ζητάει η εξέταση.' },
  end: { want: 'Ο δρόμος μετά τη γέφυρα δεν είναι έτοιμος ακόμα.', why: 'Ο Αργύρης και η Φανή ξύπνησαν στην τάξη. Δες τι έχουν να σου πουν.' }
};
/** What is said otherwise at the little gate once the lighthouse shines: there it is no longer the way to anything. */
const WORDS = 'Στην εξέταση σου δίνουν τέτοια σχέδια και ρωτάνε για λέξεις.';
export const LATE = { gate: { why: WORDS }, back: { why: WORDS }, try: { why: WORDS } };

/* ---------- The hill ---------- */
/* told: she said in the yard that she would be there. new: she did not. Then tower: what the tower is, wherever she says it, on the hill or to whoever ran past
   her in the square. go: on the hill, and then she goes down. come: to whoever talks to her on her way down */
export const HILL = {
  goals: { lie: 'Σήκω: κουνήσου προς όποια μεριά θες', granny: 'Μίλα στη γιαγιά σου, κάτω από το πεύκο', down: 'Κατέβα στην πλατεία: σε περιμένει η γιαγιά' },
  told: ['Καλώς ήρθες, παιδί μου!', [null, 'Τελικά υπάρχει λόφος.']], new: ['Καλώς ήρθες, παιδί μου! Σε περίμενα.'],
  tower: ['Βλέπεις τον πύργο απέναντι; Είναι ο Παντογνώστης, μια μεγάλη μηχανή.', 'Οι μηχανές τον ρωτάνε τι να κάνουν.', 'Χθες στις 7:12 έπαψε να απαντάει και κόλλησαν όλες όπως ήταν.'],
  go: 'Πάμε να δούμε τι έπαθε. Σε περιμένω στην πλατεία.', come: 'Πάω στην πλατεία. Έλα κι εσύ.'
};
/** at: what the telescope looks at, a name of a point in room.js. lamp, bridge: what is said once that is mended */
export const TELESCOPE = [
  { at: 'light', text: 'Ο φάρος του χωριού. Φέγγει πολύ λίγο.', lamp: 'Ο φάρος του χωριού. Τώρα φέγγει δυνατά.', off: 'Ο φάρος του χωριού. Τώρα είναι σβηστός.' },
  { at: 'bridge', text: 'Η γέφυρα. Είναι σηκωμένη και δεν περνάει κανείς.', bridge: 'Η γέφυρα. Τώρα είναι κατεβασμένη.' },
  { at: 'tower', text: 'Ο πύργος του Παντογνώστη.' }
];
export const LOOKS = {
  lamp: 'Το φανάρι έμεινε αναμμένο από χθες.',
  clock: 'Έχει κολλήσει στις εφτά και δώδεκα.',
  /* at the little gate, when grandma is not there to say it: he pushes without a coin. inside: he stands beyond the bar and pushes it from there */
  shut: 'Είναι κλειδωμένο. Θέλει κέρμα.', inside: 'Από εδώ βγαίνεις από την μπλε πόρτα.',
  /* why nobody simply crosses the water. wings: the first time the edge of it stops him. boat: at the small ones. wet: he has fallen in, and stands on the quay again */
  wings: 'Με τόσα βιβλία στην τσάντα δεν πετάω πουθενά.', boat: 'Μπάζει νερά. Δεν πάει πουθενά.', wet: 'Ευτυχώς που δεν με είδε κανείς.',
  /* on the drawing of the tolls, as long as Φανή is not back */
  arrows: 'Λείπουν όλα τα βέλη. Θα ξέρει η Φανή πού πάνε.',
  /* the wooden gate behind the bridge: before the sheet, and after it */
  road: { before: 'Κλειστό. Καλύτερα να μιλήσω πρώτα στη Φανή.', after: 'Κλειστό. Ο δρόμος για τον πύργο δεν άνοιξε ακόμα.' }
};
export const STATHIS = [['Από εδώ στέλνουμε ερωτήσεις στον πύργο. Απαντάει ΝΑΙ ή ΟΧΙ.', 'Από χθες δεν έχει απαντήσει σε καμία.'], ['Τίποτα ακόμα.']];

/* ---------- The square and the pier ---------- */
/** What closes the way, and why the lighthouse comes before it. With the first line he sees the bridge, with the last two the lighthouse and the boats (index.js). */
export const SQUARE = ['Για τον πύργο περνάμε από τη γέφυρα. Τη βλέπεις; Έμεινε σηκωμένη.', 'Την κατεβάζει η Φανή, αλλά είναι ακόμα έξω με τη βάρκα.', 'Οι βάρκες γυρίζουν μόνο όταν ο φάρος φέγγει δυνατά.', 'Κι ο φάρος κόλλησε στα χαμηλά. Πάμε πρώτα εκεί.'];
/** On the booth of the tolls, as long as she is out with her boat: her words, under a plate that says whose they are. */
export const NOTE = { who: 'Χαρτί της Φανής', text: '«Βγήκα με τη βάρκα. Γυρίζω μόλις δυναμώσει ο φάρος. Φανή»' };
export const PIER = ['Για τον φάρο περνάς από αυτό το πορτάκι. Θέλει ένα κέρμα.', 'Αυτό δεν κόλλησε. Δεν ρωτάει τον πύργο για τίποτα.'];

/* ---------- The little gate, with the hands ---------- */
/* stop: he has done something at the bar for the first time, a coin or a push, and she shows him what lies under the sand. mind: that. Then comes the line of `rails` for what he
   has just done, or, for whoever has come back from the other side, what he does now (IDLE.try). shut: to whoever pushes without a coin and needs no lesson */
export const HANDS = {
  stop: 'Στάσου λίγο πριν περάσεις. Κοίτα κάτω.', shut: 'Θέλει κέρμα. Έχεις στην τσάντα σου.',
  mind: named({ plan: 'Είναι το σχέδιο για το πορτάκι.', light: 'Αν μάθεις να το διαβάζεις, θα φτιάξεις και τον φάρο.', circles: 'Έχει δύο κύκλους, γιατί είναι ή κλειδωμένο ή ξεκλείδωτο.', lamp: 'Το φανάρι δείχνει πώς είναι τώρα.' }),
  rails: { 'locked b': 'Έριξες κέρμα και το φανάρι πήγε στο «Ξεκλείδωτο».', 'open a': 'Πέρασες και το φανάρι γύρισε στο «Κλειδωμένο».', 'locked a': 'Έσπρωξες χωρίς κέρμα. Το φανάρι έμεινε στο «Κλειδωμένο».', 'open b': 'Ήταν ήδη ξεκλείδωτο. Με δεύτερο κέρμα έμεινε ίδιο.' },
  late: 'Τον φάρο τον έφτιαξες. Εδώ θα δεις και τις λέξεις.',   /* in place of the second of mind, when he comes back to it later */
  /* after the last of the four. With the third line the plates turn over */
  all: named({ arrow: 'Κάθε βέλος δείχνει πού πάει το φανάρι όταν κάνεις κάτι.', machine: 'Μια τέτοια μηχανή λέγεται αυτόματο.', letters: 'Στην εξέταση τα βέλη έχουν γράμματα. Εδώ a είναι το σπρώξιμο, b το κέρμα.' })
};

/* ---------- Walking words. at: when he stands where the word begins. after: when it is over, and with the line `double` the double circle is drawn ---------- */
export const WALK = {
  b: { at: ['Ό,τι γίνεται στο πορτάκι το γράφουμε με γράμματα, το ένα δίπλα στο άλλο.', 'Αυτό το λέμε λέξη. Η λέξη b σημαίνει: κάποιος έριξε ένα κέρμα.', 'Τώρα πας εσύ, στη θέση του φαναριού. Ανέβα στο βέλος b.'],
    after: named({ reason: 'Έμεινε ξεκλείδωτο, άρα ο επόμενος περνάει. Γι’ αυτό άναψε ΝΑΙ.', accepts: 'Λέμε ότι το αυτόματο δέχεται τη λέξη b.', double: 'Ο κύκλος του ΝΑΙ γράφεται διπλός.' }) },
  ba: { at: ['Το > δείχνει από πού ξεκινάει κάθε λέξη.', 'Η λέξη ba σημαίνει: πρώτα κέρμα, μετά σπρώξιμο.'],
    after: named({ passed: 'Πέρασες από τον διπλό κύκλο, αλλά δεν τελείωσες εκεί.', end: 'Τελείωσες στο «Κλειδωμένο», άρα ΟΧΙ. Μετράει μόνο πού τελειώνεις.' }) },
  empty: { at: ['Υπάρχει και λέξη χωρίς κανένα γράμμα. Τη λένε κενή και τη γράφουν ε.', 'Σημαίνει ότι δεν έγινε τίποτα. Πάτα κατευθείαν «Τέλος λέξης».'],
    after: ['Τελείωσες εκεί που ξεκίνησες, στο «Κλειδωμένο». Άρα ΟΧΙ.'] },
  own: { at: ['Βρες τώρα μια δική σου λέξη που να παίρνει ΝΑΙ.', 'Περπάτα σε όποια βέλη θέλεις και στο τέλος πάτα «Τέλος λέξης».'], after: w => [`Η ${w} παίρνει ΝΑΙ, γιατί τελειώνει στον διπλό κύκλο.`] }
};
/** What the exam calls all this. Then where they go now. */
export const LANGUAGE = named({ language: 'Όλες μαζί οι λέξεις που παίρνουν ΝΑΙ είναι η γλώσσα του αυτόματου.', ending: 'Εδώ είναι όσες τελειώνουν σε b.', state: 'Στην εξέταση ο κύκλος λέγεται κατάσταση.', kinds: 'Αυτή με το > είναι η αρχική. Οι διπλές είναι οι τελικές.' });
export const ONWARD = named({ complete: 'Το πορτάκι έχει όλα του τα βέλη, γι’ αυτό δεν ρωτάει τον πύργο.', go: 'Ωραία, τώρα ξέρεις. Πάμε στον φάρο, στην άκρη του μόλου.', keeper: 'Τον προσέχει ο Αργύρης. Θα τον βρεις στην πόρτα.' });
export const KNOWS = named({ complete: 'Το πορτάκι έχει όλα του τα βέλη, γι’ αυτό δεν ρωτάει τον πύργο.', words: 'Ωραία, τώρα ξέρεις και τις λέξεις.' });   /* in place of ONWARD, when the lighthouse shines already */
/** What does not fit the word he is walking: an arrow with another letter, an arrow of another circle, another circle without an arrow, letters where none are
    wanted. Then a word of his own that gets ΟΧΙ: what happened, the second time also what it takes, the third time together. */
export const ASTRAY = {
  letter: (got, want) => `Αυτό το βέλος γράφει ${got}. Η λέξη τώρα θέλει ${want}.`,
  away: name => `Αυτό το βέλος φεύγει από άλλον κύκλο. Γύρνα στο «${name}».`,
  disc: name => `Από κύκλο σε κύκλο πας μόνο με βέλος. Γύρνα στο «${name}».`,
  letters: 'Αυτή έχει γράμματα. Στάσου στον κύκλο με το > και πάτα μόνο «Τέλος λέξης».',
  no: w => `Η ${w} παίρνει ΟΧΙ, γιατί τελείωσε στο «Κλειδωμένο».`, take: 'Το τελευταίο βέλος πρέπει να σε πάει στον διπλό κύκλο.',
  together: 'Πάμε μαζί την ab. Πρώτα το βέλος a, μετά το βέλος b.'
};

/* ---------- The lighthouse ---------- */
/* call, off, same, boats, shines: Αργύρης. see, hint, together, road: grandma, or he if she is not there. landed: Φανή, who runs from her boat to the tolls.
   boats: while one looks at them (index.js). again: to whoever talks to Αργύρης once more, before and after. A lever does what its arrow says (lever() in play.js).
   lower: the first time that it goes down. «Δυνάμωσε» in the circle that has no arrow for it: nothing, as long as he has not been told what is missing in the drawing, and then empty. see: only while it is missing. With an arrow in its place it is IDLE.pull */
export const LIGHT = {
  call: ['Γεια σου. Εγώ προσέχω τον φάρο.', 'Κόλλησε στα χαμηλά. Τραβάω τον μοχλό και δεν δυναμώνει.', 'Κι οι βάρκες περιμένουν να δυναμώσει για να γυρίσουν.', 'Το σχέδιό του είναι εδώ μπροστά. Μπορείς να δεις τι φταίει;'],
  see: ['Εδώ a είναι το «δυνάμωσε» και b το «χαμήλωσε».', 'Στα «Χαμηλά» το a δεν πάει πουθενά. Γι’ αυτό ο φάρος ρωτάει τον πύργο.', 'Πιάσε το a και βάλ’ το στον κύκλο όπου πρέπει να πάει.'],
  lower: 'Να χαμηλώσει, χαμηλώνει. Να δυναμώσει δεν μπορεί.', nothing: 'Είδες; Τίποτα. Κοίτα το σχέδιο, εδώ μπροστά.', empty: 'Δεν έγινε τίποτα. Το βέλος a δεν πάει ακόμα πουθενά.',
  off: 'Τον δυνάμωσες, κι αυτός έσβησε!', same: 'Τον δυνάμωσες, κι έμεινε ίδιος.',
  hint: 'Είναι στα χαμηλά και τον δυναμώνεις. Πρέπει να πάει στα δυνατά.', together: 'Πάμε μαζί. Βάλ’ το στον κύκλο «Δυνατά».',
  boats: 'Δυνάμωσε! Κοίτα, γυρίζουν οι βάρκες!', shines: 'Σ’ ευχαριστώ. Τώρα μπορώ να πάω να ξαπλώσω λίγο.',
  road: named({ complete: 'Τώρα ο φάρος έχει όλα του τα βέλη. Δεν ρωτάει πια τον πύργο.', back: 'Γύρισε και η Φανή. Πάει στα διόδια, δίπλα στη γέφυρα.', go: 'Πάμε να τη βρούμε.' }),
  landed: 'Πάω στα διόδια. Έλα να με βρεις εκεί.', again: { before: 'Το σχέδιό του είναι εδώ μπροστά. Μπορείς να δεις τι φταίει;', after: 'Σ’ ευχαριστώ και πάλι. Καλό δρόμο!' }
};

/* ---------- Whoever comes to the lighthouse or the tolls and has not learned to read a drawing: he is asked there, by who stands there ---------- */
/* Αργύρης says the first three of LIGHT.call before it, and `argyris` in place of the last. fani: only in a save of an older version */
export const TURN = {
  argyris: 'Το σχέδιό του είναι εδώ μπροστά.', fani: 'Το σχέδιό τους είναι εδώ μπροστά.',
  ask: 'Ξέρεις να διαβάζεις ένα σχέδιο με κύκλους και βέλη;', options: ['Όχι ακόμα.', 'Ναι, ξέρω.'], no: 'Σου το δείχνει η γιαγιά σου, στο πορτάκι του μόλου. Σε περιμένω.'
};

/* ---------- The tolls ----------
   Tolls as everybody knows them (docs/script.md, «Τα διόδια»): one pays at the booth, the bar goes up, one passes, it comes down. b: somebody pays. a: somebody
   passes. No word of the little gate of the pier is said here: no coin, no slot, nothing is pushed or locked. */
/** One question for each arrow, in the order in which it happens. say: grandma does it, and stays in the middle of it (index.js). asks: what one sees at that
    moment, and it stands there as long as he thinks. yes: what one sees when it is right. no: what one sees when the arrow leads to another circle.
    hint: the second time. The third: TOLL.together */
export const ARROWS = {
  'locked a': { say: 'Η μπάρα είναι κάτω κι εγώ περνάω χωρίς να πληρώσω.', asks: 'Η μπάρα είναι κάτω και κάποιος περνάει χωρίς να πληρώσει. Τι πρέπει να γίνει;', yes: ['Χτυπάει συναγερμός, όπως το θέλει η Φανή.'],
    no: { locked: 'Πέρασα χωρίς να πληρώσω και δεν έγινε τίποτα.', open: 'Δεν πλήρωσα, κι όμως σηκώθηκε η μπάρα!' }, hint: 'Η Φανή το είπε: αν περάσεις χωρίς να πληρώσεις, χτυπάει συναγερμός.' },
  'alarm a': { say: 'Χτυπάει. Ας ξαναπεράσω, να δούμε αν σταματάει.', asks: 'Χτυπάει συναγερμός και κάποιος περνάει ξανά. Τι πρέπει να γίνει;', yes: ['Χτυπάει ακόμα. Σωστά.'],
    no: { locked: 'Ξαναπέρασα και σταμάτησε. Η Φανή είπε να μη σταματάει με τίποτα.', open: 'Ξαναπέρασα και σηκώθηκε η μπάρα. Κι ακόμα δεν έχω πληρώσει.' }, hint: 'Ο συναγερμός δεν σταματάει με τίποτα. Το βέλος γυρίζει στον ίδιο κύκλο.' },
  'alarm b': { say: 'Τώρα πληρώνω, μήπως σταματήσει.', asks: 'Χτυπάει συναγερμός και κάποιος πληρώνει. Τι πρέπει να γίνει;', yes: named({ closed: 'Χτυπάει ακόμα. Από αυτόν τον κύκλο κανένα βέλος δεν σε βγάζει.', trap: 'Έναν τέτοιο κύκλο τον λέμε παγίδα.' }),
    no: { locked: 'Πλήρωσα και σταμάτησε. Η Φανή είπε να μη σταματάει με τίποτα.', open: 'Πλήρωσα και σταμάτησε. Σηκώθηκε κιόλας η μπάρα!' }, hint: 'Ούτε με πληρωμή σταματάει. Το βέλος γυρίζει στον ίδιο κύκλο.' },
  'locked b': { say: 'Η Φανή έκλεισε τον συναγερμό κι αρχίζουμε από την αρχή. Τώρα πληρώνω.', asks: 'Η μπάρα είναι κάτω και κάποιος πληρώνει. Τι πρέπει να γίνει;', yes: ['Σηκώθηκε η μπάρα. Τώρα μπορώ να περάσω.'],
    no: { locked: 'Πλήρωσα, και η μπάρα έμεινε κάτω. Πάνε τα λεφτά μου.', alarm: 'Εγώ πλήρωσα και χτύπησε συναγερμός!' }, hint: 'Όποιος πληρώνει πρέπει να μπορεί να περάσει. Άρα η μπάρα σηκώνεται.' },
  'open b': { say: 'Ωχ, πλήρωσα και δεύτερη φορά.', asks: 'Η μπάρα είναι πάνω και κάποιος πληρώνει ξανά. Τι πρέπει να γίνει;', yes: ['Έμεινε πάνω. Τη δεύτερη φορά πλήρωσα τζάμπα: περνάει μόνο ένας.'],
    no: { locked: 'Πλήρωσα δύο φορές και κατέβηκε!', alarm: 'Πλήρωσα δύο φορές και χτύπησε συναγερμός!' }, hint: 'Ήταν ήδη πάνω και έτσι μένει. Το βέλος γυρίζει στον ίδιο κύκλο.' },
  'open a': { say: 'Και τώρα περνάω.', asks: 'Η μπάρα είναι πάνω και κάποιος περνάει. Τι πρέπει να γίνει μετά;', yes: ['Πέρασα και κατέβηκε. Ο επόμενος πρέπει να πληρώσει κι αυτός.'],
    no: { open: 'Πέρασα και έμεινε πάνω. Ο επόμενος θα περάσει χωρίς να πληρώσει.', alarm: 'Πλήρωσα, πέρασα και χτύπησε συναγερμός!' }, hint: 'Κι ο επόμενος πρέπει να πληρώσει. Άρα η μπάρα κατεβαίνει.' }
};
export const TOLL = {
  wish: ['Εσύ έφτιαξες τον φάρο; Σ’ ευχαριστώ!', 'Κόλλησαν και τα διόδια. Χωρίς αυτά δεν κατεβάζω τη γέφυρα.', 'Τα φτιάχνεις κι αυτά; Πληρώνεις στο σπιτάκι, σηκώνεται η μπάρα, περνάς.', 'Αν κάποιος περάσει χωρίς να πληρώσει, να χτυπάει συναγερμός.', 'Να μη σταματάει με τίποτα. Τον κλείνω μόνο εγώ.'],
  again: ['Πληρώνεις στο σπιτάκι, σηκώνεται η μπάρα, περνάς.', 'Αν περάσεις χωρίς να πληρώσεις, χτυπάει συναγερμός. Τον κλείνω μόνο εγώ.'],
  floor: ['Η μπάρα είναι κάτω, ή είναι πάνω, ή χτυπάει συναγερμός. Τρεις κύκλοι.', 'Εγώ θα κάνω ότι περνάω κι εσύ βάζεις κάθε φορά ένα βέλος.'],
  together: name => `Πάμε μαζί. Βάλ’ το στον κύκλο «${name}».`,
  start: { asks: 'Πώς είναι η μπάρα πριν έρθει κανείς;', say: ['Μπήκαν όλα τα βέλη. Λείπει το >: από πού ξεκινάει κάθε λέξη;'], yes: ['Σωστά. Πριν έρθει κανείς, η μπάρα είναι κάτω.'],
    no: { open: 'Έτσι ο πρώτος θα περάσει χωρίς να πληρώσει.', alarm: 'Χτυπάει συναγερμός και δεν έχει έρθει ακόμα κανείς.' }, hint: 'Πριν έρθει κανείς, δεν έχει πληρώσει κανείς. Άρα η μπάρα είναι κάτω.' },
  /* with the first line both lamps of the post blink once */
  finals: { asks: 'Σε ποιους κύκλους έχουν πληρώσει όλοι όσοι πέρασαν;', say: ['Μένει η πινακίδα. Ρωτάει αν πλήρωσαν όλοι όσοι πέρασαν.', 'Όπου η απάντηση είναι ΝΑΙ, ο κύκλος γίνεται διπλός.'],
    yes: { locked: 'Σωστά. Όσοι πέρασαν ως τώρα έχουν πληρώσει.', open: 'Σωστά. Κάποιος μόλις πλήρωσε και όλα είναι εντάξει.' }, more: 'Υπάρχει άλλος ένας.',
    /* when both are double: the third circle, and why it is not */
    trap: 'Η παγίδα μένει μονή: όποια λέξη πέσει μέσα παίρνει ΟΧΙ.',
    no: 'Εδώ κάποιος πέρασε χωρίς να πληρώσει. Άρα ΟΧΙ.', hint: 'ΟΧΙ είναι μόνο ο «Συναγερμός». Οι άλλοι δύο γίνονται διπλοί.', together: name => `Πάμε μαζί. Κάνε διπλό τον κύκλο «${name}».` },
  /* He tries them on foot. ready: grandma, when all of it is laid. rings: Φανή, when he has passed without paying. free: grandma, to whoever has paid first. twice: grandma, when it
     rings although he has paid as often as he has passed. works: Φανή, when he has done both */
  ready: 'Τα έφτιαξες. Δοκίμασέ τα: πρώτα πέρνα χωρίς να πληρώσεις.', rings: 'Χτυπάει! Ωραία, τον κλείνω. Τώρα πλήρωσε και πέρνα.', ringsLast: 'Χτυπάει! Ωραία, τον κλείνω.',
  free: 'Πέρνα τώρα και χωρίς να πληρώσεις. Να δούμε αν χτυπάει.', twice: 'Πλήρωσες δύο φορές, αλλά η μπάρα ανοίγει για έναν.', works: 'Δουλεύουν! Κατεβάζω τη γέφυρα. Εσύ θα περνάς δωρεάν.',
  after: named({ formula: 'Στην εξέταση αυτό το γράφουν: κάθε a αμέσως μετά από b.', meaning: 'Δηλαδή, κάθε πέρασμα αμέσως μετά από πληρωμή.' })
};

/* ---------- The sheet ---------- */
export const SHEET = {
  give: ['Πριν φύγεις, δες αυτό. Έπεσε στην εξέταση τον Ιούνιο.', 'Ζητάει ακριβώς αυτό που μόλις έφτιαξες.'],
  /* he has put it away without writing it, and he asks for it again */
  kept: 'Το κρατάω εγώ. Όποτε θες, ζήτα μου το.', back: 'Πάρ’ το πάλι. Ό,τι έγραψες είναι ακόμα εκεί.',
  thanks: 'Το έλυσες! Πιάνει δεκαπέντε μονάδες.',
  after: ['Εδώ είχες έτοιμους τους κύκλους. Στην εξέταση θα τους βρίσκεις εσύ.'],
  /* what comes now: the way of this version is over, or he came here first and the lighthouse still waits. over: he lit it last */
  end: 'Αυτό θα το μάθουμε μετά. Για σήμερα φτάνει, ώρα να ξυπνήσεις.', light: 'Αυτό θα το μάθουμε μετά. Πάμε τώρα στον φάρο, οι βάρκες περιμένουν.', over: 'Για σήμερα φτάνει. Ώρα να ξυπνήσεις.',
  left: 'Αυτό θα το μάθουμε μετά. Έμεινε το σχέδιο στο πορτάκι του μόλου.'   /* in place of end */
};

/** Once the road goes on behind the bridge (one line in src/game/places.js), as docs/script-plain.md has it («Από το χωριό στον Κάμπο»). sheet: in place of its `end`. back: in place of `over`, and whenever
    she is spoken to from then on */
export const OVER = {
  sheet: 'Πάμε, κατέβηκε η γέφυρα. Απέναντι παίρνουμε το τρένο.', back: 'Η γέφυρα είναι κάτω. Πάμε απέναντι, στον σταθμό.',
  goal: { text: 'Πέρνα τη γέφυρα μαζί με τη γιαγιά', want: 'Θέλουμε να φτάσουμε στον πύργο, στην άλλη άκρη του κόλπου.', why: 'Απέναντι είναι ο σταθμός, και στον πύργο πάμε με το τρένο.' }
};

/* ---------- Whoever talks to grandma again hears what is to be done now, once more and in other words ---------- */
export const IDLE = {
  /* back: he stands beyond the bar. She never says it to somebody beside her */
  gate: 'Ρίξε ένα κέρμα στη σχισμή και μετά σπρώξε την μπάρα.', back: 'Γύρνα από την μπλε πόρτα, να δούμε το σχέδιο.',
  /* where the lantern stands and what he does there. What he knows already is asked for once more where only that gets the lantern to the other circle */
  try: { 'locked b': 'Ρίξε κέρμα και κοίτα πού θα πάει το φανάρι.', 'open a': 'Έριξες το κέρμα. Τώρα σπρώξε την μπάρα και πέρνα.', 'locked a': 'Σπρώξε χωρίς να ρίξεις κέρμα.', 'open b': 'Ρίξε και δεύτερο κέρμα, πριν σπρώξεις.' },
  next: letter => 'Τώρα ανέβα στο βέλος ' + letter + '.',
  drawing: 'Κάθε λέξη ξεκινάει από τον κύκλο με το >.',
  word: 'Στάσου στο «Κλειδωμένο». Μετά ανέβα στο βέλος με το γράμμα της λέξης.',
  empty: 'Στάσου στον κύκλο με το > και πάτα μόνο «Τέλος λέξης».', own: 'Σταμάτα στον διπλό κύκλο και πάτα «Τέλος λέξης».',
  /* ask: the first time he asks for help at the lighthouse. light: the second time */
  toLight: 'Ο φάρος είναι στην άκρη του μόλου. Μίλα στον Αργύρη, στην πόρτα.', ask: 'Φέγγει χαμηλά και τον δυναμώνεις. Πώς πρέπει να φέγγει μετά;', light: 'Πιάσε το βέλος a, δίπλα στον κύκλο «Χαμηλά», και βάλ’ το στον κύκλο «Δυνατά».', pull: 'Τράβα «δυνάμωσε», να δούμε αν δουλεύει.',
  toTolls: 'Η Φανή είναι στα διόδια, δίπλα στη γέφυρα.', sheet: 'Πάρε το χαρτί από τη Φανή. Είναι θέμα της εξέτασης.', end: 'Για σήμερα φτάνει. Ώρα να ξυπνήσεις.', left: 'Στο πορτάκι του μόλου έμεινε ένα σχέδιο. Αν θες, πάμε να το δούμε.',
  /* he is to try the tolls. go: he has paid, and the bar is up */
  tolls: { free: ['Πέρνα κάτω από την μπάρα χωρίς να πληρώσεις. Να δούμε αν χτυπάει.'], pay: ['Πλήρωσε στο σπιτάκι και μετά πέρνα.'], go: ['Πλήρωσες και η μπάρα είναι πάνω. Πέρνα.'] },
  /* once for each book of hers that he has found, before what is to be done now */
  book: 'Βρήκες το βιβλίο μου! Διάβασέ το όποτε θέλεις.'
};
