/* What happens in the Κάμπος (docs/places/plain.md), without a picture: which station has its turn, where the train stands, what is to be done now, and what is remembered.
   Plain data and arithmetic, so test/plain.test.js reads it in Node. index.js makes it happen, lines.js says it, the stations are signal.js, wire.js, hour.js, switch.js and silo.js.

   The way, station by station (STATIONS). turn(mem) says whose turn it is, from memory alone: so a reload, a way out in the middle and somebody who runs ahead need no case of their own.
     road     over the bridge to the platform: Lena asks him to mend the signal                                                                             index.js
     entry    he answers for the signal, for five small trains, then he finds its circles himself, and the real train comes in                             signal.js
     wire     the other arm stays red: the question on the tape of the telegraph, the four lines with the boards, b*a*, and the paper of Lena while they unload                      wire.js
     hour     he brings a plate from Ρολογάδες and hangs it over the departure time                                                                         hour.js
     exit     he sits down in the train and blows the whistle, it backs out, red. The same drawing turned round                                             signal.js
     switch   with the train to where the lines part, two drawings side by side, and the train rolls on to the stop                                         switch.js
     silo     the word that fools the counter, a circle more, and once more; the round of the lantern, the letter, and the pebbles                          silo.js
     leave    on to the Mountain, or, as long as nothing is open there, asleep in the train that goes there                                                 index.js
   Two have a paper of the exam for him (PAPERS), and keep it until he writes it. Only that of Lena is on the way, and not for long: when they have unloaded (UNLOAD) the train goes without it.
   Marina says that she has one, and the way goes on. The one that Tasos leaves in the empty box is for whoever wants it as well: no goal speaks of either.

     turn(mem)            the station that has its turn          standing(mem)   where the train is now: a name of room.train.put()          berth(mem)   the same, 0 to 4, for the far country
     DONE[station]        what mem holds as soon as that station is over        before(station)   all of mem for somebody who begins with it: for tests and tools
     GOAL[station](mem, now) → { text, want, why, at }     what to do now, in the words of lines.js. A station gives it what it knows in `now` (see there) and hands it on as its goal()
                          at: where the arrow of the goal stands: null · somebody: 'lena' · a point of room.points: 'telegraph', 'granny.wire' · a machine that was laid: ['entry', { socket: […] }], with
                          what its where() takes, or its middle without it · a point { x, y, z } of the world
     TRAINS  lets(word)   the five small trains for which he is the signal himself, in their order, and whether the station lets this one in
     ASKED                the four arrows of the entry in the order in which they are asked           entry(built)   what is still to be done there
     RIGHT                entry exit silo mountain: each of the drawings as it should be, for src/theory/automata.js          WHOLE   entry, exit: the two of the signal as text
     keepText(mem, key, text)   a machine of the player as one text with a rising number       steady()   a goal line that can be read: both as in coast/play.js */
import { IN, MOUNTAIN, OUT, SILO, TURNS } from '../land/floor-plain.js';
import { CIRCLES, ENTRY, GOALS as G } from './lines.js';
export { keepText, steady } from '../coast/play.js';

/* ---------- What is remembered ----------
   met      grandma has said at the bridge where they go, or he has run ahead        seen     he has seen for himself that the train stands outside the station: before that nobody speaks of it
   stuck    the driver or the signal has told him that it is red
   lena     1 she has asked him to mend the signal · 2 she has read him the question on the tape, and he has said whether he knows the signs
   judged   0 to 5: for so many of the small trains he has given the right answer. Whoever had an arrow there before they came has 5
   entry    { n, text } the drawing of the entry                         entered  the train stands at the platform
   signs    ['ba', 'a ∪ b', 'a*', '(ba)*'] those he has tried in the yard         star     'round' or 'straight': so he has gone along a*, and it counts when he has done both         known    he knows the signs, he says
   board    { n, text } what he has written at the telegraph             lastTry   the last expression marked       tries    how many different attempts in succession          sent     the Mountain knows, and is green
   along    grandma has spoken at the crossing    hung    the new time is up. game.shared.plate: absent before the driver speaks, then 1, 2 in his wings, 3 on the board
   game.shared.whistle    Lena has given it to him, here or in a game saved before one could see it (red)
   red      he sat down in the train, it backed out, and the signal turned red
   copied   the first drawing lies there a second time                   exit     { n, text } the drawing of the exit      out      the signal lets it out
   atSwitch the train has come to where the lines part                   mountain { n, text } the double circles there     lamp     the light for the Mountain burns
   atStop   the train stands at the stop, and he has got there           tasos    1 he has told what is wrong · 2 he has asked for the letter
   fooled   how often a word has fooled the counter, 0 to 2              upto     how far it counts: 2 at first, 3, 4       loaded   the sacks are in the wagon
   round    he has sent the lantern round           letter   the letter for the Mountain is written
   sheets   { lena, marina, tasos } written      papers { … } what he has drawn on the sheet of Lena (src/ui/exam.js)      drafts { … } of a paper that was put away
   unloaded the train waits no longer for him and the paper of Lena
   gone     he has left with the train           fails { 'entry clear a': 2 } how often he was wrong there          at { n, text } the last station          shown { book: true } grandma has seen it
   game.shared.lit: train as soon as it has left the station, mills after the pebbles, stands: berth(mem), where the train stands */

