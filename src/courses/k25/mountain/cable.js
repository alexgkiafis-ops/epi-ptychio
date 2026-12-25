/* The cable car (docs/script-mountain.md, «Το τελεφερίκ»). What hangs on the rope is a word: b a weight, a a cabin. What he hangs comes in at place 1 and pushes the others one place on, and at place 3, down here,
   stands the ladder. Two machines read it, and two lamps say what they found: ΙΣΟΡΡΟΠΕΙ has a stack and works, ΣΚΑΛΑ is dark. Three stations of the way as the header of index.js has them. They share the rope and
   the two drawings, so make those once, for all three (a function deck(ctx) with what it made in a WeakMap by ctx).

   the rope        room.rope.row is the word, its last letter hangs at place 1. E at P.shelfB hangs a weight, at P.shelfA a cabin (await room.rope.hang('b')), at P.unhook the last one goes back (off()). At most what
                   the rope holds. After each: keepText(mem, 'row', row), and both machines do one step: createStacker(game, settle(CARGO, room.floors.cargo), …).feed(letter), unfeed(), and the lanterns of
                   createMany(game, settle(LADDER, room.floors.stairs), …).lamps([…]) where the word has led them. Then the lamps: lamps(row, mem.lamp) of play.js → room.lamp(name, on). In the same frame, all of it
   what he sees    Whoever stands still for a moment after hanging hears what Μήτσος sees: rope(row) of check.js → ROPE.sees[row], each once in a while, never in the way of the next E

   createRope     he hangs first, and is told afterwards what is missing
     mem.mitsos=1  talk.mitsos(), or he gets to within 4 m of him: ROPE.hello, about what hangs there and that one lamp is dark. No machine is explained yet
     hanging       until something hangs there and it balances: ROPE.balance. Then the goal is the ladder
     mem.ladder    he is at the ladder (P.ladder), or presses E there (board()): at place 3 hangs a weight, or nothing: ROPE.none, ROPE.weight, said by the pigeon. It does not balance: ROPE.falls, Μήτσος does not let him in. A cabin
                   hangs there: await sit(), await ring(), nothing moves: ROPE.dark, await rise()
     mem.mitsos=2  Μήτσος at once, beside the ladder: ROPE.why: the third place from the end, and the machine that is stuck
     goal          GOAL.rope(mem, { far, balance, mark }): far: he is not up there · balance: it balances and something hangs there · mark: the shelf that is next
     people        mitsos: P.mitsos, and to the ladder for ROPE.why · granny: P.granny.deck

   createRule     which words have a cabin at the ladder, with the signs of the telegraph
     writing       E at P.rule: the board room.rule, on which he writes a, b, (a ∪ b) and * with buttons and with their keys, as at the telegraph of the plain (plain/wire.js, wire-text.js). mem.stairs = keepText, after every
                   sign. RULE.hello before the first one. Under it a small rope shows words that come out
     sending       the last button: stairs(expression) of check.js. Wrong: the word it goes wrong on hangs under the board, and Μήτσος says RULE.wrong[row] (row 'other' takes the word). wrong('rule'): the second
                   time grandma as well, RULE.help[0], the third RULE.help[1]
     mem.lamp      right: act(): the wire to the Tower falls, the drawing of the ladder machine is dusted off (room.floors.stairs), and what hangs there now lights its lamp, or not. RULE.done
     goal          GOAL.rule(mem, { writes })       people   mitsos beside the board · granny: P.granny.rule       view   the board while he writes

   createBoth     until both lamps burn
     hanging       as above, from what hangs there. BOTH.hello. Who does not find it hears BOTH.help after a while, or when he asks (the hint of the goal)
     mem.both      both lamps: act() with both drawings in the picture: BOTH.done. room.rope.door(true)
     the paper     talk.eleftheria(): exam('eleftheria', JUN26_2B, { give: BOTH.paper, after: BOTH.written, award: 'june-2b', seat: 'free', skills }). Whoever gets into the cabin without it goes on (the frame)
     goal          GOAL.both(mem, { mark })       people   granny: P.granny.deck       eleftheria: on her bench (the frame has it)
   Getting in, ringing and leaving for good is the frame's (`leave` in index.js).
   Played by tools/play/mountain/cable.mjs, its head is in tools/play/mountain.mjs. */
export function createRope() { return null; }
export function createRule() { return null; }
export function createBoth() { return null; }
