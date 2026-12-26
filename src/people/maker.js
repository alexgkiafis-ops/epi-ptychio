/* What only the maker of the game has: a hat folded from a sheet of his squared paper, through which his horns come out behind, and a yellow pencil in his right hand.
     trim(model)   puts them on the goat that person() has just made (CAST in cast.js)
     squared()     the picture of that paper, 16 × 16. His pad and what he has thrown away wear it too (src/world/easel.js)
     PAPER, FAINT  its two colours */
import { batch, flat } from '../engine/batch.js';
import { pose } from '../engine/shapes.js';
import { pack, paint, wear } from '../world/kit.js';
import { tube } from './form.js';

export const PAPER = '#f4ecd6', FAINT = '#cfdde4';
export const squared = () => paint(16, 16, [PAPER, FAINT, '#e6dcc2'], (g, w, h) => { g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.fillStyle = FAINT; for (let i = 2; i < w; i += 4) { g.fillRect(i, 0, .6, h); g.fillRect(0, i, w, .6); } }, { grain: 4 });

let kit = null;
function pictures() {
  if (kit) return kit;
  const { at, map } = pack({ paper: squared(), pencil: paint(8, 16, ['#f2c230', '#1c1208'], (g, w, h) => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1208'; g.fillRect(2, 0, 1.4, h); g.fillRect(6, 0, 1.4, h); }, { grain: 3 }) }, 32);
  return kit = { at, material: flat(map) };
}

export function trim(model) {
  const { at, material } = pictures(), { S, H } = model.measures, k = H / 1.6;
  const extra = (joint, shape, picture, where, line) => { const b = batch(); b.add(wear(shape, picture), material, { line: true, at: where }); joint.add(b.build({ line })); };
  /* A boat of paper upside down: its edge is turned up all round, and its point stands over the middle of his head. */
  extra(model.joints.head, tube([[.8 * S, .56 * S, .36 * S], [.93 * S, .571 * S, .367 * S], [.93 * S, .482 * S, .288 * S], [1.36 * S, .015 * S, .015 * S]], 4, { flat: true, ends: [false, true] }), at.paper, pose(0, 0, .04 * S), .008);
  extra(model.joints.propR, tube([[-.1 * k, .014 * k], [.07 * k, .014 * k], [.105 * k, .003 * k]], 4), at.pencil, pose(0, -.01 * k, .05 * k, 0, 1, 1.35), .006);
}
