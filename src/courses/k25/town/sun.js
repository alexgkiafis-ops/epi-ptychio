/* Yesterday's light. The houses never move, so take their picture from the sun once, in little squares. The two
   coordinates of a ray stay the same from its first wall to the street below. Store how far east it first met stone.
   This also shades balconies, roofs and the underside of an arch without a second render pass. */
import * as THREE from 'three';
import { whole } from '../../../engine/sieve.js';

const W = 800, H = 480, U = (x, z) => (z + x * .26 + 100) * 4, V = (x, y) => (y + x * .5 + 40) * 4;
export function sunlight(group) {
  /* Depth is stored in whole bytes. Stay just clear of integer ties. At x = -12 the bench
     shadow otherwise ties the green plaster exactly and rounding scatters blue pixels across it. */
  const bias = 126 - 1 / 16;
  const depth = new Uint8Array(W * H).fill(255);
  for (const o of group.children) {
    const m = o.material;
    if (m.isShaderMaterial || m.alphaTest || /dust|field|pave|flag|road|grass/.test(m.name)) continue;
    const g = o.geometry, a = g.attributes.position.array, list = whole(g);
    for (let k = 0; k < list.length; k += 3) {
      const i = list[k] * 3, j = list[k + 1] * 3, l = list[k + 2] * 3;
      const x = a[i], b = a[j], c = a[l], u = U(x, a[i + 2]), v = V(x, a[i + 1]), p = U(b, a[j + 2]) - u, q = V(b, a[j + 1]) - v, r = U(c, a[l + 2]) - u, s = V(c, a[l + 1]) - v;
      const det = p * s - q * r;
      if (Math.abs(det) < .001) continue;
      const left = Math.max(0, Math.floor(u + Math.min(p, r, 0))), right = Math.min(W, u + Math.max(p, r, 0)), top = Math.min(H, v + Math.max(q, s, 0));
      for (let row = Math.max(0, Math.floor(v + Math.min(q, s, 0))); row < top; row++) for (let col = left; col < right; col++) {
        const f = col + .5 - u, h = row + .5 - v, t = (f * s - h * r) / det, w = (h * p - f * q) / det;
        if (t < 0 || w < 0 || t + w > 1) continue;
        const id = row * W + col;
        depth[id] = Math.min(depth[id], 128 + (x + (b - x) * t + (c - x) * w) * 1.5);
      }
    }
  }
  const map = new THREE.DataTexture(depth, W, H, THREE.RedFormat); map.name = 'town light';
  map.needsUpdate = true;
  for (const o of group.children) {
    const m = o.material;
    if (m.isShaderMaterial || /porcelain|signs|glow/.test(m.name)) continue;
    m.street = map;  /* next.js can warm and release it with the other maps of the room */
    const before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => 'town light ' + key;
    m.onBeforeCompile = function (shader, renderer) {
      before.call(this, shader, renderer);
      shader.uniforms.street = { value: map };
      shader.vertexShader = 'varying vec3 ray;\n' + shader.vertexShader.replace('void main() {', 'void main() { ray = vec3((position.z + .26 * position.x + 100.) / 200., (position.y + position.x * .5 + 40.) / 120., (position.x * 1.5 + ' + bias + ') / 255.);');
      const tint = ' if (texture2D(street, ray.xy).r < ray.z) outgoingLight *= vec3(.56, .57, .81); ';
      shader.fragmentShader = 'varying vec3 ray; uniform sampler2D street;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', tint + '\n#include <opaque_fragment>').replace('gl_FragColor = c;', tint.replace('outgoingLight', 'c.rgb') + 'gl_FragColor = c;');
    };
  }
  return (x, y, z) => depth[Math.floor(V(x, y)) * W + Math.floor(U(x, z))] < bias + x * 1.5 ? .58 : 1;
}
