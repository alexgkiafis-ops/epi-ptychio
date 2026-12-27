/* Who sits where in classroom Κ25, what lies on each desk, what each of them is busy with, and what the awards put on the shelf, the wall and the
   window sills. Plain data and a little arithmetic, no three.js: the story writes this file and the tests read it.
   The twelve fell asleep in the same lecture (docs/world.md, the table of the twelve), each on his own desk and in his own way (nap). Whoever is helped
   in the other country wakes up and sits up, busy with something (doing). Nobody counts anything: who is awake is how far the player has got.
   The three of the coast have the name, voice and clothes that they have everywhere, and `cast` says who they are in src/people/cast.js
   (the test compares them). Whoever is awake thinks that it was a dream, and tells it in one line, word for word as docs/script.md has it («Αίθουσα»).

     SEATS    [{ id, name, line, voice, row, col, side, doing, colour, look, gaze, has, nap }]   in the order they come up when nobody says who is awake
       id         what the place that frees them passes to game.rescue(id). The coast: 'argyris' (lighthouse), 'arrow' (Φανή, the sheet
                  at the tolls), 'epsilon' (Στάθης, the telegraph, later)
       name, line who it is, and what it says when you talk to it in class, and on the card that says it is awake. voice: a name from src/audio/voice.js
       row, col   0 to 3 from the blackboard, 0 to 3 from the windows      side: -1 or 1, to which side its chair is turned a little, and its things lie
       doing      one of DOING, once it is awake: each is busy with something of its own, on his chair       colour: of what it wears
       look       for person() of src/people/people.js. With `cast`, what is different from there
       gaze       [to its left, up] in radians, where it looks while it sits
       has        what lies on its desk, asleep or awake: names from LAID, at most two
       nap        how it sleeps on its desk until it is helped:
                  on      what the head lies on: 'arms' 'desk' 'book' (an open one) 'books' (two closed ones) 'notes' (what it was writing)
                  back    metres back on the chair so neither hands nor tail stick into the aisle
                  turn    degrees the head is turned to its left: a cheek lies down. 0: the face
                  arms    'fold' under the head, 'reach' one of them out over the desk, 'lap' under the desk. Wings stay at the sides
                  nod, tilt, roll, mouth   for the doze of person()      rest: how high the middle of the head lies, in heads (.4)
                  with    one thing more that lies there meanwhile ('phone', lit)      look: what is different meanwhile
     AWARDS   [{ id, name, text, kind, at }]   id: what goes to game.award(id): 'june-1a' for the sheet, 'manuals' for all the books there are.
              name, text: for the notebook. kind: 'cup', 'frame', 'plant' or 'rosette'.
              at: 'shelf', 'wall' or 'sill'. An award that is not listed here gets a cup on the shelf, if there is room
     ROOM     how many of each fit: { shelf, wall, sill }
     SAVED    id → { name, line }, and HONOURS id → { name, text }: what src/game/places.js gives the notebook and the notices
     spot(seat)              { x, z } of the middle of its desk     chair(seat) → { x, z } where it sits, behind the middle of it
     MINE     { x, z, seat, chair, desk, beside }: where you sit, how high, your own chair and desk (the only empty ones: last full row, by the way to
              the door), and where you stand when you have got up
     BLOCK                   what you bump into at a desk: the desk, and the chair behind it
     present({ saved, awards, count })   who is awake and what is on show: { here: [seat…], shown: [{ id, kind, at, n }…] }
                             saved, awards: lists of ids. count: how many are awake, if that is more than the names we know
     lit(n)                  how many of the four lamps are on with n of them awake, and trying(n): the one that flickers, or -1
     warmth(n)               0 to 1: how warm the light is
     LAST                    who wakes up last, at the very end of the story: Δάφνη, at the desk beside yours
     LAID  PILLOW            what can lie on a desk, and what a head can lie on
     QUESTION  HEADING  boardSays(heard, answered)   what is chalked on the blackboard, and what the pigeon reads there
     JUNE  EXAM              the sheet of June as boxes on the board, and the line about the exam. Where everything is on the board: board.js */

