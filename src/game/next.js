/* The way from one region into the next without a curtain (docs/engine.md, «Περάσματα»): where a point of one place is in the other,
   and the pictures of the next place on their way to the graphics card while the player still walks in this one.

   shift(from, to)      { x, y, z }: what is added to a point of the scene `from` to have the same point in the scene `to`. A scene says where
                        it stands: scene.userData.offset (land/country.js writes it). Without one it stands at 0, 0, 0
   gap(area, x, z)      metres from here to a piece of ground { x, z, w, d } or { x, z, r }
   createStove({ renderer, camera, breathe }) → {
     heat(scene) → Promise     every shader, picture and shape of it goes to the graphics card, a few milliseconds in each frame, so that the
                               first look at it costs no more than any other
     cool(scene, …others)      given back: the memory of the card that only this scene uses. Nothing is lost. The scene can be drawn again
                               at any time, it only has to be sent again
   }                    breathe() → Promise: kept when a new frame has begun */
import * as THREE from 'three';

const NOWHERE = { x: 0, y: 0, z: 0 };
export function shift(from, to) {
  const a = from.userData?.offset ?? NOWHERE, b = to.userData?.offset ?? NOWHERE;
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
export const gap = (a, x, z) => a.w === undefined ? Math.max(0, Math.hypot(x - a.x, z - a.z) - a.r) : Math.hypot(Math.max(0, Math.abs(x - a.x) - a.w / 2), Math.max(0, Math.abs(z - a.z) - a.d / 2));

/** All that a scene keeps on the card. Pictures may hide in the uniforms of a material of its own. */
export function parts(scene) {
  const geometries = new Set(), materials = new Set(), textures = new Set(), look = v => { if (v?.isTexture) textures.add(v); else if (Array.isArray(v)) v.forEach(look); };
  scene.traverse(o => {
    if (o.geometry) geometries.add(o.geometry);
    for (const m of [o.material].flat()) if (m) { materials.add(m); Object.values(m).forEach(look); for (const u of Object.values(m.uniforms ?? {})) look(u?.value); }
  });
  look(scene.background);
  return { geometries, materials, textures };
}

const SLICE = 4, ALONE = 31;   /* ms in one frame. The layer on which one thing is drawn by itself */
export function createStove({ renderer, camera, breathe, now = () => performance.now() }) {
  let tiny = null;
  /** Draws one thing where nobody sees it, whether it is shown at the moment or not: that sends its shape. */
  function touch(scene, lights, o) {
    const eye = camera.clone(), hidden = [], before = scene.onBeforeRender, target = renderer.getRenderTarget(), auto = scene.matrixWorldAutoUpdate, cull = o.frustumCulled;
    tiny ??= new THREE.WebGLRenderTarget(1, 1);
    eye.layers.set(ALONE);
    for (let p = o; p; p = p.parent) if (!p.visible) { hidden.push(p); p.visible = true; }
    for (const l of [...lights, o]) l.layers.enable(ALONE);
    scene.onBeforeRender = () => {}; scene.matrixWorldAutoUpdate = false; o.frustumCulled = false;
    try { renderer.setRenderTarget(tiny); renderer.render(scene, eye); } finally {
      renderer.setRenderTarget(target);
      scene.onBeforeRender = before; scene.matrixWorldAutoUpdate = auto; o.frustumCulled = cull;
      for (const l of [...lights, o]) l.layers.disable(ALONE);
      for (const p of hidden) p.visible = false;
    }
  }
  return {
    async heat(scene) {
      const lights = [], things = [], shaders = new Map();
      scene.traverse(o => { if (o.isLight) lights.push(o); else if (o.geometry && o.material) { things.push(o); for (const m of [o.material].flat()) if (!shaders.has(m)) shaders.set(m, o); } });
      const firsts = new Set(shaders.values()), { textures } = parts(scene), jobs = [
        ...[...firsts].map(o => () => { const n = renderer.info.programs?.length ?? 0; renderer.compile(o, camera, scene); return (renderer.info.programs?.length ?? 0) > n; }),
        ...[...textures].filter(t => t.image && !t.isRenderTargetTexture).map(t => () => renderer.initTexture(t)),
        ...things.map(o => () => { if (o.parent) touch(scene, lights, o); return firsts.has(o); })
      ];
      scene.updateMatrixWorld();
      await breathe();
      let from = now();
      /* A new shader is a frame's work by itself, and so is the first thing that is drawn with it: only then the card really takes it in. */
      for (const job of jobs) if (job() === true || now() - from > SLICE) { await breathe(); from = now(); }
    },
    cool(scene, ...others) {
      const mine = parts(scene), used = others.map(parts);
      for (const kind of ['geometries', 'materials', 'textures']) for (const x of mine[kind]) if (!used.some(u => u[kind].has(x))) x.dispose();
    }
  };
}
