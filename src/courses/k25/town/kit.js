/* A little mason's kit. House fronts are made in their own metres. The same transform takes both the pieces and what one can bump into
   to the street, even along the bends. The sink is the plain's createStill, so there is one mesh per material, including the ink.
   The town is built in the hand of the Κάμπος (plain/look.js, plain/built.js): its colours are the plain's, a picture that repeats covers WALL metres as there,
   whatever is a thing of its own has the black line, and what lies flat and is large is told to `floors`, where the shadows are laid (sun.js). */
import * as THREE from 'three';
import { block, loft, pose, shape } from '../../../engine/shapes.js';
import { poly } from '../../../engine/physics.js';
import { soft } from '../../../engine/samples.js';
import { C } from '../plain/look.js';

/* One strong colour, the red of bricks, tiles and awnings. Doors and shutters are the plain's blue, posts and shop fronts its green, clockwork its brass. */
export const INK = C.ink, OAK = C.wood, GOLD = C.brass, MILK = C.cream, BLUE = C.blue, RED = C.red, GREEN = C.green, STONE = C.stone, PALE = '#f6ead8', IRON = C.iron;
/** Metres of one picture that repeats: bricks of 40 cm, courses of stone of 40 cm, boards of 20 cm. SETTS: of the paving, stones of 45 cm. */
export const WALL = 1.6, SETTS = 1.8;
const TAU = Math.PI * 2;
/* How far the black line of a small thing goes: a post, a beam, what stands in a shop (still.add of built.js). From the square one looks over the roofs at half the town,
   and at all that the houses hide but the sieve cannot know is hidden: so a small thing has its line only for whoever stands before it. */
export const CLOSE = 16;
export const quad = (a, b, c, d, [u, v, r, t] = [0, 0, 1, 1]) => shape(tri => {
  tri([...a, u, v], [...b, r, v], [...c, r, t]); tri([...a, u, v], [...c, r, t], [...d, u, t]);
}, { flat: true });
export const face = (x, y, z, w, h, uv) => quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], uv);
/** The same wearing a picture that repeats, WALL metres of it. */
export const wall = (x, y, z, w, h) => face(x, y, z, w, h, [(x - w / 2) / WALL, y / WALL, (x + w / 2) / WALL, (y + h) / WALL]);
export const paving = (a, b, c, d, y, size = SETTS) => quad([a, y, d], [b, y, d], [b, y, c], [a, y, c], [a / size, -d / size, b / size, -c / size]);
/** A flat piece of a wall that stands upright, with corners at any heights: the cheek of a stair, a wall that climbs. Its picture lies level, WALL metres of it, however the piece is cut:
    laid on by its corners alone the courses of a stair's cheek ran askew. */
export const upright = pts => shape(tri => {
  const [x0, , z0] = pts[0], far = pts.reduce((b, p) => Math.hypot(p[0] - x0, p[2] - z0) > Math.hypot(b[0] - x0, b[2] - z0) ? p : b), l = Math.hypot(far[0] - x0, far[2] - z0) || 1;
  const P = p => [...p, ((p[0] - x0) * (far[0] - x0) + (p[2] - z0) * (far[2] - z0)) / l / WALL, p[1] / WALL];
  for (let i = 1; i + 1 < pts.length; i++) tri(P(pts[0]), P(pts[i]), P(pts[i + 1]));
}, { flat: true });
/** The black line round a house with a roof of two slopes whose ridge runs along x: its walls and its two gables as one thing. A box up to the eaves alone drew its upper edge
    as a broken line across each gable. eave, top: where the wall ends under the roof, at its long sides and under the ridge. */
