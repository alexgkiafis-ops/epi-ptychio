/* The skill map of Κ25: what the player can do, what they can learn next, and what is missing when they keep losing.
   Pure functions over the seven part files and the exams, no DOM. test/skills.test.js guards all of it.

   known is what the player can do: a Set of ids, or a Map id → strength from 0 to 1 (learn.known() of src/game/learn.js).
   From KNOWN up a skill counts as learned. Below that it is missing, or shaky, which is treated the same.

   SKILLS                    every skill, each one after all that it needs. The shape is in the part files
   NOTES                     names for the notebook that are no skill of their own: { 'dfa-method': 'dfa-design' }. Where the game teaches a skill in two steps, the
                             skill has a `note`, the page of the first step, and its own words are the page with this name
   pages(skill)              what the notebook may write of it: [[name of the note, its page]…]
   AREAS                     unit → its name for the player
   skill(id)                 the skill, or undefined
   below(id)                 ids of everything it stands on, however far down, simplest first
   next(known)               ids that can be learned now: not known, and all they need is known
   missing(id, known)        ids to learn on the way to id, in order, id last. Empty if id is known. It does not look under a known
                             skill: whoever can do the hard thing is not sent back to its first steps
   gap(id, signs, known)     why somebody keeps losing at id: { skill, trap }, or null when nothing is missing.
                             signs: the mistakes that were seen, as in the `sign` of the traps, oldest first. A trap that was seen
                             points straight at its fix, or at its own skill if it has none. Otherwise it is the lowest skill missing under id, and then id itself
   readiness(known)          [{ id: '2026-06', name: 'Ιούνιος 2026', share: 0…1 }], newest first: how much of each exam this player
                             would get. A question counts as much as the weakest skill it needs. Out of the points of the questions
                             we have, since some exams were only partly saved. What a lucky guess would add is not counted
   grade(known)              0 to 10, the mean over the exams since 2018 */

import basics from './basics.js';
import words from './words.js';
import regular from './regular.js';
import pumping from './pumping.js';
import contextfree from './contextfree.js';
import machines from './machines.js';
import undecidable from './undecidable.js';
import { EXAMS } from './exams.js';
import { PAGES as BRIDGES } from '../mountain/notebook.js';

const KNOWN = .6;        /* the same line as in src/game/learn.js */
const SINCE = '2018';    /* older exams had other habits, so they do not count in the grade */
const MONTHS = { '02': 'Φεβρουάριος', '03': 'Μάρτιος', '06': 'Ιούνιος', '07': 'Ιούλιος', '09': 'Σεπτέμβριος' };

export const AREAS = {
  0: 'Τα βασικά', 1: 'Λέξεις και γλώσσες', 2: 'Κανονικές εκφράσεις', 3: 'Πεπερασμένα αυτόματα', 4: 'Κανονική ή όχι',
  5: 'Γραμματικές και στοίβες', 6: 'Χωρίς συμφραζόμενα ή όχι', 7: 'Μηχανές Turing', 8: 'Αναδρομικές γλώσσες',
  9: 'Τι είναι αλγόριθμος', 10: 'Τι δεν λύνεται', 11: 'Τι λύνεται γρήγορα'
};

const all = [basics, words, regular, pumping, contextfree, machines, undecidable].flat();
const by = new Map(all.map(s => [s.id, s]));

/* The parts lean on each other both ways, so their order alone is not enough: first what a skill needs, then the skill. */
export const SKILLS = [];
const placed = new Set();
function place(s) {
  if (!s || placed.has(s.id)) return;
  placed.add(s.id);
  for (const n of s.needs) place(by.get(n));
  SKILLS.push(s);
}
all.forEach(place);

const order = new Map(SKILLS.map((s, i) => [s.id, i]));
const sorted = ids => [...ids].sort((a, b) => order.get(a) - order.get(b));
const strength = (known, id) => known instanceof Map ? known.get(id) ?? 0 : known?.has(id) ? 1 : 0;
const knows = (known, id) => strength(known, id) >= KNOWN;

/** All that is reached from id by going down through the needs. `into` says which skills to go into. */
function under(id, into = () => true, found = new Set()) {
  for (const n of by.get(id)?.needs ?? []) if (by.has(n) && !found.has(n) && into(n)) { found.add(n); under(n, into, found); }
  return found;
}

export const skill = id => by.get(id);

export const NOTES = { 'dfa-method': 'dfa-design' };
/* Pages that are no skill at all, drawn by the place that gives them (`sheet`): beside which skill they stand. */
const LEAVES = { 'exam-grammar-answer': BRIDGES };
export const pages = s => [...s.note ? [[s.id, { ...s, ...s.note }], ...Object.entries(NOTES).filter(([, of]) => of === s.id).map(([name]) => [name, s])] : [[s.id, s]], ...(LEAVES[s.id] ?? []).map(p => [p.id, p])];

const depths = new Map();
export function below(id) {
  if (!depths.has(id)) depths.set(id, sorted(under(id)));
  return depths.get(id).slice();
}

export const next = known => SKILLS.filter(s => !knows(known, s.id) && s.needs.every(n => knows(known, n))).map(s => s.id);

export function missing(id, known) {
  if (!by.has(id) || knows(known, id)) return [];
  return [...sorted(under(id, n => !knows(known, n))), id];
}

export function gap(id, signs, known) {
  if (!by.has(id)) return null;
  const down = below(id), seen = signs ?? [];
  /* The mistake seen most often, and of two equal ones the later. Of two skills with the same sign, the one closer to id. */
  const weight = sign => seen.filter(s => s === sign).length + seen.lastIndexOf(sign) / (seen.length + 1);
  const traps = [id, ...down.slice().reverse()].flatMap(i => (by.get(i).traps ?? []).map(t => ({ t, fix: t.fix ?? i }))).filter(({ t }) => seen.includes(t.sign));
  const best = traps.filter(x => by.has(x.fix)).reduce((a, x) => a && weight(a.t.sign) >= weight(x.t.sign) ? a : x, null);
  if (best) return { skill: best.fix, trap: best.t };
  const lowest = missing(id, known)[0] ?? down.find(i => !knows(known, i));
  if (!lowest) return null;
  return { skill: lowest, trap: lowest === id ? (by.get(id).traps ?? []).find(t => seen.includes(t.sign)) ?? null : null };
}

function share({ points, needs }, known) {
  let got = 0, full = 0;
  for (const q in points) {
    got += points[q] * Math.min(...needs[q].map(i => strength(known, i)));
    full += points[q];
  }
  return got / full;
}

/** '2021-06-1300' → 'Ιούνιος 2021, 13:00' */
function title(id) {
  const [year, month, hour] = id.split('-');
  return `${MONTHS[month]} ${year}${hour ? `, ${hour.slice(0, 2)}:${hour.slice(2)}` : ''}`;
}

export const readiness = known => Object.keys(EXAMS).sort().reverse().map(id => ({ id, name: title(id), share: share(EXAMS[id], known) }));

export function grade(known) {
  const shares = readiness(known).filter(e => e.id >= SINCE).map(e => e.share);
  return 10 * shares.reduce((a, b) => a + b, 0) / shares.length;
}
