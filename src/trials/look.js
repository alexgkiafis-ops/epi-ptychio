/* How the test floor looks: one sheet of the maker's squared paper, its four edges folded up, under the flat yellow of the game. Nothing else is needed, so nothing else is there.
   On the sheet only four colours are ever used: COLOURS = ink, pencil, red, and yellow for what is active. paper: the sheet itself. Inside its frame a test may lay a floor of its own, with its own colours.

     lay(i)            → { x, z, size }   the frame number i, counted from 0: 13 × 13 m, three to a row from the red margin eastward, then the next row to the north. x, z: its middle
     rows(n)           how many rows so many tests need, one at least. Rows are always whole
     bounds(n)         → { x0, x1, z0, z1 } of the sheet
     sheet(n)          → { group, solids }   the paper, its folds, the margin, and the frames: inked with an opening of 2 m in the south for the first n, only pencilled for the rest of the row
     sign(game, i, { name, levels })  → { group, solid, top: { x, y, z }, won(list) }   the folded sheet beside the opening of frame i, read from both sides. won([true, false…]): those little squares are full */
import * as THREE from 'three';
import { batch, flat } from '../engine/batch.js';
import { texture } from '../engine/paint.js';
import { box, turned } from '../engine/physics.js';
import { block, pose } from '../engine/shapes.js';
import { FAINT, PAPER } from '../people/maker.js';
import { card, paint } from '../world/kit.js';
import { SIGN } from './lines.js';

export const COLOURS = { ink: '#1c1208', pencil: '#6f97b3', red: '#e2533f', yellow: '#ffc42b', paper: PAPER };
export const SIZE = 13, WAY = 2;                 /* metres: a frame, and its opening. As large as the duel needs it, and all are alike */
const STEP = 17, ROW = 3, WALL = 1.2, LEAN = .3;
const TENT = { w: 2.4, h: 1.5, up: 1.45, foot: .42, turn: -.14 };

export const lay = i => ({ x: 7 + STEP * (i % ROW), z: -6 - SIZE / 2 - STEP * Math.floor(i / ROW), size: [SIZE, SIZE] });
export const rows = n => Math.max(1, Math.ceil(n / ROW));
export const bounds = n => ({ x0: -4, x1: 51, z0: -6 - STEP * rows(n), z1: 8 });

export function sheet(n) {
  const { x0, x1, z0, z1 } = bounds(n), { ink, pencil, red } = COLOURS, b = batch();
  const squares = flat(texture(paint(64, 64, [PAPER, FAINT, '#a9c4d3'], (g, w, h) => {
    g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.fillStyle = FAINT; for (const k of [16, 32, 48]) { g.fillRect(k, 0, 1, h); g.fillRect(0, k, w, 1); }
    g.fillStyle = '#a9c4d3'; g.fillRect(0, 0, 1.4, h); g.fillRect(0, 0, w, 1.4);
  }, { grain: 3 }))), plain = flat();
  const m = v => v / 2;   /* the picture covers 2 m */
  b.add(card([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], [m(x0), m(-z1), m(x1), m(-z0)]), squares);
  /* The paper goes on up its folds, and its edge against the sky is one drawn line. Thinner than this it breaks into dots far away. */
  const fold = ([ax, az], [bx, bz], [ox, oz], tint) => {
    const long = Math.hypot(bx - ax, bz - az), C = [bx + ox * LEAN, WALL, bz + oz * LEAN], D = [ax + ox * LEAN, WALL, az + oz * LEAN];
    b.add(card([ax, 0, az], [bx, 0, bz], C, D, [0, 0, m(long), m(WALL * 1.03)], true), squares, { tint });
    /* and round the corner, where a triangle closes it */
    const E = [bx + ox * LEAN + (bx - ax) / long * LEAN, WALL, bz + oz * LEAN + (bz - az) / long * LEAN], next = [bx + (bx - ax) / long * LEAN, WALL, bz + (bz - az) / long * LEAN];
    b.add(card([bx, 0, bz], next, E, C, [0, 0, .2, .2], true), squares, { tint });
    const up = ([x, y, z]) => [x, y + .1, z]; for (const [p, q] of [[D, C], [C, E], [E, next]]) b.add(card(p, q, up(q), up(p), [0, 0, 1, 1], true), plain, { tint: ink });
  };
  fold([x0, z0], [x1, z0], [0, -1], '#ece2c8'); fold([x1, z0], [x1, z1], [1, 0], '#fbf5e4'); fold([x1, z1], [x0, z1], [0, 1], '#f6eeda'); fold([x0, z1], [x0, z0], [-1, 0], '#e6dbbf');
  const strip = (ax, az, bx, bz, wide, tint) => { const l = Math.hypot(bx - ax, bz - az), nx = (az - bz) / l * wide / 2, nz = (bx - ax) / l * wide / 2, y = .012; b.add(card([ax + nx, y, az + nz], [bx + nx, y, bz + nz], [bx - nx, y, bz - nz], [ax - nx, y, az - nz], [0, 0, 1, 1]), plain, { tint }); };
  strip(0, z1, 0, z0, .16, red);
  const H = SIZE / 2, T = .1;
  for (let i = 0; i < rows(n) * ROW; i++) {
    const { x, z } = lay(i), sides = [[-H, H, H, H], [H, H, H, -H], [H, -H, -H, -H], [-H, -H, -H, H]].map(([a, c, d, e]) => [x + a, z + c, x + d, z + e]);
    if (i < n) for (const [a, c, d, e] of [[x - H - T, z + H, x - WAY / 2, z + H], [x + WAY / 2, z + H, x + H + T, z + H], ...sides.slice(1).map(([a, c, d, e]) => { const dx = Math.sign(d - a) * T, dz = Math.sign(e - c) * T; return [a - dx, c - dz, d + dx, e + dz]; })]) strip(a, c, d, e, .2, ink);
    else for (const [a, c, d, e] of sides) for (let k = 0; k < SIZE; k++) { const at = u => [a + (d - a) * (k + u) / SIZE, c + (e - c) * (k + u) / SIZE]; strip(...at(.15), ...at(.85), .14, pencil); }
  }
  /* Whoever pushes against the fold hears what it is. It stops the feet and not the lens. */
  const edge = { tag: 'edge', barrier: 'edge', cam: false, air: true };
  return { group: b.build(), solids: [box(x0 - 2, x1 + 2, z0 - 2, z0, 0, 3, edge), box(x0 - 2, x1 + 2, z1, z1 + 2, 0, 3, edge), box(x0 - 2, x0, z0 - 2, z1 + 2, 0, 3, edge), box(x1, x1 + 2, z0 - 2, z1 + 2, 0, 3, edge)] };
}

