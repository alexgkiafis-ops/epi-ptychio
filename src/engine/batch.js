/* Everything that never moves is merged here: one draw call per material, plus one for all outlines.
   Light is worked out once, per corner, and stored as a colour, so the scene needs no lamps. */
import * as THREE from 'three';
import { ink } from './ink.js';
import { placed } from './shapes.js';
import { share } from './share.js';

/** bake(normal, position) → [r, g, b] multiplier for a corner. */
export function batch(bake = () => [1, 1, 1]) {
  const piles = new Map(), out = { pos: [], nor: [] };
  const b = {};
  /** options: at: matrix from pose(), tint: '#rrggbb', line: true for a black outline, lit: false to skip the baked light. */
  b.add = (shape, material, { at, tint = '#ffffff', line = false, lit = true } = {}) => {
    const s = at ? placed(shape, at) : shape, c = new THREE.Color(tint);
    if (!piles.has(material)) piles.set(material, { pos: [], uv: [], col: [] });
    const p = piles.get(material);
    for (let i = 0; i < s.pos.length; i += 3) {
      const k = lit ? bake([s.nor[i], s.nor[i + 1], s.nor[i + 2]], [s.pos[i], s.pos[i + 1], s.pos[i + 2]]) : [1, 1, 1];
      p.pos.push(s.pos[i], s.pos[i + 1], s.pos[i + 2]);
      p.col.push(c.r * k[0], c.g * k[1], c.b * k[2]);
    }
    for (const v of s.uv) p.uv.push(v);
    if (line) { for (const v of s.pos) out.pos.push(v); for (const v of s.soft) out.nor.push(v); }
    return b;
  };
  /** Materials need vertexColors: true. Use flat() below. material.userData.order: when to draw it, 0 if it does not matter. */
  b.build = ({ line = .02 } = {}) => {
    const group = new THREE.Group(), put = (attributes, material) => {
      const m = new THREE.Mesh(share(attributes), material);
      m.geometry.computeBoundingSphere();
      m.name = material.name;
      m.renderOrder = material.userData.order ?? 0;
      m.matrixAutoUpdate = false;
      group.add(m);
    };
    for (const [material, p] of piles) put({ position: [p.pos, 3], uv: [p.uv, 2], color: [p.col, 3] }, material);
    if (out.pos.length) put({ position: [out.pos, 3], normal: [out.nor, 3] }, ink({ line }));
    group.matrixAutoUpdate = false;
    return group;
  };
  return b;
}

/** Unlit material for a batch: texture × baked colour. No haze unless you ask for it with fog: true, because it is
    worked out for every pixel and costs a fifth of the picture on a computer without a graphics card. */
export const flat = (map = null, more = {}) => new THREE.MeshBasicMaterial({ map, vertexColors: true, fog: false, ...more });
