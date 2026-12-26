/* Ρολογάδες is open from the start. Nothing here asks for progress in the fields.
   The people keep their own hours even while seen from the other bank. Only start/update restore the plate, show a goal and let them greet grandma.
   story.js queues talk, actions and papers as in the plain. play.js chooses the goal, master.js gives the painter and his pile their answers. cuckoo.js lends the baker her clock and the player its drawing. */
import { GRAVITY } from '../../../player/motor.js';
import { slices } from '../../../game/next.js';
import { pixel } from '../../../engine/ink.js';
import { createBreath } from '../../../game/breath.js';
import { createGranny } from '../granny.js';
import { createRoom } from './room.js';
import { createStory } from '../story.js';
import { createCuckoo } from './cuckoo.js';
import { atMaster } from './master.js';
import { goal } from './play.js';
import { HELD, stack } from './plate.js';
import { LINES, PLATE } from './lines.js';
import { HOUSES, inside as housed, street } from './plan.js';
import { residents, air } from './life.js';
import { BENCHES, GLASS, PLANK } from './square.js';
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

/* Like the telescope in the village, a much narrower angle, with the rim of the eyepiece left in view.
   Look from the objective, so the lens never passes through the rail or sees the brass barrel from within. */
function telescope(game) {
  return game.scene('telescope', async s => {
    const { camera } = game.view, tube = document.createElement('canvas'), from = { x: 19.3, y: 15.43, z: 5.32 };
    tube.style.cssText = 'position:fixed;inset:0;pointer-events:none';
    const zoom = (n, k) => {
      const { width: w, height: h } = game.view, g = tube.getContext('2d');
      camera.zoom = n; camera.updateProjectionMatrix(); pixel.value = 2 * Math.tan(camera.fov * Math.PI / 360) / h / n;
      if (!k) return tube.remove();
      const view = document.getElementById('view');
      if (!tube.isConnected) view.after(tube);
      tube.width = w; tube.height = h; tube.style.width = view.style.width; tube.style.height = view.style.height;
      const r = Math.min(h, w) * .437 * k + Math.hypot(w, h) * .56 * (1 - k);
      for (const [d, col] of [[0, '#312439aa'], [4, '#a47144'], [8, '#120f16']]) {
        g.fillStyle = col; g.beginPath(); g.rect(0, 0, w, h); g.arc(w / 2, h / 2, r + d, 0, Math.PI * 2, true); g.fill('evenodd');
      }
    };
    try {
      for (const [x, y, z, mag] of [[54, 9.69, 170, 4], [174, 12, 174, 5]]) {
        const n = camera.zoom, secs = n === 1 ? .85 : 1.8, f = 4 / Math.hypot(x - from.x, y - from.y, z - from.z);
        s.look({ from, at: { x: from.x + (x - from.x) * f, y: from.y + (y - from.y) * f, z: from.z + (z - from.z) * f }, across: .5 }, { secs });
        await s.wait(secs, k => zoom(n + (mag - n) * k - (n > 1 ? 3 * Math.sin(Math.PI * k) : 0), n === 1 ? k : 1));
        await s.wait(2.6);
      }
      s.look(null, { secs: .8 }); await s.wait(.8, k => zoom(5 - 4 * k, 1 - k));
    } finally { zoom(1, 0); }
  }, { always: true });
}

/* The lens of whoever rides: under the canopy, whose fringe would hide the square, and from every horse as high, over the head of the one behind */
const RIDES = i => ({ reach: 2.6, across: 2.6, pitch: .18, up: 2.68 - HORSES[i].high - SADDLE });
/* On and off a horse he hops, in so many seconds. OFFSIDE: so far out he gets off, clear of every horse that comes after. Whoever leaves the lens alone for AGAIN seconds has it behind him again. */
const HOP = .42, OFFSIDE = .85, AGAIN = 1.1, PAUSE = 1;
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), ease = k => k * k * (3 - 2 * k);

