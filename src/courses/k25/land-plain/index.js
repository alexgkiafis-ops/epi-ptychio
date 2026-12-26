/* An empty place to try what stands on the ground of the Κάμπος, only for us: ?place=k25/land-plain. In front of him the five drawings (floors.js), each on ground as large as
   the plain has for it, and behind him the rails of the yard, which take his feet as in the plain (land/rails.js). window.plain has all of them, for the tools, and window.plainLog what they told. */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { box } from '../../../engine/physics.js';
import { block } from '../../../engine/shapes.js';
import { parse } from '../../../theory/regex.js';
import { button, row } from '../../../ui/pieces.js';
import { createRails, guide } from '../land/rails.js';
import { createFloors } from './floors.js';

export async function createPlace(game) {
  const scene = new THREE.Scene(), b = batch(), spots = [], solids = [];
  scene.background = new THREE.Color('#f3c27a');
  b.add(block(-90, 90, -.2, 0, -70, 90, { size: 0, skip: 'xXyzZ' }), flat(), { tint: '#d9b06a' });
  const log = [], on = Object.fromEntries(['ready', 'take', 'step', 'back', 'end', 'wrong', 'hold', 'lay', 'drop', 'refused', 'drawn', 'turn', 'start', 'final', 'press', 'roll', 'stay'].map(k => [k, (...a) => log.push([k, ...a])]));
  const plain = createFloors(game, scene, on, b);
  scene.add(b.build());
  plain.rails = Object.fromEntries([['ba', 24], ['a ∪ b', 32], ['a*', 41], ['(ba)*', 51], ['b*a*', 61]].map(([t, z]) => { const r = createRails(game, parse(t), { id: t, x: -60, z, sign: true, on, silent: true }); r.walk(); scene.add(r.group); return [t, r]; }));
  const all = [...plain.all, ...Object.values(plain.rails)];
  for (const f of all) { spots.push(...f.spots); solids.push(...f.solids); }
  Object.assign(globalThis, { plain, plainLog: log });
  const world = { solids: [box(-90, 90, -72, -70, 0, 5), box(-90, 90, 90, 92, 0, 5), box(-92, -90, -70, 90, 0, 5), box(90, 92, -70, 90, 0, 5), ...solids], surface: () => 'stone' };
  guide(world, Object.values(plain.rails));
  let held = null;
  return {
    scene, spots, mood: 'silence', spawn: { x: 0, z: 6, yaw: Math.PI },
    world,
    update(dt, time, who) {
      for (const f of all) f.update(dt, time, who);
      const now = plain.all.find(f => f.held) ?? null;
      if (now !== held) { held = now; game.panel(now ? row(button('Άφησέ το', () => now.drop(), { key: 'KeyQ' })) : null); }
    }
  };
}
