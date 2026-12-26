/* The south of the far country, to the left of whoever wakes up: docs/country.md says what stands there, kit.js how it is built.
   From the west to the east: the wood of the charcoal burners, the shipyard with its crane, Antipera, the high bridge with the red train, the fields,
   Aï-Lias with the cable car. Each p.part() is a slice as seen from the hill, for what is not in the picture is not drawn, and the box round it decides:
   nothing of `near` and `back` lies left of yaw 315, so that the dearest view, to the west, goes without them.
   What moves asks lit(): the train crosses with `train`, the cabins and the crane go on with `cable`. Till then all of it hangs where it was at 7:12.
   For the tests: ROPE(kit), on(rope, t), cabinsAt(s), RAILS, trainAt(s), outside(t), CRANE, craneAt(s), faces(a, b, c), and `size` of every part through build(). */
import { placed, pose } from '../../../../engine/shapes.js';
import { river } from './ground.js';
import { eyes } from './thrift.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = t => { t = clamp(t); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Does somebody see its front from where one can be (FROM in thrift.js)? What nobody ever sees is left out. */
export const faces = (a, b, c, EYES = eyes()) => { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; return EYES.some(q => n[0] * (q[0] - a[0]) + n[1] * (q[1] - a[1]) + n[2] * (q[2] - a[2]) > 0); };
/* Everything is laid out once and written down; each region then takes of it what it can see. */
let written = null;
function write(fill) {
  const all = [], me = {
    tri(...a) { all.push(['tri', a]); return me; },
    quad: (a, b, c, d, ...o) => me.tri(a, b, c, ...o).tri(a, c, d, ...o),
    add(parts, x, y, z, turn = 0, size = 1) { for (const { s, tint } of parts) all.push(['add', [x === undefined ? s : placed(s, pose(x, y, z, turn, size)), tint]]); return me; }
  };
  for (const n of ['part', 'wire', 'lamp', 'smoke']) me[n] = (...a) => { all.push([n, a]); return me; };
  fill(me); return all;
}
function* read(all, p, from) {
  let n = 0;
  for (const [what, a] of all) {
    if (!(++n % 400)) yield;
    if (what === 'tri') { if (faces(a[0], a[1], a[2], from)) p.tri(...a); } else if (what !== 'add') p[what](...a);
    else { const [{ pos, nor }, tint] = a, s = { pos: [], nor: [] }; for (let i = 0; i < pos.length; i += 9) { const v = k => [pos[i + k], pos[i + k + 1], pos[i + k + 2]]; if (faces(v(0), v(3), v(6), from)) for (let k = 0; k < 9; k++) { s.pos.push(pos[i + k]); s.nor.push(nor[i + k]); } } p.add([{ s, tint }]); }
  }
}

