/* The country of Κ25 as one place (docs/world.md): where every region lies, what of each is seen from afar, and the sky, the water of the bay and
   the far land round whoever looks. A region paints no horizon of its own: it asks for this one. What stands far off is a real shape at its true
   place in its true size, and gets nearer as one walks. So it is the same thing on both sides of a passage, and game.travel(…, { seamless: true })
   shows no cut. Only the sky is a picture.

   IN A REGION
     const far = createCountry('k25/plain', { scene, lit: () => game.shared.lit });
     far.tick(time)            in update(): moves the train, the cabin, the mills, the water and the lights, and takes over what lit() says now
     far.point('tower')        → { x, y, z } in the metres of the region, the thing where it really is: for telescopes, s.look({ from, at }) and arrows.
                               It may be 900 m away: a camera that looks there is right.   far.point('tower', 40): so many metres above its foot
     far.ridge(eye, { yaw, side })   → up(yaw): how high the land reaches in every direction, against the sky, for an eye { x, y, z } of the region: the edge of the
                               mountains as they stand there now, without what stands on them (ridge.js). For whoever draws them
     far.sun(k)                0 the sun stands, 1 it has gone down and it is night. By itself: 1 when lit.sun is true. For the end in the tower
     far.show(id, yes)         'train' or 'cabin', to see or to hide the far one while the real one is at the other end. Without yes: as it was at first
     far.air                   the colours of the air where the player is (airAt): follow them, and your place goes on into the far one
     far.real(name, metres)    the region `name` is drawn itself beside this one, as far as so many metres from the eye (game/next.js, «beside»): whatever stands in for it here and is
                               nearer than that is left out, and comes back with 0. Whatever stands in for a region says so when it is made: `of`, below
     far.aside(yes, metres)    this region is the one that is drawn beside another: its own sky, water and far land are not, and nothing of them is moved or asked. metres: so far from the eye
                               it is drawn at all (Infinity: all of it). What is sifted with scene.userData.eye leaves out the rest; an eye of your own takes over its `far` (plain/room.js)
     options   lights: false   leaves out the two lamps for whoever walks (they are the colour of the air otherwise)
               sea: false      nothing of yours goes under the water. Otherwise the water hides what is below y 0 of the country
     It adds itself to the scene and sets scene.background. Do not set a background, a fog, a sky or far water. Shores, foam and boats are yours.
     It leaves out what you build yourself (region of LANDMARKS), and the bridge in both regions that have it. Its ground goes on under and
     behind yours: end your ground at the edge of the region at the height of heightAt(x, z), in the colours of C, and nobody sees where it ends.
     All of it is drawn before the region and then the depth is wiped, so it never stands before anything of yours.
     It lets the lens see 260 m (scene.userData.far), so that the end of your own region is seen from its other end.

   DATA (no picture needed, the tests read it)
     OFFSET[name]              { x, y, z }: country = region + offset              toCountry(name, p)  toRegion(name, p)  across(from, to, p)
     LANDMARKS[id]             { x, y, z, h, region }: in the metres of the country, y: its foot, h: how tall
     VILLAGE                   the houses of the village as [x0, x1, z0, z1, top], the same list as HOUSES of coast/town.js
     LINES, course(id)         track, cable, crossing: the ways of the train, the cabin and the boat through the country (land/ride.js)
     POLES                     the telegraph poles from the village to the tower, [x, y, z] of each foot. They are 6 m tall
     bearing(id, p)            degrees clockwise from the north, from a point of the country
     heightAt(x, z)            how high the far ground is there, in the country. 0: water
     BAY, inBay(x, z)          the outline of all the water there is: one closed bay with land on every side, and the canal as an arm of it
     lit                       what game.shared.lit may say, and what is then seen from everywhere:
                                 lighthouse  the lamp of the coast goes round, till then it burns low     tolls   the bridge is down
                                 train       it goes to and fro, with smoke       mills   they turn     stands   0 to 4: where the train of the plain stands as long as it does not go (STANDS)
                                 cable       the cabin goes up and down, the lift towers have lights
                                 lights      the edge of the plateau and the road to the tower are lit
                                 tower       the third lamp burns                 sun     it has set: night
   LOOK
     C                         the colours of things that more than one region has (train, silo, rock, tower, …)
     bakeAt(name)              bake for batch(): the light of the low sun in the west, tinted as the air is in that region
     airAt(x, z, night)        the colours of the air at a spot of the country: sky (six steps, top first), haze, sea, land, cloud, sun, tint, ambient, lamp
     SHAPES[id]()              the far things as shapes with colours: [{ s, tint }], foot at 0: tower, lighthouse, silo, mill, sails, engine, coach, open,
                               goods, cabin, upper, chapel, pine. A region that builds the real thing starts from these measures and adds detail,
                               so that it is known again on arriving */
import { steps } from '../../../engine/steps.js';
import { samples, soft as painter } from '../../../engine/samples.js';
import * as THREE from 'three';
import { block, loft, placed, pose, shape, squares } from '../../../engine/shapes.js';
import { share } from '../../../engine/share.js';
import { FORK, WHEEL } from './far/mill.js';
import { covered, createEye, sieve, whole, sift } from '../../../engine/sieve.js';
import { steady } from '../../../engine/steady.js';
import { ridge } from './ridge.js';
import { clump, land, range, road } from './far/kit.js';
import { KEEP, RANGES, patches, terrain } from './far/ground.js';
import { raise } from './far/index.js';
import { fronts, quay } from './far/fronts.js';
import { STRAND, offshore, station, strand } from './far/strand.js';
import { stationLane } from './far/north.js';
import { kit } from './far/kit.js';
import { detail } from '../../../engine/pace.js';
import { bald, grained, join } from './far/thrift.js';

const R = Math.PI / 180, TAU = Math.PI * 2;

/* ---------- Where things are ---------- */
export const OFFSET = {
  'k25/town': { x: -48, y: 0, z: -272 },
  'k25/wheel': { x: WHEEL.x, y: 0, z: WHEEL.z },
  'k25/coast': { x: 0, y: 0, z: 0 }, 'k25/plain': { x: -34, y: 0, z: -114 }, 'k25/mountain': { x: -520, y: 4, z: -110 },
  'k25/plateau': { x: -705, y: 50, z: -110 }, 'k25/tower': { x: -833, y: 46, z: -110 },
  'k25/ways': { x: -34, y: 0, z: -114 }   /* only for us: an empty place where the plain is, to try the passages. It builds nothing, so all of the country is there as seen from afar */
};
const long = name => name.includes('/') ? name : `k25/${name}`;
/** Who has a bit of his own in what stands in for him (engine/sieve.js, userData.of): 'plain' → 2, 'coast plain' → 3. */
export const REGIONS = ['coast', 'plain', 'mountain', 'plateau', 'tower', 'town', 'wheel'], whose = names => names ? names.split(' ').reduce((m, n) => m | 1 << REGIONS.indexOf(n.split('/').at(-1)), 0) : 0;
export const known = name => !!OFFSET[long(name)];
const offset = name => OFFSET[long(name)] ?? (() => { throw new Error(`country.js knows no region «${name}»`); })();
const moved = (p, o, k) => ({ ...p, x: p.x + o.x * k, y: (p.y ?? 0) + o.y * k, z: p.z + o.z * k });
export const toCountry = (name, p) => moved(p, offset(name), 1), toRegion = (name, p) => moved(p, offset(name), -1);
/** A point of one region in the metres of another. */
export const across = (from, to, p) => toRegion(to, toCountry(from, p));

export const LANDMARKS = {
  village: { region: 'coast', x: 30, y: 1, z: 0, h: 6 }, hill: { region: 'coast', x: 84, y: 17, z: 0, h: 0 }, chapel: { region: 'coast', x: 88, y: 17, z: -4.4, h: 6 },
  lighthouse: { region: 'coast', x: -70.5, y: 1, z: 0, h: 24.5 }, bridge: { region: 'coast', x: 6, y: 1, z: -50, h: 3 },
  station: { region: 'plain', x: 6, y: 1, z: -102, h: 9 }, silo: { region: 'plain', x: -114, y: 1, z: -148, h: 18 }, train: { region: 'plain', x: -24, y: 1, z: -110, h: 4.2 },
  mill1: { region: 'plain', x: -34, y: 1, z: -150, h: 11 }, mill2: { region: 'plain', x: -46, y: 1, z: -136, h: 11 }, mill3: { region: 'plain', x: -58, y: 1, z: -90, h: 11 },
  quarry: { region: 'mountain', x: -545, y: 4, z: -110, h: 24 }, lift1: { region: 'mountain', x: -520, y: 4, z: -110, h: 16 }, lift2: { region: 'mountain', x: -570, y: -4, z: -110, h: 44 },
  cabin: { region: 'mountain', x: -597, y: 28, z: -110, h: 3 }, peak: { region: null, x: -490, y: 4, z: -345, h: 170 },
  upper: { region: 'plateau', x: -633, y: 50, z: -110, h: 7 }, archive: { region: 'plateau', x: -692, y: 50, z: -126, h: 7 }, gate: { region: 'plateau', x: -755, y: 50, z: -110, h: 9 },
  plateau: { region: 'plateau', x: -640, y: 50, z: -110, h: 0 }, tower: { region: 'tower', x: -833, y: 48, z: -110, h: 118 }, lamps: { region: 'tower', x: -824, y: 75, z: -110, h: 0 }
};
export const LINES = {
  track: [[40, 1, -110], [-134, 1, -110], [-250, 1.6, -110], [-436, 4, -110], [-448, 4, -110]],
  cable: [[-597, 28, -110], [-606, 31.2, -110], [-616, 38.4, -110], [-627, 49.6, -110], [-633, 50, -110]],
  crossing: [[-820.5, 0, -85.4], [-806, 0, -60], [-770, 0, -20], [-600, 0, 26], [-420, 0, 40], [-110, 0, 34], [-40, 0, 18], [-14.5, 0, 9]]
};
/** One of the LINES as a way without corners: { length, at(metres from its beginning) → { x, y, z, yaw } }. y: under the feet. yaw: where it goes. The far
    train and the far cabin go on it, and so does whoever rides (land/ride.js). */
export const course = id => COURSES[id] ??= (() => {
  const p = LINES[id], out = [], n = 12, long = p.slice(1).map((q, i) => Math.hypot(...q.map((v, j) => v - p[i][j]))), slope = (i, j) => (p[i + 1][j] - p[i][j]) / long[i];
  /* How steep it is at a corner: between what comes and what goes, the shorter of the two counts more. So it never swings beyond the points. */
  const lean = (i, j) => i === 0 ? slope(0, j) : i === long.length ? slope(i - 1, j) : (slope(i - 1, j) * long[i] + slope(i, j) * long[i - 1]) / (long[i] + long[i - 1]);
  for (let i = 0; i < long.length; i++) for (let k = 0; k < n; k++) { const t = k / n, u = t * t, w = u * t; out.push([0, 1, 2].map(j => (2 * w - 3 * u + 1) * p[i][j] + (w - 2 * u + t) * lean(i, j) * long[i] + (3 * u - 2 * w) * p[i + 1][j] + (w - u) * lean(i + 1, j) * long[i])); }
  out.push(p.at(-1));
  const far = [0]; for (let i = 1; i < out.length; i++) far.push(far[i - 1] + Math.hypot(...out[i].map((v, j) => v - out[i - 1][j])));
  const length = far.at(-1), spot = d => { d = clamp(d, 0, length); let i = 1; while (far[i] < d) i++; const t = (d - far[i - 1]) / (far[i] - far[i - 1] || 1); return out[i - 1].map((v, j) => lerp(v, out[i][j], t)); };
  return { length, at(d) { const [x, y, z] = spot(d), a = spot(d - 3), b = spot(d + 3); return { x, y, z, yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) }; } };
})();
const COURSES = {};
/** The rope is that far over the floor of the cabin. */
export const ROPE = 6.6;
export const bearing = (id, p) => { const t = typeof id === 'string' ? LANDMARKS[id] : id; return (Math.atan2(t.x - p.x, p.z - t.z) / R + 360) % 360; };
/** The sun. up, r: degrees. It is far out over the sea behind the tower, so that from every region it stands behind the tower or right beside it. */
export const SUN = { x: -2400, z: -215, up: 4.4, r: 5.2, bearing: 274 };

/* ---------- The ground ---------- */
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = t => { t = clamp(t); return t * t * (3 - 2 * t); };
/** A line through points [x, …values]: the values at x. */
const through = (pts, x) => { if (x <= pts[0][0]) return pts[0].slice(1); if (x >= pts.at(-1)[0]) return pts.at(-1).slice(1); let i = 1; while (pts[i][0] < x) i++; const [a, ...p] = pts[i - 1], [b, ...q] = pts[i]; return p.map((v, k) => lerp(v, q[k], (x - a) / (b - a))); };
/** All the water of the country: one bay between hills, closed on every side. Its outline: from the cape of the tower east along the north shore, into the
    canal and out again, down the quay of the village to its beach, and back west along the south shore. Nowhere does it reach the horizon. */
export const BAY = [[-866, -102], [-770, -102], [-768, -78], [-633, -78], [-633, -80], [-440, -80], [-370, -76], [-300, -70], [-215, -62], [-134, -54], [80, -54], [80, -46], [-11.5, -46], [-11.5, 30], [-8, 38], [30, 39.5],
  [31, 50], [26, 62], [6, 70], [-40, 80], [-110, 98], [-200, 122], [-300, 140], [-410, 148], [-520, 140], [-620, 116], [-710, 76], [-780, 30], [-835, -20], [-868, -62], [-874, -88]];
