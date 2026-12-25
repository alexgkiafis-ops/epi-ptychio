/* What is written on paper on the mountain, for src/ui/answer.js with { beside: true }, word for word as docs/script-mountain.md has it: the two halves of question 2 of June 2026.
   Each is a whole answer with holes, and what fills a hole is something he has just done with his own hands. In the end it stands there in ink as the exam wants it. The wording
   of the questions is ours (docs/material.md). test/mountain-papers.test.js holds what they claim against src/theory, and every word against the script.
     JUN26_2A   the paper of Σταύρος, after the bridge: a grammar for a^ib^jc^k with j = i + k, and why it is right        award: june-2a
     JUN26_2B   the paper of Ελευθερία, after the two lights: the words of any context-free L with an a third from the end        award: june-2b
   The page of the notebook, «Τα γεφύρια της εξέτασης», is notebook.js. */
const HEAD = 'Θεωρία Υπολογισμού';
/** A rule or a set in the middle of a sentence: the end of a line does not cut it in two. */
const one = text => text.replaceAll(' ', '\u00a0');

export const JUN26_2A = {
  id: 'june-2a', head: HEAD, title: 'Θέμα 2(α)', points: '15 μονάδες', stamp: 'ΙΟΥΝ 2026',
  given: 'Έστω η γλώσσα', formula: [['L', 'L = {'], ['w', 'a^ib^jc^k'], ['bar', ' | '], ['n', 'i, j, k ≥ 0 '], ['rule', 'και j = i + k'], ['end', '}']],
  asks: [[null, 'Είναι η L '], ['cf', 'χωρίς συμφραζόμενα'], [null, '; Αν ναι, δώσε '], ['grammar', 'γραμματική'], [null, ' '], ['stack', 'ή αυτόματο στοίβας'], [null, '. Αν όχι, απόδειξέ το.']],
  steps: [
    { show: ['L', 'w', 'bar', 'end'], note: ['a^ib^jc^k', 'i φορές το a, μετά j φορές το b, μετά k φορές το c'] },
    { show: ['n'], note: ['i, j, k ≥ 0', 'το καθένα μπορεί να είναι και 0. Έτσι στην L ανήκουν και η ab, και η bc, και η κενή λέξη ε. Γι’ αυτό οι κανόνες τελειώνουν με ε'] },
    { show: ['rule'], note: ['j = i + k', 'τα b είναι όσα τα a και τα c μαζί, όπως στην κολόνα'] },
    { show: ['cf'], note: ['χωρίς συμφραζόμενα', 'οι λέξεις της L βγαίνουν από μια γραμματική σαν τη δική σου. Φτάνει να γράψεις τη γραμματική και να πεις γιατί είναι σωστή'] },
    { show: ['grammar'], note: ['γραμματική', 'αρχίζεις από το S και διαλέγεις κανόνες, ώσπου να μη μείνει κανένα κεφαλαίο. Όσες λέξεις μπορούν να βγουν έτσι είναι η γλώσσα της. Στην εξέταση λένε ότι η γραμματική τις παράγει, και τα κεφαλαία τα λένε μη τερματικά'] },
    { show: ['stack'], note: ['ή αυτόματο στοίβας', 'όποιο από τα δύο θέλεις. Η γραμματική χτίζει τις λέξεις, το αυτόματο στοίβας τις ελέγχει'] },
    { show: ['grammar'], note: ['|', 'ανάμεσα σε κανόνες σημαίνει «ή»: το X γίνεται aXb ή φεύγει'] }
  ],
  parts: [{
    ask: 'gap', goal: 'Γράψε την απάντηση στο χαρτί', tell: 'Γράφεις τους κανόνες του γεφυριού, χωρίς τις ίσιες πέτρες. Μετά λες γιατί τα b βγαίνουν όσα τα a και τα c μαζί.',
    lines: ['Ναι. Αφού j = i + k, κάθε λέξη της L γράφεται [split]: δύο κομμάτια στη σειρά.', 'S → [S]', 'X → [X] | ε', 'Y → [Y] | ε',
      `Κάθε φορά ${one('ο X → aXb')} βάζει ένα a αριστερά και [pair] δεξιά. Με ${one('τον X → ε')} σταματάει, άρα βγαίνουν ακριβώς οι a^ib^i. Το Y κάνει το ίδιο με b και c: ακριβώς οι b^kc^k.`, 'Άρα από το S βγαίνουν ακριβώς οι a^ib^ib^kc^k = a^ib^{i+k}c^k, δηλαδή η L.'],
    gaps: {
      split: { ask: 'Πόσα b πάνε με τα a και πόσα με τα c;', skill: 'grammar-split-sum', choices: [
        { text: one('a^ib^i b^kc^k'), ok: true },
        { text: one('a^ib^i c^k'), why: 'Εδώ δεν μένουν b για τα c. Με i = 1 και k = 1 βγαίνει η abc, που θέλει δύο b.' },
        { text: 'a^ib^{2i}c^i', why: 'Εδώ τα a είναι πάντα όσα και τα c. Η ab ανήκει στην L και δεν γράφεται έτσι.' }] },
      S: { ask: 'Τι μπαίνει στη θέση του S;', skill: 'grammar-side-by-side', choices: [
        { text: 'XY', ok: true },
        { text: 'aSb', why: 'Αυτό βάζει ένα a στην αρχή και ένα b στο τέλος. Η bc όμως ανήκει στην L και τελειώνει σε c.' },
        { text: one('aSb | bSc | ε'), why: 'Έτσι βγαίνει η babc, που έχει a μετά από b.' }] },
      X: { ask: 'Τι μπαίνει στη θέση του X;', skill: 'grammar-outside-in', choices: [
        { text: 'aXb', ok: true },
        { text: 'aX', why: 'Έτσι μπαίνει a χωρίς b.' },
        { text: 'abX', why: 'Έτσι βγαίνει η abab, που έχει a μετά από b.' }] },
      Y: { ask: 'Τι μπαίνει στη θέση του Y;', skill: 'grammar-outside-in', choices: [
        { text: 'bYc', ok: true },
        { text: 'cYb', why: 'Έτσι τα c βγαίνουν πριν από τα b.' }] },
      pair: { ask: 'Πόσα b βάζει δεξιά, για κάθε a;', skill: 'exam-grammar-answer', choices: [
        { text: 'ένα b', ok: true },
        { text: 'όσα b θέλει', why: 'Τότε τα b δεν θα έβγαιναν όσα τα a.' }] }
    }
  }]
};

