/* The bridge (docs/script-mountain.md, «Το γεφύρι», «Το χαρτί του Σταύρου»): it is built from both banks towards the middle, and a board S hangs wherever stones are still missing. Three stations of the way as the
   header of index.js has them: on the ground, for the crane, and over it.

   createGround    T = lines.GROUND. The letter, and three pairs on the ground of Δέσπω
     hello         He comes within 9 m of P.despo.ravine: T.hello. Σταύρος calls from the stone that the crane holds in the air: a picture of him, then one of the opening
     letter        talk.despo(): T.letter. With the second line one sees the stones that stand: a, a, and opposite b, b. → did('letter'), and room.ground.put(0): the plank S lies there, as wide as the place that is empty
     here          As soon as he stands between the two heaps: T.here (Δέσπω). Then he may take a stone
     ground        E at P.heapA «Πάρε»: a stone a on his head (hero.carry). E at P.layA «Βάλε»: it leaves him, and inside act(): await room.ground.lay('a'), Δέσπω brings hers from P.heapB, await room.ground.lay('b'), and
                   between them lies the plank, shorter → did('ground', n), and T.laid[n − 1] (a list with who says it)
                   After the third: E at P.signS «Βγάλε»: await room.ground.close() → did('ground', 4), T.done
     goal          GOAL.ground(mem, { far, there, carries, mark }): far: T.hello has not been said · there: he stands on her ground and has heard T.here (with stones there already: he only stands there) · carries
     people        despo: the frame has her at P.despo.ravine, then P.despo.ground. Her way to P.heapB and back is this station's. granny: P.granny.ravine, P.granny.ground
     load, stop    a stone on his head is gone. Nobody can leave one lying about: whoever walks off with it keeps it

   createCrane     T = lines.CRANE[stage], stage = STAGE[mem.step]: 'pairs' 'middle' 'pieces'. The same for the crane, as rules on its board
     the board     one for all three: B = lay(createSlab(game, null, { id: 'crane', x, z, y, face, beside, on: { write, panel } }), 'crane') at room.slabAt, which the bridge keeps for it. What stands on it is always
                   board(mem.step, mem.rules?.text) of play.js: B.set(…, { now }) in load(), at the beginning of a step, and in the third step again as soon as the line of S says something (the lines of Y come out, T.second).
                   on.write: keepText(mem, 'rules', B.text()), keep()
     hello         before he may write, once per visit and only while the step has nothing written yet. pairs: T.hello at the board, and as soon as the first of the two lines is written T.chooses. middle: first the goal sends him to the edge (P.edge): there T.hello (a list with who
                   says it), with its first line the gap → did('gap'), then back to the board, and there T.board. pieces: at the board, right after T.done of the middle, with its first line a picture of the second opening; when
                   the last line has been read: await B.rename('S', 'X'), so that one sees every S change, and then the new board
     writing       E at the board: B.write(). view: B.writing ? B.view : null. panel: ctx.panel(`crane ${…}`, () => B.panel()) in on.panel. A step away and the chalk is put down
     the lever     E at P.lever «Τράβα», also when lines are empty: then the crane stops where it does not know on, and that has a row as well (empty)
     building      act(lines.GOALS.crane.builds, …, views.gap): room.crane.lever(true), B.lock(true), the first time T of the table: lines.CRANE.alone (Δέσπω, when it takes the stones away). v = judge(B.rules(), stage) of
                   check.js. await room.bridge.clear({ fast, over }), over: 'one', in the third step 'both'. What was right in an earlier step is built fast, in two or three seconds, the first new rule at the true pace. For each of v.steps: B.shine(step.line), await room.bridge.step(step, { fast }). fast: () => s.skipped. While Σταύρος sits up there and the board is right: spare: true, the a
                   of place 2 is left for his stone
     wrong         as long as Σταύρος sits up there: await room.crane.dip(), and CRANE.dips[min(n, 3) − 1]. await room.bridge.fall(v.end, { fast }), then Δέσπω: despo(stage, v) of play.js, and B.blame(v.line). n = ctx.wrong(`crane ${stage}`):
                   the second time grandma after her: T.help.second, or T.help.line if the line it is about is the other one; from the third time on T.help.third. mem.tries counts every pull
                   Then the bridge that is right already stands again: room.bridge.put(BUILT[mem.step]), as soon as nobody looks at it any more (after what is said)
                   Where despo() gives two lines, what he built stands: with the second one she changes the board herself (v.fix), and it goes on as if he had written it: that is no mistake
     right         keepText(mem, 'rules', B.text()) and did('step', mem.step + 1) as soon as it stands. pairs: his own hook comes down with the third a: await room.crane.down(). With mem.step 1 he gets off it and walks to the bank (the
                   frame). T.done. middle: T.done. pieces: room.bridge.open(true), await room.cart.go('over') with views.gap, T.done, and the page of the notebook (notebook.js, if it is there)
     goal          GOAL.crane(mem, { asks, away, builds, mark }): asks: which line wants him: 'rule': the open line of S (in the first step the one that is to have an S in it), 'end': the other kind (ε in the first step, D, Y),
                   null: nothing is empty and nothing is to blame, the lever. away: he is not at the board and has not written anything in this step. mark: B.where(line)
     people        despo P.despo.board and stavros P.stavros.bank are the frame's. granny: P.granny.board
     exercises     game.won(…, { spot: `crane ${stage}`, hard }), and game.lost: pairs 'grammar-outside-in' · middle 'grammar-outside-in' 'grammar-step-count' · pieces 'grammar-side-by-side' 'grammar-split-sum'

   createCrossing  T = lines.CROSSING. Over his own word
     over          room.bridge.under(h.x) → the place he stands on: room.bridge.light(place, true), its letter is heard, and the word grows on the screen as he goes, letter by letter (panel('word', …)). Nobody speaks until he
                   is over the last stone and on the far bank (P.far): did('crossed'), T.done
     Σταύρος       crosses behind the wagonette, where one sees it, and sits down on the first step: P.stavros.step. The frame sends him as soon as the bridge stands
     the paper     talk.stavros(): ctx.exam('stavros', JUN26_2A, { give: T.paper, after: T.written, award: 'june-2a', seat: 'stack', skills: ['exam-grammar-answer', 'grammar-split-sum'] }). After it, or once he has gone past it: lines.ROPE.up, by grandma, once
                   Whoever goes up the stairs without it goes on (the frame), and it stays with him: this talk.stavros() is asked at any time later
     goal          GOAL.crossing(mem, { over })       people   granny: beside him, and over there P.granny.far. despo: P.despo.far is the frame's
   Played by tools/play/mountain/arch.mjs (what that has to export stands at the head of tools/play/mountain.mjs). */
export function createGround() { return null; }
export function createCrane() { return null; }
export function createCrossing() { return null; }
