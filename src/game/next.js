/* The way from one region into the next without a curtain (docs/engine.md, «Περάσματα»): where a point of one place is in the other,
   and the pictures of the next place on their way to the graphics card while the player still walks in this one.

   shift(from, to)      { x, y, z }: what is added to a point of the scene `from` to have the same point in the scene `to`. A scene says where
                        it stands: scene.userData.offset (land/country.js writes it). Without one it stands at 0, 0, 0
   gap(area, x, z)      metres from here to a piece of ground { x, z, w, d } or { x, z, r }
   slices(breathe) → rest()      for whoever builds a place: `await rest()` between two steps, and he who plays next door meanwhile does not feel it
   createWork()   one allowance for the whole frame, shared by every room and its stove
   createStove({ renderer, camera, breathe }) → {
     heat(scene) → Promise     every shader, picture and shape of it goes to the graphics card, a few milliseconds in each frame, so that the
                               first look at it costs no more than any other
     cool(scene, …others)      given back: the memory of the card that only this scene uses. Nothing is lost. The scene can be drawn again
                               at any time, it only has to be sent again
   }                    breathe() → Promise: kept when a new frame has begun

   BESIDE: near a passage the next place is drawn too, itself and not what stands in for it, so that the step over the line changes nothing one sees.
   createBeside({ renderer, room, keep, sharp, fault }) → {       room(name) → the room, if it is built and on the card, else null. keep(name): it is in use. sharp(): 'sharp' | 'normal' | 'low'
     enter(room)               he is in this room now, and nothing is beside it yet
     over(old, room)           he has stepped from `old` into `room`: what was here is beside him now, all of it. (After a ride: nothing is.)
     step(dt, time, who, camera, quiet)   once a frame, when the place has had its update and the camera stands: who is beside, how much of it, and its life
     whole(name)               all of that place is in the picture already: now the step over shows nothing            blind(passage)   it is not to be shown at all
     snap()                    he was put somewhere else, he has not walked there: in the next frame as much of the neighbour is there as belongs to that spot, at once
     now                       { room, p, k, reach } or null, for tools and tests
   }
   How it goes. SEE metres before a passage (fewer where the picture is not sharp) the place behind it comes into the picture: all of it, from near to far, dot by dot, in SWEEP seconds. Then it is there, and it goes in the
   same way when he is PLAY metres further away again. It is a moment that one sees once, and never a state: it used to come as far as he had come, and whoever stood still on the hill had a plain made of dots before him
   («see how from afar things can look pixelated … I was wondering how necessary it is to look like this», the user, 26/12/2026). While it comes, reach() is how many metres from the eye it is drawn, and the BAND before
   that it thins out in the squares of this game (the veil: a depth that is written over the whole picture before the neighbour is drawn, so no material of his has to know). Of two neighbours the nearer one is there.
   The neighbour is drawn after everything of this place that is not see-through and before what is (as long as only a part of it is there, after that too, because of the veil), with the same camera, moved by shift(), into the same depth. It lives: its
   alive(dt, time, who) and its people get their frame, with him and the camera where they are in its own metres. It does not tell its story: no update(), no goal, no label, no sound.

   WHAT A PLACE SAYS, all of it optional
     passages: [{ …, beside, open, see, twice }]   beside: true: this border is made for it. Without it nothing of the neighbour is drawn, and one steps over as before.   open(): can he really walk over now? Until then the neighbour is made ready and not shown (a bridge that is still up). see: metres, instead of SEE.
                               twice: [Object3D…] what this place has built of the neighbour for whoever looks from afar. It goes where the real one has come, and is never drawn while this place itself is the neighbour.
                               Build it a finger behind or below the real thing, so that the real one covers it as it comes
     scene.userData.real(name, metres)   the place `name` is drawn itself as far as so many metres from the eye: leave out what stands in for it there. 0: it is gone (land/country.js: far.real)
     scene.userData.aside(yes, metres)   this scene is drawn beside another one now: without its own sky and far land, and only so far from the eye (far.aside)
     dress()                   of the place itself: everything stands as the story has left it, at once, without a sound and without a word. Asked once, before the place is drawn beside another one,
                               if he has not been in it since it was built (whoever goes on in the Κάμπος sees the village from there, and its bridge has to be down). room.started says that he has
     Nobody is in two places: somebody of the neighbour with the name of somebody who is here is not drawn (Γιαγιά, who comes along: game/walks.js), unless that one is away (actor.away: game/company.js): then she is still over there */
