/* What happens on the coast, without a picture: which machines there are, what is to be done now, what is asked at the tolls, and what is
   remembered. Plain data and arithmetic, so test/coast.test.js reads it in Node. index.js makes it happen, lines.js says it.

   The way, station by station. One new thing in each, and always first the thing itself, then its sign on the drawing, then its word in the exam:
     hill, square   why he goes to the tower at all
     little gate    1 it opens with a coin (his hands)   2 the drawing under the sand does what the gate does: circles, arrows   3 a and b on the arrows
     words          4 b gets ΝΑΙ: the double circle   5 ba passes it and gets ΟΧΙ: the >, and only the end counts   6 the word ε   7 one of his own,
                    and then what the exam calls all this: γλώσσα, κατάσταση, αρχική, τελική. He asks her where they go now, and she says who Αργύρης is
     lighthouse     8 one arrow is missing, he lays it and pulls the lever
     tolls          9 six arrows, each a question about what one sees, and the tolls do at once what he has laid. Then the > and the double circles
     sheet          10 the same machine on paper: question 1(α) of June 2026

     PAPER        the tolls as the sheet draws them: the same machine, with one circle a little to the side, so that no arrow runs through a name
     TURNSTILE LIGHT TOLLS   { id, names, states: [{ id, name, x, y, loop }], alphabet, start, finals, moves, miss, face, sign }, as they
                  should be. x, y of a state are x, z of the WORLD in metres (from above, as layout() of src/ui/drawing.js wants them), loop: where
                  its loop sits, degrees clockwise from the north. face: where somebody looks who reads it from left to right. miss: the arrows
                  that are not there, [[from, letter]…]
     goal(mem, now) → { text, want, why, at }     what to do now, from memory and from what holds now (see there). want, why: TASK of lines.js.
                  at: what the sentence names, which index.js finds in the world: ['granny'], or ['floor', id, …] with what floor.where() takes
     ORDER        the six arrows of the tolls in the order in which they are asked. Two after each other always meet in the same circle, but for the
                  one time where grandma begins anew: so it is one story
     step(floor)  what is asked at the tolls now: { arrow: [from, letter] } { start: true } { finals: [ids still to come] } { ready: true }
     goes(from, letter)  where that arrow belongs      keepRight(text)  what somebody has built there in an older version, without what was wrong
     aside(mem)   he has still to ask grandma where they go after the little gate
     task(mem)    the word he walks now: 'b' 'ba' 'empty' 'own' or null     lesson(mem)  has he still to learn to read a drawing?
     keepText(mem, key, text)          a machine of the player as one text with a rising number (src/game/save.js) */
import { TASK, HILL } from './lines.js';

/* ---------- The machines ---------- */
const PUSH = 'a', COIN = 'b';

