/* Places in the yard where pressing E does something. Each is a rectangle on the ground. */
import { CLEANER, DOORS, NOTICE_BOARDS, SOUTH, VANS, WET, door, facing } from './layout.js';

const at = (x, z, w = 0, d = 0) => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
const parked = VANS.find(v => v.id === 'parked'), driver = VANS.find(v => v.id === 'driver');

export const spots = [
  ...DOORS.map(d => ({ id: d.id, door: d, reach: 1.5, ...at(d.x, d.z, facing[d.face][0] ? 0 : d.w, facing[d.face][0] ? d.w : 0) })),
  { id: 'board', reach: 1.6, x0: NOTICE_BOARDS.x0, x1: NOTICE_BOARDS.x1, z0: SOUTH, z1: SOUTH },
  { id: 'parked', reach: 2.4, ...at(parked.x, parked.z, .6, .6) },
  { id: 'note', reach: 1.8, ...at(driver.x + 2.3, driver.z + .7, .4, 1) },
  { id: 'guard', reach: CLEANER.x - WET.x0 + 1, ...at(CLEANER.x, CLEANER.z) }
];

/** The spot the player is at and turned towards. `held` is kept a little longer, so it does not flicker. */
export function nearest(list, x, z, yaw, held) {
  let best = null, min = Infinity;
  for (const s of list) {
    const px = Math.max(s.x0, Math.min(s.x1, x)), pz = Math.max(s.z0, Math.min(s.z1, z)), dx = px - x, dz = pz - z, d = Math.hypot(dx, dz);
    if (d > s.reach + (s === held ? .25 : 0)) continue;
    if (d > .7 && (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d < (s === held ? .1 : .3)) continue;
    const score = d / s.reach - (s === held ? .12 : 0);
    if (score < min) { min = score; best = s; }
  }
  return best;
}

export const K25 = door('k25');
