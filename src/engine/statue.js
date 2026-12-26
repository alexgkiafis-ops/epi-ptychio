/* From far away many things are one. An exercise on the ground is fifty to eighty things to draw, each sign and each letter for itself, so that every one of them can move. From forty metres nobody can tell, and it used to
   be put away as a whole: then it sprang up before one's feet («puzzles just spawn», the user, 26/12/2026).

     const far = statue(group)      nothing yet
     far(true)      all that is seen of the group now is joined into a few meshes, one for each picture, and only they are drawn. Asked again, it looks whether anything has changed since, and joins it anew
     far(false)     the things themselves are back, as they were
     far.on         is it a statue now?      far.meshes      so many are drawn

   Colours are baked into the corners. A black edge (a ShaderMaterial that shows its back) stays one. A writing becomes a plate of the colour it is written on: from there nobody can read it. What only consists of marks,
   without a plate, is left out. Bodies with a skin, lines, and what is see-through stay as they are. */
import * as THREE from 'three';
import { samples } from './samples.js';

const flat = new Map(), WHITE = new THREE.Color('#ffffff');
/** One material for each picture (or none): the colour lies in the corners. */
/** Black edges of the same width and colour are one thing too, whoever made them. */
const inks = new Map(), edge = m => { const key = m.vertexShader + m.fragmentShader + Object.values(m.uniforms).map(u => u.value?.getHexString?.() ?? u.value).join(); if (!inks.has(key)) inks.set(key, m); return inks.get(key); };
const look = (map, side, cut) => { const key = `${map?.uuid ?? ''} ${side} ${cut}`; if (!flat.has(key)) flat.set(key, new THREE.MeshBasicMaterial({ map, side, alphaTest: cut, vertexColors: true, fog: false })); return flat.get(key); };

export function statue(group, { signs = false } = {}) {
  let copy = null, was = null, hidden = [], sum = null;
  const inside = new THREE.Matrix4(), m = new THREE.Matrix4(), n = new THREE.Matrix3(), v = new THREE.Vector3(), c = new THREE.Color();
  const seen = f => { const walk = o => { if (o === copy || !o.visible) return; f(o); for (const k of o.children) walk(k); }; for (const k of group.children) walk(k); };
  /* A board facing the street still shows its letters long after the ones underfoot are edge on. */
  const joins = o => o.isMesh && !(signs && o.userData.plate !== undefined && Math.abs(o.matrixWorld.elements[9]) < .7) && !o.isSkinnedMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.material.visible !== false && o.geometry.attributes.position && (o.userData.plate !== undefined || o.material.isShaderMaterial && o.material.side === THREE.BackSide || o.material.isMeshBasicMaterial && !o.material.transparent);
  /** Where everything stands and how it is painted, as one number: whatever moves or changes its colour changes it. */
  function print() {
    let h = 0; const add = x => { h = Math.imul(h ^ Math.round(x * 512), 0x9e3779b1); h ^= h >>> 15; };
    seen(o => { if (!joins(o)) return; for (const x of o.matrixWorld.elements) add(x); add(o.id); add(o.geometry.id); if (o.material.color) { add(o.material.color.r); add(o.material.color.g); add(o.material.color.b); } }); return h;
  }
  function join() {
    const piles = new Map(); hidden = []; inside.copy(group.matrixWorld).invert();
    seen(o => {
      if (!joins(o)) return; hidden.push(o); if (o.userData.plate === null) return;
      const { geometry: g, material } = o, black = material.isShaderMaterial, P = g.attributes.position, U = g.attributes.uv, C = !black && material.vertexColors ? g.attributes.color : null, N = g.attributes.normal, map = o.userData.plate !== undefined || black ? null : material.map;
      const to = black ? edge(material) : look(map, material.side, map ? material.alphaTest : 0); if (!piles.has(to)) piles.set(to, { pos: [], uv: [], col: [], nor: [], more: {} });
      const p = piles.get(to), I = g.index, from = g.drawRange.start, end = Math.min(from + g.drawRange.count, (I ?? P).count); m.multiplyMatrices(inside, o.matrixWorld); n.getNormalMatrix(m); c.copy(o.userData.plate !== undefined ? WHITE.clone().set(o.userData.plate) : material.color ?? WHITE);
      for (let i = from; i < end; i++) { const k = I ? I.getX(i) : i; v.fromBufferAttribute(P, k).applyMatrix4(m); p.pos.push(v.x, v.y, v.z);
        if (black) { v.fromBufferAttribute(N, k).applyMatrix3(n).normalize(); p.nor.push(v.x, v.y, v.z); for (const [name, a] of Object.entries(g.attributes)) if (!/^(position|normal|uv|color)$/.test(name) && a.itemSize === 1) (p.more[name] ??= []).push(a.getX(k)); }
        else { if (map) p.uv.push(U.getX(k), U.getY(k)); p.col.push(c.r * (C ? C.getX(k) : 1), c.g * (C ? C.getY(k) : 1), c.b * (C ? C.getZ(k) : 1)); } }
    });
    clear(); copy = new THREE.Group(); copy.name = 'statue'; copy.matrixAutoUpdate = false;
    for (const [material, p] of piles) if (p.pos.length) {
      const g = new THREE.BufferGeometry(), put = (name, list, size) => { if (list.length) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); }; put('position', p.pos, 3); put('uv', p.uv, 2); put('color', p.col, 3); put('normal', p.nor, 3); for (const [name, list] of Object.entries(p.more)) put(name, list, 1);
      const mesh = new THREE.Mesh(g, material); mesh.name = 'statue'; mesh.matrixAutoUpdate = false; copy.add(mesh);
      /* At a grazing angle a whole row of faces can fall between two lines of the screen. */
      if (p.pos.length >= 720 && (material.isMeshBasicMaterial || material.uniforms?.line)) {
        g.setIndex(Array.from({ length: p.pos.length / 3 }, (_, i) => i));
        samples(mesh, { line: material.isShaderMaterial });
      }
    }
    group.add(copy); copy.updateMatrixWorld(true);
  }
  function clear() { if (!copy) return; for (const k of copy.children) k.geometry.dispose(); copy.removeFromParent(); copy = null; }
  /* By its layers and not by `visible`: whoever moves the things goes on saying which of them are there, and what hangs on one of them may stay. */
  const back = () => { if (was) for (const [o, mask] of was) o.layers.mask = mask; was = null; };
  const me = yes => {
    back(); if (copy) copy.visible = false; if (!yes) { me.on = false; return; }
    group.updateWorldMatrix(true, true); const now = print(); if (!copy || now !== sum) { join(); sum = now; }
    was = hidden.map(o => [o, o.layers.mask]); for (const o of hidden) o.layers.mask = 0; copy.visible = true; me.on = true;
  };
  return Object.defineProperties(Object.assign(me, { on: false }), { meshes: { get: () => copy?.children.length ?? 0 } });
}
