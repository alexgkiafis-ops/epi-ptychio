/* A board seen from both sides, in the pigeon's wings. Each bank lends him its own copy so its pictures can go away with it. */
import { batch } from '../../../engine/batch.js';
import { pose, block } from '../../../engine/shapes.js';
import { face } from './kit.js';

/* At the painter's the fifth board is loose. The one in his wings is that very board. */
export const HELD = { weight: 0, arms: true };
export const TOP = { high: .91 + .076 * 4 + .038, yaw: Math.PI + .13, away: .94 };
export function stack(room, pile) {
  const b = room.sign;
  b.rotation.set(-Math.PI / 2, TOP.yaw, 0, 'YXZ');
  b.position.set(0, -.23, 0).applyQuaternion(b.quaternion);
  b.position.x += pile.x; b.position.y += pile.y + TOP.high; b.position.z += pile.z;
  b.updateMatrix(); room.scene.add(b);
}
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
