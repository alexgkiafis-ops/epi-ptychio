/* Tools for building walls. A wall is described in its own flat space: u runs to the right as you look at it,
   y is up, and d comes out of the wall towards you. */
import * as THREE from 'three';
import { block, placed, shape } from '../engine/shapes.js';
import { facing } from './layout.js';
import { force, split } from './light.js';

/** Metres of wall that one picture of plaster covers. */
export const TILE = 2.56;

/** A wall that looks towards `face` and stands at x or z = c. span(a, b): a stretch given on the map, as [u0, u1]. */
export function site(face, c) {
  const [fx, fz] = facing[face], sign = fz || -fx;
  const at = new THREE.Matrix4().makeBasis(new THREE.Vector3(fz, 0, -fx), new THREE.Vector3(0, 1, 0), new THREE.Vector3(fx, 0, fz)).setPosition(fx ? c : 0, 0, fz ? c : 0);
  return { at, face, sign, u: a => a * sign, span: (a, b) => sign > 0 ? [a, b] : [-b, -a] };
}

/** Rectangle on the wall. uv: [u0, v0, u1, v1] of a picture, or nothing for plaster that runs on from its neighbours. */
export const rect = (u0, u1, y0, y1, d = 0, uv) => shape(tri => {
  const [a, b, c, e] = uv ?? [u0 / TILE, y0 / TILE, u1 / TILE, y1 / TILE];
  tri([u0, y0, d, a, b], [u1, y0, d, c, b], [u1, y1, d, c, e]); tri([u0, y0, d, a, b], [u1, y1, d, c, e], [u0, y1, d, a, e]);
}, { flat: true });

/** Any four corners, anticlockwise as seen from the front. Each is [x, y, z]. */
export const quad = (a, b, c, d, [u0, v0, u1, v1] = [0, 0, 1, 1]) => shape(tri => {
  tri([...a, u0, v0], [...b, u1, v0], [...c, u1, v1]); tri([...a, u0, v0], [...c, u1, v1], [...d, u0, v1]);
}, { flat: true });

/** A box of plaster on the wall, without its back. */
export const lump = (u0, u1, y0, y1, d0, d1, skip = '') => block(u0, u1, y0, y1, d0, d1, { size: TILE, skip: 'z' + skip });

/** A thin board with a picture on its front. Its edges take the colour of the picture's first corner. */
export const board = (u0, u1, y0, y1, d0, d1, [a, b, c, e]) => shape(tri => {
  const k = [a + (c - a) * .02, b + (e - b) * .02], P = (u, y, d) => [u, y, d, ...k];
  tri([u0, y0, d1, a, b], [u1, y0, d1, c, b], [u1, y1, d1, c, e]); tri([u0, y0, d1, a, b], [u1, y1, d1, c, e], [u0, y1, d1, a, e]);
  for (const [p, q, r, s] of [[[u0, y1], [u1, y1], 0, 0], [[u1, y0], [u0, y0], 0, 0], [[u1, y0], [u1, y1], 1, 0], [[u0, y1], [u0, y0], 1, 0]]) {
    const A = P(p[0], p[1], d1), B = P(q[0], q[1], d1), D = P(q[0], q[1], d0), E = P(p[0], p[1], d0);
    r ? (tri(A, D, B), tri(A, E, D)) : (tri(A, B, D), tri(A, D, E));
  }
}, { flat: true });

/** Plaster between y0 and y1 with openings that start at the floor: [{ u0, u1, top }], in any order.
    The plaster laps a finger's width over each opening, and the piece over an opening laps over its neighbours,
    so no light shows through where pieces meet. */
export function pierced(u0, u1, y0, y1, holes) {
  const lip = .015, list = holes.filter(h => h.u1 > u0 && h.u0 < u1).map(h => ({ u0: h.u0 + lip, u1: h.u1 - lip, top: h.top - lip })).sort((a, b) => a.u0 - b.u0), parts = [];
  let u = u0;
  for (const h of list) {
    if (h.u0 > u) parts.push(rect(u, h.u0, y0, y1));
    if (h.top < y1) parts.push(rect(Math.max(u0, h.u0 - .04), Math.min(u1, h.u1 + .04), h.top, y1, .003));
    u = Math.max(u, h.u1);
  }
  if (u < u1) parts.push(rect(u, u1, y0, y1));
  return join(parts);
}

export const join = shapes => ({ pos: shapes.flatMap(s => s.pos), uv: shapes.flatMap(s => s.uv), nor: shapes.flatMap(s => s.nor), soft: shapes.flatMap(s => s.soft) });

/* Past these lines, in metres, things are far enough away for haze. Inside them nobody could tell: with it, one pixel in 1,500
   changes by more than 2 steps of 255 (504 views from all over the yard). */
const CLEAR = { x: 17, z: 14 };
const beyond = ({ pos }) => { for (let i = 0; i < pos.length; i += 3) if (Math.abs(pos[i]) > CLEAR.x || Math.abs(pos[i + 2]) > CLEAR.z) return true; return false; };

/** Adds shapes to a batch with the yard's light. Outside the yard, material.userData.hazy is used instead, if there is one.
    light: 'auto' cuts the shape along the two big shadows; 'sun' or 'shade' says which it is; 'none' leaves the colour alone. */
export function mason(b) {
  const put = (s, material, o) => { add.triangles += s.pos.length / 9 * (o.line ? 2 : 1); b.add(s, material, o); };
  const add = (s, material, { at, tint, light = 'auto', line } = {}) => {
    const w = at ? placed(s, at) : s;
    if (material.userData.hazy && beyond(w)) material = material.userData.hazy;
    if (light === 'none') put(w, material, { tint, line, lit: false });
    else if (light === 'auto') split(w).forEach((part, i) => { if (part.pos.length) { force(!i); put(part, material, { tint, line }); } });
    else { force(light === 'shade'); put(w, material, { tint, line }); }
    force(null);
  };
  /** How many triangles have gone in, outlines included: the yard has a budget (docs/tech.md). */
  add.triangles = 0;
  return add;
}
