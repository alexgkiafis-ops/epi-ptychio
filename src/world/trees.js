/* The trees of the yard, as they stand in the panorama: one big dark conifer with several trunks, two cut-back
   ones that kept a few tufts, three clipped bitter oranges, and the bushy corner. Also grass and weeds.
   The camera flies through all of it, so leaves near the lens dissolve, and so does their outline.
   Another place plants the same: gardener(b, ground).leaves(bough(…) or lump(…), pose(…), tint) and .limb(…), as on the hill over the coast. */
import * as THREE from 'three';
import { flat } from '../engine/batch.js';
import { INK, pixel } from '../engine/ink.js';
import { dice, fill } from '../engine/paint.js';
import { placed, pose, shape } from '../engine/shapes.js';
import { KERB, PLANTERS, TREES } from './layout.js';
import { C } from './palette.js';
import { TAU, inset, mix, pack, paint, pipe, tones } from './kit.js';

const GROUND = KERB - .03;

/* ---------- Materials ---------- */

/* Nothing closer than NEAR is drawn, everything beyond FAR is whole, and in between it thins out in a 4 × 4 pattern. */
const NEAR = '.9', FAR = '3.';
const VEIL = `
  { const float B[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
    ivec2 p = ivec2(gl_FragCoord.xy) & 3;
    if ((1. / gl_FragCoord.w - ${NEAR}) / (${FAR} - ${NEAR}) < (B[p.x + p.y * 4] + .5) / 16.) discard; }`;

/** Makes a material that does so, for whatever grows somewhere else too. */
export function dissolves(m) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + VEIL); };
  m.customProgramCacheKey = () => `dissolves ${key}`;
  return m;
}
const veiled = map => dissolves(flat(map));

/* The outline, like engine/ink.js, but it dissolves too. The batch only carries position, uv and colour, so:
   a lump of leaves stores its centre in the colour and its size in uv.x; it grows away from the centre, and
   vanishes while the camera is inside it. A limb (colour.y below -500) stores its normal in uv. */
const veiledInk = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, vertexColors: true,
  uniforms: { line: { value: .02 }, tone: { value: new THREE.Color(INK) }, pixel },
  vertexShader: `
    #include <common>
    uniform float line, pixel;
    void main() {
      vec3 n;
      if (color.y < -500.) { float r = sqrt(max(0., 1. - uv.y * uv.y)); n = vec3(cos(uv.x) * r, uv.y, sin(uv.x) * r); }
      else {
        if (distance(cameraPosition, color) < uv.x) { gl_Position = vec4(2., 2., 2., 1.); return; }
        n = normalize(position - color);
      }
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
      float px = max(.05, -mvPosition.z) * pixel;
      mvPosition.xyz += normalize(mat3(modelViewMatrix) * n) * clamp(line, px, px * 2.5);
      gl_Position = projectionMatrix * mvPosition;
    }`,
  fragmentShader: `
    #include <common>
    uniform vec3 tone;
    void main() {
      ${VEIL}
      gl_FragColor = vec4(tone, 1.);
    }`
});

/* ---------- Pictures ---------- */