import { detail } from '../engine/pace.js';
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
    /* What the renderer has counted stays that of the picture he sees, for whoever asks how heavy it was. */
    const { info } = renderer, counts = info?.render && { ...info.render };
    try { renderer.setViewport?.(-4, -4, 1, 1); renderer.render(scene, eye); } finally {
      if (counts) Object.assign(info.render, counts);
      renderer.setViewport?.(aside); renderer.autoClear = clear;
      scene.onBeforeRender = before; scene.matrixWorldAutoUpdate = auto; scene.background = sky;
      some.forEach((o, i) => { o.frustumCulled = cull[i]; });
      for (const l of [...lights, ...some]) l.layers.disable(ALONE);
      for (const p of hidden) p.visible = false;
    }
  }
  /** The card makes shaders on the side. Whoever asks for one too early waits for it with the whole game. */
  async function ready(programs, breathe) {
    for (let i = 0; i < 400 && programs.some(p => p.isReady && !p.isReady()); i++) {
      const from = now();
      await breathe();
      if (now() - from < 1) await new Promise(go => { setTimeout(go, 4); });   /* behind the curtain there are no frames to wait for */
    }
  }
  return {
    async heat(scene, pause = breathe) {
      await pause();
      const lights = [], things = [], kinds = new Map(), list = () => renderer.info.programs ?? [];
      scene.traverse(o => { if (o.isLight) lights.push(o); else if (o.geometry && o.material) { things.push(o); for (const m of [o.material].flat()) if (!kinds.has(m)) kinds.set(m, o); } });
      scene.updateMatrixWorld();
      const slice = slices(pause, now), done = new Set();
      await slice();
      /* Ask for the programs first. While the card builds them we can paint the signs.
         Asking for uniforms sooner would make the whole page wait for the card. */
      const fresh = [], news = [];
      for (const o of new Set(kinds.values())) {
        const known = new Set(list());
        renderer.compile(o, camera, scene);
        const some = list().filter(p => !known.has(p));
        if (some.length) { fresh.push(...some); news.push(o); }
        await slice();
      }
      for (const t of parts(scene).textures) if (t.image && !t.isRenderTargetTexture) {
        while (t.userData?.paint?.(true) === false) await slice();
        await slice(); renderer.initTexture(t); await slice();
      }
      await ready(fresh, pause);
      for (const p of fresh) { p.getUniforms?.(); await slice(); }
      /* The first thing that is drawn with a new one is a frame's work by itself: only then the card really takes it in. */
      for (const o of news) { await pause(); if (o.parent) { touch(scene, lights, [o]); done.add(o); } }
      if (news.length) await pause();
      const left = things.filter(o => !done.has(o));
      while (left.length) { const some = left.splice(0, MANY).filter(o => o.parent); if (some.length) touch(scene, lights, some); await slice(); }
      await pause();
    },
    cool(scene, ...others) {
      const mine = parts(scene), used = others.map(parts);
      for (const kind of ['geometries', 'materials', 'textures']) for (const x of mine[kind]) if (!used.some(u => u[kind].has(x))) x.dispose();
    }
  };
}

/** For whoever builds a place: a place is half a second of work, and he still plays next door. → rest(), to be waited for between two steps: when they have taken longer than a slice it gives the
    frame back. breathe: game.breathe. Without it (a test) nobody waits, and behind the curtain it is over at once. */
export function slices(breathe, now = () => performance.now()) {
  if (breathe?.slice) return breathe.slice;
  let from = now();
  return async () => { if (breathe && now() - from > SLICE) { await breathe(); from = now(); } };
}

/** One queue even when three passages are within reach. Only the builder invited this frame
    may run. A download finishing or a new builder starting does not buy another slice.
    Behind the curtain finish only the destination, then spend a bounded time on its pictures. */
