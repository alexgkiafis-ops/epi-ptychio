/* «Μαντεύω», the manual in the cabin of the pointsman: nondeterministic automata. In our own words, out of the skills nfa-accepts, word-arrow and
   subset-construction. Its machine takes the words that end in ab, and every state where it may be is lit. The solved question is June 2022, 1(α).
   What can be checked is checked in test/books-1.test.js, against src/theory. */
import { maths } from '../../../ui/maths.js';
import { answer, asked, cases, picture, say, signs, small, wrongs } from '../../../ui/pages.js';
import { course, many, neat, way } from './tries.js';

const only = m => ({ ...m, may: m.moves.map(([from, , to]) => [from, to]) });
/** The words over {a, b} that end in ab. It stays in q_0, and guesses which a is the last. */
export const ENDS_AB = only({
  states: [{ id: 'A', name: 'q_0', x: 0, y: 0, loop: 0 }, { id: 'B', name: 'q_1', x: 6.4, y: 0 }, { id: 'C', name: 'q_2', x: 12.8, y: 0 }],
  alphabet: ['a', 'b'], start: 'A', finals: ['C'], moves: [['A', 'a', 'A'], ['A', 'b', 'A'], ['A', 'a', 'B'], ['B', 'b', 'C']]
});
/** The words with ab and with ba inside. The upper way is for those where an ab begins first, the lower one for the others. */
export const AB_AND_BA = only({
  states: [{ id: 's', name: 'q_0', x: 0, y: 3, loop: 0 }, { id: 'up', name: 'q_1', x: 7, y: 0, loop: 0 }, { id: 'down', name: 'q_2', x: 7, y: 6, loop: 180 }, { id: 'end', name: 'q_3', x: 14, y: 3, loop: 0 }],
  alphabet: ['a', 'b'], start: 's', finals: ['end'],
  moves: [['s', 'a', 's'], ['s', 'b', 's'], ['s', 'ab', 'up'], ['up', 'b', 'up'], ['up', 'a', 'end'], ['s', 'ba', 'down'], ['down', 'a', 'down'], ['down', 'b', 'end'], ['end', 'a', 'end'], ['end', 'b', 'end']]
});
/** The deterministic machine with the same words as ENDS_AB: [set, with a, with b, final?]. */
export const SETS = [['A', 'AB', 'A', false], ['AB', 'AB', 'AC', false], ['AC', 'AB', 'A', true]];
const named = set => maths(`{${[...set].map(q => ENDS_AB.states.find(s => s.id === q).name).join(', ')}}`);
const table = `<table style="margin:0 auto .8rem;border-collapse:collapse;font-weight:500"><tr>${['σύνολο', 'με a', 'με b'].map(h => `<th style="padding:.15em .9em;border-bottom:.09em solid;font-weight:600">${h}</th>`).join('')}</tr>
  ${SETS.map(([q, a, b]) => `<tr>${[q, a, b].map(x => `<td style="padding:.15em .9em;text-align:center;white-space:nowrap">${named(x)}</td>`).join('')}</tr>`).join('')}</table>`;

