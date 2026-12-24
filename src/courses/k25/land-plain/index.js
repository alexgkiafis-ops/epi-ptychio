/* An empty place to try what stands on the ground of the Κάμπος, only for us: ?place=k25/land-plain. The rails of expressions (land/rails.js), an
   automaton with several lanterns (land/many.js) and numbers in chalk (land/chalk.js). window.rails and window.many have them, for the tools. */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { box } from '../../../engine/physics.js';
import { block } from '../../../engine/shapes.js';
import { parse } from '../../../theory/regex.js';
import { createRails } from '../land/rails.js';
import { createFloors } from './floors.js';

export async function createPlace(game) {
  const scene = new THREE.Scene(), b = batch();
  scene.background = new THREE.Color('#f3c27a');
  b.add(block(-90, 60, -.2, 0, -50, 50, { size: 0, skip: 'xXyzZ' }), flat(), { tint: '#d9b06a' });
  scene.add(b.build());
  const log = [], on = Object.fromEntries(['ready', 'take', 'step', 'back', 'end', 'wrong', 'hold', 'lay', 'drop', 'around', 'past', 'turn', 'start', 'final', 'press', 'lost', 'found'].map(k => [k, (...a) => log.push([k, ...a])]));
  const line = (id, text, z, o = {}) => { const r = createRails(game, parse(text), { id, x: 0, z, on, silent: true, board: { at: { x: 7, y: 2.2, z: z - 5 }, w: 6, h: 1.3 }, ...o }); r.sign('Φεύγει το τρένο;'); scene.add(r.group); return r; };
  const rails = { one: line('one', 'ab', 0), two: line('two', 'a ∪ b', -7), three: line('three', 'a*', -14), four: line('four', '(b ∪ ba)*', -24, { board: { at: { x: 9, y: 3, z: -31 }, w: 8, h: 1.8, under: 'κάθε a αμέσως μετά από b' } }), signal: line('signal', '(ab)*', 12, { miss: [] }) };
  rails.five = line('five', 'b*a*', 24);
  const many = {};
  Object.assign(many, createFloors(game, scene, on));
  const all = [...Object.values(rails), ...Object.values(many)];
  Object.assign(globalThis, { rails, many, railLog: log, parse });
  return {
    scene, spots: all.flatMap(f => f.spots ?? []), mood: 'silence', spawn: { x: -4, z: 4, yaw: Math.PI },
    world: { solids: [box(-90, 60, -52, -50, 0, 5), box(-90, 60, 50, 52, 0, 5), box(-92, -90, -50, 50, 0, 5), box(60, 62, -50, 50, 0, 5), ...all.flatMap(f => f.solids ?? [])], surface: () => 'stone' },
    update(dt, time, who) { for (const f of all) f.update(dt, time, who); }
  };
}
