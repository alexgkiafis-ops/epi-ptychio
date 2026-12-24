/* «Το πεπερασμένο αυτόματο», the manual of the turnstile, left in its booth (docs/places/coast.md, 7). In our own words. Its machine is the one on the
   ground there, drawn the same way. The solved question is February 2015, 1(α), and not the one of the tolls: whoever has read this still has
   something to think about there. What can be checked is checked in test/paper.test.js, against src/theory. */
import { createDrawing, layout } from '../../../ui/drawing.js';
import { flat } from '../../../ui/flat.js';
import { answer, asked, cases, chain, picture, say, signs, small, trail, tryout, wrongs } from '../../../ui/pages.js';
import { TURNSTILE } from '../coast/play.js';

export const GATE = flat(TURNSTILE);
/** The words over {a, b} that do not end in aa. What it remembers: how many a the word ends in, up to two. */
export const NOT_AA = {
  states: [{ id: 'none', name: 'q_0', note: 'όχι a', x: 0, y: 0, loop: 0 }, { id: 'one', name: 'q_1', note: 'ένα a', x: 6.4, y: 0 }, { id: 'two', name: 'q_2', note: 'aa', x: 12.8, y: 0, loop: 0 }],
  alphabet: ['a', 'b'], start: 'none', finals: ['none', 'one'],
  moves: [['none', 'a', 'one'], ['none', 'b', 'none'], ['one', 'a', 'two'], ['one', 'b', 'none'], ['two', 'a', 'two'], ['two', 'b', 'none']]
};
NOT_AA.may = NOT_AA.moves.map(([from, , to]) => [from, to]);

const [A, B] = GATE.states, [[mx, my]] = [layout({ ...GATE }).state(GATE.start).mark.pts[1]].map(p => [p[0] ?? p.x, p[1] ?? p.y]);
/* Written beside the drawing in red, each with a line to the thing it names: over the loops, and under the names. No line goes through a word or an arrow (test/paper.test.js). */
export const LABELS = [
  { text: 'βέλος: διάβασε a, πήγαινε εκεί', x: 0, y: A.y - 4.3, to: [0, A.y - 1.5, 0, A.y - 4.05] },
  { text: 'εδώ ξεκινάς: αρχική', x: A.x - .4, y: A.y + 3.9, to: [mx - .12, my + .62, mx - .45, A.y + 3.4] },
  { text: 'διπλός κύκλος: τελική', x: B.x + .4, y: B.y + 3.9, to: [B.x + 1.5, B.y + 1, B.x + 2.3, B.y + 3.4] }
];

export const PAGES = [
  {
    title: 'Τι είναι',
    html: say(
      'Ένα [[πεπερασμένο αυτόματο]] είναι μια μηχανή που διαβάζει μια λέξη, γράμμα γράμμα, από αριστερά προς τα δεξιά. Στο τέλος λέει ΝΑΙ ή ΟΧΙ.',
      'Δεν γυρίζει πίσω, και δεν θυμάται τι διάβασε. Θυμάται ένα πράγμα μόνο: σε ποια [[κατάσταση]] είναι τώρα.',
      'Κάθε γράμμα το πάει στην επόμενη κατάσταση. Μπορεί να είναι και η ίδια.',
      'Όταν τελειώσουν τα γράμματα, κοιτάς πού βρίσκεται. Αν είναι σε [[τελική]] κατάσταση, ΝΑΙ. Αλλιώς, ΟΧΙ.',
      'Το λένε πεπερασμένο, γιατί οι καταστάσεις του είναι μετρημένες: δύο, δέκα, χίλιες. Ποτέ άπειρες.',
      'Μια γλώσσα που τη δέχεται κάποιο πεπερασμένο αυτόματο λέγεται [[κανονική]].'
    )
  },
  {
    title: 'Το πορτάκι του μόλου, σημάδι σημάδι',
    html: say('Κάθε κύκλος είναι μια κατάσταση. Το a είναι το σπρώξιμο, το b το κέρμα.') + '<div class="live tryout"></div>',
    live: (box, tools) => tryout(box, GATE, { word: 'abb', labels: LABELS, room: { x: .3, top: 2, bottom: 1 }, tools })
  },
  {
    title: 'Μία που δέχεται, μία που όχι',
    html: cases([
      [true, 'abb', 'Τελειώνει στο q_1, που είναι τελική. Είναι αποδεκτή.', trail(GATE, 'abb')],
      [false, 'ba', 'Πέρασε από την τελική, αλλά τελείωσε στο q_0. Δεν είναι αποδεκτή.', trail(GATE, 'ba')]
    ])
      + say('Μετράει μόνο πού βρίσκεται η μηχανή όταν τελειώσει η λέξη.', 'Το πορτάκι δέχεται όσες λέξεις τελειώνουν σε b, και μόνο αυτές: αφού έπεσε κέρμα, ο επόμενος περνάει.')
  },
  {
    title: 'Όπως το γράφει η εξέταση',
    html: '<div class="live formal"></div>'
      + `<p class="chain">${chain(GATE, 'abb')}</p>`
      + small('Κάθε παρένθεση λέει σε ποια κατάσταση είμαι και τι μένει να διαβάσω. Το ⊢ είναι ένα βήμα.')
      + signs([['q_1 ∈ F', 'Το M [[δέχεται]] την abb. Λέμε και: η abb είναι [[αποδεκτή]] από το M.'], ['L(M)', 'Η γλώσσα του M: όλες οι λέξεις που δέχεται, και μόνο αυτές.']]),
    live(box) {
      const d = createDrawing({ states: GATE.states, alphabet: GATE.alphabet });
      box.append(d.formal(GATE));
      return { key: () => false, remove: d.remove };
    }
  },
  {
    title: 'Συνηθισμένα λάθη',
    html: wrongs([
      ['Φτάνει να περάσω από τελική.', 'Η ba περνάει από το q_1, τελειώνει στο q_0, και παίρνει ΟΧΙ.'],
      ['Σταματάω μόλις φτάσω σε τελική.', 'Η λέξη διαβάζεται ολόκληρη. Στη bab, μετά το πρώτο b μένουν ακόμα δύο γράμματα.'],
      ['Η ε δεν γίνεται ποτέ δεκτή.', 'Με την ε μένεις στην αρχική. Αν η αρχική είναι και τελική, η ε είναι αποδεκτή. Στο πορτάκι του μόλου δεν είναι.'],
      ['Κάθε γράμμα με πάει αλλού.', 'Ένα βέλος μπορεί να γυρίζει στον ίδιο κύκλο. Με την aa δεν φεύγεις από το q_0.']
    ])
  },
  {
    title: 'Ένα παλιό θέμα, λυμένο',
    html: asked('Φεβρουάριος 2015, 1(α)', 'Έστω L = {w ∈ {a, b}* | η w δεν τελειώνει σε aa}. Είναι κανονική; Απόδειξέ το.')
      + say('[[Τι πρέπει να θυμάμαι;]] Σε πόσα a τελειώνει η λέξη ως εδώ.')
      + '<div class="live picture"></div>'
      + answer('Ναι, γιατί τη δέχεται αυτό το πεπερασμένο αυτόματο. Θυμάται αν η λέξη ως εδώ τελειώνει σε κανένα a (q_0), σε ένα μόνο (q_1) ή σε aa (q_2). Τελικές είναι οι q_0 και q_1, άρα δέχεται ακριβώς όσες δεν τελειώνουν σε aa.'),
    live: box => picture(box, NOT_AA)
  }
];
