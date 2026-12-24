/* Who sits where in classroom Κ25, what each of them is busy with, and what the awards put on the shelf, the wall and the
   window sills. Plain data and a little arithmetic, no three.js: the story writes this file and the tests read it.
   The twelve fell asleep in the same lecture (docs/world.md, the table of the twelve). Whoever is helped in the other country wakes up, and only then has
   a desk: until then he sleeps on his chair, in his own way (nap). The three of the coast have the name, voice, clothes and line that they have
   everywhere, and `cast` says who they are in src/people/cast.js (the test compares them).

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
       nap        how it sleeps until it is helped: { nod, tilt, lean, roll, mouth, arms } of person() (people.js), and what lies there:
                  phone: lit in its hand   cup: on the floor beside it   look: what is different meanwhile
     AWARDS   [{ id, name, text, kind, at }]   id: what goes to game.award(id): 'june-1a' for the sheet, 'manuals' for all the books there are.
              name, text: for the notebook. kind: 'cup', 'frame', 'plant' or 'rosette'.
              at: 'shelf', 'wall' or 'sill'. An award that is not listed here gets a cup on the shelf, if there is room
     ROOM     how many of each fit: { shelf, wall, sill }
     SAVED    id → { name, line }, and HONOURS id → { name, text }: what src/game/places.js gives the notebook and the notices
     spot(seat)              { x, z } of the middle of its desk     chair(seat) → { x, z } where it sits
     MINE     { x, z, seat }: your own chair, at the end of the last row beside Δάφνη. seat: how high one sits
     BLOCK                   what you bump into at a place that is taken
     present({ saved, awards, count })   who is in class and what is on show: { here: [seat…], shown: [{ id, kind, at, n }…] }
                             saved, awards: lists of ids. count: how many are back, if that is more than the names we know
     lit(n)                  how many of the four lamps are on with n in class, and trying(n): the one that flickers, or -1
     warmth(n)               0 to 1: how warm the light is
     QUESTION  board(n)  boardSays(n, heard)  what is chalked on the blackboard with n desks back, and what the pigeon reads there
     JUNE  EXAM              the sheet of June as boxes on the board, and the line about the exam. Where everything is on the board: board.js */

export const COURSE = 'k25';

/** The room is 11 × 9 m: x from -5.5 at the windows, z from -4.5 at the blackboard to 4.5 at the door. Desks stand on the
    tiles of the floor (1.375 × 1.7), two and two with the way to the blackboard between them. */
export const COLS = [-3.4375, -2.0625, 2.0625, 3.4375], ROWS = [-1.6, .1, 1.8], TILE = { x: 1.375, z: 1.7 };

export const DOING = ['on-desk', 'hand', 'write', 'read', 'think', 'phone', 'coffee', 'cards', 'tower', 'tape', 'back', 'draw'];

