# The Mountain: who builds what, and what one hands to the other

Written by the orchestrator of the laptop, 25/12/2026, 03:10. It stands above `docs/places/mountain.md` chapters 3 and 4 wherever they differ, until the hand of the script has worked it into them.
What is *said* and *why* is the script (`docs/script-mountain.md`, being corrected right now on branch `laptop/script`). Here is what stands where and which names the files give each other.

## 0. Decisions that shape everything

1. **The crane builds from S alone, every time he pulls the lever.** The old stones go back to the heap, one board S hangs over the whole opening, and the rules on the board are carried out one after the other. So every wrong rule shows its own bridge.
2. **On the ground it is the same picture:** S is a plank as wide as the place that is still empty. A pair comes: S goes up, and in its place lie a, a shorter S, and b.
3. **S keeps one meaning.** When the bridge becomes two pieces somebody says so *before* the letter changes to X.
4. **The road of the bridge has a hump,** like every old stone bridge of this country. A stone of a pair rises 0.4 m away from its own foot (two treads of 0.2 m), a flat one (d) does not rise. So he walks up over aaa, level over ddd, down over bbb, and again up over bb and down over cc: the height under his feet is what a stack would hold. **A fourth pair would come out too steep and too high for the wagonette:** that is the reason for the flat middle, and one sees it.
5. **First arch: three pairs and a gap for three flat stones. Second arch: narrow, two pairs that meet.** The word of the whole bridge: `aaadddbbbbbcc` (13 stones, 5 b = 3 a + 2 c).
6. **The crane has two hooks.** On the one that is stuck hangs an a, and Σταύρος sits on it. The other one works. Whenever a wrong bridge is built, his hook comes down to the gap, finds no hold and goes up again. When the rules are right his stone is the third a, and he gets off.
7. **At the cable car he hangs first and is told afterwards.** Three places are painted on the deck under the rope: 1, 2, 3. What he hangs comes in at 1 and pushes the others one place on. **The ladder stands at place 3, down here, and nowhere else.** So the third from the end can be counted with a finger. The upper platform and its three places are gone.
8. **No way round without a word:** the ravine before the bridge stands, the gap, the two lifts that are stuck, the crank of Μήτσος, the wall of the station. Each is solid with a `barrier` name, so that the flow can say one thought (`on.insist`).
9. Limits: 300 objects, 30,000 triangles, 8 MB of textures from every spot. Letters are read easily at 1280 × 720 and on a phone. Nothing floats, sinks in, flickers or goes through something else. Size and weight like the yard of the department (`?place=yard`, `docs/department.md`): that is the measure of everything.

## 1. Measures (x east, z south, y up, metres; the sun is low in the west)

| What | Where |
|---|---|
| Train of the plain | on the track at z 0, its middle at x 70: engine in the east, the wagon of goods in front, at x 58 to 64 |
| Platform | x 60 to 84, z −7 to −1.45, y .5 (stays) |
| Yard of the station | x 40 to 60, z −8 to 20. A dry stone wall 1.6 m high round it, one opening at (40, 0) where the rails go through. In it stands the wagonette |
| Drawing of the stack machine, pile, sacks | inside that yard, about x 42 to 57, z 5 to 17. Read looking north |
| Road and rails | z 0, from (57, 0) to our edge of the ravine (29, 0), over the bridge, and on to the foot of the cliff (−3, 0) |
| **Ravine** | x 10 to 29, from the rock wall in the north (z −34) to the bay in the south (z 30). Water at y −4 |
| **Bridge** | along z 0, 3.4 m wide (z −1.7 to 1.7). One place is 1.25 m of x. Places 0 to 8: x 29 → 17.75. Pier: x 17.75 → 15, its top at y 0. Places 9 to 12: x 15 → 10 |
| Crane | its foot on our bank north of the road, about (32, −6). It reaches over the whole ravine |
| Ground of Δέσπω, board and lever of the crane | x 30 to 46, z −19 to −4. Who writes on the board sees the opening too |
| Far bank | x −5 to 10. Stairs as they are: x 8 → −6, z 9 to 13, up to y 9 |
| First terrace | y 9, x −52 to −5. The second flight of stairs goes from it to the deck, y 24 |
| **Deck of the cable car** | y 24, about x −76 to −52, z −11 to 18. The rope along z 0, at x −77 it leaves for the upper station (−108.6, y 46) as today |
| Workers of the quarry | our bank south of the road, x 30 to 40, z 5 to 28, and a few on the far bank and the terrace |

## 2. Files and hands. Nobody writes into the file of another

