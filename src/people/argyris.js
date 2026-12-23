/* What only Argyris has: a pencil taped to the side of his head, and on his shell the stamps of the exams he has been to.
     trim(model)   puts them on a tortoise that person() has just made (CAST in cast.js) */
import { flat, batch } from '../engine/batch.js';
import { fill } from '../engine/paint.js';
import { pose } from '../engine/shapes.js';
import { centred, pack, paint, pipe, wear } from '../world/kit.js';
import { card, stick, tube } from './form.js';

/* which, where round the shell (.5 is its top), how far along from the tail, how crooked */
const STAMPS = [['june', .5, .42, .2], ['sept', .39, .5, -.25], ['feb', .62, .46, .1], ['june', .5, .16, -.12]];

let kit = null;
function pictures() {
  if (kit) return kit;
  const P = {}, INK = ['#a8332c', '#2f4f96', '#3a7a4a'];
  for (const [name, text, ink] of [['june', 'ΙΟΥΝ', INK[0]], ['sept', 'ΣΕΠ', INK[1]], ['feb', 'ΦΕΒ', INK[2]]]) P[name] = paint(32, 16, ['#e8dfc0', ink], (g, w, h) => { g.fillStyle = '#e8dfc0'; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 1.6; g.strokeRect(1.4, 1.4, w - 2.8, h - 2.8); }, { grain: 3, after: g => centred(g, text, 16, 2, ink, { size: 12, weight: 700 }) });
  P.pencil = paint(8, 16, ['#e8b21e', '#d98aa0', '#2a2430'], (g, w, h) => { g.fillStyle = '#e8b21e'; g.fillRect(0, 0, w, h); g.fillStyle = '#d98aa0'; g.fillRect(0, 0, w, 3); g.fillStyle = '#2a2430'; g.fillRect(0, h - 2, w, 2); }, { grain: 4 });
  const { at, map } = pack(P, 64);
  return kit = { at, material: flat(map) };
}

export function trim(model) {
  const { at, material } = pictures(), { T, br, rz, S } = model.measures;
  const extra = (joint, put, line = .008) => { const b = batch(); put(b); joint.add(b.build({ line })); };
  /* The pencil sits where he taped it, and the stamps where they fell: on the shell that wear.js gives every tortoise. */
  extra(model.joints.head, b => b.add(pipe([[S * .35, S * .44, -S * .2, S * .035], [S * .37, S * .56, S * .34, S * .035]], 4, at.pencil, { smooth: false }), material, { line: true }));
  const shell = tube([[-rz * 1.5, br * .2, T * .12], [-rz * 1.2, br * .82, T * .4], [-rz * .5, br * 1.12, T * .56]], 8, { axis: 'z', spin: .5 }), seat = pose(0, T * .48, -rz * .2);
  extra(model.joints.chest, b => STAMPS.forEach(([name, a, v, turn], i) => b.add(wear(card(T * .34, T * .17), at[name]), material, { at: seat.clone().multiply(stick(shell.at(a, v), .008 + i * .002, { turn })) })));
}
