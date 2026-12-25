/* The five drawings of the plain on the ground they get there, for the empty test place (index.js), and a ramp with sacks behind the one that counts. */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { block, loft } from '../../../engine/shapes.js';
import { createCounter } from '../land/counter.js';
import { createDiscs } from '../land/discs.js';
import { COUNTER, ENTRY, MOUNTAIN, NAMES, SILO, exitOf, placed } from '../land/floor-plain.js';
import { SENTENCES, createFloor } from '../land/floor.js';
import { createMany } from '../land/many.js';

const N = Math.PI, GROUND = { signalIn: { x0: -7, x1: 7, z0: -48, z1: -36, face: 0 }, signalOut: { x0: -7, x1: 7, z0: -11, z1: 0, face: N }, toMountain: { x0: 20, x1: 31, z0: -12, z1: 0, face: N }, toSilo: { x0: 31, x1: 42, z0: -12, z1: 0, face: N }, counter: { x0: -45, x1: -23, z0: -9, z1: 0, face: N } };

/** So many sacks lie on the ramp. */
function createRamp(scene, x, z) {
  const b = batch(), m = flat(), sacks = []; b.add(block(x - 3.5, x + 3.5, 0, .5, z - 2, z + 1.4, { size: 0 }), m, { tint: '#8a5a2c', line: true }); scene.add(b.build());
  for (let i = 0; i < 9; i++) { const s = batch(); s.add(loft([[0, .3], [.3, .38], [.62, .16], [.8, .24]], 8), m, { tint: '#e3c48e', line: true }); const g = new THREE.Group(); g.add(s.build()); g.position.set(x - 2.8 + i % 5 * 1.1, .5, z + .6 - Math.floor(i / 5) * 1.1); g.visible = false; scene.add(g); sacks.push(g); }
  return n => sacks.forEach((s, i) => { s.visible = i < n; });
}

export function createFloors(game, scene, on, b) {
  for (const g of Object.values(GROUND)) b.add(block(g.x0, g.x1, 0, .004, g.z0, g.z1, { size: 0, skip: 'xXyzZ' }), flat(), { tint: '#dcb98a' });
  const entry = createDiscs(game, placed(ENTRY, GROUND.signalIn), { words: (id, { from, letter }) => letter === 'a' && from === 'p0' ? NAMES.cargo : letter === 'b' && from !== 'p0' ? NAMES.mess : NAMES.clear, on, silent: true });
  const exit = createMany(game, placed(exitOf(null), GROUND.signalOut), { yours: { finals: true }, on, silent: true });
  const silo = createFloor(game, placed(SILO, GROUND.toSilo), { on, silent: true });
  const mountain = createFloor(game, placed(MOUNTAIN, GROUND.toMountain), { yours: { finals: true }, says: SENTENCES, also: [silo], on, silent: true });
  const ramp = createRamp(scene, -29, -12.6), counter = createCounter(game, placed(COUNTER, GROUND.counter), { see: [{ x: -32, z: -13, up: 1.3 }, { x: -26, z: -13, up: 1.3 }], silent: true, on: { ...on, ready() { ramp(0); on.ready(); }, step(e) { ramp(e.real); on.step(e); } } });
  mountain.may({ arrows: false, centre: 'final' }); entry.lamp('p0');
  const all = [entry, exit, silo, mountain, counter];
  for (const f of all) scene.add(f.group);
  return { entry, exit, silo, mountain, counter, all, GROUND };
}
