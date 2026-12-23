/* An empty place to try the automata on the ground (floor.js), only for us: ?place=k25/land. Three of them stand on a plain floor, those of the coast:
   the turnstile to walk words on, the lighthouse with one arrow missing, the tolls with none. window.floors has all of them, for the tools. */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { box } from '../../../engine/physics.js';
import { block } from '../../../engine/shapes.js';
import { button, row } from '../../../ui/pieces.js';
import { LANTERNS, LIGHT, TOLLS, TURNSTILE } from '../coast/play.js';
import { createFloor } from './floor.js';

export function createPlace(game) {
  const scene = new THREE.Scene(), b = batch();
  scene.background = new THREE.Color('#f2946f');
  b.add(block(-90, 40, -.2, 0, -70, 40, { size: 0, skip: 'xXyzZ' }), flat(), { tint: '#d9a884' });
  scene.add(b.build());
  const log = [], on = Object.fromEntries(['ready', 'press', 'back', 'step', 'end', 'wrong', 'take', 'lay', 'drop', 'start', 'final', 'roll', 'stay'].map(k => [k, (...a) => log.push([k, ...a])]));
  const make = (m, o) => { const f = createFloor(game, m, { on, silent: true, ...o }); scene.add(f.group); f.sign([m.sign.asks, m.sign.letters].join('\n')); return f; };
  const floors = { turnstile: make({ ...TURNSTILE, states: TURNSTILE.states.map(q => ({ ...q, loop: 270 })) }), light: make(LIGHT), tolls: make(TOLLS, { yours: { start: true, finals: true } }), lantern: make(LANTERNS[0]) }, all = Object.values(floors);
  floors.turnstile.lamp('locked'); floors.light.lamp('low'); floors.lantern.lamp('off');
  globalThis.floors = floors; globalThis.floorLog = log;
  let held = null;
  return {
    scene, spots: all.flatMap(f => f.spots), mood: 'silence', spawn: { x: 2, z: 0, yaw: -Math.PI / 2 },
    world: { solids: [box(-90, 40, -72, -70, 0, 5), box(-90, 40, 40, 42, 0, 5), box(-92, -90, -70, 40, 0, 5), box(40, 42, -70, 40, 0, 5), ...all.flatMap(f => f.solids)], surface: () => 'stone' },
    update(dt, time, who) {
      for (const f of all) f.update(dt, time, who);
      const now = all.find(f => f.held) ?? null;
      if (now !== held) { held = now; game.panel(now ? row(button('Άφησέ το', () => now.drop(), { key: 'KeyQ' })) : null); }
    }
  };
}
