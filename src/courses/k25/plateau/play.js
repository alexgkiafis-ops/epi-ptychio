/* What happens on the plateau (docs/places/plateau.md, 3), without a picture: which machines there are and where, what is to be done now, what is wrong with
   something the player made, and what is remembered. Plain data and arithmetic, so test/plateau.test.js reads it in Node.
   index.js makes it happen, lines.js says it, room.js shows it.

     DIARY PLATES   LIGHTS SEEK   GATES           the machines for createStrip() and createPair(), and the plates that go into their missing line
     strips()       { diary, little, lights }: where each tape lies and how long it is      PAIR  WALL_AT   the same for the gate and the wall
     WALL  JUNE_WALL                              the lamps: five languages, and the six rows of the first sheet
     RIBBONS  fits(word, shelf) → null | text     the three ribbons of the trolley, and what is wrong with a shelf
     yes(word)  checkDiary(plate)  checkLights(plate)    null: right
     checkGate({ order, stop }, want, words) → null | { word, blame: 'order' | 'stop', kind: 'row' | 'both' | 'one' }    on the words that are tried, in this order
     goal(mem, now) → { text, at }                what to do now. at: ['granny' | 'pavlos' | 'xenia'], ['strip', id, what strip.where() takes], ['pair', what
                                                  pair.where() takes], ['wall', what wall.where() takes], ['shelf', n], or the name of a point in room.points
     LAMPS  lampSkill(i, n, all)                  the lanterns of the road, each with the skill of src/courses/k25/practice that it asks for
     keepText(mem, key, text)                     as in coast/play.js */
import { diagonal } from '../../../theory/sets.js';
import { shortlex } from '../../../theory/words.js';
import { together, should } from '../land/turns.js';
export { keepText } from '../coast/play.js';

/* ---------- The machines ---------- */
export const DIARY = { symbols: ['a', 'b'], states: ['turn', 'first', 'wipedA', 'go', 'last', 'wipedB', 'yes', 'no'], start: 'turn', halts: ['yes', 'no'],
  names: { turn: 'Γύρνα', first: 'Πρώτο', wipedA: 'Έσβησα a', go: 'Πήγαινε', last: 'Τελευταίο', wipedB: 'Έσβησα b', yes: 'ΝΑΙ', no: 'ΟΧΙ' }, moves: [
    ['turn', 'a', 'turn', '←'], ['turn', 'b', 'turn', '←'], ['turn', '⊔', 'first', '→'], ['first', 'a', 'wipedA', '⊔'], ['first', 'b', 'no', 'b'], ['first', '⊔', 'yes', '⊔'], ['wipedA', '⊔', 'go', '→'],
    ['go', 'a', 'go', '→'], ['go', 'b', 'go', '→'], ['last', 'a', 'no', 'a'], ['last', 'b', 'wipedB', '⊔'], ['last', '⊔', 'no', '⊔'], ['wipedB', '⊔', 'turn', '←']] };
export const PLATES = { lines: [['go', '⊔']], plates: [['last', '→'], ['last', '←'], ['last', '⊔']], lies: null };
export const LIGHTS = { symbols: ['a', 'b'], states: ['s', 'seek', 'yes', 'no'], start: 's', halts: ['yes', 'no'], names: { s: 'Αρχή', seek: 'Ψάχνω', yes: 'ΝΑΙ', no: 'ΟΧΙ' }, moves: [['s', '⊔', 'seek', '→'], ['seek', 'a', 'yes', 'a'], ['seek', 'b', 'seek', '→']] };
export const SEEK = { lines: [['seek', '⊔']], plates: [['seek', '→'], ['no', '⊔'], ['yes', '⊔']], lies: 0 };
export const GATES = [
  { symbols: ['a', 'b'], states: ['s', 'q', 'yes'], start: 's', halts: ['yes'], names: { s: 'Αρχή', q: 'Ψάχνω', yes: 'ΝΑΙ' }, moves: [['s', '⊔', 'q', '→'], ['q', 'a', 'yes', 'a'], ['q', 'b', 'q', '→'], ['q', '⊔', 'q', '→']] },
  { symbols: ['a', 'b'], states: ['s', 'q', 'b', 'yes'], start: 's', halts: ['yes'], names: { s: 'Αρχή', q: 'Ψάχνω', b: 'Είδα b', yes: 'ΝΑΙ' }, moves: [['s', '⊔', 'q', '→'], ['q', 'a', 'q', '→'], ['q', 'b', 'b', '→'], ['q', '⊔', 'q', '→'], ['b', 'a', 'q', '→'], ['b', 'b', 'yes', 'b'], ['b', '⊔', 'q', '→']] }];