export function sign(game, i, { name, levels = 0 }) {
  const { x, z } = lay(i), { w, h, up, foot, turn } = TENT, at = { x: x + 2.9, z: z + SIZE / 2 + 1 }, tilt = Math.atan2(foot, up), group = new THREE.Group();
  group.position.set(at.x, 0, at.z); group.rotation.y = turn; group.updateMatrix();
  /* Two thin leaves that lean on each other, and what is written lies on them. */
  const b = batch(([nx, ny, nz]) => { const k = .93 + .05 * nz + .02 * ny; return [k, k, k * .98]; }, { whole: true }), plain = flat();
  for (const s of [1, -1]) b.add(block(-w / 2, w / 2, 0, h, -.02, 0, { size: 0 }), plain, { tint: s > 0 ? PAPER : '#e2d8be', line: true, at: pose(0, 0, s * foot, s > 0 ? 0 : Math.PI, 1, -tilt) });
  b.add(block(-w / 2 - .02, w / 2 + .02, up, up + .05, -.03, .03, { size: 0 }), plain, { tint: COLOURS.ink });
  group.add(b.build({ line: .012 }));
  const title = name.toLocaleUpperCase('el'), one = title.length <= 9, { ink } = COLOURS;
  let full = [];
  const draw = pen => {
    pen.box(.05, .05, w - .1, h - .1, { line: .05, ink });
    pen.text(`${SIGN} ${i + 1}`, .2, one ? .32 : .26, { size: .3, ink, align: 'left' });
    if (one) pen.text(title, .2, .74, { size: .42, ink, align: 'left', wide: w - .4 }); else pen.text(title, .2, .7, { size: .34, ink, align: 'left', wrap: w - .4 });
    for (let k = 0; k < levels; k++) pen.box(.215 + k * .3, 1.11, .17, .17, { line: .03, ink, ...full[k] && { fill: ink } });
  };
  const faces = [1, -1].map(s => game.writing({ on: group, at: { x: 0, y: up / 2, z: s * foot / 2 }, face: s > 0 ? 0 : Math.PI, tilt, w, h, ground: PAPER, ink, tint: s > 0 ? '#ffffff' : '#e2d8be', draw }));
  return {
    group, solid: turned(at.x, at.z, w, foot * 2, turn, 0, up, { tag: 'sign', cam: false }), top: { x: at.x, y: up + .35, z: at.z },
    won(list) { if (list.length === full.length && list.every((v, k) => !!v === full[k])) return; full = list.map(Boolean); for (const f of faces) f.draw?.(draw); }
  };
}
