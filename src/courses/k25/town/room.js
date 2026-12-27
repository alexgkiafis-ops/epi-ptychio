/* The belt and what stands still in the clockmakers' town, and the walkable world it makes. The same roofs tell the camera
   what it can leave out and the long shadows where to fall. The sky and the whole view south belong to the country.
   It is built and lit as the Κάμπος is, whose town it is: the plain's builder and pictures (built.js, look.js), its light in every corner and its one flat blot for a shadow (sun.js). */
import * as THREE from 'three';
import { cover } from '../../../engine/cover.js';
import { costume } from '../../../engine/paint.js';
import { circle, floorAt } from '../../../engine/physics.js';
import { createEye } from '../../../engine/sieve.js';
import { slices } from '../../../game/next.js';
import { createCountry } from '../land/country.js';
import { paints } from './paint.js';
import { createGlow, createLook } from '../plain/look.js';
import { createBuilder, createStill } from '../plain/built.js';
import { house, dressHouse, slide, tower, scaffold } from './houses.js';
import { ground, terraces } from './hill.js';
import { HOUSES } from './plan.js';
import { tools } from './kit.js';
import { light, shadows } from './sun.js';
import { bridge } from './bridge.js';
import { clock } from './clock.js';
import { createProps } from '../plain/props.js';
import { plate } from './plate.js';
import { workshops } from './workshops.js';
import { square } from './square.js';
import { DECK, EDGE, FAIR } from './carousel.js';
import { createFair } from './fair.js';
import { createOven } from './oven.js';
import { belt, outskirts } from './road.js';

