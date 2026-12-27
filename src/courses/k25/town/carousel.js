/* The carousel on the square, and its keeper. He turns it with his hands: twice round, and then he sits down (lines.js, 'bear').
   Both go by one timetable and by the clock of the world, so friends who play at the same time see the same horse at the same place.
   Only numbers here, no three.js: fair.js builds it, life.js moves him, index.js lets one ride.

   Angles go round the middle as three.js turns rotation.y: 0 is south, a quarter is east, and the horses look where they grow. */
export const TAU = Math.PI * 2;
const DEG = TAU / 360, clamp = k => Math.min(1, Math.max(0, k)), mix = (a, b, k) => a + (b - a) * k, soft = k => (k = clamp(k), k * k * (3 - 2 * k));

export const FAIR = [-13, 14, -10], DECK = .19, EDGE = 4.06, RING = 2.87;   /* the middle on the pavement, how high the platform is and how wide, how far out the horses go */
/** Six of them, a sixth of a round apart. high: the underside of its saddle over the pavement. */
export const HORSES = Array.from({ length: 6 }, (_, i) => ({ i, at: TAU * i / 6, high: 1.1 + (i % 3) * .18 }));
/** Along the horse from its pole's side, and how far each piece of it reaches: what one bumps into. Its head is over everybody's elbow */
export const BODY = [[-.4, .29], [0, .29], [.38, .29]];
export const SADDLE = .22, BOB = .06, WAVES = 4;   /* its thickness. A horse goes up and down on its pole by so much, so often in one round */

/* ---------- The timetable, in seconds ---------- */
/* He takes the oil can up, oils a horse, puts it down, goes behind the next one, and from PUSH on it gives. At OFF he lets go. */
const UP = 1.4, OILED = 4, DOWN = 5.4, BEHIND = 6.95, PUSH = 7.6, HEAVY = 5, SPEED = .55;   /* HEAVY: so long until it goes at SPEED, radians a second: 1.8 m/s for him */
const HIS = 700 * DEG, OWN = 140 * DEG;   /* how far he takes it, and how far it rolls by itself: together a whole number of horses */
const OFF = PUSH + HEAVY / 2 + HIS / SPEED, ROLLS = 2 * OWN / SPEED;
const OUT = OFF + 3, SITS = OUT + .5, RISES = 41, BACK = RISES + .4;
export const PERIOD = 45, REST = OFF + ROLLS, TURN = HIS + OWN;
/** After so many seconds every horse is where it was itself, and not only another one. */
export const WHOLE = PERIOD * 3;

/** How far it has gone since the beginning of its round. */
export function gone(t) {
  const s = t - PUSH, k = clamp(s / HEAVY), r = Math.min(ROLLS, t - OFF);
  if (r > 0) return HIS + SPEED * r * (1 - r / 2 / ROLLS);
  return s < HEAVY ? SPEED * HEAVY * k * k * k * (1 - k / 2) : SPEED * (s - HEAVY / 2);
}
export const seconds = () => Date.now() / 1000;
/** The angle of the horse with number 0. */
export const turned = (clock = seconds()) => { const t = clock % WHOLE; return (Math.floor(t / PERIOD) * TURN + gone(t % PERIOD)) % TAU; };
export const lift = (i, angle) => BOB * Math.sin(WAVES * angle + i * 2.4);
/** The place of something that stands on the ring, along a horse and out from the middle. */
export function onRing(a, along = 0, out = 0) {
  const s = Math.sin(a), c = Math.cos(a), r = RING + out;
  return { x: FAIR[0] + s * r + c * along, z: FAIR[2] + c * r - s * along };
}
/** Where one sits on horse i: on the back half of its saddle, looking where it goes. His beak reaches .58 m before him, so the pole is further off than that: it went right through his face (the user, 27/12/2026). */
export function seat(i, angle) {
  const h = HORSES[i], a = angle + h.at;
  return { ...onRing(a, -.3), y: FAIR[1] + h.high + SADDLE + lift(i, angle), yaw: a + TAU / 4 };
}

/* ---------- The keeper ---------- */
const HORSE = 60 * DEG, AFTER = 26 * DEG, HAND = HORSE - AFTER, ARM = 3.2;   /* the horse he pushes when it stands, how far he is behind it, and how far out */
const OIL = 9 * DEG, RIM = 3.72, SIDE = 64 * DEG, CLEAR = 4.85;              /* where he oils, and where he stands before his crate */
export const POLE = .39;   /* so far before the middle of a horse: where its neck begins */
export const CRATE = { a: SIDE, r: 5.32, high: .34, wide: .64 };
const REACH = .69;   /* from him to what he puts down before him (stoop, people/poses.js) */
export const CAN = { x: FAIR[0] + Math.sin(OIL) * RIM - Math.cos(OIL) * REACH, y: FAIR[1] + DECK, z: FAIR[2] + Math.cos(OIL) * RIM + Math.sin(OIL) * REACH };

