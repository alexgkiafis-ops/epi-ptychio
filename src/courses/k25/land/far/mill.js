/* One survey for both sides of the ditch. Distances in wheel metres, except WHEEL.x,z in the country
   and FORK in the plain. u along the rim, v out towards the boarding steps. */
export const WHEEL = { x: 126, z: -98, y: 11.8, yaw: -.94, r: 12, radius: 11.25, count: 15, period: 20.9 };
export const FORK = { x: 42, z: 36, bank: 68.2, end: 72.4, house: [50, 60, 24, 30] };
const C = Math.cos(WHEEL.yaw), S = Math.sin(WHEEL.yaw);
export const here = (u, v) => [u * C + v * S, -u * S + v * C];
export const local = (x, z) => [x * C - z * S, x * S + z * C];
export const TAU = Math.PI * 2, RATE = TAU / WHEEL.period, GAP = TAU / WHEEL.count;
export const phase = (ms = Date.now()) => (ms % (WHEEL.period * 1000)) / 1000 * RATE;
export const clamp = t => Math.max(0, Math.min(1, t)), mix = (a, b, t) => a + (b - a) * t;
export function bucket(a) {
  const u = -Math.sin(a) * WHEEL.radius, [x, z] = here(u, 0), y = WHEEL.y - Math.cos(a) * WHEEL.radius;
  return { x, y, z, u, a: a % TAU };
}

export const LEVEL = 20.6, WATER = .92, DECK = 2.6, BOARD = -6.5;
export const WAY = [[-87.6, 20], [-66, 24], [-50, 30], [-46, 34], [-30, 34], [-26, 28], [-23, 16], here(BOARD, 20), here(BOARD, 15)];
export const BANK = [23, 18.5];
export const HUT = [28, 24], POOL = [[-17, -11], [10, -14], [21, -11], [23, 8], [19, 13], [-13, 14], [-18, 8]].map(([u, v]) => here(u, v));
export const STREAM = [[-48, 48], [-38, 34], [-29, 1], [-19, -4], [0, 0], [21, -10], [23, -40], [12, -68]];
export const POPLARS = [-38, -31, -23, -15, -8, 0, 10, 17, 24, 29, 40].map((z, i) => [-29 - i % 2, z]);
export const TREES = Array.from({ length: 20 }, (_, i) => [78 + i % 5 * 7, -39 + Math.floor(i / 5) * 7])
  .concat([[27, 32], [36, 24], [17, 27], [42, 18], [-11, 23], [-25, 4], [-5, 28]]);
/* The first slide: he is tipped in a metre above it, and it goes down through the bend and over the arches, to be at LEVEL where it runs into the cistern.
   It was level, and whoever sat in it stood there for a minute («the first water slide isn't a slide», the user, 26/12/2026). */
export const MOUTH = -2.2, CHANNEL = [[...here(MOUTH, -4.4), 22], [...here(7.7, -4.4), 21.7], [...here(9.4, -4.55), 21.65], [...here(11, -5.15), 21.6], [12.4, 5.85, 21.55], [88, -9]];
/** How high its floor is beside the wheel, so many metres along the rim. */
export const flume = u => mix(CHANNEL[0][2], CHANNEL[1][2], (u - MOUTH) / 9.9);
export const CISTERN = [85, 97, -14, -3], SPANS = 7;
/* Sections across a continuous channel. Neighbouring lengths share the same two corners, including on the bend. */
export function sections(points) {
  return points.map(([x, z, y = LEVEL], i) => {
    const [a, b] = points[Math.max(0, i - 1)], [c, d] = points[Math.min(i + 1, points.length - 1)];
    const yaw = Math.atan2(c - a, d - b), dx = Math.sin(yaw), dz = Math.cos(yaw);
    return { x, y, z, yaw, at: (w, h = 0) => [x - dz * w, y + h, z + dx * w] };
  });
}
export const SLIDE = [[86, -3, LEVEL], [83, -.5, 20.1], [78, 2.6, 18.7], [70, 6, 15.7], [60, 9.2, 10.5], [50, 11, 5.9], [40, 11.8, 3.2], [30, 12, 2], [22, 11.3, 1.65], [12, 10, 1.5]];
/* The slide sets the height of the whole eastern bank. Sample this profile on the sparse grid of
   the country too, so both versions of the house have their door above ground. */
export function gardenHeight(x, z, hill) {
  let y = 1.15;
  if (x >= 35 && (x !== 35 || z < 17)) {
    const i = SLIDE.findIndex(p => p[0] <= x), [a, , b] = SLIDE[Math.max(i - 1, 0)], [c, , d] = SLIDE[i];
    const channel = i === 0 ? LEVEL : mix(b, d, (x - a) / (c - a));
    y = Math.max(1.15, channel - (x >= 86 ? 0 : .65) + Math.max(0, x - 97) * .38);
    y = mix(y, hill, clamp(Math.max((Math.abs(z + 10) - 25) / 32, (x - 114) / 20)));
  }
  return mix(y, hill, clamp(Math.max((z - 40) / 8, (-48 - z) / 20)));
}
export const lengths = path => path.slice(1).map(([x, z, y = 0], i) => Math.hypot(x - path[i][0], z - path[i][1], y - (path[i][2] ?? 0)));
export const sum = l => l.reduce((a, b) => a + b, 0);
const drops = lengths(SLIDE), long = sum(drops);
export function downhill(k) {
  let d = long * clamp(.57 * k + .43 * k * k), i = 0;
  while (i < drops.length - 1 && d > drops[i]) d -= drops[i++];
  const [x, z, y] = SLIDE[i].map((v, j) => mix(v, SLIDE[i + 1][j], d / drops[i]));
  return { x, y, z, yaw: Math.atan2(SLIDE[i + 1][0] - SLIDE[i][0], SLIDE[i + 1][1] - SLIDE[i][1]) };
}
/* The same for the channel, by the metres from its beginning. The corners of the stone are cut for whoever sits in it: he goes round them in one bend. */
const reaches = lengths(CHANNEL), ROUND = 1.5;
export const LONG = sum(reaches);
function point(d) {
  let i = 0; d = Math.max(0, Math.min(LONG, d));
  while (i < reaches.length - 1 && d > reaches[i]) d -= reaches[i++];
  const [x, z, y = LEVEL] = CHANNEL[i], [a, b, c = LEVEL] = CHANNEL[i + 1], k = d / reaches[i];
  return [mix(x, a, k), mix(z, b, k), mix(y, c, k)];
}
export function downstream(d) {
  const a = point(d - ROUND), b = point(d), c = point(d + ROUND), [x, z, y] = b.map((v, i) => (a[i] + v + c[i]) / 3);
  return { x, y, z, yaw: Math.atan2(c[0] - a[0], c[1] - a[1]) };
}
/** How far down the channel is he who stands at x, z? */
export function wade(x, z) {
  let best = 0, near = Infinity, from = 0;
  for (const [i, l] of reaches.entries()) {
    const [a, b] = CHANNEL[i], [c, d] = CHANNEL[i + 1], t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)), off = Math.hypot(x - mix(a, c, t), z - mix(b, d, t));
    if (off < near) { near = off; best = from + t * l; }
    from += l;
  }
  return best;
}