| Hand | Files | Region |
|---|---|---|
| **land** | `mountain/room.js`, `look.js`, `props.js` | everything that is not named below; the weight of the whole view |
| **bridge** | `mountain/bridge.js` | ravine between z −8 and 8, crane, x 29 to 46 and z −19 to −4 |
| **yard** | `mountain/yard.js` | the yard of the station, the wagonette all the way |
| **deck** | `mountain/deck.js` | the deck of the cable car, rope, cabins |
| **life** | `mountain/life.js` | the people who work, the donkey, what hangs and boils and smokes |
| **check** | `mountain/check.js`, `test/mountain-check.test.js` | no picture |
| **slab** | `land/slab.js`, `land/rules.js`, the part of `test/land-mountain.test.js` about them, `land-mountain/` | the board of the crane |
| **stacker** | `land/stacker.js`, `stackhands.js`, `pile.js`, a new `test/stack-feed.test.js` | the two stack machines |
| papers | `mountain/papers.js`, `test/mountain-papers.test.js` | later, after the script |
| flow | `mountain/index.js`, `play.js`, `lines.js`, `station.js`, `arch.js`, `cable.js`, `test/mountain.test.js`, `test/script-mountain.test.js`, `tools/play/mountain.mjs` | later, after the script |

`mountain/sounds.js` comes ready from desk. A piece of the place never plays a sound: it calls `room.heard?.(what, { x, y, z })`, and the flow maps the names.
`land/many.js`, `land/country.js`, `land/far/`, `src/engine/`, `src/ui/`, `src/people/` belong to desk: do not change them. If you need something there, say so in your report.

**The pieces hang in `room.js`** by one hook: `createBridge(kit)`, `createYard(kit)`, `createDeck(kit)`, `createLife(kit)`, each `→ { api, points, update(dt, time, who) }`. `api` is laid into `room`, `points` into `room.points` (people two deep: `granny.ground`). `kit` is the box of tools of `room.js` (see its comment there). What stands still goes into the batches (`put`, `b.add`), only what moves is a `thing`. `kit.room` is the finished room, for calls between pieces at run time.

## 3. What each piece gives

**bridge**

```
room.bridge.put(form, { now: true })     at once. form: 'aaSbb', 'aaabbb' (gap), 'aaadddbbb', 'aaadddbbbbbcc', 'S'. A capital is a board that hangs over all places that are empty there
room.bridge.word                         the letters that stand, as one walks: 'aaadddbbb'
await room.bridge.clear({ fast })        all stones go back to the heap, and one S hangs over the opening ('one': the first, 'both': over both)
await room.bridge.step(step, { fast })   one replacement (a step of check.js): the board goes up, the crane sets the stones, shorter boards hang in its place
await room.bridge.fall(end)              how a wrong bridge ends (end of check.js): 'drop' stones without a mate fall into the water · 'lean' it leans and falls · 'air' the small arch that
                                         nobody holds · 'turned' stones that belong to the other foot do not hold · 'pile' it does not stop, they heap up until everybody laughs · 'gap' it stands, and
                                         the hole stays · 'stands'
room.bridge.light(place, on)             the letter of this stone glows      room.bridge.under(x) → the place somebody at this x stands on, or null
room.bridge.at(place) → { x, y, z }      the middle of its top               room.bridge.height(x) → y of the road over the bridge there (for the wagonette)
room.bridge.open(yes)                    may one walk onto it. Shut, its two ends are solid: barrier 'gap'
room.crane.hold(yes)                     the a with the place for Σταύρος hangs there. room.crane.seat { x, y, z, yaw } the same object always, it moves with the stone
await room.crane.dip()                   he comes down to the gap, finds no hold, goes up again      await room.crane.down()   his stone is laid as the third a, and he can get off
room.crane.lever(pulled)                 the lever at its foot
room.ground.put(n)                       after n pairs, 0 to 3 (3: no place is left, S is a thin plate). null: nothing lies there yet
await room.ground.lay('a')               the a that he brought: S goes up, the a lies at its left end        await room.ground.lay('b')   her b at the right end, and the shorter S comes down between them
await room.ground.close()                S goes away and nothing comes: aaabbb
points    edge  board  lever  heapA heapB  layA (where he stands to lay an a)  signS  pier  far
          granny { ravine, ground, board, far }  despo { ravine, ground, board, far }  stavros { down, bank, step }   (step: he sits on the first step of the stairs)
```

**yard**

```
room.pile                                the stack, with every call of land/pile.js (push pop set items top blink shake hint where hurry update group solids), but its weights are true sacks on a stone base.
                                         createStacker(…, { pile: room.pile }) moves it
room.sacks.put({ wagon, cart })          how many lie on the train and in the wagonette. At first wagon 3, cart 4
await room.sacks.down()                  one comes from the wagon to the top of the pile (the flow calls it, or room.pile.push does it: one of the two, tell which in your head comment)
await room.sacks.load()                  the top one goes into the wagonette
room.cart.at   'gate' | 'edge' | 'over'  room.cart.put(where)   await room.cart.go(where, { fast })      from the gate to our edge of the ravine, and from there over the bridge to the foot of the cliff
room.gate                                barrier 'gate' as long as the wagonette stands in the opening. The wall: barrier 'wall'
room.board.yard                          the blue board «Μπήκαν όλα;» with its lamp: room.board.yard(null | true | false)
floors.hoist  { x, z, y, discs, pile, post, frame }      points   gate  drawing  granny { station, gate, pile }  driver { platform, gate, pile }
```

**deck**

