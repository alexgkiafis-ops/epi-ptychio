/* A first walk: from the title into the yard, granny and the bag, a locked door, the guard, the classroom, the lecture that puts him to sleep, and the hill where he wakes up.
     tools/turn.sh node tools/play.mjs tools/play/yard.mjs /tmp/yard */
export default async p => {
  await p.begin();
  console.log(await p.state());          // where am I, what is written on the screen, what can I do, what is around

  await p.use('granny');                 // she sits on the kerb by the trees, says what has happened, and holds the bag out
  console.log(await p.read());
  await p.use('granny');                 // now E takes it
  p.ok('the bag is his', await p.until('game.mem.pack', 15).then(() => true));
  console.log(await p.read());
  p.ok('and the goal is the door with the light', (await p.state()).goal?.text.includes('Κ25'));

  await p.use('k04');                    // walks to a spot, turns to it, presses E
  console.log(await p.read());           // everything that is said, until nobody talks any more
  await p.shot('door');

  await p.use('guard');
  const said = await p.read();
  p.ok('the guard has counted the desks', said.some(l => l.text.includes('θρανία')));

  await p.go(2, 6.8);                    // up on the bed with the trees: too high to walk over, so it jumps
  await p.shot('bed');

  await p.use('k25');                    // an open door leads into another place
  await p.use('blackboard');
  console.log(await p.read());
  await p.shot('classroom');

  await p.use('chair');                  // his own seat: the lecture begins, his eyes close, and the coast opens them
  console.log(await p.read());
  await p.until("game.name === 'k25/coast'", 90);
  p.ok('he sleeps, and wakes up on the hill', (await p.state()).place === 'k25/coast');
  await p.wait(4.5);
  await p.shot('hill');

  await p.travel('yard');                // she is here too, on her kerb, and knits
  await p.use('granny').catch(() => {});
  p.ok('grandma never leaves the yard', (await p.read()).some(l => l.who === 'Γιαγιά'));
  await p.go(-1.8, 3.6); await p.look(80, 14); await p.wait(.6);
  await p.shot('still-there');
};