function pictures() {
  const rnd = dice(3), P = {};
  /* A bough of a conifer: light along the ridge, dark at the hem, needles hanging in between. */
  const spray = base => {
    const t = tones(base, .46, .68, .9, 1.16, 1.42);
    return paint(32, 32, t, (g, w, h) => {
      fill(g, w, h, t[4], t[3], t[2], t[2], t[1], t[0]);
      for (let x = 0; x < w; x += 1.6 + rnd() * 1.6) {
        const y = 3 + rnd() * 12, len = 6 + rnd() * 12;
        g.fillStyle = t[rnd() < .3 ? 0 : 1]; g.fillRect(x, y, 1, len);
        if (rnd() < .45) { g.fillStyle = t[y < 10 ? 4 : 3]; g.fillRect(x + 1, y - 2, 1, len * .5); }
      }
      g.fillStyle = t[0];
      for (let x = 0; x < w; x += 4) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 2, h - 5 - rnd() * 3); g.lineTo(x + 4, h); g.fill(); }
    }, { grain: 14 });
  };
  P.dark = spray(C.conifer);
  P.gold = spray(mix(C.conifer, '#c9a63a', .62));
  P.dead = spray(mix(C.rust, C.soil, .5));
  /* Broad leaves: dabs of light on a dark ground. */
  const broad = base => {
    const t = tones(base, .52, .74, 1, 1.25, 1.5);
    return paint(32, 32, t, (g, w, h) => {
      fill(g, w, h, t[3], t[2], t[2], t[1], t[0]);
      for (let i = 0; i < 70; i++) {
        const x = rnd() * w, y = rnd() * h, k = y / h;
        g.fillStyle = t[rnd() < .35 ? (k < .5 ? 4 : 2) : k < .35 ? 3 : k < .7 ? 1 : 0];
        g.beginPath(); g.ellipse(x, y, 1.8 + rnd(), 1 + rnd() * .6, rnd() * 3, 0, TAU); g.fill();
      }
    }, { grain: 16 });
  };
  P.leaf = broad(C.leaf);
  P.glossy = broad(mix(C.leaf, C.conifer, .55));
  const k = tones(mix(C.soil, '#6f6258', .5), .55, .78, 1, 1.25);
  P.bark = paint(16, 32, k, (g, w, h) => {
    g.fillStyle = k[2]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { g.fillStyle = k[i % 3 === 0 ? 3 : i % 3]; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.4, 5 + rnd() * 12); }
    g.fillStyle = k[0]; g.fillRect(0, 0, 2.4, h); g.fillRect(w - 1.6, 0, 1.6, h);
    /* Where a branch used to be. */
    for (const [x, y] of [[6, 9], [11, 24]]) { g.fillStyle = k[0]; g.beginPath(); g.ellipse(x, y, 2.6, 2.2, 0, 0, TAU); g.fill(); g.fillStyle = '#d9bd8a'; g.beginPath(); g.ellipse(x, y, 1.6, 1.3, 0, 0, TAU); g.fill(); }
  }, { grain: 18 });
  P.cut = paint(12, 12, ['#b89562', '#d9bd8a', '#eed9aa', k[0]], (g, w, h) => {
    g.fillStyle = k[0]; g.fillRect(0, 0, w, h);
    g.fillStyle = '#eed9aa'; g.beginPath(); g.arc(6, 6, 5.2, 0, TAU); g.fill();
    g.strokeStyle = '#b89562'; g.lineWidth = .9; g.beginPath(); g.arc(6.4, 5.6, 2.6, 0, TAU); g.stroke();
    g.fillStyle = '#b89562'; g.fillRect(6, 5, 1.4, 1.4);
  }, { grain: 8 });
  const o = tones(C.orange, .7, 1, 1.3);
  P.orange = paint(8, 8, o, (g, w, h) => fill(g, w, h, o[2], o[1], o[0]), { grain: 6 });
  const b = tones(mix(C.leaf, '#9aa838', .4), .6, .85, 1.1, 1.4);
  P.blade = paint(8, 12, b, (g, w, h) => fill(g, w, h, b[3], b[2], b[1], b[0]), { grain: 10 });
  return P;
}

let kit = null;
/** Materials and pictures for anything that grows: { leaf, ink, at }. Made once. */
export function plants() {
  if (kit) return kit;
  const { at, map } = pack(pictures()), leaf = veiled(map);
  /* The bark and the blades of grass use one material. Only the bark stops a foot. */
  leaf.userData.soft = [at.dark, at.gold, at.dead, at.leaf, at.glossy, at.blade];
  return kit = { at, leaf, ink: veiledInk() };
}

/* ---------- Shapes ---------- */

