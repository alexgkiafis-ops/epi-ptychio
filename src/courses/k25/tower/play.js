/* What happens at the tower (docs/places/tower.md, 5 to 9), without a picture: the machines, what every machine that can be built at a bench does,
   what is to be done now, and what is remembered. Plain data and arithmetic, so test/tower.test.js reads it in Node. index.js makes it happen,
   lines.js says it.

     A B            two Turing machines of src/theory/turing.js: Α of the punch house halts on every word of a, Β of Lefteris on none
     W              the word w that both columns of the landing use: aa. halts(machine, word = W)
     D FISHER MIRROR   what lies at the three benches: { slots, plates, fixed, right }, as bench.js and the texts of the exam want them
     tryD(plates, answer)   { halts, wrong }: the oracle says 'yes' or 'no' of D on its own ribbon, D does what its plates say. wrong: the oracle was wrong
     tryFisher(plate)       { left, right: { words, yes }, ok, why }     the words M′ accepts, M once Α and once Β, and the answer to the fisher
     tryMirror(rows)        the same for the woman with the mirrors, and { usual, flipped }: is it the M′ of the sheet, are the answers the other way round
     tryOld()               the M′ of the fisher under the question of the mirrors: ΝΑΙ on both sides
                            They run the machines. Nothing here is a list of right answers. why: a name in WRONG of lines.js, null when it is right
     quest(mem)             'fisher' | 'mirror' | null     whose machine stands at the bench of the landing
     goal(mem, now) → { text, at }   what to do now, up to 50 letters. at: a name of a point in room.js, or null
     keepText(mem, key, text)  one text with a rising number (src/game/save.js)       told(mem, key): what it says, '' if nothing */
import { run } from '../../../theory/turing.js';

/* ---------- The two machines of the ribbons ---------- */
export const A = { symbols: ['a'], states: ['s', 'q', 'h'], start: 's', halts: ['h'], moves: [['s', '⊔', 'q', '→'], ['q', 'a', 'q', '→'], ['q', '⊔', 'h', '⊔']] };
export const B = { symbols: ['a'], states: ['s', 'q'], start: 's', halts: [], moves: [['s', '⊔', 'q', '→'], ['q', 'a', 'q', '→'], ['q', '⊔', 'q', 'a']] };
export const W = 'aa';
export const halts = (m, word = W) => run(m, word).end === 'halted';

/* ---------- The three benches ---------- */
export const D = {
  title: 'Μηχανή D. Είσοδος: ⟨⟨M⟩⟩', fixed: 'Ρώτα τον Παντογνώστη: σταματάει η M με είσοδο ⟨⟨M⟩⟩;',
  slots: [{ id: 'yes', label: 'Αν πει ΝΑΙ' }, { id: 'no', label: 'Αν πει ΟΧΙ' }], plates: [{ id: 'run', text: 'Τρέχα για πάντα' }, { id: 'stop', text: 'Σταμάτα' }]
};
export const FISHER = {
  title: 'Μηχανή M′. Είσοδος: μια λέξη x', fixed: ['Σβήσε τη x', 'Γράψε τη w', 'Κάνε ό,τι κάνει η M με τη w'], slots: [{ id: 'last', label: '4' }],
  plates: [{ id: 'accept', text: 'Αν η M σταματήσει, δέξου τη x' }, { id: 'reject', text: 'Αν η M σταματήσει, απόρριψε τη x' }, { id: 'run', text: 'Αν η M σταματήσει, τρέχα για πάντα' }],
  words: ['', 'a', 'b', 'ab', 'aba', 'abb'], asks: 'Δέχεται κάποιο παλίνδρομο;'
};
export const MIRROR = {
  title: 'Μηχανή M′. Είσοδος: μια λέξη x', slots: [{ id: '01', label: 'Αν η x είναι 01' }, { id: '10', label: 'Αν η x είναι 10' }, { id: 'else', label: 'Αν η x είναι κάτι άλλο' }],
  plates: [{ id: 'now', text: 'Δέξου αμέσως' }, { id: 'if', text: 'Σβήσε τη x, γράψε τη w, κάνε ό,τι κάνει η M, και αν σταματήσει δέξου' }, { id: 'never', text: 'Τρέχα για πάντα' }],
  words: ['', '0', '01', '10', '011', '110'], asks: 'Είναι συμμετρική;', right: { '01': 'now', 10: 'if', else: 'never' }
};

