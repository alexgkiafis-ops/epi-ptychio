/* Between Lena's paper and the whistle. Her train still stands at the platform. The time changes as the thrown board lands. Only finishing the conversation sends him to town, and only E at the clock lets him board. */
import { GOAL } from './play.js';
import { HELD } from '../town/plate.js';

/* A cut between ends of the train: a travelling lens would pass right through the platform roof. */
const clock = (w, h) => ({ from: { x: 52.3, y: 3.93, z: 12.95 }, at: { x: 51.62, y: h < 480 ? 3.78 : 4.12, z: 9.4 }, across: 3.1, cut: true });
const hill = (w, h) => ({ from: { x: 31, y: 9.2, z: 8.3 }, at: { x: 28.6, y: h < 480 ? 9.45 : 10.1, z: -1.7 }, across: 2, cut: true });

/* Lena is sixteen metres back along the train. Leave the coach door in the picture when she hands over the whistle. */
const lena = (w, h) => ({ from: { x: 37.7, y: 2.85, z: 9.25 }, at: { x: 34.6, y: h < 480 ? 2.04 : 2.36, z: 7.2 }, across: 3.1, cut: true });

export function createHour(ctx) {
  const { mem, shared, hero, P, WHO, room, game, tell, act, keep, views, near, busy, talking, lines: { HOUR: T, GOALS, LOOKS, IDLE } } = ctx;
  /* From the side of the clock: where the lens stands elsewhere Marina waits for her suitcase, and hung before it like a ghost of dots. */
  const engine = (w, h) => { const v = views.driver(w, h); return { from: { x: P.driver.x + 1.1, y: v.from.y, z: 9.1 }, at: { x: P.driver.x - .1, y: v.at.y, z: v.at.z }, across: v.across, cut: true }; };
  /* He cannot walk while the lens is at the other end of the platform. Put away the stick as well:
     the slips earned on Lena's paper wait with it, clear of the cab and the clock on a phone. */
  const watch = yes => { hero.freeze(yes ? 'calm' : false); game.ui?.keys?.(yes); };
  async function first() {
    if (busy() || talking()) return;
    watch(true);
    await tell(null, T.first, { shows: [engine, clock, clock, null, hill] });
    watch(false); shared.plate = 1; keep();
  }
  const driver = () => !shared.plate ? first() : tell('driver', T.driver[shared.plate - 1], { shows: [engine], holds: true });
  const put = () => shared.plate === 2;
  /* P.board is the post. He can also stand directly under the time at the far end of the board. */
  const under = { ...P.board, x: P.board.x + 1.62, w: 2.44, d: .6, reach: 1.6 };
  let hanging = false;
  async function hang() {
    hanging = true; watch(true);
    /* The face towards the road, clear of the cart. The hour takes the last 44 of 128 dots (crossing.js). */
    hero.place(51.94, 10.06, 2.17, under.y);
    await act(null, async s => {
      const o = await hero.throw({ x: under.x + .8, y: under.y + 2.085, z: under.z + .118, stick: true });
      /* A menu return may already have put that same board back in his wings. */
      if (hero.carrying !== o) o?.removeFromParent();
      if (!hanging) return;   /* Leaving during the flight lands the object in the old scene. He still owes the station its time. */
      room.plate(true); game.sound('mark');
      shared.plate = 3; mem.hung = true; keep();
      await s.wait(.48);
    }, { from: { x: 55.73, y: 2.84, z: 12.92 }, at: { x: 51.98, y: 3.08, z: 9.94 }, across: 3.64, cut: true });
    await tell('driver', T.ready, { shows: [engine] });
    await ctx.whistle(lena); hanging = false; watch(false);
  }
  return {
    /* Until the driver says why, the only thing he knows is where Lena went. */
    goal: () => !shared.plate ? !talking() && { ...GOALS.wire.back, at: 'lena' } : GOAL.hour(mem, { plate: shared.plate, crossed: hero.z < 2 }),
    people: () => ({ granny: 'beside', lena: P.lena.train }),
    board: driver, get hanging() { return hanging; },
    talk: {
      driver, lena: () => !shared.plate ? first() : tell('lena', T.lena[shared.plate - 1]),
      granny: () => tell('granny', !shared.plate ? IDLE.toLena : put() ? IDLE.hang : IDLE.toTown)
    },
    boardSpot: { id: 'departure', ...under, verb: 'Κοίτα', title: 'Πινακίδα', when: () => !put(),
      do: () => tell(null, LOOKS.board[Number(shared.plate === 3)], { shows: [clock], holds: true }) },
    spots: [{ id: 'hang', ...under, verb: T.hang, title: T.title, when: () => put() && !talking(), do: hang }],
    update(dt, time, who, mine) {
      if (!mine || busy() || talking()) return;
      if (!shared.plate && near(hero, WHO.lena, 9)) first();
      if (shared.plate === 1 && !mem.along && near(hero, P.crossing, 3) && near(hero, WHO.granny, 4)) { mem.along = true; keep(); tell('granny', T.along); }
    },
    load(here) {
      hanging = false;
      if (here && (mem.hung || mem.red) && shared.plate !== 3) { shared.plate = 3; keep(); }
      room.plate(!!mem.hung || !!mem.red || shared.plate === 3);
      if (here && put()) hero.carry(room.sign, HELD);
    },
    stop() { hanging = false; if (hero.carrying === room.sign) hero.carry(null); }
  };
}