/* ---------- Pieces that only this side has ---------- */
/** A wood as round crowns that grow into each other: what looks at the sun is light and what turns away is dark, so it is leaves and no rock. 6 triangles a crown. */
function forest(kit, p, poly, { step = 11, h = 10, seed = 1, tints = kit.K.wood, deep = tints === kit.K.pine ? .48 : .66, clear = () => false } = {}) {
  const xs = poly.map(q => q[0]), zs = poly.map(q => q[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), dz = step * .87, nx = Math.ceil((Math.max(...xs) - x0) / step) + 2, nz = Math.ceil((Math.max(...zs) - z0) / dz) + 2;
  const node = (i, j) => { const x = x0 + (i + (j & 1) / 2 + (hash(i + seed, j) - .5) * .42) * step, z = z0 + (j + (hash(j, i - seed) - .5) * .42) * dz; return { x, z, in: kit.inPoly(x, z, poly) && !clear(x, z), k: hash(i * 3 + seed, j * 5) }; };
  const net = new Map(), at = (i, j) => { const k = i + ',' + j; if (!net.has(k)) net.set(k, node(i, j)); return net.get(k); };
  const dip = (a, b, c) => { const n = [a, b, c].filter(q => q.in), all = n.length === 3, m = k => { const mid = (a[k] + b[k] + c[k]) / 3, own = n.reduce((s, q) => s + q[k], 0) / n.length; return all ? mid : lerp(own, mid, .8); }, x = m('x'), z = m('z'); return [x, kit.ground(x, z) + (all ? h * deep : -.8), z]; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const n = at(i, j); if (!n.in) continue;
    const o = j & 1, ring = [[i + 1, j], [i + o, j + 1], [i - 1 + o, j + 1], [i - 1, j], [i - 1 + o, j - 1], [i + o, j - 1]].map(([a, b]) => at(a, b)), low = ring.map((q, k) => dip(n, q, ring[(k + 1) % 6])), top = [n.x, kit.ground(n.x, n.z) + h * (.82 + n.k * .5), n.z], tint = tints[n.k < .4 ? 0 : 1];
    for (let k = 0; k < 6; k++) p.tri(top, low[(k + 1) % 6], low[k], tint);
  }
}
/** Olive trees in rows: round heads close over the ground, 18 triangles each. */
function grove(kit, p, poly, { dir = 0, gap = 9, every = 9, h = 5, r = 3.2, tint = kit.K.olive, seed = 1 } = {}) {
  const a = dir * Math.PI / 180, f = [Math.sin(a), Math.cos(a)], s = [-Math.cos(a), Math.sin(a)], mid = [0, 1].map(k => poly.reduce((n, q) => n + q[k], 0) / poly.length);
  for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) {
    const k = hash(i + seed, j), x = mid[0] + f[0] * i * every + s[0] * j * gap + (k - .5) * 1.6, z = mid[1] + f[1] * i * every + s[1] * j * gap; if (!kit.inPoly(x, z, poly)) continue;
    const y = kit.ground(x, z), m = .85 + k * .35, ring = (d, v) => [0, 1, 2, 3, 4].map(n => { const t = -n / 5 * TAU + k * 5; return [x + Math.cos(t) * d * m, y + v * m, z + Math.sin(t) * d * m]; }), A = ring(r * .7, h * .16), B = ring(r, h * .5), D = ring(r * .55, h * .92), top = [x, y + h * m, z];
    for (let n = 0; n < 5; n++) { const q = (n + 1) % 5; p.quad(A[n], A[q], B[q], B[n], tint).quad(B[n], B[q], D[q], D[n], tint).tri(D[n], D[q], top, tint); }
  }
}
const MAST = '#6d4a4a';
/** Where a cable begins or ends: a hall along the rope, its door and windows on both sides that one sees. */
function station(kit, p, x, z, { face, w = 14, d = 9, h = 6.4, end = 1, lit = 2 }) {
  const { K } = kit, a = face * Math.PI / 180, f = [Math.sin(a), Math.cos(a)], r = [-f[1], f[0]], y = kit.ground(x, z);
  kit.house(p, x, z, { w, d, h, face, lit, top: '#b5473c', walls: K.lime, seed: 3, pane: 1.7 });
  /* the rope comes over the roof to a wheel between two posts, the same iron as the masts */
  const e = -end * (w / 2 + 1.6), q = (s, u, v) => [x + r[0] * (e + u) + f[0] * s, y + v, z + r[1] * (e + u) + f[1] * s], R = 2.4;
  for (const s of [-1.5, 1.5]) kit.beam(p, q(s, 0, -1), q(s, 0, h + 2.6), .3, MAST);
  { const v = (j, d, g) => q(g, Math.sin(j / 10 * TAU) * d, h + 1.6 + Math.cos(j / 10 * TAU) * d), both = (g, c, tint) => p.quad(...(g > 0 ? c : [...c].reverse()), tint, { light: false }); for (const g of [-.3, .3]) for (let i = 0; i < 10; i++) { both(g, [v(i, R * .76, g), v(i, R, g), v(i + 1, R, g), v(i + 1, R * .76, g)], '#c23a30'); if (i % 2) both(g, [v(i - .45, R * .16, g), v(i - .1, R * .8, g), v(i + .1, R * .8, g), v(i + .45, R * .16, g)], '#c23a30'); } }
  for (const s of [-1, 1]) kit.pane(p, x + r[0] * w / 2 * end + f[0] * s * 2.2, y + 1.4, z + r[1] * w / 2 * end + f[1] * s * 2.2, face - 90 * end, 1.8, 2, s > 0);
}

/* ---------- The high bridge ---------- */
export const RAILS = { a: [-28, 205.2], b: [-232, 225.6], deck: 31, wagons: 5 };
const LONG = Math.hypot(RAILS.b[0] - RAILS.a[0], RAILS.b[1] - RAILS.a[1]), WAGON = 14.2, NOW = .5;
/** Where the engine is on the bridge, 0 to 1 and as far over it as the train is long: across, a while in the hill, and back. s: seconds since it goes again. */
export const trainAt = s => { const go = 30, wait = 8, end = 1 + (RAILS.wagons * WAGON + 16) / LONG, t = (s + go * NOW / end) % (2 * (go + wait)); return end * (t < go ? t / go : t < go + wait ? 1 : t < 2 * go + wait ? 1 - (t - go - wait) / go : 0); };
/** Which of its parts are out of the hill then: [the first, the last], 0 the engine. */
export const outside = t => { const on = Array.from({ length: RAILS.wagons + 1 }, (_, i) => i).filter(i => { const m = t * LONG - i * WAGON; return m > -7 && m < LONG + 7; }); return on.length ? [on[0], on.at(-1)] : null; };

