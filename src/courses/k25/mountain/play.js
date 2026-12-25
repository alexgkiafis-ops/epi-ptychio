/* What happens on the Βουνό (docs/places/mountain.md), without a picture: which station has its turn, how the place stands, what is to be done now, what everybody says who has nothing of his own to say,
   and what is remembered. Plain data and arithmetic, so test/mountain.test.js reads it in Node. index.js makes it happen, lines.js says it, the stations are station.js, arch.js and cable.js.

   The way, station by station (STATIONS). turn(mem) says whose turn it is, from memory alone: so a reload, a way out in the middle and somebody who runs ahead need no case of their own.
     arrive    off the train: where one goes from here                                                                                        index.js
     pile      the wagonette stands in the only opening. Three sacks down, the word that fooled the silo, and then all of them: ΝΑΙ. The letter      station.js
     ground    Σταύρος sits on the stone, Δέσπω reads the letter, three pairs on the ground, and the S goes                                    arch.js
     crane     the same for the crane, as rules on its board: the pairs, the middle, the two pieces                                           arch.js
     crossing  over his own word, and the paper of Σταύρος                                                                                    arch.js
     rope      up the stairs. He hangs weights and cabins, and at the ladder he sees what is missing                                          cable.js
     rule      which words have a cabin at the ladder, with the signs of the telegraph                                                        cable.js
     both      he hangs until both lamps burn, and the paper of Ελευθερία                                                                     cable.js
     leave     into the cabin, and he rings. As long as nothing is open up there he falls asleep on the way                                   index.js
   No paper holds anybody (WAITS): put away, or passed by, it stays with whoever has it, and the way goes on.

     turn(mem)            the station that has its turn
     STEPS[station]       what mem gets there, piece by piece, in the order in which it happens. With the last piece the station is over. A station may write several at once, but never a later one alone
     before(station, n)   all of mem for somebody who begins with it, or who has done n pieces of it: for tests and tools          after(mem, piece)   mem with that piece as well (it only grows)
     next(mem)            the piece that comes now, as STEPS has it: for a station that nobody has built yet, and for tools
     stands(mem)          how the place stands, for index.js to put it there at once: { cart, sacks: { wagon, pile, cart }, bridge, open, hold, ground, row, lamps }, in the words of room.js
     lamps(row, works)    { balance, stairs }: the two lamps for what hangs on the rope. works: the machine for the ladder does
     lit(mem)             what this region lights in game.shared.lit: bridge as soon as it stands, cable as soon as both lamps have burned
     GOAL[station](mem, now) → { text, want, why, at, hint }     what to do now, in the words of lines.js. A station gives it what it knows in `now` (see there) and hands it on as its goal()
                          hint: what grandma says to it when he asks her: so a station needs a talk.granny() only for something else
                          at: where the arrow of the goal stands: null · somebody: 'despo' · a point of room.points: 'gate', 'granny.rule' · a machine that was laid: ['pile', { arrow: 0 }], with
                          what its where() takes, or its middle without it · a point { x, y, z } of the world
     says(who, mem)       what he says when nobody has anything of his own to say: never nothing
     HOIST CARGO LADDER   the three machines on the ground: createStacker(game, settle(HOIST, room.floors.hoist), …), CARGO at room.floors.cargo, and LADDER for createMany() at room.floors.stairs.
                          The land says where their circles lie, from west to east
     board(step, text)    the board of the crane at the beginning of a step, as slab.set() takes it: { lines, letters }. text: what stands on it by then (mem.rules.text, a rule in every line). What he has
                          written before stays, in his order. In the middle S → ε may be written anew, and for the two pieces every S has become an X (slab.rename shows it)
     RIGHT[step]          that board as it should be in the end       WORD[step]   what the crane builds with it
     keepText(mem, key, text)   something the player has made as one text with a rising number       steady()   a goal line that can be read: both as in coast/play.js */
import { GOALS as G, IDLE, PEOPLE, PILE } from './lines.js';
export { keepText, steady } from '../coast/play.js';

