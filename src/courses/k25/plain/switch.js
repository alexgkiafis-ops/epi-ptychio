/* Where the lines part (docs/places/plain.md, 2, line 5): one light burns, the other does not. Two drawings lie side by side, the same circles and the same arrows. To the silo go the trains with nothing but goods,
   to the Mountain all others: so whatever is double on the right is single on the left, and what is single there is double here. As soon as both rings lie the light comes on, and the train rolls on to the
   stop by itself. A station of the way as the header of index.js has them. */
import { MOUNTAIN, SILO, placed } from '../land/floor-plain.js';
import { SENTENCES, createFloor } from '../land/floor.js';
import { GOAL, RIGHT, keepText } from './play.js';

/* Both lights on their post */
const LIGHTS = { from: { x: -38.5, y: 3.4, z: 8.6 }, at: { x: -46, y: 3.8, z: 4 }, across: 6 };

export function createSwitch(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: { SWITCH: T, GOALS, IDLE }, tell, act, lay, on, near, wrong, busy, talking, keep, did, bench, views } = ctx;
  const silo = lay(createFloor(game, placed(SILO, room.floors.toSilo), { y: 1 }), 'toSilo');
  const M = lay(createFloor(game, placed(MOUNTAIN, room.floors.toMountain), { y: 1, yours: { finals: true }, says: SENTENCES, also: [silo], on: { final: ringed } }), 'mountain'), right = RIGHT.mountain.finals;
  const WEST = { x: -71, y: 1, z: 18.4, yaw: Math.PI / 2, way: [{ x: -73, z: 9.4 }] };   /* beside the left drawing, and round it on the side of the road: only there he has something to do */
  let mine = false, thinks = false, help = null, heard = false, walks = null, stops = false;   /* stops: the driver says where they are. walks: where he was when the light came on: she says the rest of it while he goes on */
  const here = () => M.inside(h.x, h.z, 1.5) || silo.inside(h.x, h.z, 1.5), may = () => { M.may(mem.atSwitch && !mem.lamp && heard && !thinks && !lights.on ? { arrows: false, centre: 'final', to: M.machine.states.map(q => q.id ?? q).filter(q => !M.finals.includes(q)) } : null); M.hint(help && !thinks ? { state: help } : null); };

  function ringed(id) {   /* a circle that is double stays double: may */
    if (mine) return;
    const put = () => { mine = true; M.put('final', id); mine = false; }, good = right.includes(id);
    if (good) {
      help = null; keepText(mem, 'mountain', M.text()); keep(); const left = right.some(q => !M.finals.includes(q));
      thinks = true; may();
      return void tell('granny', [T.yes[id], ...left ? [T.more] : []]).then(() => { thinks = false; may(); if (!left) lights(); });
    }
    const n = wrong('switch final'); game.lost(['dfa-complement'], { spot: 'switch' });
    thinks = true; may(); M.blame({ final: id });
    tell('granny', n > 1 ? T.no : T.no[0]).then(() => { M.blame(null); put(); if (n > 2) help = right.find(q => !M.finals.includes(q)); thinks = false; may(); });
  }
  /** Both rings lie: the light, and then the train rolls on by itself. */
  function lights() {
    if (lights.on || mem.lamp) return;
    lights.on = true; may();
    act(null, async s => { await s.wait(.3); room.lamp('mountain', true); game.sound('junction', { x: -46, z: 4 }); await s.wait(1.6); }, LIGHTS).then(async () => {
      game.won(['dfa-complement', 'language-complement'], { spot: 'switch', hard: mem.fails?.['switch final'] ? 1 : 2 }); game.audio.layer('switch', 1, 4);
      did('lamp'); await tell(null, T.done, { shows: [M, M, M, views.driver] });   /* both of them, while she compares them */
      lights.on = false; walks = { x: h.x, z: h.z }; room.train.go('stop');
    });
  }
  /** On the bench, from the signal to here. */
  async function board() {
    if (mem.atSwitch) return void tell('driver', T.again, { shows: [views.driver] });
    if (!await ctx.sit() || !await ctx.blow()) return;
    game.audio.layer('train', 1, 3);
    act(GOALS.switch.ride, () => ctx.ride('switch', { say: [T.road] })).then(async () => {
      if (!ctx.sits()) return;
      stops = true; await tell('driver', T.stops, { shows: [views.driver, views.driver, LIGHTS], between(i) { if (i === T.stops.length - 1) { stops = false; did('atSwitch'); } } }); bench.may = true;
    });
  }
  return {
    goal: () => lights.on || thinks || stops ? null : GOAL.switch(mem, { sits: !!ctx.sits(), here: here(), doubles: M.finals.length, mark: help ? ['mountain', { state: help }] : M.finals.length ? null : ['mountain', { post: true }] }),   /* over the board that says which of the two */
    talk: { granny() { tell('granny', mem.atSwitch ? IDLE.lamps : IDLE.train); }, driver() { if (!mem.atSwitch) return false; tell('driver', T.again); } },
    people: () => ({ granny: mem.atSwitch ? WEST : 'beside' }), view: () => !mem.lamp && mem.atSwitch && (on(M) || on(silo)) ? M : null, board,
    update(dt, time, who, turn) {
      silo.wake(here() || null); M.alone(on(M) && !thinks && !lights.on);   /* the two are read side by side. Held upright a phone comes nearer to the one he works on, as long as nobody speaks of both */
      if (walks && !busy() && !talking() && !near(h, walks, 2)) { walks = null; tell('granny', T.walk); }
      if (!turn || busy() || !mem.atSwitch || lights.on) return;
      if (!heard && !hello.on && !talking() && here() && near(WHO.granny, h, 9)) { hello.on = true; tell('granny', T.hello).then(() => { heard = true; hello.on = false; may(); }); }
      if (heard && !thinks && !talking() && right.every(q => M.finals.includes(q))) lights();   /* he went away in the middle of it */
    },
    load() {
      M.load(mem.lamp ? JSON.stringify({ moves: [], finals: right }) : mem.mountain?.text ?? ''); thinks = stops = lights.on = hello.on = false; help = walks = null; heard = M.finals.length > 0;
      M.blame(null); may();
    },
    get thinks() { return thinks || !!lights.on; }, begun: () => !mem.lamp && M.finals.length > 0, restart() { if (!mem.lamp) { M.clear(); keepText(mem, 'mountain', ''); } }
  };
  function hello() {}
}
