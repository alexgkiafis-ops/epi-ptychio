/* The third road at the village bridge. The plain owns the ditch and bridge. An identical bridge
   stands for it on the wheel side while the plain is out of sight. */
import { box } from '../../../engine/physics.js';
import { block, loft, shape } from '../../../engine/shapes.js';
import { FORK, WAY, lengths, sum } from '../land/far/mill.js';
import { createBuilder, createStill } from './built.js';
import { bake, createSteam } from './look.js';

const iron = '#483544', wood = '#884727', flour = '#fff1cb', blue = '#285791';
export const cook = { x: 52.15, y: 1, z: 31.7, yaw: .45 };
export function footbridge(x, z, length, deck = 1.08) {
  const y = deck - 1.08, parts = [], plank = (a, c, h, k, v, w, tint, line = false) => parts.push({ s: block(x + a, x + c, y + h, y + k, z + v, z + w, { size: 1.6, skip: h < 0 ? 'y' : h > 1 ? 'xX' : '' }), m: 'plank', tint, line });
  plank(0, length, .78, 1.08, -1.6, 1.6, '#ffdca8', true);
  for (const s of [-1, 1]) {
    const v = 1.55 * s;
    plank(0, length, 1.75, 1.89, v - .08, v + .08, '#b68365', true);
    for (let i = 0, n = Math.ceil(length / 4.3); i <= n; i++) {
      const t = i / n * (length - .3) + .15;
      plank(t - .12, t + .12, -.2, 1.99, v - .12, v + .12, '#a37764', true);
    }
  }
  return parts;
}
export function fork({ far, game, mat, at, scene, casts, lay, solids, thing }) {
  /* The whole yard, shadow and all, goes behind one wall from the station. Sift it separately
     so nothing but the roof has to be drawn on the landward side. */
  const b = createStill({ bake });
  const put = parts => { for (const p of parts) far.add(p.s, mat[p.m], { line: p.line, tint: p.tint }); };
  const house = spec => {
    const near = { add: (s, m, o) => b.add(s, m, { ...o, reach: 18 }) };
    const h = createBuilder({ mat, at }).house({ far, near }, { ...spec, y: 1 });
    casts.push(...h.casts); solids.push(box(spec.x0, spec.x1, spec.z0, spec.z1, 1, 1 + spec.top));
  };
  const { x, z, bank, end } = FORK;
  const add = (s, tint, reach = 20, line = false) => (reach > 41 ? far : b).add(s, mat.plain, { tint, whole: reach >= 38 ? 1.45 : 0, line });
  const piece = (x, y, z, w, h, d, colour, reach, line) => add(block(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2), colour, reach, line);
  lay(x, bank, z - 1.45, z + 1.45, 1.03, 'dust');
  put(footbridge(bank, z, end - bank));
  const barrier = { cam: false, air: true };
  for (const a of [-1, 1]) solids.push(box(bank, end + .25, z + a * 1.55 - .09, z + a * 1.55 + .09, .8, 6, barrier));
  solids.push(box(bank, end, z - 1.5, z + 1.5, .76, 1.08, { surface: 'wood' }), box(end + .15, end + .5, z - 1.6, z + 1.6, .9, 6, barrier));
  /* The distance is alongside the path, including the bridge, to the head of the stairs. */
  const metres = Math.round(end - x + sum(lengths(WAY)));
  piece(43.6, 1, 34, .22, 3.05, .22, wood, 46, true);
  piece(44, 3.15, 34.2, 3.24, .69, .2, blue, 44, true);
  const sign = game.writing({ at: { x: 44, y: 3.49, z: 34.31 }, face: 0, w: 3.08, h: .56, ground: blue, ink: flour, fine: 90, draw(p) {
    p.text('ΤΡΟΧΟΣ  ' + metres + ' μ.', 1.3, .28, { size: .31 }); p.arrow([[2.5, .28], [2.95, .28]], { line: .07, tip: .18 });
  } });
  solids.push(box(43.46, 43.74, 33.85, 34.14, 1, 4, { cam: false }));
  const [x0, x1, z0, z1] = FORK.house;
  house({ x0, x1, z0, z1, h: 3.35, top: 5.4, ridge: 'x', wall: 'stone', tint: '#ffd7a3', foot: 0, hull: false, corners: false,
    f: { S: [['door', 53.8, 0, 1.44, 2.45], ['win', 51.3, 1.25, 1.12, 1.2], ['win', 57, 1.25, 1.3, 1.2]], W: [['win', 27.1, 1.2, 1.3, 1.2]] } });
  lay(49, 61, 30, 34.55, 1.02, 'dust');
  piece(57.1, 1.78, 32.6, 4.4, .14, 1.24, wood, 31, true);
  piece(57.1, 1.92, 32.6, 4.48, .06, 1.3, flour, 31);
  for (const s of [-1, 1]) {
    piece(57.1 + s * 1.65, 1, 32.6, .22, .78, 1, wood, 31);
    piece(57.1, 1.44, 32.6 + s, 4, .1, .34, wood, 24);
    for (const t of [-1, 1]) piece(57.1 + t * 1.5, 1, 32.6 + s, .16, .44, .29, wood, 24);
  }
  solids.push(box(54.9, 59.3, 31.45, 33.75, 1, 2, { cam: false }), box(52.15, 53.16, 32.1, 33.1, 1, 2.2, { cam: false }));
  for (let i = 0; i < 5; i++) {
    const x = 55.5 + .8 * i, z = 32.6 + (i % 2 ? .32 : -.32);
    add(loft([[1.98, .16, .16, x, z], [2.07, .24, .24, x, z]], 6, true), blue);
    /* Only the surface of the soup shows above the bowl. */
    const edge = j => [x + .2 * Math.sin(j * Math.PI / 3), 2.08, z + .2 * Math.cos(j * Math.PI / 3), 0, 0];
    add(shape(tri => { for (let j = 1; j < 5; j++) tri(edge(0), edge(j), edge(j + 1)); }), '#e69735');
    piece(x + .31, 1.98, z, .13, .2, .13, '#ae4232');
    /* A bent hook for each of the five blades. */
    piece(49.9, 2.55, 24.7 + i * .38, .24, .07, .07, iron); piece(49.81, 2.6, 24.7 + i * .38, .06, .12, .07, iron);
    piece(60.35, 2.92 - (i % 2) * .14, 27 + i * .99, .07, .71 + (i % 2) * .14, .8, [flour, blue, '#e95828'][i % 3], 40);
  }
  piece(60.35, 3.62, 29.1, .06, .05, 5.8, wood); for (const z of [26.2, 32]) { piece(60.35, 1, z, .11, 2.75, .11, wood, 38); solids.push(box(60.295, 60.405, z - .055, z + .055, 1, 3.75)); }
  piece(52.65, 1, 32.7, .99, .48, .99, '#b1553b', 32, true);
  add(loft([[1.46, .32, .32, 52.65, 32.7], [1.71, .55, .55, 52.65, 32.7], [2.03, .52, .52, 52.65, 32.7]], 9, true), iron, 28, true);
  piece(52.65, 2.03, 32.7, .7, .025, .7, '#ec7433');
  const spoon = thing([{ s: block(-.035, .035, -.22, .63, -.04, .04), m: 'plain', tint: wood }], 52.65, 2.05, 32.7);
  const steam = createSteam(6); scene.add(steam.mesh);
  const yard = b.build(); yard.name = 'reapers'; scene.add(yard);
  return { look: b.look, update(time, close) {
    /* The lettering and six white puffs stand out even across the field. */
    sign.show(close(44, 34, 80)); spoon.visible = close(cook.x, cook.z, 64);
    const t = Math.floor(time * 10) / 10;
    spoon.rotation.set(-.7, 0, .35 * Math.sin(t * 4)); spoon.position.x = 52.6 - .21 * Math.sin(t * 4);
    for (let i = 0; i < 6; i++) { const k = (t / 2 + i / 6) % 1; steam.set(i, 52.65 + k * k, 2.1 + 1.85 * k, 32.7 + .13 * Math.sin(9 * k), .19 + .56 * k, k); }
  } };
}
