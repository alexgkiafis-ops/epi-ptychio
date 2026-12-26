/* A board seen from both sides, standing on the pigeon's head. Each bank lends him its own copy so its pictures can go away with it. */
import { batch } from '../../../engine/batch.js';
import { pose, block } from '../../../engine/shapes.js';
import { face } from './kit.js';

export function plate(mat, time) {
  const b = batch(), w = .84, h = .46, d = .038;
  for (const yaw of [0, Math.PI]) b.add(face(0, 0, d, w, h, time), mat, { at: pose(0, 0, 0, yaw) });
  /* The black margin goes right round the board. All six sides cost one draw. */
  const [u, v] = time;
  const edge = block(-w / 2, w / 2, 0, h, -d, d, { skip: 'zZ' });
  b.add({ ...edge, uv: edge.uv.map((_, i) => i % 2 ? v : u) }, mat);
  const board = b.build(); board.name = '7:12';
  return board;
}