export const COURSE = 'k25';

/** The room is 11 × 9 m: x from -5.5 at the windows, z from -4.5 at the blackboard to 4.5 at the door. Desks stand on the
    tiles of the floor (1.375 × 1.7), two and two with the way to the blackboard between them: three rows of four, and one more desk at the
    back by the windows. Thirteen, with yours. */
export const COLS = [-3.4375, -2.0625, 2.0625, 3.4375], ROWS = [-1.6, .1, 1.8, 3.5], TILE = { x: 1.375, z: 1.7 };

/** What can lie on a desk (THINGS in sitters.js draws them), and what a head can lie on → how high that is over the desk, in metres. */
export const LAID = ['case', 'notes', 'book', 'books', 'open', 'cup', 'frappe', 'phone'], PILLOW = { desk: 0, arms: .09, notes: .004, book: .02, books: .08 };

export const DOING = ['page', 'hand', 'write', 'read', 'think', 'phone', 'coffee', 'cards', 'tower', 'tape', 'back', 'draw'];

export const SEATS = [
  { id: 'argyris', name: 'Αργύρης', line: 'Είδα ένα πολύ περίεργο όνειρο. Ήμουν, λέει, φαροφύλακας και το φως του φάρου δεν δυνάμωνε με τίποτα.', voice: 'argyris', row: 0, col: 1, side: 1, doing: 'page', colour: '#5b6a8a', cast: 'argyris', look: { species: 'tortoise' }, gaze: [0, -.5],
    has: ['case'], nap: { on: 'book', turn: 0, nod: 22, arms: 'lap', rest: .34 } },
  { id: 'epsilon', name: 'Στάθης', line: 'Ονειρεύτηκα ότι έστελνα τηλεγραφήματα, το ένα μετά το άλλο, και δεν μου απαντούσε κανείς.', voice: 'mouse', row: 1, col: 1, side: 1, doing: 'hand', colour: '#8f9ab8',
    cast: 'stathis', look: { species: 'mouse' }, gaze: [0, .1],
    has: ['notes'], nap: { on: 'arms', turn: 72, nod: 14, arms: 'fold' } },
  { id: 'loop', name: 'Λένα', voice: { like: 'mouse', pitch: 1.05 }, line: 'Είδα στον ύπνο μου ότι έβαζα βαγόνια στη σειρά. Από πού κι ως πού βαγόνια, δεν έχω ιδέα.', then: ['k25/plain', 'Να σου πω κάτι περίεργο; Είδα στον ύπνο μου ότι δούλευα σε έναν σταθμό με τρένα. Είχα και σφυρίχτρα!'], row: 0, col: 2, side: -1, doing: 'write', colour: '#d8674a',
    look: { species: 'rabbit', top: ['sweater', '#d8674a'], extras: ['glasses'] }, gaze: [0, -.45],
    has: ['book'], nap: { on: 'notes', back: .14, turn: -64, nod: 18, arms: 'reach', mouth: .3 } },
  { id: 'reverse', name: 'Ξένια', line: 'Είδα ότι με είχαν βάλει να φυλάω μια πύλη, και ούτε που θυμάμαι τι είχε από πίσω.', row: 2, col: 0, side: -1, doing: 'read', colour: '#5f9a6a',
    look: { species: 'owl', build: 'round', top: ['shirt', '#5f9a6a'], extras: ['papers'] }, gaze: [0, -.2],
    has: ['cup'], nap: { on: 'books', turn: -28, nod: 44, arms: 'lap', rest: .72, look: { extras: [] } } },
  { id: 'halt', name: 'Λευτέρης', line: 'Ονειρεύτηκα ότι έτρεχα ένα πρόγραμμα στον υπολογιστή και περίμενα με τις ώρες να τελειώσει.', row: 1, col: 3, side: 1, doing: 'think', colour: '#7a5f9f',
    look: { species: 'frog', build: 'thin', top: ['vest', '#7a5f9f'] }, gaze: [.25, .5],
    has: ['notes'], nap: { on: 'desk', turn: -80, nod: 8, arms: 'lap', mouth: .5 } },
  { id: 'sink', name: 'Δάφνη', line: 'Ονειρεύτηκα ότι ήμουν πάνω σε έναν πύργο και είχε τόσο ωραία θέα που δεν ήθελα να ξυπνήσω.', row: 2, col: 3, side: 1, doing: 'phone', colour: '#3f5a78',
    look: { species: 'fox', top: ['hoodie', '#3f5a78'], extras: ['phone'] }, gaze: [0, -.6],
    has: ['case'], nap: { on: 'arms', back: -.06, turn: 78, nod: 10, arms: 'fold', with: 'phone', look: { extras: [] } } },
  { id: 'pump', name: 'Τάσος', voice: { like: 'argyris', pitch: .9 }, line: 'Όλη την ώρα μετρούσα σακιά στον ύπνο μου. Νιώθω σαν να μην κοιμήθηκα καθόλου.', row: 1, col: 0, side: 1, doing: 'coffee', colour: '#c9785f',
    look: { species: 'bear', build: 'broad', top: ['tracksuit', '#c9785f'], bottom: 'tracksuit', extras: ['frappe'] }, gaze: [-.3, 0],
    has: [], nap: { on: 'desk', back: .14, turn: 84, nod: 6, roll: 6, arms: 'lap', mouth: .35, with: 'frappe', look: { extras: [] } } },
  { id: 'union', name: 'Μαρίνα', voice: { like: 'crow', pitch: 1 }, line: 'Ονειρεύτηκα ότι είχα μπει σε ένα τρένο και περίμενα να φύγουμε, αλλά δεν ξεκινούσε με τίποτα.', row: 2, col: 1, side: 1, doing: 'cards', colour: '#b8506e',
    look: { species: 'goat', top: ['sweater', '#b8506e'] }, gaze: [0, -.4],
    has: ['book'], nap: { on: 'arms', turn: -70, nod: 16, arms: 'fold' } },
  { id: 'stack', name: 'Σταύρος', line: 'Είδα ότι καθόμουν σε μια πέτρα που κρεμόταν από έναν γερανό και δεν μπορούσα να κατέβω. Ακόμα χτυπάει η καρδιά μου.', row: 1, col: 2, side: -1, doing: 'tower', colour: '#4f8a8f',
    look: { species: 'hedgehog', build: 'short', top: ['sweater', '#4f8a8f'], extras: ['glasses'] }, gaze: [0, .1],
    has: ['cup'], nap: { on: 'books', turn: 66, nod: 12, arms: 'lap' } },
  { id: 'tape', name: 'Παύλος', line: 'Ονειρεύτηκα ότι έψαχνα κάτι χαρτιά σε ένα αρχείο και, όσο κι αν έψαχνα, δεν τελείωναν ποτέ.', row: 0, col: 3, side: 1, doing: 'tape', colour: '#4a86b8',
    look: { species: 'stork', build: 'tall', top: ['shirt', '#4a86b8'] }, gaze: [.3, -.5],
    has: ['notes'], nap: { on: 'desk', back: .14, turn: 90, nod: -4, arms: 'lap', rest: .38 } },
  { id: 'free', name: 'Ελευθερία', line: 'Ονειρεύτηκα ότι περίμενα ένα τελεφερίκ που δεν έλεγε να έρθει.', row: 3, col: 0, side: -1, doing: 'back', colour: '#9a7a52',
    look: { species: 'donkey', top: ['tee', '#9a7a52'], extras: ['shades'] }, gaze: [-.5, .5],
    has: ['cup', 'book'], nap: { on: 'arms', turn: 60, nod: 20, roll: -5, arms: 'fold' } },
  { id: 'arrow', name: 'Φανή', line: 'Είδα στον ύπνο μου ότι δούλευα σε διόδια και είχε έναν συναγερμό που μου έσπαγε τα νεύρα.', voice: { like: 'crow', pitch: 1.1, rough: .3 }, row: 0, col: 0, side: 1, doing: 'draw', colour: '#6a78c9',
    cast: 'fani', look: { species: 'crow' }, gaze: [-.3, -.5],
    has: ['case'], nap: { on: 'notes', turn: -60, nod: 10, arms: 'lap', rest: .64 } }
];

