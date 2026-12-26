/* A character as one skinned mesh and one outline, so it costs two draw calls however many parts it has.
   Every part follows exactly one joint. toon(map): its paint, for a thing that it holds and that has to stand in the same light (src/book/lap.js). */
import { samples } from './samples.js';
import * as THREE from 'three';
import { atlas, sheet } from './paint.js';
import { placed } from './shapes.js';
import { share } from './share.js';
import { BONE, ink } from './ink.js';

/* Light falls in four flat steps. */
const ramp = sheet(4, 1), rg = ramp.getContext('2d');
['#6e6e6e', '#8c8c8c', '#d2d2d2', '#ffffff'].forEach((c, i) => { rg.fillStyle = c; rg.fillRect(i, 0, 1, 1); });
const steps = new THREE.CanvasTexture(ramp);
steps.magFilter = steps.minFilter = THREE.NearestFilter;
steps.generateMipmaps = false;

/* Where one sun and one light of the sky are all there is, and that is everywhere so far, a dot needs only its picture, its step of light and two colours. three.js asks for a dozen uniforms, and
   without a graphics card each of them costs as much as the picture (steady.js): with the lens close behind him the pigeon alone was an eighth of the whole. */
const ONE = 'NUM_DIR_LIGHTS == 1 && NUM_POINT_LIGHTS == 0 && NUM_SPOT_LIGHTS == 0 && NUM_HEMI_LIGHTS == 0 && defined(OPAQUE)';
/** So many metres from the lens the black line of somebody has dissolved (at detail.reach 1): from there on it is as wide as his arm. Whoever wants to save it takes `line` away from there on, and nobody sees it. */
export const LINED = 40;
export function toon(map) {
  const m = new THREE.MeshToonMaterial({ map, gradientMap: steps, fog: false });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      #if ${ONE.split(' && defined')[0]}
        struct Sun { vec3 direction; vec3 color; }; uniform Sun directionalLights[1]; uniform vec3 ambientLightColor, diffuse; flat varying vec3 way, sun, sky;
      #endif`).replace('#include <skinbase_vertex>', BONE.base).replace('#include <skinnormal_vertex>', BONE.normal).replace('#include <skinning_vertex>', BONE.corner).replace('#include <uv_vertex>', `#include <uv_vertex>
      #if ${ONE.split(' && defined')[0]}
        way = directionalLights[0].direction; sun = diffuse * directionalLights[0].color * RECIPROCAL_PI; sky = diffuse * ambientLightColor * RECIPROCAL_PI;
      #endif`);
    s.fragmentShader = `#if ${ONE}
      uniform sampler2D map, gradientMap; varying vec3 vNormal; varying vec2 vMapUv; flat varying vec3 way, sun, sky;
      void main() { gl_FragColor = vec4(texture2D(map, vMapUv).rgb * (textureLod(gradientMap, vec2(dot(normalize(vNormal), way) * .5 + .5, 0.), 0.).r * sun + sky), 1.); }
      #else
      ${s.fragmentShader}
      #endif`;
  };
  m.customProgramCacheKey = () => 'rig';
  return m;
}

/** joints: { name: [parent or null, x, y, z] }, parents first.
    parts: [joint, shape, picture, matrix] with the matrix relative to the joint.
    Returns { root, joints, body, line, reach }. Turn the joints to pose it. */
export function rig(joints, parts, { line = .022, tall = 2.6 } = {}) {
  const root = new THREE.Group(), bone = {}, list = [];
  for (const [name, [parent, x, y, z]] of Object.entries(joints)) {
    const b = bone[name] = new THREE.Bone();
    b.position.set(x, y, z);
    (parent ? bone[parent] : root).add(b);
    list.push(b);
  }
  root.updateMatrixWorld(true);

  const pictures = [...new Set(parts.map(p => p[2]))], { map, at } = atlas(pictures);
  const pos = [], uv = [], nor = [], soft = [], index = [];
  for (const [joint, s, picture, matrix] of parts) {
    const m = bone[joint].matrixWorld.clone();
    if (matrix) m.multiply(matrix);
    const g = placed(s, m), [u0, v0, u1, v1] = at[pictures.indexOf(picture)], i = list.indexOf(bone[joint]);
    for (const x of g.pos) pos.push(x);
    for (const x of g.nor) nor.push(x);
    for (const x of g.soft) soft.push(x);
    for (let k = 0; k < g.uv.length; k += 2) { uv.push(u0 + (u1 - u0) * g.uv[k], v0 + (v1 - v0) * g.uv[k + 1]); index.push(i); }
  }
  const n = index.length, bones = new Uint8Array(n * 4), weights = new Uint8Array(n * 4);
  index.forEach((b, i) => { bones[i * 4] = b; weights[i * 4] = 255; });
  const skeleton = new THREE.Skeleton(list);
  const skin = { skinIndex: [bones, 4, Uint8Array], skinWeight: [weights, 4, Uint8Array, true] };
  const add = (g, material) => {
    const m = new THREE.SkinnedMesh(g, material);
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, tall / 2, 0), tall * .75);
    root.add(m);
    m.bind(skeleton, new THREE.Matrix4());
    return samples(m, { line: material.isShaderMaterial });
  };
  const body = add(share({ position: [pos, 3], normal: [nor, 3], uv: [uv, 2], ...skin }), toon(map));
  const outline = add(share({ position: [pos, 3], normal: [soft, 3], ...skin }), ink({ line, gone: LINED }));
  return { root, joints: bone, body, line: outline, triangles: n / 3 };
}
