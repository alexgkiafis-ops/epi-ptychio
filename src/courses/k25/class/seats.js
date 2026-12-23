/* Who sits where in classroom Κ25, what each of them is busy with, and what the awards put on the shelf, the wall and the
   window sills. Plain data and a little arithmetic, no three.js: the story writes this file and the tests read it.
   The first three are the people of the coast (docs/places/coast.md): name, voice, clothes and line are the ones they have everywhere,
   and `cast` says who they are in src/people/cast.js (the test compares them). The other nine are made up. When the story has names for
   them, only SEATS changes.

     SEATS    [{ id, name, line, voice, row, col, side, doing, colour, look, gaze }]   in the order they come up when nobody
              says who is back
       id         what the place that frees them passes to game.rescue(id). The coast: 'argyris' (lighthouse), 'arrow' (Φανή, the sheet
                  at the tolls), 'epsilon' (Στάθης, the telegraph, later)
       name, line who it is, and what it says when you talk to it in class. voice: a name from src/audio/voice.js
       row, col   0 to 2 from the blackboard, 0 to 3 from the windows      side: -1 or 1, which of the two chairs
       doing      one of DOING: each is busy with something of its own       colour: of what it wears
                  'on-desk': it sits on the desk itself, without a chair, and index.js gives it a body of its own
       look       for person() of src/people/people.js. With `cast`, what is different from there
       gaze       [to its left, up] in radians, where it looks while it sits
     AWARDS   [{ id, name, text, kind, at }]   id: what goes to game.award(id): 'june-1a' for the sheet, 'manuals' for all the books there are.
              name, text: for the notebook. kind: 'cup', 'frame', 'plant' or 'rosette'.
              at: 'shelf', 'wall' or 'sill'. An award that is not listed here gets a cup on the shelf, if there is room
     ROOM     how many of each fit: { shelf, wall, sill }
     SAVED    id → { name, line }, and HONOURS id → { name, text }: what src/game/places.js gives the notebook and the notices
     spot(seat)              { x, z } of the middle of its desk     chair(seat) → { x, z } where it sits
     BLOCK                   what you bump into at a place that is taken
     present({ saved, awards, count })   who is in class and what is on show: { here: [seat…], shown: [{ id, kind, at, n }…] }
                             saved, awards: lists of ids. count: how many are back, if that is more than the names we know
     lit(n)                  how many of the four lamps are on with n in class, and trying(n): the one that flickers, or -1
     warmth(n)               0 to 1: how warm the light is
     board(n)  boardSays(n)  what is chalked on the blackboard with n desks back, and what the pigeon reads there
     JUNE  EXAM              the sheet of June as boxes on the board, and the line about the exam. Where everything is on the board: board.js */

export const COURSE = 'k25';

/** The room is 11 × 9 m: x from -5.5 at the windows, z from -4.5 at the blackboard to 4.5 at the door. Desks stand on the
    tiles of the floor (1.375 × 1.7), two and two with the way to the blackboard between them. */
export const COLS = [-3.4375, -2.0625, 2.0625, 3.4375], ROWS = [-1.6, .1, 1.8], TILE = { x: 1.375, z: 1.7 };

export const DOING = ['on-desk', 'sleep', 'write', 'read', 'think', 'phone', 'coffee', 'cards', 'tower', 'tape', 'back', 'draw'];

