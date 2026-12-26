/* The country is painted before the room, with a depth of its own. Give that depth the big solid faces
   of the room first. Then the hills, water and sky are painted only where they can show. No approximation
   at doors or along roofs: the very same corners as the wall, with the same projection, in this very frame.
   cover(scene, still) after building the walls. The country clears the depth before the room is drawn. */
import * as THREE from 'three';
import { soft } from './samples.js';

export function cover(scene, still) {
  const pos = [], walls = [];
  for (const o of still.children) {
    const m = o.material;
    /* Stalks open round the player. A cut-out or a fading wall could have holes anywhere. */
    if (!m.isMeshBasicMaterial || m.transparent || m.alphaTest || m.side !== THREE.FrontSide || /opens|dissolves|fades/.test(m.customProgramCacheKey())) continue;
    const g = o.geometry, start = pos.length / 3;
    for (const x of g.attributes.position.array) pos.push(x);
    walls.push({ o, g, start });
  }
  /* Three sends positions before onBeforeRender, but the index just after. Keep the corners fixed
     and change only the index, so even the first frame after a turn uses the new mask. */
  const g = new THREE.BufferGeometry(), index = new THREE.BufferAttribute(new Uint32Array(4096 * 3), 1).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.setDrawRange(0, 0);
  const m = new THREE.ShaderMaterial({ colorWrite: false, vertexShader: 'void main() { vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; }', fragmentShader: 'void main() { gl_FragColor = vec4(0.); }' });
  const screen = new THREE.Mesh(g, m), last = new THREE.Matrix4();
  screen.name = 'behind the walls'; screen.frustumCulled = false; screen.matrixAutoUpdate = false; screen.renderOrder = -500;
  screen.raycast = () => {};   /* a depth only: a ray must find the real wall */
  /* Inside the far group so it is absent when this place is drawn beside another. */
  scene.getObjectByName('country').add(screen);
  let count = 0;
  screen.onBeforeRender = (r, s, camera) => {
    if (!soft.on || s.userData.eye.whole || r.getRenderTarget()) { g.setDrawRange(0, 0); return; }   /* a graphics card paints hills for nothing (samples.js) */
    const view = camera.matrixWorldInverse;
    const shown = o => o.visible && o.material.visible && o.layers.test(camera.layers);
    if (!view.equals(last) || walls.some(w => w.version !== w.g.index.version || w.shown !== shown(w.o) || w.count !== w.g.drawRange.count)) {
      last.copy(view); count = 0;
      const e = view.elements, out = index.array;
      for (const wall of walls) {
        const { o, g, start } = wall, q = g.attributes.position.array, I = g.index.array;
        wall.version = g.index.version; wall.count = g.drawRange.count; wall.shown = shown(o);
        if (!wall.shown) continue;
        for (let k = 0, end = Math.min(I.length, g.drawRange.count); k < end && count < out.length; k += 3) {
          const i = I[k] * 3, j = I[k + 1] * 3, l = I[k + 2] * 3;
          const x = q[i], y = q[i + 1], z = q[i + 2];
          if (Math.min(y, q[j+1], q[l+1]) < .02) continue;   /* the sea can hide what lies below it */
          const depth = -(e[2]*x + e[6]*y + e[10]*z + e[14]);
          const u = q[j]-x, v = q[j+1]-y, w = q[j+2]-z, a = q[l]-x, b = q[l+1]-y, c = q[l+2]-z;
          if (Math.abs(v*c-w*b) + Math.abs(w*a-u*c) + Math.abs(u*b-v*a) < .003 * depth * depth) continue;
          out[count++] = start + I[k]; out[count++] = start + I[k+1]; out[count++] = start + I[k+2];
        }
      }
      index.clearUpdateRanges(); if (count) index.addUpdateRange(0, count); index.needsUpdate = true;
    }
    g.setDrawRange(0, count);
  };
}
