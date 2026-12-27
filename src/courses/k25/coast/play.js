/* What happens on the coast, without a picture: which machines there are, what is to be done now, what is asked at the tolls, and what is
   remembered. Plain data and arithmetic, so test/coast.test.js reads it in Node. index.js makes it happen, lines.js says it.

   The way, station by station. One new thing in each, and always first the thing itself, then its sign on the drawing, then its word in the exam:
     hill           why he goes to the tower at all
     square         what closes the way: the bridge is up, Φανή who lowers it is out with her boat, the boats come home when the lighthouse is bright
     little gate    on the way to the lighthouse, and the one machine that never asks the tower: 1 it opens with a coin (his hands)   2 grandma stops him at the bar, and the
                    drawing under the sand does what the gate does: circles, arrows. What he has just done there is the first of them   3 a and b on the arrows
     words          4 b gets ΝΑΙ: the double circle   5 ba passes it and gets ΟΧΙ: the >, and only the end counts   6 the word ε   7 one of his own,
                    and then what the exam calls all this: γλώσσα, κατάσταση, αρχική, τελική
     lighthouse     8 one arrow is missing, he lays it and pulls the lever. The boats come in, and with the first of them Φανή, who goes to the tolls
     tolls          9 one pays at the booth, the bar goes up, one passes. Six arrows, each a question about what grandma does there at that moment, and the tolls do
                    at once what he has laid. Then the > and the double circles, and then he tries them himself, on foot: without paying, and paying
     sheet          10 the same machine on paper: question 1(α) of June 2026
   The chain is docs/feedback.md, 18 and 19. Until the lighthouse is bright only a paper of Φανή hangs at the tolls, and nothing can be built there.

     PAPER        the tolls as the sheet draws them: the same machine, with its circles exactly under and beside each other
     FROM         { tolls(w, h), paper(w, h) } → { from, at, across }: the two pictures there, for a screen of that shape
     TURNSTILE LIGHT TOLLS   { id, names, states: [{ id, name, x, y, loop }], alphabet, start, finals, moves, miss, face, sign }, as they
                  should be. x, y of a state are x, z of the WORLD in metres (from above, as layout() of src/ui/drawing.js wants them), loop: where
                  its loop sits, degrees clockwise from the north. face: where somebody looks who reads it from left to right. miss: the arrows
                  that are not there, [[from, letter]…]
     goal(mem, now) → { text, want, why, at }     what to do now, from memory and from what holds now (see there), in the words of docs/script.md.
                  want, why: TASK of lines.js, and none ('greet') where the sentence says it all.
                  at: what the sentence names, which index.js finds in the world: ['granny'], or ['floor', id, …] with what floor.where() takes.
                  The line is about him, and not about what the others do meanwhile: it stays until he has to do something else
     steady()     that a line can be read: one that is gone again at once never comes, and none stands for less than two seconds
     ORDER        the six arrows of the tolls in the order in which they are asked. Two after each other always meet in the same circle, but for the
                  one time where grandma begins anew: so it is one story
     step(floor)  what is asked at the tolls now: { arrow: [from, letter] } { start: true } { finals: [ids still to come] } { ready: true }
     goes(from, letter)  where that arrow belongs      keepRight(text)  what somebody has built there in an older version, without what was wrong
     back(mem)    Φανή is back from the sea: the lighthouse is bright, or the bridge was already down in a save of an older version
     task(mem)    the word he walks now: 'b' 'ba' 'empty' 'own' or null     lesson(mem)  has he still to learn to read a drawing?     unlearnt(mem)  may he still?
     keepText(mem, key, text)          a machine of the player as one text with a rising number (src/game/save.js) */
import { SOFAR } from '../sofar.js';
import { LATE, TASK, HILL, OVER } from './lines.js';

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
/** What a lever of the lighthouse does, whoever pulls it and whatever he has been told: the lantern goes along the arrow of its letter, and the lamp with it. Only where no arrow leaves
    nothing happens: that is «δυνάμωσε» from «Χαμηλά», until he has laid it. moves: as they lie there now. told: the drawing has been explained. lowered: it has been said that it can be lowered.
    → { to: the circle, or null, says: the line of LIGHT in lines.js for whoever sees it, or null }. off, same: he has laid the arrow to the wrong circle. */
