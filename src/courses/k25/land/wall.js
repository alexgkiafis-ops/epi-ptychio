/* The wall with the lamps (docs/places/plateau.md, 2 Δ and 7): a column for each word of the catalogue, a row for each language of the list, a lamp that burns where
   the word belongs to the language. Under them the row of the player, with a switch for each lamp. Golden rings on the diagonal. Without a picture: rows.js.
   Try it: ?place=k25/land-plateau

     const wall = createWall(game, { id, at, face, words: ['', 'a', 'b', 'aa', 'ab'], rows: [{ n: 0, name: 'λέει ΝΑΙ σε όλες', bits: '11111' }], from, mine: 'Η δική σου', on });
     scene.add(wall.group);  world.solids.push(...wall.solids);  spots: [...wall.spots, …]  wall.update(dt, time, who)
       at       the floor under its middle, on the wall. face: where it looks. The switches are on a desk before it (.42 deep), one word .95 m from the next. For six words 9.7 m wide and 7.4 m high, and it is read from
                9.7 m away (wall.frame). small: true: all of it .55 as large, for the lanterns (4 × 4)       room: 6: so many rows and words it has place for, if load() will bring more
       rows     bits: '10110' or [true, …], one for each word            n: the number that is cut into the wall
       from     'diagonal': his row begins as the golden lamps are. 'dark': all are out        lever: true: a lever at the right end (on.pull)
       on       flip({ i, word, on })  he turned one                pull()  the lever            changed()
     wall.bits          '01110': his row         wall.set('01110')    wall.clear()  as in the beginning («Σβήσε τη σειρά μου»)      wall.text()  wall.restore(text)
     wall.check()       null when his row has the opposite of every golden lamp, else { i, row, word }: the first column where it has the same
     wall.differs(k)    the first column where his row and row k differ, or null
     wall.light(k)      so many rows burn, from above. 0: the wall is dark. await wall.wake({ fast })   it comes alive row by row
     await wall.compare({ fast, each })   row by row: the golden lamp and his own blink where they differ. each(k)
     wall.may(true | [0] | false)      the switches answer, all or only these. First false. The wall is dark in the beginning: wake() or light() first
     wall.load({ words, rows, from })     another wall in the same place (the first sheet: six columns). await wall.flipped(true, { fast })   under every row its complement
                                          slides in, and the numbers are those of the new list. wall.rows  what hangs there now
     await wall.turn(true, { fast })      under his row comes its complement, L_2. await wall.join(true, { fast })   both become one row: the union
     wall.hint({ i } | 'lever' | null)    wall.blame({ i } | null)   the golden lamp of this column and his own are red
     wall.where({ i } | { row, i } | 'lever' | 'middle' | 'mine')      wall.frame    wall.panel(el…)   for game.panel(): a button for every switch */
export { createWall } from './walllook.js';
