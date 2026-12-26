/* A little mason's kit. House fronts are made in their own metres. The same transform takes both the pieces and what one can bump into
   to the street, even along the bends. The sink is the plain's createStill, so there is one mesh per material, including the ink. */
import * as THREE from 'three';
import { block, loft, pose, shape } from '../../../engine/shapes.js';
import { poly } from '../../../engine/physics.js';

export const INK = '#32202c', OAK = '#99502e', GOLD = '#ffc04b', MILK = '#fff2cd', BLUE = '#285a75', RED = '#b03428';
export const quad = (a, b, c, d, [u, v, r, t] = [0, 0, 1, 1]) => shape(tri => {
  tri([...a, u, v], [...b, r, v], [...c, r, t]); tri([...a, u, v], [...c, r, t], [...d, u, t]);
}, { flat: true });
export const face = (x, y, z, w, h, uv) => quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], uv);
export const paving = (a, b, c, d, y, size = 2) => quad([a, y, d], [b, y, d], [b, y, c], [a, y, c], [a / size, -d / size, b / size, -c / size]);
const shear = k => new THREE.Matrix4().makeShear(0, k, 0, 0, 0, 0);
export function tools(b, mat, solids, at = pose(), far = 0, stats = { n: 0 }, uv = {}, whole = 0) {
  const put = (s, tint = '#ffffff', m = 'plain', line = false, reach = far, lit = true, size = whole) => {
    b.add(s, mat[m], { tint, at, line, reach, lit, whole: size }); stats.n += s.pos.length / 9 * (line ? 2 : 1);
  };
  const rect = (x, y, z, w, h, d, tint, m, line, reach, skip = '', size = 3, span) => put(block(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, { size, skip }), tint, m, line, reach, true, span);
  const round = (x, y, z, rings, n, tint, line, reach, span) => put(loft(rings.map(([h, r, d = r]) => [h + y, r, d, x, z]), n, true), tint, 'plain', line, reach, true, span);
  const xyz = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(at).toArray();
  const solid = (x, y, z, w, h, d, more) => {
    const points = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => { const [a, , c] = xyz(x + i * w / 2, y, z + j * d / 2); return [a, c]; });
    const low = xyz(x, y, z)[1]; solids.push(poly(points, low, low + h, more));
  };
  const move = (m, r = far, size = whole) => tools(b, mat, solids, at.clone().multiply(m), r, stats, uv, size);
  const turn = (x, y, z, yaw = 0, r = far, size) => move(pose(x, y, z, yaw), r, size);
  const street = ({ x, z, k }) => move(pose(x, 0, z).multiply(shear(k)));
  const beam = (a, c, size, tint, m, reach, skip) => {
    const d = new THREE.Vector3(...c).sub(new THREE.Vector3(...a)), mid = a.map((v, i) => (v + c[i]) / 2), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    move(new THREE.Matrix4().makeRotationFromQuaternion(q).setPosition(...mid)).rect(0, -d.length() / 2, 0, size, d.length(), size, tint, m, false, reach, skip);
  };
  const parts = (items, r = far, span) => { for (const p of items) put(p.s, p.tint, p.m, p.line, p.fine ? p.fine === true ? 18 : p.fine : r, p.lit, p.fine ? 0 : span); };
  const pic = (name, x, y, z, w, h, tint, reach = far, m = 'ink', lit = true) => put(face(x, y, z, w, h, uv[name]), tint, m, false, reach, lit);
  return { put, parts, pic, uv, solid, xyz, rect, round, beam, move, turn, street, stats };
}

/** A straight flight, going north. The undersides of a free stair are real too. The first six feet headroom let one pass underneath. */
export function flight(t, width, length, height, { open = false, wood = false, inset = 0, n = Math.ceil(height / .2) } = {}) {
  /* Keep the full width of a stair legible between the houses, even on steep flights with shallow treads.
     A free flight has to hold its silhouette from end to end. */
  const w = width / 2, step = length / n, dh = height / n, tint = wood ? '#cf8950' : '#f1cc98', m = wood ? 'plank' : 'flag';
  const span = open ? length : Math.max(width * .6, Math.sqrt(width * (step + dh)));
  for (let i = 0; i < n; i++) {
    const z = -i * step, y = (i + 1) * dh, bottom = open ? Math.max(0, y - .38) : 0;
    t.solid(0, bottom, z - step / 2, width, y - bottom, step, { surface: wood ? 'wood' : 'stone' });
    /* Only the exposed part of the last tread. Its solid can run into the landing. */
    t.put(paving(-w, w, z - step + (i === n - 1 ? inset : 0), z, y, 2), tint, m, false, 0, true, span);
    t.put(face(0, i * dh, z, width, dh, [0, 0, width / 2, .14]), wood ? OAK : '#ba8663', m, false, 0, true, span);
  }
  /* The stringers close the saw teeth. */
  for (const s of [-1, 1]) {
    const x = s * w, side = s > 0;
    const a = [x, 0, 0], b = [x, open ? height - .48 : 0, -length], c = [x, height + dh, -length], d = [x, dh, 0];
    t.put(quad(...(side ? [a, b, c, d] : [b, a, d, c]), [0, 0, length / 3, open ? .25 : height / 3]), wood ? OAK : '#cda784', wood ? 'plank' : 'stone');
  }
  if (open) t.put(quad([-w, 0, 0], [-w, height - .48, -length], [w, height - .48, -length], [w, 0, 0]), '#91674f', m);
}
