/* What the driver sent him for, without a picture. The plain remembers the hour, the town remembers only what he heard at the workbench. */
import { GOALS, LINES, PLATE } from './lines.js';

export const canTake = (mem, plate) => plate === 1 && !!mem.master;
export const goal = (mem, plate) => plate === 2 ? { ...GOALS.back, at: 'bridge' } : plate !== 1 ? null :
  mem.master ? { ...GOALS.take, at: 'pile' } : { ...GOALS.ask, at: 'master' };
export const master = (mem, plate) => plate === 2 ? PLATE.back : plate !== 1 ? LINES.master : mem.master ? PLATE.again : PLATE.first;
export const old = mem => [...PLATE.old, ['master', PLATE.ate[Number(!!mem.sings)]]];