export const PAGES = neat([
  {
    title: 'Τι είναι',
    html: say(
      'Στο αυτόματο που ξέρεις ως τώρα, από κάθε κατάσταση φεύγει ακριβώς ένα βέλος για κάθε γράμμα. Αυτό το λένε [[ντετερμινιστικό]].',
      'Στο [[μη ντετερμινιστικό]] αυτόματο μπορεί να φεύγουν δύο ή περισσότερα βέλη με το ίδιο γράμμα, ή και κανένα. Μπορεί να υπάρχει και βέλος με ε: το περνάς χωρίς να διαβάσεις γράμμα.',
      'Έτσι η ίδια λέξη έχει πολλούς δρόμους. Το αυτόματο τη [[δέχεται]] όταν υπάρχει τουλάχιστον ένας δρόμος που τη διαβάζει ολόκληρη και τελειώνει σε τελική κατάσταση.',
      'Λέμε ότι το αυτόματο «μαντεύει» τον σωστό δρόμο. Τίποτα δεν γίνεται στην τύχη: ρωτάμε μόνο αν υπάρχει τέτοιος δρόμος.',
      'Συχνά φτιάχνεται πιο εύκολα. Δεν δέχεται όμως περισσότερες γλώσσες: για κάθε μη ντετερμινιστικό υπάρχει ντετερμινιστικό με την ίδια γλώσσα.'
    )
  },
  {
    title: 'Όλοι οι δρόμοι μαζί',
    html: say('Αυτό το αυτόματο δέχεται όσες λέξεις τελειώνουν σε ab. Από το q_0 φεύγουν δύο βέλη με a: το ένα γυρίζει στο q_0, το άλλο πάει στο q_1. Όσο διαβάζει, φωτίζονται όλες οι καταστάσεις όπου μπορεί να βρίσκεται.') + '<div class="live"></div>',
    live: (box, tools) => many(box, ENDS_AB, { word: 'aab', tools })
  },
  {
    title: 'Μία που δέχεται, μία που όχι',
    html: cases([
      [true, 'aab', 'Με το πρώτο a έμεινε στο q_0, και με το δεύτερο πήγε στο q_1. Διάβασε όλη τη λέξη και τελείωσε στην τελική.', course(ENDS_AB, way(ENDS_AB, 'aab'), 'aab', true)],
      [false, 'aba', 'Αυτός ο δρόμος τελειώνει στο q_1. Ένας άλλος φτάνει στο q_2 με το ab, αλλά μένει ένα a και από εκεί δεν φεύγει βέλος. Κανένας δρόμος δεν πετυχαίνει.', course(ENDS_AB, ['A', 'A', 'A', 'B'], 'aba', false)]
    ])
      + say('Ένας δρόμος που χάνεται δεν σημαίνει ΟΧΙ. Στην aab, αν πας στο q_1 με το πρώτο a, μετά δεν έχεις βέλος με a. Η λέξη είναι αποδεκτή, γιατί φτάνει ο άλλος δρόμος.')
      + say('Για το ΟΧΙ πρέπει να χάνονται όλοι οι δρόμοι.')
  },
  {
    title: 'Όπως το γράφει η εξέταση',
    html: signs([
      ['M(K, Σ, Δ, s, F)', 'Όπως το ντετερμινιστικό, με Δ στη θέση του δ.'],
      ['Δ', 'Όλα τα βέλη. Το καθένα είναι μια τριάδα.'],
      ['(q_0, a, q_1) ∈ Δ', 'Βέλος από το q_0 στο q_1 που διαβάζει a. Στη μέση μπορεί να είναι και ε, ή δύο γράμματα μαζί: ab.']
    ])
      + `<p class="chain">${['(q_0, aab)', '⊢ (q_0, ab)', '⊢ (q_1, b)', '⊢ (q_2, ε)'].map(x => `<span>${maths(x)}</span>`).join(' ')}</p>`
      + small('Ένας δρόμος που πετυχαίνει. Κάθε ⊢ είναι ένα βήμα.')
      + say('[[Για να το κάνεις ντετερμινιστικό,]] κάθε κατάσταση του καινούργιου είναι ένα σύνολο: όπου μπορεί να βρίσκεται το παλιό.')
      + table
      + small('Ξεκινάς από το {q_0}. Τελικά είναι όσα σύνολα έχουν μέσα τους τελική κατάσταση: εδώ μόνο το {q_0, q_2}. Βάζεις μαζί και όσες φτάνεις με βέλη ε.')
  },
  {
    title: 'Συνηθισμένα λάθη',
    html: wrongs([
      ['Ένας δρόμος χάθηκε, άρα η λέξη δεν είναι αποδεκτή.', 'Φτάνει να πετύχει ένας. Δοκίμασε και τους άλλους.'],
      ['Πέρασε από τελική, άρα είναι αποδεκτή.', 'Ο δρόμος πρέπει να διαβάσει όλη τη λέξη και να τελειώσει εκεί.'],
      ['Με βέλος ε διαβάζω ένα γράμμα.', 'Αλλάζεις κατάσταση και σου μένουν να διαβάσεις τα ίδια γράμματα.'],
      ['Δύο βέλη από την ίδια κατάσταση, άρα μη ντετερμινιστικό.', 'Μόνο αν έχουν το ίδιο γράμμα. Ένα με a και ένα με b δεν σου αφήνουν καμία επιλογή.'],
      ['Για το συμπλήρωμα αλλάζω τις τελικές.', 'Αυτό ισχύει μόνο στο ντετερμινιστικό. Κάν’ το πρώτα ντετερμινιστικό.']
    ])
  },
  {
    title: 'Ένα παλιό θέμα, λυμένο',
    html: asked('Ιούνιος 2022, 1(α)', 'Έστω L = {w ∈ {a, b}* | η w περιέχει και το ab και το ba}. Είναι κανονική; Δώσε έκφραση ή αυτόματο, ή απόδειξε ότι δεν είναι.')
      + say('[[Τι μαντεύει.]] Πού αρχίζει το πρώτο από τα δύο, και ποιο είναι. Αν είναι ab, μετά έρχονται μερικά b, ίσως κανένα, και μόλις έρθει a έχει φανεί και το ba.')
      + '<div class="live"></div>'
      + answer('Ναι, γιατί τη δέχεται το μη ντετερμινιστικό πεπερασμένο αυτόματο του σχήματος.',
        'Αν δέχεται τη w, τότε η w είναι στην L: ο πάνω δρόμος διαβάζει ab, μετά μερικά b, και μετά a. Το τελευταίο b με αυτό το a κάνουν ba. Ο κάτω δρόμος είναι ίδιος, με το a και το b ανάποδα.',
        'Αν η w είναι στην L, τη δέχεται: έστω ότι πρώτο αρχίζει ένα ab. Υπάρχει και ba πιο μετά, άρα μετά από αυτό το ab έρχεται κάπου a, και ως το πρώτο τέτοιο a υπάρχουν μόνο b. Ο πάνω δρόμος λοιπόν φτάνει στο q_3 και μένει εκεί. Αν πρώτο αρχίζει ba, το ίδιο κάνει ο κάτω.',
        'Άρα L(M) = L, και η L είναι κανονική.'),
    live(box) { const p = picture(box, AB_AND_BA); box.firstElementChild.style.maxHeight = '16rem'; return p; }
  }
]);
