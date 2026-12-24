/* The examiner of the hall (docs/places/hall.md, 5), without a page. The points of the four questions are those of the course, how they are shared inside a question is our estimate.

     mark(paper, kept) → { points, pass, parts, lost, won, missed }
       parts   [{ id, label, of, got, stamped, pieces: [mark of a piece] }]
       lost    up to three: [{ label, points, skill }], the largest first        won, missed   skills for game.won and game.lost. What was left white is in neither
     Mark of a piece: { id, kind, of, got, would, blank, says: [sentences], skill, rows? }
       would   what it gets when the verdict above it is right. got is 0 when it is not
       rows    proof: [{ id, ok, says }], one for each line he wrote     truth: [{ id, said, ok, says }], one for each statement

   Verdict wrong or white: 0 for the whole part, and the sheet says so if the rest was right.
   Machine, expression, grammar: all for exactly the language, half when one small change is missing (an arrow, a double circle, the >, one tile, one rule), else 0.
   Machine and expression both written: the better one counts, and what is wrong with the other is said.
   Proof: the same for each right line that has above it what it needs, and for each hole. To half a point.
   Σ and Λ: 2,5 each, nothing is taken away. Fewer than three Σ or three Λ: 0 for all ten. */
import { accepts as takes, differ, isEmpty as emptyMachine } from '../../../../theory/automata.js';
import { accepts as derives, differ as differs, isEmpty as emptyGrammar } from '../../../../theory/grammar.js';
import { parse, toNFA } from '../../../../theory/regex.js';
import { cardOf, ROWS, ruled, signsOf, stampOf, tiles, touched } from './write.js';

export const PASS = 50;
const half = x => Math.round(x * 2) / 2, word = w => w === '' ? 'ε' : w, letters = p => [...p.alphabet];
const the = w => w === '' ? 'Η κενή λέξη ε' : `Η ${w}`;

/* ---------- One small change ---------- */
const machineOf = (p, m) => ({ ...m, alphabet: letters(p) });
export function* near(p, m) {
  const signs = [...letters(p), ''];
  for (const q of m.states) if (q !== m.start) yield { ...m, start: q };
  for (const q of m.states) yield { ...m, finals: m.finals.includes(q) ? m.finals.filter(x => x !== q) : [...m.finals, q] };
  for (const [i, [a, u, b]] of m.moves.entries()) {
    const rest = m.moves.filter((_, j) => j !== i); yield { ...m, moves: rest };
    for (const q of m.states) if (q !== b) yield { ...m, moves: [...rest, [a, u, q]] };
    for (const s of signs) if (s !== u) yield { ...m, moves: [...rest, [a, s, b]] };
  }
  for (const a of m.states) for (const b of m.states) for (const u of signs) if (!m.moves.some(t => t[0] === a && t[1] === u && t[2] === b)) yield { ...m, moves: [...m.moves, [a, u, b]] };
}
function* oneTile(list, signs) {
  for (let i = 0; i < list.length; i++) { yield list.toSpliced(i, 1); for (const s of signs) if (s !== list[i]) yield list.toSpliced(i, 1, s); }
  for (let i = 0; i <= list.length; i++) for (const s of signs) yield list.toSpliced(i, 0, s);
}
const read = (p, list) => { try { return toNFA(parse(list.join(' '), letters(p)), letters(p)); } catch { return null; } };
const bodies = list => list.join('').split('|').filter(Boolean);
function* nearRules(p, rows) {
  for (const a of ROWS) if (rows[a].length) {
    const all = bodies(rows[a]);
    if (all.length > 1) for (let i = 0; i < all.length; i++) yield { ...rows, [a]: signsOf(all.toSpliced(i, 1).join('|')) };
    /* A rule of ours is added only where he has written some for the same letter: «all the rules of S» is no small change. */
    for (const from of ROWS) for (const swap of [false, true]) for (const b of bodies(signsOf(p.model[from] ?? ''))) {
      const body = swap ? b.replace(/[AB]/g, c => c === 'A' ? 'B' : 'A') : b; if (!all.includes(body)) yield { ...rows, [a]: [...rows[a], '|', ...body] };
    }
    for (const list of oneTile(rows[a], tiles.grammar(p).filter(s => s !== '|'))) yield { ...rows, [a]: list };
  }
}

