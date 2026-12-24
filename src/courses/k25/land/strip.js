/* A Turing machine on the ground (docs/places/plateau.md, 7): the tape as a row of stone squares on which one walks, a carriage that is the head, a board
   with one line for each move, written δ(Γύρνα, a) = (Γύρνα, ←), places for plates in it, a post with ΝΑΙ and ΟΧΙ. The player himself is the head as long as
   the carriage is not there. It shows and it tells. What is right is for the place to say. Without a picture, for the tests: striphands.js. Try it: ?place=k25/land-plateau

     const strip = createStrip(game, machine, { id, at, face, cells: 12, length: 40, word: 'aabb', board, post, loose, on });
     scene.add(strip.group);  world.solids.push(...strip.solids);  spots: [...strip.spots, …]  strip.update(dt, time, who)
       machine  as src/theory/turing.js, and names: { turn: 'Γύρνα', yes: 'ΝΑΙ' }: the words for its states. On ▷ it always goes →: no line for that is needed.
                null: there is no machine, only a row of squares. plain: true: without ▷ and ⊔, square 0 is the first letter (Pavlos' little strip)
       at       { x, y, z }: the middle of square 0, the ▷, on the ground.  face: where somebody looks who reads the tape from left to right, 0 south.
                The tape then goes to his right: face 0 → towards the west. look: letters turned for somebody who looks elsewhere (π·1.5: along the tape)
       cells    real squares, 1.5 m each (size).  length: how many there are with the painted ones behind them
       board    { x, z, face, columns, size, head }  the middle of its foot, and where the board looks. Not told: on the far side of the tape, 3 m beyond it, so that
                whoever reads the tape reads the board over it. IT CANNOT STAND BEHIND HIM: at (60, −10) with face 0 it is at about (54, −6.7), not at z −13.5.
                For 14 lines it is two columns, 9.8 m wide and 5.3 m high, for 4 lines with three long plates 6.8 × 3.9 m. Its solid is in strip.solids. head: words over the lines. null: none
       post     { x, z, face, tall }   Not told: at the end of the board that is nearer to ▷, 1.25 m beside it. 3.7 m high. null: none. A lamp for every answer that some line of the table gives, so
                the lamp ΟΧΙ comes up by itself when a plate says ΟΧΙ
       loose    { lines: [['go', '⊔']], plates: [['last', '→'], ['last', '←'], ['last', '⊔']], lies: null, wire: true }   these lines have a place for a plate. If all
                plates go to the same state only the act is on them. lies: which one is in the place from the beginning (0: the first). wire: a cable is in the place
       lantern  true: the carriage is there from the beginning         silent: it makes no sound        lines, show, sign: as the calls below, from the beginning
       sounds   { move: 'disc', write: 'flip', erase: 'unmark', wrong: 'stuck', take: 'lift', lay: 'disc', drop: 'back', swap: 'switch' }: other names for them. And yes no blame.
                They are in FLOOR of coast/sounds.js
       on       what happened, each may be left out. A line is [state, symbol], a sign is '⊔' 'a' '▷' …
                ready()  he stands on the ⊔ beside ▷, the walk begins                move({ from, to, way: '→', line, state })     write({ at, sign, was, line, state })
                wrong({ kind, line, want })   'way': he went to the other side · 'write': he walked off, but the line writes · 'move': E, but the line moves
                        · 'edge': he goes left from ▷. Once, until he is back on the square of the head, which blinks
                gap({ line })  there is no line for this, or its place is empty      halt({ state, yes: true | false | null, steps, word })
                far({ word })  the carriage has left the real squares (once a run)   take({ plate }) lay({ plate, line }) lift({ plate, line }) drop() swap(yes)
                erase({ at, sign })  a letter was wiped off by hand (strip.wipe)     changed()  the panel wants to be drawn again

   The tape
     strip.set('ab')      another word on it, the head on the ⊔ beside ▷, no steps. strip.word            strip.write(i, 'a')   one square, for a person who writes
     strip.show({ signs, cells, board, post, lines }, …)   true or false. signs: ▷ and ⊔ are drawn. In the beginning all is there
     strip.wipe(true | [2, 3] | false)     by hand: E on a square with a letter wipes it off (on.erase). A list: only these squares
   The board
     strip.lines('all' | 'none' | [[state, symbol]…])      which lines are written. With 'none' each line appears the first time it is needed, and stays
     strip.hint({ line } | { square: i } | { plate: i } | 'shelf' | null)  blinks      strip.blame(line | null)   its plate is red until it is lifted
   By foot
     strip.walk('ab')     he is the head. He has to stand on square 1 first: on.ready. strip.walk(): the word that is there. strip.rest(): no more
     strip.act()          what E does on the square of the head, for a button. strip.due    { line, way: '→' | '←' | null, sign, same, state } | null: what comes now
   The plates (only with loose)
     strip.may({ plates, swap })   true: E takes, lays and lifts plates · E on the post changes ΝΑΙ and ΟΧΙ. In the beginning both false
     strip.take(i) lay() lift() drop() swap()   strip.held  strip.laid   the plate that is held, the plate in the (first) place: 0, 1, 2 or null.   strip.swapped
     strip.text()  strip.load(text)    plates and swap as one text. What is broken loads as nothing. strip.drop() in stop() of the place
   The carriage
     strip.lantern(true | false)       it stands on the tape, or it is gone          strip.home()   back to the ⊔ beside ▷, at a run
     await strip.run('aab', { speed: 2, after: 0, fast })   it works by itself, steps a second → { end: 'halted' | 'gap' | 'stopped', state, yes, steps }. after: so many
                          steps are behind it already (a machine that never halts, after a reload). fast: () => s.skipped. It ends 'stopped' when something else is asked of it
     strip.step()         one step → { line, way, sign, state, steps, halted } or null        strip.stop()     strip.running
     strip.now            { state, name, tape: [signs], head, steps, halted, gap, line, next }       strip.machine   as it is now, with plates and swap, for theory/turing.js
     strip.trace          ['(Γύρνα, ▷⊔̲ab)', …]   every configuration of this walk or run, at most 60 (the first, and the last 59)
     strip.light('yes' | 'no' | null)   strip.sign('two\nlines')   the board on the post
     strip.paper          a piece for game.panel(row(strip.paper, …)): tape with the state, and the last two configurations with ⊢ between them.
                          It stays right by itself. strip.paper.all(true): all configurations, for the end. It hides the board then, so all(false) before the next run
     strip.where({ square: i } | { line } | { plate: i } | 'shelf' | 'head' | 'post' | 'board')   { x, y, z } for the arrow of a goal
     strip.frame          for game.frame(): the picture from which tape and board are read             strip.inside(x, z, m)  is he on it?   strip.at(x, z)  which square */
export { createStrip } from './striplook.js';
