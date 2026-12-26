/* The plate, the telescope, the two trays, and how to read a drawing without a picture. judge gives the shortest word, what turns red and where grandma points. */
import { differ } from '../../../theory/automata.js';
import { ERRANDS } from './errands.js';
import { GOALS, LINES, PLATE, TELESCOPE } from './lines.js';

export const canTake = (mem, plate) => plate === 1 && !!mem.master;
export const goal = (mem, plate) => plate === 2 ? { ...GOALS.back, at: 'bridge' } : plate !== 1 ? null :
  mem.master ? { ...GOALS.take, at: 'pile' } : { ...GOALS.ask, at: 'master' };
export const master = (mem, plate) => plate === 2 ? PLATE.back : plate !== 1 ? LINES.master : mem.master ? PLATE.again : PLATE.first;
/** What the telescope of the square turns to, from the east to the west, and what he thinks there: [{ at, text }]. The train of the plain is one of them only where it is
    seen from up here: as long as it stands before the red light of the station (land/country.js: until lit.train, and while nobody has said in lit.stands that it stands elsewhere). */
export const sights = (plate, lit) => [
  { at: 'wheel', text: TELESCOPE.wheel },
  ...!lit?.train && !lit?.stands ? [{ at: 'train', text: TELESCOPE.train[plate ?? 0] ?? TELESCOPE.train[0] }] : [],
  { at: 'light', text: TELESCOPE.light[Number(!!lit?.lighthouse)] },
  { at: 'tower', text: TELESCOPE.tower[Number(!!lit?.tower)] }
];
export const old = mem => [...PLATE.old, ['master', PLATE.ate[Number(!!mem.sings)]]];

/* The five words end at the last possible disagreement between a three-circle drawing and the cuckoo. */
export const WORDS = ['', 'a', 'aa', 'aaa', 'aaaa'];
export const calls = i => i === 2 || i === 4;
export const accident = i => !i ? 0 : calls(i) ? 2 : 1;
export const beginTray = i => i >= 5 ? 5 : i >= 3 ? 3 : 0;
export const tray = i => 'tray' + (i < 3 ? 1 : 2);
export const alone = (mem, i) => (mem.fails?.[tray(i)] ?? 0) >= 3;
export const phase = (mem, here) => !here ? null : mem.sings ? !mem.took ? 'buns' : !mem.sheets?.cuckoo ? 'paper' : null :
  mem.called === 5 ? 'drawing' : mem.baker === 2 ? 'tray' : null;
export function fail(mem, type) {
  mem.fails ??= {};
  return mem.fails[type] = (mem.fails[type] ?? 0) + 1;
}
export function answer(mem, yes) {
  const i = mem.called ?? 0;
  if (calls(i) === yes) {
    mem.called = i + 1;
    mem.hung = Math.max(mem.hung ?? 0, mem.called);   /* a new tray starts the count over, but his slips stay up */
    return true;
  }
  fail(mem, tray(i)); mem.called = beginTray(i); return false;
}

/* With one letter every reachable state is on the one path. Only the FIRST visit names a disc. */
export function chain(m) {
  const ids = [], next = new Map(m.moves.map(([p, , q]) => [p, q]));
  let q = m.start;
  while (q && !ids.includes(q)) { ids.push(q); q = next.get(q); }
  return { ids, last: ids.at(-1), to: q, drop: m.states.filter(id => !ids.includes(id)) };
}
export function judge(m) {
  const d = differ(m, ERRANDS[0].right);
  if (!d) return null;
  const { word, a } = d, { ids, last, to } = chain(m);
  if (word.length >= ids.length && (to === m.start || to === last)) {
    const back = ids.length === 3;
    return { word, type: to === m.start ? 'start' : 'same', blame: { arrow: [last, 'a'] }, help: back ? 'back' : 'fresh', target: back ? ids[1] : null };
  }
  const type = a ? 'extra' : 'missing', state = ids[word.length];
  return { word, type, blame: a ? { final: state } : { state }, help: type, target: state };
}
