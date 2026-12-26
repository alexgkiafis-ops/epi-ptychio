/* Yesterday's light. The houses never move, so take their picture from the sun once, in little squares. The two
   coordinates of a ray stay the same from its first wall to the street below. Store how far east it first met stone.
   This also shades balconies, roofs and the underside of an arch without a second render pass. */
import * as THREE from 'three';
import { whole } from '../../../engine/sieve.js';

/* Depth is stored in whole bytes. Stay just clear of integer ties. At x = -12 the bench
   shadow otherwise ties the green plaster exactly and rounding scatters blue pixels across it. */
const BIAS = 126 - 1 / 16;
const W = 800, H = 480, U = (x, z) => (z + x * .26 + 100) * 4, V = (x, y) => (y + x * .5 + 40) * 4;
/** What a material has to know of it. bare: its mesh turns, so it is asked where the corner is in the world and not in the mesh, and this is the light without the shadow of the carousel's
    own roof: that lies along the rays of the sun, and would throw teeth on itself that change as it goes round. Corners with an attribute `horse` under 0 are of the roof, and what is under -1 has no sun in any case.
    faces: a side of the roof that is turned away from the sun is as dark as it gets, and no shadow of a house lies on it. It comes and goes little by little, as the side turns. */
export function shine(m, map, bare = null) {
  const moving = !!bare;
  m.street = map;  /* next.js can warm and release it with the other maps of the room */
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `town light ${moving ? 'going round ' : ''}` + key;
  m.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer);
    shader.uniforms.street = { value: map }; if (moving) shader.uniforms.bare = { value: bare };
    shader.vertexShader = 'varying vec3 ray;\n' + shader.vertexShader.replace('void main() {', `void main() { vec3 stands = ${moving ? '(modelMatrix * vec4(position, 1.)).xyz' : 'position'}; ray = vec3((stands.z + .26 * stands.x + 100.) / 200., (stands.y + stands.x * .5 + 40.) / 120., (stands.x * 1.5 + ${BIAS}) / 255.);${moving ? ' roof = horse < -1.5 ? 2. : horse < -.5 ? 1. : 0.; faces = horse < -.5 ? smoothstep(0., .3, dot(normalize(mat3(modelMatrix) * normal), vec3(-.871, .436, .227))) : 1.;' : ''}`);
    if (moving) shader.vertexShader = 'varying float roof, faces;\n' + shader.vertexShader;
    const tint = ` if (${moving ? '(roof > 1.5 ? 1. : roof > .5 ? texture2D(bare, ray.xy).r : texture2D(street, ray.xy).r)' : 'texture2D(street, ray.xy).r'} < ray.z) outgoingLight *= ${moving ? 'mix(vec3(1.), vec3(.56, .57, .81), faces)' : 'vec3(.56, .57, .81)'}; `;
    shader.fragmentShader = `${moving ? 'varying float roof, faces; uniform sampler2D bare;' : ''}` + 'varying vec3 ray; uniform sampler2D street;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', tint + '\n#include <opaque_fragment>').replace('gl_FragColor = c;', tint.replace('outgoingLight', 'c.rgb') + 'gl_FragColor = c;');
  };
}
/** more: things that are no part of the group and throw a shadow all the same, as { geometry, material }: the roof of the carousel, which looks the same however far it has turned.
    → how light it is at a point, its map, and bare: the map without `more` */
export function sunlight(group, more = []) {
  const depth = new Uint8Array(W * H).fill(255);
  const picture = () => { const t = new THREE.DataTexture(depth.slice(), W, H, THREE.RedFormat); t.name = 'town light'; t.needsUpdate = true; return t; };
  let bare = null;
  for (const o of [...group.children, ...more]) {
    if (o === more[0]) bare = picture();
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
  const map = picture();
  for (const o of group.children) {
    const m = o.material;
    if (m.isShaderMaterial || /porcelain|signs|glow/.test(m.name)) continue;
    shine(m, map);
  }
  return Object.assign((x, y, z) => depth[Math.floor(V(x, y)) * W + Math.floor(U(x, z))] < BIAS + x * 1.5 ? .58 : 1, { map, bare });
}