export const STATIONS = ['road', 'entry', 'wire', 'hour', 'exit', 'switch', 'silo', 'leave'];
export const turn = mem => !mem.lena ? 'road' : !mem.entered ? 'entry' : !mem.sent || !mem.sheets?.lena && !mem.unloaded ? 'wire' : !mem.hung && !mem.red ? 'hour' : !mem.out ? 'exit' : !mem.lamp ? 'switch' : !mem.loaded ? 'silo' : 'leave';
/** The two who have a paper: from when on, and the station that hands it out. UNLOAD: so many seconds beside Lena, and they have unloaded. */
export const PAPERS = { lena: { after: 'sent', station: 'wire' }, marina: { after: 'out', station: 'exit' } }, UNLOAD = 60;
export const standing = mem => !mem.entered ? 'wait' : !mem.red ? 'platform' : !mem.atSwitch ? 'red' : !mem.lamp ? 'switch' : 'stop';
/** The same as a number, 0 to 4, as the far country wants it (STANDS of land/country.js): index.js writes it into game.shared.lit.stands, and whoever looks over from Ρολογάδες or the village sees the train where it is. */
const BERTHS = ['wait', 'platform', 'red', 'switch', 'stop'];
export const berth = mem => BERTHS.indexOf(standing(mem));
export const DONE = {
  road: { met: true, seen: true, lena: 1 }, entry: { judged: 5, entered: true }, wire: { lena: 2, signs: ['ba', 'a ∪ b', 'a*', '(ba)*'], board: { n: 1, text: 'b*a*' }, tries: 1, sent: true, sheets: { lena: true } },
  hour: { hung: true }, exit: { red: true, copied: true, out: true, sheets: { marina: true } }, switch: { atSwitch: true, lamp: true }, silo: { atStop: true, tasos: 2, fooled: 2, upto: 3, round: true, letter: true, loaded: true }, leave: { gone: true }
};
export function before(station) {
  const mem = {};
  for (const id of STATIONS.slice(0, STATIONS.indexOf(station))) Object.assign(mem, structuredClone(DONE[id]), { sheets: { ...mem.sheets, ...DONE[id].sheets } });
  return mem;
}

/* ---------- The three drawings ---------- */
/** What he decides himself before the signal does. The first is the train that waits. The third has no wagon, and the fourth no passengers: in front and behind does not mean that both have to be there. In the fourth and in the
    fifth, which go by wagon by wagon, he has to remember whether there were goods. */
export const TRAINS = ['bba', 'ab', '', 'aa', 'bab'], lets = word => [...word].reduce(goes, IN.start) !== 'mess';
export const ASKED = [['clear', 'b'], ['clear', 'a'], ['cargo', 'a'], ['cargo', 'b']];
const bare = m => ({ alphabet: m.alphabet, states: m.states.map(q => q.id), start: m.start, finals: m.finals, moves: m.moves });
/** Each of the drawings as it should be, in names (land/floor-plain.js). At the exit `fresh` is the circle that comes up, and mess has gone. */
export const RIGHT = { entry: IN, exit: OUT, silo: bare(SILO), mountain: bare(MOUNTAIN) };
/** The two of the signal as text, whole, for whoever is past them without one of his own: as load() of land/discs.js and land/many.js read them. */
export const WHOLE = {
  entry: JSON.stringify({ up: ['p1', 'p2'], moves: [['p0', 'a', 'p1'], ['p0', 'b', 'p0'], ['p1', 'a', 'p1'], ['p1', 'b', 'p2'], ['p2', 'a', 'p2'], ['p2', 'b', 'p2']], finals: ['p0', 'p1'], names: { p1: CIRCLES.cargo, p2: CIRCLES.mess } }),
  exit: JSON.stringify({ turned: TURNS, away: ['mess'], begun: true, laid: ['clear', 'cargo'], finals: ['clear'] })
};
/** `clear` is there from the beginning. Any other circle has its name from the arrow that led to it first: goods, or passengers behind goods */
export const calls = (from, letter) => letter === 'a' ? 'cargo' : from === 'clear' ? 'clear' : 'mess';
export function goes(from, letter) { return IN.moves.find(([p, l]) => p === from && l === letter)[2]; }
/** What is asked at the entry now, from what lies there in names: { missing: [[from, letter]…], finals: [names] } → { arrow } { finals: how many are double } { ready: true } */
export function entry({ missing = [], finals = [] }) {
  const arrow = ASKED.find(([p, l]) => missing.some(([q, k]) => q === p && k === l));
  return arrow ? { arrow } : finals.length < 2 ? { finals: finals.length } : { ready: true };
}