export function lever(letter, { lit, moves, mended = false, told = false, lowered = false }) {
  const to = moves.find(([p, l]) => p === lit && l === letter)?.[2] ?? null, stuck = !moves.some(([p, l]) => p === 'low' && l === 'a');
  if (!to) return { to, says: told ? 'empty' : 'nothing' };
  if (letter === 'b') return { to, says: stuck && lit === 'low' && !lowered ? 'lower' : null };
  return { to, says: mended || lit !== 'low' || to === 'high' ? null : to === 'off' ? 'off' : 'same' };
}
/* The bar and the booth stand at the corner of the drawing that is free (room.js): whoever lays an arrow sees in one picture what it does. */
export const TOLLS = {
  id: 'tolls', face: Math.PI, alphabet: ['a', 'b'], start: 'locked', finals: ['locked', 'open'],
  states: [{ id: 'locked', name: 'Μπάρα κάτω', x: -.9, y: -42, loop: 80 }, { id: 'open', name: 'Μπάρα πάνω', x: -.5, y: -35.6, loop: 278 }, { id: 'alarm', name: 'Συναγερμός', x: 5.8, y: -36.4, loop: 0 }],
  moves: [['locked', 'a', 'alarm'], ['locked', 'b', 'open'], ['open', 'a', 'locked'], ['open', 'b', 'open'], ['alarm', 'a', 'alarm'], ['alarm', 'b', 'alarm']],
  miss: [['locked', 'a'], ['locked', 'b'], ['open', 'a'], ['open', 'b'], ['alarm', 'a'], ['alarm', 'b']],
  words: { a: 'κάποιος περνάει', b: 'κάποιος πληρώνει' },
  sign: { asks: 'Πλήρωσαν όλοι;', wish: 'Πληρώστε πριν περάσετε, αλλιώς θα χτυπήσει συναγερμός.', letters: 'a: περνάει · b: πληρώνει', language: 'κάθε a αμέσως μετά από b' }
};
const STRAIGHT = { locked: { x: -.5 }, alarm: { y: -35.6 } };
export const PAPER = { ...TOLLS, states: TOLLS.states.map(s => ({ ...s, ...STRAIGHT[s.id] })) };
/** Where the pictures there are taken from, on a screen of w × h (VIEWS in index.js). test/coast.test.js looks through them on screens of every shape. */
export const FROM = {
  /* All three circles with their names, the booth with its window, the bar and whoever goes under it, and the post, in what the talk leaves free: it is below
     on a computer, and above on a phone. On a low screen that is not wide everything lies further to the right, clear of the left thumb. */
  tolls(w, h) {
    const [x, y, z, to, across] = w <= h ? [3.8, 17.95, -26.95, -37.55, 18.2] : h < 480 ? [Math.min(3.3, (w / 2 - 176) / h / .06 - 4.6), 16.3, -30.5, -41.58, 17] : [.3, 13.9, -27.4, -36.75, 25];
    return { from: { x, y, z }, at: { x, y: 1, z: to }, across };
  },
  /* The floor in what the sheet leaves free: on its right, or above it on a phone that is held upright. On a low screen that is a strip, and it stands back
     until the three names fit into it. */
  paper(w, h) {
    const low = 39.6 * h / w;
    return w <= h ? { from: { x: 2.4, y: 16.5, z: -23.6 }, at: { x: 2.4, y: 1, z: -27.75 }, across: 6 } : h < 480 ? { from: { x: -9.75, y: 1 + .9 * low, z: -39.2 + .44 * low }, at: { x: -9.75, y: 1, z: -39.2 } } : { from: { x: -5, y: 17, z: -29 }, at: { x: -5, y: 1, z: -38 } };
  }
};
/* Four small machines with one arrow missing. They are not on the coast any more: the bench of the floors (land/index.js) and test/floor.test.js use them. */
export const LANTERNS = [[13, -16, 'on', 'a'], [11, -21.5, 'off', 'b'], [9, -27, 'on', 'b'], [7, -32, 'off', 'a']].map(([x, z, from, letter], i) => ({
  id: `lantern-${i}`, face: Math.PI, alphabet: ['a', 'b'], start: 'off', finals: ['on'], miss: [[from, letter]], post: { x: x + 2.4, z }, r: .8,
  states: [{ id: 'off', name: 'Σβηστό', x: x - 1.6, y: z, loop: 0 }, { id: 'on', name: 'Αναμμένο', x: x + 1.6, y: z, loop: 0 }],
  moves: [['off', 'a', 'on'], ['off', 'b', 'off'], ['on', 'a', 'on'], ['on', 'b', 'off']],
  words: { a: 'άναψε', b: 'σβήσε' }, sign: { asks: 'Φέγγει το φανάρι;', letters: 'a: άναψε · b: σβήσε' }
}));
export const MACHINES = { turnstile: TURNSTILE, light: LIGHT, tolls: TOLLS };

