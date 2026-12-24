/* An empty place to try what stands on the ground of the Οροπέδιο, only for us: ?place=k25/land-plateau. The tape of the diary with its missing line (land/strip.js),
   the little strip without a machine, the machine of the lights, the two machines of the gate with their desk (land/pair.js), the wall (land/wall.js).
   window.strips, window.pair, window.wall and window.plateauLog have them, for the tools. */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { box } from '../../../engine/physics.js';
import { block } from '../../../engine/shapes.js';
import { row } from '../../../ui/pieces.js';
import { createStrip } from '../land/strip.js';
import { GATE, LIGHTS, LOG, PLATES, SEEK, WALL } from './machines.js';

export async function createPlace(game) {
  const scene = new THREE.Scene(), b = batch(), log = [], told = names => Object.fromEntries(names.map(k => [k, e => { log.push([k, e]); }]));
  scene.background = new THREE.Color('#5f82b8');
  b.add(block(-80, 80, -.2, 0, -60, 60, { size: 0, skip: 'xXyzZ' }), flat(), { tint: '#7f8bb0' });
  scene.add(b.build());
  const names = ['ready', 'move', 'write', 'wrong', 'gap', 'halt', 'far', 'take', 'lay', 'lift', 'drop', 'swap', 'erase', 'order', 'stop', 'try', 'round', 'flip', 'pull'], on = told(names);
  const strips = {
    diary: createStrip(game, LOG, { id: 'diary', at: { x: 60, y: 0, z: -10 }, face: 0, cells: 12, length: 20, word: 'ab', loose: PLATES, lines: 'none', sign: 'Μπήκαν πρώτα όλοι, και\nβγήκαν μετά άλλοι τόσοι;\na: μπήκε ένας\nb: βγήκε ένας', on }),
    little: createStrip(game, null, { id: 'little', at: { x: 60, y: 0, z: -14 }, face: 0, cells: 2, word: 'ab', plain: true, on }),
    lights: createStrip(game, LIGHTS, { id: 'lights', at: { x: 34, y: 0, z: 2.5 }, face: 0, cells: 14, length: 54, word: 'bbbbbbb', loose: SEEK, lantern: true, sign: 'Νύχτωσε;\na: νύχτα\nb: μέρα', on })
  };
  strips.diary.may({ plates: true }); strips.lights.may({ plates: true, swap: true }); strips.little.wipe(true);
  const more = {};
  try { const { createPair } = await import('../land/pair.js'); more.pair = createPair(game, GATE, { at: { x: -36, y: 0, z: -.7 }, face: Math.PI * 1.5, want: 'or', on }); more.pair.may(true); } catch (e) { console.warn(String(e?.stack ?? e)); }
  try { const { createWall } = await import('../land/wall.js'); more.wall = createWall(game, { ...WALL, room: 6, at: { x: -6, y: 0, z: -23.5 }, face: 0, lever: true, on }); } catch (e) { console.warn(String(e?.stack ?? e)); }
  const all = [...Object.values(strips), ...Object.values(more)];
  for (const o of all) scene.add(o.group);
  Object.assign(globalThis, { strips, plateauLog: log, ...more });
  let was = null;
  return {
    scene, spots: all.flatMap(o => o.spots ?? []), mood: 'silence', spawn: { x: 60, z: -17, yaw: 0 },
    world: { solids: [box(-80, 80, -62, -60, 0, 5), box(-80, 80, 60, 62, 0, 5), box(-82, -80, -60, 60, 0, 5), box(80, 82, -60, 60, 0, 5), ...all.flatMap(o => o.solids ?? [])], surface: () => 'stone' },
    stop() { for (const s of Object.values(strips)) s.drop(); },
    update(dt, time, who) {
      for (const o of all) o.update(dt, time, who);
      const s = ['diary', 'lights'].map(k => strips[k]).find(s => s.inside(who.x, who.z, 1.2) || s.running && s === strips.diary) ?? null, g = more.pair && Math.hypot(who.x + 36, who.z) < 5 ? more.pair : null, now = s ?? g;
      if (now !== was) { was = now; game.panel(now ? row(now.paper) : null); game.frame(now ? now.frame : null); }
    }
  };
}
