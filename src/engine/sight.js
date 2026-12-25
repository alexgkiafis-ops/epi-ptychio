/* What stands between two points as the eye sees it, and not as the feet feel it: boards, roofs, sails and leaves are in nobody's way,
   so physics.js knows nothing of them, but a face behind one of them is hidden. For whoever talks (reveal in src/main.js, free in shot.js).

     const blocks = gather(scene, a, b, skip)   the triangles round the way from a to b, { x, y, z } each, with ROUND metres to every side:
                                                as they stand at this moment, in one list. skip: roots that hide nothing (the player, the speaker)
     blocks(ex, ey, ez, x, y, z, short)         → true if one of them is in the way. short: metres at the end that do not count
     blocks.count                               how many there are

   One look over the scene when somebody begins to talk, a millisecond or two; after that a question costs a few hundred triangles.
   What one can see through (transparent, or cut out like leaves), and what is no mesh, is not in it. A face that is not drawn from there hides nothing.
   Nor is the far country: it is drawn before all else and never stands before anything (country.js). */
import { whole } from './sieve.js';

const ROUND = 6.5, HIGH = 4.6, LOW = .4;   /* metres round the way, and over it: as far as the camera goes. LOW: what lies on the ground hides no head */

export function gather(scene, a, b, skip = []) {
  const x0 = Math.min(a.x, b.x) - ROUND, x1 = Math.max(a.x, b.x) + ROUND, y0 = Math.min(a.y, b.y) + LOW, y1 = Math.max(a.y, b.y) + HIGH, z0 = Math.min(a.z, b.z) - ROUND, z1 = Math.max(a.z, b.z) + ROUND;
  let T = new Float32Array(9 * 1024), S = new Uint8Array(1024), n = 0;   /* S: 1 seen from the front, 2 from behind, 3 both */
  const m = new Float64Array(16), P = new Float64Array(9);
  /** All triangles of a geometry, moved by m. */
  function take(geometry, side) {
    const at = geometry.attributes.position, A = at.array, step = at.data?.stride ?? at.itemSize, off = at.offset ?? 0, I = whole(geometry), all = geometry.userData.whole;   /* all: what of it is in the picture at this moment does not matter (sieve.js) */
    const from = all ? 0 : geometry.drawRange.start, to = Math.min(I ? I.length : at.count, all ? Infinity : from + geometry.drawRange.count);
    /* turned inside out by its matrix */
    const flip = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]) < 0;
    const sees = side === 2 ? 3 : (side === 1) !== flip ? 2 : 1;
    for (let i = from; i + 2 < to; i += 3) {
      for (let k = 0; k < 3; k++) {
        const v = (I ? I[i + k] : i + k) * step + off, x = A[v], y = A[v + 1], z = A[v + 2];
        P[k * 3] = m[0] * x + m[4] * y + m[8] * z + m[12]; P[k * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; P[k * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      }
      if (P[0] < x0 && P[3] < x0 && P[6] < x0 || P[0] > x1 && P[3] > x1 && P[6] > x1 || P[2] < z0 && P[5] < z0 && P[8] < z0 || P[2] > z1 && P[5] > z1 && P[8] > z1 || P[1] < y0 && P[4] < y0 && P[7] < y0 || P[1] > y1 && P[4] > y1 && P[7] > y1) continue;
      if (n === S.length) { const t = new Float32Array(T.length * 2), s = new Uint8Array(S.length * 2); t.set(T); s.set(S); T = t; S = s; }
      T.set(P, n * 9); S[n++] = sees;
    }
  }
  function visit(o) {
    if (!o.visible || o.name === 'country' || skip.includes(o)) return;
    const material = Array.isArray(o.material) ? o.material[0] : o.material;
    if (o.isMesh && material && material.visible !== false && !material.transparent && !material.alphaTest && material.depthTest !== false && material.depthWrite !== false && o.geometry.attributes.position) {
      const g = o.geometry, W = o.matrixWorld.elements;
      if (!g.boundingSphere) g.computeBoundingSphere();
      const { center: c, radius } = g.boundingSphere;
      /** Is the ball round it anywhere near? */
      const near = () => {
        const x = m[0] * c.x + m[4] * c.y + m[8] * c.z + m[12], z = m[2] * c.x + m[6] * c.y + m[10] * c.z + m[14], r = radius * Math.sqrt(Math.max(m[0] ** 2 + m[1] ** 2 + m[2] ** 2, m[4] ** 2 + m[5] ** 2 + m[6] ** 2, m[8] ** 2 + m[9] ** 2 + m[10] ** 2));
        return x + r > x0 && x - r < x1 && z + r > z0 && z - r < z1;
      };
      if (o.isInstancedMesh) {
        const M = o.instanceMatrix.array;
        for (let i = 0; i < o.count; i++) {
          for (let k = 0; k < 4; k++) for (let r = 0; r < 4; r++) m[k * 4 + r] = W[r] * M[i * 16 + k * 4] + W[4 + r] * M[i * 16 + k * 4 + 1] + W[8 + r] * M[i * 16 + k * 4 + 2] + W[12 + r] * M[i * 16 + k * 4 + 3];
          if (near()) take(g, material.side);
        }
      } else { m.set(W); if (near()) take(g, material.side); }
    }
    for (const child of o.children) visit(child);
  }
  visit(scene);

  const blocks = (ex, ey, ez, x, y, z, short = 0) => {
    const dx = x - ex, dy = y - ey, dz = z - ez, d = Math.hypot(dx, dy, dz), end = 1 - short / d;
    if (end <= 0) return false;
    for (let i = 0, p = 0; i < n; i++, p += 9) {
      const ax = T[p], ay = T[p + 1], az = T[p + 2], ux = T[p + 3] - ax, uy = T[p + 4] - ay, uz = T[p + 5] - az, vx = T[p + 6] - ax, vy = T[p + 7] - ay, vz = T[p + 8] - az;
      const qx = dy * vz - dz * vy, qy = dz * vx - dx * vz, qz = dx * vy - dy * vx, det = ux * qx + uy * qy + uz * qz;
      if (Math.abs(det) < 1e-9 || !(S[i] & (det > 0 ? 1 : 2))) continue;
      const k = 1 / det, tx = ex - ax, ty = ey - ay, tz = ez - az, u = (tx * qx + ty * qy + tz * qz) * k;
      if (u < 0 || u > 1) continue;
      const wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux, v = (dx * wx + dy * wy + dz * wz) * k;
      if (v < 0 || u + v > 1) continue;
      const t = (vx * wx + vy * wy + vz * wz) * k;
      if (t > .001 && t < end) return true;
    }
    return false;
  };
  blocks.count = n;
  return blocks;
}
