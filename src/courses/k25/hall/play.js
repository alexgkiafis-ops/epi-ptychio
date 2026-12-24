/* What happens in the hall, without a picture: which paper is suggested, what the goal says, what the invigilator says to a corrected paper, and what is remembered.
   docs/places/hall.md, 5, 7 and 9. index.js plays it, test/hall.test.js checks it.

     MEMORY of k25/hall   met      she has said what this is        rules, page   the rules of the paper, and those of questions 3 and 4, were said
       draft { n, text }  the paper that is being written: text is JSON of { paper, kept, secs }, '' when there is none. n one higher with every change
       done [{ paper, n, points, parts: [6], secs, exam }]          every paper that was handed in, exam: true when it was the real one
       last { [paper]: { n, text } }   the newest of each as it was written, JSON of kept: with mark() that is the whole corrected sheet
       metExam            she has said that the exam begins       hushed    and that people write here       exam   the lecture is over
       ended              he has passed the exam and gone out to his grandmother
     draftOf(mem)  hold(mem, draft)  tear(mem)      read it, write it, throw it away
     begin(mem, paper) → draft                      the same paper again is mixed differently
     hand(mem, draft, result, exam)                 it is in: into done and last, and the draft is gone
     best(mem, paper) → points | null      tries(mem, paper)
     suggest(written) → paper      the one of which he has written least in the country, the newest of equals. written: the awards he has
     white(paper, kept) → sentence | ''      what is left white, for whoever hands it in
     verdict(paper, result, exam) → [lines]      note(result, kept) → [lines] under the points
     goal(state) → [text, where]      where: 'desk' | 'stack' | 'seat' | 'upper' | 'lower' | null */
import { PAPERS, paperOf, partsOf } from './papers/list.js';
import { num, PASS } from './papers/mark.js';
import { fresh, stampOf, touched, whole } from './papers/write.js';

export const LIMIT = 7200;   /* the two hours of the exam, in seconds */

export function draftOf(mem) { try { const d = JSON.parse(mem.draft?.text || 'null'); return d && paperOf(d.paper) && d.kept ? d : null; } catch { return null; } }
export const hold = (mem, d) => { mem.draft = { n: (mem.draft?.n ?? 0) + 1, text: d ? JSON.stringify({ paper: d.paper, kept: d.kept, secs: Math.round(d.secs) }) : '' }; };
export const tear = mem => hold(mem, null);
const of = (mem, id) => (mem.done ?? []).filter(d => d.paper === id);
export const tries = (mem, paper) => of(mem, paper.id).length;
export const best = (mem, paper) => tries(mem, paper) ? Math.max(...of(mem, paper.id).map(d => d.points)) : null;
export function begin(mem, paper) { const d = { paper: paper.id, kept: fresh(paper, tries(mem, paper) + 1), secs: 0 }; hold(mem, d); return d; }
export function hand(mem, d, result, exam) {
  const n = tries(mem, { id: d.paper }) + 1;
  mem.done = [...mem.done ?? [], { paper: d.paper, n, points: result.points, parts: result.parts.map(p => p.got), secs: Math.round(d.secs), exam: !!exam }];
  mem.last = { ...mem.last, [d.paper]: { n, text: JSON.stringify(d.kept) } };
  tear(mem);
}

/* Questions of these papers that he writes in the country, by the award each gives there. */
const COUNTRY = { '2026-06': { 'june-1a': '1(α)', 'june-2a': '2(α)', 'june-2b': '2(β)', 'june-3': '3' }, '2024-09': { 'sept24-3': '3' }, '2024-06': {} };
export const known = (paper, written = []) => Object.entries(COUNTRY[paper.id] ?? {}).filter(([a]) => written.includes(a)).map(([, q]) => q);
export const suggest = (written = []) => PAPERS.reduce((a, b) => known(b, written).length < known(a, written).length ? b : a);