```
room.rope.row                            the word that hangs there, 'bbbaaa': the first letter is the farthest away, the last one hangs at place 1
room.rope.put(row)                       at once           await room.rope.hang('a' | 'b')   it comes from its shelf to place 1, the others go one place on       await room.rope.off()   the last one goes back
room.rope.at(n)                          the n-th place from the end, { x, y, z }
room.lamp('balance' | 'stairs', on)      the two lamps over the rope, «ΙΣΟΡΡΟΠΕΙ» and «ΣΚΑΛΑ»
await room.rope.leave(k)                 the whole row starts, with whoever sits in the cabin at the ladder: 0 to 1 as far as the upper station. room.rope.seat, room.rope.seat2: { x, y, z, yaw }, they go with it
room.rope.door(open)                     of the cabin at the ladder. barrier 'cabin' while it is shut       room.bell()   it swings
floors.cargo  floors.stairs              where the two drawings lie. Word, stack machine and ladder machine are in ONE picture, the word on top, and all three read from left to right
room.rule                                { x, y, z, face, w, h }: the board on which he writes which rows are right
points    mitsos  crank  shelfA shelfB  unhook  rule  ladder  bell  bench (Ελευθερία sits)  granny { deck, rule, ladder }
```

**life**: `room.folk`: a list of `{ id, actor, spot }`, six workers (`hammer`, `barrow`, `carrier`, `donkey`, `cauldron`, `rope`), each busy with something one understands at once. The words come from the flow: `room.folk.say = id => lines`.

**land**: `room.train` (`plain/train.js`, the same train), `room.book(id, there)` for `stack` on the platform, `grammars` on the ground of Δέσπω, `which` on the bench at the deck; `points`: `arrive`, `stairsFoot`, `stairsTop`, `stairs2Foot`, `stairs2Top`, `lift`, `granny { stairs, terrace }`, the far points as today; `spawn`, `exits` as today.

**check**

```
STAGES   pairs  a^n b^n      ·  middle  a^n d^m b^n      ·  pieces  a^i d^m b^{i+k} c^k
judge(rules, stage) → { ok, row, word, kind, line, steps, end }        rules: [{ sign: 'S', body: ['a', 'S', 'b'] | [] | null }…], null: nothing is written on this line
   row    the name of what Δέσπω says about it, one for every line of the tables in the script and one for anything else (row 'other': word tells which)
   steps  what the crane does from S alone: [{ sign, line, space: [from, to], lay: [{ letter, place }…], boards: [{ sign, space }…], over }…]. space: places [from, to), S over [0, 9) in the first two
          stages, over [0, 13) in the third. What stands before the capital of a rule goes to the beginning of its space, what stands after it to the end. over: more than fits
   end    { how, places: [those that fall] }, how as room.bridge.fall wants it
stairs(expression) → { ok, row, word }          is it all words over {a, b} with an a in the third place from the end, and if not, which row of the table and which shortest word
rope(row) → { balance, stairs, order, row }     the two lamps for what hangs there, and which line of Μήτσος
```

**slab**

```
createSlab(game, null, { id: 'crane', x, z, y, face, board: true, on })      without a bench: the bridge shows the stones
slab.set({ lines: [{ left: 'S', body: null | ['a', 'S', 'b'] | [], open }…], letters: ['a', 'b', 'S', 'ε'] }, { now })     the whole board. left is given, he writes only what comes after the arrow. open: he may write or rewrite it
await slab.rename('S', 'X')              in every line, one sign after the other, so that one sees it happen
slab.rules() → what judge() wants        slab.text()  slab.load(text)        slab.blame(line | null)   slab.shine(line)      on.write({ line, body, was })   on.panel()
```

**stacker**

```
m.feed(letter) → promise of { stuck, final, empty, yes, stack }      one step from outside: the lantern goes over the arrow that reads this letter, and the pile moves with it. No arrow: it stands and is dark
m.unfeed()                               the last letter back          m.put(word)   as after this word, at once
m.may({ shut: [[from, letter]…] })       these plates stay up. on.shut({ arrow }) when he steps on one: the flow says why
pile: room.pile                          a pile that is there already, with true things on it. on.push(letter), on.pop(letter)
```

## 4. How to work

- Your own copy: a worktree on your own branch. Merge `laptop/mountain` when I say something new is there. Commit often, push to `laptop/<your name>` at every state that works. **Commit only the files that are yours.** What you change elsewhere to see your piece stays uncommitted.
- Heavy commands with `tools/cap.sh 2G`, browsers only through `tools/turn.sh` (two places on this computer, five hands wait for them: take several views in one run). Pictures go to `C:/Users/alexg/AppData/Local/Temp/claude/s/025195541769/scratchpad/<your name>/`, then onto a sheet: `py -I tools/sheet.py sheet.png a.png b.png …` (up to six), and you look at the sheet. After about 30 pictures write a note and stop: somebody fresh goes on.
- `node tools/shot.mjs` with `--info` prints objects, triangles and memory. `?place=k25/mountain`.
- Tests: `npm test` stays green, but for the tests of old puzzles that the flow rewrites (say which).
- The style of this code: a comment at the head that is the contract, few and exact words, long lines, no dead code. Read the head of a file before you use it.