/** A lump of leaves round the origin: a lopsided ball of flat faces. rx: reach along x, ry: up, rz: sideways.
    rings: [height, radius] of each ring between the top (at peak) and the bottom (at -keel), in units of ry and rx.
    Odd points of a ring stick out by `jag`. */
const BALL = [[.62, .62], [.08, 1], [-.46, .7]], GEM = [[.48, .66], [-.08, 1]];
export function lump(rnd, [u0, v0, u1, v1], { n = 6, rx = 1, ry = .7, rz = rx, jag = .2, peak = 1, keel = .6, rings = GEM, wobble = .22 } = {}) {
  const wob = k => 1 + (rnd() - .5) * k, turn = rnd() * TAU;
  const R = rings.map(([y, r], k) => Array.from({ length: n }, (_, i) => {
    const a = (i + k / 2) / n * TAU + turn, m = r * (i % 2 ? 1 + jag : 1 - jag * .5) * wob(wobble);
    return [Math.cos(a) * m * rx, y * ry * wob(wobble * .8), Math.sin(a) * m * rz];
  }));
  const top = [(rnd() - .5) * .3 * rx, peak * ry, (rnd() - .5) * .3 * rz], low = [(rnd() - .5) * .2 * rx, -keel * ry, (rnd() - .5) * .2 * rz];
  const at = (p, i) => [...p, u0 + (u1 - u0) * i / (n + 3), v0 + (v1 - v0) * Math.max(0, Math.min(1, (p[1] / ry + keel) / (peak + keel)))];
  return shape(tri => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, last = R.length - 1;
      tri(at(top, i + .5), at(R[0][j], i + 1), at(R[0][i], i));
      for (let k = 0; k < last; k++) {
        const A = R[k], B = R[k + 1], o = k / 2;
        tri(at(A[i], i + o), at(A[j], i + o + 1), at(B[i], i + o + .5)); tri(at(A[j], i + o + 1), at(B[j], i + o + 1.5), at(B[i], i + o + .5));
      }
      tri(at(R[last][i], i + last / 2), at(R[last][j], i + last / 2 + 1), at(low, i + .5));
    }
  }, { flat: true });
}

/** A bough of a conifer, reaching along +x from a ridge near the branch: a ragged hem whose teeth hang. */
export function bough(rnd, [u0, v0, u1, v1], { n = 8, len = 1.4, wide = 1, thick = .45, droop = .4 } = {}) {
  const hem = Array.from({ length: n }, (_, i) => {
    const a = i / n * TAU + (rnd() - .5) * .25, tooth = i % 2 === 0, k = (tooth ? 1 : .56) * (1 + (rnd() - .5) * .22), out = Math.cos(a);
    return [len * (.2 + out * k * .8), -thick * (tooth ? droop + .5 : .2) - Math.max(0, out) * len * .22 * (tooth ? 1 : .6), Math.sin(a) * wide * k * .62];
  });
  const top = [-len * .12, thick, (rnd() - .5) * .2 * wide], low = [len * .12, -thick * .55, 0], vm = v0 + (v1 - v0) * .2;
  const U = i => u0 + (u1 - u0) * i / (n + 1);
  return shape(tri => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri([...top, U(i + .5), v1], [...hem[j], U(i + 1), i % 2 ? v0 : vm], [...hem[i], U(i), i % 2 ? vm : v0]);
      tri([...hem[i], U(i), vm], [...hem[j], U(i + 1), vm], [...low, U(i + .5), v0]);
    }
  }, { flat: true });
}

