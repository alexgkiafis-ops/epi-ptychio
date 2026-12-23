/* What the doors say to whoever stands before them (docs/places/opening.md, 4.2, 4.3, 4.5, 4.6), and which of it when. Greek for the player
   lives here, in data.js and in lodge/lines.js. What they say inside their heads is in head/lines.js.

   SAYS    door → {
     mat          the first time you step on the mat          again     when you come back to a door that is open
     knock        'mood letter' → lines, said in turn. 'mood' alone: for every letter there. Several in a row: the third one is the third
     row          { 8: … } so many letters in one word        trill     a, b, a, b, faster than one can think
     gap          it fell into its hole                       lost      every knock and bell after that
     nothing      a bell without a knock, whether it opens or not
     no           'mood' → lines, for a bell that does not open. third, thirdNothing: the third of those in a row
     chained      a bell that opens by a hand
     yes          [[from so many letters, line]…] for a bell that opens
   }
   reply(door, e, tally)   the line for what has just happened, or null. e: see door.js. tally: { row, swing, shut, empty, turns: {} }, which it keeps */
const STONE = ['Χμφ.', 'Χμφ.', 'Ό,τι και να χτυπήσεις. Χμφ.'];

export const SAYS = {
  thodoros: {
    mat: 'Ζζζ… όλοι κάτω πήγαν… ζζζ.',
    again: 'Για παρέα ήρθες; Κλείνω, να μου χτυπήσεις σωστά.',
    knock: {
      'sleepy a': ['Ε! Ξύπνιος είμαι.', 'Παρών!'], 'awake a': ['Ξύπνιος, είπα.', 'Ναι, ναι.'],
      'awake b': ['Αχ, αυτό το ντουπ. Με νανουρίζει.', 'Μμμ…'], 'sleepy b': ['Ζζζ.']
    },
    row: { 8: 'Ακόμα χτυπάς;', 16: 'Μυθιστόρημα γράφεις; Εγώ κρατάω μόνο τη διάθεση.' },
    trill: 'Α-πο-φά-σι-σε!',
    nothing: ['Κουδούνι, σκέτο; Χωρίς γράμμα δεν ξυπνάω.'], thirdNothing: 'Τρία κουδούνια, κανένα γράμμα. Χτύπα μου πρώτα, παιδί μου.',
    no: { sleepy: ['Κουδούνι; Τώρα που με έπαιρνε ο ύπνος; Όχι, παιδί μου.'] }, third: 'Κοίτα με. Σου μοιάζω για ξύπνιος;',
    yes: [[6, 'Τόσα χτύπησες; Εμένα μου έμεινε μόνο ότι είμαι ξύπνιος. Πέρνα.'], [3, 'Ξύπνιος. Πέρνα.'], [1, 'Ένα τικ και ξύπνησα. Πέρνα.']]
  },
  voula: {
    again: 'Πάλι εσύ, χρυσό μου; Χτύπα, αλλά ευγενικά.',
    knock: {
      hurt: STONE, 'calm a': ['Ωραία.', 'Ευγενικό.'], 'calm b': ['Ε! …Καλά. Ένα το αντέχω.'],
      'sulky b': ['Δύο; Στη σειρά; Σ’ εμένα;'], 'sulky a': ['Α, μάλιστα. Ηρέμησα.']
    },
    gap: ['…Πού ήμουν; Αυτή η λέξη χάθηκε.'],
    nothing: ['Λέξη χωρίς γράμματα; Μια χαρά λέξη. Ούτε ένα bb μέσα.'],
    no: { hurt: ['Όχι.'] },
    chained: ['Πάλι ναι. Και πάλι αλυσίδα.'],
    yes: [[1, 'Πέρνα, χρυσό μου.']]
  },
  neos: {
    again: 'Κλείνω, να ξαναχτυπήσετε! Μου αρέσει πολύ αυτό.',
    knock: {
      'quiet a': ['Α, χωρίς ετοιμασία. Τέλος.'], 'quiet b': ['Έτοιμος!'], 'ready b': ['Έτοιμος, είπα!', 'Πιο έτοιμος δεν γίνομαι.'],
      'ready a': ['Το a είχε το b του. Ωραία.', 'Κι αυτό με το b του.'], hurt: STONE
    },
    nothing: ['Ο κύριος Κανένας, αυτοπροσώπως. Περάστε.'],
    no: { hurt: ['Όχι. Αυτή τη γέφυρα τη δέσατε εσείς. Δουλεύει!', 'Όχι. Κανόνας είναι αυτός.'] },
    yes: [[1, 'Περάστε!']]
  }
};

export const PEOPLE = {
  argyris: { name: 'Αργύρης', voice: 'argyris' },
  /* The words squeak at the height of the letter that speaks. */
  a: { voice: 'letter-a' }, b: { voice: 'letter-b' }
};

/** What stands on the door, its buttons and its spots. */
export const UI = {
  knock: 'Χτύπα', back: 'Πίσω', bell: 'Κουδούνι', shut: 'Κλειστά', open: 'Άνοιξε', enter: 'Μπες', slot: 'από τη θυρίδα',
  latch: 'Κράτα', latchOf: 'το μάνταλο', give: 'Δώσε', parcel: 'το δέμα',
  gap: 'Κενό', empty: 'η λέξη χωρίς κανένα γράμμα', mindless: 'Χωρίς μυαλό', pass: 'ΠΕΡΝΑΕΙ', fail: 'ΔΕΝ ΠΕΡΝΑΕΙ'
};

/** The pencil notes under the rule, one more with every bell, whichever door it is (5). The third column of the formula they belong to. */
export const NOTES = [
  ['w', 'ό,τι χτύπησες'],
  ['∈ {a,b}*', 'είναι μία από τις λέξεις με a και b: όσα γράμματα θες, ακόμα και κανένα'],
  ['|', 'τέτοια που'],
  ['{ … }', 'όλες μαζί: οι λέξεις στις οποίες πρέπει να ανοίγω, και καμία άλλη']
];

export function reply(door, e, tally) {
  const s = door.says, turn = (key, list) => { const n = tally.turns[key] ?? 0; tally.turns[key] = n + 1; return list[n % list.length]; };
  if (e.type === 'stand') return e.again ? s.again ?? null : tally.stood === 1 ? s.mat ?? null : null;
  if (e.type === 'knock') {
    if (e.lost) return null;
    if (e.fell) return s.gap ? turn('gap', s.gap) : null;
    if (tally.swing >= 5 && s.trill) { tally.swing = 0; return s.trill; }
    if (s.row?.[tally.row]) return s.row[tally.row];
    const key = `${e.from} ${e.letter}`, list = s.knock[key] ?? s.knock[e.from];
    return list ? turn(s.knock[key] ? key : e.from, list) : null;
  }
  if (e.fell) return null;
  if (!e.word) return !e.opens && tally.empty % 3 === 0 && s.thirdNothing || turn('nothing', s.nothing);
  if (e.chained) return turn('chained', s.chained);
  if (e.opens) return s.yes.find(([n]) => e.word.length >= n)[1];
  return (tally.shut - tally.empty) % 3 === 0 && s.third || turn(`no ${e.from}`, s.no[e.from] ?? ['Όχι.']);
}
