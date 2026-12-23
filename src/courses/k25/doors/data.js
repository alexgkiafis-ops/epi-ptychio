/* The doors of the course as plain data. A new door of the floor is one more entry here: its face, its mind, its rule and its lesson.
   No three.js. mind.js does the thinking, door.js puts one in a wall, k25/head builds the inside of one, lines.js is what they say.

   DOORS   id → {
     id, name, of ('του Καινούργιου', after «Χτύπα»), male, voice, wood, view     wood: which paint look.js gives it. view: what its eyes see
     alphabet
     rule: { plain      in its own words, on the notice
             formal     as the exam writes it. word for word what the sheet of June has, for the newcomer
             test(w)    the rule written another way than the machine: for the stamps and the tests
             marks(w) } what lights up on the paper of a word, one for each letter: true green, false red, null nothing (docs 3.3)
     moods: [{ id, name, means, at: [x, z], face, rim }]     the states
             means      always what was heard, never what it waits for. Where it opens, first that nothing has gone wrong yet
             at         the middle of its disc inside the head
             face       'hurt', the same on every door, or { lids, brows, lift, mouth, pupil, look, wood }. A pair is [left, right] as you see it.
                        lids 0 open to 1 shut   brows degrees, up at the outer end   lift 0 to 1, how high the brows are   mouth −1 sour,
                        0 straight, 1 wide open   pupil size, 1 as usual   look [right, up] −1 to 1, or null: it follows you   wood × the brightness
             rim        where things stand round its disc, degrees from the north to the east: { reels: { a, b }, loops: { a: [from, to], b }, hook }
                        loops: the arcs that lead back to it
     start, keys        where it wakes up, where it opens
     bridges            [from, letter, to, note]    note: D F A lead somewhere it opens, C# E G where it does not, null: stone (docs 10)
     free, freeKeys     what the player builds: 'all', or [[mood, letter]…].   true, false or [mood…]. The rest is screwed on
     found              how it is found the first time: { mood, word }
     cap                the bell is covered until so many knocks, the first time
     sign: 'back'       and its notice hangs with its face to the wall until the first bell
     latch              the words the player judges with the latch in hand, for one that has no mind yet
     slip               the word that somebody of the queue lends you, when you have not found what is missing
     skills, exam       what building it shows, and where it was asked
   }
   ORDER   the doors, in the order they are met */
import { SAYS } from './lines.js';

const HURT = 'hurt';

/* Three discs, the first in the south. Where everything stands on the kerb: docs/places/opening.md, 2.5. */
const FIRST = { at: [0, 1.8], rim: { reels: { a: 286, b: 74 }, loops: { a: [96, 162], b: [118, 140] }, hook: 260 } };
const EAST = { at: [4.4, -4], rim: { reels: { a: 320, b: 0 }, loops: { a: [22, 88], b: [44, 66] }, hook: 165 } };
const WEST = { at: [-4.4, -4], rim: { reels: { a: 0, b: 40 }, loops: { a: [272, 338], b: [294, 316] }, hook: 195 } };