/** Three blades of grass, or a weed if they are big. */
export function tuft(rnd, skin, size = .22) {
  const [u0, v0, u1, v1] = skin;
  return shape(tri => {
    for (let i = 0; i < 3; i++) {
      const a = rnd() * TAU, w = size * .16, x = Math.cos(a) * w, z = Math.sin(a) * w, h = size * (.7 + rnd() * .6), lean = size * (.2 + rnd() * .5);
      const p = [-x, 0, -z, u0, v0], q = [x, 0, z, u1, v0], t = [Math.sin(a) * lean, h, -Math.cos(a) * lean, (u0 + u1) / 2, v1];
      tri(p, q, t); tri(q, p, t);
    }
  }, { flat: true });
}

/* ---------- Planting ---------- */

const far = new THREE.Vector3();

export function gardener(b, ground = GROUND) {
  const { at, leaf, ink } = plants(), LIMB = new THREE.Color(0, -1000, 0);
  const g = { at, count: 0 };
  /** Leaves: shape round the origin, moved by a matrix. */
  g.leaves = (s, m, tint) => {
    const w = placed(s, m), c = far.setFromMatrixPosition(m).clone();
    let r = 0;
    for (let i = 0; i < w.pos.length; i += 3) r = Math.max(r, Math.hypot(w.pos[i] - c.x, w.pos[i + 1] - c.y, w.pos[i + 2] - c.z));
    b.add(w, leaf, { tint });
    b.add({ ...w, uv: w.uv.map((_, i) => i % 2 ? 0 : r * 1.06) }, ink, { lit: false, tint: new THREE.Color(c.x, c.y, c.z) });
    g.count += w.pos.length / 9 * 2;
  };
  /** Wood: a tube through points given from the foot of the tree, which stands at (x, z). cut: sawn off flat at the top. */
  g.limb = (x, z, path, { sides = 5, cut = false, line = true, tint, skin = at.bark } = {}) => {
    const s = pipe(path.map(([px, py, pz, r]) => [x + px, ground + py, z + pz, r]), sides, skin, { ends: [null, cut ? at.cut : skin], slant: cut ? [-.2, .85] : null });
    b.add(s, leaf, { tint });
    g.count += s.pos.length / 9;
    if (!line) return;
    const uv = [];
    for (let i = 0; i < s.soft.length; i += 3) uv.push(Math.atan2(s.soft[i + 2], s.soft[i]), s.soft[i + 1]);
    b.add({ ...s, uv }, ink, { lit: false, tint: LIMB });
    g.count += s.pos.length / 9;
  };
  g.plain = (s, m, tint) => { b.add(s, leaf, { at: m, tint }); g.count += s.pos.length / 9; };
  return g;
}