export const JUN26_2B = {
  id: 'june-2b', head: HEAD, title: 'Θέμα 2(β)', points: '10 μονάδες', stamp: 'ΙΟΥΝ 2026',
  given: 'Έστω L ⊆ {a,b}* μια γλώσσα χωρίς συμφραζόμενα, και έστω', holds: true, formula: [['L2', 'L′ = {'], ['w', 'w ∈ L'], ['bar', ' | '], ['rule', 'το τρίτο σύμβολο από το τέλος της w είναι a'], ['end', '}']],
  asks: [[null, 'Είναι η L′ '], ['must', 'υποχρεωτικά'], [null, ' '], ['cf', 'χωρίς συμφραζόμενα'], [null, '; Δικαιολόγησε την απάντησή σου.']],
  /* holds: what L is stands only in that first sentence, so it stays on the paper while he writes. The first three notes explain it, and nothing else lights up yet. The last one is about a sign
     that he needs in a moment. */
  steps: [
    { show: [], note: ['L ⊆ {a,b}*', 'η L έχει μόνο λέξεις με a και b'] },
    { show: [], note: ['χωρίς συμφραζόμενα', 'έχει γραμματική ή αυτόματο στοίβας. Όποια γλώσσα έχει το ένα, έχει και το άλλο'] },
    { show: [], note: ['L', 'όποια γλώσσα χωρίς συμφραζόμενα κι αν μας δώσουν. Στο τελεφερίκ ήταν όσες λέξεις ισορροπούν'] },
    { show: ['L2', 'w', 'bar', 'rule', 'end'], note: ['L′', 'όσες λέξεις της L έχουν και a στη σκάλα. Το ότι η L′ είναι μέσα στην L δεν φτάνει για το «ναι»'] },
    { show: ['must', 'cf'], note: ['υποχρεωτικά', 'για κάθε τέτοια L, όχι μόνο για μία'] },
    { show: [], note: ['∩', '«και στις δύο»: όσες λέξεις ανήκουν και στη μία γλώσσα και στην άλλη. Το λένε τομή'] }
  ],
  parts: [{
    ask: 'gap', goal: 'Γράψε την απάντηση στο χαρτί', tell: 'Τρεις προτάσεις: η γλώσσα της σκάλας είναι κανονική, η L′ θέλει και τα δύο φώτα, και γι’ αυτό φτάνει μία στοίβα.',
    lines: ['Ναι. Έστω R η γλώσσα με όλες τις λέξεις που έχουν a τρίτο από το τέλος. Είναι κανονική, γιατί τη δίνει η [regex].', 'Η L′ έχει ακριβώς όσες λέξεις ανήκουν και στην L και στην R. Άρα L′ = [both].',
      'Θεώρημα: η τομή μιας γλώσσας χωρίς συμφραζόμενα με μια [kind] είναι πάντα χωρίς συμφραζόμενα.', 'Άρα η L′ είναι χωρίς συμφραζόμενα, όποια κι αν είναι η L.'],
    gaps: {
      regex: { ask: 'Ποια έκφραση δίνει την R;', skill: 'regex-write', choices: [
        { text: one('(a ∪ b)*a(a ∪ b)(a ∪ b)'), ok: true },
        { text: one('(a ∪ b)*a(a ∪ b)*'), why: 'Αυτή δίνει και τη λέξη a, που δεν έχει τρίτο από το τέλος.' },
        { text: one('(a ∪ b)(a ∪ b)a(a ∪ b)*'), why: 'Αυτή μετράει από την αρχή, και χάνει την aab.' }] },
      both: { ask: 'Πώς γράφεται το «και στις δύο»;', skill: 'cf-meets-regular', choices: [
        { text: one('L ∩ R'), ok: true },
        { text: one('L ∪ R'), why: 'Αυτό είναι το «ή στη μία ή στην άλλη». Εμείς θέλουμε να ανάβουν και τα δύο φώτα.' }] },
      kind: { ask: 'Με τι γλώσσα φτάνει μία στοίβα και για τις δύο μηχανές;', skill: 'cf-meets-regular', choices: [
        { text: 'κανονική', ok: true },
        { text: 'άλλη χωρίς συμφραζόμενα', why: 'Αυτό δεν ισχύει πάντα. Θα ήθελαν στοίβα και οι δύο, και εμείς έχουμε μία.' }] }
    }
  }]
};