/** The water as it is painted: not under the pier and its round head. Whoever stands on them would have it painted under his feet, over half the picture. */
const WATER = BAY.flatMap(q => q[0] === -11.5 && q[1] === -46 ? [q, [-11.5, -2.1], [-48.6, -2.1], ...Array.from({ length: 15 }, (_, i) => { const a = -.24 - i / 14 * (Math.PI * 2 - .48); return [-58 + Math.cos(a) * 9.5, Math.sin(a) * 9.5]; }), [-48.6, 2.1], [-11.5, 2.1]] : [q]);
export const inBay = (x, z) => { let odd = false; for (let i = 0, j = BAY.length - 1; i < BAY.length; j = i++) { const [a, b] = BAY[i], [c, d] = BAY[j]; if (b > z !== d > z && x < a + (c - a) * (z - b) / (d - b)) odd = !odd; } return odd; };
/** The north shore: how far south the land comes. */
const SHORE = [[-440, -80], [-370, -76], [-300, -70], [-215, -62], [-134, -54], [90, -54]];
export const shore = x => through(SHORE, x)[0];
const noise = (x, z) => Math.sin(x * .071 + z * .033) * .5 + Math.sin(x * .029 - z * .083 + 2) * .5;
/* Peaks: x, z, how high, how wide. The first is the one that all the country calls the Mountain. */
const PEAKS = [[-490, -345, 172, 176], [-430, -268, 88, 112], [-560, -430, 128, 160], [-400, -400, 96, 150], [-760, -520, 70, 150], [-470, -500, 130, 200], [-330, -470, 60, 140], [-650, -540, 90, 170]];
const HILL = { x: 86, z: 0, y: 17 };
/** What the mountains stand on: the plain, the quarry at 4, the plateau at 50. */
const foot = x => through([[-640, 50], [-633, 49], [-604, 30], [-566, 22], [-520, 8], [-440, 4], [-380, 1]], x)[0];
const massif = (x, z) => { let h = 0; for (const [px, pz, ph, pr] of PEAKS) { const d = Math.hypot(x - px, z - pz) / pr; if (d < 1) h = Math.max(h, ph * (1 - d) ** 1.25); } return h ? h + noise(x * 2.3, z * 2.3) * Math.min(12, h * .16) : 0; };
/** The hill of the chapel, over the village: flat on top, ten metres each way. Towards the village it falls steeply, so that one looks down on the roofs. */
const chapelHill = (x, z) => { const dx = x - HILL.x; return HILL.y * soft(1 - (Math.hypot(dx, (z - HILL.z) * .75) - 9) / (dx < 0 ? lerp(11, 34, clamp(Math.abs(z) / 40)) : 38)); };
KEEP(chapelHill);
/** How high the far ground is there. 0: water. */
export function heightAt(x, z) {
  if (x > 80 && x <= 104 && Math.abs(z) <= 50) return Math.max(1, chapelHill(x, z));
  if (x > -11.5 && x < 104 && z > -46 && z < (x < 30 ? 39.5 : 50) && (x > -8 || z < 30)) return x > 40 ? Math.max(1, chapelHill(x, z)) : 1;
  if (x < -765 && x > -856 && Math.abs(z + 110) < (x < -809 ? 14 : 5)) return through([[-809, 48], [-763, 52]], x)[0];
  if (x < -633 && x > -880 && z < (x > -768 ? -80 : -142)) return Math.max(50, 50 + massif(x, z) * .8);
  if (inBay(x, z)) return 0;
  if (z > 0 || x > -290 || x < -633) return terrain(x, z) ?? 1;   /* the hills of far/ground.js, exactly as they are drawn */
  return Math.max(terrain(x, z) ?? 1, x < -380 ? foot(x) : 1, massif(x, z));
}
/* The poles: up the village, over the bridge, past the station, over the mast of its signal (−8.5, −108.4), along the north side of the track, through the quarry, over the plateau, down the
   neck. In the plain they stand exactly here from near as well (plain/room.js). */
export const POLES = (() => {
  const way = [[62, 0], [30, -8], [12, -30.2], [9, -58], [12.6, -84], [-8.5, -108.4], [-40, -113], [-72, -113], [-104.5, -113], [-139.5, -113], [-250, -103], [-436, -104], [-520, -101], [-566, -100], [-598, -99], [-634, -102], [-700, -106], [-763, -106], [-812, -106]], out = [];
  way.slice(1).forEach(([x, z], i) => { const [a, b] = way[i], n = Math.max(1, Math.round(Math.hypot(x - a, z - b) / 31)); for (let k = 0; k < n; k++) out.push([lerp(a, x, k / n), lerp(b, z, k / n)]); });
  out.push(way.at(-1));
  return out.map(([x, z]) => [x, x > 20 && z > -46 ? lerp(1, 6, soft((x - 28) / 30)) : x < -526 && x > -566 ? 13 : x <= -566 && x > -606 ? 28 : x < -606 ? heightAt(x, z) || 48 : Math.min(4, heightAt(x, z)), z]);
})();

/* ---------- Colours ---------- */
export const C = {
  white: '#fff3e8', brick: '#c4704e', blue: '#2f5fa8', bronze: '#e0a82e', red: '#c8322a', ink: '#2a1420', wood: '#a8683f', gold: '#ffd772', glow: '#ffe9a0', iron: '#4a4456',
  field: '#f2c14e', field2: '#e2b13c', field3: '#d9a146', stubble: '#e8c887', olive: '#93994e', sand: '#f3d29c', earth: '#c98e63', bank: '#d79c78', road: '#e4b89c',
  hill: '#c99a68', hill2: '#b98a72', ridge: '#b08496', rock: '#8d6cae', rockLight: '#b79ad6', rockDark: '#6b4f8f', cut: '#e6d4ea', snow: '#f4e2ee',
  plateau: '#8d9cc0', cliff: '#7f7fae', cliffLight: '#a6a8cc', cape: '#5c5482', tower: '#3a2750', towerDark: '#2a1c40', towerLight: '#6a5284',
  train: '#2f6b4a', trainDark: '#23483a', roof: '#c8492f', silo: '#f6efe2', pine: '#5f8a52', south: '#a9a458', south2: '#ada559', south3: '#a3a056', strand: '#e4cf9e', bark: '#7d5a52', lampOff: '#a99ab8'
};