/* The big one in the south-east: three trunks from one foot, long sprays that hang, and a golden side. */
function conifer(g, t, rnd) {
  const k = t.h / 10.5, { x, z } = t;
  g.limb(x, z, [[0, 0, 0, .2], [.04, 2.4 * k, .04, .17], [.2, 5.4 * k, -.08, .12], [.26, 8.8 * k, 0, .04]], { sides: 6 });
  g.limb(x, z, [[-.17, 0, .12, .15], [-.38, 2.2 * k, .26, .13], [-.95, 4.6 * k, .6, .09], [-1.4, 6.6 * k, .9, .03]]);
  g.limb(x, z, [[.19, 0, -.14, .14], [.44, 2.4 * k, -.38, .12], [1, 5 * k, -.9, .08], [1.3, 7 * k, -1.2, .03]]);
  /* height, how far out the boughs start, how many, how long. Widest well above the ground, and never tidy. */
  const LEVELS = [[3.2, .7, 5, 2.8], [4.1, .9, 6, 3.3], [5, .9, 6, 3.3], [5.9, .8, 5, 2.9], [6.8, .7, 5, 2.4], [7.7, .5, 4, 1.9], [8.6, .3, 3, 1.4]];
  LEVELS.forEach(([y, out, n, size], level) => {
    for (let i = 0; i < n; i++) {
      const a = (i + .1 + rnd() * .6) / n * TAU + level * 1.3, r = out * (.8 + rnd() * .4), len = size * (.66 + rnd() * .56);
      /* The side towards the yard has gone golden, low down. */
      const gold = level < 4 && level > 0 && Math.cos(a - 3.7) > .6 - level * .06;
      const off = level ? .9 : .3;
      g.leaves(bough(rnd, g.at[gold ? 'gold' : 'dark'], { n: len > 2.4 ? 10 : 8, len, wide: 1 + len * .42, thick: .3 + len * .1 + rnd() * .2, droop: .4 + rnd() * .4 }),
        pose(x + Math.cos(a) * r + (rnd() - .5) * off, GROUND + (y + (rnd() - .5) * .8) * k, z + Math.sin(a) * r + (rnd() - .5) * off, -a + (rnd() - .5) * .5, 1, (rnd() - .5) * .3, .12 - rnd() * .5), level % 2 ? '#e3ecdc' : '#ffffff');
    }
  });
  /* Every trunk has a top of its own. */
  g.leaves(lump(rnd, g.at.dark, { n: 6, rx: .8, ry: 1.2, jag: .35, peak: 1.2, keel: .5 }), pose(x + .25, GROUND + 9.3 * k, z));
  g.leaves(bough(rnd, g.at.dark, { len: 1.1, wide: 1.3, thick: .7, droop: .5 }), pose(x - 1.45, GROUND + 6.9 * k, z + .95, 2.6));
  g.leaves(bough(rnd, g.at.dark, { len: 1.1, wide: 1.3, thick: .7, droop: .5 }), pose(x + 1.35, GROUND + 7.3 * k, z - 1.25, -.6));
}

/* The two in the middle bed. Somebody cut them back hard, and what grew again grew where it could. */
const PRUNED = [
  { /* thick stump leaning a little west, a long lean to the east, a dead brown top */
    limbs: [
      [[[0, 0, 0, .17], [-.05, 2.2, .02, .15], [-.13, 4.25, .04, .125]], { sides: 6, cut: true }],
      [[[.12, 0, .06, .12], [.36, 1.8, .1, .1], [1, 4.1, .2, .07], [1.45, 5.8, .3, .03]]],
      [[[-.1, 3.3, .04, .06], [-.3, 4.9, .08, .045], [-.52, 6, .12, .02]], { sides: 4, line: false }],
      [[[.48, 2.3, .1, .05], [1.25, 3.15, 0, .035], [1.95, 3.45, -.1, .02]], { sides: 4 }]
    ],
    /* x, y, z, size, kind, turn */
    leaves: [[1.5, 5.75, .3, .95, 'dark', .4], [.95, 5.05, .45, .8, 'dark', 2.6], [1.75, 4.9, -.05, .6, 'gold', 5.6], [-.5, 5.7, .12, .7, 'dead', 3.2], [-.22, 4.85, .2, .5, 'dead', 1], [.3, 5.55, .1, .55, 'gold', 2], [2.05, 3.4, -.1, .5, 'dead', 0]]
  },
  { /* two straight trunks sawn at different heights, a thin pole, and one big limb that got away to the west */
    limbs: [
      [[[-.1, 0, 0, .15], [-.12, 1.6, 0, .135], [-.14, 3.05, .02, .12]], { sides: 6, cut: true }],
      [[[.13, 0, .05, .14], [.15, 2, .05, .12], [.18, 3.95, .06, .1]], { sides: 6, cut: true }],
      [[[.02, 2.6, -.05, .05], [.06, 4.8, -.06, .035], [-.04, 6.5, -.04, .015]], { sides: 4, line: false }],
      [[[-.12, 1.8, 0, .1], [-.9, 3, .1, .085], [-1.8, 4.3, .2, .06], [-2.5, 5.1, .25, .03]]],
      [[[.15, 1.7, .05, .08], [.7, 3.1, 0, .06], [1.3, 4.5, -.1, .03]], { sides: 4 }]
    ],
    leaves: [[-2.3, 5.1, .25, 1.15, 'dark', 3.1], [-1.5, 4.85, .5, .9, 'dark', 1.4], [-1.75, 5.7, 0, .8, 'dark', 4.4], [-3, 5.35, .2, .6, 'gold', 3.3], [-1.1, 4.1, .15, .5, 'dead', 2.2],
      [1.35, 4.7, -.1, .8, 'dark', .2], [.95, 5.3, .15, .55, 'dark', 5], [-.04, 6.35, -.04, .42, 'gold', 1], [.1, 5.1, -.06, .34, 'dead', 4]]
  }
];
function pruned(g, t, rnd, which) {
  const { limbs, leaves } = PRUNED[which % PRUNED.length], k = t.h / (which % 2 ? 6.6 : 6.2);
  for (const [path, o] of limbs) g.limb(t.x, t.z, path.map(([x, y, z, r]) => [x, y * k, z, r]), o);
  for (const [x, y, z, size, kind, turn] of leaves)
    g.leaves(bough(rnd, g.at[kind], { n: kind === 'dead' ? 6 : 8, len: size * 1.25, wide: size * 1.2, thick: .2 + size * .22, droop: kind === 'dead' ? 1.5 : .6 }), pose(t.x + x - Math.cos(turn) * size * .3, GROUND + y * k, t.z + z + Math.sin(turn) * size * .3, turn, 1, (rnd() - .5) * .3, kind === 'dead' ? -.85 : -.2));
}

