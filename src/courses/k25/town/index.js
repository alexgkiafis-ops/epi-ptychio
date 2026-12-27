/* Ρολογάδες is open from the start. Nothing here asks for progress in the fields.
   The benches and the plank offer the closest free place. The seat tells the book where its ends are.
   Whoever sat down gets up with a new step, not with the one that brought him there.
   The people keep their own hours even while seen from the other bank. Only start/update restore the plate, show a goal and let them greet grandma.
   story.js queues talk, actions and papers. The task names the work at the bench and oven. play.js chooses the goal and what the telescope turns to, master.js gives the painter and his pile their answers. cuckoo.js lends the baker her clock and the player its drawing. */
import { GRAVITY } from '../../../player/motor.js';
import { slices } from '../../../game/next.js';
import { createEyepiece } from '../land/eyepiece.js';
import { LANDMARKS, STANDS, toRegion } from '../land/country.js';
import { WHEEL } from '../land/far/mill.js';
import { createBreath } from '../../../game/breath.js';
import { createGranny } from '../granny.js';
import { createRoom } from './room.js';
import { createStory } from '../story.js';
import { createCuckoo } from './cuckoo.js';
import { atMaster } from './master.js';
import { goal, sights } from './play.js';
import { HELD, stack } from './plate.js';
import { LINES, PLATE } from './lines.js';
import { HOUSES, inside as housed, street } from './plan.js';
import { residents, air } from './life.js';
import { BENCHES, GLASS, PLANK, ROOFS, RUNOUT } from './square.js';
import { createNotice } from './notice.js';
import { DECK, FAIR, HORSES, RING, SADDLE } from './carousel.js';
import { PILE, SHADE } from './workshops.js';

const SHOPS = HOUSES.filter(h => h.shop);
const at = ([x, y, z]) => ({ x, y, z });
/* Γιαγιά goes with him along the road, the lanes, the stairs and the square, and on the lids of the two lower rows, for those are the edge of the street above them, with the benches and the telescope. Not on
   any other roof, a scaffold or a wooden horse, and into no shop: there is room for one, and the lens looks in through the door. */
function may(h) {
  const home = housed(h.x, h.z), floor = !home ? street(h.x, h.z) : home.row !== undefined && h.y > home.top - 1 ? home.top : -9;
  return h.y < floor + .55;
}
const posts = h => { const s = SHOPS.find(s => s === housed(h.x, h.z) && h.y < s.y + 1); return s ? [2.5, -2.5].map(d => ({ x: s.x + d, z: s.z + s.k * d + 1.3 })) : []; };

/* The telescope of the square, as the one on the hill of the village (land/eyepiece.js). One looks from its objective, so that the lens never passes through the rail or sees
   the brass barrel from within. The end of the tube is the town's own: a shade, a ring of brass, the dark. */
export const EYE = { x: 19.3, y: 15.43, z: 5.32 };
const rim = (g, w, h, y, open) => { for (const [out, colour] of [[1, '#312439aa'], [1.03, '#a47144'], [1.06, '#120f16']]) { g.fillStyle = colour; g.beginPath(); g.rect(0, 0, w, h); g.arc(w / 2, h * y, open * out, 0, Math.PI * 2, true); g.fill('evenodd'); } };
const far = (x, y, z) => toRegion('k25/town', { x, y, z });
/** What it turns to, from the east to the west (sights() of play.js says which of them, and what is thought there): a point of the country in the metres of the town, and from
    so many metres under it to so many over it. Each was looked at through the tube.
    wheel: its axle. train: where it stands before the red light of the station, a little towards its engine, for a mill stands before its last wagon.
    station: its foot. The long roof of the store hides its ground floor and the train at its platform, so one looks at what stands over that roof: the upper floor, the tiles, the smoke.
    light: the foot of the lighthouse, and one looks at its upper half, for a mill stands before the lower. tower: its foot on the rock. */
export const SIGHTS = {
  wheel: { at: far(WHEEL.x, WHEEL.y, WHEEL.z), span: [-13.5, 13.5] }, train: { at: far(STANDS[0] + 4, 1, LANDMARKS.train.z), span: [-8, 13] },
  station: { at: far(LANDMARKS.station.x, LANDMARKS.station.y, LANDMARKS.station.z), span: [3, 12] },
  light: { at: far(LANDMARKS.lighthouse.x, LANDMARKS.lighthouse.y, LANDMARKS.lighthouse.z), span: [5, 29] }, tower: { at: far(LANDMARKS.tower.x, LANDMARKS.tower.y, LANDMARKS.tower.z), span: [-30, 128] }
};

