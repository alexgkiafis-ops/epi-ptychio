/* The survey of Ρολογάδες. Everything from the face of the hill to the mailman's walk and the silhouette in the plain uses this one list.
   House coordinates are those of its south wall. Local x goes east, z goes south (the back wall is at -d). The front follows the street:
   a slight shear instead of a turn, so that a lane stays exactly the same width all the way up. Metres of town. */
export const ROAD = [[64, 94], [48, 86], [26, 78], [14, 62], [4, 44], [0, 34], [0, 24.3]];
export const STEPS = [[19.3, 3], [5.9, 8.5]];
export const BEND = [0, 0, -1.7, -5.7, -11.7, -18.9];
export function bend(x) {
  const d = Math.min(60, Math.abs(x)), i = Math.min(4, Math.floor(d / 12));
  return BEND[i] + (d / 12 - i) * (BEND[i + 1] - BEND[i]);
}
export const PLOTS = [[3.3, 12], [13.8, 24], [25.8, 36], [37.8, 48], [49.8, 60]];
/* What a house is built of, and its colour: three in five of the red brick of the station, two of whitewash. One strong colour for the whole Κάμπος, and it is the red of its
   bricks and tiles: a town of whitewash alone was taken for a street of the village by whoever knew neither place. Cut stone is what holds the hill, its stairs, the foot and
   the corners of every house, and the house of the Clock. SHOPS: of brick, as the station. */
export const WALLS = [['brick', '#c86f4c'], ['brick', '#d07a55'], ['brick', '#c2684a'], ['plaster', '#f7ecd6'], ['plaster', '#fbe2b6']];
const SHOPS = [['brick', '#cf7650'], ['brick', '#c46a48']];
/* Tiles from afar, and the paving of a roof that is the next street. */
export const ROOFS = ['#c8442e', '#b93f2c', '#d2553a', '#c04a30'], TERRACE = '#e2cfb2';
export const HOUSES = [];
/* How a wall looks from so far that its bricks or stones are no longer dots: its colour times what its picture is on the whole (far/north.js). */
const FAR = { brick: [.88, .85, .81], stone: [.86, .82, .79], plaster: [.98, .95, .92] };
const afar = (built, wash) => '#' + [1, 3, 5].map((k, i) => Math.round(parseInt(wash.slice(k, k + 2), 16) * FAR[built][i]).toString(16).padStart(2, '0')).join('');
const home = (id, x, z, y, w, d, top, tile = 0, extra = {}) => {
  const i = HOUSES.length, [built, wash] = id === 'clock' ? ['stone', '#eadbc6'] : extra.shop ? SHOPS[i % 2] : WALLS[i % WALLS.length], lid = ROOFS[(i * 7 + Math.floor(i / 3)) % ROOFS.length];
  HOUSES.push({ id, i, x, z, y, w, d, top, tile, eave: top - tile, built, wash, seen: afar(built, wash), lid, k: 0, ...extra });
};
export const here = (h, u, v) => [h.x + u, h.z + v + h.k * u];
export const local = (h, x, z) => [x - h.x, z - h.z - h.k * (x - h.x)];
export const corners = h => [[-1, 0], [1, 0], [1, -1], [-1, -1]].map(([u, v]) => here(h, u * h.w / 2, v * h.d));
/** How high the street is there: the road, the lanes and the stairs between the houses, the square and the wings. A house stands in it, and may be higher (inside). */
export function street(x, z) {
  const wing = Math.abs(x) > 60, up = (from, to, a, b, t = z) => a + (b - a) * Math.max(0, Math.min(1, (from - t) / (from - to)));
  if (z > 32) return up(39, 32, 1, 3);
  if (wing) return z > -8.6 ? up(2.4, -8.6, 3, 8.5) : z > -22 ? up(-11, -22, 8.5, 14) : up(-23, -29.5, 14, 15.3);
  const v = z - bend(x);
  return v > 10.3 ? up(19.3, 10.3, 3, 8.5, v) : z > -23 ? up(5.9, -3.1, 8.5, 14, v) : up(-23, -29.5, 14, 15.3);
}
/** The house that this point is in, or on the roof of. */
export const inside = (x, z) => HOUSES.find(h => { const [u, v] = local(h, x, z); return Math.abs(u) < h.w / 2 && v < -.02 && v > -h.d; });
export const byName = name => HOUSES.find(h => h.id === name);
export const roof = (h, v) => h.top - h.tile * Math.abs(1 + 2 * v / h.d);

