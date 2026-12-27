/* The easel of the maker, with the sheet he is at: this yard, half of it coloured and half only in pencil. That is the whole sign of who he is. It stands beside him in the yard
   and on the test floor (src/trials), where it is the way back: the only coloured picture on the page, and it shows the yard.
     easel({ x, z, yaw, litter })   → its group, two draw calls. yaw: where the sheet looks. litter: [[x, z, r, spin]…], what he has thrown away, on the ground there
                                      group.close(yes): somebody is filmed beside it from near, and then it is there although the lens is so close
     drawnAt({ x, z, yaw }, px, py)   a spot of the picture on it, in the place: { x, y, z, out, up }, for whoever draws there (sheet() of an actor). px, py: dots of yard(), TREE: the tree that is never right
     lit(normal)                    the light of whatever is of his paper and wood: its own, so that it reads in the shade of the south building and on the bare floor alike */
import { batch, fades, flat } from '../engine/batch.js';
import { fill } from '../engine/paint.js';
import { block, pose } from '../engine/shapes.js';
import { card, tube } from '../people/form.js';
import { PAPER, squared } from '../people/maker.js';
import { TAU, pack, paint, pipe, wear } from './kit.js';

export const lit = ([nx, ny, nz]) => { const k = .74 + .2 * ny + .1 * nx - .06 * nz; return [k * 1.04, k, k * .9]; };

const FAINT = '#c5d7e0', BLUE = '#8fb1c6', DARK = '#2f5a50', CUT = 27;   /* CUT: left of it the sheet is only pencil yet */
function yard(g, w, h) {
  const put = (c, ...r) => { g.fillStyle = c; g.fillRect(...r); };
  put(PAPER, 0, 0, w, h); for (let i = 4; i < w; i += 4) { put(FAINT, i, 0, .5, h); put(FAINT, 0, i, w, .5); }
  g.save(); g.beginPath(); g.moveTo(CUT + 3, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(CUT - 3, h); g.clip();
  fill(g, w, 13, '#ffc42b', '#ffc42b', '#f6a23c'); put('#e9b98a', 0, 11, w, 21); put('#f0d9b0', 0, 20, w, 2); for (const x of [30, 47]) put('#f0d9b0', x, 11, 2.4, 21);
  for (const x of [34, 41, 51, 58]) for (const [y, tall] of [[13.5, 5], [24, 4]]) { put(DARK, x, y, 5, tall); put('#6fa39a', x + .6, y + .5, 1.4, tall - 1); }
  put('#cdb383', 0, 32, w, h); for (let y = 33; y < h; y += 3) for (let x = y % 2 * 2; x < w; x += 4) put('#b89c6c', x, y, 2, 1.4);
  put('#8a7ab0', 44, 36, 20, 10); g.fillStyle = '#5d8a4a'; g.beginPath(); g.ellipse(55, 27, 5, 4, 0, 0, TAU); g.fill(); put('#1c1208', 54.6, 30, 1, 4);
  g.restore();
  /* The same lines, going on to the left. */
  g.strokeStyle = BLUE; g.lineWidth = .9; g.beginPath();
  for (const y of [11, 20.5, 32, 38]) { g.moveTo(2, y); g.lineTo(CUT + (y < 38 ? 2 : 0), y); }
  for (const x of [4, 13, 21]) { g.rect(x, 13.5, 5, 5); g.rect(x, 24, 5, 4); }
  g.moveTo(11, 11); g.lineTo(11, 32); g.stroke();
}

let kit = null;
const pictures = () => kit ??= pack({
  sheet: paint(64, 46, [PAPER, FAINT, BLUE, '#1c1208', '#ffc42b', '#f6a23c', '#e9b98a', '#f0d9b0', DARK, '#6fa39a', '#cdb383', '#b89c6c', '#8a7ab0', '#5d8a4a'], yard, { grain: 5 }),
  wood: paint(16, 16, ['#b98a52', '#a47642', '#c99a62'], (g, w, h) => { fill(g, w, h, '#b98a52', '#b98a52'); g.fillStyle = '#a47642'; for (let x = 1; x < w; x += 5) g.fillRect(x, 0, 1, h); g.fillStyle = '#c99a62'; for (let x = 3; x < w; x += 7) g.fillRect(x, 0, 1, h); }, { grain: 9 }),
  paper: squared(), dark: paint(8, 8, ['#2a2430', '#4a4452'], (g, w, h) => { g.fillStyle = '#2a2430'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a4452'; g.fillRect(0, 0, w, 2); }, { grain: 3 })
}, 128);

/* The board stands on the ledge and leans back. On it lies the sheet, W × H metres, and on that the picture, 64 × 46 dots. */
const leans = ({ x, z, yaw }) => pose(x, 0, z, yaw).multiply(pose(0, .96, .02, 0, 1, -.2)), W = .96, H = .7, MID = .41, FACE = .012;
export const TREE = [55, 27];
export function drawnAt(at, px, py) {
  const m = leans(at).elements, u = (px / 64 - .5) * W, v = MID + (.5 - py / 46) * H, way = i => [m[i], m[i + 1], m[i + 2]], [X, Y, Z] = [way(0), way(4), way(8)], p = [0, 1, 2].map(i => X[i] * u + Y[i] * v + Z[i] * FACE + m[12 + i]);
  return { x: p[0], y: p[1], z: p[2], out: Z, up: Y };
}

export function easel({ x, z, yaw, litter = [] }) {
  const { map, at } = pictures(), m = flat(map), b = batch(lit), here = pose(x, 0, z, yaw), lean = leans({ x, z, yaw });
  m.name = 'easel';
  const put = (s, picture, o) => b.add(wear(s, at[picture]), m, { line: true, at: here, ...o }), slab = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 0, skip });
  for (const [a, c] of [[[-.46, 0, .16], [-.2, 1.92, -.2]], [[.46, 0, .16], [.2, 1.92, -.2]], [[0, 0, -.78], [0, 1.9, -.22]]]) put(pipe([[...a, .028], [...c, .028]], 4, [0, 0, 1, 1], { smooth: false }), 'wood');
  put(slab(-.5, .5, .9, .96, -.05, .1), 'wood');
  put(slab(-.53, .53, 0, .8, -.03, 0), 'wood', { at: lean });
  put(slab(-.48, .48, .06, .76, 0, .012, 'Z'), 'paper', { at: lean });
  put(card(W, H, { y: MID, z: FACE }), 'sheet', { at: lean, line: false, lit: false });
  for (const c of [-.3, .3]) put(slab(c - .05, c + .05, .72, .84, -.04, .03), 'dark', { at: lean });
  put(slab(-.47, .47, .28, .8, -.075, -.04), 'paper', { at: lean });   /* the sheets he has turned over already */
  for (const [px, pz, r, s] of litter) put(tube([[-r, r * .3], [-r * .4, r * .95], [r * .35, r * (.8 + .2 * s)], [r, r * .25]], 5, { flat: true, spin: s }), 'paper', { at: pose(px, r, pz, s * 5, 1, s, s * 2) });
  /* Its legs are thin and it stands alone: right before the lens it is gone. In the close shot of a talk that would be the whole of it. */
  const near = { value: 1 }, group = fades(b.build({ line: .012 }), 2.3, 3.7, near);
  return Object.assign(group, { close(yes) { near.value = yes ? .45 : 1; } });
}