export const SEATS = [
  { id: 'argyris', name: 'Αργύρης', line: 'Σελίδα ένα. Δεν βιάζομαι.', voice: 'argyris', row: 0, col: 1, side: 1, doing: 'on-desk', colour: '#5b6a8a', cast: 'argyris', look: { species: 'tortoise' }, gaze: [0, 0] },
  { id: 'epsilon', name: 'Στάθης', line: 'Περιμένω μια απάντηση. Ξύπνα με μόλις έρθει.', voice: 'mouse', row: 1, col: 1, side: 1, doing: 'sleep', colour: '#8f9ab8',
    cast: 'stathis', look: { species: 'mouse', face: { lids: 1 } }, gaze: [.2, -.5] },
  { id: 'loop', name: 'Η Λούπα', line: 'Γράφω την ίδια γραμμή. Όσες φορές θέλω, ή και καμία.', row: 0, col: 2, side: -1, doing: 'write', colour: '#d8674a',
    look: { species: 'rabbit', top: ['sweater', '#d8674a'], extras: ['glasses'] }, gaze: [0, -.45] },
  { id: 'reverse', name: 'Ο Ανάποδος', line: 'Το διαβάζω από το τέλος. Έτσι βγάζει νόημα.', row: 2, col: 0, side: -1, doing: 'read', colour: '#5f9a6a',
    look: { species: 'owl', build: 'round', top: ['shirt', '#5f9a6a'], extras: ['papers'] }, gaze: [0, -.2] },
  { id: 'halt', name: 'Ο Τερματίζει;', line: 'Κοιτάω το ρολόι. Ή θα κουνηθεί, ή όχι. Δεν γίνεται να το ξέρω από πριν.', row: 1, col: 3, side: 1, doing: 'think', colour: '#7a5f9f',
    look: { species: 'frog', build: 'thin', top: ['vest', '#7a5f9f'] }, gaze: [.25, .5] },
  { id: 'sink', name: 'Η Καταβόθρα', line: 'Όποιος μπει εδώ δεν ξαναβγαίνει. Εννοώ στο κινητό.', row: 2, col: 2, side: 1, doing: 'phone', colour: '#3f5a78',
    look: { species: 'fox', top: ['hoodie', '#3f5a78'], extras: ['phone'] }, gaze: [0, -.6] },
  { id: 'pump', name: 'Ο Φουσκωτής', line: 'Τον πίνω διπλό. Μετά τριπλό. Η λέξη μένει στη γλώσσα.', row: 1, col: 0, side: 1, doing: 'coffee', colour: '#c9785f',
    look: { species: 'bear', build: 'broad', top: ['tracksuit', '#c9785f'], bottom: 'tracksuit', extras: ['frappe'] }, gaze: [-.3, 0] },
  { id: 'union', name: 'Η Ένωση', line: 'Ή το ένα χαρτί ή το άλλο. Μέχρι να φυσήξει.', row: 2, col: 3, side: -1, doing: 'cards', colour: '#b8506e',
    look: { species: 'goat', top: ['sweater', '#b8506e'] }, gaze: [0, -.4] },
  { id: 'stack', name: 'Ο Στοίβας', line: 'Το βιβλίο που θέλω είναι το κάτω κάτω. Όπως πάντα.', row: 0, col: 3, side: 1, doing: 'tower', colour: '#4f8a8f',
    look: { species: 'hedgehog', build: 'short', top: ['sweater', '#4f8a8f'], extras: ['glasses'] }, gaze: [0, .1] },
  { id: 'tape', name: 'Η Ταινία', line: 'Γράφω, σβήνω, πάω αριστερά. Δεν με βιάζει κανείς.', row: 1, col: 2, side: -1, doing: 'tape', colour: '#d9cfb8',
    look: { species: 'stork', build: 'tall', top: ['shirt', '#d9cfb8'] }, gaze: [.3, -.5] },
  { id: 'free', name: 'Ο Ασυμφραζόμενος', line: 'Δεν με νοιάζει τι λέει ο διπλανός. Εξ ορισμού.', row: 2, col: 1, side: 1, doing: 'back', colour: '#9a7a52',
    look: { species: 'donkey', top: ['tee', '#9a7a52'], extras: ['shades'] }, gaze: [-.5, .5] },
  { id: 'arrow', name: 'Φανή', line: 'Κύκλοι, βέλη, αρχική, τελικές. Τώρα δεν αφήνω τίποτα λευκό.', voice: { like: 'crow', pitch: 1.1, rough: .3 }, row: 0, col: 0, side: 1, doing: 'draw', colour: '#6a78c9',
    cast: 'fani', look: { species: 'crow' }, gaze: [-.3, -.5] }
];

export const SAVED = Object.fromEntries(SEATS.map(s => [s.id, { name: s.name, line: s.line }]));

export const ROOM = { shelf: 4, wall: 4, sill: 2 };

export const AWARDS = [
  { id: 'june-1a', name: 'Θέμα 1α, Ιούνιος 2026', text: 'Έφτιαξες το αυτόματο των διοδίων και το έγραψες στο φύλλο.', kind: 'frame', at: 'wall' },
  { id: 'manuals', name: 'Όλο το ράφι', text: 'Μάζεψες όλα τα εγχειρίδια της γιαγιάς.', kind: 'plant', at: 'sill' }
];
export const HONOURS = Object.fromEntries(AWARDS.map(a => [a.id, { name: a.name, text: a.text }]));

