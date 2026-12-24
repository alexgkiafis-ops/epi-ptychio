/* The black line around characters and things: the same shape, slightly fatter, seen from the inside.
   Its width is given in metres, but it never gets thinner than one pixel or thicker than two and a half. One pixel is meant as one sees it: at the corner of a
   house the way out of the shape goes half away from the eye, and a line of half a pixel breaks into dashes that jump with every step.
   whole: the normals say how far each corner goes, and not only which way (outward in shapes.js), and it gets a fifth more than one pixel: so the edge of a
   wall that is much longer than it is thick is one line far away too.
   Right in front of the camera it is not drawn: from inside a small thing it would turn the whole picture black. */
import * as THREE from 'three';

export const INK = '#1c1208';

/** Size of one drawn pixel at one metre. View updates it when the window or the lens changes. */
export const pixel = { value: .003 };

export function ink({ line = .02, color = INK, whole = false } = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { line: { value: line }, color: { value: new THREE.Color(color) }, pixel },
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      uniform float line, pixel;
      varying float away;
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.);
        float px = max(.05, -mvPosition.z) * pixel;
        vec3 out3 = ${whole ? 'mat3(modelViewMatrix) * objectNormal' : 'normalize(mat3(modelViewMatrix) * objectNormal)'} * clamp(line, px${whole ? ' * 1.2' : ''}, px * 2.5);
        float side = max(abs(out3.x), abs(out3.y));
        if (side > px * .12) out3.xy *= max(1., px * 1.04 / side);
        mvPosition.xyz += out3;
        gl_Position = projectionMatrix * mvPosition;
        away = -mvPosition.z;
      }`,
    fragmentShader: `
      #include <common>
      uniform vec3 color;
      varying float away;
      void main() {
        if (away < .6) discard;
        gl_FragColor = vec4(color, 1.);
      }`
  });
}
