/* The near of the far country (docs/country.md): what lies within three hundred metres of the hill where one wakes up, on the side away from the bay,
   and what is on the water and in the air. Built with kit.js. One part for every side one can look to:
     near mill      north-east: the great water wheel in the stream, the aqueduct that carries its water to the upper gardens, the meadows below, the wood of the pine hill
     near east      the vineyards, the farm of the wine-maker with its smoke, the road that climbs to the pass and is gone
     near south     the kitchen gardens and the orchard between the foot of the hill and the southern shore
   WHAT MOVES (live)
     wheel          stands since 7:12, and turns with lit.tolls: the same water as the bridge
     boat           four of them wait outside with a lantern each. With lit.lighthouse they sail home, to the strand of Αντίπερα
     flock, storks  birds ask nobody: some circle over the meadows, nine travel round the bay. Not at night
   WHEEL: { x, z, r, y } the wheel, y its axle     WAIT, HOME: where the boats lie, [x, z, yaw]     All in the metres of the country */
import * as THREE from 'three';
import { ground } from './kit.js';
import * as folk from './folk.js';

const TAU = Math.PI * 2, WOOD = '#5b3f3a', RIM = '#74503f', SOIL = '#bd9463', LUSH = ['#9fa650', '#a9ab56', '#93a04f', '#b7ae5a'];
const clamp = t => Math.max(0, Math.min(1, t)), soft = t => { t = clamp(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
/* Both walks see the face of the wheel. The trestles and the trough turn with the axle. */
import { WHEEL, phase, CHANNEL, HUT, SPANS, LEVEL, flume, POPLARS, TREES, STREAM, POOL, SLIDE, WAY, sections } from './mill.js';
export { WHEEL };
const { yaw } = WHEEL;
export const WAIT = [[-160, 84, 2.5], [-196, 94, 2.9], [-236, 44, 2.2], [-292, 30, 2.7]], HOME = [[-250, 114, 2.4], [-266, 117, 2.7], [-282, 120, 2.3], [-300, 122, 2.6]];

/** A wood of firs: one mass, and its edge is made of tips. Five triangles each, one so many metres from the next. */
function firs(kit, p, poly, { step = 9, h = 11, seed = 1, tints = kit.K.pine } = {}) {
  const xs = poly.map(q => q[0]), zs = poly.map(q => q[1]), r = kit.dice(seed), dz = step * .87; let j = 0;
  for (let b = Math.min(...zs); b < Math.max(...zs); b += dz, j++) for (let a = Math.min(...xs) + (j & 1) * step / 2; a < Math.max(...xs); a += step) {
    const x = a + (r() - .5) * step * .5, z = b + (r() - .5) * step * .5, k = .72 + r() * .5, turn = r() * 2, tint = tints[r() * 2 | 0]; if (!kit.inPoly(x, z, poly)) continue;
    const y = ground(x, z) - 1.2, ring = [0, 1, 2, 3, 4].map(i => [x + Math.sin(turn + i / 5 * TAU) * step * .66, y, z + Math.cos(turn + i / 5 * TAU) * step * .66]); ring.forEach((q, i) => p.tri(q, ring[(i + 1) % 5], [x, y + h * k + 1.2, z], tint));
  }
}
/** Places on the side of a hill that looks at the village: so many metres down from its top, and so many to the right. */
const slope = ([x, z], turn) => ([down, right]) => { const c = Math.cos(turn), s = Math.sin(turn); return [x - c * down + s * right, z + s * down + c * right]; };

export function build(kit, p) {
  const { K } = kit;
  /* ---------- North-east: the wheel and its water ---------- */
  p.part('near mill');
  const { x, y, z, r } = WHEEL;
  /* Where the canal ends nobody else has ground: a wall across it, land behind it, and the stream that falls over the wall. */
  p.quad([79.6, .99, -62], [79.6, .99, -40], [106, .99, -40], [106, .99, -62], K.meadow, { grain: 14 }).quad([79.6, 1, -54.4], [79.6, -1.6, -54.4], [79.6, -1.6, -45.6], [79.6, 1, -45.6], K.wall);
  p.quad([79.6, 1.12, -52.4], [79.6, 1.12, -47], [92.4, 1.24, -62], [88.4, 1.24, -67], K.stream).quad([79.5, 1.12, -52.4], [79.5, -.2, -52.6], [79.5, -.2, -46.8], [79.5, 1.12, -47], '#c4c4e2');
  kit.stream(p, [[138, -166], [130, -186], [116, -250], [100, -330], [96, -430]], { wide: t => 6 - 2 * t });
  p.of('wheel');
  const at = ([a, b]) => [x + a, z + b];
  kit.stream(p, STREAM.map(at), { wide: () => 6 });
  const point = ([a, b]) => [x + a, 1.24, z + b];
  for (let i = 2; i < POOL.length; i++) p.tri(point(POOL[0]), point(POOL[i]), point(POOL[i - 1]), K.stream);
  const q = (a, h, b) => [x + a * Math.cos(yaw) + b * Math.sin(yaw), h, z - a * Math.sin(yaw) + b * Math.cos(yaw)];
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) kit.beam(p, q(d * 5, 0, s * 3.15), q(0, y + .4, s * 3.15), .85, K.stoneDark);
    kit.beam(p, q(-4.6, y - 7.2, s * 3.2), q(4.6, y - 7.2, s * 3.2), .58, WOOD);
  }
  /* The channel goes down from the wheel to the cistern: of wood as far as the first arch, and from there on their back. */
  const from = at(CHANNEL.at(-2)), to = at(CHANNEL.at(-1)), high = CHANNEL.at(-2)[2] - LEVEL, chute = sections(CHANNEL);
  kit.viaduct(p, from, to, { deck: LEVEL - .8, spans: SPANS, wide: 2.2, pier: 2.4, rise: high });
  for (let i = 1; i < chute.length; i++) {
    const v = (j, w, rise) => { const [a, h, b] = chute[j].at(w, rise); return [x + a, h, z + b]; };
    p.quad(v(i - 1, -1.1, .42), v(i - 1, 1.1, .42), v(i, 1.1, .42), v(i, -1.1, .42), K.stream);
    if (i === chute.length - 1) break;
    p.quad(v(i - 1, 1.35, -.6), v(i - 1, -1.35, -.6), v(i, -1.35, -.6), v(i, 1.35, -.6), WOOD);
    for (const w of [-1.35, 1.35]) { const [a, b] = w < 0 ? [i, i - 1] : [i - 1, i]; p.quad(v(a, w, -.6), v(b, w, -.6), v(b, w, .5), v(a, w, .5), WOOD); }
    if (i === 1) p.quad(v(0, -1.35, -.6), v(0, 1.35, -.6), v(0, 1.35, .5), v(0, -1.35, .5), WOOD);
  }
  kit.beam(p, q(2, 0, -4.4), q(2, flume(2) - .3, -4.4), .7, WOOD); kit.beam(p, q(-1.6, 0, -4.4), q(-1.6, flume(-1.6) - .6, -4.4), .6, WOOD);
  /* The landing turns across the wheel. The steps start at the foot of the path. */
  const plank = (a, b, v, w, low = 2.6) => p.quad(q(a, low, w), q(b, low, w), q(b, 2.6, v), q(a, 2.6, v), RIM);
  plank(-8.05, -4.95, 14.4, 19, 1.15); plank(-8.05, -4.95, 4, 14.4); plank(-11.5, -3.4, 1.2, 4);
  p.quad(q(-11.5, 2.19, 4), q(-3.4, 2.19, 4), q(-3.4, 2.6, 4), q(-11.5, 2.6, 4), WOOD);
  for (const u of [-8, -5]) p.quad(q(u - .2, .5, 4), q(u + .2, .5, 4), q(u + .2, 2.19, 4), q(u - .2, 2.19, 4), WOOD);
  kit.house(p, ...at(HUT), { w: 9, d: 7, h: 5, y: 1.15, face: 180, walls: K.lime, top: K.tile[1], lit: 2, seed: 3 });
  /* A pointed crown and its trunk. At the station a whole poplar fits into ten pixels. */
  for (const row of [POPLARS, TREES]) for (const [i, [a, b]] of row.entries()) {
    const pop = row === POPLARS, sides = pop ? 4 : 3, base = ground(x + a, z + b) - .4;
    const h = pop ? 11.2 * (.82 + .11 * (i % 3)) : 5.4, w = pop ? 1.23 : 2.4;
    const c = (j, v, r) => [x + a + Math.cos(j * TAU / sides) * r, base + v, z + b + Math.sin(j * TAU / sides) * r];
    for (let j = 0; j < sides; j++) {
      const t = c(j, h * .55, w), u = c(j + 1, h * .55, w);
      p.tri(t, c(0, h, 0), u, K.wood[1]).tri(t, u, c(0, .4, 0), K.wood[2]);
    }
  }
  const way = sections(WAY);
  for (let i = 1; i < way.length; i++) {
    const edge = (j, w) => { const [a, , b] = way[j].at(w); return [j ? x + a : 38.4, j < 2 ? 1.04 : 1.45, z + b]; };
    p.quad(edge(i - 1, 1.5), edge(i, 1.5), edge(i, -1.5), edge(i - 1, -1.5), i === 4 ? WOOD : '#dbae72');
  }
  /* The far bank of the ditch meets the stubble. The real orchard replaces both this ground
     and the wheat when the path comes near. Leave the path open and the heads two centimetres below the overlapping field of the plain. */
  p.quad([38.4, 1, -178], [38.4, 1, -54], [90, 1, -54], [90, 1, -178], '#ceae68', { grain: 5 });
  for (const s of [-1, 1]) {
    const rim = s < 0 ? -146 : -54, end = z + way[0].at(s * 1.85)[2], back = z + way[2].at(s * 1.85)[2];
    const [a, b, c, d] = s < 0 ? [rim, end, back, rim] : [end, rim, rim, back];
    p.quad([38.4, 1, a], [38.4, 1, b], [38.4, 1.78, b], [38.4, 1.78, a], '#ce9239', { grain: 3 });
    p.quad([38.4, 1.78, a], [38.4, 1.78, b], [77, 1.78, c], [77, 1.78, d], '#dbac47', { grain: 8 });
  }
  /* From the high roofs one sees the hedges at both edges of the orchard,
     and the stone sides of the run down from the pool. */
  for (const v of [-48, 52]) kit.hedge(p, [[x - 87.6, z + v], [x + 114, z + v]], { step: 17, wide: 1.8, h: 1.8, tint: '#718637' });
  const slide = sections(SLIDE);
  for (let i = 1; i < slide.length; i++) {
    const v = (j, w, rise = .22) => { const [a, h, b] = slide[j].at(w, rise); return [x + a, h, z + b]; };
    p.quad(v(i - 1, -1.4), v(i - 1, 1.4), v(i, 1.4), v(i, -1.4), K.stream);
    for (const w of [-1.4, 1.4]) {
      const a = w < 0 ? i : i - 1, b = w < 0 ? i - 1 : i;   /* seen from outside */
      p.quad(v(a, w, -.64), v(b, w, -.64), v(b, w, .5), v(a, w, .5), K.lime);
    }
  }
  p.of('');
  /* The woods lie in the two gullies of the near side and leave the summit and the back between them bare. */
  const pine = slope([320, -235], Math.PI / 4);
  /* Under them it is dark, and that dark reaches a little further than they do: so a wood grows on its hill and does not hang before it. */
  for (const [l, seed] of [[[[46, -52], [60, -34], [84, -30], [106, -38], [134, -28], [152, -46], [130, -74], [94, -84], [62, -74]], 6], [[[52, 34], [74, 28], [98, 36], [118, 30], [124, 48], [96, 66], [64, 60]], 9]]) { const poly = l.map(pine); kit.drape(p, poly, '#76823f', { grain: 0 }); const [mx, mz] = [0, 1].map(i => poly.reduce((s, q) => s + q[i], 0) / poly.length); firs(kit, p, poly.map(([x, z]) => [mx + (x - mx) * .93, mz + (z - mz) * .93]), { seed, step: 8.4 }); }
  /* Between the two woods somebody has cleared the slope: walls of dry stone with olives, the road of the woodcutter up to his hut, what he has felled. */
  { const plot = [[60, -20], [92, -18], [126, -12], [128, 18], [100, 22], [66, 16]].map(pine); kit.terraces(p, plot, { every: 7, h: 1.5 }); kit.rows(p, plot, { dir: 45, gap: 11, every: 10, h: 5, wide: 5.6, tint: K.olive, seed: 7 }); }
  kit.road(p, [[262, -60], [266, -102], [264, -138], [242, -168], [206, -176], [232, -184], [252, -190]], { wide: 3.6 });
  for (const [a, b, w] of [[244, -178, .4], [240, -170, .5]]) p.add([{ s: kit.box(-3.4, 3.4, 0, .9, -1.5, 1.5, 'y'), tint: '#a9764c' }, { s: kit.box(-3.4, 3.4, .9, 1.8, -.8, .8, 'y'), tint: '#b98457' }], a, ground(a, b) - .3, b, w);
  /* The hill of the pass: a field of wheat with a wall round it, a fold for the goats. */
  { const wheat = [[222, -34], [252, -30], [262, -50], [234, -56]]; kit.drape(p, wheat, '#d2b45c'); kit.hedge(p, [...wheat, wheat[0]], { h: 1.3, wide: 1.4, tint: K.wall, seed: 4 }); const fold = [[184, -52], [196, -48], [198, -38], [188, -34], [180, -42]]; kit.drape(p, fold, '#b5a468'); kit.hedge(p, [...fold, fold[0]], { h: 1.5, wide: 1.3, tint: K.wall, seed: 6 }); }
  for (const [a, b] of [[186, -44], [190, -40], [192, -46], [176, -36]]) p.folk(a, b, { act: 'goat', yaw: a * 31 % 360, long: 4, coat: a % 4 ? '#8b6a52' : '#f6ead8', head: '#4d4656', size: 1.35 }); p.folk(180, -32, { act: 'stand', yaw: 70, size: 1.45, hat: true });
  kit.house(p, 256, -196, { w: 8, d: 6, h: 4, face: 300, lit: 1, seed: 2, walls: K.stone }); p.smoke(258, ground(256, -196) + 6.6, -196, { size: .8 });

  /* ---------- East: wine ---------- */
  p.part('near east');
  /* Three vineyards on red soil, each with a wall round it. The rows go round the hill, as the slope goes there. dir: that way */
  for (const [poly, dir, seed] of [[[[204, 2], [242, -10], [264, 20], [226, 40]], 127, 1], [[[236, 48], [270, 32], [296, 70], [262, 88]], 19, 2], [[[206, 80], [230, 66], [252, 100], [222, 112]], 34, 3]]) { kit.drape(p, poly, SOIL); kit.rows(p, poly, { dir, gap: 6, h: 2.1, wide: 3, seed, tint: '#7f9442' }); kit.hedge(p, [...poly, poly[0]], { h: 1.4, wide: 1.6, tint: K.wall, seed }); }
  kit.farm(p, 196, 60, { face: 290, seed: 7 }); { const a = 290 / 57.2958, f = [Math.sin(a), Math.cos(a)], b = [196 - f[1] * 12 + f[0] * 4.02, 60 + f[0] * 12 + f[1] * 4.02]; kit.pane(p, b[0], ground(196 - f[1] * 12 - f[0] * 2, 60 + f[0] * 12 - f[1] * 2), b[1], 290, 3, 3.2, false); }   /* and the door of its barn */
  firs(kit, p, [[262, 106], [286, 92], [308, 112], [300, 140], [270, 142], [252, 124]], { seed: 5, h: 10, tints: K.wood });
  kit.road(p, [[100, -44], [126, -38], [160, -27], [183, -21], [205, -18], [218, -44], [236, -60], [262, -60], [300, -72], [360, -84], [440, -70]], { wide: 4.5 });
  kit.road(p, [[126, -38], [144, -18], [158, 20], [178, 46], [184, 62], [170, 88]], { wide: 4, layer: 3 });
  folk.east(kit, p);

  /* The foot of that hill, on the side of the chapel: an olive grove on walls of dry stone, a meadow that was mown, and a flock on its way home. */
  { const grove = [[150, -12], [178, -10], [196, 4], [192, 30], [172, 30], [156, 14]]; kit.drape(p, grove, '#b2a255'); kit.terraces(p, grove, { every: 4.5, h: 1.3 }); kit.rows(p, grove, { dir: 90, gap: 9.5, every: 9, h: 4.6, wide: 5.4, tint: K.olive, seed: 12 });
    const mown = [[128, 8], [146, 4], [160, 30], [168, 52], [148, 62], [134, 44]]; kit.drape(p, mown, '#c6bd66'); kit.hedge(p, [[128, 8], [146, 4], [160, 30], [168, 52], [148, 62]], { h: 1.6, wide: 2, tint: K.hedge, seed: 5 });
    for (const [a, b] of [[140, 20], [150, 34], [144, 46]]) { const y = ground(a, b) - .2, ring = (r, h) => [0, 1, 2, 3, 4, 5].map(i => [a + Math.sin(i / 6 * TAU) * r, y + h, b + Math.cos(i / 6 * TAU) * r]), A = ring(1.9, 0), B = ring(2.1, 1.5); A.forEach((q, i) => { const j = (i + 1) % 6; p.quad(q, A[j], B[j], B[i], '#d9b45c').tri(B[i], B[j], [a, y + 3.6, b], '#e3c06a'); }); }   /* ricks */
    for (const [a, b] of [[168, 40], [170.6, 43], [166, 44.6], [172, 47]]) p.folk(a, b, { act: 'goat', yaw: 40, long: 9, coat: '#f6ead8', head: '#5b3f3a', size: 1.35, step: a * .02 }); p.folk(163, 38, { act: 'walk', yaw: 40, long: 11, size: 1.4, hat: true }); }

  /* ---------- South-east: gardens ---------- */
  p.part('near south');
  kit.road(p, [[184, 62], [170, 88], [130, 122], [86, 134]], { wide: 4 });   /* the end of the road from the vineyards. Here, for in the east it would reach round the lens of whoever looks to the west */
  p.smoke(17.6, 9.9, 17.2, { size: .5 });   /* the stove of the café in the village */
  kit.fields(p, [[66, 53], [130, 53], [144, 92], [86, 100]], { cols: 4, rows: 2, seed: 6, tints: LUSH, h: 1.6 });
  { const bed = [[37, 55], [54, 54], [52, 67], [40, 71]]; kit.drape(p, bed, SOIL); kit.rows(p, bed, { dir: 96, gap: 3.4, h: 1, wide: 1.6, tint: '#8ba04a', seed: 8 }); }   /* cabbages, behind the beach */
  for (let i = 0; i < 9; i++) kit.clump(p, 92 + (i % 5) * 9.5 + i, i < 5 ? 62 : 74, { n: 1, r: 2.7, h: 5, seed: i + 3 });
  for (let i = 0; i < 9; i++) { const d = kit.dice(i + 5), a = 188 + d() * 20, b = 90 + d() * 24, t = d() * TAU; p.add([{ s: kit.box(-.6, .6, .5, 1.6, -1, 1), tint: '#f6ead8' }, { s: kit.box(-.3, .3, 1.2, 1.9, 1, 1.6, 'zy'), tint: WOOD }], a, ground(a, b), b, t); }   /* sheep */
  folk.south(kit, p);
}