export const TURNSTILE = {
  id: 'turnstile', face: -Math.PI / 2, alphabet: ['a', 'b'], start: 'locked', finals: ['open'], miss: [],
  states: [{ id: 'locked', name: 'Κλειδωμένο', x: -4.2, y: 3.5, loop: 270 }, { id: 'open', name: 'Ξεκλείδωτο', x: -4.2, y: -3.5, loop: 270 }],
  moves: [['locked', 'a', 'locked'], ['locked', 'b', 'open'], ['open', 'a', 'locked'], ['open', 'b', 'open']],
  words: { a: 'σπρώξιμο', b: 'κέρμα' }, sign: { asks: 'Περνάει ο επόμενος;', letters: 'a: σπρώξιμο · b: κέρμα', language: 'Γλώσσα: οι λέξεις από a και b που τελειώνουν σε b' }
};
export const LIGHT = {
  id: 'light', face: -Math.PI / 2, alphabet: ['a', 'b'], start: 'off', finals: ['low', 'high'], miss: [['low', 'a']],
  states: [{ id: 'off', name: 'Σβηστός', x: -58, y: 6.5, loop: 270 }, { id: 'low', name: 'Χαμηλά', x: -58, y: 0, loop: 270 }, { id: 'high', name: 'Δυνατά', x: -58, y: -6.5, loop: 270 }],
  moves: [['off', 'a', 'low'], ['off', 'b', 'off'], ['low', 'a', 'high'], ['low', 'b', 'off'], ['high', 'a', 'high'], ['high', 'b', 'low']],
  words: { a: 'δυνάμωσε', b: 'χαμήλωσε' }, sign: { asks: 'Φέγγει ο φάρος;', letters: 'a: δυνάμωσε · b: χαμήλωσε' }
};
export const TOLLS = {
  id: 'tolls', face: Math.PI, alphabet: ['a', 'b'], start: 'locked', finals: ['locked', 'open'],
  states: [{ id: 'locked', name: 'Κλειδωμένο', x: -3.5, y: -40, loop: 0 }, { id: 'open', name: 'Ξεκλείδωτο', x: 3.5, y: -40, loop: 0 }, { id: 'alarm', name: 'Συναγερμός', x: -3.5, y: -33.5, loop: 270 }],
  moves: [['locked', 'a', 'alarm'], ['locked', 'b', 'open'], ['open', 'a', 'locked'], ['open', 'b', 'open'], ['alarm', 'a', 'alarm'], ['alarm', 'b', 'alarm']],
  miss: [['locked', 'a'], ['locked', 'b'], ['open', 'a'], ['open', 'b'], ['alarm', 'a'], ['alarm', 'b']],
  words: { a: 'σπρώξιμο', b: 'κέρμα' },
  sign: { asks: 'Ήρθε κάθε σπρώξιμο αμέσως μετά από κέρμα;', wish: 'Κάθε σπρώξιμο αμέσως μετά από κέρμα. Αλλιώς συναγερμός, για πάντα.', letters: 'a: σπρώξιμο · b: κέρμα', language: 'κάθε a αμέσως μετά από b' }
};
export const PAPER = { ...TOLLS, states: TOLLS.states.map(s => s.id === 'alarm' ? { ...s, x: s.x + 1.5 } : s) };
/* Four small machines with one arrow missing. They are not on the coast any more: the bench of the floors (land/index.js) and test/floor.test.js use them. */
export const LANTERNS = [[13, -16, 'on', 'a'], [11, -21.5, 'off', 'b'], [9, -27, 'on', 'b'], [7, -32, 'off', 'a']].map(([x, z, from, letter], i) => ({
  id: `lantern-${i}`, face: Math.PI, alphabet: ['a', 'b'], start: 'off', finals: ['on'], miss: [[from, letter]], post: { x: x + 2.4, z }, r: .8,
  states: [{ id: 'off', name: 'Σβηστό', x: x - 1.6, y: z, loop: 0 }, { id: 'on', name: 'Αναμμένο', x: x + 1.6, y: z, loop: 0 }],
  moves: [['off', 'a', 'on'], ['off', 'b', 'off'], ['on', 'a', 'on'], ['on', 'b', 'off']],
  words: { a: 'άναψε', b: 'σβήσε' }, sign: { asks: 'Φέγγει το φανάρι;', letters: 'a: άναψε · b: σβήσε' }
}));
export const MACHINES = { turnstile: TURNSTILE, light: LIGHT, tolls: TOLLS };

/* ---------- What is remembered ----------
   seen hill   the hill: 'new', then 'told'       heard  he knows why the machines stand still
   met    the talk on the square                     pier   the talk at the pier               hands  0 pushed nothing yet · 1 it did not turn · 2 the coin is in or
   was · 3 he has passed · 4 he is back and the sand is swept away                            rails  { 'locked a': true … } the arrows he has seen
   letters  the plates say a and b                   walked  0 to 6: 1 b is done · 3 ba · 5 one of his own · 6 all of it. (2 and 4 are from an older way)
   empty  he has seen what the word without letters gets      hung   { abb: true } on the post
   turn   'later': he can read a drawing, he says   called  Αργύρης has told him what is wrong      lamp   the lighthouse shines
   light toll  { n, text } what he has built there   wish   Fani has said what she wants         told  grandma has said why there are three circles
   next   grandma has said where they go after the little gate
   bridge  sheet                                     fails  { 'arrow open b': 2 } how often he was wrong there
   crossed  he has been over the bridge              at     { n, text } the last station */