export async function createPlace(game, more) {
  const room = await createRoom(game, more), spots = [], h = game.hero;
  const WHO = {}, marks = { bridge: { x: 64, y: 2.6, z: 96 }, pile: { ...PILE, y: 15.6 } };
  const point = id => { if (story.talking) return null; if (typeof id === 'object') return id; const a = WHO[id]; return a ? { x: a.x, y: a.y + (id === 'master' ? 3.36 : a.tall + .5), z: a.z } : marks[id] ?? null; };
  const story = createStory(game, WHO, { camera, point, occupied: () => !!seat, linger: false, always: true });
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
  function sit(id, title, [x, y, z, yaw = 0], raise = .47) {
    spots.push({ id, title, verb: 'Κάθισε', x, y, z, w: 1.1, d: .64, reach: 1.54, do() {
      seat = { x: h.x, y: h.y, z: h.z, yaw: h.yaw };
      h.act('seat', Infinity); h.freeze('calm');
      game.board({ tick() {
        if (game.input?.ahead || game.input?.right) { stand(); return null; }
        return { x, y: y + raise, ground: y, z, yaw };
      }, lost() { seat = null; },
        spot: { id: 'stand', x, z, verb: 'Σήκω', title, do: stand } });
    } });
  }
  for (const [i, [x, ...rest]] of BENCHES.entries()) sit('bench-' + i, 'Παγκάκι', [i ? x : x + 1.47, ...rest]);
  sit('plank', 'Μαδέρι', PLANK, 0);
  /* The carousel: on whichever horse is before him, and round with it. The lens goes round as the horse does, so that all that moves is the square, and the mouse still turns it. */
  const { fair } = room, before = () => fair.nearest(h.x + Math.sin(h.yaw) * .6, h.z + Math.cos(h.yaw) * .6), bear = pop.actors.bear;
  function ride() {
    const i = before(); let from = { x: h.x, y: h.y, z: h.z, yaw: h.yaw }, to = null, t = 0;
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
    game.board({ around: room.world, lost() { seat = null; }, spot: { id: 'stand', x: FAIR[0], z: FAIR[2], verb: 'Κατέβα', title: 'Καρουζέλ', do: off },
      tick(dt) {
        room.turn(); t += dt;
        if (!to && t > HOP && (game.input?.ahead || game.input?.right)) off();
        const s = to ?? fair.seat(i), k = Math.min(1, t / HOP), e = ease(k), lens = game.camera;
        if (to && k === 1) { stand(); return null; }
        if (lens && !to) { lens.yaw += fair.by; if (lens.idle > AGAIN) lens.yaw += Math.sin(turn(lens.yaw, s.yaw)) * 1.5 * dt; }
        const y = from.y + (s.y - from.y) * e + .8 * k * (1 - k);
        return { x: from.x + (s.x - from.x) * e, y, z: from.z + (s.z - from.z) * e, yaw: from.yaw + turn(from.yaw, s.yaw) * e, under: Math.min(y, FAIR[1] + DECK) };
      } });
  }
  const horse = () => fair.seat(before());
  spots.push({ id: 'horse', title: 'Καρουζέλ', verb: 'Κάθισε', get x() { return horse().x; }, get z() { return horse().z; }, y: FAIR[1] + DECK, w: .5, d: .5, reach: 1.6, do: ride });
  spots.push({ id: 'glass', title: 'Κιάλι', verb: 'Κοίτα', ...at(GLASS), w: .5, d: .5, reach: 1.55, async do() { looks = true; try { await telescope(game); } finally { looks = false; } } });
  const rest = slices(game.breathe); await rest();
  const bird = await createCuckoo(game, room, pop, granny, story, spots, rest); await rest();
  const ring = (id, x, y, z) => spots.push({ id, x, y, z, w: .3, d: .3, reach: 1.3, verb: 'Χτύπα', title: 'Καμπανάκι',
    do() { h.act('peck'); game.sound('bell', { x, y: y + 1.72, z }); } });
  for (const { id, x, y, z } of SHOPS) ring('bell-' + id, x + 1.54, y, z + .32);

  /* The E that closed the last line is often pressed once too often, as in the plain: for a second nobody begins anew. */
  let spoken = -9;
  for (const s of spots) { const { when } = s; s.when = () => !bird.blocked && !story.busy() && !story.talking && game.time - spoken > PAUSE && (!when || when()); }
  let framed = null, shape = 0, shopView = null;
  function camera() {
    const v = story.doing?.film ? framed : story.paper ? story.paper.view : story.shown ?? story.doing?.view ?? bird.view ?? shopView;
    if (v === framed && (typeof v !== 'function' || shape === innerWidth / innerHeight)) return;
    if (typeof v === 'function') shape = innerWidth / innerHeight;
    game.frame(story.picture(v), v && v !== shopView ? .01 : .35); framed = v;
  }
  const alive = (dt, time, who, here) => { room.update(dt, time); bird.alive(dt, time, who, here); pop.tick(dt, who, here && granny.here ? granny.who : null); breeze(time, lad.time); };
  return {
    ...room, spots, mood: 'silence', sounds: new URL('./sounds.js', import.meta.url), leave: { to: 'k25' },
    start(from, how) {
      story.clear(); spoken = -9; looks = false; game.goal?.(null); pop.place(); pop.visit(); granny.start(from, how); bird.start(); breath.start();
      if (game.shared.plate === 2) h.carry(room.sign, HELD);
      else if (game.shared.plate !== 3) stack(room, PILE);
      else room.sign.removeFromParent();
    },
    dress() { pop.place(); bird.start(); }, alive(dt, time, who) { alive(dt, time, who); granny.alive(dt, who); },
    probe: { bird, room, pop, granny, WHO, story, get talking() { return story.talking; }, get speaker() { return story.speaker; }, get shown() { return story.shown; }, get asks() { return story.asks; } },
    begun: () => granny.here && bird.design.begun() ? { name: 'Ξεκίνα αυτή τη μηχανή από την αρχή', sub: 'φεύγουν μόνο τα βέλη που έβαλες' } : null, restart: bird.design.restart,
    stop() { bird.stop(); if (seat || framed) game.frame(null); stand(); inside = framed = shopView = null; if (h.carrying === room.sign) h.carry(null); },
    update(dt, time, who) {
      alive(dt, time, who, true); granny.update(dt); breath.tick(dt);
      if (story.talking) spoken = game.time;
      /* The open goal would hide his hands on a small screen while the camera is at the bench. */
      const taking = game.shared.plate === 1 && h.carrying === room.sign;
      bird.update(dt); story.goal(dt, () => !taking && !looks && (bird.goal() ?? goal(game.mem, game.shared.plate)));   /* nor does its arrow hang in the black round the picture of the telescope */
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
