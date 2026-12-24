/* The west of the far country, the end of the bay: the last lines of pylons and how they come together at the tower, dark woods and one farm on the cape
   behind it, the town on the high ground beside the plateau (Ψηλά), and at the foot of the Mountain the village of the quarrymen (Λατόμοι) with its pine
   woods. All of it stays low and quiet: here one looks at the tower. docs/country.md says what stands where, kit.js how it is built.
     TOWER       where the wires go in, and which pylons send them there: far/south.js ends its line at the first; far/north.js goes behind the Mountain, and from there it is ours
     high(kit)   the ground as it is drawn on the mountains and on the high plain, where far/ground.js has none */
import { DRAWN } from '../country.js';

export const TOWER = { top: [-833, 114, -110], south: [[-900, -60], [-872, 22]], north: [[-575, -455], [-640, -412], [-690, -345], [-742, -262], [-788, -196]] };
/* From the plateau and the tower the woods are near: more and smaller crowns there. */
export const own = true;

const HIGH = 50, onPlain = (x, z) => x > -880 && x < -633 && z < -142 && z > -385;
function high(kit) {
  const near = [], g = DRAWN.massif ?? [];
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i].length; j++) { const a = g[i][j + 1], b = g[i][j], c = g[i + 1][j], d = g[i + 1][j + 1]; near.push(...(i + j & 1 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]])); }
  return (x, z) => {
    let y = kit.ground(x, z); if (x > -290 || x < -880 || z > -142) return y;
    for (const [a, b, c] of near) { const k = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]), s = ((x - a[0]) * (c[2] - a[2]) - (z - a[2]) * (c[0] - a[0])) / k, t = ((b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0])) / k; if (s >= 0 && t >= 0 && s + t <= 1) y = Math.max(y, a[1] + (b[1] - a[1]) * s + (c[1] - a[1]) * t); }
    return y;
  };
}
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
/** A wood as crowns that grow into each other, six triangles each, on the ground at(x, z): what looks at the sun is light, what turns away is dark. */
function pines(kit, p, at, poly, { step = 13, h = 11, seed = 1, tints, deep = .42 }) {
  const x0 = Math.min(...poly.map(q => q[0])), z0 = Math.min(...poly.map(q => q[1])), x1 = Math.max(...poly.map(q => q[0])), z1 = Math.max(...poly.map(q => q[1])), dz = step * .87;
  const node = (i, j) => { const x = x0 + (i + (j & 1) / 2 + (hash(i + seed, j) - .5) * .5) * step, z = z0 + (j + (hash(j, i - seed) - .5) * .5) * dz; return { x, z, in: kit.inPoly(x, z, poly), k: hash(i * 3 + seed, j * 5) }; };
  const dip = (...t) => { const n = t.filter(q => q.in), all = n.length === 3, m = k => { const mid = (t[0][k] + t[1][k] + t[2][k]) / 3, own = n.reduce((s, q) => s + q[k], 0) / n.length; return all ? mid : own + (mid - own) * .85; }, x = m('x'), z = m('z'); return [x, at(x, z) + (all ? h * deep : -1.2), z]; };
  for (let j = 0; z0 + j * dz < z1 + dz; j++) for (let i = 0; x0 + i * step < x1 + step; i++) {
    const n = node(i, j), o = j & 1; if (!n.in) continue;
    const low = [[i + 1, j], [i + o, j + 1], [i - 1 + o, j + 1], [i - 1, j], [i - 1 + o, j - 1], [i + o, j - 1]].map(q => node(...q)).map((q, k, all) => dip(n, q, all[(k + 1) % 6])), top = [n.x, at(n.x, n.z) + h * (.75 + n.k * .55), n.z];
    for (let k = 0; k < 6; k++) p.tri(top, low[(k + 1) % 6], low[k], tints[n.k < .4 ? 0 : 1]);
  }
}
/* Greens for this side only: cooler and darker than elsewhere, so that the woods belong to the violet rock and stay behind the tower. */
const FIR = ['#65765f', '#586a59'], CAPE = ['#717a55', '#646d50'], ACRE = ['#a9a35a', '#b3a45a', '#9d9d58', '#ae9a5c'];