const ROUND = [FAIR[0] - 4.6, FAIR[1], FAIR[2] - 4.6, FAIR[0] + 4.6, FAIR[1] + 6.3, FAIR[2] + 4.6];
/** now: the seconds of the carousel, those of the world. A test has its own. */
export async function createRoom(game, { now = game.now } = {}) {
  const rest = slices(game.breathe);   /* it is built while he still walks in the plain: rest() gives the frame back whenever a slice of the work is over (game/next.js) */
  const scene = new THREE.Scene(), far = await createCountry('k25/town', { scene, lit: () => game.shared.lit }, rest);
  await rest();
  /* The plain is a level floor. Keep its camera rules across the boards too, including when
     looking up at the clock, so the lens does not rise as the player changes banks. */
  const solids = [], world = { solids, ground: (x, z) => z < 39 ? ground(x, z) : undefined, slide, floor: 1,
    narrow: (x, z) => z < 32 || z > 87, surface: (s, x, z) => s?.surface ?? (z > 32 ? 'soil' : 'stone') };
  const plain = await createLook({}, {}, rest), b = createStill({ bake: light, cell: 4 }), look = await costume(rest, () => paints(plain)), floors = [], t = tools(b, look.mat, solids, undefined, 0, { n: 0, floors, B: createBuilder({ mat: look.mat, at: look.farm }) }, look.at);
  await rest(); terraces(t, solids); await rest();
  const counts = {}, fires = [];
  for (const h of HOUSES) { const n = t.stats.n; house(t, h); dressHouse(t, h, fires); counts[h.id] = t.stats.n - n; await rest(); }
  tower(t); await rest(); scaffold(t); clock(t); await rest();
  const T = createProps(look.farm), lights = [];
  /* What stands inside each shop is a thing of its own, drawn only for a lens that can look in through its mouth: from the street before it, never from the square over its roof. */
  const rooms = HOUSES.filter(h => h.shop).map(h => ({ h, still: createStill({ bake: light }) })), inside = h => tools(rooms.find(r => r.h === h).still, look.mat, solids, undefined, 0, t.stats, look.at);
  await rest(); workshops(t, lights, inside); await rest(); square(t, T, solids, lights); await rest(); const steps = outskirts(t, T, solids, look.farm); await rest();
  const fair = createFair(look, { solids, world, clock: now }); scene.add(fair.group); await rest();
  /* The bakery's cuckoo, trays and smoke (oven.js). It tells the town's own sounds when to play: a place that is only drawn beside another says nothing. */
  const oven = await createOven({ sound: (name, o) => game.sound?.(name, o), rest }); scene.add(oven.group); await rest();
  /* All that anybody here moves is where it is by now before somebody bumps into it, and a friend sits on the horse of this picture and not on the one of half a second ago */
  let asked = false; const turn = () => { fair.step(); asked = true; };
  const backs = world.rafts, moving = backs.concat(steps);
  /* 27/12/2026. A reader keeps the same plank under him. Use the actual angle, even
     when several turns of the game clock fit between two pictures of the book. */
  world.carrier = b => {
    const x = b.x - FAIR[0], z = b.z - FAIR[2];
    if (Math.hypot(x, z) > EDGE + .1 || Math.abs(b.y - FAIR[1] - DECK) > .05) return null;
    const start = fair.angle;
    return () => {
      const by = fair.angle - start, u = Math.cos(by), v = Math.sin(by);
      return { x: FAIR[0] + x * u + z * v, z: FAIR[2] + z * u - x * v, y: b.y, by };
    };
  };
  Object.assign(world, { beforeDrive(m, want) { turn(); world.rafts = game.shared.lit?.mills ? moving : backs; return want; }, passenger: fair.friend });
  const passage = bridge(scene, look.mat, solids, true);
  const glow = createGlow(lights.length); lights.forEach(([x, y, z, r], i) => glow.set(i, { x, y, z, r, colour: '#ffd47c' })); scene.add(glow.mesh);
  const roofAt = (x, z) => floorAt(world, x, z, .01, 100);
  const blocks = HOUSES.map(({ x, z, w, d, k, eave, shop }) => {
    const s = Math.abs(k) * w / 2;
    return [x - w / 2, x + w / 2, z - d + s, z - s - (shop ? 4 : 0), eave];
  });
  scene.userData.blocks = blocks;
  const before = scene.onBeforeRender, eye = createEye(() => blocks);
  await rest(); const still = await b.build(rest); await rest(); const roll = belt(still); await rest();
  for (const r of rooms) { r.group = r.still.build(); r.group.name = 'inside ' + r.h.id; scene.add(r.group); }
  /* The mouth of a shop is 3.2 m high and its room 4 m deep: over the line from the foot of its back wall through its lintel nobody sees into it, nor from behind its front. */
  const into = ({ x, y, z }, h) => z > h.z ? y < h.y + 3.6 + .85 * (z - h.z) : z > h.z - 4.1 && Math.abs(x - h.x) < 1.9 && y < h.y + 3.3;
  /* The roof of the carousel is round and over one's head as the leaves of a tree are, and looks the same however far it has turned. */
  const shade = await shadows(world, floors, { casts: [{ ...circle(FAIR[0], FAIR[2], 4.4, FAIR[1] + 3.6, FAIR[1] + 6.3), crown: true }], rest }); scene.add(still, b.take(shade.mesh)); cover(scene, still); await rest();
  scene.onBeforeRender = function (r, s, camera, ...more) {
    before.call(this, r, s, camera, ...more);
    eye.whole = scene.userData.eye.whole; eye.limit(scene.userData.eye.far); b.look(eye.look(camera));
    for (const r of rooms) if (r.group.visible = eye.whole || into(eye, r.h)) r.still.look(eye);
    fair.group.visible = !eye.hides(...ROUND);   /* it goes by itself, so it is asked by itself: from the streets below the houses are before it */
    oven.look(eye);
  };
  /* Only a reload starts him here. A few steps along the lane put the lens clear of the blue rail behind his head. */
  return { scene, world, sign: plate(look.mat.ink, look.at.time), passages: [passage], eye, fair, oven, turn, lightAt: (x, z) => shade.at(x, game.hero?.y ?? ground(x, z), z), roofAt, counts, fires, spawn: { x: 58, z: 91, y: 1, yaw: Math.PI + .9, pitch: .03 },
    update(dt, time) { if (game.shared.lit?.mills) roll(time); if (!asked) fair.step(); asked = false; fair.show(); oven.update(dt, time); far.tick(time); look.wind(time); } };
}
