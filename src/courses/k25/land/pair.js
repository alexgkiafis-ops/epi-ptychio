/* Two machines and a desk (docs/places/plateau.md, 2 Γ and 7): two tapes of strip.js side by side, going away from whoever stands at the desk, and on the desk two levers.
   The first says in which order the machines run, the second when the gate opens. It never says what is right by itself: pair.wrong() is for the place to ask.
   Without a picture, for the tests: turns.js. Try it: ?place=k25/land-plateau

     const pair = createPair(game, [m1, m2], { id, at, face, strips: [{ x, z }, { x, z }], want: 'or', names: ['M₁', 'M₂'], cells: 6, length: 14, on });
     scene.add(pair.group);  world.solids.push(...pair.solids);  spots: [...pair.spots, …]  pair.update(dt, time, who)
       at       the floor under the desk. The player stands before it and looks along face (the gate: π·1.5, west), and so go both tapes
       strips   the middle of each ▷. Not told: 5 m to the left and right of the desk, 3.4 m nearer to the reader, so that he sees both carriages (small: true: 1.15 m, squares of .5 m)
                THE DESK is 4.3 m wide (.8 deep, with its sign 3.5 m high) and its trial lever stands 2.9 m to the right of its middle. The tape of the road at z 2.5 is 1.6 m wide, so at
                (−36, 0) it would lie under the desk: { x: -36, z: -.7 } has room for the desk (z −2.85 … 1.45), the lever (−3.6), and for both tapes. Say no strips there, or { x: −32.6, z: 5 } and { x: −32.6, z: −5 }: with the ▷ at x −30
                the carriages begin beside the camera and not before it
                boards: [{ x, z, face }, …]    where the tables stand, behind glass. Not told: beside the ▷ on the outer side (their middle 4 m from the tape), looking at whoever comes. null: none. The lamps ΝΑΙ stand further on, so that they are seen from the desk
       want     'or' | 'and': the sign over the desk, and what pair.wrong() asks. signs: { or, and } its words, marks: the line under them, signAt: { x, y, z, face, w, h }: it hangs elsewhere
       trial    false: no lever of its own
       on       order('row' | 'turns')  stop('one' | 'both')  the lever stands there now       try()  the lever of the trial was pulled. try({ missing: ['order'] }): it only shook, a lever has not been moved yet. Nothing runs until the place says trial()
                step({ i, steps })  halt({ i })  far({ i })  one of the machines                       round({ n })   both have made their step (turns)
     pair.order  pair.stop        null until he has moved that lever         pair.set({ order, stop })    pair.text()  pair.load(text)      pair.may(true | 'order' | 'stop' | false)  the levers answer. First false. The first E puts a lever to 'row' or 'one', the next to the other side
     await pair.play('bb', { speed: 3, fast })   both carriages go home, get the word and move as the levers say, until the gate would open or it is known that it never does and
                                  every carriage that still runs is past the real squares → { word, opens, want, right, runs: [{ steps, halted, started }, …], round }, null if it was stopped. What still runs goes on until pair.stopAll() or the next word
     await pair.trial(['bb', 'a', 'b'], { each })   one word after the other, until one comes out wrong → { right, word, … } as play().  each(result): after every word, may be async
     pair.wrong(want)             the shortest word (up to 5 letters) for which the levers do not do what the sign says, or null. Both levers must stand somewhere
     pair.blame('order' | 'stop' | null)    this lever is red        pair.hint('order' | 'stop' | 'try' | null)      pair.want = 'and'   the sign changes
     pair.paper                   a piece for game.panel(): the two tapes one under the other            pair.stopAll()
     pair.where('desk' | 'order' | 'stop' | 'try' | 0 | 1)      pair.frame        pair.strips   the two of strip.js */
export { createPair } from './pairlook.js';