export const LAST = 'sink';
export const SAVED = Object.fromEntries(SEATS.map(s => [s.id, { name: s.name, line: s.line }]));
/** What he dreamt, once that region is in the game. open: the places that are (src/game/places.js) */
export const dreams = open => Object.fromEntries(SEATS.map(s => [s.id, { name: s.name, line: s.then && open.includes(s.then[0]) ? s.then[1] : s.line }]));

export const ROOM = { shelf: 4, wall: 4, sill: 2 };

export const AWARDS = [
  { id: 'june-1a', name: 'Θέμα 1α, Ιούνιος 2026', text: 'Έφτιαξες το αυτόματο των διοδίων και το έγραψες στο φύλλο.', kind: 'frame', at: 'wall' },
  { id: 'sep19-1a', name: 'Θέμα 1α, Σεπτέμβριος 2019', text: 'Έλυσες το φύλλο του τηλεγραφείου.', kind: 'frame', at: 'wall' },
  { id: 'fewest', name: 'Ούτε ένας κύκλος παραπάνω', text: 'Έφτιαξες το αυτόματο του τηλεγραφείου με τις λιγότερες καταστάσεις.', kind: 'rosette', at: 'wall' },
  { id: 'june21-1a', name: 'Θέμα 1α, Ιούνιος 2021', text: 'Βρήκες μόνος σου τους κύκλους, και το έδειξες στη Λένα.', kind: 'frame', at: 'wall' },
  { id: 'sept-1b', name: 'Θέμα 1β, Σεπτέμβριος', text: 'Έγραψες το φύλλο του τρένου στον Κάμπο.', kind: 'frame', at: 'wall' },
  { id: 'sept-1b-no', name: 'Θέμα 1β, η άλλη γλώσσα', text: 'Απέδειξες ότι κανένα αυτόματο δεν φτάνει.', kind: 'cup', at: 'shelf' },
  { id: 'june-2a', name: 'Θέμα 2α, Ιούνιος 2026', text: 'Έγραψες τη γραμματική για τα ασανσέρ του Βουνού.', kind: 'frame', at: 'wall' },
  { id: 'june-2b', name: 'Θέμα 2β, Ιούνιος 2026', text: 'Έγραψες το φύλλο στην κορυφή του Βουνού.', kind: 'frame', at: 'wall' },
  { id: 'june-3', name: 'Θέμα 3, Ιούνιος 2026', text: 'Έγραψες το φύλλο του Αρχείου, στο Οροπέδιο.', kind: 'cup', at: 'shelf' },
  { id: 'july-2014-3', name: 'Θέμα 3, Ιούλιος 2014', text: 'Έγραψες και το παλιό θέμα του Αρχείου.', kind: 'cup', at: 'shelf' },
  { id: 'sept21-3', name: 'Θέμα 3, Σεπτέμβριος 2021', text: 'Έγραψες την αναγωγή του ψαρά, στον Πύργο.', kind: 'cup', at: 'shelf' },
  { id: 'sept24-3', name: 'Θέμα 3, Σεπτέμβριος 2024', text: 'Έγραψες το δεύτερο φύλλο του Πύργου.', kind: 'cup', at: 'shelf' },
  { id: 'sunset', name: 'Έδυσε ο ήλιος', text: 'Ο Παντογνώστης απαντάει ξανά, και η χώρα ξεκόλλησε.', kind: 'plant', at: 'sill' },
  { id: 'mock', name: 'Η εξέταση', text: 'Έγραψες ολόκληρη εξέταση στο αμφιθέατρο.', kind: 'frame', at: 'wall' },
  { id: 'passed', name: 'Πέρασες την Κ25', text: 'Πήγες πάνω από τη βάση στην εξέταση του αμφιθεάτρου.', kind: 'frame', at: 'wall' },
  { id: 'clean', name: 'Έπαινος', text: 'Πήρες 100 στα 100 σε ολόκληρο φύλλο εξέτασης.', kind: 'rosette', at: 'wall' },
  { id: 'manuals', name: 'Όλο το ράφι', text: 'Μάζεψες όλα τα βιβλία της γιαγιάς.', kind: 'plant', at: 'sill' }
];
export const HONOURS = Object.fromEntries(AWARDS.map(a => [a.id, { name: a.name, text: a.text }]));

