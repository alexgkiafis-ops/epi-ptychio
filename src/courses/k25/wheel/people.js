/* The one who counts the buckets, and the one who has been round more times than his father can count.
   orchard offers the bell and the three places on the bench above the cistern.
   The child rides on the outside seat, climbs onto the wall of the channel, takes a long dive off it and swims back round the leg of the wheel. */
import { ink, pixel } from '../../../engine/ink.js';
import { fades } from '../../../engine/batch.js';
import { person } from '../../../people/people.js';
import { BANK, BOARD, DECK, LEVEL, RATE, WHEEL, flume, here, local, mix } from '../land/far/mill.js';
import { ground } from './ground.js';
import { WATERMAN, LITTLE } from './lines.js';

export const BENCH = { x: 94, y: LEVEL, z: -7.5, yaw: -Math.PI / 2 };
export const BELL = { x: 90.5, y: LEVEL, z: -11.9 };
export const FATHER = { x: BANK[0], y: 1.15, z: BANK[1], yaw: -2.22 };

/* 28/12/2026, «the little kid climbing the wheel and jumping off can walk through objects like when he falls and when he walks out of the lake». His whole trip had to fit into one turn of the wheel, so he swam straight at seven
   metres a second: through the wall of the channel, a leg of the wheel, the bank and the side of the steps. He takes the ninth tray after his own now (LATER), and has time for the way that is there. In wheel metres,
   across and along: round the leg, up the bank where it is low, and round to the foot of the steps. test/wheel.test.js walks it with him against everything solid. */
const LATER = 8, ROUND = WHEEL.period * (1 + LATER / WHEEL.count), SEAT = .63;   /* SEAT: where on the circle his tray is as he steps in */
const RIM = [8, flume(8) + .5, -5.62], DIVE = [9.4, .1, -8.4];
/** A line through these points with its corners cut: at(metres) → [u, v, yaw], and how long it is. */
function lane(points) {
  for (let n = 0; n < 3; n++) points = [points[0], ...points.slice(1).flatMap(([u, v], i) => { const [a, b] = points[i]; return [[mix(a, u, .25), mix(b, v, .25)], [mix(a, u, .75), mix(b, v, .75)]]; }), points.at(-1)];
  const far = [0]; for (let i = 1; i < points.length; i++) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return { long: far.at(-1), at(m) { let i = 1; while (i < far.length - 1 && far[i] < m) i++; const [a, b] = points[i - 1], [u, v] = points[i], k = Math.min(1, (m - far[i - 1]) / (far[i] - far[i - 1])); return [mix(a, u, k), mix(b, v, k), Math.atan2(u - a, v - b)]; } };
}
const swim = lane([[DIVE[0], DIVE[2]], [8.4, -3], [8, 4], [2, 11], [-.6, 13.6]]), bank = lane([[-.6, 13.6], [-2.4, 16], [-3.9, 18.6], [-4, 20.4], [BOARD + .92, 20.4], [BOARD + .92, 19]]);
/** So far on foot, from the water over the bank and up the steps to the edge of the deck. */
const onFoot = m => m < bank.long ? bank.at(m) : [BOARD + .92, 19 - (m - bank.long), Math.PI];
/* When each part begins, in seconds after he has stepped in: tipped out, on the floor of the channel, up on its wall, off it, in the water, on the bank, at the steps, at the edge of the deck, and into the next tray. */
const TIPS = (Math.PI + .045 - SEAT) / RATE, RUNS = TIPS + .56, HOPS = RUNS + 1.2, STANDS = HOPS + .45, JUMPS = STANDS + .9, SWIMS = JUMPS + 2.6, LANDS = SWIMS + swim.long / 4.1, CLIMBS = LANDS + bank.long / 2.7, WAITS = CLIMBS + 17.4 / 3.1, STEPS = ROUND - .4;

