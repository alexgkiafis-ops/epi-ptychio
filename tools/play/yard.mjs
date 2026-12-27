/* A first walk: from the title into the yard, granny and the bag, a locked door, the guard, the classroom with its desks, the lecture that puts him to
   sleep, the hill where he wakes up, his own desk where he wakes up again, and the heap of old desks in the yard.
     tools/turn.sh node tools/play.mjs tools/play/yard.mjs /tmp/yard */
export default async p => {
  await p.begin();
  console.log(await p.state());          // where am I, what is written on the screen, what can I do, what is around

  const has = (list, part) => p.ok(`«${part}»`, list.some(l => l.text?.includes(part)), list.map(l => l.text).join(' | '));
  await p.use('granny');                 // she sits on the kerb by the trees, says that he forgot his bag, and holds it out
  has(await p.read(), 'Καλώς το παιδί μου! Έφυγες τόσο');
  await p.use('granny');                 // now E takes it
  p.ok('the bag is his', await p.until('game.mem.pack', 15).then(() => true));
  const hill = await p.read(); has(hill, 'Θα σε περιμένω στον λόφο'); has(hill, 'Ποιον λόφο λέει; Εδώ γύρω δεν έχει');
  p.ok('and the goal is the door with the light', (await p.state()).goal?.text.includes('Κ25'));
  for (const part of ['Ακόμα εδώ είσαι; Άντε, πήγαινε στο', 'Για πες μου, έφαγες τίποτα το πρωί ή', 'Πήγαινε εσύ στο μάθημά σου και μη με', 'Πήγαινε εσύ στο μάθημά σου και μη με']) { await p.use('granny'); has(await p.read(), part); }   // and whoever stays with her

  await p.use('k04');                    // walks to a spot, turns to it, presses E
  console.log(await p.read());           // everything that is said, until nobody talks any more
  await p.shot('door');

  await p.use('guard');
  const said = await p.read();
  p.ok('the guard says why nobody passes, and counts no desks', said.some(l => l.text.includes('σφουγγάρισα')) && !said.some(l => /\d|[Δδ]εκαοχτώ/.test(l.text)), said.map(l => l.text).join(' | '));
  p.ok('no door of the amphitheatre on the wall before the lecture is over', !(await p.run(`game.spots.some(s => s.id === 'hall' && (!s.when || s.when()))`)));

  await p.go(2, 6.8);                    // up on the bed with the trees: too high to walk over, so it jumps
  await p.shot('bed');

  await p.use('k25');                    // an open door leads into another place
  await p.wait(.6); await p.shot('classroom');
  const hello = await p.read(); has(hello, 'Καλώς ήρθες'); has(hello, 'Κάθισε εκεί πίσω');
  p.ok('thirteen desks, twelve asleep on theirs', await p.run(`game.place.world.solids.filter(s => s.tag === 'desk').length === 13 && game.spots.filter(s => s.id.startsWith('seat-')).length === 12`));
  p.ok('the goal says what is wanted and why', await p.run(`!!document.querySelector('.goal')`) && (await p.state()).goal?.text.includes('θρανίο'));
  await p.use('blackboard');
  const board = await p.read(); console.log(board);
  p.ok('the board counts nothing', !board.some(l => /θραν|λείπ/i.test(l.text)));
  await p.use('seat-sink'); console.log(await p.read());   // Δάφνη, asleep on her desk beside his
  await p.use('professor'); has(await p.read(), 'έχει ένα άδειο θρανίο');

  await p.use('chair');                  // his own desk: the lecture begins, his eyes close, and the coast opens them
  await p.wait(1.5);
  p.ok('he sits on his chair, at his desk', await p.run(`game.hero.doing === 'seat' && Math.abs(game.hero.y - .465) < .03`));
  p.ok('and his bag hangs on the back of his chair meanwhile', await p.run(`game.place.probe.hangs === true`));
  await p.shot('seated');
  const lecture = await p.read(); has(lecture, 'Υπάρχει μηχανή που απαντάει σωστά σε όλα;');
  await p.until("game.name === 'k25/coast'", 90);
  p.ok('he sleeps, and wakes up on the hill', (await p.state()).place === 'k25/coast');
  await p.wait(4.5);
  await p.shot('hill');

  await p.run(`void game.travel('k25', { from: 'k25/coast' }); 0`);   // «Ξύπνα» of the menu: back at his desk, with his head on it
  await p.until("game.name === 'k25' && game.mode !== 'travel'", 30); await p.wait(.5);
  p.ok('he wakes up with his head on his desk', await p.run(`game.hero.doing === 'nap'`), await p.run('game.hero.doing'));
  await p.shot('asleep-at-desk');
  await p.wait(3); await p.shot('awake-at-desk'); has(await p.read(), 'Α, ξύπνησες; Μην ανησυχείς, δεν έχασες');
  p.ok('then he sits up', await p.run(`game.hero.doing === 'sat'`), await p.run('game.hero.doing'));
  p.ok('and he is still on his chair', await p.run(`Math.abs(game.hero.y - .465) < .03 && Math.abs(game.hero.x - 2.06) < .1`));
  await p.walk(0, 1, .2); await p.wait(.6);   // the stick: he has had enough
  p.ok('he gets up beside his chair, on the floor', await p.run(`game.hero.y < .05 && Math.hypot(game.hero.x - 1.4, game.hero.z - 2.5) < .6 && !game.hero.doing`), await p.run('[game.hero.x, game.hero.z].map(v => v.toFixed(2)).join()'));
  p.ok('with his bag on his back again', await p.run(`game.place.probe.hangs === false`));
  await p.shot('beside-chair');
  await p.use('professor'); has(await p.read(), 'Αν νυστάζεις ακόμα, κάτσε λίγο στο');

  await p.travel('yard');                // she is here too, on her kerb, and knits
  await p.use('granny'); await p.wait(1.5); await p.shot('here-too'); has(await p.read(), 'Ε, με πήρε κι εμένα λίγο ο ύπνος, εδώ');
  await p.use('granny'); has(await p.read(), 'Θες να ξαναπάς εκεί που ήσουν πριν;');
  await p.go(-1.8, 3.6); await p.look(80, 14); await p.wait(.6);
  await p.shot('still-there');
  await p.go(14.4, 9.6); await p.look(90, 4); await p.wait(.5); await p.shot('desks');   // the heap of old desks across the way east, whoever is awake
  await p.walk(0, 1, 1.4); has(await p.read(), 'Κλείνουν τον δρόμο');
  await p.go(16.2, 2.4); await p.look(0, 4); await p.wait(.5); await p.shot('desks-arcade');   // and round the corner, from the last dry floor of the arcade
  await p.walk(0, 1, 1.4); has(await p.read(), 'Από εδώ δεν περνάω');
};