/** Where he is, as an angle and metres from the middle, which way he looks and what he does. */
function plan(t) {
  const at = (a, r, face, pose, more) => ({ a, r, face, pose, ...more }), along = TAU / 4;
  if (t < UP) return at(OIL, RIM, OIL - along, 'stoop', { oil: t > .6, still: true });
  if (t < OILED) return at(OIL, RIM, Math.atan2(POLE - Math.sin(OIL) * RIM, RING - Math.cos(OIL) * RIM), 'idle', { oil: true, still: true, lean: .1 + .05 * Math.sin((t - UP) * 5) });
  if (t < DOWN) return at(OIL, RIM, OIL - along, 'stoop', { oil: t < OILED + .7, still: true });
  if (t < OFF + .12) {
    const k = soft((t - DOWN) / (BEHIND - DOWN)), go = gone(t);
    /* He keeps to the rim until he is past the nose of the horse he has oiled */
    return at(mix(OIL, HAND, k) + go, mix(RIM, ARM, soft((k - .53) / .47)), mix(OIL, HAND, k) + go + along + 16 * DEG * k, t < BEHIND - .15 ? 'walk' : 'push');
  }
  if (t < OUT) {
    /* As fast as the horses at first, or the next one would have him, and out between the two */
    const T = OUT - OFF, u = (t - OFF) / T, by = SIDE + 2 * TAU - HAND - HIS;
    return at(HAND + HIS + u * (1 - u) ** 2 * T * SPEED + u * u * (3 - 2 * u) * by, mix(ARM, CLEAR, soft(u)), null, 'walk');
  }
  if (t < BACK) {
    const k = soft((t - SITS) / .35) - soft((t - RISES) / .35), sits = t >= SITS && t < RISES + .22;
    return at(SIDE, mix(CLEAR, CRATE.r, k), SIDE + TAU / 2, sits ? 'puff' : 'idle', { still: true, ...sits && { seat: CRATE.high } });
  }
  /* Round the platform, and up its step where the can stands */
  const u = (t - BACK) / (PERIOD - BACK), k = u < .15 ? u * u / .3 / .85 : u > .85 ? 1 - (1 - u) ** 2 / .3 / .85 : (u - .075) / .85;
  return at(mix(SIDE, OIL, k), mix(CLEAR, RIM, soft((k - .5) / .42)), null, 'walk');
}
/* All of it once, sixty times a second: how far he has walked by then, and his body, which turns no quicker than somebody of his size. The second time round it is
   already turned the way the first one ended. */
const HALF = .5357, BRACED = .912;   /* half of the way he goes in one round of his legs, gait() of people.js */
const RATE = 60, N = PERIOD * RATE, yaws = new Float64Array(N + 1), walked = new Float64Array(N + 1), turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
{
  let yaw = 0;
  for (let lap = 0; lap < 2; lap++) for (let i = 0; i <= N; i++) {
    const p = plan(Math.min(i, N - 1e-6) / RATE), q = plan(Math.max(0, Math.min(i, N - 1e-6) - 1) / RATE);
    const x = Math.sin(p.a) * p.r - Math.sin(q.a) * q.r, z = Math.cos(p.a) * p.r - Math.cos(q.a) * q.r, d = Math.hypot(x, z);
    /* From the can to the horse his steps are a little shorter than the ground he covers, and so he has both feet down when he leans on it and it does not give yet.
       Whoever does not walk has his feet together again for the next time: he does not begin with one of them in the air. */
    const steps = p => p.pose === 'walk' || p.pose === 'push';
    walked[i] = !i ? 0 : steps(p) || steps(q) ? walked[i - 1] + d * (i < BEHIND * RATE ? BRACED : 1) : Math.round(walked[i - 1] / HALF) * HALF;
    const to = p.face ?? (d > .001 ? Math.atan2(x, z) : yaw), by = turn(yaw, to);
    yaw += Math.sign(by) * Math.min(Math.abs(by) * .2, 5.5 / RATE);
    yaws[i] = yaw;
  }
}
/** Him at this moment, as DAY in rounds.js says it of the others. gone: metres on his feet. oil: he has the can. still: he can turn to whoever speaks to him. */
export function keeper(clock = seconds()) {
  const t = clock % PERIOD, p = plan(t), i = Math.min(N - 1, Math.floor(t * RATE)), k = t * RATE - i;
  const { a, r, face, pose, ...more } = p;
  return { x: FAIR[0] + Math.sin(a) * r, y: FAIR[1] + DECK * soft((EDGE + .24 - r) / .24), z: FAIR[2] + Math.cos(a) * r,
    yaw: yaws[i] + turn(yaws[i], yaws[i + 1]) * k, pose, gone: mix(walked[i], walked[i + 1], k), ...more };
}
