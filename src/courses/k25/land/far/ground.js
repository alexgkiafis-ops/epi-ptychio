/* The ground of the far country as it is drawn: hills by name, and the grids they are drawn with. heightAt() of country.js asks here, and so does
   the kit, so what stands somewhere stands on the very triangle that one sees. No picture needed: the tests read it. In the metres of the country.

     HILLS                 [x, z, how high, how wide in x, in z, name]: change a hill here, and roads, woods and towns go with it (docs/country.md)
     KEEP(x, z)            how high the hill of the chapel is there: country.js gives it, so that the coast and the far country have the same one
     terrain(x, z)         the height of the triangle there, or undefined where none of these grids lies
     PATCHES               the grids: { name, us, vs, at(u, v) → [x, z], from(x, z) → [u, v], H[i][j] }. land(name) draws them (country.js)
     under(box, fn)        fn(a, b, c, patch) for every triangle of the ground that may lie in { x0, x1, z0, z1 }, corners [x, y, z]
     coast(x)              z of the south shore       river(z)     x of the river in its valley
     RANGES                [[x, z, height]…]: the crests of the farthest hills */
import { gardenHeight, WHEEL } from './mill.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const through = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; if (x >= pts.at(-1)[0]) return pts.at(-1)[1]; let i = 1; while (pts[i][0] < x) i++; const [a, p] = pts[i - 1], [b, q] = pts[i]; return lerp(p, q, (x - a) / (b - a)); };

/* Seen from the hill of the chapel, no two of the same height stand side by side, and before each thing that has to stand against the sky lies a low place. */
export const HILLS = [
  [235, 325, 84, 165, 150, 'Αϊ-Λιας'], [14, 432, 56, 140, 110, 'Λιόλοφος'], [-6, 226, 43, 78, 84, 'Ανατολική Ράχη'], [-250, 238, 47, 74, 88, 'Δυτική Ράχη'],
  [90, 620, 52, 180, 140, 'Πίσω Διάσελο'], [-312, 292, 62, 104, 116, 'Αντίπερα'], [-650, 350, 90, 140, 130, 'Δασωμένο'], [-500, 560, 44, 190, 150, 'Πίσω Ράχη'], [-1010, 90, 58, 190, 180, 'Δυτικός Κάβος'],
  [-1090, -430, 88, 230, 210, 'Σκοτεινό'], [320, -235, 96, 170, 130, 'Πευκόλοφος'], [330, 60, 78, 170, 128, 'Αμπέλια'], [250, -70, 30, 110, 90, 'Διάσελο'], [560, 330, 70, 210, 200, 'Πέρα'],
  [130, -590, 86, 165, 130, 'Βορινή Κορφή'], [-85, -640, 34, 130, 120, 'Χαμηλό'], [-296, -500, 44, 120, 100, 'Πλευρό'], [-245, -620, 66, 128, 122, 'Κεραμαριό'], [400, -590, 60, 190, 140, 'Πέρα Βοράς'], [-40, 262, 37, 58, 66, 'Ώμος']   /* a new one always at the end: its number shapes its spurs, and those of all that come after it */
];
/* Every hill has spurs and gullies, and where two meet there is a saddle and no ditch. */
const hills = (x, z) => { let sum = 0; HILLS.forEach(([a, b, up, r, s], n) => { const dx = (x - a) / r, dz = (z - b) / s, d = Math.hypot(dx, dz, .24) - .1; if (d > 1.3) return; const w = Math.atan2(dx, dz), t = 1 - d / (1 + .13 * Math.sin(w * 3 + n * 1.9) + .09 * Math.sin(w * 5 + n * 2.7)); if (t > 0) sum += (1.2 * up * (.55 * soft(t) + .45 * t ** 1.15)) ** 3; }); return Math.cbrt(sum); };
const rough = (x, z) => Math.sin(x * .041 + z * .023) * .5 + Math.sin(x * .017 - z * .049 + 2) * .5;
let kept = () => 1;
export const KEEP = fn => { kept = fn; };

/* The south shore. Its corners are those of BAY in country.js. */
const SHORE = [[-1750, -146], [-886, -146], [-884, -104], [-874, -88], [-868, -62], [-835, -20], [-780, 30], [-710, 76], [-620, 116], [-520, 140], [-410, 148], [-300, 140], [-200, 122], [-110, 98], [-40, 80], [6, 70], [26, 62], [31, 50], [600, 50]];
export const coast = x => through(SHORE, x);
export const river = z => -116 - (z - 98) * .24 + 9 * Math.sin((z - 98) * .021);
/** West and south of the bay: a strand, low ground with the road, then the hills. */
function south(x, z) {
  const d = Math.max(0, z - coast(x)), w = x < -886 ? Math.min(Math.hypot(x + 886, Math.max(0, -z - 146)), 400) : x < -835 ? Math.max(d, 0) : d;
  let h = 1 + 4 * soft((w - 25) / 50) + 9 * soft((w - 60) / 260) + soft((w - 34) / 70) * hills(x, z);
  h += rough(x, z) * Math.min(3.4, Math.max(0, h - 5) * .13);
  const dx = Math.abs(x - river(z)), floor = 1.6 + Math.max(0, z - 98) * .016;
  return z < 60 ? h : Math.min(h, lerp(floor, Math.max(h, floor), soft((dx - 11 - z * .02) / (44 + z * .05))));
}
/** Behind the village and beside it: as low as the village at first, and the hill of the chapel stays as it is. */
function east(x, z) {
  const k = Math.max(soft((x - 112) / 110), soft((z - 56) / 80) * soft((x - 20) / 60)) * soft((z + 455) / 90), h = 1 + k * (3 + hills(x, z) + rough(x, z) * 2.4);
  if (x >= 122 && x < 260 && z > -166 && z < -50) return gardenHeight(x - WHEEL.x, z - WHEEL.z, h);
  return Math.max(1, h, Math.abs(z) < 60 && x < 130 ? kept(x, z) : 1);
}
const north = (x, z) => { const k = soft((-462 - z) / 60); return 1 + k * (3 + hills(x, z) + rough(x, z) * 2.4) * soft((x + 331) / 30); };
const field = x => through([[-440, 3.9], [-330, 2.2], [-250, 1.4], [-134, .95]], x);