/* ---------- The crane of the shipyard ---------- */
export const CRANE = { x: -430, z: 156, rail: 42, reach: 50, bow: 49 };
const SEAT = 17.8, REST = 36.4, TOP = 38, LOW = 10.5, SIDE = 2.05, KEEL = 3.4, SLING = 14.4;   /* the hook: when the bow sits in its place, as it hangs now, when it swings free, at the timber. And how far round that lies */
/** turn: from the ship towards the timber. hook: how high it is. load: 'bow', 'planks' or nothing. s: seconds since it works again, less than nothing: as it hangs now. */
export function craneAt(s) {
  const at = (turn, hook, load) => ({ turn, hook, load }), go = (a, b, t, long) => lerp(a, b, soft(t / long));
  if (s < 0) return at(0, REST, 'bow');
  if (s < 12) return at(0, go(REST, SEAT, s, 10), 'bow');
  const t = (s - 12) % 46;
  if (t < 7) return at(0, go(SEAT, TOP, t, 7));
  if (t < 16) return at(go(0, SIDE, t - 7, 9), TOP);
  if (t < 22) return at(SIDE, go(TOP, LOW, t - 16, 5));
  if (t < 29) return at(SIDE, go(LOW, TOP, t - 22, 7), 'planks');
  if (t < 38) return at(go(SIDE, 0, t - 29, 9), TOP, 'planks');
  return at(0, go(TOP, SEAT, t - 38, 7), t < 45 ? 'planks' : null);
}
const RUST = '#6b4350', RED = '#a8433c', HULL = '#f0ddd0', RIB = '#a8785a';
/** A piece of a ship, z running to its bow: slices [z, half its width on deck, height of the deck, half its width at the keel, how far that lies back]. Closed where it was cut. */
function hull(p, x, y, slices, { tint = HULL, low = RED, line = .4, cut = [0, slices.length - 1] } = {}) {
  const q = ([z, w, h, foot, back = 0], s, k) => [x + s * lerp(foot, w, k ? .35 + .65 * k : 0), y + h * k, z + back * (1 - k)];
  for (let i = 0; i + 1 < slices.length; i++) {
    const A = slices[i], B = slices[i + 1];
    for (const s of [1, -1]) for (const [a, b, t] of [[0, line, low], [line, 1, tint]]) { const c = [q(A, s, a), q(B, s, a), q(B, s, b), q(A, s, b)]; p.quad(...(s > 0 ? c.reverse() : c), t); }
    p.quad(q(A, -1, 1), q(A, 1, 1), q(B, 1, 1), q(B, -1, 1), RIB);
  }
  for (const i of cut) { const c = [[-1, 0], [1, 0], [1, line], [-1, line]].map(([s, k]) => q(slices[i], s, k)), d = [[-1, line], [1, line], [1, 1], [-1, 1]].map(([s, k]) => q(slices[i], s, k)); for (const e of [c, d]) p.quad(...(slices[i][0] > slices.at(-1 - i)[0] ? e : e.reverse()), RIB); }
}
const BOW = [[-9, .25, 12.6, .1, 5], [-2, 3.4, 10.8, .9, 2], [6, 4.7, 9.6, 2.4]];
function shipyard(kit, p) {
  const { K, box, beam } = kit, { x, z, rail } = CRANE, y = kit.ground(x, z), S = (a, b, c, d, e, f, tint, o) => ({ s: box(a, b, c, d, e, f, o), tint });
  /* the tower: four legs, and crosses on the two sides that one sees */
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) beam(p, [x + a * 6, y - 1, z + b * 6], [x + a * 2, y + rail - 2, z + b * 2], .8, RUST);
  const w = k => 6 - 4 * k, h = k => y + (rail - 2) * k;
  for (const [i, [u, v]] of [[0, .38], [.38, .7], [.7, 1]].entries()) { const s = i % 2 ? -1 : 1; beam(p, [x, h(u), z - s * w(u)], [x, h(v), z + s * w(v)], .5, RUST); beam(p, [x, h(v), z - w(v)], [x, h(v), z + w(v)], .5, RUST); }
  /* the slip and the ship on it: planked behind, only ribs in front, and over them hangs the bow */
  const keel = KEEL, f = z - 25, b = z - CRANE.bow + 6;
  p.add([S(-6, 6, -2, 1.6, z - 60, z - 5, K.stone, 'y'), S(-.7, .7, 1.6, keel, b - 8, z - 9, RIB), S(-4.6, 4.6, 1.4, keel - .25, z - 22, z - 18, MAST, ''), S(-4.6, 4.6, 1.4, keel - .25, b - 1, b + 3, MAST, '')], x, 0, 0);
  hull(p, x, keel, [[z - 8, 3.4, 10.4, 1.6], [z - 14, 4.7, 9.8, 2.6], [f, 4.9, 9.2, 2.8]].reverse());
  p.add([S(-3, 3, keel + 9.6, keel + 12.6, z - 18, z - 10, HULL)], x, 0, 0);
  for (let i = 1; i < 6; i++) for (const s of [1, -1]) beam(p, [x + s * .6, keel, lerp(f, b, i / 6)], [x + s * 4.8, keel + 9.3, lerp(f, b, i / 6)], .5, RIB);
  for (const s of [1, -1]) beam(p, [x + s * 4.8, keel + 9, f], [x + s * 4.7, keel + 9.4, b], .45, RIB);
  /* two sheds, timber, a light that was just lit */
  kit.house(p, x + 36, z + 1, { w: 24, d: 11, h: 7.6, face: 175, blind: true, walls: K.stone, top: K.tile[1] }); kit.house(p, x - 26, z + 4, { w: 18, d: 10, h: 6.4, face: 170, blind: true, walls: K.lime });
  const [tx, tz] = under(SIDE); for (const [a, n] of [[-5, 3], [0, 3], [5, 2]]) p.add([S(-2, 2, -1, n * 1.3 + (a ? 0 : .3), -7, 7, a ? K.plough : RIB)], tx + a, kit.ground(tx, tz), tz, SIDE);
  p.lamp(x + 23, 7, z - 5, { r: .8 }); p.lamp(x + 2.6, y + rail - 4, z - 2.4, { r: .7 });
}
const under = turn => [CRANE.x - Math.sin(turn) * CRANE.bow, CRANE.z - Math.cos(turn) * CRANE.bow];
/** What turns on the tower: the long arm over the water, a short one with a weight, the house of the driver. Its arm goes to -z. */
function arm(kit, p) {
  const { box, beam } = kit, L = CRANE.reach + 4, B = 18, S = (a, b, c, d, e, f, tint) => ({ s: box(a, b, c, d, e, f, ''), tint }), top = z => 4 - Math.max(0, -z) / L * 2.2;
  beam(p, [0, 0, B], [0, 0, -L], .75, RUST); beam(p, [0, 3.6, B], [0, top(-L), -L], .55, RUST);
  for (let i = 0; i < 9; i++) { const a = B - i * 8, b = a - 8; beam(p, [0, i % 2 ? top(a) : 0, a], [0, i % 2 ? 0 : top(b), b], .42, RUST); }
  for (const s of [-1, 1]) beam(p, [s * 1.6, -2, 0], [0, 11, 0], .5, RUST);
  beam(p, [0, 11, 0], [0, top(-L * .7), -L * .7], .36, RUST); beam(p, [0, 11, 0], [0, 3.6, B], .36, RUST);
  p.add([S(-2.2, 2.2, -3.2, 2, B - 6, B, '#59485a'), S(-2, 2, -4.6, -.6, -7.5, -2.5, HULL), S(-1.2, 1.2, -1.4, -.4, -CRANE.bow - 1.4, -CRANE.bow + 1.4, '#59485a')]);
  for (const f of [90, 270]) kit.pane(p, Math.sin(f / 57.3) * 2, -3.6, -5, f, 3.6, 2, true);
}