/* ---------- Is it the language? ---------- */
/* null, or the shortest word on which they differ: { word, a: in his, b: in L }. */
const sets = new Map();
const inL = p => { if (!sets.has(p)) { const seen = new Map(); sets.set(p, w => { if (!seen.has(w)) seen.set(w, p.has(w)); return seen.get(w); }); } return sets.get(p); };
const offMachine = (p, m) => { const d = differ(machineOf(p, m), machineOf(p, p.machine)); return d; };
function offGrammar(p, rows) {
  const g = ruled(rows, 'S');
  for (const n of [4, 7, p.upTo]) { const d = differs(g, inL(p), n, { alphabet: letters(p) }); if (d) return d.word === null && d.upTo >= 6 ? null : d; }
  return null;
}
const missing = (d, p, his) => [`${the(d.word)} ${d.b ? 'ανήκει' : 'δεν ανήκει'} στην L, αλλά ${his(d)}.`, p.why(d.word)];

function byMachine(p, m) {
  if (!m.states.length) return null;
  const d = m.start === null ? { word: null } : offMachine(p, m), what = 'Το αυτόματό σου είναι σωστό.';
  if (!d) return { would: p.of, says: [what], what };
  let near1 = false;
  for (const x of near(p, m)) if (x.start !== null && (d.word === null || takes(machineOf(p, x), d.word) === d.b) && !offMachine(p, x)) { near1 = true; break; }
  const says = m.start === null ? ['Το αυτόματό σου δεν έχει αρχική κατάσταση: λείπει το σημάδι >.'] : !m.finals.length ? ['Το αυτόματό σου δεν έχει τελική κατάσταση, άρα δεν δέχεται καμία λέξη.'] : emptyMachine(machineOf(p, m)) ? ['Το αυτόματό σου δεν δέχεται καμία λέξη: από την αρχική δεν φτάνεις σε τελική.']
    : missing(d, p, x => x.a ? 'το αυτόματό σου τη δέχεται' : 'το αυτόματό σου δεν τη δέχεται');
  return { would: near1 ? p.of / 2 : 0, says: [...says, ...near1 ? ['Ήθελε μόνο μία μικρή αλλαγή, γι’ αυτό παίρνεις τις μισές μονάδες.'] : []] };
}
function byRegex(p, list) {
  if (!list.length) return null;
  const what = 'Η κανονική έκφρασή σου είναι σωστή.', nfa = read(p, list), target = machineOf(p, p.machine);
  let d = null, says;
  if (nfa) { d = differ(nfa, target); if (!d) return { would: p.of, says: [what], what }; says = missing(d, p, x => x.a ? 'η έκφρασή σου τη δίνει' : 'η έκφρασή σου δεν τη δίνει'); }
  else { let why = ''; try { parse(list.join(' '), letters(p)); } catch (e) { why = e.message; } says = ['Η έκφρασή σου δεν διαβάζεται.', why].filter(Boolean); }
  let near1 = false;
  for (const x of oneTile(list, tiles.language(p))) { const n = read(p, x); if (n && (!d || takes(n, d.word) === d.b) && !differ(n, target)) { near1 = true; break; } }
  return { would: near1 ? p.of / 2 : 0, says: [...says, ...near1 ? ['Ήθελε μόνο ένα πλακίδιο αλλαγή, γι’ αυτό παίρνεις τις μισές μονάδες.'] : []] };
}

