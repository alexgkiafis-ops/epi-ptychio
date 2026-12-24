/* A desk for trying the sheets that are answered in writing (src/ui/answer.js), and nothing else. Only for us: ?place=k25/desk while npm run dev runs.
   Four papers lie on four boxes. What was written is remembered, so a paper that was put away goes on, and a finished one is read again.
   A place that has a sheet of its own can copy sit(). */
import * as THREE from 'three';
import { box } from '../../../engine/physics.js';
import { createAnswer } from '../../../ui/answer.js';
import { JUN26_2A } from '../sheets/grammar.js';
import { SEP19_1B } from '../sheets/pumping.js';
import { SEP21_3 } from '../sheets/reduction.js';
import { JUN26_4 } from '../sheets/truth.js';

const W = 8, D = 5, SHEETS = [['pumping', SEP19_1B], ['grammar', JUN26_2A], ['reduction', SEP21_3], ['truth', JUN26_4]];

export function createPlace(game) {
  const { mem } = game, scene = new THREE.Scene(), at = i => ({ x: -4.5 + 3 * i, z: -2 });
  scene.background = new THREE.Color('#e9785f');
  scene.add(new THREE.AmbientLight('#ffe6cf', .7 * Math.PI));
  const sun = new THREE.DirectionalLight('#ffe2b0', .5 * Math.PI); sun.position.set(-.5, 1, .8); scene.add(sun);
  const thing = (x, y, z, w, h, d, colour) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: colour })); m.position.set(x, y + h / 2, z); scene.add(m); };
  thing(0, -.2, 0, 2 * W, .2, 2 * D, '#c79a6b');
  for (const [i] of SHEETS.entries()) { const p = at(i); thing(p.x, 0, p.z, 1.1, .8, .7, '#7a5a3a'); thing(p.x, .8, p.z, .5, .02, .4, '#f0e3bd'); }
  const solids = [box(-W - 1, W + 1, -D - 1, -D, 0, 4), box(-W - 1, W + 1, D, D + 1, 0, 4), box(-W - 1, -W, -D, D, 0, 4), box(W, W + 1, -D, D, 0, 4), ...SHEETS.map((_, i) => { const p = at(i); return box(p.x - .55, p.x + .55, p.z - .35, p.z + .35, 0, .8); })];
  let paper = null;
  const away = () => { paper?.remove(); paper = null; };
  const sit = (id, sheet) => game.scene('sheet', async s => {
    paper = createAnswer(game, sheet, { reader: 'Η γιαγιά', keep: kept => { mem[id] = { kept }; game.keep(); } });
    try {
      if (mem[id]?.done) return await paper.show(s, mem[id].kept);
      mem[id] = await paper.write(s, mem[id]?.kept); game.keep();
    } finally { away(); }
  }, { free: true });
  return {
    scene, world: { solids, surface: () => 'wood' }, spawn: { x: 0, z: 2, yaw: Math.PI },
    spots: SHEETS.map(([id, sheet], i) => ({ id, ...at(i), w: 1.1, d: .7, reach: 1.4, verb: () => mem[id]?.done ? 'Ξαναδιάβασε' : mem[id] ? 'Συνέχισε' : 'Πάρε', title: sheet.title, when: () => !paper, do: () => sit(id, sheet) })),
    stop: away,
    restart() { away(); for (const k of Object.keys(mem)) delete mem[k]; },
    update() { game.goal(paper ? paper.goal : 'Διάλεξε ένα χαρτί από τα τέσσερα'); }
  };
}