export const TODAY = 'b'.repeat(7), OLD = 'bba', TRIALS = { or: ['bb', 'a', 'b'], and: ['a', 'abb'] };
export const strips = () => ({
  diary: { at: { x: 60, y: 0, z: -10 }, face: 0, cells: 12, length: 20, word: 'ab' },
  little: { at: { x: 60, y: 0, z: -15 }, face: 0, cells: 2, word: 'ab' },
  lights: { at: { x: 34, y: 0, z: 2.5 }, face: 0, cells: 14, length: 54, word: TODAY }
});
export const PAIR = { at: { x: -36, y: 0, z: 0 }, face: Math.PI * 1.5 }, WALL_AT = { at: { x: -6, y: 0, z: -23.4 }, face: 0 };
export const ε = w => w || 'ε';

/* ---------- What is remembered ----------
   met  grandma at the station
   pavlos 1: he has said what he does   little  the small strip is wiped   stood  the tape has been explained   heardReady heardFirst heardWiped heardGap heardNames
   diary { n, text } the plate          yes  ab got ΝΑΙ with his feet      strip  aab got ΟΧΙ by itself: the yard is done
   xenia 1: she has said what it does   bba  today  the two ribbons ran    post { n, text } the plate and the lamps   lights  they burn   swapped  the lamps are changed   heardSemi heardBoth
   shelves 1: Pavlos has said the order  shelved 0 to 3    first  his first lamp    wall { n, text } his row   diagonal  the wall is done   heardAway
   june 0 to 5: given, the complements are in the list, the missing one is found, its complement, the union          july 0 to 3: given, ∩, ∪
   gate { n, text } the levers          desk  the levers were explained    opened  the gate   inner  the inner door    tries  how many trials went wrong    chosen  a lever moved since the gate opened
   sheets { pavlos, xenia }  drafts { … } of a sheet that was put away     road { i }  asked { i }  the lanterns    at { n, text } the last station */

/* ---------- The checks ---------- */
export const yes = w => /^a*b*$/.test(w) && w.split('a').length === w.split('b').length;
export const checkDiary = plate => plate === 1 ? null : plate === null ? { missing: true } : { plate };
export const checkLights = plate => plate === 1 ? null : { plate };
export function checkGate({ order, stop }, want, words = TRIALS[want]) {
  for (const w of words) {
    if (together(GATES, w, { order, stop }).opens === should(GATES, w, want)) continue;
    if (want === 'and') return { word: w, blame: 'stop', kind: 'one' };
    return order === 'row' && w !== 'a' ? { word: w, blame: 'order', kind: 'row' } : { word: w, blame: 'stop', kind: 'both' };
  }
  return null;
}

/* ---------- The shelves and the wall ---------- */
export const RIBBONS = ['b', 'ab', 'aa'], catalogue = n => { const out = []; for (const w of shortlex(['a', 'b'])) { if (out.length === n) return out; out.push(w); } return out; };
export const shelfOf = w => catalogue(12).indexOf(w), EMPTY = RIBBONS.map(shelfOf);
/** null: it is its shelf. 'one' 'two' 'order': what of SHELVES in lines.js says why not. */
export const fits = (word, shelf) => shelfOf(word) === shelf ? null : word.length === 1 ? 'one' : shelf === 2 ? 'two' : 'order';
const FIVE = [['λέει ΝΑΙ σε όλες', () => true], ['δεν λέει ΝΑΙ σε καμία', () => false], ['έχει a', w => w.includes('a')], ['τελειώνει σε b', w => w.endsWith('b')], ['άρτιο μήκος', w => w.length % 2 === 0]];
const row = words => ([name, has], n) => ({ n, name, bits: words.map(w => has(w) ? '1' : '0').join('') });
const wall = (k, many) => { const words = catalogue(k); return { words, rows: FIVE.slice(0, many).map(row(words)) }; };
export const WALL = { ...wall(5, 5), from: 'diagonal' }, JUNE_WALL = { ...wall(6, 3), from: 'dark' };
export const missing = rows => diagonal(rows.map(r => r.bits), '01').row;

/* ---------- The lanterns, in the order of room.points.lanterns ----------
   six in the yard and at the beginning of the road, four along it, six round the shelves, three before the gate, three red ones. later: who will show it, until mem has that */
