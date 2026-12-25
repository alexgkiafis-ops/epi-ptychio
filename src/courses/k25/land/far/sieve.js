/* Few things to draw, and in each of them only what is in the picture. A place that is cut into many parts, so that whatever lies behind one's back is left out, is many things to
   draw, and each of them costs a weak computer as much as some hundred triangles. So all of one material stays one mesh, and its list of triangles is sorted by the square of the ground
   on which they stand: in front of the eye come and go squares, and only then the list is put together again, the nearest square first (what lies behind something is then not painted).

     const sieve = createSieve({ size, hold })     size: metres of a square. hold: nearer than that everything stays, also behind the eye: whoever looks for a free place for the lens
                                                   (engine/sight.js) asks what stands round it
       sieve.take(mesh, { reach, shift })          this mesh from now on. Its corners stay where they are, only its list is its own. reach: metres from the eye up to which it is drawn at
                                                   all, or (i) → metres for its triangle i, 0 is for ever. shift: { x, y, z } from its corners to the metres of the camera
       sieve.look(camera)                          before every picture
       sieve.shown                                 triangles in the picture now, for the tools */
import * as THREE from 'three';

export function createSieve({ size = 14, hold = 9 } = {}) {
  const cells = new Map(), meshes = [], seen = new THREE.Frustum(), both = new THREE.Matrix4(), eye = new THREE.Vector3();
  let first = true;
  function square(x, z, reach) {
    const key = `${Math.floor(x / size)} ${Math.floor(z / size)} ${reach}`;
    if (!cells.has(key)) cells.set(key, { reach, box: new THREE.Box3(), on: true, far: 0 });
    return cells.get(key);
  }
  const corner = new THREE.Vector3();
  function take(mesh, { reach = 0, shift = null } = {}) {
    const old = mesh.geometry, at = old.attributes.position.array, list = old.index?.array, n = (list?.length ?? at.length / 3) / 3, parts = new Map(), of = typeof reach === 'function' ? reach : () => reach, dx = shift?.x ?? 0, dy = shift?.y ?? 0, dz = shift?.z ?? 0;
    for (let t = 0; t < n; t++) {
      const v = [0, 1, 2].map(k => list ? list[t * 3 + k] : t * 3 + k), x = (at[v[0] * 3] + at[v[1] * 3] + at[v[2] * 3]) / 3 + dx, z = (at[v[0] * 3 + 2] + at[v[1] * 3 + 2] + at[v[2] * 3 + 2]) / 3 + dz, c = square(x, z, of(t));
      for (const i of v) c.box.expandByPoint(corner.set(at[i * 3] + dx, at[i * 3 + 1] + dy, at[i * 3 + 2] + dz));
      if (!parts.has(c)) parts.set(c, []); parts.get(c).push(...v);
    }
    const Kind = at.length / 3 < 65536 ? Uint16Array : Uint32Array, live = new Kind(n * 3), g = new THREE.BufferGeometry(), index = new THREE.BufferAttribute(live, 1);
    for (const [name, a] of Object.entries(old.attributes)) g.setAttribute(name, a);
    index.setUsage(THREE.DynamicDrawUsage); g.setIndex(index); if (!old.boundingSphere) old.computeBoundingSphere(); g.boundingSphere = old.boundingSphere;
    mesh.geometry = g; mesh.frustumCulled = false; first = true;
    const m = { mesh, g, index, live, parts: [...parts].map(([c, l]) => ({ c, list: Kind.from(l) })) }; fill(m); meshes.push(m);
    return mesh;
  }
  function fill(m) {
    let n = 0;
    for (const p of m.parts.filter(p => p.c.on).sort((a, b) => a.c.far - b.c.far)) { m.live.set(p.list, n); n += p.list.length; }
    m.g.setDrawRange(0, n); m.index.clearUpdateRanges(); m.index.addUpdateRange(0, n); m.index.needsUpdate = true; m.count = n; m.mesh.visible = n > 0;
  }
  function look(camera) {
    seen.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); eye.setFromMatrixPosition(camera.matrixWorld);
    seen.planes[4].constant = Infinity;   /* the four sides and what lies behind the eye: how far something is does not count, the far country has no far end (country.js) */
    let changed = first; first = false;
    for (const c of cells.values()) {
      const { min, max } = c.box, far = Math.hypot(Math.max(min.x - eye.x, 0, eye.x - max.x), Math.max(min.z - eye.z, 0, eye.z - max.z)), on = (!c.reach || far < c.reach + (c.on ? 4 : 0)) && (far < hold || seen.intersectsBox(c.box));
      c.far = far; if (on !== c.on) { c.on = on; changed = true; }
    }
    if (changed) for (const m of meshes) fill(m);
  }
  return { take, look, get shown() { return meshes.reduce((n, m) => n + (m.mesh.visible ? m.count / 3 : 0), 0); }, get size() { return meshes.reduce((n, m) => n + m.live.length / 3, 0); }, get squares() { return cells.size; } };
}