/* The air of each region. sky: six steps from the top down. glow: round the sun. haze: what is far fades into it, and warm: in the direction of the sun. */
const AIRS = {
  coast: { sky: ['#e9785f', '#ec8163', '#ef8b69', '#f29470', '#f49b76', '#f6a27c'], glow: ['#f9b37c', '#fcc47f', '#ffd88a'], disc: ['#ffe9a8', '#fff3c8'], haze: '#eda088', warm: '#fcc07e', sea: '#566a9e', crest: '#93a3cc', land: '#a6a25a', gold: '#ffd772', cloud: ['#f39a78', '#fbbd92'], lit: '#fff2e0', shade: '#cc99b8', ambient: '#f6c0b4', lamp: '#ffd9a8' },
  plain: { sky: ['#e58a55', '#e9975c', '#eca364', '#efae6c', '#f2b974', '#f3c27a'], glow: ['#f8c97c', '#fcd482', '#ffe08e'], disc: ['#ffecae', '#fff6d0'], haze: '#eab383', warm: '#fccf82', sea: '#5a6c9c', crest: '#98a6cc', land: '#b0a45a', gold: '#ffdf80', cloud: ['#efa878', '#fbcf98'], lit: '#fff4de', shade: '#cba0a8', ambient: '#f4cfa8', lamp: '#ffe0a8' },
  mountain: { sky: ['#8f5f9c', '#a56a9c', '#bb7799', '#d08694', '#e29690', '#eea78e'], glow: ['#f4b48c', '#f9c48c', '#ffd592'], disc: ['#ffe6ac', '#fff0c8'], haze: '#cf98a6', warm: '#f3b592', sea: '#4e5a94', crest: '#8490c0', land: '#8f8a78', gold: '#ffcf86', cloud: ['#c98aa0', '#f2b7a2'], lit: '#fff0ea', shade: '#a68fc6', ambient: '#d6bce0', lamp: '#ffd6b8' },
  plateau: { sky: ['#3d5c96', '#5272ab', '#6a89bd', '#839dc8', '#9cadce', '#b9b6cc'], glow: ['#dba9a6', '#ec9f86', '#f58c68'], disc: ['#ff7a54', '#ff9468'], haze: '#9ba8c8', warm: '#d8a6a8', sea: '#40568e', crest: '#7186b8', land: '#6f7f8e', gold: '#ffab84', cloud: ['#7f93bc', '#d6b0bc'], lit: '#f2ecff', shade: '#8c96cc', ambient: '#c0cbee', lamp: '#ffc8b0' },
  tower: { sky: ['#1d2a5c', '#2e3268', '#473a70', '#69406f', '#864669', '#a24d62'], glow: ['#c8502f', '#d85a34', '#e8683a'], disc: ['#e2452b', '#f4643a'], haze: '#85507a', warm: '#c4584a', sea: '#1c2558', crest: '#34408a', land: '#3a3a5e', gold: '#ff8a52', cloud: ['#4d3a6c', '#c25a52'], lit: '#e6c0c4', shade: '#7674b0', ambient: '#8f90c4', lamp: '#ff9a74' },
  night: { sky: ['#0a1030', '#0d1437', '#11193f', '#161f48', '#1c2752', '#232f5c'], glow: ['#2a3562', '#343a66', '#403f69'], disc: ['#403f69', '#403f69'], haze: '#212c58', warm: '#2c325c', sea: '#10183c', crest: '#25305f', land: '#1a2344', gold: '#1a2450', cloud: ['#141c44', '#1b2550'], lit: '#5d6aa8', shade: '#39427c', ambient: '#6470ac', lamp: '#8b96d6' }
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const NUM = Object.fromEntries(Object.entries(AIRS).map(([k, a]) => [k, Object.fromEntries(Object.entries(a).map(([n, v]) => [n, Array.isArray(v) ? v.map(rgb) : rgb(v)]))]));
const blend = (a, b, t) => t <= 0 ? a : t >= 1 ? b : Object.fromEntries(Object.keys(a).map(n => [n, Array.isArray(a[n][0]) ? a[n].map((c, i) => c.map((v, k) => lerp(v, b[n][i][k], t))) : a[n].map((v, k) => lerp(v, b[n][k], t))]));
/* Along the shore, from west to east. Between two of them the air changes slowly, over the whole of the way. */
const STOPS = [[-812, 'tower'], [-740, 'plateau'], [-650, 'plateau'], [-570, 'mountain'], [-440, 'mountain'], [-190, 'plain'], [90, 'plain']];
/** The colours of the air at a spot of the country, [r, g, b] each. night: 0 to 1. The hill, the village and the water are the coast. */
export function airAt(x, z, night = 0) {
  let i = 1; while (i < STOPS.length - 1 && STOPS[i][0] < x) i++;
  const [a, p] = STOPS[i - 1], [b, q] = STOPS[i], land = blend(NUM[p], NUM[q], soft((x - a) / (b - a)));
  const bay = soft((z + 84) / 52) * soft((x + 420) / 260);
  return blend(blend(land, NUM.coast, bay), NUM.night, night);
}

/** The sun is low in the west: what faces it is bright, roofs and ground nearly so, north and south walls are half in shade, east walls in shade. */
export function bakeAt(name) {
  const { lit, shade } = NUM[name.split('/').at(-1)] ?? NUM.coast;
  return ([nx, ny]) => { const k = clamp(.34 - nx * (nx < 0 ? .66 : .34) + .5 * Math.max(0, ny)) ** .8; return lit.map((v, i) => lerp(shade[i], v, k)); };
}

/* ---------- Shapes ---------- */
const S = (s, tint) => ({ s, tint });
const at = (parts, x, y, z, turn = 0, size = 1) => { const m = pose(x, y, z, turn, size); return parts.map(p => ({ s: placed(p.s, m), tint: p.tint })); };
const disc = (y0, y1, r0, r1 = r0, sides = 10, x = 0, z = 0) => loft([[y0, r0, r0, x, z], [y1, r1, r1, x, z]], sides);
/** The same as loft(), without the lids that nobody sees from afar. lids: 1 the lower one. */
const hoop = (rings, sides, lids = 0) => { const s = loft(rings, sides), from = (rings.length - 1) * sides * 18, to = from + (lids ? sides * 9 : 0), cut = (a, k) => a.slice(0, to / 3 * k); return { ...s, pos: cut(s.pos, 3), nor: cut(s.nor, 3), uv: cut(s.uv, 2), soft: cut(s.soft, 3) }; };
const drum = (y0, y1, r0, r1 = r0, sides = 10, x = 0, z = 0) => hoop([[y0, r0, r0, x, z], [y1, r1, r1, x, z]], sides);
const box = (x0, x1, y0, y1, z0, z1, skip = 'y') => block(x0, x1, y0, y1, z0, z1, { size: 0, skip });
const gable = (x0, x1, y0, y1, z0, z1) => shape(t => { const m = (z0 + z1) / 2, v = (x, y, z) => [x, y, z, 0, 0]; t(v(x0, y0, z1), v(x1, y0, z1), v(x1, y1, m)); t(v(x0, y0, z1), v(x1, y1, m), v(x0, y1, m)); t(v(x1, y0, z0), v(x0, y0, z0), v(x0, y1, m)); t(v(x1, y0, z0), v(x0, y1, m), v(x1, y1, m)); t(v(x1, y0, z1), v(x1, y0, z0), v(x1, y1, m)); t(v(x0, y0, z0), v(x0, y0, z1), v(x0, y1, m)); }, { flat: true });
/* Local metres of the plain. The axles must point the same way on either side of the bridge. */
export const MILLS = [{ x: 0, z: -36, face: .85 }, { x: -12, z: -22, face: -.3 }, { x: -24, z: 24, face: 2.4 }];
export const SHAPES = {
  /* Its foot is the yard, 48 m over the sea. r 6 up to the hall at 18 (the floor of the machine), a wide crown, and on the side of the bay the beam with
     three hooks: ΝΑΙ, ΟΧΙ, and one that is empty. Then it gets thinner up to the mast, 118 m over the yard: from the hill of the village, 920 m away,
     anything smaller is a scratch before the sun. */
  tower() {
    const stairs = shape(t => { const n = 24, p = i => { const a = Math.PI * .5 + i / n * TAU * 1.5, y = i / n * 17.6; return [Math.sin(a) * 8.6, y, Math.cos(a) * 8.6]; }; for (let i = 0; i < n; i++) { const [a, y, b] = p(i), [c, w, d] = p(i + 1); t([a, y - .8, b, 0, 0], [c, w - .8, d, 0, 0], [c, w + 1.1, d, 0, 0]); t([a, y - .8, b, 0, 0], [c, w + 1.1, d, 0, 0], [a, y + 1.1, b, 0, 0]); t([a, y - .8, b, 0, 0], [a * .7, y - .8, b * .7, 0, 0], [c, w - .8, d, 0, 0]); } });
    return [S(drum(0, 18, 6.4, 6, 12), C.tower), S(stairs, C.towerLight), S(loft([[16.6, 6], [18, 8.6], [19.2, 8.6]], 12), C.towerLight), S(drum(19.2, 24.4, 6.4, 6.4, 12), C.towerDark), S(loft([[24.4, 6.4], [25.6, 9], [28, 9], [29.4, 6]], 12), C.tower),
      S(box(6, 9.8, 28.6, 30.4, -11.5, 11.5, ''), C.towerLight), S(box(8.7, 9.3, 30.4, 33, -.3, .3), C.bronze), S(box(8.7, 9.3, 26.6, 28.6, 8, 8.6, ''), C.bronze),
      ...[-8.3, 0].flatMap(z => [S(loft([[24.4, .7, .7, 9, z], [25.4, 2.3, 2.3, 9, z], [27.6, 2.3, 2.3, 9, z], [28.6, .9, .9, 9, z]], 8), C.lampOff)]),
      S(loft([[29.4, 6.6], [66, 4.4], [68, 7.4], [72, 7.4], [74, 3.4], [98, 1.5]], 8), C.tower), S(drum(98, 118, .8, .2, 4), C.towerDark), S(loft([[46, 5.7], [47, 6.5], [49, 6.4], [50, 5.4]], 8), C.towerLight)];
  },
  lighthouse: () => [S(drum(0, 8.8, 2.2, 1.86), C.white), S(drum(8.8, 11.9, 1.86, 1.78), C.blue), S(drum(11.9, 18.5, 1.78, 1.62), C.white), S(disc(18.45, 19.35, 3.05), C.white), S(drum(19.35, 21.6, 1.45, 1.45, 8), C.iron), S(loft([[21.6, 1.95], [24.5, .15]], 8), C.blue)],
  silo: () => [S(drum(0, 15, 5, 5, 12), C.silo), S(loft([[15, 5.3], [18, .7]], 12), C.roof), S(box(4.6, 6.4, 0, 16.5, -.8, .8), C.wood), S(drum(6.6, 7.4, 5.06, 5.06, 12), C.field3)],
  mill: () => [S(drum(0, 7.6, 2.6, 2.1, 9), C.white), S(loft([[7.6, 2.4], [10.6, .15]], 9), C.wood), S(box(-2.9, -2, 7.4, 8, -.25, .25, ''), C.iron)],
  sails: () => [0, 1, 2, 3].flatMap(i => {
    const m = pose(0, 0, 0, 0, 1, 0, i * TAU / 4), sheet = (x0, x1, y0, y1, tint) => S(placed(shape(t => {
      const a = [x0, y0, 0, 0, 0], b = [x1, y0, 0, 0, 0], c = [x1, y1, 0, 0, 0], d = [x0, y1, 0, 0, 0];
      t(a, b, c); t(a, c, d); t(c, b, a); t(d, c, a);
    }, { flat: true }), m), tint);
    return [sheet(-.2, .2, 0, 5.4, C.wood), sheet(.2, 1.3, .9, 5.3, C.white)];
  }),
  /* The train of the plain as plain/train.js has it, one wagon each, along x with the engine at +x: a tank on each side of the boiler, a lamp in front · a coach with lit windows · an open one with
     benches · one for goods. The cream square is the plate of the letter. */
  engine: () => [S(box(-2.8, 2.8, .4, 1.1, -1.15, 1.15), C.iron), S(placed(drum(0, 3.4, .92, .92, 8), pose(-.78, 2.3, 0, 0, 1, 0, -Math.PI / 2)), C.train), S(box(-.78, 1.5, 1.1, 2.62, -1.34, 1.34), C.train), S(box(-2.8, -.78, 1.1, 3.5, -1.3, 1.3), C.trainDark), S(box(-3, -.6, 3.5, 3.95, -1.45, 1.45, ''), '#8d8672'), S(drum(3.1, 4.14, .27, .4, 6, 2.3), C.iron), S(drum(3.1, 3.7, .36, .24, 6, .42), C.bronze), S(box(2.62, 2.7, 1.5, 3.1, -.7, .7, 'xyYzZ'), C.iron), S(box(2.62, 2.9, 3.12, 3.68, -.26, .26, 'x'), '#fff3c4'), S(box(2.76, 2.9, .66, 1.2, -1.3, 1.3), C.red), ...[1, -1].map(s => S(box(-1.98, -1.02, 1.95, 2.95, s > 0 ? 1.31 : -1.35, s > 0 ? 1.35 : -1.31, s > 0 ? 'xXyYz' : 'xXyYZ'), '#4a3550'))],
  coach: () => [S(box(-2.7, 2.7, .4, .98, -1.1, 1.1), C.iron), S(box(-2.7, 2.7, .98, 3.32, -1.3, 1.3), C.train), S(box(-2.84, 2.84, 3.3, 3.78, -1.42, 1.42, ''), '#8d8672'), ...[1, -1].flatMap(s => [...[-2.02, -.97, .08, 1.14].map(x => S(box(x - .4, x + .4, 2.1, 3.05, s > 0 ? 1.31 : -1.35, s > 0 ? 1.35 : -1.31, s > 0 ? 'xXyYz' : 'xXyYZ'), C.glow)), S(box(-.53, .53, 1, 2.06, s > 0 ? 1.31 : -1.36, s > 0 ? 1.36 : -1.31, s > 0 ? 'xXyYz' : 'xXyYZ'), '#f6ead2')])],
  open: () => [S(box(-2.7, 2.7, .4, .98, -1.1, 1.1), C.iron), S(box(-2.7, 2.7, .98, 2.08, -1.3, 1.3), C.train), S(box(-2.5, 2.5, 2.08, 2.12, -1.1, 1.1, 'xXyzZ'), C.wood), S(box(2.6, 2.74, 2.08, 2.8, -1.3, 1.3), C.train), ...[-.9, .4, 1.7].map(x => S(box(x - .05, x + .05, 2.1, 2.24, -1.1, 1.1), '#7a5238')), ...[1, -1].map(s => S(box(-.53, .53, 1, 2.06, s > 0 ? 1.31 : -1.36, s > 0 ? 1.36 : -1.31, s > 0 ? 'xXyYz' : 'xXyYZ'), '#f6ead2'))],
  goods: () => [S(box(-2.7, 2.7, .4, .98, -1.1, 1.1), C.iron), S(box(-2.7, 2.7, .98, 2.32, -1.3, 1.3), C.train), S(box(-1.7, 1.7, 2.32, 2.36, -.8, .8), C.cut), S(box(-.6, .6, 2.32, 3.3, -.5, .5), '#f3e8ef'), ...[1, -1].map(s => S(box(-.53, .53, 1, 2.06, s > 0 ? 1.31 : -1.36, s > 0 ? 1.36 : -1.31, s > 0 ? 'xXyYz' : 'xXyYZ'), '#f6ead2'))],
  cabin: () => [S(box(-1.5, 1.5, 0, 2.3, -1.2, 1.2, ''), C.red), S(box(-1.54, 1.54, 1, 1.8, -1.24, 1.24, 'yY'), C.glow), S(box(-.1, .1, 2.3, 6.5, -.1, .1), C.iron), S(box(-.8, .8, 6.4, 6.7, -.2, .2, ''), C.iron)],
  upper: () => [S(box(-4, 4, 0, 4.4, -5, 5), C.cut), S(box(-4.8, 5.4, 4.4, 5, -5.8, 5.8, ''), C.red), S(box(3, 4.6, 5, 7, -1, 1), C.iron)],
  /* its front wall looks to −x, and is higher in the middle: there hangs the bell */
  chapel: () => [S(box(-2.6, 2.6, 0, 3, -1.9, 1.9), C.white), S(loft([[2.9, 1.7], [3.7, 1.55], [4.5, 1], [4.9, .1]], 9), C.blue), S(box(-2.69, -2.25, 2.6, 4.5, -.95, .95), C.white), S(box(-2.67, -2.6, 0, 2.1, -.5, .5, ''), C.blue), S(box(-.08, .08, 4.8, 6, -.08, .08), C.white), S(box(-.09, .09, 5.3, 5.5, -.4, .4, ''), C.white)],
  pine: () => [S(loft([[0, .3], [4.4, .2, .2, -.5]], 6), C.bark), S(loft([[3.4, .4, .4, -.5], [4.2, 2.7, 2.5, -.7], [5.2, 2.5, 2.3, -.8], [6.6, .5, .5, -.9]], 8), C.pine)]
};
const TRAIN = () => ['engine', 'coach', 'open', 'goods'].flatMap((id, i) => at([...SHAPES[id](), S(box(-2.44, 2.44, 0, .45, -.98, .98, 'yY'), C.iron), S(box(-3.04, 3.04, .69, .98, -.36, .36), C.iron)], 9 - i * 6, .06, 0));
/** Where it stands, the x of its middle: 0 before the red light, 1 at the platform, 2 back at the red light, 3 where the rails part, 4 at the silo (STANDS of plain/train.js). game.shared.lit.stands says which. */
export const STANDS = [10, 40, 27.2, -30, -71].map(x => x + OFFSET['k25/plain'].x);

export { box, drum, gable };
/** The houses of the village as coast/town.js has them (its HOUSES): x0, x1, z0, z1, roof. test/hill.test.js holds the two lists together. */
export const VILLAGE = [[28.4, 34.5, -12.2, -3, 10.8], [43.5, 50.5, -11, -3, 9.6], [50.5, 58, -11, -3, 10.4], [28.4, 36.4, 3, 12.2, 10.8], [36.4, 44, 3, 10.5, 9.2], [44, 51, 3, 10.5, 10], [51, 58, 3, 10.5, 10.8], [58.5, 68, -16, -6, 8.9], [58.5, 68, 6, 16, 11.8],
  [23.65, 30, -18.5, -12.2, 8], [2.5, 11, 12.2, 20, 10.8], [11, 19, 12.2, 18.5, 8.2], [19, 30, 12.2, 20, 7.6], [2.5, 8.1, -18.4, -13, 7.4], [5.9, 8.1, -13, -10.8, 13], [34.5, 43.5, -11.6, -5.2, 6.8], [17.5, 23.5, -17, -12, 8.1]], HOUSES = VILLAGE;

/* ---------- What is drawn ---------- */
/* Everything far has one material: colours that are baked, a fine grain on what is near enough, and the air between it and the eye. Its depth is
   its own: the last thing of it wipes the depth, so there is no far end, however short the lens. */
const NEAR = 60, THICK = 1650;
const FAR_GLSL = `uniform float range; uniform vec3 haze, warm, sunward; float airy(vec3 d, out vec3 air) { float l = length(d); float w = max(0., dot(d / l, sunward)); w *= w; w *= w; air = mix(haze, warm, w); return 1. - exp(-max(0., l - ${NEAR}.) / ${THICK}.); }
  vec4 placedFar(vec4 w) { vec4 p = projectionMatrix * viewMatrix * w; p.z = p.w - .8; return p; }`;

/** Triangles with their light in their colours. */
function heap(bake) {
  const pos = [], col = [], uv = [], tags = [];
  let tag = 0;
  const h = {
    get size() { return pos.length / 9; },
    /** What comes from here on stands in for what those regions build themselves: whose('plain'). 0: for nobody. */
    of(m) { tag = m; return h; },
    tri(a, b, c, tint, { light = true, grain = 0, glow = false } = {}) {
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n);
      if (l < 1e-9) return h;
      const k = light && !glow ? bake(n.map(v => v / l)) : [1, 1, 1], t = rgb(tint).map((v, i) => v * k[i]), up = Math.abs(n[1] / l) > .6;
      for (const p of [a, b, c]) { pos.push(...p); col.push(...t); uv.push(...(glow ? [1000.01, .01] : !grain ? [.01, .01] : up ? [p[0] / grain, p[2] / grain] : [(p[0] + p[2]) / grain, p[1] / grain])); }
      tags.push(tag);
      return h;
    },
    quad: (a, b, c, d, tint, o) => h.tri(a, b, c, tint, o).tri(a, c, d, tint, o),
    add(parts, ...where) {
      for (const { s, tint } of where.length ? at(parts, ...where) : parts) { const t = rgb(tint); for (let i = 0; i < s.pos.length; i += 3) { const k = bake([s.nor[i], s.nor[i + 1], s.nor[i + 2]]); pos.push(s.pos[i], s.pos[i + 1], s.pos[i + 2]); col.push(t[0] * k[0], t[1] * k[1], t[2] * k[2]); uv.push(.01, .01); if (i % 9 === 0) tags.push(tag); } }
      return h;
    },
    geometry() { const g = share({ position: [pos, 3], color: [col, 3], uv: [uv, 2] }); g.computeBoundingSphere(); if (tags.some(Boolean)) g.userData.of = Uint8Array.from(tags); return g; }
  };
  return h;
}

