/* An empty place, only for us: ?place=k25/ways. It stands where the plain is and builds nothing but what one stands on, so all that is seen is the
   country as it looks from afar (land/country.js). Here one tries the passages: over the bridge to the coast and back, and the rides (land/ride.js).
   As another region: createPlace(game, 'k25/mountain'), for tools that need the far end of a line before its region is built. */
import * as THREE from 'three';
import { box } from '../../../engine/physics.js';
import { createCountry, toRegion } from '../land/country.js';
import { createRide } from '../land/ride.js';

const N = Math.PI, W = -Math.PI / 2;
/** Where one stands in each of them, points of the country. */
const START = { 'k25/ways': [6, 1, -58, N], 'k25/plain': [6, 1, -58, N], 'k25/mountain': [-450, 4, -106, W], 'k25/plateau': [-637, 50, -106, W], 'k25/tower': [-822, 0, -88, 0] };

export async function createPlace(game, name = 'k25/ways') {
  const scene = new THREE.Scene(), here = ([x, y, z, yaw]) => ({ ...toRegion(name, { x, y, z }), yaw, look: yaw }), [, floor] = START[name];
  await game.breathe?.();
  const far = createCountry(name, { scene, lit: () => game.shared.lit });
  await game.breathe?.();
  const solids = [], plain = name === 'k25/ways' || name === 'k25/plain', local = (x, z) => toRegion(name, { x, y: floor, z }), ride = createRide(game);
  if (plain) {
    /* The bridge, with the canal on both sides of it: water is no floor. The village beyond is the coast's. */
    const wall = (x0, x1, z0, z1) => { const a = local(x0, z0), b = local(x1, z1); solids.push(box(a.x, b.x, a.z, b.z, -1, 4)); };
    wall(-90, 3.9, -54.4, -53.9); wall(8.1, 90, -54.4, -53.9); wall(3.6, 4, -54, -44); wall(8, 8.4, -54, -44); wall(3.6, 8.4, -44.4, -44);
  }
  const at = local(-114, -107.4), board = { id: 'train', x: at.x, z: at.z, w: 3, d: 1, verb: 'Ανέβα', title: 'Τρένο', do: () => ride('train') };
  const start = here(START[name]), cross = toRegion(name, { x: 6, y: 1, z: -47.5 });
  return {
    scene, far, world: { solids, surface: () => 'soil', floor: toRegion(name, { x: 0, y: floor, z: 0 }).y }, lightAt: () => 1, spawn: { ...start, pitch: .1 }, ride,
    leave: { to: 'k25' }, spots: plain ? [board] : [{ id: 'back', x: start.x, z: start.z, reach: 6, verb: 'Ανέβα', title: 'Πίσω', do: () => ride(name === 'k25/mountain' ? 'train' : name === 'k25/plateau' ? 'cable' : 'boat') }],
    passages: plain ? [{ ...cross, w: 4.4, d: 3, to: 'k25/coast', near: 50 }] : [],
    update(dt, time) { far.tick(time); }
  };
}
