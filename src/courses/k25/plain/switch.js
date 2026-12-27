/* Where the lines part (docs/places/plain.md, 2, line 5): one light burns, the other does not. Two drawings lie side by side, the same circles and the same arrows. To the silo go the trains with nothing but goods,
   to the Mountain all others: so whatever is double on the right is single on the left, and what is single there is double here. As soon as both rings lie the light comes on, and the train rolls on to the
   stop by itself. The lesson restores the drawings and the light. The driver's directions only make sense before departure. Afterwards a step onto > starts either drawing and the other reads the same word. A station of the way as the header of index.js has them. */
import { MOUNTAIN, SILO, placed } from '../land/floor-plain.js';
import { SENTENCES, createFloor } from '../land/floor.js';
import { GOAL, RIGHT, keepText } from './play.js';

/* Both lights on their post */
const LIGHTS = { from: { x: -38.5, y: 3.4, z: 8.6 }, at: { x: -46, y: 3.8, z: 4 }, across: 6 };

export function createSwitch(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: { SWITCH: T, GOALS, IDLE }, tell, act, lay, on, near, wrong, busy, talking, keep, did, bench, views } = ctx;
  const { lessons } = ctx;
  lessons.add('granny', { mountain: q => T.yes[q], more: T.more, complement: T.done, closure: T.walk });
  lessons.add('driver', { stops: T.stops });
  lessons.add('granny', { junction: T.hello });
  lessons.moment('stops', { goal: GOALS.switch.there, place: () => ({ x: room.train.STANDS.switch + 3, z: 8.2, y: 1, yaw: Math.PI }), views: { junction: views.driver, goods: views.driver, light: LIGHTS } });
  const silo = lay(createFloor(game, placed(SILO, room.floors.toSilo), { y: 1 }), 'toSilo');
  const M = lay(createFloor(game, placed(MOUNTAIN, room.floors.toMountain), { y: 1, yours: { finals: true }, says: SENTENCES, also: [silo], on: { final: ringed } }), 'mountain'), right = RIGHT.mountain.finals;
  const between = { x: -62.6, y: 1, z: 17.6, yaw: -Math.PI / 2, watch: d => M.inside(h.x, h.z, d) || silo.inside(h.x, h.z, d) };
  lessons.moment('junction mountain more complement closure', { goal: GOALS.switch.there, view: M, place: () => between });
  lessons.moment('junction', { once: true, finish: () => may() });
  lessons.moment('complement', {
    directions: ['stop'], views: { stop: views.driver },
    before() { room.lamp('mountain', true); },
    finish() { lights.on = false; if (!lessons.returning) walks = { x: h.x, z: h.z }; room.train.go('stop'); }
  });
  const heard = () => lessons.heard('junction') || M.finals.length > 0;
  let mine = false, thinks = false, help = null, walks = null, stops = false;   /* stops: the driver says where they are. walks: where he was when the light came on: she says the rest of it while he goes on */
  const here = () => M.inside(h.x, h.z, 1.5) || silo.inside(h.x, h.z, 1.5), may = () => { M.may(mem.atSwitch && !mem.lamp && heard() && !thinks && !lights.on ? { arrows: false, centre: 'final', to: M.machine.states.map(q => q.id ?? q).filter(q => !M.finals.includes(q)) } : null); M.hint(help && !thinks ? { state: help } : null); };

  function ringed(id) {   /* a circle that is double stays double: may */
    if (mine) return;
    const put = () => { mine = true; M.put('final', id); mine = false; }, good = right.includes(id);
    if (good) {
      help = null; keepText(mem, 'mountain', M.text()); const left = right.some(q => !M.finals.includes(q));
      lessons.owe('mountain:' + id, ...left ? ['more'] : ['complement', 'closure']);
      if (!left) lit();
      thinks = true; may();
      return void lessons.read('mountain:' + id).then(() => lessons.read('more')).then(() => { thinks = false; may(); if (!left) lights(); });
    }
    const n = wrong('switch final'); game.lost(['dfa-complement'], { spot: 'switch' });
    thinks = true; may(); M.blame({ final: id });
    tell('granny', n > 1 ? T.no : T.no[0]).then(() => { M.blame(null); put(); if (n > 2) help = right.find(q => !M.finals.includes(q)); thinks = false; may(); });
  }
  /** Both rings lie: the light, and then the train rolls on by itself. */
  function lit() {
    did('lamp'); game.won(['dfa-complement', 'language-complement'], { spot: 'switch', hard: mem.fails?.['switch final'] ? 1 : 2 });
  }
  function lights() {
    if (lights.on) return;
    if (!mem.lamp) lit();
    lights.on = true; may();
    act(null, async s => { await s.wait(.3); room.lamp('mountain', true); game.sound('junction', { x: -46, z: 4 }); await s.wait(1.6); }, LIGHTS).then(async () => {
      game.audio.layer('switch', 1, 4);
      await lessons.read('complement');
    });
  }
  /** On the bench, from the signal to here. */
  async function board() {
    if (mem.atSwitch) return void tell('driver', T.again, { shows: [views.driver] });
    if (!await ctx.sit() || !await ctx.blow()) return;
    game.audio.layer('train', 1, 3);
    act(GOALS.switch.ride, () => ctx.ride('switch', { say: [T.road] })).then(async () => {
      if (!ctx.sits()) return;
      stops = true; did('atSwitch'); await lessons.say('stops'); stops = false; bench.may = true;
    });
  }
  /* Only the drawing under his feet takes his steps. The other shows its answer beside it. */
  let previous = null, walking = null, shown = '';
  const chip = ctx.word('', { name: 'Λέξη' }), end = ctx.button('Τέλος λέξης', both, { key: 'KeyT' }), wipe = ctx.button('Σβήσε τη λέξη', start, { key: 'KeyX' });
  function start() { ctx.panel(null); walking.walk(null); (walking === M ? silo : M).light(null).lamp(null); }
  function both() {
    const r = walking.end();
    if (r) act(null, () => (walking === M ? silo : M).run(r.word, { fast: () => true }), M);
  }
  function walk() {
    const f = on(M) ? M : on(silo) ? silo : null, at = f?.over === 'engine' ? f : null;
    const enter = at && previous !== at; previous = at;
    if (walking && walking !== f) { walking.rest(); walking = null; ctx.panel(null); }
    if (!mem.lamp || room.train.at !== 'stop' || room.train.moving || busy()) return;
    if (enter && (!walking || walking.reading?.over)) { walking = f; start(); }
    const r = walking?.reading;
    if (!r?.ready) return;
    if (r.word !== shown) chip.set(shown = r.word);
    end.disabled = r.over || !!r.led; wipe.disabled = !r.word && !r.over;
    ctx.panel('switch-word', () => ctx.row(chip, end, wipe));
  }
  return {
    practice: () => walking && M,
    spots: [silo, M].map((f, i) => ({ id: i ? 'look-mountain' : 'look-silo', get x() { return h.x; }, get z() { return h.z; }, reach: 1, verb: 'Κοίτα', title: i ? 'Σχέδιο για το Βουνό' : 'Σχέδιο για το σιλό',
      when: () => walking === f && !f.reading?.ready, do: () => tell(null, ctx.lines.LOOKS.start) })),
    goal: () => stops ? false : lights.on || thinks ? null : GOAL.switch(mem, { sits: !!ctx.sits(), here: here(), doubles: M.finals.length, mark: help ? ['mountain', { state: help }] : M.finals.length ? null : ['mountain', { post: true }] }),   /* over the board that says which of the two */
    talk: { granny() { tell('granny', mem.atSwitch ? IDLE.lamps : IDLE.train); }, driver() { if (!mem.atSwitch) return false; tell('driver', T.again); } },
    people: () => ({ granny: mem.atSwitch ? between : 'beside' }), view: () => !mem.lamp && mem.atSwitch && (on(M) || on(silo)) ? M : null, board,
    update(dt, time, who, turn) {
      silo.wake(here() || null); M.alone(!mem.lamp && on(M) && !thinks && !lights.on);   /* the two are read side by side. Held upright a phone comes nearer to the one he works on, as long as nobody speaks of both */
      if (walks && !busy() && !talking() && !near(h, walks, 2)) { walks = null; lessons.read('closure'); }
      walk();
      if (!turn || busy() || !mem.atSwitch || mem.lamp || lights.on) return;
      if (!heard() && !talking() && here() && (near(WHO.granny, h, 9) || near(WHO.granny, between, 2))) lessons.say('junction');
      if (heard() && !thinks && !talking() && right.every(q => M.finals.includes(q))) lights();   /* he went away in the middle of it */
    },
    load() {
      previous = walking = null; silo.rest(); M.rest();
      M.load(mem.lamp ? JSON.stringify({ moves: [], finals: right }) : mem.mountain?.text ?? ''); thinks = stops = lights.on = false; help = walks = null;
      M.blame(null); may();
    },
    get thinks() { return thinks || !!lights.on; }, begun: () => !mem.lamp && M.finals.length > 0, restart() { if (!mem.lamp) { lessons.forget('junction mountain more complement closure'); M.clear(); keepText(mem, 'mountain', ''); } }
  };
}
