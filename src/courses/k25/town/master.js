/* E at the owl's bench. The pile has been there all along, so even an early visitor can see what is on it. */
import { PLATE } from './lines.js';
import { PILE } from './workshops.js';
import { canTake, master, old } from './play.js';
import { HELD } from './plate.js';

/* From the short end of the bench, above whoever stands in front of it. */
const pile = (w, h) => ({ from: { x: 13.84, y: 17.9, z: -9.93 }, at: { x: 11.96, y: h < 480 ? 15.07 : 15.5, z: -12.78 }, across: 2.45 });

export function atMaster(game, room, pop, granny, story) {
  const { mem, shared, hero } = game, { tell } = story;
  pop.says('master', () => {
    const lines = master(mem, shared.plate);
    /* Once he has asked, put the request away. Point to the pile only when the painter has finished. */
    return lines !== PLATE.first ? lines : { lines, hideGoal: true, holds: true, shows: [null, null, pile], after() { mem.master = 1; game.keep(); } };
  });
  const take = () => canTake(mem, shared.plate);
  /* The two prompts are closer than an arm's reach. He can turn back to the painter from the left half, even with the plate on his head. */
  return { id: 'pile', ...PILE, w: .34, d: .26, reach: 1.38, when: () => hero.x > PILE.x - .58 || hero.z < -12.1,
    verb: () => take() ? PLATE.take : 'Κοίτα', title: () => take() ? PLATE.title : 'Πινακίδες',
    async do() {
      if (!take()) return tell(null, PLATE.look, { shows: [pile], holds: true });
      hero.carry(room.sign, HELD); shared.plate = 2; game.keep();
      if (granny.near(4) && !mem.old) { await tell(null, old(mem), { hideGoal: true }); mem.old = true; game.keep(); }
    }
  };
}