/** What you bump into at a desk, round the middle of it: the desk, and the chair behind it.
    Between one row's chairs and the next row's desks a pigeon gets through (it is .68 wide). */
export const BLOCK = { desk: { x: .62, z0: -.23, z1: .23, h: .78 }, chair: { x: .22, z0: .3, z1: .74, h: .86 } };

export const spot = seat => ({ x: COLS[seat.col], z: ROWS[seat.row] });
/** The chair is behind the middle of the desk, on the side of the door. */
export const chair = seat => ({ x: COLS[seat.col], z: ROWS[seat.row] + .5 });
/** Yours: the only desk with nobody at it, in the last full row, by the way to the door and two steps from it. Its chair stands further back
    than the others, pulled out, because a pigeon is rounder than a student. x, z: where you sit, a little before the middle of the chair.
    beside: where you stand when you have got off it, on the side of the way. */
export const MINE = { x: COLS[2], z: ROWS[2] + .7, seat: .465, chair: { x: COLS[2], z: ROWS[2] + .8 }, desk: { x: COLS[2], z: ROWS[2] }, beside: { x: COLS[2] - .66, z: ROWS[2] + .72 } };

/** Those who are named are awake. If more are awake than we know by name, the first of the others are too. */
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

/** A lamp for every three who are awake. The next one tries. */
export const lit = n => Math.max(0, Math.min(4, Math.floor(n / 3)));
export const trying = n => lit(n) < 4 ? lit(n) : -1;
export const warmth = (n, of = SEATS.length) => Math.max(0, Math.min(1, n / of));

