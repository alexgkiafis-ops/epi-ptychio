/* The north of the far country: docs/country.md says what stands there, kit.js how it is built. Its part of the triangles is written there too.
   What closes the golden plain, from the west to the east: the railway with its water tower, rows of poplars and a farm at the foot of the Mountain,
   the thresher that stopped with its straw half way up, Κεραμαριό with two chimneys, Ρολογάδες round the great clock, and the pine woods of Βορινή Κορφή.
   One part for each slice as seen from the hill, none broader than it has to be: whoever looks at the tower draws only the first. Moves: the straw with lit.mills, the minute hand with lit.tower (CLOCK and STRAW say where). */
import { COTTAGES, HOUSES, ROAD, corners } from '../../town/plan.js';
import { heightAt, OFFSET } from '../country.js';
import { TOWER } from './west.js';

const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t;
/** The clock: its middle, and how large it is. It looks south. */
export const CLOCK = { x: -48, z: -300, front: -293.67, get up() { return 46 - heightAt(this.x, this.z); }, r: 6.5 };   /* beside the station for whoever comes over the bridge, not on its roof; as wide as a house, on a tower that carries it */
/** The belt of the thresher: from its box up to the top of the stack. */
export const STRAW = { from: [-43.6, 4.2, -200], to: [-55.4, 10.2, -200] };

/** A block that gets narrower or wider on its way up: [half width, half depth] below and above. */
function taper(p, x, z, y0, y1, [a, b], [c, d], tint, lid) {
  const q = (y, w, e) => [[x - w, y, z + e], [x + w, y, z + e], [x + w, y, z - e], [x - w, y, z - e]], l = q(y0, a, b), h = q(y1, c, d);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (c + d < .1) p.tri(l[i], l[j], h[0], tint); else p.quad(l[i], l[j], h[j], h[i], tint); }
  if (lid) p.quad(h[0], h[1], h[2], h[3], lid);
}
/** Something round that stands: rings of [height, radius] from the foot up. */
function round(p, x, y, z, rings, n, tint) {
  const q = ([v, r], i) => [x + Math.sin(i / n * TAU) * r, y + v, z + Math.cos(i / n * TAU) * r];
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const [a, b, c, d] = [q(rings[k], i), q(rings[k], i + 1), q(rings[k + 1], i + 1), q(rings[k + 1], i)]; if (rings[k + 1][1] < .05) p.tri(a, b, c, tint); else p.quad(a, b, c, d, tint); }
}
/** A bar on the clock, turned a from the top, round the point [x, y, z] of its middle. */
function hand(p, [x, y, z], a, from, to, w, tint) { const { r } = CLOCK, s = Math.sin(a) * r, c = Math.cos(a) * r, v = (d, e) => [x + s * d + c * e, y + c * d - s * e, z]; p.quad(v(from, -w), v(from, w), v(to, w), v(to, -w), tint, { light: false }); }

/* These are the walls one will actually run over. The foot can be a little lower here, where
   the land still has the slope of the knoll. A door and one glowing window suffice in the distance. */