export function createWork(now = () => performance.now()) {
  const waiting = [];
  let active, until = 0, hurry = null;
  function wake(i) { if (i >= 0) waiting.splice(i, 1)[0].go(); }
  function forRoom(name) {
    const rush = () => name === hurry && now() < until;
    const breathe = () => rush() ? null : new Promise(go => { waiting.push({ name, go }); });
    breathe.slice = () => active === name && now() < until ? null : breathe();
    return breathe;
  }
  return {
    forRoom,
    frame(first, ms) {
      const i = waiting.findIndex(w => w.name === first);
      if (!waiting.length || hurry) return;
      active = waiting[i < 0 ? 0 : i].name; until = now() + ms;
      wake(i < 0 ? 0 : i);
    },
    async behind(name, task, ms = Infinity) {
      active = hurry = name; until = now() + ms;
      wake(waiting.findIndex(w => w.name === name));
      let alarm;
      try {
        return await (ms === Infinity ? task : Promise.race([task, new Promise(go => { alarm = setTimeout(go, ms); })]));
      } finally { clearTimeout(alarm); active = undefined; hurry = null; until = 0; }
    }
  };
}

/* ---------- Beside: the next place, itself, near a passage ---------- */
/* SEE: so many metres before the passage all of it is there (at detail.reach 1). PLAY: so many more before it goes again, and so much nearer another one has to be. WHOLE: from here on it is surely all there, and it has to be
   more than the two strips of a border lie apart. SWEEP: seconds from nothing to all. BAND: the part of its reach over which it thins out while it comes. */
export const SEE = { sharp: 46, normal: 30, low: 20 }, PLAY = 8, WHOLE = 6, SWEEP = 1.2, BAND = .3;
/** Is the neighbour to be there, 1 or 0, for somebody s metres from the passage? was: it is there already. */
export const part = (s, see, was = false) => +(s < see + (was ? PLAY : 0));
/** So many metres from the eye it is drawn then. away: from the eye to the passage. far: how far the lens sees. Infinity: everything. */
export const reach = (k, away, far) => k >= 1 ? Infinity : k <= 0 ? 0 : away + far * 1.3 * k * k;

/** A depth over the whole picture, `reach` metres from the eye and nearer by up to BAND of that from dot to dot: what is drawn after it comes through where it is nearer. */
function createVeil(renderer) {
  const scene = new THREE.Scene(), g = new THREE.BufferGeometry(), front = { value: new THREE.Vector4() }, lens = { value: new THREE.Vector2() };
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  /* The squares of fades() in engine/batch.js, sixteen steps; where the picture is not sharp, a weak computer, four steps of two dots: every dot of the whole picture pays for this once.
     f: reach, band, and the two numbers that make a depth of a distance */
  const squares = { fine: 'vec2 q = mod(floor(gl_FragCoord.xy), 4.), a = mod(q, 2.), b = floor(q * .5); float t = (mod(2. * a.x + 3. * a.y, 4.) * 4. + mod(2. * b.x + 3. * b.y, 4.) + .5) / 16.;', coarse: 'vec2 a = mod(floor(gl_FragCoord.xy), 2.); float t = (mod(2. * a.x + 3. * a.y, 4.) + .5) / 4.;' };
  const kinds = Object.fromEntries(Object.entries(squares).map(([name, t]) => [name, new THREE.ShaderMaterial({
    uniforms: { front, lens }, colorWrite: false,
    vertexShader: 'uniform vec4 front; uniform vec2 lens; varying vec2 ray; flat varying vec4 f; void main() { ray = position.xy * lens; f = front; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 ray; flat varying vec4 f; void main() { ${t} gl_FragDepth = clamp(f.z + f.w / (f.x * (1. - f.y * t) * inversesqrt(1. + dot(ray, ray))), 0., 1.); }`
  })]));
  const mesh = new THREE.Mesh(g, kinds.fine);
  mesh.frustumCulled = false; scene.add(mesh); scene.matrixWorldAutoUpdate = false;
  /* made now, behind the first curtain, and not on the bridge */
  for (const m of Object.values(kinds)) { mesh.material = m; try { renderer.compile?.(scene, new THREE.PerspectiveCamera()); } catch { /* then when it is first drawn */ } }
  return (renderer, camera, metres, fine) => { const p = camera.projectionMatrix.elements; mesh.material = fine ? kinds.fine : kinds.coarse; front.value.set(metres, BAND, .5 - .5 * p[10], .5 * p[14]); lens.value.set(1 / p[0], 1 / p[5]); renderer.render(scene, camera); };
}

