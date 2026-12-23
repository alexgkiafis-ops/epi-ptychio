/* The yard of the department, late on a hazy afternoon. This file only puts the pieces together:
   buildings.js, ground.js, beyond.js, horizon.js and doors.js make what you see; layout.js says where it is.
   What the yard shows of a player's progress:
     setDesks(share)   how much of the class is back at its desks, 0 to 1. The pile across the way east gets lower by one desk
                       for every twelfth, and only at 1 is it gone. What you bump into changes with it
     setBar(share)     how far the class is, 0 to 1: the tube of light over the door of K25
     step()            where the pile is, 0 to STEPS
   What is said about the pile depends on how much of it is left, so the yard keeps three lists of BARRIERS (src/content/talk.js)
   up to date itself: `desks` (desks.js), `cleaner` (first what the guard has noticed, guard.js, then what it always says)
   and `gate` (doors.js). Each is a new list after every step, so it is told from its beginning. */
import * as THREE from 'three';
import { batch, flat } from '../engine/batch.js';
import { BARRIERS } from '../content/talk.js';
import { SPAWN, STEPS, stack, stepOf, world } from './layout.js';
import { bake, groundLight, lamps } from './light.js';
import { C } from './palette.js';
import { mason } from './mason.js';
import { createSkins } from './skins.js';
import { addBuildings } from './buildings.js';
import { createGround } from './ground.js';
import { addBeyond } from './beyond.js';
import { createSky } from './horizon.js';
import { GATE_SAYS, createDoors } from './doors.js';
import { addThings } from './things.js';
import { addTrees } from './trees.js';
import { GUARD_SAYS, createGuard } from './guard.js';
import { addSeat, createGranny } from './granny.js';
import { createPile, pileSays } from './desks.js';

/** Where the haze begins and where it has swallowed everything. The yard itself stays clear. */
const HAZE = [28, 100];

export function createYard() {
  /* The shadows on the ground are painted once, from what stands in the yard for good: so without the pile. It stands in the shade anyway. */
  stack(STEPS);
  const scene = new THREE.Scene(), b = batch(bake), light = groundLight(), guard = createGuard(), skins = createSkins();
  stack(0);
  scene.background = new THREE.Color(C.sky);
  scene.fog = new THREE.Fog(C.haze, ...HAZE);
  lamps(scene);
  /* What the builders work with: add(shape, material, { at, tint, light, line }), the materials, and the sheet of pictures.
     The names let tools/look.js tell walls from things. order: near things first, the sky last, so that less is painted twice. */
  const named = (name, order, m) => { m.name = name; m.userData.order = order; return m; };
  const building = (name, map) => { const m = named('building ' + name, 0, flat(map)); m.userData.hazy = named(m.name, 1, flat(map, { fog: true })); return m; };
  const k = {
    ...skins, add: mason(b), wall: building('wall', skins.wall), pics: building('pics', skins.map), plain: building('plain'),
    cut: named('building cut', 2, flat(skins.map, { alphaTest: .5, fog: true })),
    /* What the wet floor mirrors. After the ground, which hides all of it but there. */
    under: { wall: named('mirror', -1, flat(skins.wall)), plain: named('mirror', -1, flat()) }
  };
  addBuildings(k); addBeyond(k);
  const ground = createGround(k, light), doors = createDoors(k);
  const sky = createSky();
  sky.name = 'sky';
  /* For the checks: what buildings, ground, sky and the world beyond cost, without the things that stand in the yard.
     calls: the materials in the batch, and every mesh of its own (the spare door and the wedge of light are not always drawn). */
  let loose = 0, calls = 9;
  for (const part of [sky, ground, doors.group]) part.traverse(o => { if (o.isMesh) { calls++; loose += (o.geometry.index ?? o.geometry.attributes.position).count / 3; } });
  scene.userData.setting = { triangles: Math.round(k.add.triangles + loose), calls };
  addThings(b); addTrees(b); addSeat(b);
  const still = b.build(), mirror = still.children.filter(o => o.name === 'mirror'), view = new THREE.Frustum(), lens = new THREE.Matrix4();
  const granny = createGranny(), pile = createPile(bake), always = BARRIERS.cleaner;
  scene.add(sky, ground, still, doors.group, guard.root, granny.root, pile.group);
  const tell = () => { BARRIERS.desks = pileSays(pile.step); BARRIERS.cleaner = [GUARD_SAYS[pile.step], ...always]; };
  BARRIERS.gate = GATE_SAYS;
  tell();
  /* The world upside down is drawn only while the wet floor is in the picture. */
  scene.onBeforeRender = (renderer, self, camera) => {
    const seen = view.setFromProjectionMatrix(lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsBox(ground.userData.wet);
    for (const o of mirror) o.visible = seen;
  };
  return {
    scene, world, spawn: SPAWN, lightAt: light.lightAt, guard, granny,
    update(dt, time, who) { guard.update(dt, time, who); granny.update(dt, time, who); doors.update(dt); ground.userData.watch(who); },
    setDesks(share) {
      const step = stepOf(share);
      if (step === pile.step) return;
      pile.set(step); stack(step); tell();
    },
    /** now: at once, for a picture. Otherwise the light creeps there while you watch. */
    setBar: doors.bar,
    step: () => pile.step,
    /** k: 0 closed, 1 open. */
    setDoor: doors.set,
    /** Somebody tried a locked door: shake it. */
    knock: doors.knock
  };
}