/* ---------- What is remembered ----------
   met      they have said where they are                             blocked   he has stood before the wagonette, and heard what it waits for
   sacks    0 to 3 that have come down onto the pile                  fooled    he has tried aaabb, and the machine said ΟΧΙ               cart   ΝΑΙ: the wagonette has gone to the ravine
   letter   1 he has it from the driver · 2 Δέσπω has read it         ground    0 to 3 pairs that lie on the ground · 4 and the S is gone
   rules    { n, text } the board of the crane                        tries     how often he has pulled its lever                          step   0 to 3: the pairs, the middle, the pieces are right
   crossed  he has walked over his own word
   mitsos   1 he has said what hangs on the rope · 2 and why it does not start                 row   { n, text } what hangs there, the first letter the farthest away
   ladder   he has stood at the ladder, and there was no cabin, or it did not start            stairs   { n, text } his expression          lamp   its machine works
   both     both lamps burn
   sheets   { stavros, eleftheria } written     drafts { … } of a paper that was put away      over { stavros, eleftheria } he has gone on without it
   gone     he has left with the cabin          fails { 'crane pairs': 2 } how often he was wrong there       at { n, text } the last station       shown { stack: true } a book that grandma has seen
   game.shared.lit: see lit() */

/* ---------- The machines on the ground, and the board of the crane ---------- */
const stackMachine = (id, down, up, names, finals) => ({ id, face: Math.PI, alphabet: ['a', 'b'], stack: [down], start: 'q_0', finals, states: names.map((name, i) => ({ id: `q_${i}`, name, loop: 180 })), moves: [['q_0', down, '', 'q_0', down], ['q_0', up, down, 'q_1', ''], ['q_1', up, down, 'q_1', '']] });
export const HOIST = stackMachine('hoist', 'a', 'b', PILE.circles, ['q_1']), CARGO = stackMachine('cargo', 'b', 'a', ['q_0', 'q_1'], ['q_0', 'q_1']);
/** (a ∪ b)*a(a ∪ b)(a ∪ b), with a lantern for every way. */
export const LADDER = { id: 'ladder', face: Math.PI, alphabet: ['a', 'b'], start: 'q0', finals: ['q3'], states: [0, 1, 2, 3].map(i => ({ id: `q${i}`, name: `q_${i}`, loop: 180 })), moves: [['q0', 'a', 'q0'], ['q0', 'b', 'q0'], ['q0', 'a', 'q1'], ['q1', 'a', 'q2'], ['q1', 'b', 'q2'], ['q2', 'a', 'q3'], ['q2', 'b', 'q3']] };
export function settle(machine, { discs, face = machine.face, ...floor }) {
  const at = [...discs].sort((a, b) => a[0] - b[0]);
  return { ...machine, face, ...floor.post && { post: floor.post }, states: machine.states.map((s, i) => ({ ...s, x: at[i][0], y: at[i][1] })) };
}
export const RIGHT = ['S → aSb\nS → ε', 'S → aSb\nS → D\nD → dD\nD → ε', 'S → XY\nX → aXb\nX → D\nD → dD\nD → ε\nY → bYc\nY → ε'], WORD = ['aaabbb', 'aaadddbbb', 'aaadddbbbbbcc'];
const SIGNS = [['a', 'b', 'S', 'ε'], ['a', 'b', 'd', 'S', 'D', 'ε'], ['a', 'b', 'c', 'S', 'X', 'Y', 'ε']];
export function board(step, text = RIGHT[step - 1] ?? '') {
  const line = (left, body = null, open = true) => ({ left, body, open }), written = text.split('\n').filter(Boolean).map(r => r.split(' → ')).map(([left, body]) => line(left, body === 'ε' ? [] : [...body], false)), X = sign => sign === 'S' ? 'X' : sign;
  const lines = [() => [line('S'), line('S')], () => [...written.map(l => l.body.length ? l : { ...l, open: true }), line('D'), line('D')], () => [line('S'), ...written.map(l => ({ ...l, left: X(l.left), body: l.body.map(X) })), line('Y'), line('Y')]][step]();
  return { lines, letters: SIGNS[step] };
}