const LATER = { yard: ['yard', m => m.strip], post: ['post', m => m.lights], shelves: ['shelves', m => m.diagonal], gate: ['gate', m => m.opened] };
export const LAMPS = [
  { skill: 'tape-head', later: 'yard' }, { skill: 'machine-run', later: 'yard' }, { skill: 'runs-forever', later: 'post' }, { skill: 'recursive-function', later: 'yard' }, { skill: 'machines-in-a-row', later: 'yard' }, { skill: 'cross-out', later: 'yard' },
  { skill: 'recursive-language', later: 'post' }, { skill: 'recursively-enumerable', later: 'post' }, { skill: 'endless-search', later: 'post' }, { skill: 'cf-recursive', later: 'post' },
  { skill: 'countable-list', later: 'shelves' }, { skill: 'finite-description', later: 'shelves' }, { skill: 'diagonal', later: 'shelves' }, { skill: 'diagonal-proof', later: 'shelves' }, { skill: 'uncountable-inside', later: 'shelves' }, { skill: 'one-per-real', later: 'shelves' },
  { skill: 'run-in-turns', later: 'gate' }, { skill: 'recursive-closure', later: 'gate' }, { skill: 'run-in-turns', level: 2, later: 'gate' },
  { skill: 'countable-or-not', level: 3, red: true, later: 'shelves' }, { skill: 'free-choices', level: 2, red: true, later: 'shelves' }, { skill: 'finite-description', level: 2, red: true, later: 'shelves' }
].map(l => ({ ...l, later: LATER[l.later] }));
/** What lantern i asks for the n-th time. Once all of them burn, those that have no lantern of their own come too. */
export const lampSkill = (i, n = 0, all = false) => all && n % 3 === 2 ? { skill: ['many-tapes', 'church-turing'][(i + n) % 2], level: 1 } : { skill: LAMPS[i].skill, level: LAMPS[i].level ?? 1 };

/* ---------- What to do now ---------- */
const T = (text, where = null) => ({ text, at: where }), strip = (id, o) => ['strip', id, o];
export const done = { yard: m => !!m.strip, post: m => !!m.swapped, shelves: m => !!m.sheets?.pavlos, gate: m => !!m.inner && !!m.sheets?.xenia };

/** now, as it is at this moment:
      area      'station' 'yard' 'road' 'post' 'shelves' 'gate'      paper   what the sheet asks for, { text, at }        busy   what is being shown, a sentence, or null
      wiped     which letters of the small strip are gone, 'a' 'b' or both                 bad     { diary, post, wall, gate }: what checkX said, until he changes it
      diary     { ready, due: strip.due, steps, gap, held, laid }     post  { held, laid }   wall  { bits, same: wall.check() }      gate  { order, stop }     carries  the ribbon he has, a word */
export function goal(mem, now) {
  if (now.paper) return now.paper;
  if (now.busy) return T(now.busy);
  const A = now.area;
  if (A === 'yard' && !done.yard(mem)) return yard(mem, now);
  if (A === 'post' && !done.post(mem)) return post(mem, now);
  if (A === 'shelves' && !done.shelves(mem)) return shelves(mem, now);
  if (A === 'gate' && !done.gate(mem)) return gate(mem, now);
  if (!done.yard(mem)) return T('Πήγαινε στην αυλή του Αρχείου', ['pavlos']);
  if (!done.post(mem)) return T('Πήγαινε στο φυλάκιο, στην αρχή του δρόμου', ['xenia']);
  if (!done.shelves(mem)) return T('Πήγαινε στα ράφια του Αρχείου', ['shelvesDoor']);
  if (!done.gate(mem)) return T('Πήγαινε στην πύλη του πύργου', ['gate']);
  return T('Πέρνα την πύλη, για τον Πύργο', ['inner']);
}

