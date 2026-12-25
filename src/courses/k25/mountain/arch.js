/* The bridge (docs/script-mountain.md, «Το γεφύρι»): it is built from both banks towards the middle, and where stones are still missing hangs a board, S. Three stations of the way as the header of index.js has them.

   createGround   the letter for Δέσπω, and three pairs laid on the ground
     hello         He gets to within 9 m of P.despo.ravine: GROUND.hello. Σταύρος calls from his stone, which the crane holds in the air: shows a picture of him, and one of the opening
     mem.letter=2  talk.despo(), and the goal says so: she reads it, GROUND.letter. shows: the two pairs that stand, while grandma speaks of them. Then room.ground.put(0): the plank S lies there, as wide as
                   the place that is empty
     mem.ground    1, 2, 3: E at P.heapA («Πάρε», GROUND.take): he has a stone a on his head (hero.carry, the stone is props.js's or room.ground.stone()). E at P.layA («Βάλε», GROUND.lay): it leaves him, and
                   inside act() without a view of its own: await room.ground.lay('a'), Δέσπω brings her b from P.heapB, await room.ground.lay('b'), and between them S is shorter. After each: GROUND.pairs[n]
     mem.ground=4  E at P.signS («Βγάλε», GROUND.close): await room.ground.close(), GROUND.done: aaabbb
     goal          GOAL.ground(mem, { far, carries }): far: he has not heard GROUND.hello · carries: he has a stone
     people        despo: P.despo.ravine, then P.despo.ground (the frame has it), and her own walk to P.heapB and back · granny: P.granny.ravine, P.granny.ground
     stop, load    a stone on his head goes back to the heap

   createCrane    the same for the crane, as rules on its board. Three steps, mem.step 0 1 2 → 'pairs' 'middle' 'pieces' (STAGES of check.js, T = CRANE[stage])
     the board     one for all three: slab = createSlab(game, null, { id: 'crane', …, on: { write, panel } }), laid as 'crane', at the point the bridge has for it. At the beginning of a step
                   slab.set(board(mem.step, text)), and what he has written stands in mem.rules after every line: keepText(mem, 'rules', slab.text()). load: set(…, { now: true }), then slab.load(mem.rules.text)
     hello         T.hello, once for each step and before anything may be written. For the middle its picture is the gap in the first arch, for the pieces the second opening. Before the letters change, and in this
                   order: she says that S is two pieces from now on (T.hello has the line), and then await slab.rename('S', 'X')
     writing       E at the board, or at the goal. slab.writing → view: slab.view, and game.panel(slab.panel()) through ctx.panel. Who asks grandma while a line is asked for hears the hint of the goal
     the lever     E at P.lever («Τράβα»), as soon as no line is empty. An empty one: T.empty(sign), and the crane does not move
     building      act(GOALS.crane.builds, …, ctx.views.gap): room.crane.lever(true), await room.bridge.clear(), CRANE.alone the first time, then judge(slab.rules(), stage) of check.js. Each of its steps: slab.shine(line),
                   await room.bridge.step(step, { fast: () => s.skipped }). If it is not ok: await room.crane.dip() while Σταύρος sits there (CRANE.dips[n], the first three times), await room.bridge.fall(end), then
                   Δέσπω T[row], or T.other(word). wrong(`crane ${stage}`): from the second time on grandma as well, T.help[0], and from the third T.help[1], and slab.blame(line). mem.tries counts every pull
                   The bridge that is right already is put back after a wrong one: room.bridge.put(BUILT[mem.step])
     right         mem.step + 1, written at once. Step 1: await room.crane.down(), Σταύρος gets off (hops, then the frame sends him to P.stavros.down): T.done. Step 2: T.done. Step 3: room.bridge.open(true), the
                   wagonette goes first, room.cart.go('over'), T.done, and the page of the notebook (notebook.js) is written
     goal          GOAL.crane(mem, { asks, writes, builds, mark }): asks: which kind of line is empty, or was wrong: 'whole' (S in the third step), 'rule' (the first of its sign), 'end' (the second one), or null: the lever.
                   mark: slab.where(line)
     people        despo: P.despo.board, stavros: his stone, then P.stavros.down (the frame has both) · granny: P.granny.board

   createCrossing over his own word, and the paper of Σταύρος
     crossing      room.bridge.under(h.x) → the place he stands on: room.bridge.light(place, true), its letter sounds (game.sound('a') …), and the word grows on the screen as he walks: panel('word', …). At P.far, or as
                   soon as he is past the last stone: mem.crossed, CROSSING.done
     Σταύρος       goes over behind the wagonette, where one sees it, and sits down on the first step: P.stavros.step (the frame sends him as soon as mem.step is 3)
     the paper     talk.stavros(): exam('stavros', JUN26_2A, { give: CROSSING.paper, after: CROSSING.written, award: 'june-2a', seat: 'stack', skills }). Whoever goes up the stairs without it goes on (the frame)
     goal          GOAL.crossing(mem, { over }): over: he is on the bridge
     people        granny: beside him over the bridge, P.granny.far when he is there · despo: P.despo.far (the frame has it)
   Played by tools/play/mountain/arch.mjs, its head is in tools/play/mountain.mjs. */
export function createGround() { return null; }
export function createCrane() { return null; }
export function createCrossing() { return null; }