function streets(p, kit) {
  const { x, z } = OFFSET['k25/town'];
  p.quad([-121, .98, -178], [28, .98, -178], [28, .98, -354], [-121, .98, -354], '#d4c474');
  for (const h of HOUSES) {
    const row = corners(h).map(([a, b]) => [a + x, b + z]), up = row.map(([a, b]) => [a, h.eave, b]);
    const down = row.map(([a, b]) => [a, Math.min(h.y, kit.ground(a, b) - .24), b]);
    for (let i = 0; i < 4; i++) {
      if (i === 2 && h.back) continue;  /* north face, beyond every other region in far/thrift.js */
      const j = (i + 1) % 4;
      p.quad(down[i], down[j], up[j], up[i], h.wash);
    }
    const [a, b, c, d] = up;
    if (h.tile) {
      const ridge = ([u, , v]) => [u, h.top, v - h.d / 2], l = ridge(a), r = ridge(b);
      p.quad(a, b, r, l, h.lid).quad(c, d, l, r, h.lid).tri(b, c, r, h.wash).tri(d, a, l, h.wash);
    } else p.quad(a, b, c, d, '#ebcc9d');
    if (h.back && h.z < -30 && !h.crown) continue;
    const q = (u, y) => [h.x + x + u, y, h.z + z + u * h.k + .06];
    if (h.crown) {
      const w = h.w / 2, t = h.top;
      p.quad(q(-w, t - .55), q(w, t - .55), q(w, t), q(-w, t), h.i % 2 ? '#81393c' : '#274f65');
      if (h.i % 4 !== 2) {
        const a = (h.i % 2 ? -1 : 1) * (w - .98), v = h.z + z - h.d * .72, high = t + 1.17 + .27 * (h.i % 4);
        p.quad([h.x + x + a - .36, t, v], [h.x + x + a + .36, t, v], [h.x + x + a + .36, high, v], [h.x + x + a - .36, high, v], '#7a4141');
      }
    }
    for (const u of (h.crown ? [-3.34, 1.57] : h.i % 2 ? [-2] : [1.4])) {
      const base = h.eave - 3.6;
      p.quad(q(u, base), q(u + 1.4, base), q(u + 1.4, base + 2.45), q(u, base + 2.45), u < 0 && h.i % 3 ? kit.K.glow : '#4a4162');
    }
  }
}

/* The return view through the telescope. The station was built to be seen from the village.
   Its two upper windows on this side and the tall chimney of the store just clear the ridge.
   These go into the one heap of the plain, with the lane as far as the blue bridge. */
export function stationLane({ box, gable, K }, p) {
  const block = (s, tint) => ({ s, tint }), put = (...list) => p.add(list, -34, 1, -114);
  const front = (x, y, z, w, h, color) => p.quad([x + w - 34, y + 1, z - 114], [x - 34, y + 1, z - 114],
    [x - 34, y + 1 + h, z - 114], [x + w - 34, y + 1 + h, z - 114], color);
  for (const [a, b, c, d, h, top, tint] of COTTAGES) {
    put(block(box(a, b, 0, h, c, d, 'yY'), tint), block(gable(a - .31, b + .31, h - .15, top, c - .31, d + .31), K.tile[0]));
    for (const x of [a + 1.41, b - 2.71]) front(x, 1, c - .07, 1.3, 1.6, '#2f5577');
  }
  put(block(box(48.5, 51.5, 0, .055, -59.8, .6, 'xyXzZ'), K.road), block(box(23.58, 24.44, 5.94, 8, -37, -36.2), '#c4704e'));
  for (const x of [38, 42]) {
    front(x - .83, 4.13, 10.1, 1.66, 1.87, '#f3e2cc');
    front(x - .64, 4.25, 10.04, 1.28, 1.6, x === 38 ? '#294779' : '#fcd384');
  }
  for (const x of [36.45, 43.03]) front(x, 3.64, 10.15, .52, 2.99, '#f3e2cc');
  front(36.43, 3.42, 10.12, 7.12, .22, '#f3e2cc');
}

