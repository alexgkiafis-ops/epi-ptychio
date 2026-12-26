/* One timetable, in seconds, for the near actors and for their little silhouettes in the distance.
   Both go on the same round even when nobody sees them. A pause in a conversation stops only that person's watch. */
import { bend, ROAD, STEPS } from './plan.js';
import { ground } from './hill.js';

const clamp = k => Math.min(1, Math.max(0, k)), mix = (a, b, k) => a + (b - a) * k;
const point = (x, y, z, yaw, pose = 'idle', more) => ({ x, y, z, yaw, pose, ...more });
function route(points, t) {
  let i = 1;
  while (i < points.length - 1 && t > points[i][0]) i++;
  const [a, x, z] = points[i - 1], [b, u, v] = points[i], k = clamp((t - a) / (b - a));
  return [mix(x, u, k), mix(z, v, k), Math.atan2(u - x, v - z)];
}
const WAY = [[0, 37, 80.99], [3, 33.25, 80.68], [9, ...ROAD[2]], [24, ...ROAD[3]], [39, ...ROAD[4]], [47, 0, 34], [56, 0, 22.1],
  [61, -6.94, 21.3], [66, 0, 21.7], [74, 0, 9.6], [84, 0, -4.4], [88, 4.4, -9.43], [93, 10.36, -11.65]];
export function postman(t) {
  t %= 180;
  const u = t < 5 ? 0 : t < 83 ? (t - 5) * 93 / 78 : t < 95 ? 93 : 93 * (1 - (t - 95) / 85);
  const [x, z, yaw] = route(WAY, u);
  let y = ground(x, z);
  for (const [front, base] of STEPS) if (z < front) y = base + Math.min(28, Math.ceil((front - z) / 9 * 28)) * 5.5 / 28;
  if (!u || u === 93) return point(x, y, z, Math.PI - .24, t < 5 ? 'think' : 'give');
  return point(x, y, z, yaw + (t >= 95 ? Math.PI : 0), 'walk');
}
/* The twins come round the chimney, jump across the main stair and turn back at the blue end house.
   The smaller one takes off a fraction later. Each gap gets a whole running stride before it. */
export function kitten(t, small = false) {
  const d = 54, phase = ((t + (small ? -.82 : 0)) * 6.8 + d * 1.65) % (4 * d), back = phase > 2 * d;
  const x = back ? 3 * d - phase : phase - d, z = (small ? 14.14 : 14.57) + bend(x);
  const gap = Math.min(...[12.9, 24.9, 36.9, 48.9].map(v => Math.abs(Math.abs(x) - v)));
  const k = Math.abs(x) < 3.4 ? x / 2.26 : gap / 1.83;
  const jump = Math.max(0, 1 - k * k);
  return point(x, 8.5 + jump * (Math.abs(x) < 3.4 ? .86 : .82), z, Math.atan2(1, (bend(x + .1) - bend(x - .1)) * 5) + (back ? Math.PI : 0), 'run',
    { ground: jump ? 3 : 8.5, lean: jump * .21 });
}

export const DAY = {
  baker(t) {
    t %= 12;
    const k = clamp((t - 1.4) / 3) - clamp((t - 9) / 3);
    return point(7.43, 3, -1.87 + k * 2.54 + 19.3, t < 1.4 || t >= 9 ? Math.PI : t > 4.5 && t < 6.8 ? 1.91 : -.26,
      t < 1.4 ? 'stoop' : t > 7 && t < 9 ? 'think' : t > 4.4 && t < 7 ? 'give' : 'walk', { tray: t >= 1.25 && t < 6.45 });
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
  boxes: t => point(7.03, 8.5, 5.79, .91, ['write','hold','think','give'][Math.floor(t / 2.1) % 4]),
  bear(t) {
    t %= 20;
    const a = .63 + clamp((t - 4) / 8) * 3.65 - clamp((t - 15) / 5) * 3.65;
    return point(-13 + 3.48 * Math.sin(a), 14.19, -10 + 3.48 * Math.cos(a), t < 4 ? a + Math.PI : t < 12 ? a + 1.84 : t < 15 ? a : a - 1.57, t < 4 ? 'write' : t < 12 ? 'give' : t < 15 ? 'sit' : 'walk', { lean: t >= 4 && t < 12 ? .27 : 0 });
  },
  gear: t => point(-25.89, 14, -20.79, 2.02, t % 5 < 4 ? 'write' : 'think', { lean: .14 }),
  donkey: t => point(6.14, 14, 3.38, t % 9 < 3 ? .8 : .09, 'sit', { seat: .47 }),
  tortoise: t => point(7.28, 14, 3.38, t % 9 < 6 ? -.8 : -.13, 'sit', { seat: .47 })
};