let grainMap = null, waterMap = null, skyMap = null;
const dots = (w, h, put) => { const d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = put(x, y), i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; } const t = new THREE.DataTexture(d, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
const dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
/** Short strokes along one way, as stalks and as cracks. Its first dot is white: what has no grain wears that one. */
function grain() {
  const r = dice(77), a = new Uint8Array(64 * 64).fill(246);
  for (let i = 0; i < 330; i++) { const x = r() * 64 | 0, y = r() * 64 | 0, n = 1 + r() * 4 | 0, v = [214, 226, 236, 255][r() * 4 | 0]; for (let k = 0; k < n; k++) a[(y + k) % 64 * 64 + x] = v; }
  a[0] = 255;
  return dots(64, 64, (x, y) => { const v = a[y * 64 + x]; return [v, v, v]; });
}
/** r: how dark the water is, g: how much of a ripple, b: when the light of the sun catches it. The water is calm: a few short strokes, far apart. */
function water() {
  const r = dice(5), a = Array.from({ length: 64 * 64 }, () => [128, 0, r() * 255]);
  for (let i = 0; i < 13; i++) { const y = (r() * 32 | 0) * 2, x = r() * 64 | 0, n = 3 + r() * 7 | 0, c = [[118, 0], [140, 0], [140, 90], [146, 200]][r() * 4 | 0]; for (let k = 0; k < n; k++) { const p = a[y * 64 + (x + k) % 64]; p[0] = c[0]; p[1] = c[1]; } }
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64;) { const n = 2 + r() * 5 | 0, v = r() * 255; for (let k = 0; k < n && x < 64; k++, x++) a[y * 64 + x][2] = v; }
  return dots(64, 64, (x, y) => a[y * 64 + x]);
}

/* The sky: numbers of colours, not colours, so that the whole of it can change slowly from one region to the next. 0 to 5 the steps from the top down,
   6 a cloud, 7 its lit underside. 16 more: a star there, at night. Below the horizon: 8, the end of the sea. */
const W = 1536, H = 160, HORIZON = 146, DOT = TAU / W;
function sky() {
  const a = new Uint8Array(W * H), r = dice(23), up = deg => Math.tan(deg * R) / DOT, wave = (x, ...f) => f.reduce((s, [n, k, p]) => s + Math.sin(x / W * TAU * n + p) * k, 0);
  const put = (x, y, v) => { x = ((Math.round(x) % W) + W) % W; y = Math.round(y); if (y >= 0 && y < HORIZON) a[y * W + x] = v; };
  for (let x = 0; x < W; x++) {
    const west = Math.max(0, Math.cos((x / W * 360 - SUN.bearing) * R)) ** 2, k = 1 + .7 * west;
    [24, 18, 12.5, 8, 4].forEach((deg, i) => { const y = Math.round(HORIZON - up(deg * k) + wave(x, [3, 1.5, i], [11, .8, i * 2])); for (let j = Math.max(0, y); j < HORIZON; j++) a[j * W + x] = i + 1; if (x + i & 1) put(x, y - 2, i + 1); else { put(x, y - 1, i + 1); put(x, y - 4, i + 1); } });
    for (let j = HORIZON; j < H; j++) a[j * W + x] = 8;
  }
  for (let i = 0; i < 420; i++) { const x = r() * W | 0, y = r() * (HORIZON - 14) | 0; if (a[y * W + x] < 6) a[y * W + x] += 16; }
  /* Long flat clouds, lit from below. */
  for (let i = 0; i < 17; i++) {
    const x = i * W / 17 + r() * 60, y = HORIZON - up(10 + r() * 15), n = 5 + Math.floor(r() * 7), blob = (cx, cy, rx, ry, v) => { for (let j = Math.ceil(-ry); j <= ry; j++) { if (cy + j > y + 1.5) break; const w = rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)); for (let k = Math.ceil(-w); k <= w; k++) put(cx + k, cy + j, v); } };
    for (let k = 0; k < n; k++) { const cx = x + (k - n / 2) * 11 + r() * 6, cy = y - r() * 2, rx = 9 + r() * 12, ry = 2.5 + r() * 3.5; blob(cx, cy, rx, ry, 6); blob(cx, cy + ry * .45, rx * .8, Math.max(1, ry * .32), 7); }
  }
  const t = new THREE.DataTexture(a, W, H, THREE.RedFormat); t.unpackAlignment = 1; t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
}

/** A flat outline cut into triangles: [[x, z]…] → [[x, z]…], three corners each. */
function cut(points) {
  const area = points.reduce((s, [x, z], i) => { const [a, b] = points[(i + 1) % points.length]; return s + x * b - a * z; }, 0), p = area < 0 ? [...points].reverse() : [...points], out = [];
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), holds = (q, a, b, c) => side(a, b, q) >= 0 && side(b, c, q) >= 0 && side(c, a, q) >= 0;
  for (let found = true; p.length > 3 && found;) { found = false; for (let i = 0; i < p.length && !found; i++) { const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length]; if (side(a, b, c) <= 0 || p.some(q => q !== a && q !== b && q !== c && holds(q, a, b, c))) continue; out.push(a, b, c); p.splice(i, 1); found = true; } }
  return p.length === 3 ? [...out, ...p] : out;
}

/** What each region has itself besides its own landmarks, how much of the ground round it, and whether water lies under it. */
/** The corners of the mountains as they are drawn, for what stands on them (far/west.js). Filled with the first country. */
export const DRAWN = { massif: null };
const HERE = { town: { water: true }, coast: { water: true }, plain: { water: true }, mountain: { water: false }, plateau: { water: false }, tower: { water: true } };
const LENS = 260;
const SHAPED = new Map();   /* what has been made: { shape, dice } */
export const lit = ['lighthouse', 'tolls', 'train', 'mills', 'cable', 'lights', 'tower', 'sun'];