/** Where the rails go into the hill, a stone front with a dark mouth, and the hill comes down over it as a spur. t: where on the bridge, on: which way the bridge goes from here. */
function mouth(kit, p, t, on) {
  const { K, C } = kit, u = [(RAILS.b[0] - RAILS.a[0]) / LONG * on, (RAILS.b[1] - RAILS.a[1]) / LONG * on], r = [-u[1], u[0]], y = RAILS.deck + .2, x = lerp(RAILS.a[0], RAILS.b[0], t), z = lerp(RAILS.a[1], RAILS.b[1], t), q = (a, b, g) => [x + r[0] * a - u[0] * g, y + b, z + r[1] * a - u[1] * g], o = { grain: 14 };
  kit.tunnel(p, x, y, z, { face: Math.atan2(u[0], u[1]) * 180 / Math.PI });
  /* The spur is a heap of earth that lies on the hill as it is: four cuts through it, each from the ground on the left over the rails to the ground on the right.
     Before it stand wings of the same stone as the front, so that nothing bare is left between the stone and the earth. */
  const foot = (a, g) => kit.ground(x + r[0] * a - u[0] * g, z + r[1] * a - u[1] * g) - y - .6, cuts = [[.4, 8.7, 13], [7, 9.6, 15], [15, 8, 16], [26, 3, 15]].map(([g, h, w]) => [[-w, Math.min(h - 1, foot(-w, g))], [-5.4, Math.max(h, foot(-5.4, g) + .8)], [5.4, Math.max(h, foot(5.4, g) + .8)], [w, Math.min(h - 1, foot(w, g))]].map(([a, b]) => q(a, b, g)));
  for (let i = 0; i + 1 < cuts.length; i++) for (let j = 0; j < 3; j++) p.quad(cuts[i][j + 1], cuts[i][j], cuts[i + 1][j], cuts[i + 1][j + 1], j === 1 ? C.south2 : C.south, o);
  for (const s of [-1, 1]) { const w = 12.4, b = foot(s * w, 0), e = [q(s * 4.4, 8.6, -.1), q(s * 4.4, -6, -.1), q(s * w, Math.min(b, 0) - 2, -.1), q(s * w, b + 1.6, -.1)]; p.quad(...(s < 0 ? e : e.reverse()), K.stoneDark); }
}
/** Where the road along the water crosses the river: one low arch. */
function footbridge(kit, p) {
  const { K } = kit, x = -117.4, z = 117.5, n = 6, W = 3, up = t => 2.2 + 2.6 * (1 - t * t), low = t => Math.max(-.5, 3.3 * Math.sqrt(Math.max(0, 1 - (t / .62) ** 2)));
  for (let i = 0; i < n; i++) { const a = i / n * 2 - 1, b = (i + 1) / n * 2 - 1, q = (t, y, s) => [x + t * 15, y, z + s * W]; for (const s of [1, -1]) { const c = [q(a, low(a), s), q(b, low(b), s), q(b, up(b) + .7, s), q(a, up(a) + .7, s)]; p.quad(...(s > 0 ? c : c.reverse()), K.stone); } p.quad(q(a, up(a), 1), q(b, up(b), 1), q(b, up(b), -1), q(a, up(a), -1), K.road); }
}

