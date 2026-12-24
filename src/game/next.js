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

const SLICE = 4, ALONE = 31, MANY = 16;   /* ms in one frame. The layer on which things are drawn by themselves, and how many at once */
export function createStove({ renderer, camera, breathe, now = () => performance.now() }) {
  const aside = new THREE.Vector4();
  /** Draws a few things where nobody sees them, whether they are shown at the moment or not: that sends their shapes. It is the canvas itself, only
      beside its edge, because a graphics card makes a shader ready for one kind of canvas and would begin again for another. */
  function touch(scene, lights, some) {
    const eye = camera.clone(), hidden = [], cull = some.map(o => o.frustumCulled), before = scene.onBeforeRender, sky = scene.background, auto = scene.matrixWorldAutoUpdate, clear = renderer.autoClear;
    eye.layers.set(ALONE);
    for (const o of some) for (let p = o; p; p = p.parent) if (!p.visible) { hidden.push(p); p.visible = true; }
    for (const l of [...lights, ...some]) l.layers.enable(ALONE);
    for (const o of some) o.frustumCulled = false;
    /* Without its background it wipes nothing: the picture of this frame is on the canvas already. */
    scene.onBeforeRender = () => {}; scene.matrixWorldAutoUpdate = false; scene.background = null; renderer.autoClear = false;
    renderer.getViewport?.(aside);
    try { renderer.setViewport?.(-4, -4, 1, 1); renderer.render(scene, eye); } finally {
      renderer.setViewport?.(aside); renderer.autoClear = clear;
      scene.onBeforeRender = before; scene.matrixWorldAutoUpdate = auto; scene.background = sky;
      some.forEach((o, i) => { o.frustumCulled = cull[i]; });
      for (const l of [...lights, ...some]) l.layers.disable(ALONE);
      for (const p of hidden) p.visible = false;
    }
  }
  /** The card makes shaders on the side. Whoever asks for one too early waits for it with the whole game. */
  async function ready(programs) {
    for (let i = 0; i < 400 && programs.some(p => p.isReady && !p.isReady()); i++) {
      const from = now();
      await breathe();
      if (now() - from < 1) await new Promise(go => { setTimeout(go, 4); });   /* behind the curtain there are no frames to wait for */
    }
  }
  return {
    async heat(scene) {
      const lights = [], things = [], kinds = new Map(), list = () => renderer.info.programs ?? [];
      scene.traverse(o => { if (o.isLight) lights.push(o); else if (o.geometry && o.material) { things.push(o); for (const m of [o.material].flat()) if (!kinds.has(m)) kinds.set(m, o); } });
      scene.updateMatrixWorld();
      await breathe();
      let from = now();
      const rest = async () => { await breathe(); from = now(); }, slice = () => now() - from > SLICE ? rest() : null, done = new Set();
      /* What is written somewhere is painted only now, one size after the other, see engine/writing.js. */
      for (const t of parts(scene).textures) if (t.image && !t.isRenderTargetTexture) { while (t.userData?.paint?.(true) === false) await slice(); await slice(); renderer.initTexture(t); await slice(); }
      /* The card makes shaders on the side, one after the other. To ask for anything about one makes the whole game wait until the card has done all it
         was told, so that is asked once for all of them. */
      const fresh = [], news = [];
      for (const o of new Set(kinds.values())) {
        const known = new Set(list());
        renderer.compile(o, camera, scene);
        const some = list().filter(p => !known.has(p));
        if (some.length) { fresh.push(...some); news.push(o); await rest(); await ready(some); from = now(); } else await slice();
      }
      for (const p of fresh) p.getUniforms?.();
      /* The first thing that is drawn with a new one is a frame's work by itself: only then the card really takes it in. */
      for (const o of news) { await rest(); if (o.parent) { touch(scene, lights, [o]); done.add(o); } }
      if (news.length) await rest();
      const left = things.filter(o => !done.has(o));
      while (left.length) { const some = left.splice(0, MANY).filter(o => o.parent); if (some.length) touch(scene, lights, some); await slice(); }
      await rest();
    },
    cool(scene, ...others) {
      const mine = parts(scene), used = others.map(parts);
      for (const kind of ['geometries', 'materials', 'textures']) for (const x of mine[kind]) if (!used.some(u => u[kind].has(x))) x.dispose();
    }
  };
}