/* ---------- What is remembered ----------
   seen hill   the hill: 'new', then 'told'       heard  he knows what the tower is, and that everything is stuck
   met    the talk on the square                     pier   the talk at the pier               hands  0 pushed nothing yet · 1 it did not turn · 2 the coin is in or
   was · 3 he has passed, and she was not there to stop him · 4 the sand is swept away, and she has explained what lay there
   rails  { 'locked a': true … } the arrows he has seen, the first of them while she stopped him
   letters  the plates say a and b                   walked  0 to 6: 1 b is done · 3 ba · 5 one of his own · 6 all of it. (2 and 4 are from an older way)
   empty  he has seen what the word without letters gets      hung   { abb: true } on the post
   noted  he has read the paper of Φανή               turn   'later': he can read a drawing, he says   hailed called  Αργύρης has told him what is wrong, and asked him to mend it      lamp   the lighthouse shines
   light toll  { n, text } what he has built there   wish   Fani has said what she wants         told  grandma has said why there are three circles
   paid   { n, text } the tape until he crosses the raised bar, then empty
   tried  { alarm, pass } at the tolls, on foot: he has set off the alarm · he has paid and passed. Both: the bridge comes down
   bridge  sheet                                     fails  { 'arrow open b': 2 } how often he was wrong there
   wings  wonders   what he has thought once: at the edge of the water, and on the drawing of the tolls before Φανή was back
   crossed  he has been over the bridge              at     { n, text } the last station */
const WALKED = ['b', 'ba', 'ba', null, 'end', 'end', null];
/** Which word is walked now. 'end': all are done, only what it is called in the exam is still to be said. */
export const task = mem => { const n = mem.walked ?? 0; return n === 3 ? mem.empty ? 'own' : 'empty' : WALKED[n] ?? null; };
export const lesson = mem => (mem.walked ?? 0) < 6 && mem.turn !== 'later' && !mem.bridge;
/** Is there still something for him at the little gate? Also for whoever has said that he can read a drawing, or has gone over the bridge already: it waits there for as long as the game lasts. */
export const unlearnt = mem => (mem.walked ?? 0) < 6;
export const back = mem => !!(mem.lamp || mem.bridge);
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
const name = (m, id) => m.states.find(s => s.id === id).name, circle = (m, id) => `στον κύκλο «${name(m, id)}»`;
const WHERE = { a: ['bar'], b: ['slot'] };

/** Which letter grandma wants to see next at the little gate, from where the lantern stands. */
export function untried(mem, lamp) {
  const seen = mem.rails ?? {}, here = ['b', 'a'].find(l => !seen[`${lamp} ${l}`]);
  return here ?? (lamp === 'locked' ? 'b' : 'a');   /* everything from here is known: over to the other disc */
}

/** now, all of it as it is at this moment:
      touch     he plays with a finger                shut   the bar of the pier is still closed before him
      lying     he has not got up yet     high  still up on the hill or the steps
      area      'turnstile' 'light' 'tolls' null: on or beside which machine he stands
      lamp      where the lantern of the little gate stands      past   he is beyond the bar      away   far from the gate, so that nothing there can be named
      speaks    'granny' 'fani' 'argyris': who is talking to him, or null
      stops     grandma has stopped him at the bar and explains what lies there      tells   'granny' 'argyris': who explains the drawing of the lighthouse to him
      told      he has heard that      asks      grandma acts out the next question of the tolls. The first time she says before it why there are three circles
      waits     he stands where he is wanted, and grandma is still on her way        comes   Φανή is on her way from the harbour to the tolls
      up        the bar of the tolls is up: he has paid
      film      'light' 'bridge': he looks on          help   the disc the arrow belongs on, after the third mistake
      takes     he has come back to the little gate for what he had walked past
      paper     { text, at } what the sheet asks for       ended   the road is not built any further than he has been (over() of sofar.js)       goesOn   the plain behind the bridge is in the game
      floor     { reading, over, held, missing, start, finals } of the machine he is at. over: the circle he stands on. As long as the lighthouse or the tolls do what he
                has laid, floor and up are what they were before: then it is not known yet what comes next */