const KINDS = {
  verdict: (p, k) => ({ would: k === p.right ? p.of : 0, says: k === null ? ['Δεν απάντησες εδώ, και χωρίς απάντηση δεν μετράει το υπόλοιπο.'] : k === p.right ? [] : [`Έγραψες «${p.options[k]}».`] }),
  language(p, k) {
    const m = byMachine(p, k.machine), r = byRegex(p, k.regex), best = !m || r?.would > m.would ? r : m, other = best === m ? r : m;
    if (!best) return { would: 0, says: ['Δεν έγραψες ούτε αυτόματο ούτε έκφραση.'] };
    if (!other) return best;
    if (other.what) return { ...best, says: ['Το αυτόματο και η έκφρασή σου είναι και τα δύο σωστά.'] };
    /* Two answers, and one of them is wrong: that is said too, or he would take it for right. */
    return { ...best, says: [...best.says, best === m ? 'Έγραψες και κανονική έκφραση, που δεν είναι σωστή. Μετρήσαμε το αυτόματο.' : 'Έγραψες και αυτόματο, που δεν είναι σωστό. Μετρήσαμε την έκφραση.', ...other.says.filter(s => !s.includes('μισές μονάδες'))] };
  },
  grammar(p, rows) {
    const d = offGrammar(p, rows), what = 'Η γραμματική σου είναι σωστή.';
    if (!d) return { would: p.of, says: [what], what };
    const none = emptyGrammar(ruled(rows, 'S'));
    let near1 = false;
    for (const x of nearRules(p, rows)) if ((d.word === null || derives(ruled(x, 'S'), d.word) === d.b) && !offGrammar(p, x)) { near1 = true; break; }
    const says = !rows.S.length ? ['Δεν έγραψες κανέναν κανόνα για το S, άρα δεν βγαίνει καμία λέξη.'] : none ? ['Από το S δεν βγαίνει καμία λέξη: οι κανόνες σου δεν τελειώνουν ποτέ.'] : d.word === null ? ['Οι κανόνες σου δεν δίνουν ακριβώς την L.'] : missing(d, p, x => x.a ? 'βγαίνει από το S' : 'δεν βγαίνει από το S');
    return { would: near1 ? p.of / 2 : 0, says: [...says, ...near1 ? ['Ήθελε μόνο μία μικρή αλλαγή σε έναν κανόνα, γι’ αυτό παίρνεις τις μισές μονάδες.'] : []] };
  },
  proof(p, k) {
    const above = new Set(), skills = new Set(), missed = new Set(); let units = 0;
    const all = p.steps.length + p.steps.filter(s => s.hole).length, need = s => s.skill ?? p.skill;
    const rows = k.map(({ id, gap }) => {
      const s = p.steps.find(x => x.id === id); if (!s) return { id, ok: false, says: cardOf(p, id)?.why ?? '' };
      const ready = (s.needs ?? []).every(n => above.has(n)); above.add(id);
      if (!ready) { missed.add(need(s)); return { id, ok: false, says: (s.needs ?? []).every(n => k.some(c => c.id === n)) ? 'Αυτή η γραμμή στηρίζεται σε κάτι που γράφεις πιο κάτω.' : 'Αυτή η γραμμή στηρίζεται σε κάτι που δεν έγραψες.' }; }
      units++; if (!s.hole) { skills.add(need(s)); return { id, ok: true, says: '' }; }
      const c = s.hole.choices[gap]; if (c?.ok) { units++; skills.add(need(s)); return { id, ok: true, says: '' }; }
      missed.add(need(s)); return { id, ok: false, says: c ? c.why : 'Εδώ έμεινε ένα κενό που δεν το συμπλήρωσες.' };
    });
    const gone = p.steps.filter(s => !above.has(s.id)); for (const s of gone) missed.add(need(s));
    const says = units === all ? ['Η απόδειξή σου είναι σωστή και πλήρης.'] : gone.length ? [gone.length === 1 ? 'Λείπει μία γραμμή. Ολόκληρη η απόδειξη είναι στη «Σωστή απάντηση».' : `Λείπουν ${gone.length} γραμμές. Ολόκληρη η απόδειξη είναι στη «Σωστή απάντηση».`] : ['Έχεις όλες τις γραμμές. Δες τι σημειώσαμε δίπλα τους.'];
    return { would: half(p.of * units / all), rows, says, ...units === all && { what: 'Η απόδειξή σου είναι σωστή.' }, won: [...skills].filter(s => !missed.has(s)), missed: [...missed], gone: gone.map(s => s.id) };
  },
  truth(p, k) {
    const said = Object.values(k), yes = said.filter(Boolean).length, no = said.length - yes, valid = yes >= 3 && no >= 3, each = p.of / p.items.length;
    const rows = p.items.map(i => ({ id: i.id, said: k[i.id] ?? null, ok: k[i.id] === i.truth, says: i.why })), right = rows.filter(r => r.ok).length;
    return { would: valid ? each * right : 0, rows, won: p.items.filter(i => k[i.id] === i.truth).map(i => i.skill), missed: p.items.filter(i => i.id in k && k[i.id] !== i.truth).map(i => i.skill),
      says: valid ? [`Σωστές: ${right} από ${p.items.length}.`] : [`Έγραψες ${yes} Σ και ${no} Λ. Θέλει τουλάχιστον τρία από το καθένα, γι’ αυτό όλο το θέμα παίρνει 0.`, ...right ? [`Σωστές ήταν ${right} από τις ${p.items.length}.`] : []] };
  }
};