function tower(p, { K, C, beam }) {
  const { x, z, front, r } = CLOCK, wall = '#fff3d3', m = 24, q = (a, d, g) => [x + Math.sin(a) * d, 46 + Math.cos(a) * d, front + g];
  taper(p, x, z, 24.3, 54, [6.9, 6.2], [6.9, 6.2], wall);
  for (const [low, high, w] of [[36, 37, 7.8], [54, 55.2, 8]]) taper(p, x, z, low, high, [w, 7], [w, 7], '#9c5950', K.stone);
  for (const a of [-5, 5]) for (const b of [-5, 5]) taper(p, x + a, z + b, 55.2, 61, [1, 1], [1, 1], wall);
  taper(p, x, z, 56, 61, [2.4, 2.4], [.9, .9], C.bronze); taper(p, x, z, 61, 71, [7.5, 7.5], [0, 0], '#ad4330');
  /* From the station the scaffold reads as three strokes across five uprights. */
  for (const u of [-10, -5, 0, 5, 10]) beam(p, [x + u, 14, z + 10], [x + u, 37, z + 10], .34, C.wood);
  for (const [i, y, h] of [[1, 14, 24.3], [-1, 24.3, 30.65], [1, 30.65, 37]]) {
    beam(p, [x - i * 7.6, y, z + 10], [x + i * 7.6, h, z + 10], .55, C.wood);
    beam(p, [x - 10.1, h, z + 10], [x + 10.1, h, z + 10], .52, '#bd7642');
  }
  p.folk(x - 5.96, z + 10.68, { of: 'town', act: 'work', y: 37, yaw: 180, size: 1.5, coat: '#3f6fae', until: 'tower' });
  p.folk(x + 11.6, z + 14.9, { of: 'town', act: 'work', y: 14, yaw: 0, size: 1.7, until: 'tower' });
  p.folk(x - 10, z + 20, { of: 'town', y: 14, yaw: 180, size: 1.7, until: 'tower' });
  const disc = (d, g, tint, o) => { for (let i = 0; i < m; i++) p.tri(q(0, 0, g), q((i + 1) / m * TAU, d, g), q(i / m * TAU, d, g), tint, o); };
  disc(r * 1.12, .1, C.ink, { light: false }); disc(r, .4, '#fff0cf', { glow: true });
  for (let i = 0; i < 12; i++) hand(p, q(0, 0, .7), i / 12 * TAU, i % 3 ? .84 : .74, .94, i % 3 ? .025 : .05, C.ink);
  hand(p, q(0, 0, .8), (7 + 12 / 60) / 12 * TAU, -.12, .52, .075, C.ink);
}