function yard(mem, { wiped = '', diary: d = {}, bad = {} }) {
  if (!mem.pavlos) return T('Μίλα με τον Παύλο, στην αυλή του Αρχείου', ['pavlos']);
  if (!mem.little) return wiped === 'a' ? T('Σβήσε το τελευταίο b: E', strip('little', { square: 1 })) : wiped === 'b' ? T('Σβήσε και το a: E', strip('little', { square: 0 })) : T('Σβήσε το πρώτο a της μικρής λωρίδας: E', strip('little', { square: 0 }));
  if (mem.yes) return T('Τράβα τον μοχλό, να τρέξει η aab', ['diaryLever']);
  if (d.held !== null && d.held !== undefined) return T('Βάλε την πλακέτα στη θέση που λείπει: E', strip('diary', { line: ['go', '⊔'] }));
  if (bad.diary) return T('Σήκωσε την πλακέτα από τη γραμμή: E', strip('diary', { line: ['go', '⊔'] }));
  if (!d.ready) return T('Στάσου στην πλάκα ⊔, δίπλα στο ▷', strip('diary', { square: 1 }));
  if (d.gap) return T('Πιάσε μια πλακέτα από το ράφι του πίνακα', strip('diary', 'shelf'));
  const u = d.due;
  if (!u) return T('Άκου τη γιαγιά', ['granny']);
  if (d.steps === 0) return T('Πήγαινε μία πλάκα δεξιά', strip('diary', { square: 2 }));
  if (d.steps === 1) return T('Γράψε ⊔ πάνω στο a: E', strip('diary', 'head'));
  return T('Κάνε ό,τι λέει η φωτισμένη γραμμή', strip('diary', { line: u.line }));
}
function post(mem, { post: p = {}, bad = {} }) {
  if (!mem.xenia) return T('Μίλα με την Ξένια στο φυλάκιο', ['xenia']);
  if (!mem.lights && !mem.bba) return T('Βάλε την κορδέλα bba στον δίσκο: E', ['tray']);
  if (!mem.lights && !mem.today) return T('Βάλε τη σημερινή κορδέλα στον δίσκο: E', ['tray']);
  if (!mem.lights) {
    if (p.held !== null && p.held !== undefined) return T('Βάλε την πλακέτα στη γραμμή: E', strip('lights', { line: ['seek', '⊔'] }));
    if (bad.post || p.laid === 0) return T('Σήκωσε την πλακέτα της γραμμής δ(Ψάχνω, ⊔)', strip('lights', { line: ['seek', '⊔'] }));
    if (p.laid === null || p.laid === undefined) return T('Πιάσε άλλη πλακέτα από το ράφι του πίνακα', strip('lights', 'shelf'));
    return T('Τράβα τον μοχλό της μηχανής', ['postLever']);
  }
  return T('Άλλαξε τις λάμπες ΝΑΙ και ΟΧΙ: E', strip('lights', 'post'));
}
const PULLS = [null, 'Τράβα τον μοχλό: μπαίνουν και τα συμπληρώματα', null, 'Τράβα τον μοχλό: το συμπλήρωμα της γλώσσας σου', 'Τράβα τον μοχλό: η ένωση των δύο γλωσσών'];
function shelves(mem, { carries, wall: w = {}, bad = {} }) {
  if (mem.june === 5) return T('Γράψε το θέμα στο χαρτί του Παύλου', ['pavlos']);
  if (mem.june && PULLS[mem.june]) return T(PULLS[mem.june], ['wall', 'lever']);
  if (mem.june || (mem.shelved ?? 0) > 2 && !mem.diagonal) {
    const s = bad.wall ?? w.same;
    if (!s) return T('Τράβα τον μοχλό του τοίχου', ['wall', 'lever']);
    if (mem.june) return T(`Φτιάξε γλώσσα που λείπει: βάλε σωστά τη λάμπα της ${s.word}`, ['wall', { i: s.i }]);
    return T(bad.wall || !s.i ? `Γύρνα τη λάμπα σου κάτω από τη λέξη ${s.word}: E` : `Λέξη ${s.word}: βάλε το αντίθετο από τη χρυσή`, ['wall', { i: s.i }]);
  }
  if (mem.diagonal) return T('Πάρε το χαρτί από τον Παύλο', ['pavlos']);
  if (!mem.shelves) return T('Μίλα με τον Παύλο στα ράφια', ['pavlos']);
  return carries ? T(`Βάλε την κορδέλα ${carries} στο ράφι της`) : T(`Πάρε μια κορδέλα από το καρότσι: ${mem.shelved ?? 0} από 3`, ['trolley']);
}
function gate(mem, { gate: g = {}, bad = {} }) {
  const at = ['pair', !g.order ? 'order' : 'stop'], set = g.order && g.stop, pull = what => T(what, ['pair', 'try']), red = () => T(`Άλλαξε τον κόκκινο μοχλό: ${bad.gate.blame === 'order' ? 'τη σειρά' : 'πότε ανοίγει'}`, ['pair', bad.gate.blame]);
  if (bad.gate) return red();
  if (!mem.opened) return set ? pull('Τράβα τον μοχλό της δοκιμής') : T('Βάλε τους δύο μοχλούς του γραφείου', at);
  if (!mem.inner) return mem.chosen ? pull('Τράβα τον μοχλό της δοκιμής') : T('Βάλε τους μοχλούς για τη μέσα πόρτα', at);
  if (!mem.july) return T('Πάρε το χαρτί από την Ξένια', ['xenia']);
  if (mem.july > 2) return T('Γράψε το θέμα στο χαρτί της Ξένιας', ['xenia']);
  const want = mem.july === 1 ? 'and' : 'or', name = mem.july === 1 ? 'για την τομή L_1 ∩ L_2' : 'για την ένωση';
  return set && !checkGate(g, want) ? pull(`Τράβα τον μοχλό της δοκιμής, ${name}`) : T(`Βάλε τους μοχλούς ${name}`, at);
}
