/* The yard of the station (docs/script-mountain.md, «Ο σταθμός»): the wagonette stands in the only opening and leaves only when the three sacks that are still on the train are in it. A stack machine takes them
   from the train, one on top of the other, and puts them into the wagonette. Two go in, and the word that fooled the silo does not fool this one. Then the last one: ΝΑΙ, the way out is open, and the driver
   gives him the letter for Δέσπω. A station of the way as the header of index.js has them. T = lines.PILE. In the order of the way:

     blocked       He comes within 4 m of P.gate, or pushes against the wagonette (insist('gate')), or steps on the drawing first (then he is told there: T.here, by the driver, who comes, shows: views.gate): T.gate, and
                   with its last line the camera shows the drawing → did('blocked'). The driver walks to P.driver.gate by himself (the frame), and from then on he stands at P.driver.pile
     the drawing   M = lay(createStacker(game, settle(HOIST, room.floors.hoist), { y, pile: room.pile, legend, on }), 'hoist'): the goals know it by that name. Post: none, the board of the yard says it
                   (room.board.yard). M.walk(null, { begun }): begun is as many a as mem.sacks says, then 'aaabb' if mem.fooled. T.sign is written on the ground before it, T.asks stands on the board already
                   The first time he stands on it: T.hello. With the second line one sees the pile. Only as long as mem.sacks is 0
     sacks         on.push: the sack comes off the train by that very call (yard.js), so never call room.sacks.down() as well. When he has arrived (on.step): did('sacks', n), and after the first one T.first (with its first line the cells of the arrow a light up one after the other: M.cell), after
                   the third T.three. Until then the arrow b is shut (M.may({ shut })), afterwards the arrow a. on.shut says why: T.wrong.early for b, T.wrong.fourth for a. on.wrong: T.wrong.emptyPile, and an a from the
                   second circle T.wrong.back
     the end       From the third sack on the panel has a button T.end beside M.panel(): it calls M.end() → on.end({ yes, stack, … }). After the first b: T.loaded, once
                   ΟΧΙ, nothing loaded: T.wrong.none · ΟΧΙ with one or two loaded: room.board.yard(false), T.found → did('fooled'), and he goes on from where he stands
                   ΝΑΙ: room.board.yard(true). Whoever was never told ΟΧΙ hears T.wrong.allAtOnce first (and mem.fooled is set with it). act(null, …, views.gate): await room.cart.go('edge') → did('cart'), and T.done
     the letter    With mem.cart he has it. As soon as he steps off the drawing the driver, who stands beside the way out, says T.letter: once, and only on the visit in which the wagonette left

     goal          GOAL.pile(mem, { here, mark }): here: he is on the drawing. mark: ['hoist', { arrow: 0 }], ['hoist', { arrow: 1 }] …: the one that is next
     people        granny: ctx.sides(…) beside the drawing while he is on it, else P.granny.gate until mem.blocked. The driver is the frame's
     view          () => ctx.on(M) ? M : null
     exercises     game.won(['run-stack-machine'], { spot: 'pile', hard }) at ΝΑΙ, game.lost(['run-stack-machine'], { spot: 'pile' }) with ctx.wrong('pile …')
     load          M.put or walk with what the memory says. The sacks themselves the frame has put there (stands()). begun(), restart(): as long as mem.fooled and not all are in: back to the third sack
     sounds        room.heard brings those of sacks and wagonette. Here: 'yes', 'no' as at the silo (plain/silo.js), and the letters by themselves (the machine)
   Without a picture: test/mountain.test.js has the machine and the goals. Played by tools/play/mountain/station.mjs (what that has to export stands at the head of tools/play/mountain.mjs). */
export function createPile() { return null; }