export function tryD(plates, answer) {
  const does = plates[answer] === 'stop';
  return { halts: does, wrong: does !== (answer === 'yes') };
}
const reverse = w => [...w].reverse().join('');
/** Every word over these letters up to n of them. */
const all = (letters, n) => { const out = ['']; for (let i = 0; i < out.length; i++) if (out[i].length < n) for (const l of letters) out.push(out[i] + l); return out; };
const AB = all('ab', 5), BITS = all('01', 6);
/** One column: which of the words on the wall M′ accepts, and what the person of the queue is told. */
const column = (accepts, { words }, answer) => ({ words: words.filter(accepts), yes: answer(accepts) });
const palindrome = accepts => AB.some(w => w === reverse(w) && accepts(w)), symmetric = accepts => BITS.every(w => !accepts(w) || accepts(reverse(w)));

/** M′ of the fisher with M in it: x is rubbed out, w is written, M runs. What follows is on the last plate. */
const fishers = (plate, M) => { const stops = halts(M); return () => stops && plate === 'accept'; };
export function tryFisher(plate) {
  const left = column(fishers(plate, A), FISHER, palindrome), right = column(fishers(plate, B), FISHER, palindrome), ok = left.yes !== right.yes;
  return { left, right, ok, why: ok ? null : plate };
}
export function tryOld() {
  const left = column(fishers('accept', A), MIRROR, symmetric), right = column(fishers('accept', B), MIRROR, symmetric);
  return { left, right, ok: left.yes !== right.yes, why: 'old' };
}
const mirrors = (rows, M) => { const stops = halts(M); return x => { const p = rows[x === '01' || x === '10' ? x : 'else']; return p === 'now' || p === 'if' && stops; }; };
export function tryMirror(rows) {
  const left = column(mirrors(rows, A), MIRROR, symmetric), right = column(mirrors(rows, B), MIRROR, symmetric), ok = left.yes !== right.yes, two = [rows['01'], rows['10']];
  const why = ok ? null : two.every(p => p === 'if') ? 'waits' : two.every(p => p === 'now') ? 'both' : two.every(p => p === 'never') ? 'none' : 'one';
  return { left, right, ok, why, usual: MIRROR.slots.every(({ id }) => rows[id] === MIRROR.right[id]), flipped: ok && !left.yes };
}
/** Which plate turns red: the one to change. With two that are to blame, the second. */
export const blamed = why => ({ waits: '01', both: '10', none: '10' })[why] ?? null;
export const blamedOne = rows => ['01', '10'].find(id => rows[id] === 'never') ?? '10';

/* ---------- What is remembered ----------
   said   { … } what has been told once      met    Daphne has said who waits here       keys   { 0: true … } the keys of the punch house    order: { n, text } in which order
   sent   the ribbon went up    ran   the player has turned the crank to the end       cover   the tarpaulin is off
   d      { n, text } the plates of D as { yes, no }     tried { yes, no }   with the right D       halting   the proof is over       lamp   the third lamp hangs. h: he has heard what H is
   fisherMet  plate { n, text }  helper: his M′ is right  draft1 { n, text }  fisher: the sheet is written          fails1 fails2: how often the lever showed a mistake
   mirrorMet  old: he has seen that the M′ of the fisher does not do  rows { n, text }  picky  draft2  mirror      miller (1 spoken to, 2 helped)
   daphne (she has asked him up)  night (the sun has set)  home (he has woken up in the classroom once)   road { 6: true … } lanterns       at { n, text }  the last station
   game.shared: books, lit.tower (the third lamp), lit.sun (it has set) */
export const keepText = (mem, key, text) => { if (mem[key]?.text !== text) mem[key] = { n: (mem[key]?.n ?? 0) + 1, text }; };
export const told = (mem, key) => mem[key]?.text ?? '';
export const pressed = mem => Object.keys(mem.keys ?? {}).length;

/** Whose machine stands on the bench of the landing: whoever has been spoken to, and is not finished. The fisher first, unless somebody has run ahead. */
export const quest = mem => mem.mirrorMet && !mem.mirror ? 'mirror' : mem.fisherMet && !mem.fisher && !mem.mirror ? 'fisher' : null;

/* ---------- What to do now ----------
   now: { lighthouse: false when it is dark over there, area: 'neck' | 'cliff' | 'yard' | 'punch' | 'stairs' | 'landing' | 'top' | 'pier', y (how high he stands), paper: { text, at } | null, film: a text | null, busy: a machine is running,
          held: a plate in his beak, blame: a slot that is red | null, carries: the lamp is on his head, slots: { …what lies on the bench he is at },
          help: { id, near } | null: the lantern grandma sends him to } */