/* ---------- What to do now ---------- */
const at = (g, where = null) => ({ ...g, at: where });
/** What each station tells in `now`:
      entry    touch  he has a phone       here   he is at the drawing        small   0: he has to go to the lever · 1 to 5: he answers for that small train · null: no more of them        told   he has stood on the first circle and heard what is missing        held   he has an arrow in his beak        to   she has told him where it goes: a name, 'fresh' for an
               empty place, or null       asks   [from, letter] the arrow that is asked for, in names, or null      doubles   how many circles are double       mark   where the arrow of the goal stands: the socket, or that place
      wire     platform   he is there, or beside Lena       writes   he sits at the telegraph       lost   twice wrong, and he has never gone round a star       line   null · 'begin' · 'walk' · 'round' · 'straight': he is at one
               of the four small lines, before it, on it, or he has passed its star by · 'straight': he has gone round and has still to go past it       mark
      hour     plate   as above       crossed    he has gone over the rails
      exit     sits   he is on the bench       here       step   'turn' 'away' 'begin' 'start' 'single': what he does on the drawing now       turned  0 1 2       started  0 1 2 arrows ε laid        mark
      switch   sits   here   doubles   mark
      silo     far    he is still on his way         here   he is on the drawing          ramp   he stands with Tasos at the ramp          pebble   { put: 1 } { take: 1 }: it is the turn of this one       mark
      leave    sits */
export const GOAL = {
  road: (mem = {}) => mem.stuck ? at(G.road.red, 'lena') : mem.seen ? at(G.road.ask, 'lena') : at(G.road.go, 'arrival'),   /* over the platform, and over nobody */
  entry(mem, { touch, here, small = null, told, held, to = null, asks, doubles = 0, mark = null } = {}) {
    if (!here) return at(G.entry.go, ['entry']);
    if (small !== null) return small ? at(G.entry.judge(small)) : at(G.entry.lever, 'lever');
    if (!told) return at(G.entry.stand, mark);
    if (asks) return held ? at(G.entry.lay(ENTRY.arrows[asks.join(' ')].asks, to), mark) : at(touch && asks === ASKED[0] ? G.entry.tap : G.entry.take(asks[1], CIRCLES[asks[0]]), mark);
    return at(G.entry.finals[Math.min(1, doubles)], mark);
  },
  wire(mem, { platform, writes, lost, fifth, line = null, mark = null } = {}) {
    if (mem.sent) return at(platform ? G.wire.paper : G.wire.back, 'lena');
    if ((mem.lena ?? 0) < 2) return at(G.wire.go, 'telegraph');
    if (writes || !line && mem.lastTry?.text || (mem.known || (mem.signs?.length ?? 0) > 3) && !lost) return at(mem.lastTry?.text ? G.wire.fix : G.wire.write, mem.lastTry?.text ? fifth : writes ? null : 'telegraph');
    return at(line ? G.wire[line] : mem.signs?.includes('a*') ? G.wire.try(4 - mem.signs.length) : G.wire.star, mark);
  },
  hour: (mem, { plate, crossed } = {}) => plate === 2 ? at(G.hour.hang, 'board') : at(G.hour.go, crossed ? 'townBridge' : 'crossing'),
  exit(mem, { sits, here, step = 'turn', turned = 0, started = 0, mark = null } = {}) {
    if (!mem.red) return sits ? at(G.exit.blow) : at(G.exit.board, 'train');
    if (sits || !here) return at(sits ? G.exit.go : G.exit.there, ['exit']);
    if (!mem.copied) return at(G.exit.copy, mark);
    return at({ turn: G.exit.turn[turned], start: G.exit.start[started] }[step] ?? G.exit[step], mark);
  },
  switch(mem, { sits, here, doubles = 0, mark = null } = {}) {
    if (!mem.atSwitch) return sits ? at(G.switch.blow) : at(G.switch.board, 'train');
    return sits || !here ? at(sits ? G.switch.go : G.switch.there, ['mountain']) : at(G.switch.finals[Math.min(1, doubles)], mark);
  },
  silo(mem, { far, here, ramp, pebble, mark = null } = {}) {
    if (pebble) return at(pebble.put ? G.silo.put(pebble.put) : G.silo.take(pebble.take), mark);
    if (!mem.tasos) return far || !mem.atStop ? at(G.silo.go, 'tasos.ramp') : at(G.silo.talk, 'tasos');
    if ((mem.fooled ?? 0) > 1) return (mem.tasos ?? 0) > 1 || ramp ? at(G.silo.letter, 'tasos') : at(G.silo.ramp, 'tasos');
    if (!here) return at(G.silo.floor, ['counter']);
    return !mem.fooled ? at(G.silo.fool, mark) : (mem.upto ?? 2) < 3 ? at(G.silo.grow, mark) : at(G.silo.again, mark);
  },
  leave: (mem, { sits } = {}) => sits ? at(G.leave.blow) : at(G.leave.board, 'train')
};