export function build(kit, p, { self }) {
  const { K, box, ground } = kit, close = self === 'tower' || self === 'plateau', at = high(kit);
  const house = (x, z, o) => kit.house(p, x, z, { y: at(x, z), foot: at(x, z) - 2, ...o });

  /* The cape: the woods lie in its gullies, its back stays bare; below, by the water, the last farm and its fields. */
  p.part('west cape');   /* from the bay all of it lies in one direction and is one mesh; from the plateau and the tower it lies all round */
  const wood = (poly, o) => pines(kit, p, at, poly, o), far = close ? 1 : 1.7;
  wood([[-1022, 84], [-985, 60], [-962, 22], [-930, 6], [-944, -34], [-985, -22], [-1010, -58], [-1062, -40], [-1100, 20], [-1085, 70], [-1050, 62]], { h: 10 + 3 * far, step: 16 * far, seed: 2, tints: CAPE });
  wood([[-958, 96], [-930, 130], [-905, 122], [-880, 160], [-915, 205], [-968, 190], [-990, 140]], { h: 10 + 3 * far, step: 16 * far, seed: 6, tints: CAPE });
  if (close) wood([[-946, -330], [-1010, -290], [-1060, -330], [-1130, -330], [-1210, -420], [-1150, -500], [-1085, -430], [-1040, -470], [-985, -430]], { h: 14, step: 21, seed: 3, tints: CAPE });
  kit.fields(p, [[-912, 4], [-868, 4], [-842, 78], [-898, 88]], { cols: 2, rows: close ? 3 : 2, seed: 4, h: 2.2, tints: ACRE, hedge: close ? K.hedge : null });
  if (!close) house(-882, -14, { w: 11, d: 8, h: 6.4, face: 75, seed: 5, lit: 2 });
  else kit.farm(p, -882, -14, { face: 135, seed: 5, trees: false });
  if (close) kit.road(p, [[-700, 99], [-742, 82], [-790, 54], [-846, 6], [-872, -22], [-893, -62]], { wide: 5, step: 40 });

  /* Beside the plateau: a town on the edge of the high plain, behind it a wood. */
  if (close) p.part('west heights');
  [[-668, -170, 9, 3], [-679, -174, 10, 2], [-690, -169, 9, 3], [-702, -178, 11, 2], [-716, -172, 8, 3], [-684, -192, 10, 3], [-697, -196, 9, 2], [-712, -194, 10, 3], [-728, -186, 9, 2]].slice(0, close ? 9 : 7).forEach(([x, z, w, n], i) =>
    house(x, z, { w, d: 8, h: n * 3.2, face: 292 + i * 13 % 26, lit: i % 3 ? 1 : 2, seed: i + 3, walls: K.plaster[i % 4], top: K.tile[i % 3], pane: 1.7 }));
  p.add([{ s: box(-2, 2, 0, 17, -2, 2), tint: K.lime }, { s: kit.gable(-2.4, 2.4, 17, 20.5, -2.4, 2.4), tint: K.tile[0] }], -704, HIGH, -184);
  for (const [x, z] of [[-664, -164], [-694, -163], [-722, -168]]) p.lamp(x, HIGH + 4.5, z, { r: .5 });
  if (close) p.smoke(-690, HIGH + 11, -170);
  wood([[-640, -196], [-655, -186], [-664, -206], [-690, -212], [-716, -208], [-738, -226], [-700, -252], [-652, -246]], { h: 12, step: close ? 11 : 16, seed: 5, tints: FIR });
  if (close) { wood([[-868, -232], [-846, -222], [-826, -240], [-812, -268], [-836, -290], [-866, -284]], { h: 11, step: 11, seed: 9, tints: FIR }); house(-806, -180, { w: 9, d: 7, h: 3.4, face: 335, lit: 2, walls: K.stone, seed: 2 }); }

  /* The foot of the Mountain: pines in the gullies, the ridges bare, and the houses of those who worked in the quarry. */
  if (close) p.part('west foot');
  wood([[-336, -204], [-352, -206], [-368, -204], [-376, -226], [-392, -240], [-384, -252], [-366, -244], [-352, -226]], { h: 10, step: 12, seed: 4, tints: FIR });
  wood([[-326, -262], [-340, -250], [-352, -268], [-374, -284], [-368, -296], [-346, -290], [-334, -306], [-318, -300]], { h: 10, step: 12, seed: 6, tints: FIR });
  wood([[-406, -186], [-420, -190], [-430, -214], [-448, -232], [-436, -242], [-416, -226]], { h: 10, step: 12, seed: 8, tints: FIR });
  [[-344, -176, 10, 2], [-357, -173, 9, 3], [-369, -178, 10, 2], [-380, -172, 9, 2], [-392, -176, 10, 3], [-352, -190, 9, 2], [-364, -193, 10, 3], [-378, -190, 9, 2]].forEach(([x, z, w, n], i) =>
    house(x, z, { w, d: 7.5, h: n * 3.2, face: 56 + i * 11 % 24, lit: i % 2 ? 2 : 1, seed: i + 7, walls: K.plaster[(i + 1) % 4], top: K.tile[(i + 1) % 3], pane: 1.8 }));
  p.smoke(-368, at(-369, -178) + 9, -178, { size: .8 });
  for (const [x, z] of [[-350, -167], [-386, -166]]) p.lamp(x, 7, z, { r: .4 });

  /* Along the road of the cape and at the top of each pylon a lamp: the first come on with the lights of the plateau, the others when the tower answers. */
  for (const [x, z] of [[-742, 86], [-790, 58], [-846, 10], [-876, -30]]) p.lamp(x, ground(x, z) + 5, z, { r: .4, on: 'lights' });
  for (const [x, z] of [...TOWER.south, ...TOWER.north]) p.lamp(x, at(x, z) + 31, z, { r: .7, on: 'tower', tint: '#ffd24a' });

  /* All lines end at the tower: high up in the silhouette of it the wires of both come together. */
  const line = pts => { const tops = pts.map(([x, z], i) => { const [a, b] = pts[i - 1] ?? [x, z], [c, d] = pts[i + 1] ?? [TOWER.top[0], TOWER.top[2]]; return kit.pylon(p, x, z, { h: 30, y: at(x, z), face: Math.atan2(c - a, d - b) * 57.3 }); }); return tops; };
  const hang = (a, b, far) => { const sag = Math.hypot(b[0] - a[0], b[2] - a[2]) * .045; p.wire([a, ...[.2, .4, .6, .8].map(t => a.map((v, i) => v + (b[i] - v) * t - (i === 1 ? sag * 4 * t * (1 - t) : 0))), b], { far }); };
  const south = TOWER.south.map(q => line([q])[0]), north = line(TOWER.north);
  north.slice(1).forEach((b, i) => { for (const k of [0, 1, 4]) hang(north[i][k], b[k], 700); });
  for (const t of [...south, north.at(-1)]) [4, 0, 1].forEach((k, i) => hang(t[k], TOWER.top.map((v, j) => j === 1 ? v - i * 5 : v), i ? 520 : 1150));
}
/* When the tower answers again, its answers run out along the wires, one after the other and always from the tower: a light on each line, twelve steps a second. */
export function live(kit, { self, mesh, tick }) {
  const at = high(kit), r = self === 'tower' || self === 'plateau' ? .25 : 2.4, up = ([x, z]) => [x, at(x, z) + 28, z], ways = [[TOWER.top, up(TOWER.south[0]), up([-950, 60])], [TOWER.top, up(TOWER.south[1])], [TOWER.top, ...[...TOWER.north].reverse().map(up)]];
  const runs = ways.map((way, i) => {
    const long = way.slice(1).map((q, k) => Math.hypot(...q.map((v, j) => v - way[k][j]))), all = long.reduce((a, b) => a + b);
    const spark = mesh(`answer ${i}`, p => { const o = { glow: true }, c = [[r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r]]; c.forEach((a, k) => { const b = c[(k + 1) % 4]; p.tri(a, [0, r, 0], b, '#fff0b0', o).tri(b, [0, -r, 0], a, '#fff0b0', o); }); });
    return { spark, spot(d) { let k = 0; while (k < long.length - 1 && d > long[k]) d -= long[k++]; const t = Math.min(1, d / long[k]), sag = long[k] * .18 * t * (1 - t); return way[k].map((v, j) => v + (way[k + 1][j] - v) * t - (j === 1 ? sag : 0)); }, all };
  });
  tick((time, lit) => runs.forEach(({ spark, spot, all }, i) => {
    const t = Math.floor(time * 12) / 12, d = ((t + i * 1.3) % 5) * 70, on = !!lit.tower && d < all; spark.userData.chunk.on = on; if (!on) return;
    spark.position.set(...spot(d)); spark.updateMatrix();
  }));
}