export const own = true;   /* what nobody sees is another thing in each region */
export function* build(kit, heap, { self } = {}) { written ??= write(p => place(kit, p)); yield; yield* read(written, heap, eyes(self)); }
function place(kit, p) {
  const { K, ground, box, beam } = kit;

  p.part('south west');
  forest(kit, p, [[-566, 300], [-596, 262], [-622, 268], [-640, 232], [-690, 218], [-742, 230], [-790, 268], [-770, 330], [-716, 380], [-660, 372], [-620, 400], [-588, 372], [-604, 330]], { h: 14, step: 19, seed: 2, clear: (x, z) => Math.hypot(x + 662, z - 316) < 26 });
  /* below it, over against the plateau: a few fields and who lives from them */
  kit.fields(p, [[-560, 156], [-664, 132], [-676, 176], [-566, 204]], { cols: 4, rows: 2, seed: 11, h: 1.6 }); kit.farm(p, -690, 158, { face: 200, seed: 5 }); kit.farm(p, -536, 172, { face: 190, seed: 6, smoke: false });
  p.smoke(-662, ground(-662, 316) + 6, 316, { size: 2.4 }); kit.house(p, -656, 312, { w: 11, d: 8, h: 4, face: 60, blind: true, walls: K.stone });
  shipyard(kit, p);

  p.part('south town');
  kit.town(p, { at: [-312, 196], wide: 116, deep: 92, face: 160, count: 54, row: 14, seed: 4, pane: 2 }); kit.chapel(p, -330, 250, { face: 168, size: 2.4 });
  /* the quay with its boats at home, and smoke from three kitchens */
  p.add([{ s: box(-334, -329, -1, 1.7, 119, 146, 'y'), tint: K.stone }, { s: box(-342, -321, -1, 1.7, 116, 121, 'y'), tint: K.stone }]);
  for (const [x, z, t] of [[-324.5, 128, '#3f6ea8'], [-338.5, 131, RED], [-325, 138, '#4f8f86']]) { hull(p, x, .1, [[z - 5, .2, 2.4, .1, 1.4], [z - 1.5, 1.7, 1.9, .8], [z + 4, 1.5, 1.8, .9]], { low: t, cut: [2] }); beam(p, [x, 1.5, z - .5], [x, 7.5, z - .5], .16, MAST); }
  for (const [x, z, h] of [[-292, 172, 12], [-322, 190, 13], [-340, 216, 11]]) p.smoke(x, ground(x, z) + h, z, { size: .8 });
  forest(kit, p, [[-352, 268], [-338, 300], [-350, 340], [-412, 336], [-440, 270], [-414, 216], [-386, 226], [-372, 252]], { h: 11, step: 14, seed: 9 });
  kit.terraces(p, [[-250, 172], [-232, 210], [-262, 250], [-300, 246], [-290, 205]], { every: 5 });

  p.part('south river');
  kit.stream(p, [100, 140, 180, 230, 290, 360, 440, 540].map(z => [river(z), z]), { wide: t => 13 - 8 * t });
  kit.viaduct(p, RAILS.a, RAILS.b, { deck: RAILS.deck, spans: 12 });
  footbridge(kit, p);
  /* the lamps of the road along the water, lit just before it all stopped */
  for (const x of [-62, -98, -146, -186, -222]) { const z = kit.coast(x) + 13, y = ground(x, z); p.wire([[x, y, z], [x, y + 5, z]], { far: 420 }); p.lamp(x, y + 5, z, { r: .34 }); }
  mouth(kit, p, .066, 1); mouth(kit, p, .945, -1);
  forest(kit, p, [[-196, 236], [-222, 236], [-236, 252], [-258, 258], [-250, 300], [-214, 316], [-190, 284]], { h: 9, step: 9, seed: 5, tints: K.pine });
  kit.fields(p, [[42, 78], [-30, 92], [-40, 132], [41, 124]], { cols: 4, rows: 2, seed: 2, h: 1.4 });

  p.part('south near');
  forest(kit, p, [[30, 190], [62, 212], [66, 250], [36, 280], [2, 262], [-14, 246], [-2, 228], [10, 214], [16, 198]], { h: 9, step: 9.5, seed: 3 });
  grove(kit, p, [[-14, 134], [34, 128], [40, 168], [4, 186], [-12, 172]], { dir: 10 }); kit.terraces(p, [[-20, 142], [34, 130], [42, 172], [12, 196], [-18, 186]], { every: 5, h: 1.2 });

  p.part('south back');
  forest(kit, p, [[-46, 372], [-8, 352], [40, 356], [72, 384], [40, 410], [-4, 398], [-30, 430], [-66, 420]], { h: 10, step: 12, seed: 7 });

  p.part('south lias');
  kit.drape(p, kit.rect(50, 112, 13, 22, FACE + 90), K.path, { grain: 6, layer: 2 });
  station(kit, p, ...LOWER, { face: FACE });
  kit.farm(p, 120, 148, { face: 200, seed: 2 });
  kit.terraces(p, [[120, 200], [210, 190], [230, 260], [150, 280]], { every: 6 }); kit.rows(p, [[124, 206], [206, 198], [222, 252], [152, 268]], { dir: 82, gap: 6 });
  kit.road(p, [[58, 66], [76, 120], [110, 170], [128, 214], [186, 232], [170, 262], [222, 280], [236, 318]], { wide: 3.6 }); kit.road(p, [[70, 106], [62, 108], [56, 106]], { wide: 3, layer: 3 });
  { const r = ROPE(kit); for (const s of [-1.6, 1.6]) p.wire(Array.from({ length: 31 }, (_, i) => { const q = on(r, i / 30); return [q[0] + s, q[1], q[2] - s]; }), { far: 900 });
    for (const [x, z] of [[100, 185], [165, 262]]) { const g = ground(x, z); for (const [a, b] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) kit.beam(p, [x + a, g - 1, z + b], [x + a * .25, g + 32, z + b * .25], .45, MAST); kit.beam(p, [x - 4, g + 33, z + 4], [x + 4, g + 33, z - 4], .6, MAST); } }
  /* the side of that hill that looks west: a wood in its gully, and a few walls under it */
  forest(kit, p, [[150, 300], [178, 296], [196, 312], [188, 346], [160, 368], [132, 356], [142, 328]], { h: 10, step: 12.5, seed: 14 }); kit.terraces(p, [[112, 268], [146, 278], [140, 318], [108, 316]], { every: 7 });
  station(kit, p, ...UPPER, { face: FACE, end: -1, h: 7 }); kit.house(p, 244, 322, { w: 20, d: 11, h: 9.6, face: 325, lit: 5, walls: K.lime });
  /* the inn: a row of lights on its terrace, and somebody cooks */
  p.smoke(248, ground(248, 322) + 13, 322, { size: 1.1 }); { const a = [226, 306], b = [246, 306], q = t => [lerp(a[0], b[0], t), ground(...a) + 5.2 - 4 * t * (1 - t), lerp(a[1], b[1], t)]; p.wire([0, .25, .5, .75, 1].map(q)); for (const t of [.1, .37, .63, .9]) p.lamp(...q(t), { r: .3 }); for (const c of [a, b]) p.wire([[c[0], ground(...c), c[1]], [c[0], ground(...a) + 5.2, c[1]]]); }
  forest(kit, p, [[262, 260], [330, 280], [350, 350], [300, 390], [262, 340]], { h: 11, step: 13, seed: 8, tints: K.pine });

  /* the southern line. far/west.js sets the last two before the tower: ours goes as far as the wires of the first of them */
  kit.pylons(p, [[640, 420], [420, 470], [170, 440], [-20, 440], [-250, 410], [-500, 470], [-720, 400], [-900, 240], [-950, 60]], { h: 30, every: 120, ends: kit.pylon({ wire() {} }, -900, -60, { h: 30, face: 127 }) });
}