/** What you bump into at a place that is taken, round the middle of its desk: the desk, and the two chairs behind it.
    Between one row's chairs and the next row's desks a pigeon gets through (it is .68 wide). */
export const BLOCK = { desk: { x: .62, z0: -.23, z1: .23, h: .78 }, chairs: { x: .55, z0: .3, z1: .74, h: .86 } };

export const spot = seat => ({ x: COLS[seat.col], z: ROWS[seat.row] });
/** The chair is behind the desk, on the side of the door. side 1: the one nearer the east wall. */
export const chair = seat => ({ x: COLS[seat.col] + seat.side * .3, z: ROWS[seat.row] + .5 });

/** Those who are named take their own seats. Whoever else is back takes the first that is free, so the room never shows
    fewer desks than the blackboard counts. */
export function present({ saved = [], awards = [], count = 0 } = {}, seats = SEATS, list = AWARDS, room = ROOM) {
  const here = seats.filter(s => saved.includes(s.id));
  for (const s of seats) if (here.length < Math.min(seats.length, Math.max(count, saved.length)) && !here.includes(s)) here.push(s);
  const used = { shelf: 0, wall: 0, sill: 0 }, shown = [];
  for (const id of awards) {
    const a = list.find(a => a.id === id) ?? { id, kind: 'cup', at: 'shelf' };
    if (used[a.at] < room[a.at]) shown.push({ ...a, n: used[a.at]++ });
  }
  /* In the order of the list, so that the same people give the same picture whoever came first. */
  return { here: seats.filter(s => here.includes(s)), shown };
}

/** A lamp for every three desks. The next one tries. */
export const lit = n => Math.max(0, Math.min(4, Math.floor(n / 3)));
export const trying = n => lit(n) < 4 ? lit(n) : -1;
export const warmth = (n, of = SEATS.length) => Math.max(0, Math.min(1, n / of));

/* ---------- The blackboard ---------- */

/** What is written on it with n desks back out of `of`: { count: [two lines], tally, big: [lines], small, struck }.
    struck: the small line has been crossed out, because the desks came back and the lesson had not begun. */
export function board(n, of = SEATS.length) {
  const full = n >= of;
  return {
    count: ['ΠΑΡΟΝΤΑ', 'ΘΡΑΝΙΑ'], tally: n,
    big: full ? ['Το μάθημα', 'αρχίζει.'] : ['Το μάθημα αρχίζει', 'μόλις γυρίσουν', 'τα θρανία.'],
    small: full ? 'Όποιος ήρθε τώρα, έχει χάσει μόνο την εισαγωγή.' : 'Τα θρανία γυρίζουν μόλις αρχίσει το μάθημα.',
    struck: n > 0 && !full
  };
}

/** The sheet of June as a row of boxes on the board: [name, points]. Together they are 100, and the pass mark is at 50. */
export const JUNE = [['1α', 15], ['1β', 10], ['2α', 15], ['2β', 10], ['3', 25], ['4', 25]];
export const EXAM = 'ΕΞΕΤΑΣΗ ΣΗΜΕΡΑ, ΜΕ ΤΗ ΔΥΣΗ';

/** What the pigeon reads there, in the shape of src/content/talk.js. */
export function boardSays(n, of = SEATS.length) {
  const b = board(n, of), who = 'Πίνακας', voice = 'paper', big = b.big.join(' ');   /* it is chalked in lines, and read as one sentence */
  if (n >= of) return [{ who, voice, text: `${big} Από κάτω: «${b.small}»` }, { text: `Παρόντα θρανία: ${n}. Δεν λείπει κανένα. Δεν το πιστεύει ούτε ο πίνακας.` }];
  return [
    { who, voice, text: big },
    { text: n ? `Από κάτω, σβησμένο με μια γραμμή: «${b.small}» ${n === 1 ? 'Γύρισε' : 'Γύρισαν'} ${n}, και μάθημα ακόμα τίποτα.` : `Από κάτω, με μικρά γράμματα: «${b.small}»` },
    { text: n ? `Παρόντα θρανία: ${n}. ${of - n === 1 ? 'Λείπει' : 'Λείπουν'} ${of - n}.` : 'Παρόντα θρανία: 0. Κάποιος το μέτρησε και το έγραψε.' }
  ];
}