/** Where he is, secs after he stepped into the tray q, { u, y } of that moment. */
export function round(secs, q) {
  const t = (secs % ROUND + ROUND) % ROUND, part = (a, b) => (t - a) / (b - a);
  const pos = (u, y, v, yaw, pose = 'idle', lean = 0, ride = false, foot) => {
    const [x, z] = here(u, v);
    return { x, y, z, yaw: WHEEL.yaw + yaw, pose, lean, ride, foot, easy: true };
  };
  if (t < TIPS) return pos(q.u + .92, q.y, .35, -.7, t < 2 ? 'wave' : 'cheer', 0, true);
  if (t < RUNS) {
    const k = part(TIPS, RUNS);
    return pos(mix(1.43, 4.1, k), mix(23, flume(4.1), k) + 1.8 * k * (1 - k), mix(.35, -4.4, k), 2.6, 'cheer', k * .5, true);
  }
  if (t < HOPS) { const u = mix(4.1, 7.5, part(RUNS, HOPS)); return pos(u, flume(u), -4.4, Math.PI / 2); }
  /* Up on the wall of the channel, a look down, and off it. */
  if (t < STANDS) { const k = part(HOPS, STANDS); return pos(mix(7.5, RIM[0], k), mix(flume(7.5), RIM[1], Math.min(1, k * 1.6)) + 1.5 * k * (1 - k), mix(-4.4, RIM[2], Math.max(0, k * 1.5 - .5)), Math.PI * .9, 'cheer', 0, true); }
  if (t < JUMPS) return pos(...RIM, Math.PI * .9, 'wave', 0, true);
  if (t < SWIMS) {
    /* Time enough for the eye, easing into the water: at thirty pictures a second his last step used to span almost a metre. */
    const k = part(JUMPS, SWIMS);
    return pos(mix(RIM[0], DIVE[0], k), mix(RIM[1], DIVE[1], k * k * (2 - k)) + 6 * k * (1 - k), mix(RIM[2], DIVE[2], k), Math.PI * .9, 'cheer', 2 * k, true);
  }
  if (t < LANDS) {
    const m = (t - SWIMS) * 4.1, k = m / swim.long, [u, v, yaw] = swim.at(m), [x, z] = here(u, v);
    /* His head and shoulders are over the water. Out of the splash he comes up in the first metre. */
    return pos(u, Math.max(ground(x, z), mix(DIVE[1], .47 + .05 * Math.sin(3 * m), Math.min(1, m / 1.2))), v, yaw, 'idle', Math.min(1, (swim.long - m) / 3));
  }
  if (t < CLIMBS) { const m = (t - LANDS) * 2.7, [u, v, yaw] = bank.at(m), [x, z] = here(u, v); return pos(u, ground(x, z), v, yaw, 'idle', 0, false, m); }
  /* The front edge of every tread lies on this line, so his foot is never in one (TREADS in ride.js). */
  if (t < WAITS) { const v = mix(19, 1.6, part(CLIMBS, WAITS)); return pos(BOARD + .92, Math.min(DECK, 1.16 + (19 - v) * .16 / .46), v, Math.PI, 'idle', 0, false, bank.long + 19 - v); }
  if (t < STEPS) return pos(BOARD + .92, DECK, 1.6, Math.PI, 'wave', 0, false, bank.long + 17.4);
  const k = part(STEPS, ROUND);
  return pos(BOARD + .92 - .13 * k, DECK + 2.3 * k * (1 - k) + .11 * k, 1.6 - 1.25 * k, Math.PI, 'cheer', 0, true);
}
/** Whoever stands on his way, on the bank, the steps or the deck, he walks round. foot: metres on foot so far. He gives way as he comes and is on his own line again behind him: on the side where he passes anyway, and on the
    steps never into the rail. → how far aside, across and along */
const BERTH = .9, EASES = 1.8;
export function aside(foot, y, who) {
  if (foot === undefined || Math.abs(y - who.y) > 1.3) return [0, 0];
  const [a, b] = local(who.x, who.z); let d = 9, at = 0, u = 0, v = 0;
  for (let i = Math.max(0, Math.ceil((foot - EASES) * 10)); i <= (foot + EASES) * 10; i++) { const m = i / 10, [p, q] = onFoot(m), e = Math.hypot(p - a, q - b); if (e < d) { d = e; at = m; u = p; v = q; } }
  if (d >= BERTH) return [0, 0];
  const k = Math.cos((foot - at) / EASES * Math.PI / 2) ** 2, yaw = onFoot(at)[2];
  /* Between him and the rail there is room for nobody. */
  if (at > bank.long && a > BOARD + .45) return [-(BERTH + u - a) * k, 0];
  return d < .08 ? [Math.cos(yaw) * (BERTH - d) * k, -Math.sin(yaw) * (BERTH - d) * k] : [(u - a) / d * (BERTH - d) * k, (v - b) / d * (BERTH - d) * k];
}
/** The same for all who stand there: two on one side count once, and between two he goes through the middle. */
export const asides = (foot, y, all) => all.reduce((sum, who) => aside(foot, y, who).map((by, i) => by * sum[i] > 0 ? Math.abs(by) > Math.abs(sum[i]) ? by : sum[i] : by + sum[i]), [0, 0]);
/** Which tray is his now, and for how long he has had it, or has been out of it. Everybody's clock says the same. */
export function turnOf(secs) {
  const since = secs - SEAT / RATE, n = Math.floor(since / ROUND), tray = ((-n * LATER) % WHEEL.count + WHEEL.count) % WHEEL.count;
  return { tray, secs: since - n * ROUND };
}