export const SEATS = [
  { id: 'argyris', name: 'Αργύρης', line: 'Σελίδα ένα. Δεν βιάζομαι.', voice: 'argyris', row: 0, col: 1, side: 1, doing: 'on-desk', colour: '#5b6a8a', cast: 'argyris', look: { species: 'tortoise' }, gaze: [0, 0],
    nap: { nod: 30, lean: 12 } },
  { id: 'epsilon', name: 'Στάθης', line: 'Ήρθε απάντηση στο τηλεγραφείο. Έγραφε ΝΑΙ.', voice: 'mouse', row: 1, col: 1, side: 1, doing: 'hand', colour: '#8f9ab8',
    cast: 'stathis', look: { species: 'mouse' }, gaze: [0, .1],
    nap: { nod: 8, tilt: 30, roll: 8, arms: 'hang' } },
  { id: 'loop', name: 'Λένα', voice: { like: 'mouse', pitch: 1.05 }, line: 'Γράφω μόνη μου κανονικές εκφράσεις. Τις ελέγχω με μικρές λέξεις.', row: 0, col: 2, side: 1, doing: 'write', colour: '#d8674a',
    look: { species: 'rabbit', top: ['sweater', '#d8674a'], extras: ['glasses'] }, gaze: [0, -.45],
    nap: { nod: -34, lean: -10, mouth: .55, arms: 'hang' } },
  { id: 'reverse', name: 'Ξένια', line: 'Όταν μια μηχανή απαντάει πάντα ΝΑΙ ή ΟΧΙ, η γλώσσα της είναι αναδρομική.', row: 2, col: 0, side: -1, doing: 'read', colour: '#5f9a6a',
    look: { species: 'owl', build: 'round', top: ['shirt', '#5f9a6a'], extras: ['papers'] }, gaze: [0, -.2],
    nap: { nod: 4, lean: 0, arms: 'crossed' } },
  { id: 'halt', name: 'Λευτέρης', line: 'Η μηχανή μου δεν σταματάει ποτέ. Το είδα μόνος μου, χωρίς να ρωτήσω.', row: 1, col: 3, side: 1, doing: 'think', colour: '#7a5f9f',
    look: { species: 'frog', build: 'thin', top: ['vest', '#7a5f9f'] }, gaze: [.25, .5],
    nap: { nod: -20, tilt: -24, lean: -8, mouth: .4 } },
  { id: 'sink', name: 'Δάφνη', line: 'Αν δεν ξέρω, γράφω μόνο ΔΕΝ ΓΝΩΡΙΖΩ. Αν ξέρω την αναγωγή, τη γράφω ολόκληρη.', row: 2, col: 2, side: 1, doing: 'phone', colour: '#3f5a78',
    look: { species: 'fox', top: ['hoodie', '#3f5a78'], extras: ['phone'] }, gaze: [0, -.6],
    nap: { nod: 26, lean: 8, phone: true } },
  { id: 'pump', name: 'Τάσος', voice: { like: 'argyris', pitch: .9 }, line: 'Έγραψα ολόκληρη απόδειξη με το Θεώρημα Άντλησης. Και μετά ήπια τον καφέ μου.', row: 1, col: 0, side: 1, doing: 'coffee', colour: '#c9785f',
    look: { species: 'bear', build: 'broad', top: ['tracksuit', '#c9785f'], bottom: 'tracksuit', extras: ['frappe'] }, gaze: [-.3, 0],
    nap: { nod: 24, tilt: -18, lean: -4, mouth: .3, arms: 'crossed', cup: true, look: { extras: [] } } },
  { id: 'union', name: 'Μαρίνα', voice: { like: 'crow', pitch: 1 }, line: 'Για την ένωση βάζω μία νέα αρχική κατάσταση και δύο βέλη ε.', row: 2, col: 3, side: -1, doing: 'cards', colour: '#b8506e',
    look: { species: 'goat', top: ['sweater', '#b8506e'] }, gaze: [0, -.4],
    nap: { nod: 34, lean: 34, arms: 'hang' } },
  { id: 'stack', name: 'Σταύρος', line: 'Έμεινα έξι ώρες κλεισμένος στο ασανσέρ. Τώρα ανεβαίνω με τα πόδια.', row: 0, col: 3, side: 1, doing: 'tower', colour: '#4f8a8f',
    look: { species: 'hedgehog', build: 'short', top: ['sweater', '#4f8a8f'], extras: ['glasses'] }, gaze: [0, .1],
    nap: { nod: 10, tilt: -30, roll: -8 } },
  { id: 'tape', name: 'Παύλος', line: 'Γράφω, σβήνω και γυρίζω πίσω. Τώρα το κάνει πάλι η μηχανή.', row: 1, col: 2, side: 1, doing: 'tape', colour: '#d9cfb8',
    look: { species: 'stork', build: 'tall', top: ['shirt', '#d9cfb8'] }, gaze: [.3, -.5],
    nap: { nod: 0, lean: -1 } },
  { id: 'free', name: 'Ελευθερία', line: 'Το θέμα 2 το έγραψα τελικά. Και τα δύο μισά.', row: 2, col: 1, side: 1, doing: 'back', colour: '#9a7a52',
    look: { species: 'donkey', top: ['tee', '#9a7a52'], extras: ['shades'] }, gaze: [-.5, .5],
    nap: { nod: -14, lean: -14, arms: 'crossed' } },
  { id: 'arrow', name: 'Φανή', line: 'Κύκλοι, βέλη, αρχική, τελικές. Τώρα δεν αφήνω τίποτα λευκό.', voice: { like: 'crow', pitch: 1.1, rough: .3 }, row: 0, col: 0, side: 1, doing: 'draw', colour: '#6a78c9',
    cast: 'fani', look: { species: 'crow' }, gaze: [-.3, -.5],
    nap: { nod: 40, lean: 16, tilt: 10, arms: 'crossed' } }
];

export const SAVED = Object.fromEntries(SEATS.map(s => [s.id, { name: s.name, line: s.line }]));

export const ROOM = { shelf: 4, wall: 4, sill: 2 };

