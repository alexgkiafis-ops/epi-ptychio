/* Triangles that meet share their corners: the same picture from less than half the data. */
import * as THREE from 'three';

/** attributes: { name: [list, size, Type = Float32Array, normalized = false] }, three corners for each triangle.
    Corners that agree in everything, to a tenth of a millimetre, become one. Returns the geometry. */
export function share(attributes) {
  const all = Object.entries(attributes).map(([name, [list, size, Type = Float32Array, normalized = false]]) => ({ name, list, size, Type, normalized }));
  const n = all[0].list.length / all[0].size, wide = all.reduce((sum, a) => sum + a.size, 0), rows = new Int32Array(n * wide);
  let from = 0;
  for (const { list, size } of all) {
    for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) rows[i * wide + from + k] = Math.round(list[i * size + k] * 1e4);
    from += size;
  }
  const room = 2 ** Math.ceil(Math.log2(n * 2 + 1)), table = new Int32Array(room).fill(-1), index = new Uint32Array(n), first = [];
  for (let i = 0; i < n; i++) {
    const at = i * wide;
    let h = 0;
    for (let k = 0; k < wide; k++) { h = Math.imul(h ^ rows[at + k], 0x9e3779b1); h ^= h >>> 15; }
    for (let s = h & (room - 1); ; s = (s + 1) & (room - 1)) {
      const u = table[s];
      if (u < 0) { table[s] = index[i] = first.length; first.push(i); break; }
      let k = 0;
      for (const other = first[u] * wide; k < wide && rows[other + k] === rows[at + k];) k++;
      if (k === wide) { index[i] = u; break; }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const { name, list, size, Type, normalized } of all) {
    const out = new Type(first.length * size);
    first.forEach((i, j) => { for (let k = 0; k < size; k++) out[j * size + k] = list[i * size + k]; });
    g.setAttribute(name, new THREE.BufferAttribute(out, size, normalized));
  }
  g.setIndex(new THREE.BufferAttribute(first.length < 65536 ? Uint16Array.from(index) : index, 1));
  return g;
}
