/* E at the owl's bench. The permission is his on E. He still hears the rest of the request back at the bench, with the pile in view. */
import { GOALS, PLATE } from './lines.js';
import { PILE } from './workshops.js';
import { canTake, master, old } from './play.js';
import { PIGEON_SCALE as S } from '../../../config.js';
import { HELD, TOP } from './plate.js';

/* From the short end of the bench, above whoever stands in front of it. */
const pile = (w, h) => ({ from: { x: 13.84, y: 17.9, z: -9.93 }, at: { x: 11.96, y: h < 480 ? 15.07 : 15.5, z: -12.78 }, across: 2.45 });

export function atMaster(game, room, pop, granny, story) {
  const { mem, shared, hero } = game, { tell } = story;
  story.lessons.add('master', { master: PLATE.first });
  story.lessons.moment('master', { goal: GOALS.ask, place: () => pop.actors.master, holds: true, views: { time: pile },
    near: () => Math.hypot(hero.x - pop.actors.master.x, hero.z - pop.actors.master.z, hero.y - pop.actors.master.y) < 4 });
  pop.says('master', () => {
    const lines = master(mem, shared.plate);
    if (shared.plate !== 1 || mem.master) return lines;
    mem.master = 1; game.keep();
    return { lesson: 'master' };
  });
  const take = () => !story.lessons.has('master') && canTake(mem, shared.plate);
  /* The two prompts are closer than an arm's reach. He can turn back to the painter from the left half, even with the plate in his wings. */
  return { id: 'pile', ...PILE, w: .34, d: .26, reach: 1.38, when: () => hero.x > PILE.x - .58 || hero.z < -12.1,
    verb: () => take() ? PLATE.take : 'Κοίτα', title: () => take() ? PLATE.title : 'Πινακίδες',
    async do() {
      if (!take()) return tell(null, PLATE.look, { shows: [pile], holds: true });
      /* A cut to the end of the bench puts him within reach even if he pressed E at the far end of the prompt. */
      shared.plate = 2; game.keep();
      await story.act(null, async s => {
        hero.freeze('calm'); game.ui?.keys?.(true);
        const { high, yaw, away } = TOP, from = { y: high / S, z: away / S, pose: 0 };
        hero.place(PILE.x - Math.sin(yaw) * away, PILE.z - Math.cos(yaw) * away, yaw, PILE.y);
        hero.carry(room.sign, { ...HELD, from });
        /* Step back as the far edge comes down, clear of the other four. */
        await s.wait(.53, k => {
          from.pose = Math.floor(k * 8);
          const back = away + .39 * Math.max(0, Math.min(1, (k - .5) / .22));
          hero.place(PILE.x - Math.sin(yaw) * back, PILE.z - Math.cos(yaw) * back, yaw, PILE.y);
        });
        hero.freeze(false); game.ui?.keys?.(false);
      }, { from: { x: 14.64, y: 16.23, z: -10.97 }, at: { x: 12.35, y: 15.07, z: -11.75 }, across: 2.26 });

      if (granny.near(4) && !mem.old) { mem.old = true; game.keep(); await tell(null, old(mem), { hideGoal: true }); }
    }
  };
}