export function goal(mem, now) {
  const to = (t, text, at = null) => ({ ...TASK[t], ...mem.lamp && LATE[t], text, at });
  if (now.lying) return to('hill', HILL.goals.lie);
  if (mem.hill === 'new') return to('greet', HILL.goals.granny, ['granny']);
  if (now.film) return to(now.film === 'light' ? 'light' : 'fani', now.film === 'light' ? 'Δες: ο φάρος δυνάμωσε και οι βάρκες γυρίζουν' : 'Δες: η γέφυρα κατεβαίνει');
  if (now.paper) return { want: null, why: null, ...now.paper };   /* the question is on the sheet itself, and nothing may lie over it */
  if (now.takes && unlearnt(mem)) return gate(mem, now, to);
  if (mem.sheet && mem.lamp && now.goesOn && !now.ended) return { ...OVER.goal, at: ['across'] };   /* over there, and not on the bridge: whoever stands in the middle of it has it before him, and not over his head */
  if (mem.sheet && mem.lamp && unlearnt(mem)) return to('left', VISIT.gate.text, ['bar']);
  if (now.ended && mem.sheet && mem.lamp) return { text: SOFAR.goal, want: SOFAR.want, why: SOFAR.why, at: null };   /* whoever has left something here on his way is still sent to it */
  if (mem.sheet && mem.lamp) return to('end', `Ξύπνα: άνοιξε το μενού${now.touch ? '' : ' (Esc)'} και πάτα «Ξύπνα»`);
  /* The tolls before the lighthouse is bright: a paper, and then the lighthouse, but for whoever has left grandma in the middle of her lesson. */
  if (now.area === 'tolls' && !back(mem) && !(mem.noted && mem.pier && lesson(mem))) return mem.noted ? to('road', ROAD, ['argyris']) : to(mem.met ? 'road' : 'way', 'Διάβασε το χαρτί στα διόδια', ['note']);
  if (lesson(mem)) return gate(mem, now, to);
  if (mem.sheet) return light(mem, now, (t, ...more) => to(t === 'argyris' || t === 'light' ? 'late' : t, ...more));
  if (mem.bridge) return to('sheet', 'Πάρε το χαρτί που σου δίνει η Φανή', ['fani']);
  return mem.lamp ? tolls(mem, now, to) : light(mem, now, to);
}