/** A boat of nine metres, its bow to +z: hull, cabin, mast with the sail rolled up, and the lantern that they light when they wait. */
function boat(kit, p, x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw), q = (a, h, b) => [x + a * c + b * s, h, z - a * s + b * c], line = [[0, 5], [1.5, 2.6], [1.7, -1], [1.3, -4]], up = b => 1.5 + Math.max(0, b) * .16, plain = { light: false };   /* the light of the evening does not turn with them: far off they are white, whichever way they lie */
  for (const [low, high, tint, k, l] of [[-.4, .8, '#2f5fa5', .8, 1], [.8, 1, '#fff3e4', 1, 1.04]]) for (let i = 0; i < 3; i++) for (const m of [1, -1]) { const [a, b] = line[i], [d, e] = line[i + 1], h = v => high === 1 ? up(v) : high, f = [q(m * a * k, low, b * k), q(m * d * k, low, e), q(m * d * l, h(e), e * l), q(m * a * l, h(b), b * l)]; p.quad(...(m > 0 ? f : f.reverse()), tint, plain); }
  p.quad(q(1.35, up(-4), -4.1), q(-1.35, up(-4), -4.1), q(-1.1, -.4, -4), q(1.1, -.4, -4), '#ecd9cf', plain);
  p.tri(q(0, 1.7, 4.8), q(1.6, 1.4, 2.5), q(-1.6, 1.4, 2.5), '#d8b48c').quad(q(1.6, 1.4, 2.5), q(1.3, 1.4, -4), q(-1.3, 1.4, -4), q(-1.6, 1.4, 2.5), '#d8b48c');
  { const wall = [[-.95, -1.2], [.95, -1.2], [.95, -3.4], [-.95, -3.4]], roof = [[-1.15, -1], [1.15, -1], [1.15, -3.6], [-1.15, -3.6]]; for (const [ring, low, high, tints] of [[wall, 1.2, 3.2, ['#fff3e4', '#ecd9cf']], [roof, 3.2, 3.6, ['#2f5fa5', '#28508c']]]) ring.forEach(([a, b], i) => { const [d, e] = ring[(i + 1) % 4]; p.quad(q(a, low, b), q(d, low, e), q(d, high, e), q(a, high, b), tints[i % 2], plain); }); p.quad(...roof.map(([a, b]) => q(a, 3.6, b)), '#3a6cb4', plain); }
  kit.beam(p, q(0, 1, .6), q(0, 8, .6), .14, WOOD); kit.beam(p, q(0, 3.6, .4), q(0, 4.2, -3.6), .34, '#f1dcc0');
  { const [a, , b] = q(0, 0, .6), f = yaw * 180 / Math.PI; for (const k of [0, 90, 180, 270]) kit.pane(p, a + Math.sin((f + k) / 57.3) * .5, 6.6, b + Math.cos((f + k) / 57.3) * .5, f + k, 1, 1.2, true); }
}
/** Birds as two wings each: list of [x, y, z, yaw, how high the wings are]. */
const bird = (p, x, y, z, yaw, lift, span, tint) => { const c = Math.cos(yaw), s = Math.sin(yaw), q = (a, h, b) => [x + a * c + b * s, y + h, z - a * s + b * c]; for (const m of [1, -1]) { const t = [q(0, 0, span * .3), q(m * span / 2, lift * span * .5, -span * .06), q(0, 0, -span * .2)]; p.tri(...t, tint, { light: false }).tri(...t.reverse(), tint, { light: false }); } };

