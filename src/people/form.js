/* What bodies are made of. Like loft() in the engine, but a tube may lie along z, leave an end open, give more of its
   picture to its face, and say where a point of its skin is, so that eyes, ears and hats can be put on it.
     tube(rings, sides, options) → shape, with at(a, v)        disc(rx, ry, sides, rise) → flat shape facing +z
     lens(rx, ry, sides, front, back) → a thin closed shape    card(w, h, options) → a flat picture
     slab(w, h, d) → a box wearing one picture all round       stick(point, lift, options) → matrix
   A shape is what src/engine/shapes.js makes: { pos, uv, nor, soft }. */
import * as THREE from 'three';
import { shape } from '../engine/shapes.js';

export const TAU = Math.PI * 2, RAD = Math.PI / 180;

/* The front half of the way round a head gets this share of its picture. */
const FRONT = .7, BACK = (1 - FRONT) * 2;
/** Where the point `a` of the way round (0 at the seam, .5 opposite it) is on a picture drawn for a face. */
export const spread = a => a < .25 ? a * BACK : a > .75 ? 1 - (1 - a) * BACK : .25 * BACK + (a - .25) * FRONT * 2;

/** rings: [along, radiusA, radiusB = radiusA, centreA = 0, centreB = 0], first to last.
    axis 'y': stacked upwards, radii along x and z, the seam at the back and the middle of the picture in front.
    axis 'z': stacked forwards, radii along x and y, the seam underneath and the middle of the picture on top.
    ends: close [first, last]. warp(side, ring) → factor on the radii. flat: hard edges in the shading. inside: seen from within.
    spin: turned by this many sides, so .5 gives a flat panel in front instead of an edge. The picture stays where it was,
    and only the panel across the seam is stretched. face: the picture is spread() towards its middle.
    at(a, v) → { p, n }: the point `a` of the way round and `v` of the way along, and the way out of the skin there. */
export function tube(rings, sides, { axis = 'y', ends = [true, true], warp = null, spin = 0, face = false, flat = false, inside = false } = {}) {
  const up = axis === 'y', put = up ? (a, b, t) => [a, t, b] : (a, b, t) => [a, b, t], n = rings.length - 1;
  const P = rings.map(([t, ra, rb = ra, ca = 0, cb = 0], j) => Array.from({ length: sides + 1 }, (_, i) => {
    const k = warp ? warp(i % sides, j) : 1, g = (i + spin) / sides * TAU;
    return put(ca - Math.sin(g) * ra * k, cb - Math.cos(g) * rb * k, t);
  }));
  const len = [0];
  for (let j = 1; j <= n; j++) len.push(len[j - 1] + Math.hypot(rings[j][0] - rings[j - 1][0], rings[j][1] - rings[j - 1][1]) + 1e-6);
  const V = len.map(l => l / len[n]), U = i => { const a = i === sides ? 1 : (i + spin) / sides; return face ? spread(a) : a; };
  const s = shape(tri => {
    const put3 = (a, b, c) => up !== inside ? tri(a, b, c) : tri(a, c, b);
    for (let j = 0; j < n; j++) for (let i = 0; i < sides; i++) {
      const A = [...P[j][i], U(i), V[j]], B = [...P[j][i + 1], U(i + 1), V[j]], C = [...P[j + 1][i + 1], U(i + 1), V[j + 1]], D = [...P[j + 1][i], U(i), V[j + 1]];
      put3(A, B, C); put3(A, C, D);
    }
    [[0, 0], [n, 1]].forEach(([j, top]) => {
      if (!ends[top]) return;
      const [t, , , ca = 0, cb = 0] = rings[j], mid = put(ca, cb, t);
      for (let i = 0; i < sides; i++) {
        const a = [...P[j][i], U(i), top], b = [...P[j][i + 1], U(i + 1), top], c = [...mid, (U(i) + U(i + 1)) / 2, top];
        top ? put3(a, b, c) : put3(b, a, c);
      }
    });
  }, { flat });
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  s.at = (a, v) => {
    let j = 0;
    while (j + 1 < n && V[j + 1] < v) j++;
    const f = Math.max(0, Math.min(1, (v - V[j]) / (V[j + 1] - V[j]))), x = ((a % 1 + 1) % 1) * sides - spin, i = ((Math.floor(x) % sides) + sides) % sides, g = x - Math.floor(x);
    const lo = mix(P[j][i], P[j][i + 1], g), hi = mix(P[j + 1][i], P[j + 1][i + 1], g), p = mix(lo, hi, f);
    const e = mix(P[j][i + 1], P[j + 1][i + 1], f), w = mix(P[j][i], P[j + 1][i], f), du = [e[0] - w[0], e[1] - w[1], e[2] - w[2]], dv = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
    const c = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]], l = (Math.hypot(...c) || 1) * (up ? 1 : -1);
    return { p, n: c.map(q => q / l) };
  };
  return s;
}