const say = (text, at = null) => ({ text, at });
export function goal(mem, now) {
  if (now.paper) return now.paper;
  if (now.film) return say(now.film);
  if (mem.night && now.lighthouse === false) return say('Άναψε τον φάρο της Ακτής: πήγαινε από την πύλη', 'gate');
  if (mem.home) return now.area === 'pier' ? say('Μπες στη βάρκα, αν θέλεις να πας στην Ακτή', 'boat') : say('Άναψε όσα φανάρια θέλεις, ή πήγαινε στη βάρκα', 'boat');
  if (mem.night) return now.area === 'pier' ? say('Μπες στη βάρκα του ψαρά', 'boat') : now.area === 'cliff' ? say('Κατέβα ως κάτω, στη βάρκα του ψαρά', 'boat') : say('Κατέβα στο λιμανάκι, από τα σκαλιά του βράχου', 'boat');
  const at = quest(mem);
  if (now.help) return now.help.near ? say('Άναψε το φανάρι', now.help.id) : say('Πήγαινε στο φανάρι, λίγο πιο κάτω στη σκάλα', now.help.id);
  if (at && now.area === 'landing') return at === 'mirror' ? mirror(mem, now) : fisher(mem, now);
  if (!mem.lamp) return at && !mem.sent && !mem.cover ? go(now, at === 'mirror' ? 'mirror' : 'fisher') : proof(mem, now);
  if (!mem.h && now.area === 'top' && !mem.mirror) return say('Άκου τη γιαγιά, δίπλα στον πάγκο', 'granny');
  if (!mem.fisher && !mem.mirror) return fisher(mem, now);
  if (!mem.mirror) return mirror(mem, now);
  if (now.busy) return say('Δες ποια λάμπα θα ανάψει', 'unknown');
  if (!mem.daphne) return now.area === 'landing' ? say('Μίλα στη Δάφνη, στο πλατύσκαλο', 'dafni') : say(`${way(now)} στο πλατύσκαλο, στη Δάφνη`, 'dafni');
  return now.area === 'top' ? say('Μίλα στη Δάφνη, μπροστά στις λάμπες', 'dafni') : say('Ανέβα με τη Δάφνη στην κορυφή', 'dafni');
}
const way = now => (now.y ?? 2) > 14 ? 'Κατέβα' : 'Ανέβα';
const go = (now, who) => who === 'mirror' ? say(`${way(now)} στο πλατύσκαλο, στην καθρεφτού`, 'mirror') : say(`${way(now)} στο πλατύσκαλο, στον ψαρά`, 'fisher');
const NO = { yes: 'ΝΑΙ', no: 'ΟΧΙ' };

/** From the gate to the third lamp. */
function proof(mem, now) {
  const { area } = now, n = pressed(mem), knows = !!mem.mirror;
  if (!mem.cover && !knows) {
    if (!mem.met && !n && !mem.sent && area !== 'punch' && area !== 'top') return area === 'neck' ? say('Πήγαινε στον πύργο, στην άκρη του δρόμου', 'dafni') : say('Μίλα στη Δάφνη, στο τέλος της ουράς', 'dafni');
    if (!mem.sent) {
      if (area === 'top') return say('Κατέβα να γράψεις πρώτα την κορδέλα, στην αυλή', 'pull');
      if (area !== 'punch') return say('Πήγαινε δίπλα στη σκάλα, εκεί που τρυπάνε κορδέλες', 'pull');
      return n < 3 ? say(n ? `Πάτα το πλήκτρο κάθε γραμμής: ${n} από 3` : 'Πάτα το πλήκτρο της πρώτης γραμμής', `key${[0, 1, 2].find(i => !mem.keys?.[i])}`) : say('Τράβα τον μοχλό: η κορδέλα πάει στον πύργο', 'pull');
    }
    if (!mem.ran) return area !== 'top' ? say('Ανέβα στην κορυφή, εκεί που πήγε η κορδέλα', 'crank') : say('Γύρνα τη μανιβέλα, να τρέξει η κορδέλα σου', 'crank');
  }
  if (area !== 'top') return say('Ανέβα στην κορυφή του πύργου', mem.halting ? 'crate' : 'cover');
  if (!mem.cover) return say('Τράβα το πανί από τον πάγκο', 'cover');
  if (mem.halting) return now.carries ? say('Κρέμασε την τρίτη λάμπα στο μπαλκόνι', 'hook') : say('Πάρε την τρίτη λάμπα από το κασόνι', 'crate');
  if (now.busy) return say('Δες τι κάνει η D', 'reelTest');
  if (now.held) return say('Βάλε την πλάκα σε μια άδεια θέση', 'benchD');
  if (now.blame) return say('Σήκωσε την κόκκινη πλάκα από τον πάγκο', 'benchD');
  const laid = Object.values(now.slots ?? {}).filter(Boolean).length;
  if (laid < 2) return say(`Βάλε τις πλάκες της D: ${laid} από 2`, 'benchD');
  const next = mem.tried?.yes ? 'no' : 'yes';
  return next === 'yes' ? say('Τράβα τον μοχλό ΝΑΙ του Παντογνώστη', 'yes') : say(`Τράβα τώρα τον μοχλό ${NO.no}`, 'no');
}

