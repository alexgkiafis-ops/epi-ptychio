/* What is written on paper on the mountain, for src/ui/answer.js with { beside: true }, word for word as docs/script-mountain.md has it: the two halves of question 2 of June 2026.
   Each is a whole answer with holes, and what fills a hole is something he has just done with his own hands. In the end it stands there in ink as the exam wants it. The wording
   of the questions is ours (docs/material.md). test/mountain-papers.test.js holds what they claim against src/theory, and every word against the script.
     JUN26_2A   the paper of Σταύρος, after the bridge: a grammar for a^ib^jc^k with j = i + k, and why it is right        award: june-2a
     JUN26_2B   the paper of Ελευθερία, after the two lights: the words of any context-free L with an a third from the end        award: june-2b
   The page of the notebook, «Τα γεφύρια της εξέτασης», is notebook.js. */
import { parse } from '../../../theory/grammar.js';
import { JUN26_2A as OLD } from '../sheets/grammar.js';

const HEAD = 'Θεωρία Υπολογισμού';

export const JUN26_2A = {
  id: 'june-2a', head: HEAD, title: 'Θέμα 2(α)', points: '15 μονάδες', stamp: 'ΙΟΥΝ 2026',
  given: 'Έστω η γλώσσα', formula: [['L', 'L = {'], ['w', 'a^ib^jc^k'], ['bar', ' | '], ['n', 'i, j, k ≥ 0 '], ['rule', 'και j = i + k'], ['end', '}']],
  asks: [[null, 'Είναι η L '], ['cf', 'χωρίς συμφραζόμενα'], [null, '; Αν ναι, δώσε '], ['either', 'γραμματική ή αυτόματο στοίβας'], [null, '. Αν όχι, απόδειξέ το.']],
  steps: [
    { show: ['L', 'w', 'bar', 'n', 'end'], note: ['a^ib^jc^k', 'πρώτα όλα τα a, μετά όλα τα b, μετά όλα τα c'] },
    { show: ['rule'], note: ['j = i + k', 'τα b είναι όσα τα a και τα c μαζί, όπως στην κολόνα'] },
    { show: ['cf'], note: ['χωρίς συμφραζόμενα', 'τη φτιάχνει μια γραμματική σαν τη δική σου. Φτάνει να τη δώσεις και να πεις γιατί είναι σωστή'] },
    { show: ['either'], note: ['γραμματική', 'αρχίζεις από το S και διαλέγεις κανόνες, ώσπου να μη μείνει κεφαλαίο. Όσες λέξεις βγαίνουν είναι η γλώσσα της'] },
    { show: ['either'], note: ['|', 'ανάμεσα σε κανόνες σημαίνει «ή»: το X γίνεται aXb ή φεύγει'] }
  ],
  parts: [{
    ask: 'gap', goal: 'Γράψε την απάντηση στο χαρτί', tell: 'Γράφεις τους κανόνες του γεφυριού, χωρίς τις ίσιες πέτρες. Μετά λες γιατί τα b βγαίνουν σωστά.',
    lines: ['Ναι. Αφού j = i + k, κάθε λέξη της L γράφεται [split]: δύο κομμάτια στη σειρά.', 'S → [S]', 'X → [X] | ε', 'Y → [Y] | ε',
      'Κάθε φορά ο X → aXb βάζει ένα a αριστερά και [pair] δεξιά. Ο X → ε σταματάει, άρα βγαίνουν ακριβώς οι a^ib^i. Το Y κάνει το ίδιο με b και c: ακριβώς οι b^kc^k.', 'Άρα από το S βγαίνουν ακριβώς οι a^ib^ib^kc^k = a^ib^{i+k}c^k, δηλαδή η L.'],
    gaps: {
      split: { ask: 'Πώς κόβονται τα b;', skill: 'grammar-split-sum', choices: [
        { text: 'a^ib^i b^kc^k', ok: true },
        { text: 'a^ib^i c^k', why: 'Εδώ δεν μένουν b για τα c. Με i = 1 και k = 1 βγαίνει η abc, που θέλει δύο b.' },
        { text: 'a^ib^{2i}c^i', why: 'Εδώ τα a και τα c είναι πάντα ίσα. Η ab ανήκει στην L και δεν γράφεται έτσι.' }] },
      S: { ask: 'Από ποια δύο κομμάτια γίνεται;', skill: 'grammar-side-by-side', choices: [
        { text: 'XY', ok: true },
        { text: 'aSb', why: 'Αυτό βάζει ζευγάρια γύρω από όλη τη λέξη. Τα c θέλουν το δικό τους κομμάτι.' }] },
      X: { ask: 'Τι μπαίνει στη θέση του X;', skill: 'grammar-outside-in', choices: [
        { text: 'aXb', ok: true },
        { text: 'aX', why: 'Έτσι μπαίνει a χωρίς b.' },
        { text: 'abX', why: 'Έτσι βγαίνει η abab, που έχει a μετά από b.' }] },
      Y: { ask: 'Τι μπαίνει στη θέση του Y;', skill: 'grammar-outside-in', choices: [
        { text: 'bYc', ok: true },
        { text: 'cYb', why: 'Έτσι τα c βγαίνουν πριν από τα b.' }] },
      pair: { ask: 'Γιατί είναι ίσα;', skill: 'exam-grammar-answer', choices: [
        { text: 'ένα b', ok: true },
        { text: 'όσα b θέλει', why: 'Τότε τίποτα δεν τα κρατάει ίσα.' }] }
    }
  }]
};