const WALKED = ['b', 'ba', 'ba', null, 'end', 'end', null];
/** Which word is walked now. 'end': all are done, only what it is called in the exam is still to be said. */
export const task = mem => { const n = mem.walked ?? 0; return n === 3 ? mem.empty ? 'own' : 'empty' : WALKED[n] ?? null; };
export const lesson = mem => (mem.walked ?? 0) < 6 && mem.turn !== 'later';
/** Whoever has done all of the little gate asks her where they go now, unless he has been there already. */
export const aside = mem => (mem.walked ?? 0) > 5 && !mem.next && !mem.called && !mem.lamp && !mem.wish && !mem.bridge;
export const keepText = (mem, key, text) => { if (mem[key]?.text !== text) mem[key] = { n: (mem[key]?.n ?? 0) + 1, text }; };
const count = o => Object.keys(o ?? {}).length;
export const railsSeen = mem => count(mem.rails);
/** A long word shows its end, because that is what counts here. */
export const short = w => w.length > 8 ? '…' + w.slice(-7) : w;

/* ---------- The tolls, one question after the other ---------- */
export const ORDER = [['locked', 'a'], ['alarm', 'a'], ['alarm', 'b'], ['locked', 'b'], ['open', 'b'], ['open', 'a']];
export const goes = (from, letter) => TOLLS.moves.find(([p, l]) => p === from && l === letter)[2];
export function step({ missing = [], start = null, finals = [] }) {
  const arrow = ORDER.find(([p, l]) => missing.some(([q, k]) => q === p && k === l));
  if (arrow) return { arrow };
  if (!start) return { start: true };
  const left = TOLLS.finals.filter(id => !finals.includes(id));
  return left.length ? { finals: left } : { ready: true };
}
export function keepRight(text) {
  let t = null;
  try { t = JSON.parse(text); } catch { /* nothing yet, or cut off */ }
  if (!Array.isArray(t?.moves)) return '';
  return JSON.stringify({ moves: t.moves.filter(m => Array.isArray(m) && TOLLS.moves.some(r => r.join() === m.join())), ...t.start === TOLLS.start && { start: t.start }, finals: (Array.isArray(t.finals) ? t.finals : []).filter(id => TOLLS.finals.includes(id)) });
}
/** What is written down about a mistake at the tolls: the skill, and the trap of src/courses/k25/skills it belongs to. */
export function lost(piece) {
  if (piece.arrow?.[0] === 'alarm') return { skill: 'dfa-design', sign: 'Βάζει βέλος που βγάζει από την παγίδα' };
  return { skill: 'dfa-design' };
}

/* ---------- What to do now ---------- */
const name = (m, id) => m.states.find(s => s.id === id).name, circle = (m, id) => `στον κύκλο ${name(m, id)}`;
const WHERE = { a: ['bar'], b: ['slot'] };

/** Which letter grandma wants to see next at the little gate, from where the lantern stands. */
export function untried(mem, lamp) {
  const seen = mem.rails ?? {}, here = ['b', 'a'].find(l => !seen[`${lamp} ${l}`]);
  return here ?? (lamp === 'locked' ? 'b' : 'a');   /* everything from here is known: over to the other disc */
}

/** now, all of it as it is at this moment:
      touch     he plays with a finger                shut   the bar of the pier is still closed before him
      lying     he has not got up yet     high  still up on the hill or the steps      bag   has he got it
      area      'turnstile' 'light' 'tolls' null: on or beside which machine he stands
      lamp      where the lantern of the little gate stands      past   he is beyond the bar      away   far from the gate, so that nothing there can be named
      speaks    'granny' 'fani' 'argyris': who is talking to him, or null            told   he has heard what is missing in the drawing of the lighthouse
      asks      grandma asks the next question at the tolls
      waits     he stands where he is wanted, and grandma is still on her way
      acts      the tolls or the lighthouse do what he has laid       about  what for: 'arrow' 'start' 'final'       film   'light' 'bridge': he looks on          help   the disc the arrow belongs on, after the third mistake
      paper     { text, at } what the sheet asks for       over   across the bridge
      floor     { reading, held, missing, start, finals, blame } of the machine he is at */
