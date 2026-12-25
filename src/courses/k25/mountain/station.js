/* The yard of the station (docs/script-mountain.md, «Ο σταθμός»): the wagonette stands in the only opening, and leaves only when every sack is in. A stack machine takes the sacks from the wagon, one on top of the
   other, and puts them into the wagonette. Three come down, two go in, and the word that fooled the silo does not fool this one. Then the last one, ΝΑΙ, the way out is open, and the driver gives him the
   letter for Δέσπω. A station of the way as the header of index.js has them. What it has to do, in the order of the way:

     mem.blocked   He gets to within 4 m of P.gate, or pushes against it (insist('gate')), or steps on the drawing first: PILE.gate, with ctx.views.gate as its picture. The frame has sent the driver to
                   P.driver.gate as soon as he is off the train, so both stand there
     the drawing   createStacker(game, settle(HOIST, room.floors.hoist), { y, pile: room.pile, legend, on }), laid as 'hoist': the goals name it so. He walks as he likes: walk(null, { begun }), begun as many a as
                   mem.sacks says, and with mem.fooled 'aaabb'. The first time he is on it: PILE.hello. shows: the pile while the second line is there, and with the third its three cells light up one after
                   the other (m.cell). Once per visit, and only if mem.sacks is not there yet. Until then nothing is counted: ready (below) comes after it
     mem.sacks     1, 2, 3: with every arrow a that he has walked (on.push), written down when the sack lies on the pile. b is shut until the third is down, then a is shut and b opens (m.may({ shut })). Who steps
                   on a plate that is shut hears why (on.shut): PILE.early for b, PILE.late for a. An empty pile and b: PILE.empty
                   As soon as the third is down: PILE.three
     mem.fooled    «Τέλος λέξης» is a button on the panel: panel('sacks', () => m.panel(button('end', PILE.end, …))). It calls m.end(). After aaabb it says ΟΧΙ: room.board.yard(false), PILE.found. He may go on
                   from where he stands (walk with begun)
     mem.cart      After aaabbb it says ΝΑΙ, whether he was fooled by then or not (PILE.once instead of PILE.found, and mem.fooled as well): room.board.yard(true), and inside act() the wagonette leaves,
                   room.cart.go('edge') with ctx.views.gate, and the way out is open. Then PILE.done
     mem.letter=1  the driver, beside him: PILE.letter. Whoever ran off without it gets it at the gate or from him: talk.driver()

     goal        GOAL.pile(mem, { here, ready, mark }): here: he is on the drawing · ready: he stands on the first circle and has heard PILE.hello · mark: ['hoist', { arrow: 0 }] and so on, the arrow he is to take
     people      granny: ctx.sides(…) beside the drawing while he is on it, P.granny.gate at the gate, P.granny.pile · driver: P.driver.pile while he is on the drawing, and by himself (the frame) at the gate
     view        the drawing while ctx.on(it), as its own frame has it
     wrong       ctx.wrong('pile'), and the skills it is about: game.won(['pushdown-run'], …) · look their names up in skills/contextfree.js
     load        m.put() of what the memory says, room.sacks is set by the frame already       begun, restart   the sacks that are down stay down: there is nothing to begin again before three of them are
     sounds      room.heard says what the sacks and the wagonette do. Here: 'yes' and 'no' as at the silo (plain/silo.js)
   Played by tools/play/mountain/station.mjs, its head is in tools/play/mountain.mjs. */
export function createPile() { return null; }