const grid = (name, us, vs, at, from, h) => ({ name, us, vs, at, from, H: us.map(u => vs.map(v => h(...at(u, v)))) }), plain = [(u, v) => [u, v], (x, z) => [x, z]];
const EASTWARD = [90, 104, 122, 146, 154, 178, 196, 215, 260, 310, 370, 440, 540];
let made = null;
export function patches() {
  return made ??= [
    grid('south', [-1750, -1450, -1220, -1080, -980, -910, -886, -884, -874, -868, -835, -780, -745, -710, -665, -620, -570, -520, -465, -410, -370, -335, -300, -274, -250, -225, -200, -182, -166, -150, -134, -118, -98, -80, -60, -40, -24, -8, 6, 26, 31, 60, ...EASTWARD],
      [0, 6, 15, 20, 46, 74, 102, 134, 152, 172, 205, 245, 290, 345, 410, 490, 600, 760, 1000], (x, d) => [x, coast(x) + d], (x, z) => [x, z - coast(x)], (x, z) => x < 31 ? lerp(south(x, z), east(x, z), soft((x + 20) / 51)) : east(x, z)),
    grid('west', [-1750, -1450, -1220, -1080, -980, -910, -886], [-800, -620, -470, -350, -240, -146], ...plain, south),
    /* -60: there the hill of the village ends. Without a line of its own its slope went on to -80, over the stream and half of the little bridge of the valley (the user) */
    grid('east', EASTWARD, [-460, -405, -355, -310, -270, -232, -198, -166, -136, -108, -80, -60, -50, -26, -9, 9, 26, 50], ...plain, east),
    grid('north', [-330, -290, -245, -200, -160, -122, -85, -45, -5, 35, 80, 130, 180, 240, 320, 420, 540], [-960, -800, -700, -640, -590, -545, -500, -460], ...plain, north),
    grid('knoll', [-136, -112, -90, -68, -48, -28, -6, 16, 40], [-378, -352, -328, -305, -284, -262, -236], ...plain, (x, z) => .3 + 15 * soft((1 - Math.hypot((x + 48) / 88, (z + 307) / 71)) * 1.35)),
    grid('fields', [-440, -330, -250, -134, 96], [-460, -54], ...plain, x => field(x))
  ];
}
export const PATCHES = new Proxy([], { get: (_, k) => { const v = patches()[k]; return typeof v === 'function' ? v.bind(patches()) : v; } });
const cell = (list, v) => { let a = 0, b = list.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (list[m] <= v) a = m; else b = m - 1; } return a; };
const inside = (l, v) => v >= l[0] && v <= l.at(-1);
/** The two triangles of a cell, as they are drawn: a b c and a c d, a the corner of the smallest u and v. */
function corners(p, i, j) { const q = (i, j) => { const [x, z] = p.at(p.us[i], p.vs[j]); return [x, p.H[i][j], z]; }; return [q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)]; }
export function terrain(x, z) {
  let best;
  for (const p of patches()) {
    const [u, v] = p.from(x, z); if (!inside(p.us, u) || !inside(p.vs, v)) continue;
    const i = cell(p.us, u), j = cell(p.vs, v), s = (u - p.us[i]) / (p.us[i + 1] - p.us[i]), t = (v - p.vs[j]) / (p.vs[j + 1] - p.vs[j]), { H } = p, a = H[i][j], c = H[i + 1][j + 1];
    const y = s <= t ? a + (H[i][j + 1] - a) * t + (c - H[i][j + 1]) * s : a + (H[i + 1][j] - a) * s + (c - H[i + 1][j]) * t;
    best = best === undefined ? y : Math.max(best, y);
  }
  return best;
}
export function under({ x0, x1, z0, z1 }, fn) {
  for (const p of patches()) for (let i = 0; i + 1 < p.us.length; i++) {
    if (p.us[i + 1] < x0 || p.us[i] > x1) continue;   /* u is x in every one of them */
    for (let j = 0; j + 1 < p.vs.length; j++) { const [a, b, c, d] = corners(p, i, j); if (Math.max(b[2], c[2]) < z0 || Math.min(a[2], d[2]) > z1) continue; fn(a, b, c, p); fn(a, c, d, p); }
  }
}

export const RANGES = [
  [[980, -300, 120], [940, 60, 96], [900, 330, 130], [760, 640, 104], [560, 880, 150], [340, 1040, 112], [120, 1120, 164], [-90, 1130, 122], [-290, 1100, 156], [-470, 1050, 96], [-640, 980, 58], [-800, 900, 54], [-960, 800, 92], [-1120, 690, 148], [-1290, 530, 100], [-1440, 340, 64], [-1600, 130, 84], [-1760, -40, 140], [-1800, -230, 118], [-1760, -430, 190], [-1620, -660, 230], [-1450, -900, 150]],
  [[-900, -1150, 120], [-700, -1230, 190], [-560, -1260, 150], [-420, -1250, 214], [-300, -1250, 120], [-190, -1250, 84], [-60, -1250, 118], [110, -1250, 196], [260, -1240, 150], [420, -1210, 176], [640, -1080, 120], [840, -800, 166], [980, -300, 120]]
];