const doors = {
  thodoros: {
    name: 'Κυρ Θόδωρος', of: 'του κυρ Θόδωρου', male: true, voice: 'thodoros', wood: 'green', view: 'class',
    alphabet: ['a', 'b'],
    rule: {
      plain: 'Το a με ξυπνάει, το b με νανουρίζει. Ανοίγω μόνο ξύπνιος.',
      formal: '{w ∈ {a,b}* | η w τελειώνει σε a}',
      test: w => w.endsWith('a'),
      marks: w => [...w].map((c, i) => i === w.length - 1 ? c === 'a' : null)
    },
    moods: [
      { id: 'sleepy', name: 'Νυσταγμένος', means: 'Με νανούρισε ένα b. Ή δεν με ξύπνησε ακόμα κανείς.', ...FIRST, face: { lids: .82, brows: -14, lift: 0, mouth: .25, pupil: 1, look: [0, -.4], wood: .82 } },
      { id: 'awake', name: 'Ξύπνιος', means: 'Μόλις με ξύπνησε ένα a.', ...EAST, face: { lids: 0, brows: 6, lift: 1, mouth: .1, pupil: .6, look: null, wood: 1.12 } }
    ],
    start: 'sleepy', keys: ['awake'],
    bridges: [['sleepy', 'a', 'awake', 'D'], ['sleepy', 'b', 'sleepy', 'E'], ['awake', 'a', 'awake', 'F'], ['awake', 'b', 'sleepy', 'C#']],
    free: [], freeKeys: false, cap: 3, sign: 'back'
  },

  voula: {
    name: 'Κυρία Βούλα', of: 'της κυρίας Βούλας', male: false, voice: 'voula', wood: 'plum', view: 'landing',
    alphabet: ['a', 'b'],
    rule: {
      plain: 'Ένα b το αντέχω. Δύο στη σειρά, ποτέ.',
      formal: '{w ∈ {a,b}* | η w δεν περιέχει bb}',
      test: w => !w.includes('bb'),
      marks: w => [...w].map((c, i) => c === 'b' && (w[i - 1] === 'b' || w[i + 1] === 'b') ? false : null)
    },
    moods: [
      { id: 'calm', name: 'Ήρεμη', means: 'Κανένα b μόλις τώρα.', ...FIRST, face: { lids: .22, brows: 0, lift: .4, mouth: .15, pupil: 1, look: null, wood: 1 } },
      { id: 'sulky', name: 'Μουτρωμένη', means: 'Ένα b μόλις τώρα.', ...EAST, face: { lids: [.1, .5], brows: [12, -10], lift: [1, .1], mouth: -.6, pupil: .85, look: [.5, .1], wood: 1.08 } },
      { id: HURT, name: 'Προσβεβλημένη', means: 'Άκουσα bb. Τέλος.', ...WEST, face: HURT }
    ],
    start: 'calm', keys: ['calm', 'sulky'],
    bridges: [['calm', 'a', 'calm', 'D'], ['calm', 'b', 'sulky', 'F'], ['sulky', 'a', 'calm', 'A'], ['sulky', 'b', HURT, null], [HURT, 'a', HURT, null], [HURT, 'b', HURT, null]],
    free: [['sulky', 'a']], freeKeys: ['sulky', HURT],
    found: { mood: HURT, word: 'bb' }, slip: 'bab'
  },

  neos: {
    name: 'Ο Καινούργιος', of: 'του Καινούργιου', male: true, voice: 'neos', wood: 'bare', view: 'hall',
    alphabet: ['a', 'b'],
    rule: {
      plain: 'Το a θέλει ετοιμασία: ακριβώς πριν από κάθε a, ένα b.',
      formal: '{w ∈ {a,b}* | κάθε a στην w εμφανίζεται αμέσως μετά από b}',
      test: w => [...w].every((c, i) => c !== 'a' || w[i - 1] === 'b'),
      marks: w => [...w].map((c, i) => c !== 'a' ? null : w[i - 1] === 'b')
    },
    moods: [
      { id: 'quiet', name: 'Ήσυχος', means: 'Ως τώρα κανένα παράπονο. Αλλά ανέτοιμος: το τελευταίο δεν ήταν b.', ...FIRST, face: { lids: .15, brows: 0, lift: .4, mouth: .1, pupil: 1, look: null, wood: 1 } },
      { id: 'ready', name: 'Έτοιμος', means: 'Ως τώρα κανένα παράπονο. Και μόλις άκουσα b: αν έρθει a, είμαι έτοιμος.', ...EAST, face: { lids: 0, brows: 8, lift: 1, mouth: .3, pupil: 1.3, look: null, wood: 1.08 } },
      { id: HURT, name: 'Προσβεβλημένος', means: 'Άκουσα a χωρίς b ακριβώς πριν. Τέλος.', ...WEST, face: HURT }
    ],
    start: 'quiet', keys: ['quiet', 'ready'],
    bridges: [['quiet', 'a', HURT, null], ['quiet', 'b', 'ready', 'A'], ['ready', 'a', 'quiet', 'D'], ['ready', 'b', 'ready', 'F'], [HURT, 'a', HURT, null], [HURT, 'b', HURT, null]],
    free: 'all', freeKeys: true, named: true,
    latch: ['ba', 'baa', 'b'],
    /* The ids are those of the skill map. helped: what is still shown by somebody who was given a piece (docs 6.3, the fourth step). */
    skills: { spot: 'head-neos', hard: 1, won: ['language', 'empty-word', 'dfa-run', 'dfa-state-meaning'], helped: ['language', 'empty-word', 'dfa-run'] },
    exam: { id: '2026-06', question: '1α', marks: 15, stamp: 'ΙΟΥΝ 2026' }
  }
};

export const ORDER = Object.keys(doors);
export const DOORS = Object.fromEntries(ORDER.map(id => [id, { id, named: true, ...doors[id], says: SAYS[id] }]));
