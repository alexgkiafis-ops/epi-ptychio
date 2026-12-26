/* What stands still in the clockmakers' town, and the walkable world it makes. The same roofs tell the camera
   what it can leave out and the long shadows where to fall. The sky and the whole view south belong to the country. */
import * as THREE from 'three';
import { floorAt } from '../../../engine/physics.js';
import { createEye } from '../../../engine/sieve.js';
import { createCountry } from '../land/country.js';
import { paints } from './paint.js';
import { bake, createGlow } from '../plain/look.js';
import { createStill } from '../plain/built.js';
import { house, dressHouse, slide, tower, scaffold } from './houses.js';
import { ground, terraces } from './hill.js';
import { HOUSES } from './plan.js';
import { tools } from './kit.js';
import { sunlight } from './sun.js';
import { bridge } from './bridge.js';
import { clock } from './clock.js';
import { createProps } from '../plain/props.js';
import { workshops } from './workshops.js';
import { square } from './square.js';
import { outskirts } from './road.js';

export function createRoom(game) {
  const scene = new THREE.Scene(), far = createCountry('k25/town', { scene, lit: () => game.shared.lit });
  /* The plain is a level floor. Keep its camera rules across the boards too, including when
     looking up at the clock, so the lens does not rise as the player changes banks. */
  const solids = [], world = { solids, ground: (x, z) => z < 39 ? ground(x, z) : undefined, slide, floor: 1,
    narrow: (x, z) => z < 32 || z > 87, surface: (s, x, z) => s?.surface ?? (z > 32 ? 'soil' : 'stone') };
  const b = createStill({ bake }), look = paints(), t = tools(b, look.mat, solids, undefined, 0, undefined, look.at);
  terraces(t, solids);
  const counts = {}, fires = [];
  for (const h of HOUSES) { const n = t.stats.n; house(t, h); dressHouse(t, h, fires); counts[h.id] = t.stats.n - n; }
  tower(t); scaffold(t); clock(t);
  const T = createProps(look.farm), lights = [];
  workshops(t, lights); square(t, T, solids, lights); outskirts(t, T, solids, look.farm);
  const passage = bridge(scene, look.mat, solids, true);
  const glow = createGlow(lights.length); lights.forEach(([x, y, z, r], i) => glow.set(i, { x, y, z, r, colour: '#ffd47c' })); scene.add(glow.mesh);
  const roofAt = (x, z) => floorAt(world, x, z, .01, 100);
  const blocks = HOUSES.map(({ x, z, w, d, k, eave, shop }) => {
    const s = Math.abs(k) * w / 2;
    return [x - w / 2, x + w / 2, z - d + s, z - s - (shop ? 4 : 0), eave];
  });
  scene.userData.blocks = blocks;
  const before = scene.onBeforeRender, eye = createEye(() => blocks);
  const still = b.build(), light = sunlight(still); scene.add(still);
  scene.onBeforeRender = function (r, s, camera, ...more) {
    before.call(this, r, s, camera, ...more);
    eye.whole = scene.userData.eye.whole; eye.limit(scene.userData.eye.far); b.look(eye.look(camera));
  };
  return { scene, world, passages: [passage], eye, lightAt: (x, z) => light(x, game.hero?.y ?? ground(x, z), z), roofAt, counts, fires, spawn: { x: 63.5, z: 93.7, y: 1, yaw: Math.PI + .9, pitch: -.06 },
    update(dt, time) { far.tick(time); look.wind(time); } };
}