export function build(kit, p) {
  const { K, C, ground, beam } = kit;
  /* The knoll of the clock lies on the flat fields, and what is draped over it would be laid on the hidden fields under it as well. */
  const bare = { tri(a, b, c, ...o) { const [x, y, z] = a.map((v, i) => (v + b[i] + c[i]) / 3); if (y > ground(x, z) - 1.5) p.tri(a, b, c, ...o); return bare; } };

  /* The plain along the rails, as far as the foot of the Mountain. */
  p.part('north rails');
  kit.road(bare, [[-104, -246], [-146, -290], [-128, -372]], { wide: 5.5, step: 26 });
  const poplars = (a, b, seed) => { const n = 10, r = kit.dice(seed); for (let i = 0; i < n; i++) { const x = lerp(a[0], b[0], (i + r() * .4) / n), z = lerp(a[1], b[1], (i + r() * .4) / n), h = 11 + r() * 4; round(p, x, ground(x, z) - .3, z, [[0, .8], [h * .3, 2.1], [h, 0]], 5, K.wood[2]); } };
  poplars([-206, -178], [-212, -236], 3); poplars([-262, -122], [-268, -166], 5);
  kit.farm(p, -296, -190, { face: 60, seed: 9, pane: 2.4 });
  kit.fields(p, [[-318, -200], [-216, -196], [-222, -258], [-312, -256]], { cols: 3, rows: 1, seed: 11, tints: [K.meadow, K.fields[3], K.fields[1]] });
  { const x = -196, z = -118.5, y = ground(x, z); for (const a of [-1, 1]) for (const b of [-1, 1]) beam(p, [x + a * 2.6, y - 1, z + b * 2.6], [x + a * 1.9, y + 6.4, z + b * 1.9], .34, C.wood); round(p, x, y, z, [[6.2, 3], [10.4, 3], [10.5, 3.5], [12.6, 0]], 8, '#8a5140'); beam(p, [x + 2.4, y + 7, z + 1.6], [x + 5, y + 5.6, z + 4.6], .3, K.iron); }
  kit.rows(p, [[-172, -262], [-108, -256], [-100, -304], [-168, -312]], { dir: 0, gap: 14, every: 13, h: 6, wide: 8, tint: K.olive });

  /* The field that is half mown: the thresher, its belt, the stack that it was making, and the stacks that are finished. */
  p.part('north thresher', 'town');
  const Y = ground(-41, -200), off = OFFSET['k25/town'];
  kit.road(p, ROAD.map(([x, z]) => [off.x + x, off.z + z]), { wide: 3.6, step: 23, curved: false });
  kit.drape(p, [[-103, -193], [-24, -190], [-26, -232], [-100, -236]], C.stubble, { grain: 5 });
  p.add([{ s: kit.box(-3.9, 3.9, 1.1, 3.2, -1.89, 1.89), tint: K.train }, { s: kit.box(-.13, 3.77, 3.2, 5.7, -1.65, 1.65), tint: K.trainDark }, { s: kit.drum(5.7, 7.96, .3, .42, 6, 2.95, -.99), tint: K.iron }], -41, Y, -200);
  for (const x of [-43.46, -38.44]) {
    const q = i => [x + Math.sin(i / 8 * TAU) * 1.17, Y + 1.17 * (1 + Math.cos(i / 8 * TAU)), -197.99];
    for (let i = 0; i < 8; i++) p.tri([x, Y + 1.17, -197.99], q(i + 1), q(i), C.gold);
  }
  beam(p, STRAW.from, STRAW.to, .62, '#8a5140'); beam(p, [-50, Y, -200], [-50.6, 7.75, -200], .3, K.iron);
  round(p, -58, Y - .3, -200, [[0, 5], [3, 5.6], [7.1, 3.4], [9.5, 2.74], [9.55, 0]], 8, C.field);
  for (const [x, z, s] of [[-70, -204, .7], [-74, -217, .64], [-77, -214, .64]]) round(p, x, ground(x, z) - .3, z, [[0, 3.4 * s], [2.8 * s, 4 * s], [5.6 * s, 2.5 * s], [7.2 * s, 0]], 8, C.field2);
  kit.wood(p, [[-126, -306], [-92, -302], [-80, -324], [-100, -344], [-134, -330]], { h: 10, step: 11, seed: 5 }); kit.wood(p, [[4, -306], [30, -298], [48, -310], [28, -332], [2, -324]], { h: 11, step: 11, seed: 8 });

  p.part('north clock', 'town');
  streets(p, kit); tower(p, kit);

  /* Κεραμαριό: the kilns still burn, nobody has to be asked for that. */
  p.part('north tiles');
  kit.road(bare, [[-128, -372], [-134, -440], [-196, -470], [-150, -488], [-206, -508]], { wide: 5.5, step: 26 });
  kit.town(p, { at: [-222, -530], wide: 112, deep: 50, face: 340, count: 20, seed: 12, pane: 3 });
  for (const [x, z, h] of [[-188, -494, 30], [-174, -500, 25]]) { const y = ground(x, z); round(p, x, y - 2, z, [[0, 3], [h, 1.9], [h + .1, 2.4], [h + 1.8, 2.4]], 8, K.tile[1]); p.smoke(x, y + h, z, { size: 2.1 }); }
  kit.house(p, -182, -486, { w: 30, d: 11, h: 5.4, face: 350, walls: K.stone, top: K.tile[1], pane: 2.6, lit: 4, seed: 2 });
  kit.wood(p, [[-196, -600], [-150, -560], [-96, -560], [-70, -600], [-96, -640], [-160, -660], [-230, -640]], { h: 11, step: 13, seed: 4 });
  kit.fields(p, [[-272, -448], [-176, -440], [-180, -396], [-278, -400]], { cols: 3, rows: 1, seed: 3, tints: [K.meadow, K.fields[3], K.fields[0]] });

  /* Βορινή Κορφή, and before it the last fields of the plain */
  p.part('north peak');
  kit.farm(p, 70, -200, { face: 30, seed: 4 });
  kit.fields(p, [[40, -176], [96, -180], [96, -262], [48, -256]], { cols: 2, rows: 3, seed: 5 });
  for (const l of [[[97, -118], [93, -150]], [[96, -172], [99, -206], [95, -226]], [[96, -246], [97, -286]]]) kit.hedge(p, l, { h: 2, wide: 3, step: 9 });
  kit.wood(p, [[134, -612], [118, -572], [96, -566], [104, -534], [84, -512], [66, -528], [52, -494], [24, -506], [6, -546], [-14, -580], [10, -630], [70, -650]], { h: 12, step: 12, seed: 2, tints: K.pine });
  kit.wood(p, [[196, -548], [212, -512], [256, -500], [280, -540], [240, -580]], { h: 12, step: 13, seed: 7, tints: K.pine });
  const vine = [[136, -504], [178, -508], [186, -472], [134, -468]];
  kit.drape(p, vine, K.fields[4]); kit.rows(p, vine, { dir: 84, gap: 9, h: 2.4, wide: 4, tint: K.hedge });
  kit.drape(p, [[70, -492], [106, -500], [110, -464], [66, -462]], K.fields[2]); kit.drape(p, [[186, -506], [214, -500], [220, -466], [194, -470]], K.fields[1]);
  kit.wood(p, [[126, -574], [146, -556], [158, -566], [170, -544], [186, -560], [176, -592], [150, -600]], { h: 11, step: 12, seed: 3, tints: K.pine });
  kit.house(p, 120, -478, { w: 10, d: 6, h: 5.6, lit: 2, seed: 2, pane: 2.4 }); kit.house(p, 108, -474, { w: 7, d: 5, h: 3.8, walls: K.stone, top: K.tile[1], blind: true }); p.smoke(122, ground(120, -478) + 8, -478, { size: .8 }); kit.road(bare, [[120, -472], [104, -452], [70, -440], [40, -400], [44, -350]], { wide: 5 });
  kit.pylons(p, [[520, -420], [330, -520], [130, -560], [-60, -470], [-250, -440]], { h: 30, every: 115 });
  /* Behind the Mountain it goes on, to the first pylon of far/west.js, which draws the rest up to the tower. kit.pylons knows only the ground of far/ground.js. */
  const back = [[-250, -440], [-340, -475], [-440, -540], [-510, -520], TOWER.north[0]], nothing = { wire() {} };
  const tops = back.map(([x, z], i) => { const [a, b] = back[i - 1] ?? [x, z], [c, d] = back[i + 1] ?? [x, z]; return kit.pylon(i && i < back.length - 2 ? p : nothing, x, z, { h: 30, y: heightAt(x, z) - (i ? 5 : 0), face: Math.atan2(c - a, d - b) / TAU * 360 }); });
  tops.slice(1).forEach((b, i) => { for (const k of [0, 1, 4]) p.wire([0, .25, .5, .75, 1].map(t => b[k].map((v, j) => lerp(tops[i][k][j], v, t) - (j === 1 ? 16 * t * (1 - t) : 0))), { far: 760 }); });
}