/* The cable car of the southern hill: from the wheel behind the low station over its roof, two masts and the roof of the upper one. */
const LOWER = [52, 112], UPPER = [222, 318], FACE = 123;
export const ROPE = kit => { const y = (x, z, h) => [x, kit.ground(x, z) + h, z], a = FACE * Math.PI / 180, end = ([x, z], k, h) => [x - Math.cos(a) * k, kit.ground(x, z) + h, z + Math.sin(a) * k]; return [end(LOWER, -8.6, 10.4), y(100, 185, 33), y(165, 262, 33), end(UPPER, 8.6, 11)]; };
/** Where the two cabins are on it, 0 to 1. s: seconds since it goes again, less than nothing: as they hang now. Soon one is up when the other is down. */
export const cabinsAt = s => { const a = Math.max(0, s) / 22 * Math.PI, d = lerp(.88, Math.PI, soft(s / 44)); return [1.49, 1.49 + d].map(f => .085 + .83 * (.5 - .5 * Math.cos(a + f))); };
export const on = (rope, t) => { const l = rope.slice(1).map((q, i) => Math.hypot(...q.map((v, j) => v - rope[i][j]))); let d = t * l.reduce((a, b) => a + b), i = 0; while (i < l.length - 1 && d > l[i]) d -= l[i++]; const k = d / l[i], sag = 4 * k * (1 - k) * l[i] * .035; return rope[i].map((v, j) => v + (rope[i + 1][j] - v) * k - (j === 1 ? sag : 0)); };