export function createCountry(name, options, rest) { return steps(country(name, options), rest); }
function* country(name, { scene, lit: says = () => null, lights = true, sea: wet } = {}) {
  const here = long(name), off = offset(here), self = here.split('/')[1], mine = id => LANDMARKS[id].region === self, group = new THREE.Group(), away = new THREE.Matrix4().makeTranslation(-off.x, -off.y, -off.z), chunks = [];
  group.name = 'country'; group.matrixAutoUpdate = false; Object.assign(scene.userData, { far: LENS, offset: off });
  grainMap ??= grain(); waterMap ??= water(); skyMap ??= sky();
  const sunAt = () => { const a = Math.atan2(SUN.x - eye.x - off.x, eye.z + off.z - SUN.z), e = (SUN.up - night * 13) * R; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; };
  const air = { range: { value: 1 }, haze: { value: new THREE.Color() }, warm: { value: new THREE.Color() }, sunward: { value: new THREE.Vector3(Math.sin(SUN.bearing * R), 0, -Math.cos(SUN.bearing * R)) }, tint: { value: new THREE.Color('#fff') } };
  const eye = new THREE.Vector3();
  /* How far each region is drawn itself beside this one, metres from the eye, by its place in REGIONS: 0 where none is (far.real). What stands in for it nearer than that is not drawn. */
  const realm = { value: new Float32Array(8) }, GONE = 'uniform float gone[8]; attribute float whose;', isReal = at => `(whose > .5 && distance(${at}, cameraPosition) < gone[int(whose - .5)])`;
  let night = 0, order = -400, late = -190, thrown = 0, resting = false;
  const die = dice(91), rnd = () => { thrown++; return die(); };

  /** One thing to draw. All of them stand in the country, and the group brings them into the region. */
  /* The water first, then all that is solid; behind it the bare ground, the sky and the sun, painted only where nothing stands before them (half of the
     sky is never seen, and on a weak computer it is the dearest thing in the picture); then what shines through, and the end. at: its place in that row. */
  function put(object, { cull = true, at = null, of = 0 } = {}) {
    object.frustumCulled = false; object.matrixAutoUpdate = false; object.renderOrder = at === 'late' ? late++ : at ?? order++; object.updateMatrix(); group.add(object);
    const c = { object, cull, on: true, of };   /* of: all of it stands in for what those regions build themselves (whose()), and it moves: what stands still says so triangle by triangle */
    chunks.push(c); object.userData.chunk = c;
    return object;
  }
  const solid = new THREE.ShaderMaterial({
    uniforms: { ...air, map: { value: grainMap } }, vertexColors: true,
    vertexShader: `uniform vec3 tint; varying vec3 c, a; varying float h; varying vec2 g; ${FAR_GLSL}
      void main() { vec4 w = modelMatrix * vec4(position, 1.); h = airy(w.xyz - cameraPosition, a); if (uv.x > 900.) { h *= .4; c = color * (1. - h); } else c = color * tint * (1. - h); a *= h; g = uv; gl_Position = placedFar(w); }`,
    fragmentShader: 'uniform sampler2D map; varying vec3 c, a; varying float h; varying vec2 g; void main() { gl_FragColor = vec4(c * texture2D(map, g).r + a, 1.); }'
  });
  solid.name = 'far';
  /* What is on the hills all round takes the light of the place one looks from: violet at the plateau, dark at the tower. */
  const dusk = { value: new THREE.Color('#fff') }, slopes = solid.clone(); Object.assign(slopes.uniforms, solid.uniforms, { tint: dusk }); slopes.name = 'far hills';
  const smooth = new Map([solid, slopes].map(m => [m, bald(m)])), dress = (shape, m) => grained(shape, off) ? m : smooth.get(m);
  /* The shapes are the same for all regions, so they are made once, and what is on the card stays there from one region to the next. own: this
     region has it another way. The dice go on as if it had been made again, or the next thing would come out differently.
     of: 'plain', 'plateau mountain': it stands in for what those regions build themselves, so it is left out where one of them is drawn beside this one (far.real). Whatever is made
     only `if (self !== 'plain')` says of: 'plain'. Part of a mesh: p.of(whose('plain')) before it and p.of(0) after. test/beside.test.js holds the two sides of a border together. */
  const mesh = (fill, o) => {
    const key = `${o.name}${o.own ? ' ' + self : ''}`;
    let made = SHAPED.get(key);
    if (!made) { const p = heap(bakeAt(o.region ?? 'plain')), from = thrown; p.of(whose(o.of)); fill(p); SHAPED.set(key, made = { shape: p.size ? p.geometry() : null, dice: thrown - from }); } else for (let i = 0; i < made.dice; i++) rnd();
    if (!made.shape) return null;
    const m = o.hills ? slopes : solid, q = put(new THREE.Mesh(made.shape, o.bald && bay ? smooth.get(m) : dress(made.shape, m)), { of: whose(o.of) }); q.name = `far ${o.name}`; return q;
  };

  /* bald: far off on one side, though its box reaches to where one stands (the ranges go all the way round): from the bay nobody sees a pattern on it */
  const bay = self === 'coast' || self === 'plain' || self === 'wheel';
  /* In the village nobody ever sees the bare ground under everything, only here and there a dot of it along a shore. So there it is not drawn, over the whole lower half of the picture: it
     is the colour behind everything. (It stands there all the same, tools/play/gaps.mjs asks for it.) */
  const bare = self === 'coast';
  /* ---------- Sky and sun ---------- */
  const palette = new Uint8Array(32 * 4).fill(255), paint = new THREE.DataTexture(palette, 32, 1); paint.magFilter = paint.minFilter = THREE.NearestFilter;
  {
    const pos = [], uv = [], N = 48, D = 50, top = HORIZON * DOT * D, low = -(H - HORIZON) * DOT * D;
    for (let i = 0; i < N; i++) { const p = (k, y, v) => { const a = k / N * TAU; pos.push(Math.sin(a) * D, y, -Math.cos(a) * D); uv.push(k / N, v); }; p(i, low, 1); p(i + 1, low, 1); p(i + 1, top, 0); p(i, low, 1); p(i + 1, top, 0); p(i, top, 0);
      if (bare) { p(i, top, -1); p(i + 1, top, -1); pos.push(0, D, 0); uv.push(0, -1); } }   /* overhead it is all of the highest step. Elsewhere that is the colour behind everything */
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    put(new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, depthWrite: false, uniforms: { map: { value: skyMap }, paint: { value: paint } },
      vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position.z = gl_Position.w * .9999999; }',
      fragmentShader: 'uniform sampler2D map, paint; varying vec2 u; void main() { gl_FragColor = vec4(texture2D(paint, vec2((texture2D(map, u).r * 255. * step(0., u.y) + .5) / 32., .5)).rgb, 1.); }'
    })), { cull: false, at: -198 }).name = 'far sky';
  }
  const sunColours = { value: Array.from({ length: 5 }, () => new THREE.Color()) }, sunWay = { value: new THREE.Vector3() };
  {
    /* Three steps of glow, wide and flat, and the disc in two. */
    const pos = [], n = 24;
    [[14, 8.6], [10.6, 6.9], [7.9, 6], [1, 1], [.84, .84]].forEach(([rx, ry], i) => { const k = i < 3 ? 1 : SUN.r; for (let j = 0; j < n; j++) { const p = b => pos.push(Math.sin(b / n * TAU) * rx * k * R, Math.cos(b / n * TAU) * ry * k * R, i); pos.push(0, 0, i); p(j + 1); p(j); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    put(new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, depthWrite: false, uniforms: { way: sunWay, colours: sunColours },
      vertexShader: 'uniform vec3 way, colours[5]; varying vec3 c; void main() { c = colours[int(position.z + .5)]; vec3 s = normalize(cross(way, vec3(0., 1., 0.))); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (way + s * position.x + cross(s, way) * position.y) * 20., 1.); gl_Position.z = gl_Position.w * .9999999; }',
      fragmentShader: 'varying vec3 c; void main() { gl_FragColor = vec4(c, 1.); }'
    })), { cull: false, at: -197 }).name = 'far sun';
  }

  /* ---------- The ground and the water ---------- */
  /* Under everything lies land, out to the horizon: whatever height one looks from, no water goes that far. The water is the bay and nothing else, and
     it is drawn over the ground, so it ends where its outline ends. Far off it takes the colour of the sky over the far shore, near the eye its own.
     The light of the sun lies on it as one path of broken strokes: it begins at the far shore under the sun and comes towards the eye, few strokes near
     and many far off, and it lies on the water only: where land is in between, there is none. Its strokes are rows of the picture and not of the water, each a
     row and a half of a small screen high, counted from the horizon: so from the pier, where the whole bay is a finger high, it is the same path as from the
     hill. In every other row there is often nothing, and none is as long as the next: it never closes to a shape, or there would be a second sun. */
  yield;
  const seaLook = { sea: { value: new THREE.Color() }, crest: { value: new THREE.Color() }, gold: { value: new THREE.Color() }, mirror: { value: new THREE.Color() }, land: { value: new THREE.Color() }, drift: { value: new THREE.Vector2() }, eye: { value: new THREE.Vector3() } };
  {
    /* No corner right under the eye, and none straight to its side: there w is 0, and a corner like that is not drawn right everywhere. */
    const pos = [], rings = [40, 110, 260, 600, 1400, 3400, 9000], n = 18, p = (r, k) => pos.push(Math.sin(k / n * TAU + .123) * r, -.8, -Math.cos(k / n * TAU + .123) * r);
    for (let k = 1; k + 1 < n; k++) { p(40, 0); p(40, k); p(40, k + 1); }
    rings.slice(1).forEach((r, i) => { const q = rings[i]; for (let k = 0; k < n; k++) { p(q, k); p(r, k + 1); p(r, k); p(q, k); p(q, k + 1); p(r, k + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    put(new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { ...air, land: seaLook.land, eye: seaLook.eye },
      vertexShader: `uniform vec3 eye, land, tint; varying vec3 c; ${FAR_GLSL}
        void main() { vec4 w = modelMatrix * vec4(position + vec3(eye.x, 0., eye.z), 1.); vec3 a; float h = airy(w.xyz - cameraPosition, a); c = land * tint * (1. - h) + a * h; gl_Position = placedFar(w); }`,
      fragmentShader: 'varying vec3 c; void main() { gl_FragColor = vec4(c, 1.); }'
    })), { cull: false, at: -199 }).name = 'far ground'; chunks.at(-1).on = !bare;
  }
  {
    /* r: from the eye along the way to the sun, and across it. high: the eye over the water. So a dot needs no more than its distance. Only the few that lie towards the sun are asked for its
       light: they are a wedge of their own, drawn on the water that is there already, and nowhere else (GreaterEqualDepth: where there is no water yet, all is further away) */
    const dot = `uniform sampler2D map; uniform vec3 sea, crest, gold, mirror, tint, haze, warm; uniform vec2 drift; varying vec2 r, at; varying float high;
        float dice(float n) { return fract(sin(n * 12.9898 + 4.1) * 43758.5453); }
        void main() {
          float l = sqrt(dot(r, r) + high * high), steep = high / l, w = max(0., r.x / l), h = 1. - exp(-max(0., l - ${NEAR}.) / ${THICK}.); w *= w; w *= w; vec3 t = texture2D(map, at).rgb;
          float k = floor(smoothstep(.012, .2, steep) * 4. + t.b * .8) / 4.;
          vec3 c = mix(mirror, sea, min(1., k)) * (.9 + t.r * .2); c = mix(c, crest, t.g * .5);
          #ifdef SUN
            float u = r.y / max(1., r.x), wide = .021 + .075 * steep;
            if (r.x < 14. || abs(u) > wide * 1.4) discard;
            float row = floor(steep / .0036), n = row * 7.3 + floor((drift.x * 128. + 16. * dice(row)) / 8.) * 3.1, many = max(1. - smoothstep(.03, .18, steep), smoothstep(80., 420., r.x));
            float there = step(dice(n), many * (mod(row, 2.) < 1. ? .97 : .4)), part = wide * (.3 + .7 * dice(n + 1.7)), from = wide * .75 * (dice(n + 4.1) - .5);
            if (there > 0. && abs(u - from) < part) c = mix(gold, c, .16);
          #endif
          gl_FragColor = vec4(mix(c * tint, mix(haze, warm, w), h), 1.);
        }`, where = `${FAR_GLSL} uniform vec3 eye; uniform vec2 drift; varying vec2 r, at; varying float high;
        void lies(vec4 w) { vec3 d = w.xyz - cameraPosition; r = vec2(dot(d.xz, sunward.xz), dot(d.xz, vec2(-sunward.z, sunward.x))); high = -d.y; at = (w.zx + eye.zx - cameraPosition.zx) / 22. + drift; gl_Position = placedFar(w); }`;
    const lying = (corners, main, more) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3)); g.computeBoundingSphere(); return new THREE.Mesh(g, steady(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...air, ...seaLook, map: { value: waterMap } }, vertexShader: `${where} void main() { ${main} }`, fragmentShader: dot, ...more }))); };
    /* before the village in squares, so that none of it is painted behind the houses */
    const all = cut(WATER), pieces = Array.from({ length: all.length / 3 }, (_, i) => all.slice(i * 3, i * 3 + 3)).flatMap(t => t.some(q => q[0] > -170) ? squares(t, { step: 80 }) : [t]).flatMap(q => q.slice(2).flatMap((_, i) => [q[0], q[i + 1], q[i + 2]]));
    const o = put(lying(pieces.flatMap(([x, z]) => [x, 0, z]), 'lies(modelMatrix * vec4(position, 1.));')); o.name = 'far water'; o.userData.sift = sieve(o, { cell: 80 });
    put(lying([-1, 0, 14, 1, 0, 14, 1, 0, 1100, -1, 0, 14, 1, 0, 1100, -1, 0, 1100], `float y = modelMatrix[3].y, a = position.z, b = position.x * (1.42 * (.021 * a + .075 * (cameraPosition.y - y)) + .1);
      lies(vec4(cameraPosition.x + sunward.x * a - sunward.z * b, y, cameraPosition.z + sunward.z * a + sunward.x * b, 1.));`, { defines: { SUN: '' }, depthFunc: THREE.GreaterEqualDepth, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }), { cull: false }).name = 'far path';
  }

  /* ---------- The land ---------- */
  yield;
  const hem = (p, a, b, tint, deep = 40) => p.quad([a[0], a[1] - deep, a[2]], [b[0], b[1] - deep, b[2]], b, a, tint).quad([b[0], b[1] - deep, b[2]], [a[0], a[1] - deep, a[2]], a, b, tint);
  const jig = k => (rnd() - .5) * k, coastLine = (p, pts, y, tint, low = -1.5, out = 5) => pts.slice(1).forEach(([x, z], i) => { const [a, b] = pts[i]; p.quad([a, y, b], [a, low, b + out], [x, low, z + out], [x, y, z], tint, { grain: 9 }); });
  mesh(p => {
    /* Fields: strips that somebody ploughs, each its own gold. The track runs between two rows of them. */
    const cols = [-440, -404, -366, -330, -292, -258, -222, -190, -160, -134, -104, -70, -40, -8, 24, 60, 96], rows = [-114.5, -138, -168, -205, -250, -305, -375, -460], tints = [C.field, C.field2, C.field3, C.stubble, C.field, C.field2, C.olive];
    const lean = rows.map(() => cols.map((_, i) => i && i < cols.length - 1 ? jig(16) : 0)), Y = .95, o = { grain: 6 };
    /* In the plain itself all of this is built near by, as far as BUILT in the west (plain/room.js). There it would lie under everything, and that is half of every picture painted twice. */
    const BUILT = -330, quad = (...q) => { const far = q[0][0] < BUILT || q[3][0] < BUILT; if (far || self !== 'plain') { p.of(far ? 0 : whose('plain')); p.quad(...q); p.of(0); } return { quad }; };
    for (let i = 0; i + 1 < cols.length; i++) {
      const a = cols[i], b = cols[i + 1], s = shore(a), t = shore(b), m = lerp(s, -105.5, .5), n = lerp(t, -105.5, .5);
      const g = x => Math.max(Y, through([[-440, 3.9], [-330, 2.2], [-250, 1.4], [-134, Y]], x)[0]);
      quad([a, g(a), m], [a, g(a), s], [b, g(b), t], [b, g(b), n], tints[(i * 3 + 1) % 5], o).quad([a, g(a), -105.5], [a, g(a), m], [b, g(b), n], [b, g(b), -105.5], tints[(i * 2) % 6], o);
      quad([a, g(a), -114.5], [a, g(a), -105.5], [b, g(b), -105.5], [b, g(b), -114.5], C.bank, o);
      for (let j = 0; j + 1 < rows.length; j++) { const A = j ? lean[j][i] : 0, B = j ? lean[j][i + 1] : 0, D = lean[j + 1][i], E = lean[j + 1][i + 1], k = j ? 1 : 0; quad([a + D, g(a), rows[j + 1]], [a + A, g(a), rows[j]], [b + B, g(b), rows[j]], [b + E, g(b), rows[j + 1]], tints[(i * 5 + j * 3 + (rnd() * 3 | 0)) % (j > 3 ? 7 : 6)], o); }
    }
    /* The plain draws the sand down to the water, leaving a gap for the ditch. Keep only the distant bank and the canal here. */
    const wall = STRAND.wall + OFFSET['k25/plain'].x, split = [wall, shore(wall)];
    coastLine(p, SHORE.slice(0, 2), 1, C.sand);
    if (self !== 'plain') { p.of(whose('plain')); coastLine(p, [...SHORE.slice(1, -1), split], 1, C.sand); p.of(0); }
    coastLine(p, [split, SHORE.at(-1)], 1, C.sand); offshore(p, shore);
  }, { name: 'fields', own: self === 'plain' });
  /* The hills round it all, one mesh for each side: their shape is far/ground.js, what stands on them far/{south,west,north,near}.js. */
  yield;
  const hillside = (side, tint, x0 = -1e4, x1 = 1e4) => mesh(p => {
    let q = patches().find(q => q.name === side);
    /* Beyond the bay only the outline of each ridge shows through. Keep every column along the
       shore, but leave out alternate rows running up the far side of the hills. */
    if (side === 'south' && self === 'wheel') {
      const row = (_, j) => j < 4 || !(j % 2);
      q = { ...q, vs: q.vs.filter(row), H: q.H.map(heights => heights.filter(row)) };
    }
    land(p, q, tint, { skip: (i, j) => {
      if (side === 'east') p.of(q.us[i] < 260 && q.vs[j] >= -166 && q.vs[j] < -50 ? whose('wheel') : 0);
      return q.us[i] < x0 || q.us[i] >= x1;
    } });
  }, { name: `${side} hills ${x0}`, own: side === 'south' && self === 'wheel', hills: true, bald: x1 <= -225 });
  yield;
  const mix = (list, i, j) => list[Math.floor(Math.abs(Math.sin(i * 12.9 + j * 78.2) * 43758.5) % 1 * list.length)], greens = [C.south, C.south2, C.south3], dry = ['#b5a25b', '#b19d5a', '#baa65f'];   /* calm: what is on them makes them alive */
  /* The bottom of a valley is fresh, and the higher a slope the more it has of the violet of the evening: so a meadow and the hill behind it are two things, also from afar. */
  const blend = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const rise = (list, x, y, z, i, j) => { const near = Math.max(0, Math.min(1, (Math.hypot(x - 74, z - 20) - 40) / 60)), t = mix(list, i, j), k = Math.max(0, Math.min(1, (y - 7) / 46)); return y < 7 ? blend(t, '#bcc05e', .42 * near) :   /* round the village it is the green of the coast itself */ blend(t, '#8a7a74', (.1 + .34 * k) * near); };
  for (const [x0, x1] of [[-1e4, -620], [-620, -225], [-225, 31], [31, 1e4]]) hillside('south', (x, y, z, i, j) => j === 0 && x < 30 && x > -888 ? C.strand : j === 2 && x > -700 && x < -40 ? C.road : rise(x > 90 ? dry : greens, x, y, z, i, j), x0, x1);
  hillside('west', (x, y, z, i, j) => rise(greens, x, y, z, i, j)); hillside('east', (x, y, z, i, j) => x < 112 && Math.abs(z) < 40 ? C.olive : rise(dry, x, y, z, i, j)); hillside('north', (x, y, z, i, j) => rise(dry, x, y, z, i, j)); hillside('knoll', (x, y, z, i, j) => mix(dry, i, j));
  mesh(p => {
    /* From the high end of the slide one sees over the eastern hills. Their last
       column ends at 540, short of the foot of the range. Let the meadow run under both. */
    if (self === 'wheel') p.quad([505, 0, -460], [505, 0, 50], [750, 6, 50], [750, 6, -460], C.south3, { grain: 20 });
    /* Under the edge of what the coast builds the ground goes on: two edges that only meet let the light through. */
    for (const [a, b] of [[31, 60], [60, 90], [90, 104]]) { const y = x => terrain(x, 50) - .25; p.quad([a, y(a), 41], [a, y(a), 52], [b, y(b), 52], [b, y(b), 41], C.south, { grain: 14 }); }
    /* the strand goes down into the water, and the hollow behind the neck of the tower is dry ground */
    const line = BAY.slice(BAY.findIndex(([x, z]) => x === 31 && z === 50)); line.slice(1).forEach(([c, e], i) => { const [a, b] = line[i], d = Math.hypot(c - a, e - b), x = (e - b) / d * 5, z = -(c - a) / d * 5; p.quad([a, 1, b], [a - x, -1.5, b - z], [c - x, -1.5, e - z], [c, 1, e], C.strand, { grain: 9 }); });
    p.quad([-884, 1, -146], [-884, 1, -103], [-766, 1, -103], [-766, 1, -146], C.south3, { grain: 14 });
    road(p, [[59, 47], [57, 62], [44, 77], [20, 84], [-8, 91], [-42, 98]], { wide: 5, tint: C.road, step: 16, layer: 2 });   /* from the village to the road along the water */
  }, { name: 'banks', hills: true });
  /* Higher hills behind them, far off: they close the view all the way round, and the sun stands over them. */
  yield;
  mesh(p => RANGES.forEach((r, i) => range(p, r, { deep: i ? 330 : 300 })), { name: 'ranges', hills: true, bald: true });
  /* The hill of the chapel, for everybody but the coast, which builds it. */
  if (self !== 'coast') mesh(p => { const xs = [40, 56, 67, 77, 94], zs = [-50, -26, -9, 9, 26, 50], v = (x, z) => [x, x < 60 ? 1 : Math.max(1, chapelHill(x, z)), z]; for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) { const a = v(xs[i], zs[j]), b = v(xs[i], zs[j + 1]), c = v(xs[i + 1], zs[j + 1]), d = v(xs[i + 1], zs[j]); p.tri(a, b, c, C.olive, { grain: 14 }).tri(a, c, d, C.olive, { grain: 14 }); } }, { name: 'hill', region: 'coast', of: 'coast' });
  if (self !== 'coast') mesh(p => {
    p.add([S(box(-11.5, 90, -2, .96, -46, 30, 'y'), C.road), S(box(-8, 30, -2, .96, 30, 40, 'y'), C.strand), S(box(30, 90, -2, .96, 30, 50, 'y'), C.south), S(box(-60, -11.5, -2, 1, -2.5, 2.5, 'y'), C.road), S(loft([[-2, 10, 10, -58], [1, 10, 10, -58]], 14, true), C.road), S(loft([[-2, 4, 4, -70.5], [1, 4, 4, -70.5]], 10, true), C.road), S(box(-68, -60, -2, 1, -2.2, 2.2, 'y'), C.road)]);
    p.add(HOUSES.filter(([, x1]) => x1 !== 8.1).map(([x0, x1, z0, z1, y]) => S(box(x0, x1, 0, y + .4, z0, z1), C.white))); fronts(p, HOUSES, { C }); quay(p, { S, C, loft, box, hoop });
    p.add([S(box(58, 68, 0, 5, -6, 6), C.road), S(hoop([[1, .6], [5, .45], [6.4, 6], [9, 5.4], [11.4, .2]].map(([y, r]) => [y, r, r, 12.6, 4.8]), 7), C.pine)]);
    p.add(SHAPES.chapel(), 88, 17, -4.4); p.add([S(drum(0, 5.4, .52, .35, 5), C.bark), S(hoop([[4.8, .32, .32], [5.4, 3.8, 4.7], [6.8, 3.2, 4], [7.6, .35, .35]], 7), C.pine)], 82, 17, 4); p.add(SHAPES.lighthouse(), -70.5, 1, 0);
  }, { name: 'village', region: 'coast', of: 'coast' });

  /* The mountains. Their feet are the quarry, and in the west the plateau. */
  mesh(p => {
    const xs = [-880, -835, -790, -750, -712, -676, -644, -615, -588, -560, -534, -508, -482, -455, -428, -398, -365, -330, -290], zs = [-142, -170, -198, -228, -260, -292, -325, -360, -400, -450, -520, -600];
    const y = (x, z) => x < -633 ? z > -165 ? 49.35 : 50 + massif(x, z) * .8 : Math.max(foot(x), massif(x, z)), pt = xs.map((x, i) => zs.map((z, j) => { const a = x + (j && i && i < xs.length - 1 ? jig(13) : 0), b = z + (j ? jig(12) : 0); return [a, y(a, b), b]; }));
    DRAWN.massif = pt;
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
      const a = pt[i][j + 1], b = pt[i][j], c = pt[i + 1][j], d = pt[i + 1][j + 1], tint = (q, w, e) => { const h = (q[1] + w[1] + e[1]) / 3; return h > 128 ? C.snow : h < 9 && xs[i] > -440 ? C.field3 : h > 84 ? C.rockLight : (i * 7 + j * 5) % 3 ? C.rock : C.rockDark; };
      if (i + j & 1) p.tri(a, b, c, tint(a, b, c), { grain: 30 }).tri(a, c, d, tint(a, c, d), { grain: 30 }); else p.tri(a, b, d, tint(a, b, d), { grain: 30 }).tri(b, c, d, tint(b, c, d), { grain: 30 });
    }
    /* Its edges go down into the ground, so that one never sees under it. */
    for (let i = 0; i + 1 < xs.length; i++) { const a = pt[i][0], b = pt[i + 1][0]; p.quad(a, [a[0], -3, a[2] + 4], [b[0], -3, b[2] + 4], b, i & 1 ? C.rock : C.rockDark, { grain: 30 }); }
    for (let j = 0; j + 1 < zs.length; j++) { const a = pt[0][j + 1], b = pt[0][j]; p.quad(a, [a[0] - 8, -3, a[2]], [b[0] - 8, -3, b[2]], b, j & 1 ? C.rock : C.cliff, { grain: 30 }); }
    /* On the side of the fields it does not end like a cut: a last slope, or one looks through under it. */
    for (let j = 0; j + 1 < zs.length; j++) { const a = pt.at(-1)[j], b = pt.at(-1)[j + 1], o = q => 6 + q[1] * .9; p.quad([a[0] + o(a), -1, a[2]], [b[0] + o(b), -1, b[2]], b, a, j & 1 ? C.rock : C.rockDark, { grain: 30 }); }
  }, { name: 'massif', region: 'mountain' });
  /* Old steps of the quarry, high up beside the peak: too steep to work there any more. One sees from everywhere what the mountain is for: seams across the
     stone where the blocks were sawn, a derrick that holds one since 7:12, the hut of the foreman, blocks that wait. */
  if (self !== 'wheel') mesh(p => { const steps = [[-446, -186, 30, 15], [-458, -199, 27, 31], [-470, -212, 24, 47], [-482, -225, 20, 62]];
    steps.forEach(([x, z, w, y], i) => { p.add([S(box(x - 30, x + 7, y - 24, y - 1.6, z - w - 14, z + w), '#bda2d2'), S(box(x - 30, x + 7.5, y - 1.6, y + .1, z - w - 14.4, z + w + .4, ''), '#d9c6e2')]);
      for (const h of [4.6, 9.2]) p.add([S(box(x + 6.6, x + 7.35, y - h - .8, y - h, z - w - 14.2, z + w + .3, ''), C.rock)]);
      for (let k = 0; k < 4 - i; k++) { const b = z + w - 7 - k * 9 - i * 4; p.add([S(box(x + 1, x + 5, y, y + 3 - k % 2, b - 2.4, b + 2.4), k % 2 ? '#d9c6e2' : '#cdb5da')]); } });
    const [dx, dy, dz] = [-452, 31, -188]; p.add([S(box(dx - .7, dx + .7, dy, dy + 21, dz - .7, dz + .7), C.ink ?? '#4a3a55'), S(box(dx + 9.4, dx + 10.6, dy + 7.6, dy + 9.2, dz + 14, dz + 17), '#e9dcef')]);
    const bar = (a, b) => { const w = .55; p.quad([a[0], a[1] - w, a[2]], [b[0], b[1] - w, b[2]], [b[0], b[1] + w, b[2]], [a[0], a[1] + w, a[2]], '#4a3a55').quad([b[0], b[1] - w, b[2]], [a[0], a[1] - w, a[2]], [a[0], a[1] + w, a[2]], [b[0], b[1] + w, b[2]], '#4a3a55'); }; bar([dx, dy + 2, dz], [dx + 10, dy + 19, dz + 15.5]); bar([dx, dy + 21, dz], [dx + 10, dy + 19, dz + 15.5]); bar([dx, dy + 21, dz], [dx - 9, dy, dz - 6]); bar([dx + 9.8, dy + 9, dz + 15.5], [dx + 10.2, dy + 19, dz + 15.5]);
    p.add([S(box(-468, -462, 47, 51.4, -200, -192), '#f3dcc8'), S(box(-468.8, -461.2, 51.4, 53, -201, -191, ''), C.red)]); }, { name: 'steps', region: 'mountain' });

  if (self !== 'mountain') mesh(p => {
    p.add([S(box(-526, -436, -3, 4, -146, -80), C.rockLight), S(box(-440, -436, 4, 5.4, -118, -104), C.cut), S(box(-568, -526, -3, 13, -146, -80), C.cut), S(box(-633, -568, -3, 28, -146, -80), C.rockLight), S(box(-568, -567, 13, 27.6, -146, -80), C.cut)]);
    for (const y of [16.5, 20, 23.5]) p.add([S(box(-567, -566.4, y, y + .7, -146, -80, ''), C.rock)]); for (const y of [6.5, 9.6]) p.add([S(box(-526, -525.6, y, y + .6, -146, -80, ''), C.rock)]);
    p.add([S(box(-526, -518, 4, 20, -114.4, -105.6, 'yx'), C.rockDark), S(box(-527, -517, 20, 21, -115.4, -104.6, ''), C.red)]);   /* the lift with the two shafts */
    p.add([S(box(-573, -565.6, 13, 40, -113.6, -106.4), C.rockDark), S(box(-575, -564, 40, 41.4, -115.4, -104.6, ''), C.red), S(box(-575, -574, 28, 40, -111, -109), C.bronze)]);   /* the great one, which carries the cable car */
    p.add([S(box(-452, -450, 4, 13, -91, -89), C.wood), S(box(-464, -446, 12, 13, -90.6, -89.4, ''), C.wood)]);   /* the crane */
  }, { name: 'quarry', region: 'mountain', of: 'mountain' });

  /* The plateau: flat, and cut off by a cliff on the side of the sea and on the side of the quarry. */
  mesh(p => {
    const south = [], n = 15; for (let i = 0; i <= n; i++) south.push([lerp(-633, -768, i / n), -80 + (i % 2 ? 3 : -2) + jig(4)]);
    const rim = [[-633, -146], [-631, -122], [-635, -100], ...south, [-771, -96], [-768, -140]];
    if (self !== 'plateau') { p.of(whose('plateau')); for (let i = 1; i + 1 < rim.length; i++) p.tri([rim[0][0], 50, rim[0][1]], [rim[i + 1][0], 50, rim[i + 1][1]], [rim[i][0], 50, rim[i][1]], C.plateau, { grain: 9 }); p.of(0); }
    /* Bands of rock, lighter at the rim. */
    rim.slice(1).forEach(([x, z], i) => { const [a, b] = rim[i], cx = -700, cz = -112, f = (u, w, k) => { const d = Math.hypot(u - cx, w - cz); return [u + (u - cx) / d * k, w + (w - cz) / d * k]; }; const lev = [[50, 0], [44, 1], [27, 4], [24, 8 + (i % 3)], [-3, 11 + (i % 2) * 3]]; for (let k = 0; k + 1 < lev.length; k++) { const [y0, o0] = lev[k], [y1, o1] = lev[k + 1], A = f(a, b, o0), B = f(x, z, o0), D = f(x, z, o1), E = f(a, b, o1); p.quad([B[0], y0, B[1]], [D[0], y1, D[1]], [E[0], y1, E[1]], [A[0], y0, A[1]], k ? k === 2 || i % 3 ? C.cliff : C.rock : C.cliffLight, { grain: 24 }); } });
  }, { name: 'plateau', region: 'plateau', own: self === 'plateau' });
  if (self !== 'plateau' && self !== 'wheel') mesh(p => {
    p.add([S(box(-719, -665, 50, 55.4, -134, -118), C.cut), S(box(-720, -664, 55.4, 56.4, -135, -117, ''), C.rockDark), ...Array.from({ length: 8 }, (_, i) => S(box(-714 + i * 6.4, -711.6 + i * 6.4, 51.4, 53.8, -118, -117.9), C.iron))]);
    p.add([S(box(-756, -754, 50, 57, -132, -113), C.towerLight), S(box(-756, -754, 50, 57, -107, -88), C.towerLight), ...[-129, -124, -119, -101, -96, -91].map(z => S(box(-756, -754, 57, 58.4, z - 1.3, z + 1.3), C.towerLight)), S(box(-757, -753, 50, 60, -115.4, -113), C.towerLight), S(box(-757, -753, 50, 60, -107, -104.6), C.towerLight), S(box(-756.6, -753.4, 57.6, 59.6, -113, -107, ''), C.bronze), S(box(-671, -667, 50, 53.6, -107, -103), C.white)]);
    p.add([S(box(-756, -641, 50, 50.08, -112, -108), C.stubble)]);
  }, { name: 'archive', region: 'plateau', of: 'plateau' });
  if (self !== 'plateau' && self !== 'mountain') mesh(p => p.add(SHAPES.upper(), -633, 50, -110), { name: 'upper', region: 'plateau', of: 'plateau mountain' });

  /* The cape. The neck, the rock with the yard, the tower. */
  if (self !== 'tower') {
    mesh(p => {
      const ring = Array.from({ length: 13 }, (_, i) => i), rock = [[48, 0], [43, 1.4], [30, 3.2], [16, 5.2], [-3, 9]].map(([y, o], k) => ring.map(i => { const a = i / 13 * TAU, w = 1 + (k ? .1 * Math.sin(i * 4.1 + k) : 0); return [-831 + Math.sin(a) * (24 + o) * w, y, -110 + Math.cos(a) * (15 + o) * w]; }));
      for (let k = 0; k + 1 < rock.length; k++) ring.forEach(i => { const j = (i + 1) % 13; p.quad(rock[k][i], rock[k + 1][i], rock[k + 1][j], rock[k][j], i + k & 1 ? C.cape : C.cliff, { grain: 20 }); });
      ring.forEach(i => p.tri([-831, 48, -110], rock[0][i], rock[0][(i + 1) % 13], C.towerLight));
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = -765 - i * 9.2, w = x - 9.2, y = lerp(52, 48, i / 5), v = lerp(52, 48, (i + 1) / 5), b = 9 + (i % 2) * 3, c = 9 + ((i + 1) % 2) * 3, q = [[x, y, -110 + s * 4], [x, -3, -110 + s * b], [w, -3, -110 + s * c], [w, v, -110 + s * 4]]; if (s < 0) q.reverse(); p.quad(...q.reverse(), i & 1 ? C.cape : C.cliff, { grain: 20 }); }
      p.quad([-765, 52, -114], [-811, 48, -114], [-811, 48, -106], [-765, 52, -106], C.towerLight);
      p.add([S(box(-826, -820, 48, 53, -124, -119), C.towerLight), S(box(-824, -822, -2, .5, -96, -84), C.wood)]);
    }, { name: 'cape', region: 'tower', of: 'tower' });
    const close = self === 'plateau' || self === 'mountain'; mesh(p => p.add(SHAPES.tower().filter((_, i) => close || i !== 1), -833, 48, -110), { name: close ? 'tower' : 'tower afar', region: 'tower', of: 'tower' });   /* its stairs are thinner than a dot from the coast */
  }

  /* ---------- The plain: what stands on it ---------- */
  mesh(p => { p.quad([-448, 4.1, -111.2], [-448, 4.1, -108.8], [-250, 1.7, -108.8], [-250, 1.7, -111.2], C.iron); p.quad([-250, 1.7, -111.2], [-250, 1.7, -108.8], [-130, 1.12, -108.8], [-130, 1.12, -111.2], C.iron); if (self !== 'plain') p.of(whose('plain')).quad([-130, 1.12, -111.2], [-130, 1.12, -108.8], [40, 1.12, -108.8], [40, 1.12, -111.2], C.iron).of(0); }, { name: 'track', own: self === 'plain' });
  if (self !== 'plain') mesh(p => {
    p.add([S(box(-8, 20, 1, 1.2, -108.1, -103.8), C.road), S(box(4.2, 7.8, 1, 1.06, -94.8, -54), C.road)]);
    p.add(SHAPES.silo(), -114, 1, -148); for (const i of [1, 2, 3]) { const m = LANDMARKS[`mill${i}`]; p.add(SHAPES.mill(), m.x, m.y, m.z, MILLS[i - 1].face + Math.PI / 2); }
    p.add([S(box(-79.6, -76.4, 1, 4.1, -102.9, -99.9), C.brick), S(box(-79.9, -76.1, 4.1, 6.6, -103.2, -99.6), '#d9c9ac'), S(box(-79.95, -76.05, 4.95, 6.2, -103.25, -99.55, 'yY'), '#4c4a78'), S(gable(-80.4, -75.6, 6.6, 8, -103.7, -99.1), C.roof), S(box(-104.2, -103.8, 1, 4.1, -160.2, -159.8), C.wood), S(box(-104.9, -103.1, 4.1, 4.95, -160.45, -159.55), C.white), S(gable(-105.05, -102.95, 4.85, 5.5, -160.62, -159.38), C.roof)]);
    for (const [x, z, n] of [[-172, -146, 3], [-296, -128, 2]]) clump(p, x, z, { n, seed: -x });   /* few, and never one alone */
    const off = OFFSET['k25/plain'], [a, b, c, d] = FORK.house;
    if (self !== 'wheel') strand(kit, p, off);
    station(kit, p); stationLane(kit, p);
    kit.house(p, off.x + (a + b) / 2, off.z + (c + d) / 2, { w: b - a, d: d - c, h: 3.35, walls: kit.K.lime, lit: 0 });
    p.quad([off.x + FORK.x, 1.84, -79.45], [off.x + FORK.x, 1.84, -76.55], [38.4, 1.84, -76.55], [38.4, 1.84, -79.45], '#dbae72');
  }, { name: 'plain', own: self === 'wheel', region: 'plain', of: 'plain' });
  if (self !== 'coast' && self !== 'plain') mesh(p => p.add([S(box(4, 8, .6, 1, -54.5, -45.5, ''), C.wood), ...[-46.3, -53.7].flatMap(z => [S(box(3.55, 3.95, 1, 8, z - .2, z + .2), C.iron), S(box(8.05, 8.45, 1, 8, z - .2, z + .2), C.iron), S(box(3.95, 8.05, 7.5, 7.9, z - .16, z + .16, ''), C.blue)])]), { name: 'bridge', of: 'coast plain' });

  /* ---------- Towns, woods, roads and the machines that got stuck: docs/country.md, far/*.js ---------- */
  yield;
  const places = yield* raise({ self, heap, bake: bakeAt('plain'), put, dress: shape => dress(shape, slopes), air: { ...air, tint: dusk }, glsl: FAR_GLSL, mesh, gone: { realm, GONE, isReal }, whose });

  /* From the bay all that stands still is four things to draw, one for each material (far/thrift.js; the fields are alone in theirs): on a weak computer that is worth as much as some thousand triangles. */
  if (bay) for (const [m, name] of [[solid, 'far fields'], [slopes, 'far slopes'], [smooth.get(solid), 'far things'], [smooth.get(slopes), 'far country']]) { yield; join(chunks, o => o.material === m && !o.userData.moves, name); }
  /* The plain colours still have their texture coordinates after joining. Use the existing patterned material
     when the distance grows, even for a place built before the curtain closed. Nothing needs rebuilding. */
  const patterns = [];
  for (const [full, flat] of smooth) for (const { object } of chunks) if (object.material === flat && !object.userData.moves) patterns.push({ object, flat, full });
  /* Of all of it only what one can see from where one is (engine/sieve.js). The further away, the larger a bundle may be: it is as wide in the picture as one near by */
  /* The square sees the whole plain, with seven people in front of it. Where the processor paints, smaller faces of the far country
     get the same allowance as things in the street (plain/built.js), in steps to keep neighbours in one cell. A graphics card paints all of it. */
  const distance = self === 'town' && painter.on ? size => size < 1 ? 80 : size < 2 ? 150 : size < 3.2 ? 230 : size < 5 ? 350 : size < 7 ? 480 : 0 : undefined;
  for (const { object: o } of chunks) if (/^far/.test(o.material.name) && !o.userData.moves) { o.userData.sift = yield* sift(samples(o, { far: true }), { distance, cell: (x, z) => (distance ? 6 : 12) * 2 ** Math.max(0, Math.round(Math.log2(Math.hypot(x - off.x, z - off.z) / 110))) }); }

  /* ---------- What moves ---------- */
  yield;
  const sails = self === 'plain' ? [] : [1, 2, 3].map(i => { const m = LANDMARKS[`mill${i}`], g = mesh(p => p.add(SHAPES.sails()), { name: `sails ${i}`, region: 'plain', of: 'plain' }); const { face } = MILLS[i - 1]; g.position.set(m.x + Math.sin(face) * 2.75, m.y + 7.6, m.z + Math.cos(face) * 2.75); g.rotation.set(0, face, .4 + (i - 1) * .5, 'YXZ'); g.updateMatrix(); return g; });
  const train = mesh(p => p.add(TRAIN()), { name: 'train', region: 'plain', of: 'plain mountain' }), cabin = mesh(p => p.add(SHAPES.cabin()), { name: 'cabin', region: 'mountain', of: 'mountain plateau' });
  const puffs = mesh(p => { for (const [x, y, r] of [[0, 0, .7], [2.6, 1, 1.1], [5.8, 1.9, 1.5], [9.6, 2.5, 1.9]]) p.add([S(loft([[y - r * .8, r * .5, r * .5, x], [y, r, r, x], [y + r * .8, r * .4, r * .4, x]], 6), C.white)]); }, { name: 'smoke', region: 'plain', of: 'plain mountain' });
  const usual = { train: self !== 'plain' && self !== 'mountain', cabin: self !== 'mountain' && self !== 'plateau' }, shown = { ...usual };

  /* ---------- Wires, poles and the rope, one dot thin ---------- */
  {
    const pos = [], col = [], tags = [], ink = rgb(C.iron).map(v => v * .8), line = (a, b) => { pos.push(...a, ...b); col.push(...ink, ...ink); tags.push(tag); }, NEARS = { coast: [-12, 1e3, -59], plain: [-136, 70, -1e3], mountain: [-620, -436, -1e3], plateau: [-766, -628, -1e3], tower: [-1e3, -764, -1e3] };
    const has = (name, [x, , z]) => { const near = NEARS[name]; return !!near && x > near[0] && x < near[1] && z > near[2] && (name !== 'plain' || z < -52); }, own = q => has(self, q);
    let tag = 0;
    /* The telegraph reaches the quay on the roofs, not on posts through the houses. */
    if (self !== 'coast') {
      tag = whose('coast');
      const pole = (x, y, z) => { line([x, y, z], [x, y + 8.6, z]); line([x - .7, y + 8.04, z], [x + .7, y + 8.04, z]); return [x, y + 8.04, z]; };
      const span = (...points) => points.slice(1).forEach((b, i) => { const a = points[i], mid = a.map((v, j) => (v + b[j]) / 2 - (j === 1 ? .75 : 0)); line(a, mid); line(mid, b); });
      line([39, 6.8, -8.4], [39, 12.4, -8.4]);
      span(pole(58.8, 5, -5.5), [39, 12.4, -8.4], [29, 11, -11.9], [24, 8.2, -18.2], pole(16.3, 1, -18.7), pole(12, 1, -30.2));
      span(pole(-10.4, 1, -31.2), pole(-10.4, 1, -17), pole(-9.4, 1, -7.6), pole(-35.5, 1, -4.1), pole(-51, 1, -5.8), [-69.1, 20.3, -2.4]);
    }
    POLES.forEach((q, i) => {
      if (own(q)) return;
      tag = REGIONS.reduce((m, name, b) => has(name, q) ? m | 1 << b : m, 0);   /* another region has this pole itself, and the wires that leave it */
      const [x, y, z] = q, n = POLES[i + 1]; if (z > -46) return;
      line([x, y, z], [x, y + 6, z]); line([x - .5, y + 5.4, z], [x + .5, y + 5.4, z]);
      if (n && !own(n)) for (const s of [5.4, 5.9]) {
        const a = [x, y + s, z], b = [n[0], n[1] + s, n[2]], hang = (u, v) => { const mid = u.map((t, j) => (t + v[j]) / 2 - (j === 1 ? 1.1 : 0)); line(u, mid); line(mid, v); };
        if (z === -84) { hang(a, [13, s + .05, -101.6]); hang([-1, s + .05, -101.6], b); } else hang(a, b);
      }
    });
    tag = 0;
    if (shown.cabin) { const c = course('cable'), n = 8, p = i => { const q = c.at(c.length * i / n); return [q.x, q.y + ROPE, -110]; }; line([-570, 41, -110], p(0)); for (let i = 0; i < n; i++) line(p(i), p(i + 1)); line([-627, 28, -112], [-627, 57, -110]); line([-627, 28, -108], [-627, 57, -110]); }
    if (self !== 'tower') line([-812, 54, -106], [-827, 72, -110]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(.01), 2)); g.computeBoundingSphere(); if (tags.some(Boolean)) g.userData.of = Uint8Array.from(tags);
    /* Further than that they are thinner than a dot, and a dot is the thinnest there is. */
    const thread = solid.clone(); Object.assign(thread.uniforms, solid.uniforms); thread.vertexShader = thread.vertexShader.replace(/}$/, 'if (distance(w.xyz, cameraPosition) > 430. * range) gl_Position = vec4(9., 9., 9., 1.); }');
    put(new THREE.LineSegments(g, thread), {}).name = 'far wires';
  }

  /* ---------- Lights: seen from as far as they burn, never smaller than two dots ---------- */
  yield;
  const LAMPS = { lighthouse: [], tolls: [], train: [], cable: [], lights: [], tower: [], sun: [] }, lamp = (g, x, y, z, r = .5, c = '#ffe9a0') => LAMPS[g].push([x, y, z, r, c, owner]);
  let owner = 0;   /* whose lamps these are: 1 + its place in REGIONS. It has them itself, so they go where it is drawn beside this one */
  const lampsOf = (name, fill) => { if (self !== name) { owner = 1 + REGIONS.indexOf(name); fill(); owner = 0; } };
  lampsOf('coast', () => { lamp('lighthouse', -70.5, 21.15, 0, 1.6, '#fff3c0'); lamp('tolls', 9.6, 4, -44, .5); for (const [x0, , z0, z1] of HOUSES.filter((_, i) => i % 2 === 0)) lamp('sun', x0 - .2, 3, (z0 + z1) / 2, .5); lamp('sun', 84.9, 18.5, -3.6, .4); });
  lampsOf('plain', () => { lamp('train', 6, 4.4, -98.8, .6); lamp('train', -4, 5.2, -104.4, .5); lamp('train', 16, 5.2, -104.4, .5); lamp('train', -78, 6.6, -98.8, .4); });
  lampsOf('mountain', () => { for (const [x, y, z] of [[-517, 21.6, -105], [-517, 21.6, -115], [-564, 42, -105], [-564, 42, -115], [-590, 32, -100], [-590, 32, -120], [-446, 8, -106]]) lamp('cable', x, y, z, .7, '#ffd98a'); });
  lampsOf('plateau', () => { lamp('cable', -627, 55.6, -105, .7, '#ffd98a'); lamp('cable', -627, 55.6, -115, .7, '#ffd98a'); for (let i = 0; i < 10; i++) lamp('lights', -677 - i * 8, 54.4, -113, .7); for (let i = 0; i < 5; i++) lamp('lights', -714 + i * 12, 52.6, -117.6, .6); lamp('lights', -637, 53, -92, .6); lamp('lights', -655, 53, -84, .6); lamp('lights', -755, 61, -114, .7); lamp('lights', -755, 61, -106, .7); });
  lampsOf('tower', () => { for (let i = 0; i < 5; i++) lamp('lights', -772 - i * 9, 56 - i * .8, -113, .6); lamp('tower', -823.6, 73.4, -101.7, 2.4, '#ffd24a'); lamp('sun', -826, 62, -106, .6); });
  const names = Object.keys(LAMPS), burn = { value: names.map(() => 0) };
  {
    const pos = [], col = [], more = [], of = []; names.forEach((n, i) => { for (const [x, y, z, r, c, o] of LAMPS[n]) { pos.push(x, y, z); col.push(...rgb(c)); more.push(r, i); of.push(o); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('more', new THREE.Float32BufferAttribute(more, 2)); g.setAttribute('whose', new THREE.Float32BufferAttribute(of, 1));
    const points = new THREE.Points(g, new THREE.ShaderMaterial({
      vertexColors: true, depthWrite: false, blending: THREE.CustomBlending, uniforms: { burn, lines: { value: 360 }, gone: realm },
      vertexShader: `uniform float burn[${names.length}], lines; attribute vec2 more; varying vec3 c; ${GONE} void main() { float on = burn[int(more.y + .5)]; c = color; vec4 w = modelMatrix * vec4(position, 1.), p = projectionMatrix * viewMatrix * w; p.z = p.w - .83; gl_Position = on > .02 && !${isReal('w.xyz')} ? p : vec4(9., 9., 9., 1.); gl_PointSize = max(lines / 90., more.x * lines * 2.6 / p.w) * on; }`,
      fragmentShader: 'varying vec3 c; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c, d < .5 ? 1. : d < 1. ? .3 : 0.); }'
    }));
    put(points, { cull: false, at: 'late' }).name = 'far lights';
    points.onBeforeRender = r => { points.material.uniforms.lines.value = r.domElement.height; };
  }
  /* The beam of the lighthouse goes round over the bay, for everybody but the coast, which has its own. */
  const beam = self === 'coast' ? null : (() => {
    const g = new THREE.BufferGeometry(), L = 130, pos = [], a = []; for (const s of [1, -1]) for (const [y, z] of [[0, 1], [1, 0]]) { pos.push(0, -y, -z, s * L, -y * 3.2, -z * 3.2, s * L, y * 3.2, z * 3.2, 0, -y, -z, s * L, y * 3.2, z * 3.2, 0, y, z); a.push(1, 0, 0, 1, 0, 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(a, 1));
    const m = put(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float k; varying float v; void main() { v = k; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w - .8; }', fragmentShader: 'varying float v; void main() { gl_FragColor = vec4(1., .93, .68, v * .26); }' })), { cull: false, at: 'late', of: whose('coast') });
    m.name = 'far beam'; m.position.set(-70.5, 21.15, 0); return m;
  })();

  /* ---------- The end of the far picture: its depth is wiped, and the water hides what of the region lies under it ---------- */
  {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
    const end = put(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })), { cull: false, at: -100 });
    end.name = 'far end'; end.onAfterRender = r => r.clearDepth();
    if (wet ?? HERE[self]?.water) {
      /* In the village it is the bay, and what lies behind the canal, and no more: then it is not painted under all the ground. Elsewhere a plane that goes with the eye, turned a little: a corner straight to the side of
         the eye has w 0, and at exactly 45 degrees the whole quay was gone */
      const lies = bare ? new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...cut(WATER), [-240, -54], [110, -54], [110, -220], [-240, -54], [110, -220], [-240, -220]].flatMap(([x, z]) => [x, 0, z]), 3)) : new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2).rotateY(.123);
      const m = put(new THREE.Mesh(lies, new THREE.ShaderMaterial({ colorWrite: false, side: bare ? THREE.DoubleSide : THREE.FrontSide, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'void main() { gl_FragColor = vec4(1.); }' })), { cull: false, at: -99 }); m.name = 'far surface'; m.userData.surface = !bare;
    }
  }

  /* ---------- Every frame ---------- */
  yield;
  const lampLight = lights ? new THREE.DirectionalLight('#fff', .5 * Math.PI) : null, ambient = lights ? new THREE.AmbientLight('#fff', .62 * Math.PI) : null;
  if (lights) { lampLight.position.set(...sunAt()); scene.add(ambient, lampLight); }
  const behind = scene.background = new THREE.Color(); scene.add(group);   /* the colour behind everything. Drawn beside another region (aside) the scene has none, and this one waits */
  const lens = scene.userData.eye = createEye(() => (scene.userData.blocks ?? []).map(([a, b, c, d, top]) => [a + off.x, b + off.x, c + off.z, d + off.z, top + off.y]));   /* the region says what hides what is behind it, in its own metres: scene.userData.blocks = [[x0, x1, z0, z1, top]…] */
  if (self === 'wheel') lens.clear(REGIONS.indexOf(self), Infinity);
  const seen = new THREE.Frustum(), both = new THREE.Matrix4(), ball = new THREE.Sphere(), last = { x: 1e9, z: 1e9, night: -1 }, far = { air: null };
  /** The colours, where the eye is. They change slowly, so not in every frame. */
  function breathe(x, z) {
    if (Math.abs(x - last.x) + Math.abs(z - last.z) < 1.5 && Math.abs(night - last.night) < .004) return;
    Object.assign(last, { x, z, night });
    const a = far.air = airAt(x, z, night), set = (c, v) => c.setRGB(v[0], v[1], v[2]);
    set(air.haze.value, a.haze); set(air.warm.value, a.warm); set(seaLook.sea.value, a.sea); set(seaLook.crest.value, a.crest); set(seaLook.gold.value, a.gold); set(seaLook.land.value, a.land); set(seaLook.mirror.value, a.sea.map((v, i) => lerp(a.sky[5][i], v, .42))); set(behind, bare ? a.land.map((v, i) => lerp(v * lerp(1, [.3, .34, .62][i], night), lerp(a.haze[i], a.warm[i], .5), .16)) : a.sky[0]);
    air.tint.value.setRGB(lerp(1, .3, night), lerp(1, .34, night), lerp(1, .62, night));
    { const { lit: l, shade: d } = NUM.coast, t = [0, 1, 2].map(i => Math.min(1.05, (a.lit[i] / l[i] + a.shade[i] / d[i]) / 2)); dusk.value.setRGB(...t.map((v, i) => v * (night ? lerp(1, [.34, .4, .68][i], night) : 1))); }
    const deep = a.land.map((v, i) => lerp(v, a.haze[i], .9));
    const dye = (c, i) => c.forEach((v, k) => { palette[i * 4 + k] = v * 255; }); [...a.sky, ...a.cloud, deep].forEach(dye); a.sky.forEach((c, i) => dye(c.map((v, k) => lerp(v, [.86, .9, 1][k], night * .8)), 16 + i)); paint.needsUpdate = true;
    [...a.glow, ...a.disc].forEach((c, i) => set(sunColours.value[i], c)); { const [x, y, z] = sunAt(), l = Math.hypot(x, z); sunWay.value.set(x, y, z); air.sunward.value.set(x / l, 0, z / l); }
    if (lights) { set(lampLight.color, a.lamp); set(ambient.color, a.ambient); }
  }
  const before = scene.onBeforeRender;
  scene.onBeforeRender = function (renderer, s, camera, ...more) {
    before?.call(this, renderer, s, camera, ...more);
    if (air.range.value !== detail.reach) {
      air.range.value = detail.reach;
      for (const { object, flat, full } of patterns) object.material = detail.reach > 1 && grained(object.geometry, off, detail.reach) ? full : flat;
    }
    eye.setFromMatrixPosition(camera.matrixWorld); seaLook.eye.value.set(eye.x + off.x, 0, eye.z + off.z);
    breathe(eye.x + off.x, eye.z + off.z);
    lens.look(camera, off); lens.zoom = camera.zoom;
    if (resting) return;   /* the lamps and the eye are still asked for by what is drawn of this region: the rest is not there */
    seen.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const c of chunks) {
      const o = c.object;
      if (o.userData.surface) o.matrixWorld.makeTranslation(eye.x, -off.y, eye.z); else o.matrixWorld.multiplyMatrices(away, o.matrix);
      /* What moves and stands in for something that is drawn itself now: the real one is there, as far as this */
      if (c.of && c.on && !o.userData.sift) { const e = o.matrixWorld.elements, r = o.geometry.boundingSphere?.radius ?? 0, d = Math.hypot(e[12] - eye.x, e[13] - eye.y, e[14] - eye.z) + r; let away_ = false; for (let b = 0, m = c.of; m; b++, m >>= 1) if (m & 1 && realm.value[b] > d) away_ = true; if (away_) { o.visible = false; continue; } }
      if (!c.cull) { o.visible = c.on; continue; }
      /* The four sides and what lies behind the eye: how far something is does not count here. What stands is asked for its box, which is flat as the land is; what has moved for its ball. */
      const e = o.matrix.elements, still = e[12] === 0 && e[13] === 0 && e[14] === 0 && e[0] === 1, g = o.geometry; if (still && !g.boundingBox) g.computeBoundingBox();
      const { min, max } = g.boundingBox ?? {}; if (!still) ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
      o.visible = c.on && seen.planes.every(({ normal: n, constant }, i) => i === 4 || (still ? n.x * ((n.x > 0 ? max.x : min.x) - off.x) + n.y * ((n.y > 0 ? max.y : min.y) - off.y) + n.z * ((n.z > 0 ? max.z : min.z) - off.z) + constant > 0 : n.dot(ball.center) + constant > -ball.radius));
      if (o.visible) { if (o.userData.sift) o.userData.sift(lens); else if (still ? lens.hides(min.x, min.y, min.z, max.x, max.y, max.z) : covered(lens, o, e)) o.visible = false; }
    }
  };
  group.matrixWorldAutoUpdate = false;

  let asked = null, beat = -1;
  const visible = (o, yes) => { if (o) o.userData.chunk.on = yes; };
  Object.assign(far, {
    group,
    point(id, up = LANDMARKS[id].h * .6) { if (id === 'sun') { const [x, y, z] = sunAt(); return { x: eye.x + x * 900, y: eye.y + y * 900, z: eye.z + z * 900 }; } const m = LANDMARKS[id]; return toRegion(here, { x: m.x, y: m.y + up, z: m.z }); },
    /* All that is made in a heap() has colours of its own: the land and what stands on it. The sky, the water and the bare ground under everything (it ends 9000 m away) have none. */
    ridge(p, o) { const e = toCountry(here, p); return ridge(chunks.filter(c => c.on && c.object.isMesh && c.object.geometry.attributes.color).map(({ object: { geometry: g, matrix } }) => ({ geometry: { attributes: g.attributes, index: { array: whole(g) }, boundingSphere: g.boundingSphere }, matrix })), e, { floor: -e.y / 9000, ...o }); },
    sun(k) { asked = k; night = clamp(k ?? 0); return far; },
    real(name, metres = 0) { const b = REGIONS.indexOf(name.split('/').at(-1)); if (b >= 0 && b !== REGIONS.indexOf(self)) { realm.value[b] = metres; lens.clear(b, metres); } return far; },
    aside(yes, metres = Infinity) { if (resting && !yes) places.wake(); resting = !!yes; group.visible = !resting; lens.limit(resting ? metres : Infinity); return far; },
    show(id, yes) { shown[id] = yes ?? usual[id]; return far; },
    tick(time) {
      const l = says() ?? {}; if (asked === null) night = l.sun ? 1 : 0;
      if (resting) return;
      const b = Math.floor(time * 3); if (b !== beat) { beat = b; seaLook.drift.value.set((b % 16) / 128, ((b * 3) % 32) / 256); }
      /* As long as nobody has mended it the lamp of the lighthouse burns as low as it stood at 7:12: a dot that does not go round. So it is told (docs/script.md, «Φέγγει πολύ λίγο») and so it stands on the coast. */
      names.forEach((n, i) => { if (n === 'lighthouse' && !l[n]) return void (burn.value[i] = .45); const on = n === 'sun' ? night : l[n] ? 1 : 0; burn.value[i] = on * (n === 'lighthouse' ? .7 + .8 * Math.max(0, Math.cos(time * .55 * 2)) ** 6 : 1); });
      sails.forEach((g, i) => { if (l.mills) { g.rotation.z = .4 + i * .5 + time * .7 * (1 - i * .08); g.updateMatrix(); } });
      /* The train waits before the red light of the station, or wherever the player has brought it. Once it goes, it goes to and fro between the station and the mountain, and stands a while at both ends. */
      visible(train, shown.train); visible(puffs, shown.train && !!l.train);
      if (l.train) { const T = 150, t = (time / T) % 2, back = t > 1, k = soft(clamp(((t % 1) - .12) / .76)), d = lerp(40 - STANDS[1], 472, back ? 1 - k : k), { x, y, z } = course('track').at(d); train.position.set(x, y, z); puffs.position.set(x + 11.3, y + 5 + Math.floor(time * 4) % 2 * .3, z); puffs.updateMatrix(); } else train.position.set(STANDS[l.stands ?? 0] ?? STANDS[0], 1, -110);
      train.updateMatrix();
      visible(cabin, shown.cabin);
      { const c = course('cable'), { x, y, z } = c.at(l.cable ? (.5 - .5 * Math.cos(time / 24 * Math.PI)) * c.length : 0); cabin.position.set(x, y, z); cabin.updateMatrix(); }
      places.tick(time, l);
      visible(beam, !!l.lighthouse && !!beam); if (beam) { beam.rotation.y = time * .55; beam.updateMatrix(); }
    }
  });
  far.tick(0); breathe(off.x, off.z);
  scene.userData.country = far; scene.userData.real = far.real; scene.userData.aside = far.aside;   /* what game/next.js asks a scene for («beside») */
  return far;
}
