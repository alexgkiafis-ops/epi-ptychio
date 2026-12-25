/* The cable car (docs/script-mountain.md, «Το τελεφερίκ»). What hangs on the rope is a word: b a weight, a a cabin. What he hangs comes in at place 1 and pushes the others one place on, and at place 3, down here,
   stands the ladder. Two machines read it and two lamps say what they found: ΙΣΟΡΡΟΠΕΙ has a stack and works, ΣΚΑΛΑ is dark. Three stations of the way as the header of index.js has them. They share the rope and
   the two drawings, so there is one deck(ctx) for all three, made by whichever comes first (ctx.things.cargo is there already then).

   the rope        E at P.shelfB hangs a weight, at P.shelfA a cabin (room.rope.hang('b')), at P.unhook the last one goes back (room.rope.off()). Both from one place, P.stand, and 8 at most (false: it is full, T.full by Μήτσος). The word is
                   room.rope.row, at once, its last letter hangs at place 1. After each: keepText(mem, 'row', row), keep(). These spots are there from mem.mitsos on, but not while the board of the ladder has its turn,
                   and not with mem.both. view, while he hangs: room.rope.frame, the lamps, the rope, the row, the three places and both drawings in one picture
   the machines    C = lay(createStacker(game, settle(CARGO, room.floors.cargo), { y, pile, … }), 'cargo'): C.feed(letter), C.unfeed(), C.put(word). D = lay(createMany(game, settle(LADDER, room.floors.stairs), …), 'stairs'):
                   D.lamps([…]), the circles where the word has led its lanterns. D lies under the dust and is still until mem.lamp. In the same frame the lamps: { balance, stairs } = rope(row, !!mem.lamp) of check.js → room.lamp('balance', …), room.lamp('stairs', …)
   what he sees    When nothing has been hung for about two seconds: Μήτσος says lines.ROPE.sees[rope(row, !!mem.lamp).row]. Not the same one twice in a row, and never while something is on its way.
                   'ready' and 'both' come at once, and are what the station waits for. talk.mitsos(), asked again: the row of what hangs there, and if nothing does T.again, or T.wait once he has said T.why

   createRope      T = lines.ROPE. He hangs first, and is told afterwards what is missing
     mitsos=1      talk.mitsos(), or he comes within 4 m of him: T.hello, with its last line the lamp and the drawing with the stack → did('mitsos', 1). Until then nothing can be hung
     even          the first time it balances, something hangs there, and no cabin stands at the ladder ('short', 'weightAtLadder'): did('even'). The goal changes
     mitsos=2      'ready': a cabin stands at the ladder, it balances, and still one lamp is dark. T.sees.ready and then T.why; with its second line one sees the dusty drawing, and then the board over the crank → did('mitsos', 2)
     help          grandma T.help[0] when he has balanced twice without a cabin at the ladder, T.help[1] the next time
     goal          GOAL.rope(mem, { far, mark }): far: he is not up there yet · mark: the shelf that is next     people   granny: P.granny.deck. mitsos: P.mitsos is the frame's

   createRule      T = lines.RULE. Which words have a cabin at the ladder, with the signs of the telegraph
     hello         at P.rule, before the first sign: T.hello, with its second line the places 1, 2, 3 under the rope
     writing       E at P.rule «Γράψε»: on room.rule he writes a, b, (a ∪ b), * with buttons and with keys, as at the telegraph (plain/wire.js, plain/wire-text.js). T.signs stands under the last two buttons. After every sign
                   keepText(mem, 'stairs', text), keep(). The last button hands it to stairs(text) of check.js → { ok, row, word }
     wrong         the word it goes wrong on is written under what he wrote, and hangs on the rope at once (room.rope.put(word)): one sees places 1, 2, 3, and what stands at the ladder. Μήτσος T.wrong[row] (one line or two), and then
                   what he had hung himself hangs there again. n = ctx.wrong('ladder'): the second time grandma after him T.help.second, from the third on T.help.third
     lamp          right: act(): the dust goes from the drawing, it comes to life. T.done (a list with who says it): with its first line Μήτσος takes down what hangs there, room.rope.off() until it is
                   empty, and grandma's have both drawings in the picture. Written at once: keepText(mem, 'row', ''), did('lamp')
     goal          GOAL.rule(mem, { there }): there: he stands at the board, or writes     people   granny: P.granny.rule     view   the board while he writes

   createBoth      T = lines.BOTH. The same rope, and both machines read it
     both          'both': lines.ROPE.sees.both, act() with both drawings and both lamps in the picture, room.rope.door(true) → did('both'), T.done
     two           the first cabin hangs: T.two, once, with a picture of the drawing of the ladder: two lanterns on it
     help          T.help, when he has balanced twice without a cabin at the ladder
     the paper     talk.eleftheria(): before mem.both false (she says what the frame has for her). After it: ctx.exam('eleftheria', JUN26_2B, { give: T.paper, after: T.written, award: 'june-2b', seat: 'free', skills: ['exam-closure-answer', 'cf-meets-regular'] }). Whoever
                   gets into the cabin without it goes on (the frame), and it stays with her
     goal          GOAL.both(mem, { mark })       people   granny: P.granny.deck. eleftheria: on her bench, the frame has it
   Getting in before the door is open is the frame's as well (BARRIERS 'cabin.…'), and so is the ride (`leave` in index.js).
   Played by tools/play/mountain/cable.mjs (what that has to export stands at the head of tools/play/mountain.mjs). */
export function createRope() { return null; }
export function createRule() { return null; }
export function createBoth() { return null; }
