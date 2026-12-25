/* What stands before the lens, asked of a place as it is drawn and without a browser: test/street.test.js (the village), test/round-plain.test.js (the plain). */
import * as THREE from 'three';
import { whole } from '../../src/engine/sieve.js';

/** Every triangle that stays where it is right before the lens: [x, y, z of each corner]. Poles, leaves and railings go away in squares there, and the far country is far. skip(object, material): what else is not asked */
export function triangles(scene, skip = () => false) {
  const T = []; scene.updateMatrixWorld(true);
  scene.traverse(o => {
    const m = [o.material].flat()[0], name = `${o.parent?.name} ${m?.name}`; let far = false; for (let a = o; a; a = a.parent) far ||= /^far|country/.test(a.name);
    if (!o.isMesh || far || m.isShaderMaterial || m.transparent || m.alphaTest || !o.visible || /thin|veil/.test(name) || skip(o, m)) return;
    const P = o.geometry.attributes.position, I = whole(o.geometry), v = new THREE.Vector3();
    for (let i = 0; i + 2 < (I ? I.length : P.count); i += 3) T.push([0, 1, 2].flatMap(k => v.fromBufferAttribute(P, I ? I[i + k] : i + k).applyMatrix4(o.matrixWorld).toArray()));
  });
  return T;
}
export const around = (T, x, z, r = 5.5) => T.filter(t => Math.min(t[0], t[3], t[6]) < x + r && Math.max(t[0], t[3], t[6]) > x - r && Math.min(t[2], t[5], t[8]) < z + r && Math.max(t[2], t[5], t[8]) > z - r);
/** Is a front of one of them between a and b? */
export function hides(list, a, b) {
  const [dx, dy, dz] = b.map((v, i) => v - a[i]);
  return list.some(([ox, oy, oz, x1, y1, z1, x2, y2, z2]) => {
    const ux = x1 - ox, uy = y1 - oy, uz = z1 - oz, vx = x2 - ox, vy = y2 - oy, vz = z2 - oz, qx = dy * vz - dz * vy, qy = dz * vx - dx * vz, qz = dx * vy - dy * vx, det = ux * qx + uy * qy + uz * qz; if (det < 1e-9) return false;
    const tx = a[0] - ox, ty = a[1] - oy, tz = a[2] - oz, u = (tx * qx + ty * qy + tz * qz) / det; if (u < 0 || u > 1) return false;
    const mx = ty * uz - tz * uy, my = tz * ux - tx * uz, mz = tx * uy - ty * ux, v = (dx * mx + dy * my + dz * mz) / det, t = (vx * mx + vy * my + vz * mz) / det; return v >= 0 && u + v <= 1 && t > .02 && t < 1;
  });
}
