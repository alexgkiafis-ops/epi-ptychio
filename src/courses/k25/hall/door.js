/* The two doors of the amphitheatre as they are seen from the yard (docs/places/hall.md, 2). It is in the south building. The upper one is new on the wall, the
   last before the arcade: a green double door under a plate, with a paper beside it. It is open to everybody, for a trial. The lower one has always been
   there: the green door in the court behind the pile of desks. Once the lecture is over it stands open, with light in it, and that is the way to the exam.
   Where they are: ways.js.
     createDoors(game, world) → { group, open(yes), lit }   into the scene of the yard. open: the lower one. world: what is solid there */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { fill } from '../../../engine/paint.js';
import { box } from '../../../engine/physics.js';
import { pose } from '../../../engine/shapes.js';
import { card, crate, pack, paint, tones } from '../../../world/kit.js';
import { SOUTH } from '../../../world/layout.js';
import { bake } from '../../../world/light.js';
import { C } from '../../../world/palette.js';
import { LOWER, UPPER } from './ways.js';

const HALF = .9, WALL = .1;   /* half the width of a door, and how far its frame stands out of the wall */

const WOOD = tones(C.green, .46, .7, 1, 1.35, 1.7), GLASS = tones(C.glass, .55, .8, 1.15, 1.6);
function pictures() {
  const P = {};
  /* one leaf: two panes over two panels, a kick plate, and its brass */
  P.leaf = paint(24, 60, [...WOOD, ...GLASS, '#c9a548', '#7f6a34'], (g, w, h) => {
    fill(g, w, h, WOOD[2], WOOD[2], WOOD[1]); g.fillStyle = WOOD[0]; g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h);
    for (const x of [3.4, 12.8]) { g.fillStyle = WOOD[0]; g.fillRect(x - .8, 5.2, 9.2, 13.6); g.fillStyle = GLASS[1]; g.fillRect(x, 6, 7.6, 12); g.fillStyle = GLASS[2]; g.fillRect(x, 6, 7.6, 4); g.fillStyle = GLASS[3]; g.fillRect(x + 2.4, 8, 1.4, 8); }
    for (const [y, t] of [[23, 13], [39, 11]]) { g.fillStyle = WOOD[1]; g.fillRect(4, y, w - 8, t); g.fillStyle = WOOD[3]; g.fillRect(4, y + t - 1, w - 8, 1); g.fillStyle = WOOD[0]; g.fillRect(4, y, w - 8, 1); }
    g.fillStyle = '#7f6a34'; g.fillRect(2, h - 6, w - 4, 4); g.fillStyle = '#c9a548'; g.fillRect(w - 4.4, 29, 2, 7);
  }, { grain: 7 });
  P.frame = paint(8, 24, WOOD, (g, w, h) => { fill(g, w, h, WOOD[3], WOOD[2], WOOD[1]); g.fillStyle = WOOD[0]; g.fillRect(w - 1, 0, 1, h); }, { grain: 7 });
  P.light = paint(48, 10, [...WOOD, ...GLASS], (g, w, h) => { g.fillStyle = WOOD[2]; g.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) { const x = 2 + i * 15.2; g.fillStyle = GLASS[1]; g.fillRect(x, 2, 13.4, 6); g.fillStyle = GLASS[3]; g.fillRect(x + 5, 2, 2, 6); } }, { grain: 5 });
  P.plate = paint(128, 23, [WOOD[1], '#e9dcae', '#fff6d8', WOOD[0]], (g, w, h) => {
    g.fillStyle = '#e9dcae'; g.fillRect(0, 0, w, h); g.fillStyle = WOOD[1]; g.fillRect(1.2, 1.2, w - 2.4, h - 2.4);
    g.fillStyle = '#fff6d8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${h * .98}px Handjet, sans-serif`;
    const wide = g.measureText('ΑΜΦΙΘΕΑΤΡΟ').width; if (wide > w - 8) g.font = `700 ${h * .98 * (w - 8) / wide}px Handjet, sans-serif`;
    g.fillText('ΑΜΦΙΘΕΑΤΡΟ', w / 2, h / 2 + .8);
  }, { grain: 0 });
  /* What one sees through the lower door: the hall from its floor, benches that climb into warm light. */
  P.hall = paint(44, 58, ['#fffbe6', C.glow, '#ffe27a', '#ffc94a', '#e9a13a', '#b9742a', '#8a5420'], (g, w, h) => {
    fill(g, w, h, '#ffe27a', C.glow, '#fffbe6', '#ffe27a'); g.fillStyle = '#ffc94a'; g.fillRect(0, h * .8, w, h);
    for (let i = 0; i < 5; i++) { const y = h * (.8 - i * .085), in_ = 2 + i * 2.2; g.fillStyle = i % 2 ? '#e9a13a' : '#b9742a'; g.fillRect(in_, y - 4.6, w - in_ * 2, 3.4); g.fillStyle = '#8a5420'; g.fillRect(in_, y - 1.4, w - in_ * 2, .8); }
    g.fillStyle = '#fffbe6'; for (const x of [6, 18, 30]) g.fillRect(x, 6, 8, 9);
    g.fillStyle = '#ffc94a'; g.fillRect(w * .4, h * .36, w * .2, h * .44);
  }, { grain: 5 });
  return P;
}