export function createBeside({ renderer, room, keep = () => {}, sharp = () => 'sharp', fault = e => console.error(e) }) {
  /* Something that is drawn last of all that is solid in the place he is in: after it comes the neighbour (three.js draws what is see-through later still). */
  const hook = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }));
  hook.frustumCulled = false; hook.matrixAutoUpdate = false; hook.renderOrder = 1e9;
  /* In a group of its own: the order of a group counts before that of a thing, and the village gives its groups one (town.js). Without it the veil lay over houses that had not been drawn yet, and they were gone. */
  const late = new THREE.Group(); late.renderOrder = 1e9; late.matrixAutoUpdate = false; late.name = 'beside'; late.add(hook);
  const eye = new THREE.PerspectiveCamera(), veil = createVeil(renderer), hidden = [], balls = new WeakMap(), box = new THREE.Box3();
  eye.matrixWorldAutoUpdate = false; eye.matrixAutoUpdate = false;
  let here = null, now = null, drawing = false, told = null, aside = null, sudden = false;   /* aside: the scene that has been told it is drawn beside another one */
  const hide = o => { if (o.visible) { o.visible = false; hidden.push(o); } };
  /** What was put away is back: it is put away anew in every frame, as far as the real one has come by then. */
  const mend = () => { for (const o of hidden.splice(0)) o.visible = true; };
  /** The far land of a place hears how far its neighbour is drawn itself, and when it is gone: only when that changes, for it sifts everything again (engine/sieve.js). */
  function tell(scene, name, metres) {
    if (told && (told.scene !== scene || told.name !== name)) { told.scene.userData.real?.(told.name, 0); told = null; }
    if (scene?.userData.real) { scene.userData.real(name, metres); told = { scene, name }; }
  }
  /** A scene hears it when it begins to be the neighbour, and when that is over: not in every frame. */
  function role() { const s = now && now.k > 0 ? now.room.place.scene : null; if (s !== aside) { aside?.userData.aside?.(false); aside = s; } s?.userData.aside?.(true, now.reach); }
  const ball = o => { let b = balls.get(o); if (!b) { o.updateWorldMatrix(true, true); balls.set(o, b = box.setFromObject(o).getBoundingSphere(new THREE.Sphere())); } return b; };

  function draw(r, camera) {
    const scene = now.room.place.scene, d = shift(here.place.scene, scene), sky = scene.background, clear = r.autoClear, count = r.info.autoReset, e = eye.matrixWorld.elements;
    eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse); eye.matrixWorld.copy(camera.matrixWorld); e[12] += d.x; e[13] += d.y; e[14] += d.z;
    eye.matrixWorldInverse.copy(eye.matrixWorld).invert(); eye.position.set(e[12], e[13], e[14]); eye.quaternion.copy(camera.quaternion);
    eye.near = camera.near; eye.far = camera.far; eye.fov = camera.fov; eye.aspect = camera.aspect; eye.zoom = camera.zoom;
    /* While it is only partly there, whatever stands by itself beyond its reach is put away for this one picture: the veil would hide every dot of it, but each thing that is sent to the
       card costs a weak computer as much as some hundred triangles. Asked as three.js asks whether a thing is in the picture: by the ball round it. */
    const partly = now.reach * (1 - BAND) < camera.far, away = [];
    if (partly) scene.traverseVisible(o => {
      const b = o.geometry && o.frustumCulled && o.layers.mask ? o.boundingSphere ?? (o.isInstancedMesh ? null : o.geometry.boundingSphere) : null; if (!b) return;   /* many of one thing are where each of them is, not where their shape is */
      const m = o.matrixWorld.elements, x = b.center.x, y = b.center.y, z = b.center.z, size = Math.sqrt(Math.max(m[0] * m[0] + m[1] * m[1] + m[2] * m[2], m[4] * m[4] + m[5] * m[5] + m[6] * m[6], m[8] * m[8] + m[9] * m[9] + m[10] * m[10]));
      if (Math.hypot(m[0] * x + m[4] * y + m[8] * z + m[12] - e[12], m[1] * x + m[5] * y + m[9] * z + m[13] - e[13], m[2] * x + m[6] * y + m[10] * z + m[14] - e[14]) - b.radius * size > now.reach) { o.visible = false; away.push(o); }
    });
    drawing = true; r.autoClear = false; r.info.autoReset = false; scene.background = null;
    try { if (partly) veil(r, eye, now.reach, sharp() === 'sharp'); r.render(scene, eye); } catch (x) { fault(x); }
    finally { for (const o of away) o.visible = true; scene.background = sky; r.autoClear = clear; r.info.autoReset = count; drawing = false; }
  }
  /* Only in a picture of the place he is in, as he sees it: not while its things are sent to the card one by one, beside the edge of the canvas (the stove above) */
  hook.onAfterRender = (r, scene, camera) => { if (now && now.k > 0 && !drawing && scene === here?.place.scene && camera.layers.mask & 1) draw(r, camera); };

  const blind = p => !!p.open && !p.open();
  const b = {
    get now() { return now; }, get on() { return !!now && now.k > 0; },
    enter(room_) { mend(); tell(null); here = room_; now = null; role(); room_.place.scene.add(late); },
    over(old, room_) { mend(); tell(null); now = now?.room === room_ && now.k >= 1 ? { room: old, p: null, k: 1, reach: Infinity } : null; here = room_; role(); room_.place.scene.add(late); },
    whole: name => !!now && now.room.name === name && now.k >= 1, blind, snap() { sudden = true; },
    step(dt, time, who, camera, quiet = false) {
      mend();
      let best = null;
      if (!quiet) for (const p of here.place.passages ?? []) {
        if (!p.beside || p.when && !p.when() || blind(p)) continue;
        const there = room(p.to); if (!there) continue;
        const was = there === now?.room, s = gap(p, who.x, who.z), want = part(s, (p.see ?? SEE[sharp()] ?? SEE.normal) * detail.reach, was), near = s - (was ? PLAY : 0);
        if ((was || want) && (!best || near < best.near)) best = { there, p, want, near };
      }
      const jump = sudden; sudden = false;
      if (jump && now && best?.there !== now.room) { now = null; tell(null); role(); }
      if (now && best && best.there !== now.room) best = null;   /* first the one that is there goes */
      if (!now && best) {
        now = { room: best.there, p: best.p, k: 0, reach: 0 };
        if (!now.room.started && !now.room.dressed) { now.room.dressed = true; try { now.room.place.dress?.(); } catch (x) { fault(x); } }
      }
      if (!now) return;
      if (best) now.p = best.p;
      const to = best ? best.want : 0, by = jump ? 1 : dt / SWEEP;
      now.k = to > now.k ? Math.min(to, now.k + by) : Math.max(to, now.k - by);
      if (now.k <= 0) now = null;
      if (!now) { tell(null); return void role(); }
      const there = now.room, d = shift(here.place.scene, there.place.scene), e = camera.position;
      keep(there.name);
      now.reach = reach(now.k, now.p ? gap(now.p, e.x, e.z) : 0, camera.far); role();
      const full = now.reach * (1 - BAND);
      hook.material.transparent = full < camera.far;   /* as long as there is a veil, also after what is see-through here: it hid the shadows on the ground and the beam of the lighthouse */
      /* what stands in for it goes where it is itself: the far land of this place, and what this place has built of it */
      tell(here.place.scene, there.name, full);
      for (const o of now.p?.twice ?? []) { const s = ball(o); if (Math.hypot(s.center.x - e.x, s.center.y - e.y, s.center.z - e.z) + s.radius < full) hide(o); }
      for (const p of there.place.passages ?? []) if (p.to === here.name) for (const o of p.twice ?? []) hide(o);
      /* its life, with him and the lens where they are over there. And nobody is in two places */
      const w = { ...who, x: who.x + d.x, y: who.y + d.y, z: who.z + d.z };
      e.x += d.x; e.y += d.y; e.z += d.z; camera.updateMatrixWorld();
      try {
        there.place.alive?.(dt, time, w);
        for (const a of there.actors) if (a.name && a.model?.root && here.actors.some(o => o.name === a.name && !o.away)) hide(a.model.root);
        for (let i = there.actors.length; i--;) there.actors[i]?.update(dt, time, w);
      } catch (x) { fault(x); } finally { e.x -= d.x; e.y -= d.y; e.z -= d.z; camera.updateMatrixWorld(); }
    }
  };
  return b;
}
