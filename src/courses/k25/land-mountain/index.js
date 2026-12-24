/* An empty place to try what stands on the ground of the Βουνό, only for us: ?place=k25/land-mountain. The hoist with its stack (land/stacker.js, land/pile.js),
   the machine of j = i + k with arrows of ε, one with cells to write, and three slabs with their benches (land/slab.js): the yard, the two shafts, the great lift.
   window.stack, window.slabs and window.mountLog have them, for the tools. */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { box } from '../../../engine/physics.js';
import { block } from '../../../engine/shapes.js';
import { parse } from '../../../theory/grammar.js';
import { createSlab } from '../land/slab.js';

export async function createPlace(game) {
  const scene = new THREE.Scene(), b = batch(), log = [], told = names => Object.fromEntries(names.map(k => [k, e => { log.push([k, e]); }]));
  scene.background = new THREE.Color('#c79be0');
  b.add(block(-70, 70, -.2, 0, -50, 50, { size: 0, skip: 'xXyzZ' }), flat(), { tint: '#a58bc4' });
  scene.add(b.build());
  let live = null;
  const names = ['open', 'letter', 'rule', 'word', 'over', 'full', 'undo', 'again', 'take', 'lay', 'drop', 'write', 'erase', 'clear'];
  const make = (id, g, o) => { const s = slabs[id] = createSlab(game, g, { id, y: 0, face: 0, silent: true, ...o, on: { ...told(names), panel() { live = s; game.panel(s.panel()); } } }); scene.add(s.group); return s; };
  const slabs = {};
  make('yard', parse('S → aSb | ε'), { x: -7, z: -4, bench: { x: 0, z: -3, long: 10, along: 'x' }, lines: 2 });
  make('shafts', parse('S → XY\nX → aXb | ε\nY → cYd'), { x: 15, z: -4, lines: 5, spare: [['Y', []], ['Y', ['c']], ['Y', ['c', 'd']], ['Y', ['X']]], heap: { x: 18, z: -3.4 }, bench: { x: 26, z: -3, long: 10 } });
  make('lift', { start: 'S', rules: [] }, { x: 40, z: -4, lines: 6, yours: true, letters: ['a', 'b', 'c'], vars: ['S', 'X', 'Y'], bench: { x: 47, z: -3, long: 10 } });
  const stack = {};
  try { Object.assign(stack, (await import('./floors.js')).createFloors(game, scene, log)); } catch (e) { console.warn(String(e?.stack ?? e)); }
  const all = [...Object.values(slabs), ...Object.values(stack)];
  Object.assign(globalThis, { slabs, stack, mountLog: log });
  return {
    scene, spots: all.flatMap(f => f.spots ?? []), mood: 'silence', spawn: { x: 0, z: 1, yaw: Math.PI },
    world: { solids: [box(-70, 70, -52, -50, 0, 5), box(-70, 70, 50, 52, 0, 5), box(-72, -70, -50, 50, 0, 5), box(70, 72, -50, 50, 0, 5), ...all.flatMap(f => f.solids ?? [])], surface: () => 'stone' },
    stop() { for (const s of Object.values(slabs)) s.drop(); game.panel(null); },
    update(dt, time, who) { for (const f of all) f.update(dt, time, who); }
  };
}