export function createDoors(game, world) {
  const { map, at } = pack(pictures(), 256), m = flat(map), group = new THREE.Group(), b = batch(bake), z = SOUTH, ALL = [0, 0, 1, 1];
  m.name = 'amphitheatre';
  const turned = ([u0, v0, u1, v1]) => [u1, v0, u0, v1], put = (s, o) => b.add(s, m, { line: true, ...o });
  /** A picture on the wall as one sees it who looks south: x from right to left. */
  const flatOn = (x0, x1, y0, y1, out, uv) => card([x1, y0, z - out], [x0, y0, z - out], [x0, y1, z - out], [x1, y1, z - out], uv);
  const plate = x => put(crate(x - 1.45, x + 1.45, 3.05, 3.58, z - .2, z - .13, { z: at.plate, all: at.frame }), { tint: '#ffffff' });
  /* the upper one: frame, two leaves, a window over them */
  const { x: U, h: H } = UPPER;
  for (const s of [-1, 1]) put(crate(U + s * (HALF + .06) - .07, U + s * (HALF + .06) + .07, 0, 2.86, z - WALL, z, at.frame));
  put(crate(U - HALF - .13, U + HALF + .13, H, H + .09, z - WALL - .02, z, at.frame)); put(crate(U - HALF - .13, U + HALF + .13, 2.8, 2.9, z - WALL - .02, z, at.frame));
  put(flatOn(U - HALF, U + HALF, H + .09, 2.8, .05, at.light), { line: false });
  put(flatOn(U - HALF, U, 0, H, .05, turned(at.leaf)), { line: false }); put(flatOn(U, U + HALF, 0, H, .05, at.leaf), { line: false });
  plate(U); plate(LOWER.x);
  const still = b.build({ line: .016 }); group.add(still);
  game.writing?.({ on: group, at: { x: U - 1.72, y: 1.62, z: z - .02 }, face: Math.PI, w: 1.06, h: .92, ground: '#d8d0e2', ink: '#2a2038', draw(pen) {
    pen.text('Κ25', .53, .2, { size: .3 }); pen.text('ΕΞΕΤΑΣΗ ΣΗΜΕΡΑ,', .53, .49, { size: .17, wide: .96 }); pen.text('ΜΕΤΑ ΤΟ ΜΑΘΗΜΑ', .53, .7, { size: .17, wide: .96 });
  } });

  /* the lower one, open: its leaves stand out into the court, and the light of the hall lies on the ground before it */
  const o = batch(), glow = flat(null, { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), L = LOWER.x;
  o.add(flatOn(L - HALF, L + HALF, 0, H, -.09, at.hall), m, { lit: false });
  const leaf = s => crate(s < 0 ? 0 : -HALF, s < 0 ? HALF : 0, .02, H - .02, -.05, 0, { z: s < 0 ? at.leaf : turned(at.leaf), Z: s < 0 ? turned(at.leaf) : at.leaf, all: at.frame });
  for (const s of [-1, 1]) o.add(leaf(s), m, { at: pose(L + s * HALF, 0, z - .02, s < 0 ? 1.75 : -1.75), line: true, tint: '#cfc4d6' });
  const y = .012, reach = 2.6;
  o.add(card([L + HALF, y, z], [L - HALF, y, z], [L - HALF - .9, y, z - reach], [L + HALF + .9, y, z - reach], ALL), glow, { lit: false, tint: '#5a4416' });
  o.add(card([L + HALF, y + .004, z], [L - HALF, y + .004, z], [L - HALF - .3, y + .004, z - reach * .5], [L + HALF + .3, y + .004, z - reach * .5], ALL), glow, { lit: false, tint: '#4a3612' });
  const wide = o.build({ line: .016 }), solid = [-1, 1].map(s => box(L + s * (HALF + .1) - .1, L + s * (HALF + .1) + .1, z - .95, z, 0, H, { tag: 'leaf', cam: false }));
  wide.visible = false; group.add(wide);
  return {
    group, get lit() { return wide.visible; },
    open(yes) {
      yes = !!yes; if (yes === wide.visible) return;
      wide.visible = yes;
      for (const s of solid) { const i = world.solids.indexOf(s); if (yes && i < 0) world.solids.push(s); if (!yes && i >= 0) world.solids.splice(i, 1); }
      world.grid = null;
    }
  };
}