const PARTS = [];   /* where each part of the train begins in its mesh */
export function live(kit, { mesh, tick, self }) {
  const { box, K } = kit;
  /* the red train: what of it is in the hill is not drawn, or it would come out at the back. Its parts lie one after the other in the mesh */
  const [ax, az] = RAILS.a, [bx, bz] = RAILS.b, yaw = Math.atan2(bx - ax, bz - az);
  const train = mesh('train', p => { PARTS.length = 0; const all = kit.wagons(RAILS.wagons), long = 13, w = 3.2; for (let i = 0; i <= RAILS.wagons; i++) { PARTS.push(p.size * 3); p.add(i ? all.slice(1 + i * 2, 3 + i * 2) : all.slice(0, 3)); if (i) for (let k = 0; k < 4; k++) for (const s of [1, -1]) kit.pane(p, s * w / 2, 2, -i * WAGON + .6 + ((k + .5) / 4 - .5) * long * .9, s * 90, long / 4 * .62, 1.26, true); } PARTS.push(p.size * 3); });
  const steam = mesh('steam', p => { for (const [x, y, r] of [[0, 0, .9], [2.2, 1.9, 1.5], [5.4, 3.6, 2.1], [9.6, 4.8, 2.7]]) { const ring = (d, v) => [0, 1, 2, 3, 4].map(n => [x + Math.cos(-n / 5 * TAU) * d * r, y + v * r, Math.sin(-n / 5 * TAU) * d * r]), A = ring(.6, -.7), B = ring(1, 0), D = ring(.6, .7); for (let n = 0; n < 5; n++) { const m = (n + 1) % 5; p.quad(A[n], A[m], B[m], B[n], K.smoke).quad(B[n], B[m], D[m], D[n], K.smoke).tri(D[n], D[m], [x, y + r, 0], K.smoke); } } });
  const show = (o, yes) => { o.userData.chunk.on = yes; };   /* country.js decides what is in the picture, and asks this first */
  const rope = ROPE(kit), cabins = [0, 1].map(i => mesh(`cabin ${i}`, p => { p.add([{ s: box(-2.6, 2.6, -8, -4.2, -2, 2, ''), tint: '#c23a30' }, { s: box(-2.8, 2.8, -4.2, -3.7, -2.2, 2.2, ''), tint: K.lime }, { s: box(-.2, .2, -3.7, 0, -.2, .2), tint: K.iron }]); for (const f of [0, 90, 180, 270]) kit.pane(p, Math.sin(f / 57.3) * 2.6, -6.6, Math.cos(f / 57.3) * 2, f, 3, 1.5, true); }));
  /* When it went on: as one looks, or before one came here. Then all regions count alike, and nothing jumps on the way from one to the next. */
  let left = null, since = null;
  const begun = (was, now, before, time) => was === null ? now ? before : Infinity : was === Infinity && now ? time : was;
  tick((time, lit) => {
    left = begun(left, lit.train, 0, time); since = begun(since, lit.cable, -12, time);
    const t = lit.train ? trainAt(time - left) : NOW, out = outside(t), g = train.geometry, x = ax + (bx - ax) * t, z = az + (bz - az) * t; train.position.set(x, RAILS.deck + .2, z); train.rotation.y = yaw; train.updateMatrix();
    show(train, !!out); if (out) g.setDrawRange(PARTS[out[0]], PARTS[out[1] + 1] - PARTS[out[0]]);
    show(steam, !!lit.train && out?.[0] === 0); steam.position.set(x, RAILS.deck + 7.4 + Math.floor(time * 6) % 3 * .5, z); steam.updateMatrix();
    cabinsAt(since === Infinity ? -1 : time - since).forEach((k, i) => { cabins[i].position.set(...on(rope, k)); cabins[i].updateMatrix(); });
  });
  /* Up by the wheel the shipyard and its crane are out of sight together. */
  if (self === 'wheel') return;
  /* the crane: arm, rope, and what hangs on it. The bow goes to its place the first time one is there to see it; whoever comes later finds it done */
  const foot = kit.ground(CRANE.x, CRANE.z), crane = mesh('crane', p => arm(kit, p)), line = mesh('crane rope', p => p.add([{ s: box(-.34, .34, 0, 1, -.34, .34, ''), tint: '#59485a' }, { s: box(-1.1, 1.1, -.02, 0, -1.1, 1.1), tint: '#59485a' }]));
  const bow = mesh('bow', p => { hull(p, 0, 0, BOW, { cut: [2] }); for (const [x, z] of [[2.8, 3], [-2.8, 3], [0, -4]]) kit.beam(p, [x, 9.6, z], [0, 14.4, 0], .26, '#59485a'); }), planks = mesh('planks', p => { p.add([{ s: box(-6, 6, 0, 1.8, -1.6, 1.6), tint: K.plough }]); for (const s of [-4, 4]) kit.beam(p, [s, 1.8, 0], [0, 5, 0], .26, '#59485a'); });
  tick(time => {
    const { turn, hook, load } = craneAt(since === Infinity ? -1 : time - since), [hx, hz] = under(turn), rail = foot + CRANE.rail;
    crane.position.set(CRANE.x, rail, CRANE.z); crane.rotation.y = turn; crane.updateMatrix();
    line.position.set(hx, hook, hz); line.scale.set(1, rail - 1.4 - hook, 1); line.updateMatrix();
    bow.position.set(CRANE.x, load === 'bow' ? hook - SLING : KEEL, CRANE.z - CRANE.bow); bow.updateMatrix();
    show(planks, load === 'planks'); planks.position.set(hx, hook - 5, hz); planks.rotation.y = turn; planks.updateMatrix();
  });
}
