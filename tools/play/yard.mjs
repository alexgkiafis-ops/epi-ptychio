/* A first walk: from the title into the yard, the bag, a locked door, the guard, and through the door of Κ25.
     tools/turn.sh node tools/play.mjs tools/play/yard.mjs /tmp/yard */
export default async p => {
  await p.begin();
  console.log(await p.state());          // where am I, what is written on the screen, what can I do, what is around

  await p.use('granny');                 // she sits on the kerb by the trees and hands the bag over: without it the door of Κ25 stays shut
  await p.until('game.mem.bag', 15);
  console.log(await p.read());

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
};