/* Bitter oranges of the west bed: clipped round, with fruit nobody picks. */
function round(g, t, rnd) {
  const { x, z, h } = t, r = h * .33, cy = h - r * .92;
  g.limb(x, z, [[0, 0, 0, t.r * .8], [.03, cy - r * .9, .02, t.r * .62], [.05, cy - r * .2, 0, t.r * .4]], { sides: 4 });
  for (const a of [.6, 2.9, 4.7]) g.limb(x, z, [[.03, cy - r * 1.02, .02, .045], [Math.cos(a) * r * .32, cy - r * .45, Math.sin(a) * r * .32, .02]], { sides: 3, line: false });
  const ball = lump(rnd, g.at.glossy, { n: 7, rx: r, ry: r * .9, jag: .07, keel: .86, peak: .95, rings: BALL, wobble: .12 });
  g.leaves(ball, pose(x, GROUND + cy, z));
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU + rnd() * 1.4, up = (rnd() - .3) * r * .8;
    g.leaves(lump(rnd, g.at.glossy, { n: 5, rx: r * .46, ry: r * .4, jag: .12 }), pose(x + Math.cos(a) * r * .66, GROUND + cy + up, z + Math.sin(a) * r * .66), '#f1f6e6');
  }
  const fruit = shape(tri => {
    const [u0, v0, u1, v1] = g.at.orange, top = [0, .07, 0, u0, v1], low = [0, -.07, 0, u0, v0], p = [0, 1, 2].map(i => [Math.cos(i * TAU / 3) * .07, 0, Math.sin(i * TAU / 3) * .07, u1, (v0 + v1) / 2]);
    for (let i = 0; i < 3; i++) { tri(top, p[(i + 1) % 3], p[i]); tri(low, p[i], p[(i + 1) % 3]); }
  }, { flat: true });
  /* Fruit sits on corners of the ball, low and to the sides, where nobody clipped. */
  const picked = new Set(); /* adjoining triangles share corners */
  for (let i = 0, done = 0; i < ball.pos.length && done < 8; i += 3 * (5 + Math.floor(rnd() * 14))) {
    const [px, py, pz] = [ball.pos[i], ball.pos[i + 1], ball.pos[i + 2]];
    if (py > r * .5 || Math.hypot(px, pz) < r * .5) continue;
    const angle = rnd() * 3, corner = [px, py, pz].join(); done++;
    if (!picked.has(corner)) g.plain(fruit, pose(x + px * 1.02, GROUND + cy + py, z + pz * 1.02, angle));
    picked.add(corner);
  }
  /* And the ones that fell. */
  for (let i = 0; i < 2; i++) { const a = rnd() * TAU, d = .5 + rnd() * .7; g.plain(fruit, pose(x + Math.abs(Math.cos(a)) * d, GROUND + .06, z + Math.sin(a) * d, rnd() * 3)); }
}