export function goal(mem, now) {
  const to = (t, text, at = null) => ({ ...TASK[t], text, at });
  if (now.lying) return to('hill', HILL.goals.lie);
  if (mem.hill === 'new') return to('hill', HILL.goals.granny, ['granny']);
  if (now.film) return to(now.film === 'light' ? 'light' : 'tolls', now.film === 'light' ? 'Δες: ο φάρος ανάβει' : 'Δες: η γέφυρα κατεβαίνει');
  if (now.paper) return { want: null, why: null, ...now.paper };   /* the question is on the sheet itself, and nothing may lie over it */
  if (mem.sheet && mem.lamp) return to('end', now.touch ? 'Γύρνα στην τάξη: άνοιξε το μενού, πάτα «Ξύπνα»' : 'Γύρνα στην τάξη: πάτα Esc, και μετά «Ξύπνα»');
  if (lesson(mem) && !mem.bridge) return gate(mem, now, to);
  if (mem.sheet) return light(mem, now, to);
  if (aside(mem) && now.area !== 'tolls' && now.area !== 'light') return to('way', 'Ρώτα τη γιαγιά πού πάμε τώρα', ['granny']);
  if (mem.bridge) return to('sheet', 'Πάρε το χαρτί από τη Φανή', ['fani']);
  if (now.area === 'tolls' || mem.lamp) return tolls(mem, now, to);
  return light(mem, now, to);
}

/* What he does next at the little gate, from where the lantern stands. */
const TRY = { 'locked b': 'Ρίξε κέρμα', 'open b': 'Ρίξε και δεύτερο κέρμα', 'open a': 'Τώρα σπρώξε', 'locked a': 'Σπρώξε χωρίς κέρμα' };
const listen = (t, to, who = 'granny') => to(t, who === 'argyris' ? 'Άκου τον Αργύρη' : 'Άκου τη γιαγιά', [who]);   /* only while she really speaks */
function gate(mem, now, to) {
  const { hands = 0 } = mem, r = now.floor?.reading, W = task(mem);
  if (!mem.met) return to('way', now.high ? HILL.goals.down : 'Μίλα στη γιαγιά, στην πλατεία', ['granny']);
  if (!now.bag) return to('way', 'Πάρε την τσάντα από τη γιαγιά', ['granny']);
  if (!mem.pier) return to('way', 'Ακολούθησε τη γιαγιά ως τον μόλο', ['granny']);
  if (hands < 3 && !now.past) return now.lamp === 'open' ? to('gate', 'Σπρώξε την μπάρα και πέρνα', ['bar']) : hands < 1 ? to('gate', 'Σπρώξε την μπάρα, στην αρχή του μόλου', ['bar']) : to('gate', 'Ρίξε κέρμα στη σχισμή, δίπλα στην μπάρα', ['slot']);
  if (hands < 4) return now.speaks && !now.past ? listen('gate', to) : to('gate', 'Γύρνα στη γιαγιά από την μπλε πόρτα', now.past ? ['gate'] : ['granny']);
  if (now.away || now.past && !r) return now.past ? to('try', 'Γύρνα από την μπλε πόρτα, δίπλα στην μπάρα', ['gate']) : to('try', 'Γύρνα στη γιαγιά, στην αρχή του μόλου', ['granny']);
  const n = railsSeen(mem);
  if (n < 4) { const l = untried(mem, now.lamp); return to('try', n ? `${TRY[`${now.lamp} ${l}`]}. Είδες ${n} από τα 4 βέλη` : 'Ρίξε ένα κέρμα, και δες πού πάει το φανάρι', WHERE[l]); }
  if (!mem.letters || W === 'end') return now.speaks ? listen(W === 'end' ? 'own' : 'try', to) : to(W === 'end' ? 'own' : 'try', 'Μίλα στη γιαγιά, στην αρχή του μόλου', ['granny']);
  const t = W === 'empty' || W === 'own' ? W : 'words', start = ['floor', 'turnstile', { state: 'locked' }];
  if (r?.over && now.speaks) return listen(t, to);
  if (!r?.ready || r.over) return to(t, W === 'b' ? 'Στάσου στον κύκλο Κλειδωμένο' : W === 'ba' ? 'Γύρνα στον κύκλο Κλειδωμένο' : 'Γύρνα στον κύκλο με το >', start);
  if (!r.free) {
    if (r.pressed) return to(t, `Λέξη ${r.word}: ${r.pressed.from === r.pressed.to ? 'κάνε τον γύρο ως το' : 'πήγαινε ως το'} ${name(TURNSTILE, r.pressed.to)}`, ['floor', 'turnstile', { state: r.pressed.to }]);
    return to(t, `Λέξη ${r.word}: ανέβα στο βέλος ${r.letter}, από το ${name(TURNSTILE, r.at)}`, ['floor', 'turnstile', { plate: [r.at, r.letter] }]);
  }
  const made = r.word ?? '';
  if (W === 'empty') return made ? to(t, 'Αυτή έχει γράμματα: πάτα «Σβήσε τη λέξη»') : to(t, 'Μην ανέβεις σε βέλος: πάτα «Τέλος λέξης»');
  return made ? to(t, `Λέξη ${short(made)}: συνέχισε, ή πάτα «Τέλος λέξης»`) : to(t, 'Ανέβα σε βέλη, για να γράψεις μια λέξη');
}