export function mark(paper, kept) {
  const won = new Set(), missed = new Set(), losses = [];
  const parts = paper.questions.flatMap(q => q.parts.map(part => {
    if (kept[stampOf(q.n)]) { losses.push({ label: part.label, points: part.points - q.stamp, skill: part.pieces.at(-1).skill }); return { id: part.id, label: part.label, of: part.points, got: q.stamp, stamped: true, pieces: [] }; }
    const pieces = part.pieces.map(p => {
      const blank = !touched(p, kept), m = blank && !['verdict', 'truth'].includes(p.kind) ? { would: 0, says: ['Εδώ δεν έγραψες τίποτα.'], rows: [] } : KINDS[p.kind](p, kept[p.id]);
      return { id: p.id, kind: p.kind, of: p.of, got: m.would, blank, skill: p.skill, ...m };
    });
    const v = pieces.find(p => p.kind === 'verdict'), wrong = v && v.would === 0;
    if (wrong) for (const m of pieces) if (m !== v) {
      m.got = 0;
      if (m.would === m.of && m.what) m.says = [m.what, v.blank ? 'Δεν σημείωσες όμως την απάντηση από πάνω, γι’ αυτό δεν παίρνει μονάδες.' : `${v.says[0].replace('Έγραψες', 'Έγραψες όμως')} Γι’ αυτό δεν παίρνει μονάδες.`];
      else if (!m.blank) m.says = [...m.says, v.blank ? 'Χωρίς την απάντηση από πάνω, το ερώτημα παίρνει 0.' : 'Αφού η απάντηση από πάνω είναι λάθος, το ερώτημα παίρνει 0.'];
    }
    for (const m of pieces) if (!m.blank) { const good = m.would === m.of; for (const s of m.won ?? (good ? [m.skill] : [])) won.add(s); for (const s of m.missed ?? (good ? [] : [m.skill])) missed.add(s); }
    const got = half(pieces.reduce((n, m) => n + m.got, 0));
    if (got < part.points) { const worst = pieces.toSorted((a, b) => b.of - b.would - (a.of - a.would))[0]; losses.push({ label: part.label, points: part.points - got, skill: worst.missed?.[0] ?? worst.skill }); }
    return { id: part.id, label: part.label, of: part.points, got, stamped: false, pieces };
  }));
  const points = parts.reduce((n, p) => n + p.got, 0);
  return { points, pass: points >= PASS, parts, lost: losses.sort((a, b) => b.points - a.points).slice(0, 3), won: [...won].filter(s => !missed.has(s)), missed: [...missed] };
}
/** 6,5 and not 6.5. */
export const num = x => String(x).replace('.', ',');
export { word };