/* The same destinations lead back to unfinished explanations, without the next exercise. */
export const VISIT = {
  gate: { text: 'Πήγαινε στο πορτάκι του μόλου, ή άνοιξε το μενού και πάτα «Ξύπνα»' }, light: { text: 'Πήγαινε στον φάρο, στην άκρη του μόλου' },
  tolls: { text: 'Πήγαινε στο σχέδιο των διοδίων' }
};
const ROAD = VISIT.light.text, MAN = ['argyris', 'Μίλα στον Αργύρη, στην πόρτα του φάρου', ['argyris']];
/** The bar of the pier, whoever wants to get past it. */
const pass = (lamp, to) => lamp === 'open' ? to('gate', 'Σπρώξε την μπάρα και πέρνα', ['bar']) : to('gate', 'Ρίξε ένα κέρμα στη σχισμή', ['slot']);
/* What he does next at the little gate, from where the lantern stands. */
const TRY = { 'locked b': 'Ρίξε ένα κέρμα στη σχισμή', 'open b': 'Ρίξε και δεύτερο κέρμα πριν περάσεις', 'open a': 'Τώρα σπρώξε την μπάρα', 'locked a': 'Σπρώξε την μπάρα χωρίς να ρίξεις κέρμα' };
const listen = (t, to, who = 'granny') => to(t, who === 'argyris' ? 'Άκου τον Αργύρη' : 'Άκου τη γιαγιά', [who]);   /* only while somebody explains, and he cannot know yet what he will do */
function gate(mem, now, to) {
  const { hands = 0 } = mem, r = now.floor?.reading, W = task(mem), n = railsSeen(mem), hears = now.speaks === 'granny', road = ['road', ROAD, ['argyris']];
  /* At the door of the lighthouse stands somebody who asks him whether he can read a drawing. Whoever has said no goes back and learns it. In a save of an older version he
     has asked already, or has gone to bed since: then nobody is sent to him. */
  if (now.area === 'light' && !mem.hailed && !mem.called && !mem.lamp) return to(...MAN);
  if (now.stops) return listen('back', to);
  if (now.takes && hands < 4 && !now.past) return pass(now.lamp, to);
  /* Whoever stands at the bar wants to get past it, once he knows what for: from her, or from the paper of Φανή. */
  if (now.area === 'turnstile' && hands < 3 && !now.past && (mem.met || mem.noted)) return pass(now.lamp, to);
  /* Where they go: from the hill to the tower, and once he knows what is in the way, to the lighthouse. She is on her way to the square herself: it is the square that shows him where. */
  if (!mem.met) return now.high ? to('way', HILL.goals.down, ['square']) : !mem.noted ? to('way', mem.heard ? 'Ρώτα τη γιαγιά πώς πάμε στον πύργο' : 'Μίλα στη γιαγιά, στην πλατεία', ['square']) : hands > 2 ? to(...road) : to('road', 'Ρώτα τη γιαγιά πώς πάμε στον φάρο', ['square']);
  if (hands < 3 && !now.past) return to(...road);
  /* Whoever is not beside her has first of all to come back, wherever they had got to. */
  if (now.past && !r) return to('back', 'Γύρνα στη γιαγιά από την μπλε πόρτα', ['gate']);
  if (hands < 4 || now.away) return to('back', 'Γύρνα στη γιαγιά, στην αρχή του μόλου', ['granny']);
  const t = n < 4 || !mem.letters ? 'try' : W === 'end' || W === 'own' ? 'own' : W === 'empty' ? W : 'words';
  if (n < 4) { const l = untried(mem, now.lamp); return to(t, TRY[`${now.lamp} ${l}`], WHERE[l]); }
  if (!mem.letters || W === 'end') return hears ? listen(t, to) : to(t, 'Μίλα στη γιαγιά, στην αρχή του μόλου', ['granny']);
  if (r?.over && hears) return listen(t, to);
  /* Whoever stands there already is not sent there, for the moment until the next word begins. */
  if (r?.over || !r?.ready && now.floor?.over !== 'locked') return to(t, t === 'words' ? 'Στάσου στον κύκλο «Κλειδωμένο»' : 'Γύρνα στον κύκλο «Κλειδωμένο», από όπου ξεκινάει κάθε λέξη', ['floor', 'turnstile', { state: 'locked' }]);
  if (r ? !r.free : t === 'words') return to(t, `Περπάτα πάνω στο βέλος ${r?.letter ?? W[0]}, για να γράψεις τη λέξη ${r?.word ?? W}`, ['floor', 'turnstile', { plate: [r?.at ?? 'locked', r?.letter ?? W[0]] }]);
  return to(t, W === 'own' ? 'Φτιάξε μια δική σου λέξη που να βγάζει ΝΑΙ' : r?.word ? 'Πάτα «Σβήσε τη λέξη», για να φύγουν τα γράμματα που έγραψες' : 'Πάτα «Τέλος λέξης» χωρίς να πας σε κανένα βέλος');
}

function light(mem, { area, floor: f, tells, told, help, shut, lamp, waits }, to) {
  /* Whoever ran past grandma has no coin for the bar of the pier. */
  if (shut) return pass(lamp, to);
  if (!mem.called) return to(...MAN);
  if (area !== 'light') return to('light', 'Γύρνα στον φάρο, στην άκρη του μόλου', ['floor', 'light']);
  if (f?.held) return help ? to('light', `Βάλε το βέλος a ${circle(LIGHT, help)}`, ['floor', 'light', { state: help }]) : to('light', 'Βάλε το βέλος a στον κύκλο που δείχνει πώς θα φέγγει ο φάρος όταν δυναμώσει');
  if (f && !f.missing.length) return to('light', 'Τράβα «δυνάμωσε»', ['up']);   /* also for whoever has laid it, gone away and come back */
  if (!told) return tells ? listen('light', to, tells) : waits ? to('light', 'Περίμενε τη γιαγιά: έρχεται', ['granny']) : to('light', 'Πήγαινε στο σχέδιο, μπροστά στον φάρο', ['floor', 'light']);
  return to('light', 'Πιάσε το βέλος a', ['floor', 'light', { socket: ['low', 'a'] }]);
}