export function family(game, room) {
  const waterman = game.actor({ ...FATHER, id: 'waterman', name: 'Νερουλάς', voice: { like: 'guard', pitch: .86 },
    model: person({ species: 'fish', build: 'broad', top: ['vest', '#395689', '#ebaf49'], bottom: 'trousers', extras: ['cap'], hat: '#c9492f' }) });
  /* His entire course is aboard, even when he dives. Leave his circle off the narrow moving floor. */
  const little = game.actor({ x: -20, y: 1.15, z: 6, id: 'little', name: 'Ο μικρός του', voice: { like: 'mouse', pitch: 1.23 }, world: { solids: [], floor: 0 }, shadow: false,
    model: person({ species: 'fish', build: 'short', top: ['tee', '#f34a25'], bottom: ['shorts', '#305298'], extras: ['cap'], hat: '#ffcb36' }) });
  /* Across the pond their dark silhouettes are what one sees first. Fade the ink over
     the same distance as the figures, or the father's blue vest blends into the bank. */
  for (const { model } of [little, waterman]) {
    const m = model.line.material;
    model.line.material = ink({ line: m.uniforms.line.value, gone: 100 }); m.dispose();
    fades(model.root, 1, 1.65);
  }
  let speaking = null;
  function talk(a, lines) {
    let i = 0;
    return a.spot({ reach: 2.55, when: () => Math.abs(a.y - game.hero.y) < 1.75,
      do: () => game.scene('talk', async s => { speaking = a; try { await s.say(a, lines[i++ % lines.length]); } finally { speaking = null; } }, { free: true }) });
  }
  let diving = false, last = 0; const gives = [0, 0];   /* gives: so far he has stepped aside, across and along */
  return { waterman, little, get speaking() { return speaking; }, spots: [talk(waterman, WATERMAN), talk(little, LITTLE)], update(t) {
    const { tray, secs } = turnOf(Date.now() / 1000), q = round(secs, room.ride.buckets[tray]), most = 4 * Math.min(.1, Math.max(0, t - last)); last = t;
    asides(q.foot, q.y, room.folk?.granny ? [game.hero, room.folk.granny] : [game.hero]).forEach((to, i) => { gives[i] += Math.max(-most, Math.min(most, to - gives[i])); });
    if (q.foot !== undefined) { const [x, z] = here(...gives); q.x += x; q.z += z; }
    if (diving && q.y < .92) room.splash(q);
    diving = q.y > 1 && q.lean > 1;
    little.aboard(q); little.pose(q.pose);
    waterman.pose(t % 13 < 3 ? 'wipe' : t % 2.8 < 1.4 ? 'point' : 'think');
    const eye = game.view.camera.position;
    for (const a of [waterman, little]) {
      const d = Math.hypot(a.x - eye.x, a.y - eye.y, a.z - eye.z) / pixel.reach;
      a.model.root.visible = d < 100;
      a.model.line.visible = a.model.root.visible;
    }
  } };
}

export function orchard(game, room) {
  const title = 'Στη στέρνα', h = game.hero, when = () => h.y >= LEVEL - .25;
  const places = [0, -1, 1].map(by => ({ ...BENCH, x: BENCH.x + .2 * Math.sin(BENCH.yaw), y: LEVEL + .48, z: BENCH.z + by })), open = () => game.free ? game.free(places) : places[0];
  return [{ ...BELL, id: 'bell', title: 'Καμπάνα', verb: 'Χτύπα', reach: 2.35, when, do() { room.ring(); game.sound('race', BELL); } },
    { ...BENCH, places, id: 'bench', title, verb: 'Κάθισε', reach: 1.8, when: () => when() && !!open(), do() {
      const edge = open(); if (!edge) return;
      const walking = () => game.input?.ahead || game.input?.right;
      let ready = !walking();
      function lost() { h.freeze(false); h.act(null); game.frame(null); }
      function rise() { game.board(null); lost(); h.place(edge.x - .86, edge.z, edge.yaw, LEVEL); }
      h.act('seat', Infinity); h.freeze('calm'); game.frame({ yaw: edge.yaw, pitch: .18, reach: 3.8 });
      game.board({ spot: { id: 'up', ...edge, title, verb: 'Σήκω', do: rise }, lost, reads: true, bench: { ...BENCH, length: 2.6 },
        tick() { if (!walking()) ready = true; else if (ready) { rise(); return null; } return edge; } });
    } }];
}