export const gabled = (x0, x1, z0, z1, y, eave, top) => shape(tri => {
  const m = (z0 + z1) / 2, ring = x => [[x, y, z1], [x, eave, z1], [x, top, m], [x, eave, z0], [x, y, z0]].map(p => [...p, 0, 0]), L = ring(x0), R = ring(x1);
  for (let i = 1; i < 4; i++) { tri(L[0], L[i], L[i + 1]); tri(R[0], R[i + 1], R[i]); }
  for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; tri(L[i], R[i], R[j]); tri(L[i], R[j], L[j]); }
}, { flat: true });
/** Something round that lies flat and looks up, with n corners: the water of a basin, the boards of a platform, the earth round a tree. Its picture covers `size` metres and lies straight. */
export const disc = (x, y, z, r, n, size = WALL) => shape(tri => {
  const p = i => { const a = i / n * TAU, u = x + Math.sin(a) * r, v = z + Math.cos(a) * r; return [u, y, v, u / size, -v / size]; };
  for (let i = 0; i < n; i++) tri([x, y, z, x / size, -z / size], p(i), p(i + 1));
}, { flat: true });
const shear = k => new THREE.Matrix4().makeShear(0, k, 0, 0, 0, 0);
/* What lies flat, is of one of these and at least a stride wide gets the shadow of whatever stands west of it. Tiles do not: nothing is higher than a roof. */
const GROUND = new Set(['pave', 'flag', 'grass', 'road', 'field', 'stubble', 'dust', 'gravel', 'stone', 'plank']), WIDE = .9, AREA = 2;
/** The flat faces of a shape that are large enough to be a floor, each as its corners in the world: two triangles that are one rectangle are one. */
function flats(s, at) {
  const v = new THREE.Vector3(), out = [], p = i => v.fromArray(s.pos, i).applyMatrix4(at).toArray(), same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-4;
  for (let i = 0; i < s.pos.length; i += 9) {
    const a = p(i), b = p(i + 3), c = p(i + 6), n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
    if (n[1] < .6 * Math.hypot(...n)) continue;
    let q = [a, b, c];
    if (i + 9 < s.pos.length) { const d = p(i + 9), e = p(i + 12), f = p(i + 15); if (same(a, d) && same(c, e) && Math.abs((f[0] - a[0]) * n[0] + (f[1] - a[1]) * n[1] + (f[2] - a[2]) * n[2]) < 1e-3 * Math.hypot(...n)) { q = [a, b, c, f]; i += 9; } }
    const xs = q.map(k => k[0]), zs = q.map(k => k[2]), w = Math.max(...xs) - Math.min(...xs), d = Math.max(...zs) - Math.min(...zs);
    if (Math.min(w, d) >= WIDE && n[1] / 2 * (q.length - 2) >= AREA) out.push(q);
  }
  return out;
}
/** share: what all of them have in common. n: triangles so far. floors: [[x, y, z]…] of every floor. B: the plain's builder, for its roofs (built.js). */
export function tools(b, mat, solids, at = pose(), far = 0, share = { n: 0 }, uv = {}) {
  const put = (s, tint = '#ffffff', m = 'plain', line = false, reach = far, lit = true, floor = true, whole = 0) => {
    b.add(s, mat[m], { tint, at, line, lit, whole }); share.n += s.pos.length / 9 * ((m === 'none' ? 0 : 1) + (line ? 1 : 0));
    if (floor && share.floors && GROUND.has(m)) share.floors.push(...flats(s, at));
  };
  const rect = (x, y, z, w, h, d, tint, m, line, reach, skip = '', size = WALL, floor = true) => put(block(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, { size, skip }), tint, m, line, reach, true, floor);
  /** Only its black line: the edge of something that is painted piece by piece. */
  const hull = (x, y, z, w, h, d, skip = '') => put(block(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, { size: 0, skip }), '#ffffff', 'none', true);
  /* m: of what it is, if not of plain colour. Its picture then goes round it in whole pictures and up it in metres, and on its two ends it is wedges, as the stones on the rim of a well are. */
  const round = (x, y, z, rings, n, tint, line, reach, m = 'plain') => {
    const s = loft(rings.map(([h, r, d = r]) => [h + y, r, d, x, z]), n, true);
    if (m !== 'plain') { const turns = Math.max(1, Math.round(TAU * Math.max(...rings.map(q => q[1])) / WALL)), len = rings.reduce((l, q, i) => i ? l + Math.hypot(q[0] - rings[i - 1][0], q[1] - rings[i - 1][1]) : 0, 0) / WALL; s.uv = s.uv.map((v, i) => i % 2 ? v * len : v * turns); }
    put(s, tint, m, line, reach, true, false);
  };
  const xyz = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(at).toArray();
  const solid = (x, y, z, w, h, d, more) => {
    const points = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => { const [a, , c] = xyz(x + i * w / 2, y, z + j * d / 2); return [a, c]; });
    const low = xyz(x, y, z)[1]; solids.push(poly(points, low, low + h, more));
  };
  const move = (m, r = far) => tools(b, mat, solids, at.clone().multiply(m), r, share, uv);
  const turn = (x, y, z, yaw = 0, r = far) => move(pose(x, y, z, yaw), r);
  const street = ({ x, z, k }) => move(pose(x, 0, z).multiply(shear(k)));
  /* ends: false where its two ends are inside something, and nobody sees them. */
  const beam = (a, c, size, tint, m, reach, line = false, ends = true) => {
    const d = new THREE.Vector3(...c).sub(new THREE.Vector3(...a)), mid = a.map((v, i) => (v + c[i]) / 2), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    move(new THREE.Matrix4().makeRotationFromQuaternion(q).setPosition(...mid)).rect(0, -d.length() / 2, 0, size, d.length(), size, tint, m, line, reach, ends ? '' : 'yY');
  };
  /* Things of the farm come with their own black line, and are never a floor. */
  const parts = (items, r = far) => { for (const p of items) put(p.s, p.tint, p.m, p.line, p.fine ? p.fine === true ? 18 : p.fine : r, p.lit, false); };
  /** A picture of a sheet. m 'sheet': of the plain's own (uv.farm), otherwise of the town's. */
  const skin = (name, m) => (m === 'sheet' && uv.farm || uv)[name];
  const pic = (name, x, y, z, w, h, tint, reach = far, m = 'ink', lit = true) => put(face(x, y, z, w, h, skin(name, m)), tint, m, false, reach, lit);
  /** The two sinks the plain's builder asks for, in these metres. */
  const sink = { add(s, material, o = {}) { b.add(s, material, { ...o, at }); share.n += s.pos.length / 9 * ((material.visible === false ? 0 : 1) + (o.line ? 1 : 0)); return sink; } }, K = { far: sink, near: sink };
  return { put, parts, pic, skin, uv, solid, xyz, rect, hull, round, beam, move, turn, street, K, B: share.B, stats: share };
}

