/* Everything that never moves is merged here: one draw call per material, plus one for all outlines.
   Light is worked out once, per corner, and stored as a colour, so the scene needs no lamps. */
import * as THREE from 'three';
import { ink } from './ink.js';
import { outward, placed } from './shapes.js';
import { share } from './share.js';

/** bake(normal, position) → [r, g, b] multiplier for a corner. whole: its outlines do not break into dashes far away (outward in shapes.js). Houses, walls and quays need that.
    What is built of pieces that go round a corner is given to seamless() first. */
export function batch(bake = () => [1, 1, 1], { whole = false } = {}) {
  const piles = new Map(), out = { pos: [], nor: [] };
  const b = {};
  /** options: at: matrix from pose(), tint: '#rrggbb', line: true for a black outline, lit: false to skip the baked light, or a light of its own like bake. material null: only the outline.
      back: false: it hangs on a wall, so whoever stands behind that never sees it, though its material has two sides: for sieve.js */
  b.add = (shape, material, { at, tint = '#ffffff', line = false, lit = true, back = true } = {}) => {
    const s = at ? placed(shape, at) : shape, c = new THREE.Color(tint), light = typeof lit === 'function' ? lit : bake;
    if (material && !piles.has(material)) piles.set(material, { pos: [], uv: [], col: [], front: [] });
    const p = piles.get(material);
    if (p) for (let i = 0; i < s.pos.length; i += 3) {
      const k = lit ? light([s.nor[i], s.nor[i + 1], s.nor[i + 2]], [s.pos[i], s.pos[i + 1], s.pos[i + 2]]) : [1, 1, 1];
      p.pos.push(s.pos[i], s.pos[i + 1], s.pos[i + 2]);
      p.col.push(c.r * k[0], c.g * k[1], c.b * k[2]);
    }
    if (p) for (const v of s.uv) p.uv.push(v);
    if (p && !back) p.front.push([(p.pos.length - s.pos.length) / 9, p.pos.length / 9]);
    if (line) { for (const v of s.pos) out.pos.push(v); for (const v of whole ? s.out ?? outward(s) : s.soft) out.nor.push(v); }
    return b;
  };
  /** Materials need vertexColors: true. Use flat() below. material.userData.order: when to draw it, 0 if it does not matter. */
  b.build = ({ line = whole ? .0135 : .02, gone = false } = {}) => {
    const group = new THREE.Group(), put = (attributes, material, order = material.userData.order ?? 0, front = null) => {
      const m = new THREE.Mesh(share(attributes), material);
      m.geometry.computeBoundingSphere();
      if (front?.length) m.geometry.userData.front = front;
      m.name = material.name;
      m.renderOrder = order;
      m.matrixAutoUpdate = false;
      group.add(m);
    };
    for (const [material, p] of piles) put({ position: [p.pos, 3], uv: [p.uv, 2], color: [p.col, 3] }, material, undefined, p.front);
    if (out.pos.length) put({ position: [out.pos, 3], normal: [out.nor, 3] }, ink({ line, whole, gone }), .5);   /* after what it surrounds: nearly all of it lies behind that, and is then not painted */
    group.matrixAutoUpdate = false;
    return group;
  };
  return b;
}

/** Everything in `group` goes away in squares right before the lens, its black line too: nearer than `gone` metres nothing of it is drawn, further than `whole` all of it. For what stands
    in nobody's way but would be a wall before the eye, as the poles of the coast. It may be asked again whenever something was added to the group.
    close: { value } a part of both distances, 1 as said here. For the length of a close shot of somebody it is less, and nobody else has that number. */
export function fades(group, gone, whole, close = null) {
  group.traverse(o => {
    const m = o.material; if (!m || m.userData.fades) return;
    const near = `${close ? 'uniform float uClose;\n' : ''}void main() {\n  { vec2 q = mod(floor(gl_FragCoord.xy), 4.), a = mod(q, 2.), b = floor(q * .5); if ((1. / gl_FragCoord.w${close ? ' / uClose' : ''} - ${gone.toFixed(2)}) / ${(whole - gone).toFixed(2)} < (mod(2. * a.x + 3. * a.y, 4.) * 4. + mod(2. * b.x + 3. * b.y, 4.) + .5) / 16.) discard; }`;
    const was = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.userData.fades = true;
    if (m.isShaderMaterial) { m.fragmentShader = m.fragmentShader.replace('void main() {', near); if (close) m.uniforms.uClose = close; }
    else { m.onBeforeCompile = function (s, r) { was.call(this, s, r); if (close) s.uniforms.uClose = close; s.fragmentShader = s.fragmentShader.replace('void main() {', near); }; m.customProgramCacheKey = () => `${key} fades ${gone} ${whole} ${close ? 'close' : ''}`; }
    m.needsUpdate = true;
  });
  return group;
}

/** Unlit material for a batch: texture × baked colour. No haze unless you ask for it with fog: true, because it is
    worked out for every pixel and costs a fifth of the picture on a computer without a graphics card. */
export const flat = (map = null, more = {}) => new THREE.MeshBasicMaterial({ map, vertexColors: true, fog: false, ...more });

/** The same colours as flat(), dot by dot, for less than half the price where there is no graphics card: a dot is its picture times its colour, and nothing of what three.js asks
    besides (light maps, fog, reflections, colour spaces), nor any uniform (steady.js). For places whose still picture is large. The lines that others put something in
    the place of are there too ('#include <common>', 'void main() {', '#include <clipping_planes_fragment>'): whoever sets onBeforeCompile after this calls the one that is there first. */
export function lean(map = null, more = {}) {
  const m = flat(map, more), holes = m.alphaTest;
  m.onBeforeCompile = s => {
    s.vertexShader = `uniform vec3 diffuse; uniform float opacity; flat varying vec4 own;\n${s.vertexShader.replace('void main() {', 'void main() {\nown = vec4(diffuse, opacity);')}`;
    s.fragmentShader = `flat varying vec4 own;
      #include <common>
      #include <color_pars_fragment>
      #include <uv_pars_fragment>
      #include <map_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        vec4 c = own;
        #ifdef USE_MAP
          c *= texture2D(map, vMapUv);
        #endif
        #ifdef USE_COLOR
          c.rgb *= vColor.rgb;
        #endif
        ${holes ? `if (c.a < ${holes.toFixed(3)}) discard;` : ''}
        #ifdef OPAQUE
          c.a = 1.;
        #endif
        gl_FragColor = c;
      }`;
  };
  m.customProgramCacheKey = () => `lean ${holes}`;
  return m;
}