/* ---------- Whose turn it is ---------- */
export const STATIONS = ['arrive', 'pile', 'ground', 'crane', 'crossing', 'rope', 'rule', 'both', 'leave'];
/** The two who have a paper: from when on, and at which station. */
export const WAITS = { stavros: { after: 'crossed', station: 'crossing' }, eleftheria: { after: 'both', station: 'both' } };
export function turn(mem) {
  const paper = who => mem[WAITS[who].after] && (mem.sheets?.[who] || mem.over?.[who]);
  return !mem.met ? 'arrive' : !mem.letter ? 'pile' : (mem.ground ?? 0) < 4 ? 'ground' : (mem.step ?? 0) < 3 ? 'crane' : !paper('stavros') ? 'crossing' : (mem.mitsos ?? 0) < 2 ? 'rope' : !mem.lamp ? 'rule' : !paper('eleftheria') ? 'both' : 'leave';
}
export const STEPS = {
  arrive: [{ met: true }], pile: [{ blocked: true }, { sacks: 1 }, { sacks: 2 }, { sacks: 3 }, { fooled: true }, { cart: true }, { letter: 1 }],
  ground: [{ letter: 2 }, { ground: 1 }, { ground: 2 }, { ground: 3 }, { ground: 4 }], crane: RIGHT.map((text, i) => ({ rules: { n: i + 1, text }, step: i + 1 })), crossing: [{ crossed: true }, { sheets: { stavros: true } }],
  rope: [{ mitsos: 1 }, { row: { n: 1, text: 'bbaa' } }, { ladder: true }, { mitsos: 2 }], rule: [{ stairs: { n: 1, text: '(a ∪ b)*a(a ∪ b)(a ∪ b)' } }, { lamp: true }], both: [{ row: { n: 2, text: 'bbbaaa' } }, { both: true }, { sheets: { eleftheria: true } }], leave: [{ gone: true }]
};
export function after(mem, piece) {
  const out = structuredClone(mem);
  for (const [k, v] of Object.entries(piece)) out[k] = v?.text !== undefined ? { ...v, n: (out[k]?.n ?? 0) + 1 } : v && typeof v === 'object' ? { ...out[k], ...v } : v;
  return out;
}
export function before(station, n = 0) {
  const i = STATIONS.indexOf(station);
  return [...STATIONS.slice(0, i).flatMap(s => STEPS[s]), ...STEPS[station].slice(0, n)].reduce(after, {});
}
const holds = (mem, piece) => Object.entries(piece).every(([k, v]) => typeof v === 'number' ? (mem[k] ?? 0) >= v : v.text !== undefined ? (mem[k]?.n ?? 0) >= v.n : typeof v === 'object' ? Object.keys(v).every(who => mem[k]?.[who]) : !!mem[k]);
export const next = mem => STEPS[turn(mem)].find(piece => !holds(mem, piece)) ?? null;

/* ---------- How the place stands ---------- */
/** What is built of the bridge after each step of the board. A capital hangs where stones are missing (room.bridge.put). */
export const BUILT = ['aaSbb', ...WORD];
export function lamps(row, works) { const [, b, a] = /^(b*)(a*)$/.exec(row) ?? [null, '', 'x']; return { balance: b.length === a.length, stairs: !!works && row.at(-3) === 'a' }; }
export function stands(mem) {
  const { sacks = 0, step = 0, ground = 0, letter = 0 } = mem, row = mem.row?.text ?? '';
  return {
    cart: step > 2 ? 'over' : mem.cart ? 'edge' : 'gate', sacks: { wagon: 3 - sacks, pile: mem.cart ? 0 : sacks, cart: mem.cart ? 7 : 4 },
    bridge: BUILT[step], open: step > 2, hold: !step, ground: letter > 1 ? Math.min(3, ground) : null, closed: ground > 3, row, lamps: lamps(row, mem.lamp)
  };
}
export const lit = mem => ({ ...(mem.step ?? 0) > 2 && { bridge: true }, ...mem.both && { cable: true } });

/* ---------- What to do now ---------- */
const at = (g, where, hint) => ({ ...g, at: where ?? null, hint });
/** What each station tells in `now`. mark, in all of them: where the arrow of the goal stands, if the station knows it better (as `at` above)
      arrive   —
      pile     here     he is on the drawing        ready    he stands on the first circle
      ground   far      he is still on his way to the ravine        carries   he has a stone a on his head
      crane    asks     'rule' 'end' in the first two steps, 'whole' 'rule' 'end' in the third: the line of the board that is empty or wrong, or null: then the lever is next
               writes   he is at the board          builds   the crane works
      crossing over     he is on the bridge
      rope     far      he is not up there yet       balance  what hangs there balances, and something hangs there
      rule     writes   he is at the board
      both     —
      leave    sits     he sits in the cabin */