export function live(kit, { self, mesh, tick }) {
  const { x, y, z, r } = WHEEL, put = (m, a, b, c, yaw = 0) => { m.position.set(a, b, c); m.rotation.y = yaw; m.updateMatrix(); };
  const wheel = self !== 'wheel' && mesh('wheel', p => {
    const c = (a, d, o) => [Math.cos(a) * d, Math.sin(a) * d, o], n = WHEEL.count, w = 1.3;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU - Math.PI / 2, b = (i + 1) / n * TAU - Math.PI / 2;
      for (const o of [-w, w]) p.quad(c(a, r * .92, o), c(a, r, o), c(b, r, o), c(b, r * .92, o), RIM)
        .quad(c(a, r * .7, o), c(a, r * .76, o), c(b, r * .76, o), c(b, r * .7, o), WOOD);
      /* At this distance the two spokes at one pin are a single stroke. */
      const v = (d, t, z = 0) => [Math.cos(a) * d + Math.sin(a) * t, Math.sin(a) * d - Math.cos(a) * t, z];
      p.quad(v(.3, .31), v(r * .93, .31), v(r * .93, -.31), v(.3, -.31), WOOD);
      const pan = (t, o) => v(WHEEL.radius, t, o);
      p.quad(pan(-1.5, -w), pan(1.5, -w), pan(1.5, w), pan(-1.5, w), RIM)
        .quad(pan(-1.5, w), pan(1.5, w), pan(1.5, -w), pan(-1.5, -w), WOOD);
    }
    p.add([{ s: kit.box(-.8, .8, -.8, .8, -2.6, 2.6), tint: WOOD }]);
  }, 'wheel');
  if (wheel) {
    /* One can see the back of the wheel through the telescope up in town. */
    if (self === 'town') { const shared = wheel.material; wheel.material = shared.clone(); wheel.material.uniforms = shared.uniforms; wheel.material.side = THREE.DoubleSide; }
    wheel.rotation.order = 'YXZ'; put(wheel, x, y, z, yaw);
  }

  const fleet = WAIT.map(() => mesh('boat', p => boat(kit, p, 0, 0, 0)));   /* one shape, four times: only while they are under way */
  const lie = [WAIT, HOME].map((l, i) => mesh(i ? 'boats home' : 'boats out', p => l.forEach(q => boat(kit, p, ...q))));   /* as long as they lie still all four are one thing to draw */
  /** k: 0 it waits, 1 it is at home. It turns into its course, sails, and turns as the others lie there. */
  const sail = (i, k) => { const [a, b, u] = WAIT[i], [c, d, w] = HOME[i], t = soft(k), way = Math.atan2(c - a, d - b), near = (from, to, q) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * q; put(fleet[i], lerp(a, c, t), 0, lerp(b, d, t), k < .5 ? near(u, way, soft(k * 7)) : near(way, w, soft((k - .86) * 7))); };
  const frames = (name, fill) => { const l = [.5, .1, -.35].map((lift, i) => mesh(`${name} ${i}`, p => fill(p, lift))); l.slice(1).forEach(m => m.removeFromParent()); return { m: l[0], shapes: l.map(m => m.geometry) }; };
  const INK = '#4a3a55', die = kit.dice(12), some = Array.from({ length: 7 }, (_, i) => [Math.cos(i / 7 * TAU + die()) * (16 + die() * 16), die() * 16 - 8, Math.sin(i / 7 * TAU) * (16 + die() * 16)]);
  const flock = frames('flock', (p, lift) => some.forEach(([a, h, b], i) => bird(p, a, h, b, Math.atan2(-b, a) + Math.PI, i % 3 ? lift : .15, 2.8, INK)));
  const storks = frames('storks', (p, lift) => Array.from({ length: 9 }, (_, i) => bird(p, Math.ceil(i / 2) * (i % 2 ? 5 : -5), (i % 4) * .5, -Math.ceil(i / 2) * 4.4, 0, i % 4 === 1 ? .2 : lift, 4.4, INK)));
  const beat = [0, 1, 2, 1], show = (o, yes) => { if (o.userData.chunk) o.userData.chunk.on = yes; };
  let last = null, home = null;
  tick((time, lit) => {
    const dt = last === null ? 0 : Math.max(0, Math.min(.2, time - last));
    if (wheel && lit.tolls) { wheel.rotation.z = -TAU - phase(); wheel.updateMatrix(); }
    /* Who comes into a region when they have already gone home finds them there. */
    { const was = home; home = !lit.lighthouse ? 0 : last === null ? 1 : Math.min(1, home + dt / 45); if (home !== was) { fleet.forEach((m, i) => { sail(i, clamp(home * 1.24 - i * .08)); show(m, home > 0 && home < 1); }); show(lie[0], !home); show(lie[1], home === 1); } }
    last = time;
    const n = Math.floor(time * 6);
    { const a = time * .11; flock.m.geometry = flock.shapes[n % 22 < 12 ? beat[n % 4] : 1]; put(flock.m, 176, 66 + Math.sin(time * .2) * 5, -118, -a); show(flock.m, !lit.sun); }
    { const a = time * .024 + 2.2, R = 330; storks.m.geometry = storks.shapes[n % 34 < 20 ? beat[(n >> 1) % 4] : 1]; put(storks.m, -40 + Math.sin(a) * R, 116, 40 + Math.cos(a) * R, a + Math.PI / 2); show(storks.m, !lit.sun); }
  });
}
