/* What can be known at the slit and which answer brings the same train back. */
import { admits, known } from './line.js';
import { CALL } from './words.js';

export const ROUNDS = ['κππ','κπκπ'];
export function answer(i,yes,n) {
  const w = ROUNDS[i], end = n > w.length, right = admits(w) === yes, pass = right && (end || n >= known(w));
  const line = i ? yes ? CALL.who : !pass ? CALL.guess : end ? CALL.late : CALL.quick : !yes ? CALL.why : pass ? CALL.all : CALL.early;
  return { line,next:i + Number(pass),pass };
}