for (const s of [-1, 1]) {
  const side = s < 0 ? 'west' : 'east';
  for (const [i, [a, b]] of PLOTS.entries()) {
    const x = (a + b) / 2 * s, k = s * (bend(b) - bend(a)) / (b - a);
    for (const [j, [z, y]] of STEPS.entries()) {
      if (s < 0 && j === 1 && i === 1) continue;   /* the fountain has the whole plot */
      const shop = !i ? j ? s > 0 ? 'music' : 'weights' : s > 0 ? 'oven' : 'weather' : null;
      home(shop ?? side + j + i, x, z + bend(x), y, b - a, 9, y + 5.5, 0, { k, shop, row: j });
    }
    /* Leave the landing open from above as well as on foot. The stairs on the east house used to hide a whole arrow. */
    if (!i) home(side + 'Garden0', s * 8.86, 30.78, 3, 6.58, 4.83, 8.2, 1.4, { k, garden: true });
    else if (i % 2) home(side + 'Garden' + i, x, 30.65 + bend(x), 3, 9, 6, 8.2, 1.4, { k, garden: true });
  }
  /* Up the wings to either side of the square. A stair on the end house serves a whole row. */
  for (const [j, [front, first, n, high]] of [[-8, 24, 1, 6.1], [-11.3, 35, 1, 8.4], [-21, 46, 1, 5.8],
    [-21, 21, 2, 5.5], [-34, 20, 3, 8.9], [-46, 3, 5, 13.4], [-58, 2, 5, 18.3]].entries()) {
    const y = front > -30 ? 14 : 15.3;
    for (let i = 0; i < n; i++) {
      const w = 9.4, x = s * (first + w / 2 + i * 11.1), z = front - .45 * ((i + j + s + 1) % 3);
      const gear = s < 0 && j === 3 && !i;
      const rise = j < 5 ? (i % 2) * .4 : (j === 5 ? -.51 : .51) * Math.min(i, 4 - i);
      home(gear ? 'gear' : side + 'Back' + j + i, x, z, y, w, 8.4, y + high + rise + (s > 0 ? .4 : 0),
        0, { stair: i === 0 && j < 5 ? -s : 0, crown: j >= 5, shop: gear ? 'gear' : null, back: true });
    }
  }
}
home('clock', 0, -21, 14, 28, 14, 24.3, 0);
/* The plain, where the scythes have stopped. */
for (const [id, x, z, w, d, top] of [['post', 40.5, 76.6, 9, 7, 5.6], ['mulberry', 29, 65, 8, 7, 6.8], ['cider', 2, 63, 8, 7, 6.4],
  ['barn', -8, 59, 9, 7, 7.5], ['almond', -10, 47, 8, 7, 6.4], ['fig', 15, 49, 8, 7, 6.4]]) home(id, x, z, 1, w, d, top, 1.4, { garden: true });

/* In the metres of the plain. Walls, eaves, ridge and whitewash of the three houses along the lane. */
export const COTTAGES = [
  [55, 64, -55, -48, 4.3, 5.94, '#ffdeb3'],
  [33, 41.5, -55, -48.6, 5.6, 7.42, '#c86f4c'],
  [54.6, 62.6, -38.4, -32.9, 3.35, 4.98, '#fff3cb']
];

/* The same breaks in the tree line from either side of the bridge. */
export const WAYSIDE = [[-5.7, 32, 6.6, 1], [6.3, 33, 7.9], [9, 34, 6.3, 1], [12.4, 33, 8],
    [-24, 28, 8.8], [-32, 22.4, 7, 1], [30, 21.7, 6.6, 1], [33, 23, 9.2], [-46, 20, 10], [50, 16, 7, 1],
    [1, 50, 9], [10, 52, 6, 1], [22.2, 65, 8.6], [18, 77, 9], [19, 79, 7], [46.8, 77.3, 6.3], [55.8, 79.5, 5.8, 1], [62, 83, 7.5],
    [27, 86, 7.1, 1], [-30, 76, 8.8], [-33, 72, 7.2]];
export const POPLARS = Array.from({ length: 21 }, (_, i) => {
  const x = -56 + 5.81 * i;
  return [x, x > 30 ? 55 : x < -29 ? 47 : 89 + Math.sin(x), 6.5 + Math.sin(i) * 1.7];
});
export const BEDS = [
    [-62, 3, 13, true], [62, 3, 14, true], [-62, 15.3, -43, true], [62, 15.3, -39, true],
    [61, 15.3, -60, true], [-62, 15.3, -66, true], [-47, 15.3, -74], [-15, 15.3, -73], [8, 15.3, -75], [36, 15.3, -73]
  ];
