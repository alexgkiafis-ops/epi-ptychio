/* A coach after stones settles it immediately. Only the red tail light can settle a yes. */
import { admits, known } from './line.js';
import { CALL } from './words.js';

export const ROUNDS = ['κππ','κπκπ','πκκπ','κκππ'];
export function answer(i,yes,n,lastInView = false) {
  const w = ROUNDS[i], good = admits(w), pass = good === yes && n >= Math.min(w.length,known(w));
  const line = good ? !yes ? CALL.why : pass ? CALL.all : CALL.early
    : yes ? CALL.who : !pass ? CALL.guess : lastInView || n >= w.length ? CALL.late : CALL.quick;
  return { line,next:i + Number(pass),pass };
}