function fisher(mem, now) {
  if (now.area !== 'landing') return go(now, 'fisher');
  if (!mem.fisherMet) return say('Μίλα στον ψαρά, στο πλατύσκαλο', 'fisher');
  if (mem.helper) return say(told(mem, 'draft1') ? 'Συνέχισε το χαρτί του ψαρά' : 'Πάρε το χαρτί από τον ψαρά', 'fisher');
  if (now.busy) return say('Δες ποιες λέξεις δέχεται η M′', 'twin');
  if (now.held) return say('Βάλε την πλάκα στην τέταρτη θέση', 'benchTwo');
  if (now.blame) return say('Σήκωσε την πλάκα της τέταρτης θέσης', 'benchTwo');
  return now.slots?.last ? say('Τράβα τον μοχλό της δοκιμής', 'trial') : say('Βάλε την πλάκα που λείπει στον πάγκο', 'benchTwo');
}

function mirror(mem, now) {
  if (now.area !== 'landing') return go(now, 'mirror');
  if (!mem.mirrorMet) return say('Μίλα στην καθρεφτού, στο ίδιο πλατύσκαλο', 'mirror');
  if (mem.picky) return say(told(mem, 'draft2') ? 'Συνέχισε το χαρτί της καθρεφτούς' : 'Πάρε το χαρτί από την καθρεφτού', 'mirror');
  if (now.busy) return say('Δες ποιες λέξεις δέχεται η M′', 'twin');
  if (mem.fisher && !mem.old) return say('Τράβα τον μοχλό, με τη μηχανή του ψαρά', 'trial');
  if (now.held) return say('Βάλε την πλάκα σε μια άδεια θέση', 'benchTwo');
  if (now.blame) return say('Σήκωσε την κόκκινη πλάκα από τον πάγκο', 'benchTwo');
  const laid = Object.values(now.slots ?? {}).filter(Boolean).length;
  return laid < 3 ? say(`Βάλε τις πλάκες της M′: ${laid} από 3`, 'benchTwo') : say('Τράβα τον μοχλό της δοκιμής', 'trial');
}

/* ---------- The lanterns: 1 to 22 of the design, here 0 to 21 ---------- */
/** after: what has to be done first, as LANTERN.soon in lines.js calls it, null for nothing. tells: nobody on this road has said what it is, so the lantern does. red: like the hard ones of the exam. */
export const LANTERNS = [
  ...['both-sides', 'both-sides', 'enumeration', 'enumeration', 'sorted-output', 'sorted-output'].map(s => ({ after: null, skills: [s], tells: true })),
  ...['machine-code', 'machine-code', 'machines-as-members', 'machines-as-members'].map(s => ({ after: 'punch', skills: [s] })),
  { after: 'top', skills: ['own-code'] }, { after: 'top', skills: ['opposite-machine'] }, { after: 'top', skills: ['halting-verdict', 'language-ladder'], tells: true },
  { after: 'landing', skills: ['helper-machine'] }, { after: 'landing', skills: ['reduction-arrow'] }, { after: 'landing', skills: ['test-on-extremes'] }, { after: 'landing', skills: ['picky-helper'] }, { after: 'landing', skills: ['write-reduction', 'machine-proof-answer'] },
  { after: 'top', skills: ['dovetailing'], red: true, tells: true }, { after: 'top', skills: ['own-limit', 'step-limit'], red: true, tells: true },
  { after: 'paper', skills: ['sort-three-boxes', 'timed-helper', 'still-running-helper'], red: true, tells: true }, { after: 'paper', skills: ['grammar-questions', 'new-grammar', 'inclusion-test', 'easy-partner'], red: true, tells: true }
];
const DONE = { punch: m => m.sent, top: m => m.halting, landing: m => m.fisherMet || m.mirrorMet, paper: m => m.fisher || m.mirror };
/** A lantern never asks what nobody has said yet. */
export const isOpen = (mem, i) => { const { after } = LANTERNS[i]; return !after || !!DONE[after](mem); };
/** Where grandma sends him after two wrong machines at the counter: the lantern (0 first) that asks the same thing in small. */
export const HELP = { fisher: 13, mirror: 16 };