/** A straight flight, going north. The undersides of a free stair are real too. The first six feet headroom let one pass underneath.
    Steps of cut stone, or of boards. edge: it stands free, so its black line goes round all of it as one thing, and its cheeks have an inner side. Not where it leans on a wall:
    two surfaces in one place flicker. The shadow lies on the edges of its treads as on a floor.
    cope: -1 or 1, the cheek that stands free of a stair on the end of a house: a course of pale stone lies along it, so that from the side it is the wall of a stair and not a wedge
    of stone leaning on the house. landing: so many metres of landing follow at its top, and one black line goes round the stair and that together. */
export function flight(t, width, length, height, { open = false, wood = false, inset = 0, n = Math.ceil(height / .2), edge = false, cope = 0, landing = 0 } = {}) {
  const w = width / 2, step = length / n, dh = height / n, tint = wood ? '#e9b47e' : '#f3e6d4', m = wood ? 'plank' : 'stone', under = open ? height - .48 : 0;
  /* From the bridge the sky showed through the upper flight. Its risers and treads belong to the same stair as the sides. */
  const whole = open && !soft.on ? length : 0;
  for (let i = 0; i < n; i++) {
    const z = -i * step, y = (i + 1) * dh, bottom = open ? Math.max(0, y - .38) : 0;
    t.solid(0, bottom, z - step / 2, width, y - bottom, step, { surface: wood ? 'wood' : 'stone' });
    /* Only the exposed part of the last tread. Its solid can run into the landing. */
    t.put(paving(-w, w, z - step + (i === n - 1 ? inset : 0), z, y, WALL), tint, m, false, 0, true, false, whole);
    t.put(face(0, i * dh, z, width, dh, [0, 0, width / WALL, .25]), wood ? OAK : '#cdb9a2', m, false, 0, true, false, whole);   /* a whole course of the picture on every riser: its joint is the edge of the step */
  }
  /* The stringers close the saw teeth. */
  const side = s => { const x = s * w; return [[x, 0, 0], [x, under, -length], [x, height + dh, -length], [x, dh, 0]]; };
  for (const s of [-1, 1]) {
    const [a, b, c, d] = side(s);
    const cheek = q => open ? quad(...q, [0, 0, length / WALL, .25]) : upright(q);   /* a board along the stair, or courses of stone that lie level */
    t.put(cheek(s > 0 ? [a, b, c, d] : [b, a, d, c]), wood ? OAK : STONE, m);
    /* Where it has its edge, the cheek has its inner side too: whoever stands on the steps sees stone over the far ends of the treads, and not the black of the edge. */
    if (edge) t.put(cheek(s > 0 ? [b, a, d, c] : [a, b, c, d]), wood ? OAK : STONE, m);
  }
  if (open) t.put(quad([-w, 0, 0], [-w, under, -length], [w, under, -length], [w, 0, 0], [0, 0, width / WALL, length / WALL]), wood ? '#8a5a3a' : '#b9a48e', m);
  if (cope) {
    /* Its outer side, its top a hand and a half wide, the side that looks at the steps, and its two ends: each turned so that it looks where it should. */
    /* It begins a finger before the first riser: its end and that riser are not in one plane. */
    const x = cope * w, l = Math.hypot(length, height) / WALL, LEAD = .02, P = (out, up, end) => [x + cope * out, (end ? height + dh : dh - LEAD * height / length) + up, end ? -length : LEAD];
    const looks = (q, n) => { const [a, b, c] = q, e = b.map((v, i) => v - a[i]), f = c.map((v, i) => v - a[i]), k = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2]; return k >= 0 ? q : [q[1], q[0], q[3], q[2]]; };
    /* Keep the lip within one step even where it meets the landing. */
    const O = .06, I = -.16, LOW = -.14, TOP = .003;   /* so far out of the cheek and in over the treads, so far under the line of their edges and over it */
    for (const [q, n, uv] of [[[P(O, LOW, 0), P(O, LOW, 1), P(O, TOP, 1), P(O, TOP, 0)], [cope, 0, 0], [0, 0, l, .15]], [[P(O, TOP, 0), P(O, TOP, 1), P(I, TOP, 1), P(I, TOP, 0)], [0, 1, 0], [0, .1, l, .24]],
      [[P(I, TOP, 0), P(I, TOP, 1), P(I, 0, 1), P(I, 0, 0)], [-cope, 0, 0], [0, 0, l, .06]], [[P(O, LOW, 0), P(I, LOW, 0), P(I, TOP, 0), P(O, TOP, 0)], [0, 0, 1], [0, 0, .14, .15]],
      [[P(O, LOW, 1), P(I, LOW, 1), P(I, TOP, 1), P(O, TOP, 1)], [0, 0, -1], [0, 0, .14, .15]], [[P(O, LOW, 0), P(O, LOW, 1), P(0, LOW, 1), P(0, LOW, 0)], [0, -1, 0], [0, 0, l, .04]]]) t.put(quad(...looks(q, n), uv), PALE, 'stone', false, 0, true, false);
  }
  /* All of it as one wedge, for its edge: from the first riser up along the edges of the treads to the last of them, level along that (and along its landing), and down its back.
     On the side where it leans on a house it has none: there one looked over the treads at the inside of that line, as black teeth all the way up the wall. */
  const last = step - length, back = -length - landing, P = (x, y, z) => [x, y, z, 0, 0], ring = x => [P(x, 0, 0), P(x, dh, 0), P(x, height, last), P(x, height, back), P(x, landing ? 0 : under, back)], L = ring(-w), R = ring(w);
  if (edge || landing) t.put(shape(tri => {
    for (let i = 1; i < 4; i++) { if (cope <= 0) tri(L[0], L[i], L[i + 1]); if (cope >= 0) tri(R[0], R[i + 1], R[i]); }
    for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; tri(L[i], R[i], R[j]); tri(L[i], R[j], L[j]); }
  }, { flat: true }), '#ffffff', 'none', edge ? 54 : 40);
  t.stats.floors?.push([L[1], R[1], R[2], L[2]].map(p => t.xyz(...p)), [L[2], R[2], [w, height, -length], [-w, height, -length]].map(p => t.xyz(...p)));
}
