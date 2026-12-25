/* The black line around characters and things: the same shape, slightly fatter, seen from the inside.
   Its width is given in metres, but it never gets thinner than one pixel or thicker than two and a half. One pixel is meant as one sees it: at the corner of a
   house the way out of the shape goes half away from the eye, and a line of half a pixel breaks into dashes that jump with every step.
   whole: the normals say how far each corner goes, and not only which way (outward in shapes.js), and it gets a fifth more than one pixel: so the edge of a
   wall that is much longer than it is thick is one line far away too.
   gone: true: every corner has an attribute `gone`, the metres from the lens at which its line is not there any more (at detail.reach 1; 0: never). Or a number: the same for all of it. A line keeps its pixel however far away it is, so it
   would go from one step to the next: over the last third of the way it dissolves instead, dot by dot, as everything else that comes and goes in this game (fades() in batch.js).
   Right in front of the camera it is not drawn: from inside a small thing it would turn the whole picture black. */
import * as THREE from 'three';
import { detail } from './pace.js';
import { steady } from './steady.js';

export const INK = '#1c1208';

/** Size of one drawn pixel at one metre. View updates it when the window or the lens changes. */
export const pixel = { value: .003 };

/** What three.js does to bend a skin, for characters whose every corner hangs on one bone alone (rig.js): it asks for four, sixteen looks into a picture for each corner. */
const skinned = code => `
  #ifdef USE_SKINNING
    ${code}
  #endif
`;
export const BONE = {
  base: skinned('mat4 boneMatX = getBoneMatrix(skinIndex.x);'), normal: skinned('objectNormal = (bindMatrixInverse * (boneMatX * (bindMatrix * vec4(objectNormal, 0.)))).xyz;'),
  corner: skinned('transformed = (bindMatrixInverse * (boneMatX * (bindMatrix * vec4(transformed, 1.)))).xyz;')
};

const seen = { get value() { return detail.reach; } };   /* how far one sees now (pace.js), for every line that goes */
export function ink({ line = .02, color = INK, whole = false, gone = false } = {}) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { line: { value: line }, color: { value: new THREE.Color(color) }, pixel, ...gone && { seen } },
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      uniform float line, pixel;
      varying float away;${gone ? `\n      ${gone === true ? 'attribute float gone;' : `const float gone = ${gone.toFixed(1)};`} uniform float seen; varying float left;` : ''}
      void main() {
        #include <beginnormal_vertex>
        #include <begin_vertex>
        ${BONE.base} ${BONE.normal} ${BONE.corner}
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.);
        float px = max(.05, -mvPosition.z) * pixel;
        vec3 out3 = ${whole ? 'mat3(modelViewMatrix) * objectNormal' : 'normalize(mat3(modelViewMatrix) * objectNormal)'} * clamp(line, px${whole ? ' * 1.2' : ''}, px * 2.5);
        float side = max(abs(out3.x), abs(out3.y));
        if (side > px * .12) out3.xy *= max(1., px * 1.04 / side);
        mvPosition.xyz += out3;
        gl_Position = projectionMatrix * mvPosition;
        away = -mvPosition.z;${gone ? '\n        left = gone > 0. ? (gone * seen - length(mvPosition.xyz)) / (gone * seen * .33) : 1.;' : ''}
      }`,
    fragmentShader: `
      #include <common>
      uniform vec3 color;
      varying float away;${gone ? '\n      varying float left;' : ''}
      void main() {
        if (away < .6) discard;${gone ? '\n        if (left < 1.) { vec2 q = mod(floor(gl_FragCoord.xy), 4.), a = mod(q, 2.), b = floor(q * .5); if (left < (mod(2. * a.x + 3. * a.y, 4.) * 4. + mod(2. * b.x + 3. * b.y, 4.) + .5) / 16.) discard; }' : ''}
        gl_FragColor = vec4(color, 1.);
      }`
  });
  return whole ? steady(m) : m;   /* the back of a whole house is painted behind its front */
}