const rim = (rx, ry, sides) => i => { const g = (i + .5) / sides * TAU; return [Math.sin(g) * rx, Math.cos(g) * ry, 0, .5 + Math.sin(g) * .5, .5 + Math.cos(g) * .5]; };
/** A flat piece facing +z, its picture laid straight on it. rise: the middle stands out by this much. */
export function disc(rx, ry = rx, sides = 6, rise = 0) {
  const at = rim(rx, ry, sides);
  return shape(tri => {
    if (rise) for (let i = 0; i < sides; i++) tri(at(i + 1), at(i), [0, 0, rise, .5, .5]);
    else for (let i = 1; i + 1 < sides; i++) tri(at(0), at(i + 1), at(i));
  });
}
/** Two shallow cones back to back: thin, but closed, so the black line goes round it. The picture is on both faces. */
export function lens(rx, ry = rx, sides = 6, front = .02, back = .01) {
  const at = rim(rx, ry, sides);
  return shape(tri => { for (let i = 0; i < sides; i++) { tri(at(i + 1), at(i), [0, 0, front, .5, .5]); tri(at(i), at(i + 1), [0, 0, -back, .5, .5]); } });
}

/** A flat picture standing upright, facing +z, seen from both sides if you ask. (x, y) is its middle. */
export function card(w, h, { x = 0, y = 0, z = 0, both = false } = {}) {
  const a = [x - w / 2, y - h / 2, z, 0, 0], b = [x + w / 2, y - h / 2, z, 1, 0], c = [x + w / 2, y + h / 2, z, 1, 1], d = [x - w / 2, y + h / 2, z, 0, 1];
  return shape(tri => { tri(a, b, c); tri(a, c, d); if (both) { tri(b, a, d); tri(b, d, c); } }, { flat: true });
}

/** A box w × h × d standing on y = 0, wearing one picture all the way round, like a tube with four sides. */
export const slab = (w, h, d, { taper = 1, ends = [true, true], y = 0 } = {}) =>
  tube([[y, w * Math.SQRT1_2, d * Math.SQRT1_2], [y + h, w * Math.SQRT1_2 * taper, d * Math.SQRT1_2 * taper]], 4, { spin: .5, flat: true, ends });

const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), S = new THREE.Vector3();
/** A matrix that puts something made facing +z onto a point of a skin, looking out of it.
    lift: metres off the skin. front: 0 to 1, how far it turns to face straight ahead instead (down: and that much downwards).
    turn: radians about its own axis. */
export function stick({ p, n }, lift = 0, { front = 0, down = 0, turn = 0, scale = 1 } = {}) {
  Z.set(...n);
  if (front) Z.lerp(X.set(0, -down, 1).normalize(), front).normalize();
  X.set(0, 1, 0).cross(Z);
  if (X.lengthSq() < 1e-6) X.set(1, 0, 0);
  X.normalize(); Y.crossVectors(Z, X);
  const m = new THREE.Matrix4().makeBasis(X, Y, Z);
  if (turn) m.multiply(new THREE.Matrix4().makeRotationZ(turn));
  m.scale(Array.isArray(scale) ? S.set(...scale) : S.setScalar(scale));
  return m.setPosition(p[0] + n[0] * lift, p[1] + n[1] * lift, p[2] + n[2] * lift);
}
