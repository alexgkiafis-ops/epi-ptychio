/* Low-poly shapes as plain arrays, so they can be merged before they reach the graphics card.
   A shape is { pos, uv, nor, soft }: flat arrays, three corners per triangle, no index.
   nor is the shading normal. soft is averaged over touching corners and is used to grow the outline. */
import * as THREE from 'three';

const TAU = Math.PI * 2;

/** Build a shape from triangles: tri([x, y, z, u, v] × 3). flat: hard edges in the shading. */
export function shape(emit, { flat = false } = {}) {
  const pos = [], uv = [], raw = [], key = [], sum = new Map();
  emit((...v) => {
    const [a, b, c] = v, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (Math.hypot(...n) < 1e-7) return;
    for (const p of v) {
      pos.push(p[0], p[1], p[2]); uv.push(p[3], p[4]); raw.push(n);
      const k = `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)},${Math.round(p[2] * 1e4)}`, s = sum.get(k) ?? [0, 0, 0];
      s[0] += n[0]; s[1] += n[1]; s[2] += n[2];
      key.push(k); sum.set(k, s);
    }
  });
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  const soft = key.flatMap(k => unit(sum.get(k)));
  return { pos, uv, nor: flat ? raw.flatMap(unit) : soft, soft };
}

/** Which way every corner of a shape goes so that each face beside it moves out by one: for a black edge that is as wide everywhere as it was asked to be, and a
    whole dot wide far away. soft is only the way between the faces, and the larger face pulls it to its side: the upper edge of a long wall gets a quarter of
    its line, which then breaks into dashes. Never further than twice. */
export function outward({ pos }) {
  const key = [], at = new Map(), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  for (let i = 0; i < pos.length; i += 9) {
    const e = [0, 1, 2].map(k => pos[i + 3 + k] - pos[i + k]), f = [0, 1, 2].map(k => pos[i + 6 + k] - pos[i + k]), n = unit([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]);
    for (const c of [0, 3, 6]) { const id = [0, 1, 2].map(k => Math.round(pos[i + c + k] * 1e4)).join(), all = at.get(id) ?? []; key.push(id); at.set(id, all); if (!all.some(m => dot(m, n) > .999)) all.push(n); }
  }
  const out = new Map([...at].map(([id, all]) => { const way = unit(all.reduce((s, n) => s.map((v, k) => v + n[k]), [0, 0, 0])), least = Math.max(.5, Math.min(...all.map(n => dot(n, way)))); return [id, way.map(v => v / least)]; }));
  return key.flatMap(id => out.get(id));
}

/** Rings stacked along y, each [y, radiusX, radiusZ, centreX, centreZ]. */
export function loft(rings, sides, flat = false) {
  const P = rings.map(([y, rx, rz = rx, cx = 0, cz = 0]) =>
    Array.from({ length: sides + 1 }, (_, i) => [cx - Math.sin(i / sides * TAU) * rx, y, cz - Math.cos(i / sides * TAU) * rz]));
  const len = [0];
  for (let j = 1; j < rings.length; j++) len.push(len[j - 1] + Math.hypot(rings[j][0] - rings[j - 1][0], rings[j][1] - rings[j - 1][1]));
  const V = len.map(l => l / len[len.length - 1]);
  return shape(tri => {
    for (let j = 0; j + 1 < P.length; j++) for (let i = 0; i < sides; i++) {
      const u = i / sides, w = (i + 1) / sides;
      const A = [...P[j][i], u, V[j]], B = [...P[j][i + 1], w, V[j]], C = [...P[j + 1][i + 1], w, V[j + 1]], D = [...P[j + 1][i], u, V[j + 1]];
      tri(A, B, C); tri(A, C, D);
    }
    [[0, 0], [P.length - 1, 1]].forEach(([j, top]) => {
      const [y, , , cx = 0, cz = 0] = rings[j];
      for (let i = 0; i < sides; i++) {
        const a = [...P[j][i], i / sides, top], b = [...P[j][i + 1], (i + 1) / sides, top], c = [cx, y, cz, (i + .5) / sides, top];
        top ? tri(a, b, c) : tri(b, a, c);
      }
    });
  }, { flat });
}

/** Box between two corners. The texture covers `size` metres, or the whole face with size 0.
    skip: faces to leave out, any of 'x X y Y z Z' (small letter: the low side). */
export function block(x0, x1, y0, y1, z0, z1, { size = 1, skip = '' } = {}) {
  const m = v => size ? v / size : null;
  return shape(tri => {
    const face = (name, a, b, c, d, w, h) => {
      if (skip.includes(name)) return;
      const u = m(w) ?? 1, v = m(h) ?? 1;
      tri([...a, 0, 0], [...b, u, 0], [...c, u, v]); tri([...a, 0, 0], [...c, u, v], [...d, 0, v]);
    };
    const W = x1 - x0, H = y1 - y0, D = z1 - z0;
    face('Z', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], W, H);
    face('z', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], W, H);
    face('X', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], D, H);
    face('x', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], D, H);
    face('Y', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], W, D);
    face('y', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], W, D);
  }, { flat: true });
}

const v = new THREE.Vector3(), nm = new THREE.Matrix3();
/** How far a wall of that thickness goes to its left at each point [x, z] of its line, as [dx, dz], and to its right the other way: where it turns, its two pieces
    meet as the corner of a frame does, and neither shows its end. */
export function mitre(points, thick) {
  const across = i => { const [[ax, az], [bx, bz]] = [points[i], points[i + 1]], l = Math.hypot(bx - ax, bz - az); return [-(bz - az) / l, (bx - ax) / l]; };
  return points.map((_, i) => { const p = across(Math.max(0, i - 1)), q = across(Math.min(points.length - 2, i)), k = thick / 2 / (1 + p[0] * q[0] + p[1] * q[1]); return [(p[0] + q[0]) * k, (p[1] + q[1]) * k]; });
}

/** A moved copy of a shape. */
export function placed(s, matrix) {
  nm.getNormalMatrix(matrix);
  const turn = list => { const out = []; for (let i = 0; i < list.length; i += 3) { v.fromArray(list, i).applyMatrix3(nm).normalize(); out.push(v.x, v.y, v.z); } return out; };
  const pos = [];
  for (let i = 0; i < s.pos.length; i += 3) { v.fromArray(s.pos, i).applyMatrix4(matrix); pos.push(v.x, v.y, v.z); }
  return { pos, uv: s.uv, nor: turn(s.nor), soft: turn(s.soft) };
}

const e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), k = new THREE.Vector3();
/** Position, rotation (radians, applied y last) and scale in one matrix. */
export function pose(x = 0, y = 0, z = 0, ry = 0, scale = 1, rx = 0, rz = 0) {
  e.set(rx, ry, rz, 'YXZ');
  return new THREE.Matrix4().compose(p.set(x, y, z), q.setFromEuler(e), Array.isArray(scale) ? k.set(...scale) : k.setScalar(scale));
}