const hold = f => `Άφησε το βέλος ${f.held.letter} στον σωστό κύκλο`;   /* which one that is, is the question on the screen: no arrow gives it away */

function light(mem, { area, floor: f, speaks, told, help, acts, bag, shut, lamp, waits }, to) {
  /* Whoever ran past grandma has no coin for the bar of the pier. */
  if (shut) return !bag ? to('light', 'Πάρε την τσάντα από τη γιαγιά: έχει κέρματα', ['granny']) : lamp === 'open' ? to('light', 'Σπρώξε την μπάρα και πέρνα, για τον φάρο', ['bar']) : to('light', 'Ρίξε κέρμα στη σχισμή, να περάσεις στον φάρο', ['slot']);
  if (!mem.called) return to('light', 'Μίλα στον Αργύρη, στην πόρτα του φάρου', ['argyris']);
  if (area !== 'light') return to('light', 'Γύρνα στον φάρο, στην άκρη του μόλου', ['floor', 'light']);
  if (acts) return to('light', 'Δες τι κάνει ο φάρος');
  if (f?.held) return help ? to('light', `Άφησε το βέλος ${circle(LIGHT, help)}`, ['floor', 'light', { state: help }]) : to('light', hold(f));
  if (!told) return speaks && speaks !== 'nobody' ? listen('light', to, speaks) : waits ? to('light', 'Περίμενε τη γιαγιά: έρχεται', ['granny']) : to('light', 'Πήγαινε στο σχέδιο, μπροστά στον φάρο', ['floor', 'light']);
  if (f?.missing.length) return to('light', `Πιάσε το βέλος a, δίπλα ${circle(LIGHT, 'low')}`, ['floor', 'light', { socket: ['low', 'a'] }]);
  return to('light', 'Τράβα τον μοχλό «ΔΥΝΑΜΩΣΕ», στον φάρο', ['up']);
}

function tolls(mem, { area, floor: f, asks, acts, about, speaks, help, waits }, to) {
  const at = (...o) => ['floor', 'tolls', ...o];
  if (!mem.wish) return to('tolls', 'Μίλα στη Φανή, στα διόδια της γέφυρας', ['fani']);
  if (area !== 'tolls' || !f) return to('tolls', 'Γύρνα στο σχέδιο των διοδίων', at());
  const s = step(f), t = { arrow: 'tolls', start: 'start', final: 'finals' }[about] ?? (!mem.told || s.arrow || s.ready ? 'tolls' : s.start ? 'start' : 'finals');
  if (asks) return listen(t, to);
  if (acts) return to(t, 'Δες τι κάνουν τα διόδια');
  if (!mem.told) return speaks === 'granny' ? listen('tolls', to) : waits ? to('tolls', 'Περίμενε τη γιαγιά: πάει στην μπάρα', ['granny']) : to('tolls', 'Πήγαινε στο σχέδιο των διοδίων', at());
  if (f.held) return help ? to('tolls', `Άφησε το βέλος ${circle(TOLLS, help)}`, at({ state: help })) : to('tolls', hold(f));
  if (s.arrow) return to('tolls', `Πιάσε το βέλος ${s.arrow[1]}, δίπλα ${circle(TOLLS, s.arrow[0])}`, at({ socket: s.arrow }));
  if (s.start) return help ? to('start', `Βάλε το > ${circle(TOLLS, help)}`, at({ state: help })) : to('start', 'Βάλε το > εκεί απ’ όπου ξεκινάνε τα διόδια');
  if (s.finals) return help ? to('finals', `Κάνε διπλό τον κύκλο ${name(TOLLS, help)}`, at({ state: help })) : to('finals', s.finals.length > 1 ? 'Κάνε διπλό κάθε κύκλο όπου πρέπει να ανάβει ΝΑΙ' : 'Κάνε διπλό και τον άλλον κύκλο που βγάζει ΝΑΙ');
  return to('tolls', 'Τράβα τον μοχλό «ΔΟΚΙΜΗ»', ['lever']);
}
