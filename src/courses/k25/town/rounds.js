/* One timetable, in seconds, for the near actors and for their little silhouettes in the distance.
   Both go on the same round even when nobody sees them. A pause in a conversation stops only that person's watch, and
   not that of the keeper of the carousel: it would jump. The postman steps around the reader on the landing. After the repair baking.js takes the baker's watch. */
import { bend, ROAD, STEPS } from './plan.js';
import { ground } from './hill.js';
import { keeper } from './carousel.js';

const clamp = k => Math.min(1, Math.max(0, k)), mix = (a, b, k) => a + (b - a) * k;
const point = (x, y, z, yaw, pose = 'idle', more) => ({ x, y, z, yaw, pose, ...more });
function route(points, t) {
  let i = 1;
  while (i < points.length - 1 && t > points[i][0]) i++;
  const [a, x, z] = points[i - 1], [b, u, v] = points[i], k = clamp((t - a) / (b - a));
  return [mix(x, u, k), mix(z, v, k), Math.atan2(u - x, v - z)];
}
const WAY = [[0, 37, 80.99], [3, 33.25, 80.68], [9, ...ROAD[2]], [24, ...ROAD[3]], [39, ...ROAD[4]], [47, 0, 34], [56, 0, 22.1],
  /* Between the barrel and the new post, then along its back to the weather shop. */
  [58.5, -4.18, 21.57], [59.3, -4.77, 20.48], [61, -6.94, 20.43], [62.7, -4.77, 20.48], [63.5, -4.18, 21.57], [66, 0, 21.7], [74, 0, 9.6], [84, 0, -4.4], [88, 4.4, -9.43], [93, 10.36, -11.65]];
export function postman(t, who) {
  t %= 180;
  const u = t < 5 ? 0 : t < 83 ? (t - 5) * 93 / 78 : t < 95 ? 93 : 93 * (1 - (t - 95) / 85);
  let [x, z, yaw] = route(WAY, u);
  /* Step around the reader. Walking straight down the middle would carry him away from the third disc. */
  if (who && z > 19 && z < 32 && who.y < 4.5) {
    const by = clamp((2.3 - Math.hypot(who.x - x, who.z - z)) / 1.25);
    if (Math.abs(Math.cos(yaw)) > .8) x += (who.x < x ? 1 : -1) * by;
    else z += (who.z < z ? 1 : -1) * by;
  }
  let y = ground(x, z);
  for (const [front, base] of STEPS) if (z < front) y = base + Math.min(28, Math.ceil((front - z) / 9 * 28)) * 5.5 / 28;
  if (!u || u === 93) return point(x, y, z, Math.PI - .24, t < 5 ? 'think' : 'hold');
  return point(x, y, z, yaw + (t >= 95 ? Math.PI : 0), 'walk');
}
/* The twins come round the chimney, jump across the main stair and turn back at the blue end house.
   The smaller one takes off a fraction later. Each gap gets a whole running stride before it. */
export function kitten(t, small = false) {
  const d = 54, phase = ((t + (small ? -.82 : 0)) * 6.8 + d * 1.65) % (4 * d), back = phase > 2 * d;
  /* Two poles for the washing stand right on the line of the small one: it runs by behind them. */
  const x = back ? 3 * d - phase : phase - d, poles = small ? [34.3, -27.95].reduce((n, p) => n - .45 * Math.exp(-(((x - p) / 1.4) ** 2)), 0) : 0, z = (small ? 14.14 : 14.57) + bend(x) + poles;
  /* Signed distance from the middle of the nearest gap, in half widths. */
  const middle = Math.sign(x) * (12.9 + 12 * Math.max(0, Math.round((Math.abs(x) - 12.9) / 12)));
  const k = Math.abs(x) < 3.4 ? x / 2.26 : (x - middle) / 1.83;
  const jump = Math.max(0, 1 - k * k);
  return point(x, 8.5 + jump * (Math.abs(x) < 3.4 ? .86 : .82), z, Math.atan2(1, (bend(x + .1) - bend(x - .1)) * 5) + (back ? Math.PI : 0), 'run',
    { hop: jump ? .5 + .5 * (back ? -1 : 1) * k : null, ground: jump ? 3 : 8.5, lean: jump * .21 });
}

export const DAY = {
  baker(t) {
    t %= 12;
    const k = clamp((t - 1.4) / 3) - clamp((t - 9) / 3);
    return point(7.43, 3, -1.87 + k * 2.54 + 19.3, t < 1.4 || t >= 9 ? Math.PI : t > 4.5 && t < 6.8 ? 1.91 : -.26,
      t < 1.4 ? 'stoop' : t > 7 && t < 9 ? 'think' : t > 4.4 && t < 7 ? 'hold' : 'walk', { tray: t >= 1.25 && t < 6.45 });
  },
  post: postman,
  master: t => point(11.6, 14, -13.31, 0, t % 6 < 5 ? 'write' : 'think', { lean: .16 }),
  lad: t => point(-5.96, 37, -17.32, t % 10 < 7 ? Math.PI : -.22, t % 10 < 6 ? 'write' : t % 10 < 7 ? 'hold' : t % 10 < 9 ? 'stoop' : 'wipe'),
  gold: t => kitten(t), grey: t => kitten(t, true),
  wash(t) {
    t %= 8;
    const k = clamp((t - 1.7) / 2.3) - clamp((t - 5.7) / 2.3);
    return point(-16.12 - 2.28 * k, 8.5, -1.04, t < 1.7 ? 2.2 : t < 4 ? -1.57 : t < 5.7 ? Math.PI : 1.57, t < 1.7 ? 'stoop' : t < 4 || t >= 5.7 ? 'walk' : 'wave');
  },
  /* A half step outside the door. Inside it, the jamb hid her raised paw from the stairs. */
  boxes: t => point(7.03, 8.5, 6.26, .91, ['write','hold','think','show'][Math.floor(t / 2.1) % 4]),
  bear: keeper,   /* with his carousel, by the clock of the world */
  gear: t => point(-25.89, 14, -20.79, 2.02, t % 5 < 4 ? 'write' : 'think', { lean: .14 }),
  donkey: t => point(5.13, 14, 3.38, t % 9 < 3 ? .8 : .09, 'sit', { seat: .47 }),
  tortoise: t => point(6.13, 14, 3.38, t % 9 < 6 ? -.8 : -.13, 'sit', { seat: .47 })
};