/* The corner by the north-east door: forked, leaning, and in the sun. */
function bushy(g, t, rnd, which) {
  const { x, z, h } = t, lean = which % 2 ? -1 : 1, top = h * .62;
  g.limb(x, z, [[0, 0, 0, t.r], [.1 * lean, 1, .05, t.r * .8], [.55 * lean, top, .2, t.r * .45]]);
  g.limb(x, z, [[.05 * lean, .75, .02, t.r * .6], [-.35 * lean, 1.6, -.2, t.r * .45], [-.8 * lean, top + .2, -.35, t.r * .25]], { sides: 4, line: false });
  g.limb(x, z, [[.22 * lean, 1.42, .08, t.r * .4], [.9 * lean, 2.26, .5, t.r * .2]], { sides: 3, line: false });
  const R = h * .3;
  for (const [a, b, c, s] of [[.5, top + .5, .15, 1], [-.75, top + .55, -.35, .9], [.95, top - .1, .6, .72], [-.1, top + 1, .1, .8], [-1.2, top - .05, -.1, .62]])
    g.leaves(lump(rnd, g.at.leaf, { n: 6, rx: R * s, ry: R * s * .78, jag: .16, keel: .7 }), pose(x + a * lean * R / 1.1, GROUND + b, z + c * R / 1.1, rnd() * 3), s > .85 ? '#ffffff' : '#eef3e2');
}

/* A bush that is mostly sticks. */
function shrub(g, t, rnd) {
  const { x, z, h, r } = t;
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + rnd(), out = r * (.55 + rnd() * .5), top = h * (.62 + rnd() * .34), ex = Math.cos(a) * out, ez = Math.sin(a) * out;
    g.limb(x, z, [[ex * .12, 0, ez * .12, .028], [ex * .55, top * .6, ez * .55, .022], [ex, top, ez, .012]], { sides: 3, line: i % 2 === 0, tint: '#c9c0b0' });
    if (i !== 4) g.leaves(lump(rnd, g.at.leaf, { n: 4, rx: .3 + rnd() * .12, ry: .22, jag: .3 }), pose(x + ex * .95, GROUND + top + .02, z + ez * .95, rnd() * 3), '#eef3e2');
  }
}

export function addTrees(b) {
  const g = gardener(b), rnd = dice(19), seen = {};
  for (const t of TREES) ({ conifer, pruned, round, bushy, shrub })[t.kind](g, t, rnd, (seen[t.kind] = (seen[t.kind] ?? -1) + 1));

  /* Grass where the hose still reaches: along the kerbs, and thicker in the sunny corner. */
  PLANTERS.forEach((p, k) => {
    const ring = inset(p.points, .42), n = p.id === 'northeast' ? 8 : 4;
    for (let i = 0; i < n; i++) {
      const e = Math.floor(rnd() * ring.length), [ax, az] = ring[e], [bx, bz] = ring[(e + 1) % ring.length], f = rnd(), deep = p.id === 'northeast' ? rnd() * .5 : 0;
      const cx = p.points.reduce((s, q) => s + q[0], 0) / p.points.length, cz = p.points.reduce((s, q) => s + q[1], 0) / p.points.length;
      const x = ax + (bx - ax) * f, z = az + (bz - az) * f;
      g.plain(tuft(rnd, g.at.blade, .2 + rnd() * .16), pose(x + (cx - x) * deep, GROUND, z + (cz - z) * deep));
    }
  });
  addTrees.triangles = g.count;
}
