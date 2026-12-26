/* What makes the far country cheap on a weak computer, where every thing that is drawn costs as much as some hundred triangles, and a dot that reads a picture
   twice as much as one that does not. country.js and far/index.js ask here.
     grained(shape, off, reach)   does one see the fine pattern of the ground on it: has it any, and is it near enough to the region that lies round off
     bald(material)             the same material without the pattern: what had one is as much darker as the pattern is on the average.
                                The air is mixed in at the corners, so nothing is left to do for a dot
     join(chunks, is, name)     things of one material that stand still become one, in the place of the first. is(object): does it belong to them? What of it one sees
                                is for engine/sieve.js: nothing has to be kept apart because it lies on another side, nor because it stands in for a region (userData.of goes along)
     FROM, eyes(self)           where the eye can be in each region, and the eight corners of that: what turns its back to all of it is not even built (south.js) */
import * as THREE from 'three';

/** Where the eye can be in each region, [x0, x1, z0, z1] in the metres of the country, with all rides: the boat of the tower is already in the coast from the
    middle of the bay on. Up to 170 m high, for the stairs of the tower. A camera that leaves its box sees holes. */
export const FROM = { town: [-130, 45, -372, -150], wheel: [26, 254, -162, -35], coast: [-480, 135, -140, 62], plain: [-560, 135, -240, 62], mountain: [-720, -120, -240, 20], plateau: [-860, -420, -240, 20], tower: [-900, -400, -240, 60] };
export const eyes = (self, from = FROM) => { const [x0, x1, z0, z1] = from[self] ?? [-900, 135, -240, 62]; return [x0, x1].flatMap(x => [1, 170].flatMap(y => [z0, z1].map(z => [x, y, z]))); };

const NEAR = 230, MEAN = '.958', KEPT = new Map();
export function grained(shape, off, reach = 1) {
  const uv = shape.attributes.uv?.array ?? [], at = shape.boundingBox ?? (shape.computeBoundingBox(), shape.boundingBox);
  const dx = Math.max(at.min.x - off.x, off.x - at.max.x, 0), dz = Math.max(at.min.z - off.z, off.z - at.max.z, 0); if (Math.hypot(dx, dz) > NEAR * reach) return false;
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
export function join(chunks, is, name) {
  const all = chunks.filter(c => is(c.object)), [first] = all; if (all.length < 2) return;
  const key = all.map(c => c.object.geometry.uuid).join();
  if (!KEPT.has(key)) {
    const g = new THREE.BufferGeometry(), index = []; let from = 0;
    for (const { object: { geometry: q } } of all) { for (const i of q.index.array) index.push(i + from); from += q.attributes.position.count; }
    for (const [n, a] of Object.entries(first.object.geometry.attributes)) { const out = new Float32Array(from * a.itemSize); let at = 0; for (const c of all) { const { array } = c.object.geometry.attributes[n]; out.set(array, at); at += array.length; } g.setAttribute(n, new THREE.BufferAttribute(out, a.itemSize)); }
    g.setIndex(from < 65536 ? new THREE.BufferAttribute(Uint16Array.from(index), 1) : new THREE.BufferAttribute(Uint32Array.from(index), 1)); g.computeBoundingSphere(); KEPT.set(key, g);
    /* and whose stand-in each triangle is (userData.of, engine/sieve.js) */
    if (all.some(c => c.object.geometry.userData.of)) g.userData.of = Uint8Array.from(all.flatMap(({ object: { geometry: q } }) => [...(q.userData.of ?? new Uint8Array(q.index.count / 3))]));
  }
  first.object.geometry = KEPT.get(key); first.object.name = name;
  for (const c of all.slice(1)) { c.object.removeFromParent(); chunks.splice(chunks.indexOf(c), 1); }
}