const list = words => words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} και ${words.at(-1)}`;
const NUMBERS = ['καμία', 'μία', 'δύο', 'τρεις', 'τέσσερις', 'πέντε', 'έξι', 'εφτά', 'οκτώ', 'εννέα', 'δέκα'];
export function white(paper, kept) {
  const out = [];
  for (const p of partsOf(paper)) {
    if (kept[stampOf(+p.id[0])]) continue;
    const t = p.pieces.find(x => x.kind === 'truth'), n = t && t.items.filter(i => !(i.id in kept[t.id])).length;
    if (t) { if (n) out.push(n === 10 ? 'όλο το θέμα 4' : `${NUMBERS[n]} ${n === 1 ? 'πρόταση' : 'προτάσεις'} του θέματος 4`); }
    else if (p.pieces.every(x => !touched(x, kept))) out.push(p.id === '3' ? 'το θέμα 3' : `το ${p.label}`); else if (p.pieces.some(x => !whole(x, kept))) out.push(`ένα μέρος από το ${p.id === '3' ? 'θέμα 3' : p.label}`);
  }
  if (out.length > 3) return `Έμειναν λευκά ή μισά ${NUMBERS[out.length]} ερωτήματα.`.replace('εφτά', '7').replace('τρεις', 'τρία').replace('τέσσερις', 'τέσσερα');
  return out.length ? `${out.length > 1 || /προτάσεις/.test(out[0]) ? 'Έμειναν λευκά' : 'Έμεινε λευκό'}: ${list(out)}.` : '';
}

const units = n => n === 1 ? 'μία μονάδα' : `${num(n)} μονάδες`;
export function verdict(paper, r, exam) {
  if (!r.pass) {
    const l = r.lost[0], p = r.parts.find(x => x.label === l.label), why = p.pieces.at(-1);
    return [`Πήρες ${units(r.points)}. Η βάση είναι ${PASS}, άρα σου λείπουν ${num(PASS - r.points)}.`, `Οι περισσότερες χάθηκαν στο θέμα ${l.label}: ${num(l.points)} από τις ${p.of}.`,
      why?.blank ? 'Εκεί δεν έγραψες τίποτα.' : null, 'Μπορείς να ξαναγράψεις όποτε θέλεις.'].filter(Boolean);
  }
  return exam ? [`Πήρες ${units(r.points)}. Η βάση είναι ${PASS}.`, 'Πέρασες την Κ25.'] : [`Πήρες ${units(r.points)}. Η βάση είναι ${PASS}, άρα αυτό το φύλλο το περνάς.`, 'Ήταν δοκιμή. Η εξέταση γίνεται μόλις τελειώσει το μάθημα.'];
}
export function note(r) {
  const three = r.parts.find(p => p.id === '3');
  return three && !three.stamped && three.got < 5 ? [three.pieces.every(p => p.blank) ? 'Στο θέμα 3 δεν έγραψες τίποτα. Αν έγραφες μόνο ΔΕΝ ΓΝΩΡΙΖΩ, θα έπαιρνες 5 μονάδες.' : 'Στο θέμα 3, αν έγραφες μόνο ΔΕΝ ΓΝΩΡΙΖΩ, θα έπαιρνες 5 μονάδες.'] : [];
}

/** state: { met, isNew, draft, sat, filled, result, exam, ended }. result: what was given at this visit. isNew: he has done nothing in the country yet. */
export function goal({ met, isNew = false, draft = null, sat = false, filled = false, result = null, exam = false, ended = false }) {
  if (!met) return ['Κατέβα στην έδρα και μίλα στην επιτηρήτρια', 'desk'];
  if (draft) return filled ? ['Παράδωσε το φύλλο στην έδρα', 'desk'] : sat ? ['Κάθισε να συνεχίσεις, ή παράδωσε το φύλλο', 'seat'] : ['Κάθισε σε μια άδεια θέση', 'seat'];
  if (result?.pass && exam && !ended) return ['Βγες από την κάτω πόρτα: σε περιμένει η γιαγιά', 'lower'];
  if (ended) return ['Γράψε άλλο φύλλο, ή γύρνα στην Κ25', 'upper'];
  if (result && !exam) return result.pass ? ['Γύρνα στο μάθημα, στην Κ25', 'upper'] : ['Πήγαινε στην Κ25 και κάθισε στη θέση σου', 'upper'];
  if (isNew) return ['Πήγαινε στο μάθημα, στην Κ25, ή πάρε ένα φύλλο', 'upper'];
  return ['Πάρε ένα φύλλο από τις στοίβες στην έδρα', 'stack'];
}