export const AWARDS = [
  { id: 'june-1a', name: 'Θέμα 1α, Ιούνιος 2026', text: 'Έφτιαξες το αυτόματο των διοδίων και το έγραψες στο φύλλο.', kind: 'frame', at: 'wall' },
  { id: 'sep19-1a', name: 'Θέμα 1α, Σεπτέμβριος 2019', text: 'Έλυσες το φύλλο του τηλεγραφείου.', kind: 'frame', at: 'wall' },
  { id: 'fewest', name: 'Ούτε ένας κύκλος παραπάνω', text: 'Έφτιαξες το αυτόματο του τηλεγραφείου με τις λιγότερες καταστάσεις.', kind: 'rosette', at: 'wall' },
  { id: 'july-1a', name: 'Θέμα 1α, Ιούλιος', text: 'Έγραψες το φύλλο της διαλογής στον Κάμπο.', kind: 'frame', at: 'wall' },
  { id: 'sept-1b', name: 'Θέμα 1β, Σεπτέμβριος', text: 'Έγραψες το φύλλο του τρένου στον Κάμπο.', kind: 'frame', at: 'wall' },
  { id: 'sept-1b-no', name: 'Θέμα 1β, η άλλη γλώσσα', text: 'Απέδειξες ότι κανένα αυτόματο δεν φτάνει.', kind: 'cup', at: 'shelf' },
  { id: 'june-2a', name: 'Θέμα 2α, Ιούνιος 2026', text: 'Έγραψες τη γραμματική για τα ασανσέρ του Βουνού.', kind: 'frame', at: 'wall' },
  { id: 'june-2b', name: 'Θέμα 2β, Ιούνιος 2026', text: 'Έγραψες το φύλλο στην κορυφή του Βουνού.', kind: 'frame', at: 'wall' },
  { id: 'june-3', name: 'Θέμα 3, Ιούνιος 2026', text: 'Έγραψες το φύλλο του Αρχείου, στο Οροπέδιο.', kind: 'cup', at: 'shelf' },
  { id: 'july-2014-3', name: 'Θέμα 3, Ιούλιος 2014', text: 'Έγραψες και το παλιό θέμα του Αρχείου.', kind: 'cup', at: 'shelf' },
  { id: 'sept21-3', name: 'Θέμα 3, Σεπτέμβριος 2021', text: 'Έγραψες την αναγωγή του ψαρά, στον Πύργο.', kind: 'cup', at: 'shelf' },
  { id: 'sept24-3', name: 'Θέμα 3, Σεπτέμβριος 2024', text: 'Έγραψες το δεύτερο φύλλο του Πύργου.', kind: 'cup', at: 'shelf' },
  { id: 'sunset', name: 'Έδυσε ο ήλιος', text: 'Ο Παντογνώστης απαντάει ξανά, και η χώρα δουλεύει.', kind: 'plant', at: 'sill' },
  { id: 'mock', name: 'Η εξέταση', text: 'Έγραψες ολόκληρη εξέταση στο αμφιθέατρο.', kind: 'frame', at: 'wall' },
  { id: 'manuals', name: 'Όλο το ράφι', text: 'Μάζεψες όλα τα εγχειρίδια της γιαγιάς.', kind: 'plant', at: 'sill' }
];
export const HONOURS = Object.fromEntries(AWARDS.map(a => [a.id, { name: a.name, text: a.text }]));

/** What you bump into at a place that is taken, round the middle of its desk: the desk, and the two chairs behind it.
    Between one row's chairs and the next row's desks a pigeon gets through (it is .68 wide). */
export const BLOCK = { desk: { x: .62, z0: -.23, z1: .23, h: .78 }, chairs: { x: .55, z0: .3, z1: .74, h: .86 } };

export const spot = seat => ({ x: COLS[seat.col], z: ROWS[seat.row] });
/** Yours: the empty one at the end of the last row, by the way to the door, two steps from it. */
export const MINE = { x: COLS[2] - .3, z: ROWS[2] + .5, seat: .465 };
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

/** What he writes there word by word and never wipes away, until the end of the game (docs/world.md). */
export const QUESTION = 'Υπάρχει μηχανή που απαντάει σωστά σε κάθε ερώτηση;';
/** The count over it, with n desks back. */
export const board = n => ({ count: 'ΠΑΡΟΝΤΑ ΘΡΑΝΙΑ:', tally: n });

/** The sheet of June as a row of boxes on the board: [name, points]. Together they are 100, and the pass mark is at 50. */
export const JUNE = [['1α', 15], ['1β', 10], ['2α', 15], ['2β', 10], ['3', 25], ['4', 25]];
export const EXAM = 'ΕΞΕΤΑΣΗ ΣΗΜΕΡΑ, ΜΕΤΑ ΤΟ ΜΑΘΗΜΑ';

/** What the pigeon reads there, in the shape of src/content/talk.js. heard: the lecture has been given, so the question stands there. */
export function boardSays(n, heard = true, of = SEATS.length) {
  const who = 'Πίνακας', voice = 'paper', count = { text: n === of ? `Παρόντα θρανία: ${n}. Δεν λείπει κανένα.` : `Παρόντα θρανία: ${n}. ${of - n === 1 ? 'Λείπει' : 'Λείπουν'} ${of - n}.` };
  return heard ? [{ who, voice, text: `«${QUESTION}»` }, count] : [count];
}