/* The lens of whoever rides: under the canopy, whose fringe would hide the square, and from every horse as high, over the head of the one behind */
const RIDES = i => ({ reach: 2.43, across: 2.6, pitch: .18, up: 2.68 - HORSES[i].high - SADDLE });
/* On and off a horse he hops, in so many seconds. OFFSIDE: so far out he gets off, clear of every horse that comes after. Whoever leaves the lens alone for AGAIN seconds has it behind him again. */
const HOP = .42, OFFSIDE = .85, AGAIN = 1.1, PAUSE = 1;
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), ease = k => k * k * (3 - 2 * k);

export async function createPlace(game, more) {
  const room = await createRoom(game, more), spots = [], h = game.hero;
  const WHO = {}, marks = { bridge: { x: 64, y: 2.6, z: 96 }, pile: { ...PILE, y: 15.6 } };
  const point = id => { if (story.talking) return null; if (typeof id === 'object') return id; const a = WHO[id]; return a ? { x: a.x, y: a.y + (id === 'master' ? 3.36 : a.tall + .5), z: a.z } : marks[id] ?? null; };
  const story = createStory(game, WHO, { camera, point, occupied: () => !!seat, release: () => bird.leaveTalk(), linger: false, always: true });
  const pop = await residents(game, room, spots, story), breeze = air(room), lad = pop.all.find(q => q.id === 'lad');
  const granny = createGranny(game, { name: 'k25/town', scene: room.scene, world: room.world, lines: () => bird.line() ?? (game.shared.plate === 1 && h.y > 13 ? LINES.granny : PLATE.granny[game.shared.plate - 1] ?? LINES.granny),   /* up on the square she does not tell him that the painter is on the square */
     may, posts, talks: () => pop.speaking, wanted: () => WHO[story.want] ?? null, decks: [{ to: 'k25/plain', x: 64, z: 96.1, w: 2.5, d: 3.7 }] });
  Object.assign(WHO, pop.actors, { granny: granny.who });
  spots.push(granny.spot, atMaster(game, room, pop, granny, story));
  let looks = false, seat = null, inside, rolled = 0, next = 1;   /* rolled, next: how far the carousel has gone since it creaked, and when it does again */
  const breath = createBreath(game, () => ['calm']);
  function stand() {
    if (!seat) return;
    game.board(null); h.freeze(false); h.act(null); h.place(seat.x, seat.z, seat.yaw, seat.y); seat = null;
  }
  /* The step that brought him to a seat cannot take him off it. */
  function onFootAgain() {
    const walking = () => game.input?.ahead || game.input?.right;
    let ready = !walking();
    return () => { if (!walking()) ready = true; else return ready; };
  }
  /* 27/12/2026, «take out my book when sitting on a bench too». A metre between readers. Leave the residents their places too.
     The game lens can pass over the seat. The lower eye of a reader behind it sees the wooden back. */
  function sit(id, title, [x, y, z, yaw = 0], length, offsets, raise = .47) {
    /* 27/12/2026. Leave the backrest behind the satchel and tail. A plank has no back. */
    const u = Math.cos(yaw), v = Math.sin(yaw), front = raise ? .2 : 0;
    const places = offsets.map(d => ({ x: x + u * d + front * v, y: y + raise, ground: y, z: z - v * d + front * u, yaw }));
    const open = () => game.free ? game.free(places) : places[0];
    spots.push({ id, places, title, verb: 'Κάθισε', x, y, z, w: Math.max(.64, length * Math.abs(u)), d: Math.max(.64, length * Math.abs(v)), reach: 1.54, when: () => !!open(), do() {
      const edge = open(); if (!edge) return;
      const leave = onFootAgain();
      seat = { x: h.x, y: h.y, z: h.z, yaw: h.yaw };
      h.act('seat', Infinity); h.freeze('calm');
      game.board({ tick() {
        if (leave()) { stand(); return null; }
        return edge;
      }, lost() { seat = null; }, reads: true, bench: { x, y, z, yaw, length },
        spot: { id: 'stand', ...edge, verb: 'Σήκω', title, do: stand } });
    } });
  }
  /* 27/12/2026. The donkey and turtle sit at the west end (rounds.js). Friends share the other end. */
  for (const [i, pt] of BENCHES.entries()) sit('bench-' + i, 'Παγκάκι', pt, i ? 2.4 : 4.6, i ? [-.5, .5] : [.13, 1.13, 2.13]);
  for (const [i, pt] of ROOFS.entries()) sit('roof-' + i, 'Παγκάκι', pt, 1.7, [-.5, .5]);
  sit('plank', 'Μαδέρι', PLANK, RUNOUT[3], [-.5, .5, -1.5, 1.5], 0);
  /* The carousel: on whichever horse is before him, and round with it. The lens goes round as the horse does, so that all that moves is the square, and the mouse still turns it. */
  const { fair } = room, before = () => fair.nearest(h.x + Math.sin(h.yaw) * .6, h.z + Math.cos(h.yaw) * .6), bear = pop.actors.bear;
  function ride() {
    const i = before(), leave = onFootAgain(); let from = { x: h.x, y: h.y, z: h.z, yaw: h.yaw }, to = null, t = 0;
    seat = from;
    h.act('seat', Infinity); h.freeze('calm'); game.frame(RIDES(i), .9);
    game.motor.slung = true;   /* the pole of the horse is right before his breast: the whistle hangs on his back meanwhile */
    const off = () => {
      if (to) return;
      /* Beside his horse on the platform, a little on, as he still has its speed. Not on the keeper's feet. From where he is by now: he may have thought better of it half way up */
      const s = fair.seat(i), a = s.yaw - Math.PI / 2, round = by => ({ x: FAIR[0] + Math.sin(a + by) * (RING + OFFSIDE), z: FAIR[2] + Math.cos(a + by) * (RING + OFFSIDE) }), on = fair.pace * HOP;
      const free = [on, on + .2, on - .2, on + .4, on - .4].map(round).find(p => Math.hypot(p.x - bear.x, p.z - bear.z) > .8) ?? round(on);
      from = { x: h.x, y: h.y, z: h.z, yaw: h.yaw }; to = { ...free, y: FAIR[1] + DECK, yaw: s.yaw }; seat = to; t = 0; game.motor.slung = false; h.act(null); game.frame(null, .7);
    };
    game.board({ around: room.world, carry: () => ({ ...fair.seat(i), under: FAIR[1] + DECK }), lost() { seat = null; }, spot: { id: 'stand', x: FAIR[0], z: FAIR[2], verb: 'Κατέβα', title: 'Καρουζέλ', do: off },
      tick(dt) {
        room.turn(); t += dt;
        if (!to && leave() && t > HOP) off();
        const s = to ?? fair.seat(i), k = Math.min(1, t / HOP), e = ease(k), lens = game.camera;
        if (to && k === 1) { stand(); return null; }
        if (lens && !to) { lens.yaw += fair.by; if (lens.idle > AGAIN) lens.yaw += Math.sin(turn(lens.yaw, s.yaw)) * 1.5 * dt; }
        const y = from.y + (s.y - from.y) * e + .8 * k * (1 - k);
        return { x: from.x + (s.x - from.x) * e, y, z: from.z + (s.z - from.z) * e, yaw: from.yaw + turn(from.yaw, s.yaw) * e, under: Math.min(y, FAIR[1] + DECK) };
      } });
  }
  const horse = () => fair.seat(before());
  spots.push({ id: 'horse', title: 'Καρουζέλ', verb: 'Κάθισε', get x() { return horse().x; }, get z() { return horse().z; }, y: FAIR[1] + DECK, w: .5, d: .5, reach: 1.6, do: ride });
  const glass = createEyepiece(game, { rim, blinks: true });
  spots.push({ id: 'glass', title: 'Κιάλι', verb: 'Κοίτα', ...at(GLASS), w: .5, d: .5, reach: 1.55, async do() {
    looks = true;
    try { await game.scene('telescope', s => glass.look(s, EYE, sights(game.shared.plate, game.shared.lit).map(t => ({ ...SIGHTS[t.at], text: t.text })), at(GLASS)), { always: true, free: true }); } finally { looks = false; spoken = game.time; }
  } });
  const rest = slices(game.breathe); await rest();
  const bird = await createCuckoo(game, room, pop, granny, story, spots, rest); await rest();
  const notice = createNotice(game);
  const ring = (id, x, y, z) => spots.push({ id, x, y, z, w: .3, d: .3, reach: 1.3, verb: 'Χτύπα', title: 'Καμπανάκι',
    do() { h.act('peck'); game.sound('bell', { x, y: y + 1.72, z }); } });
  for (const { id, x, y, z } of SHOPS) ring('bell-' + id, x + 1.54, y, z + .32);

  /* The E that closed the last line is often pressed once too often, as in the plain: for a second nobody begins anew. */
  let spoken = -9;
  for (const s of spots) {
    const { when } = s;
    s.when = () => !bird.blocked && !story.busy() && !story.talking && game.time - spoken > PAUSE && (!when || when()); }
  let framed = null, shape = 0, shopView = null;
  function camera() {
    const v = story.doing?.film ? framed : story.paper ? story.paper.view : story.shown ?? story.doing?.view ?? bird.view ?? shopView;
    if (v === framed && (typeof v !== 'function' || shape === innerWidth / innerHeight)) return;
    if (typeof v === 'function') shape = innerWidth / innerHeight;
    game.frame(story.picture(v), v && v !== shopView ? .01 : .35); framed = v;
  }
  const alive = (dt, time, who, here) => { room.update(dt, time); bird.alive(dt, time, who, here); pop.tick(dt, who, here && granny.here ? granny.who : null); breeze(time, lad.time); };
  return {
    task: () => [game.shared.plate, game.mem.baker, game.mem.called, game.mem.sings, game.mem.took].join('/'),
    ...room, spots, mood: 'silence', sounds: new URL('./sounds.js', import.meta.url), leave: { to: 'k25' },
    start(from, how) {
      story.clear(); spoken = -9; looks = false; game.goal?.(null); pop.place(); pop.visit(); granny.start(from, how); bird.start(); breath.start();
      if (game.shared.plate === 2) h.carry(room.sign, HELD);
      else if (game.shared.plate !== 3) stack(room, PILE);
      else room.sign.removeFromParent();
      /* Whoever was sent up here before the plain said where its train stands (lit.stands, plain/index.js): the driver spoke to him at the platform, so it is there, and not outside the station, where the far country would draw it */
      const { shared } = game; if (shared.plate && !shared.lit?.stands) { shared.lit = { ...shared.lit, stands: 1 }; game.keep(); }
    },
    dress() { pop.place(); bird.start(); }, alive(dt, time, who) { alive(dt, time, who); granny.alive(dt, who); },
    probe: { bird, room, pop, granny, WHO, story, get talking() { return story.talking; }, get speaker() { return story.speaker; }, get shown() { return story.shown; }, get asks() { return story.asks; } },
    begun: () => granny.here && bird.design.begun() ? { name: 'Ξεκίνα αυτή τη μηχανή από την αρχή', sub: 'φεύγουν μόνο τα βέλη που έβαλες' } : null, restart() { bird.design.restart(); },
    stop() { game.goal?.(null); bird.stop(); if (seat || framed) game.frame(null); stand(); inside = framed = shopView = null; if (h.carrying === room.sign) h.carry(null); },
    update(dt, time, who) {
      alive(dt, time, who, true); granny.update(dt); breath.tick(dt);
      if (story.talking) spoken = game.time;
      /* The open goal would hide his hands on a small screen while the camera is at the bench. */
      const taking = story.busy() && h.carrying === room.sign;
      notice.show(h.y);
      glass.fit(); bird.update(dt); story.goal(dt, () => !taking && !looks && (bird.goal() ?? goal(game.mem, game.shared.plate) ?? { text: 'Πέρνα τη γέφυρα για τον Κάμπο', at: 'bridge' }));   /* nor does its arrow hang in the black round the picture of the telescope */
      /* Its wood is heard while it goes, now and then, and from near only */
      if (fair.pace > .08 && (rolled += fair.by) > next) { rolled = 0; next = 1.7 + Math.random() * 1.6; game.sound('turns', { x: FAIR[0], z: FAIR[2], far: 5, rate: .86 + .22 * fair.pace }); }
      const shop = SHOPS.find(p => Math.abs(h.x - p.x) < 1.8 && h.z <= p.z + (inside === p ? .55 : -.02) && h.z > p.z - 4.1 && Math.abs(h.y - p.y) < 2);
      if (inside !== shop) shopView = shop ? { from: { x: shop.x, y: shop.y + 1.97, z: shop.z + 4.4 }, at: { x: shop.x, y: shop.y + 1.32, z: shop.z - 1.8 }, across: .5 } : null;
      inside = shop; camera();
    },
    on: { land() {
      if (Math.abs(h.y - SHADE.y) < .05 && Math.abs(h.x - SHADE.x) < 2.7 && Math.abs(h.z - SHADE.z) < 1.55) h.push(0, Math.sqrt(4 * GRAVITY), 4.6);
    } }
  };
}