/* How long the tower has answered again, wherever one was meanwhile. */
let gone = 0;
/** Where the minute hand stands: 12, as everywhere, and from the moment the tower answers 13, 14, … */
export const minutes = secs => secs < 0 ? 12 : (13 + Math.floor(secs / 60)) % 60;

export function live(kit, { mesh, tick, self }) {
  if (self === 'town') return;
  /* The straw goes up the belt once the mills turn. Until then it lies where it lay at 7:12. */
  const { from, to } = STRAW, straw = mesh('straw', p => { for (let i = 0; i < 3; i++) { const t = i / 3; round(p, ...from.map((v, k) => lerp(v, to[k], t)), [[.4, 1], [1.7, .7], [2, 0]], 5, kit.C.field); } }, 'town');
  const minute = mesh('minute hand', p => hand(p, [0, 0, 0], 0, -.14, .8, .05, kit.C.ink), 'town'), run = to.map((v, k) => v - from[k]);
  minute.position.set(CLOCK.x, kit.ground(CLOCK.x, CLOCK.z) + CLOCK.up, CLOCK.front + .9);
  let last = 0;
  tick((time, lit) => {
    if (lit.tower) gone += Math.min(1, Math.max(0, time - last)); last = time;
    minute.rotation.z = -minutes(lit.tower ? gone : -1) / 60 * TAU; minute.updateMatrix();
    const k = lit.mills ? Math.floor(time * 8) / 8 * .4 % 1 / 3 : 0; straw.position.set(run[0] * k, run[1] * k, run[2] * k); straw.updateMatrix();
  });
}