/* ---------- The blackboard ---------- */

/** What he writes there word by word and never wipes away, until the end of the game (docs/world.md). */
export const QUESTION = 'Υπάρχει μηχανή που απαντάει σωστά σε όλα;';
/** What stood there before he came in: which lecture this is. */
export const HEADING = { code: 'Κ25', name: 'ΘΕΩΡΙΑ ΥΠΟΛΟΓΙΣΜΟΥ', read: '«Κ25, Θεωρία Υπολογισμού.»' };

/** The sheet of June as a row of boxes on the board: [name, points]. Together they are 100, and the pass mark is at 50. */
export const JUNE = [['1α', 15], ['1β', 10], ['2α', 15], ['2β', 10], ['3', 25], ['4', 25]];
export const EXAM = 'ΕΞΕΤΑΣΗ ΣΗΜΕΡΑ, ΜΕΤΑ ΤΟ ΜΑΘΗΜΑ';

/** What the pigeon reads there, in the shape of src/content/talk.js. heard: the lecture has been given, so the question stands there.
    answered: and he has written his answer beside it. */
export function boardSays(heard = true, answered = false) {
  const who = 'Πίνακας', voice = 'paper';
  if (!heard) return [{ who, voice, text: HEADING.read }, { who, voice, text: '«Εξέταση σήμερα, μετά το μάθημα.»' }];
  return [{ who, voice, text: `«${QUESTION}»` }, ...answered ? [{ text: 'Δίπλα στην τρίτη λάμπα έγραψα εγώ: ΔΕΝ ΓΝΩΡΙΖΩ.' }] : []];
}