export const JUN26_2B = {
  id: 'june-2b', head: HEAD, title: 'Θέμα 2(β)', points: '10 μονάδες', stamp: 'ΙΟΥΝ 2026',
  given: 'Έστω L ⊆ {a,b}* μια γλώσσα χωρίς συμφραζόμενα, και έστω', formula: [['L2', 'L′ = {'], ['w', 'w ∈ L'], ['bar', ' | '], ['third', 'το τρίτο σύμβολο από το τέλος της w είναι a'], ['end', '}']],
  asks: [[null, 'Είναι η L′ '], ['must', 'υποχρεωτικά'], [null, ' '], ['cf', 'χωρίς συμφραζόμενα'], [null, '; Δικαιολόγησε την απάντησή σου.']],
  steps: [
    { show: ['w'], note: ['L', 'όποια γλώσσα χωρίς συμφραζόμενα κι αν μας δώσουν. Στο τελεφερίκ ήταν όσες λέξεις ισορροπούν'] },
    { show: ['L2', 'w', 'bar', 'third', 'end'], note: ['L′', 'όσες λέξεις της L έχουν και a στη σκάλα'] },
    { show: ['must', 'cf'], note: ['υποχρεωτικά', 'για κάθε τέτοια L, όχι μόνο για μία'] }
  ],
  parts: [{
    ask: 'gap', goal: 'Γράψε την απάντηση στο χαρτί', tell: 'Τρεις προτάσεις: τι δέχεται η δεύτερη μηχανή, πώς δένουν οι δύο, και γιατί φτάνει μία στοίβα.',
    lines: ['Ναι. Έστω R η γλώσσα με όλες τις λέξεις που έχουν a τρίτο από το τέλος. Είναι κανονική, γιατί τη δίνει η [regex].', 'Η L′ έχει ακριβώς όσες λέξεις ανήκουν και στην L και στην R. Άρα L′ = [both].',
      'Η τομή μιας γλώσσας χωρίς συμφραζόμενα με μια [kind] είναι πάντα χωρίς συμφραζόμενα.', 'Άρα η L′ είναι χωρίς συμφραζόμενα, όποια κι αν είναι η L.'],
    gaps: {
      regex: { ask: 'Ποια έκφραση δίνει την R;', skill: 'regex-write', choices: [
        { text: '(a ∪ b)*a(a ∪ b)(a ∪ b)', ok: true },
        { text: '(a ∪ b)*a(a ∪ b)*', why: 'Αυτή δίνει και τη λέξη a, που δεν έχει τρίτο από το τέλος.' },
        { text: '(a ∪ b)(a ∪ b)a(a ∪ b)*', why: 'Αυτή μετράει από την αρχή, και χάνει την aab.' }] },
      both: { ask: 'Πώς γράφεται το «και στις δύο»;', skill: 'cf-meets-regular', choices: [
        { text: 'L ∩ R', ok: true },
        { text: 'L ∪ R', why: 'Αυτό είναι το «ή στη μία ή στην άλλη». Εμείς θέλουμε να ανάβουν και τα δύο φώτα.' }] },
      kind: { ask: 'Τι λέει το θεώρημα;', skill: 'cf-meets-regular', choices: [
        { text: 'κανονική', ok: true },
        { text: 'άλλη χωρίς συμφραζόμενα', why: 'Αυτό δεν ισχύει πάντα. Θα ήθελαν στοίβα και οι δύο, και εμείς έχουμε μία.' }] }
    }
  }]
};

/* ----- only for the old index.js, its test and tools/play/mountain.mjs, and gone with them ----- */
const NEW = { A: 'X', B: 'Y' }, change = t => t.replace(/[AB]/g, l => NEW[l]), keys = (o, f = v => v) => Object.fromEntries(Object.entries(o).map(([k, v]) => [NEW[k] ?? k, f(v)]));
export function rowsOf(rules) {
  const rows = { S: [], X: [], Y: [] };
  let list = []; try { list = rules?.trim() ? parse(rules, ['a', 'b', 'c']).rules : []; } catch { /* a text that was cut off is no text */ }
  for (const [left, body] of list) if (rows[left]) rows[left].push(...rows[left].length ? ['|'] : [], ...body.length ? body : ['ε']);
  return rows;
}
export function june2a(rules = '') {
  const [split, grammar] = OLD.parts;
  return { ...OLD, parts: [split, {
    ...grammar, given: rowsOf(rules), rows: grammar.rows.map(change), tiles: grammar.tiles.map(change), help: keys(grammar.help, change), model: keys(grammar.model, change), goal: 'Γράψε τους κανόνες, και δώσ’ τους για έλεγχο',
    tell: 'Γράψε εδώ τους κανόνες που έβαλες στην πλάκα του μεγάλου ασανσέρ. Το S είναι η αρχή. Το X και το Y είναι για τα δύο κομμάτια της λέξης.',
    says: grammar.says.map(s => ({ ...s, ...s.if && { if: keys(s.if) }, lines: s.lines.map(change) }))
  }] };
}
