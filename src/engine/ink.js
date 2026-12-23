/* The black line around characters and things: the same shape, slightly fatter, seen from the inside.
   Its width is given in metres, but it never gets thinner than one pixel or thicker than two and a half.
   Right in front of the camera it is not drawn: from inside a small thing it would turn the whole picture black. */
import * as THREE from 'three';

export const INK = '#1c1208';

/** Size of one drawn pixel at one metre. View updates it when the window or the lens changes. */
export const pixel = { value: .003 };

export function ink({ line = .02, color = INK } = {}) {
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
        mvPosition.xyz += normalize(mat3(modelViewMatrix) * objectNormal) * clamp(line, px, px * 2.5);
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
