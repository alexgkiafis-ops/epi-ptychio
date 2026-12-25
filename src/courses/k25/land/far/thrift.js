/* What makes the far country cheap on a weak computer, where every thing that is drawn costs as much as some hundred triangles, and a dot that reads a picture
   twice as much as one that does not. country.js and far/index.js ask here.
     grained(shape, box, off)   does one see the fine pattern of the ground on it: has it any, and is it near enough to the region that lies round off
     bald(material)             the same material without the pattern: what had one is as much darker as the pattern is on the average.
                                The air is mixed in at the corners, so nothing is left to do for a dot
     join(chunks, names, name)  things of one material that stand still and that one sees together become one, in the place of the first     fused(shapes)  the shape of it
     front(object, self)        leaves out the triangles that turn their back to every place where the eye can be: FROM. In the coast and in the plain even to HOME, and in the plain also
                                those that are thinner than half a dot from all of it (FINE)
     turned(objects, self, x)   every frame: is he still at HOME, or do they need all of FROM again. x: of the eye, in the country
     FROM, eyes(self)           those places, and the eight corners of each */
import * as THREE from 'three';

/** Where the eye can be in each region, [x0, x1, z0, z1] in the metres of the country, with all rides: the boat of the tower is already in the coast from the
    middle of the bay on. Up to 170 m high, for the stairs of the tower. A camera that leaves its box sees holes. */
export const FROM = { coast: [-480, 135, -140, 62], plain: [-560, 135, -240, 62], mountain: [-720, -120, -240, 20], plateau: [-860, -420, -240, 20], tower: [-900, -400, -240, 60] };
/** And where he is as long as he walks. Who leaves it by boat gets the rest of the triangles on the way (turned). */
const HOME = { coast: [-150, 135, -140, 62], plain: [-150, 48, -178, -38] };
/** From the plain one sees the village, the bay and three towns at once, and most of it is far off. What is thinner than that many dots of a picture of 360 lines (346 dots for a metre at one
    metre) from the nearest place where he walks is left out there: it would only glitter. */
const FINE = { plain: .42 }, DOTS = 346;
export const eyes = (self, from = FROM) => { const [x0, x1, z0, z1] = from[self] ?? [-900, 135, -240, 62]; return [x0, x1].flatMap(x => [1, from === HOME && self === 'plain' ? 34 : 170].flatMap(y => [z0, z1].map(z => [x, y, z]))); };

const NEAR = 230, MEAN = '.958', KEPT = new Map();
export function grained(shape, off) {
  const uv = shape.attributes.uv?.array ?? [], at = shape.boundingBox ?? (shape.computeBoundingBox(), shape.boundingBox);
  const dx = Math.max(at.min.x - off.x, off.x - at.max.x, 0), dz = Math.max(at.min.z - off.z, off.z - at.max.z, 0); if (Math.hypot(dx, dz) > NEAR) return false;
  shape.userData.grain ??= uv.some(v => Math.abs(v - .01) > 1e-4 && v < 900);
  return shape.userData.grain;
}
export function bald(material) {
  const m = material.clone(), put = (a, b) => { if (!m.vertexShader.includes(a)) throw new Error(`thrift.js does not know the far shader any more: «${a}»`); m.vertexShader = m.vertexShader.replace(a, b); };
  Object.assign(m.uniforms, material.uniforms); m.name = material.name;
  put('varying vec3 c, a; varying float h; varying vec2 g;', 'varying vec3 c; vec3 a; float h;'); put('g = uv;', `if (abs(uv.x - .01) + abs(uv.y - .01) > .001 && uv.x < 900.) c *= ${MEAN}; c += a;`);
  m.fragmentShader = 'varying vec3 c; void main() { gl_FragColor = vec4(c, 1.); }';
  return m;
}
export function join(chunks, names, name) {
  const all = chunks.filter(c => names.includes(c.object.name)), [first] = all; if (all.length < 2) return;
  first.object.geometry = fused(all.map(c => c.object.geometry)); first.object.name = name;
  for (const c of all.slice(1)) { c.object.removeFromParent(); chunks.splice(chunks.indexOf(c), 1); }
}
/** One shape of many that wear the same material. */
export function fused(shapes) {
  const key = shapes.map(g => g.uuid).join();
  if (!KEPT.has(key)) {
    const g = new THREE.BufferGeometry(), index = []; let from = 0;
    for (const q of shapes) { for (const i of q.index.array) index.push(i + from); from += q.attributes.position.count; }
    for (const [n, a] of Object.entries(shapes[0].attributes)) { const out = new Float32Array(from * a.itemSize); let at = 0; for (const q of shapes) { const { array } = q.attributes[n]; out.set(array, at); at += array.length; } g.setAttribute(n, new THREE.BufferAttribute(out, a.itemSize)); }
    g.setIndex(from < 65536 ? new THREE.BufferAttribute(Uint16Array.from(index), 1) : new THREE.BufferAttribute(Uint32Array.from(index), 1)); g.computeBoundingSphere(); KEPT.set(key, g);
  }
  return KEPT.get(key);
}
const TURNED = new Map();
function facing(g, self, from) {
  const key = `${g.uuid} ${self} ${from === HOME}`; if (TURNED.has(key)) return TURNED.get(key);
  const q = g.attributes.position.array, all = g.index.array, kept = [], places = eyes(self, from), fine = from === HOME ? FINE[self] : 0, [hx0, hx1, hz0, hz1] = HOME[self] ?? [];
  /* its height over its longest side, in dots, from as near as he gets */
  const thin = (a, b, c, area) => { const long = Math.sqrt(Math.max(...[[a, b], [b, c], [c, a]].map(([i, j]) => (q[i] - q[j]) ** 2 + (q[i + 1] - q[j + 1]) ** 2 + (q[i + 2] - q[j + 2]) ** 2))), x = (q[a] + q[b] + q[c]) / 3, z = (q[a + 2] + q[b + 2] + q[c + 2]) / 3; return area / long * DOTS / Math.max(1, Math.hypot(Math.max(hx0 - x, 0, x - hx1), Math.max(hz0 - z, 0, z - hz1))) < fine; };
  for (let i = 0; i < all.length; i += 3) {
    const a = all[i] * 3, b = all[i + 1] * 3, c = all[i + 2] * 3, x = q[a], y = q[a + 1], z = q[a + 2], ex = q[b] - x, ey = q[b + 1] - y, ez = q[b + 2] - z, fx = q[c] - x, fy = q[c + 1] - y, fz = q[c + 2] - z;
    const nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; if (places.some(e => nx * (e[0] - x) + ny * (e[1] - y) + nz * (e[2] - z) > 0) && !(fine && thin(a, b, c, Math.hypot(nx, ny, nz)))) kept.push(all[i], all[i + 1], all[i + 2]);
  }
  const out = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) out.setAttribute(n, a);
  out.setIndex(new THREE.BufferAttribute(all.constructor.from(kept), 1)); if (!g.boundingBox) g.computeBoundingBox(); out.boundingSphere = g.boundingSphere; out.boundingBox = g.boundingBox; TURNED.set(key, out);
  return out;
}
export function front(object, self) {
  const g = object.geometry; if (!g.index) return;
  object.userData.wide = facing(g, self, FROM); object.geometry = object.userData.home = HOME[self] ? facing(g, self, HOME) : object.userData.wide;
}
export function turned(objects, self, x) {
  const at = HOME[self]; if (!at) return; const home = x > at[0] && x < at[1];
  for (const o of objects) if (o.userData.wide) o.geometry = home ? o.userData.home : o.userData.wide;
}