export const GOAL = {
  arrive: () => at(G.pile.out, 'gate', IDLE.out),
  pile(mem, { here, ready, mark } = {}) {
    if (!mem.blocked) return at(G.pile.out, mark ?? 'gate', IDLE.out);
    if (mem.cart) return at(G.pile.letter, mark ?? 'driver', IDLE.letter);
    if (!here) return at(G.pile.plan, mark ?? 'drawing', IDLE.plan);
    if (!mem.sacks && !ready) return at(G.pile.down(1), mark ?? 'drawing', IDLE.down);
    return (mem.sacks ?? 0) < 3 ? at(G.pile.down((mem.sacks ?? 0) + 1), mark ?? 'drawing', IDLE.down) : !mem.fooled ? at(G.pile.fool, mark ?? 'drawing', IDLE.load) : at(G.pile.rest, mark ?? 'drawing', IDLE.load);
  },
  ground(mem, { far, carries, mark } = {}) {
    if ((mem.letter ?? 0) < 2) return far ? at(G.ground.go, mark ?? 'despo', IDLE.toBridge) : at(G.ground.give, mark ?? 'despo', IDLE.toBridge);
    const n = mem.ground ?? 0;
    return n > 2 ? at(G.ground.close, mark ?? 'signS', IDLE.close) : carries ? at(G.ground.lay(n + 1), mark ?? 'layA', IDLE.lay) : at(G.ground.take(n + 1), mark ?? 'heapA', IDLE.lay);
  },
  crane(mem, { asks = null, builds, mark } = {}) {
    const step = ['pairs', 'middle', 'pieces'][mem.step ?? 0] ?? 'pieces', g = G.crane[step];
    if (builds) return at(G.crane.builds, null, IDLE.builds);
    return asks ? at(g[asks], mark ?? 'board', IDLE[step][asks]) : at(g.lever, mark ?? 'lever', IDLE.lever);
  },
  crossing: (mem, { over, mark } = {}) => mem.crossed ? at(G.crossing.paper, 'stavros', IDLE.stavros) : at(G.crossing.cross, mark ?? (over ? 'far' : 'pier'), IDLE.cross),
  rope(mem, { far, balance, mark } = {}) {
    if (!mem.mitsos) return far ? at(G.rope.up, mark ?? 'mitsos', IDLE.up) : at(G.rope.talk, 'mitsos', IDLE.mitsos);
    return balance ? at(G.rope.ladder, mark ?? 'ladder', IDLE.ladder) : at(G.rope.hang, mark ?? 'shelfB', IDLE.hang);
  },
  rule: (mem, { writes, mark } = {}) => at(G.rule.write, writes ? null : mark ?? 'rule', IDLE.rule),
  both: (mem, { mark } = {}) => mem.both ? at(G.both.paper, 'eleftheria', IDLE.eleftheria) : at(G.both.hang, mark ?? 'shelfB', IDLE.both),
  leave: (mem, { sits } = {}) => sits ? at(G.leave.ring, null, IDLE.leave) : at(G.leave.board, 'ladder', IDLE.leave)
};

/* ---------- Whoever can be seen has an answer ---------- */
const crane = mem => (mem.step ?? 0) > 2;
const SAYS = {
  driver: mem => PEOPLE.driver[!mem.blocked ? 0 : !mem.cart ? 1 : 2], despo: mem => PEOPLE.despo[(mem.letter ?? 0) < 2 ? 0 : (mem.ground ?? 0) < 4 ? 1 : !crane(mem) ? 2 : 3],
  stavros: mem => PEOPLE.stavros[!mem.step ? 0 : !crane(mem) ? 1 : !mem.sheets?.stavros ? 2 : 3], mitsos: mem => PEOPLE.mitsos[!mem.mitsos ? 0 : mem.mitsos < 2 ? 1 : !mem.lamp ? 2 : !mem.both ? 3 : 4],
  eleftheria: mem => PEOPLE.eleftheria[!mem.both ? 0 : !mem.sheets?.eleftheria ? 1 : 2],
  hammer: mem => PEOPLE.hammer[+crane(mem)], barrow: () => PEOPLE.barrow[0], carrier: () => PEOPLE.carrier[0], donkey: () => PEOPLE.donkey[0], cauldron: () => PEOPLE.cauldron[0], rope: mem => PEOPLE.rope[+crane(mem)]
};
export const FOLK = ['hammer', 'barrow', 'carrier', 'donkey', 'cauldron', 'rope'];
export const says = (who, mem) => SAYS[who]?.(mem) ?? null;