/* What he does there next. While grandma acts out a question it is the line of that arrow already. */
function tolls(mem, { area, floor: f, asks, help, waits, comes, up }, to) {
  const at = (...o) => ['floor', 'tolls', ...o], tried = mem.tried ?? {};
  if (comes && area === 'tolls') return to('fani', 'Περίμενε τη Φανή: έρχεται από το λιμάνι', ['fani']);
  if (!mem.wish) return to('fani', 'Μίλα στη Φανή, στα διόδια', ['fani']);
  const s = f && area === 'tolls' ? step(f) : null;
  if (!s) return to('tolls', 'Γύρνα στα διόδια, δίπλα στη γέφυρα', ['tollBar']);
  /* He tries them. In whatever order he does it: the goal says what is left, and what the bar lets him do now */
  if (s.ready) {
    if (tried.alarm && tried.pass) return to('fani', 'Δες: η γέφυρα κατεβαίνει');
    if (up) return to(tried.alarm ? 'payLast' : 'pay', 'Πέρνα, τώρα που σηκώθηκε η μπάρα', ['tollBar']);
    return tried.alarm ? to('payLast', 'Πλήρωσε στο σπιτάκι', ['tollTray']) : to(tried.pass ? 'freeLast' : 'free', 'Πέρνα κάτω από την μπάρα, χωρίς να πληρώσεις', ['tollBar']);
  }
  if (!mem.told) return asks ? listen('tolls', to) : waits ? to('tolls', 'Περίμενε τη γιαγιά: πάει στην μπάρα', ['granny']) : to('tolls', VISIT.tolls.text, at());
  if (asks) return to('tolls', 'Δες τι κάνει η γιαγιά', ['granny']);   /* as long as she acts it out nothing answers his E, and no goal names what he will do then */
  if (f.held) return help ? to('tolls', `Βάλε το βέλος ${circle(TOLLS, help)}`, at({ state: help })) : to('tolls', 'Βάλε το βέλος στον κύκλο που δείχνει τι πρέπει να γίνει μετά');   /* which one that is, is the question on the screen */
  if (s.arrow) return to('tolls', `Πιάσε το βέλος ${s.arrow[1]}, δίπλα ${circle(TOLLS, s.arrow[0])}`, at({ socket: s.arrow }));
  if (s.start) return help ? to('start', `Βάλε το > ${circle(TOLLS, help)}`, at({ state: help })) : to('start', 'Βάλε το > στον κύκλο που δείχνει πώς είναι η μπάρα στην αρχή');
  return help ? to('finals', `Κάνε διπλό τον κύκλο «${name(TOLLS, help)}»`, at({ state: help })) : to('finals', s.finals.length > 1 ? 'Κάνε διπλό έναν κύκλο όπου έχουν πληρώσει όλοι όσοι πέρασαν' : 'Κάνε διπλό και τον άλλον κύκλο όπου έχουν πληρώσει όλοι όσοι πέρασαν');
}

/** The goal on the screen, from the one that holds in each frame. Between two of them there are moments when nobody speaks yet and nothing is asked: a line that holds for less
    than `sure` seconds never comes. Whatever has come stands for at least `least` seconds. show(goal, dt, now) → the goal to show. now: it comes at once */
export function steady({ least = 2, sure = .3 } = {}) {
  let on = null, next = null, stood = 0, same = 0;
  return {
    show(g, dt, now = false) {
      stood += dt; same = next?.text === g.text ? same + dt : 0; next = g;
      if (!on || now || g.text === on.text || same >= sure && stood >= least) { if (g.text !== on?.text) stood = 0; on = g; }
      return on;
    },
    clear() { on = next = null; }
  };
}
