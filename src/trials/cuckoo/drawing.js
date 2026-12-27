/* Three places on the tiles. The ordinary floor knows fingers, feet and how to roll a lantern. Here we decide what may be lifted,
   keep the previous end until the new one lies, and name the places afresh when an arrow changes the path. */
import { createDiscs } from '../../courses/k25/land/discs.js';
import { SENTENCES } from '../../courses/k25/land/floor.js';
import { chain, judge } from './rules.js';
import { KEYS, NAMES, SAY } from './words.js';

export async function drawing({ game, group, at, rest }, laid, marked) {
  const centre = at(0, 0), places = [[-2.1, -.4, 0, 240], [2.1, -.4, 45, 120], [0, 3.3, 90, 250]].map(([x, z, loop, a], i) =>
    ({ id: 'p' + i, name: i ? ' ' : NAMES[0], x: x + centre.x, y: z + centre.z, loop, stubs: { a }, side: 'down', wide: i === 2 ? 9 : 7 }));
  const floor = { id: 'cuckoo', places, face: Math.PI, r: 1.2, pitch: 1.24, rows: 2, near: true, alphabet: ['a'], start: 'p0', post: null,
    words: { a: KEYS.clack }, signs: { a: KEYS.clack } };
  let path, was, red, times, guide, waiting = 0;
  const D = await createDiscs(game, floor, { passes: false, silent: true, y: .008, says: {
    lay: e => SENTENCES.lay({ ...e, letter: KEYS.clack }), mark: e => ({ ...SENTENCES.mark(e), ...!e.there && { verb: KEYS.mark } })
  }, on: {
    take(e) { was = e.was; if (red?.blame.arrow?.[0] === e.from) D.blame(null); game.sound('pencil'); },
    drop(e) { if (was) D.wire([[e.from, 'a', was]]); D.blame(red?.blame); game.sound('wipe', { gain: .5 }); },
    lay(e) {
      game.sound('pencil'); name();
      const next = path.to && judge(D.machine);
      if (red && (red.word !== next?.word || red.type !== next.type || red.target !== next.target || red.blame.arrow?.[0] !== next.blame.arrow?.[0])) clear();
      else D.blame(red?.blame);
      laid(e);
    },
    final(id, yes) {
      if (red && (red.target === id || judge(D.machine)?.word !== red.word)) clear();
      const p = D.where({ state: id }); marked(id, yes, p.x - centre.x, p.z - centre.z);
    }
  } }, rest);
  /* The floor measures from the world's origin. Its parent here already stands at the middle of the square. */
  D.group.position.set(-centre.x, 0, -centre.z); group.add(D.group);
  D.show({ post: false, plates: 'word' }, { now: true }); D.wake(true);
  for (const q of places) {
    const arrow = D.spots.find(s => s.id === 'cuckoo-' + q.id + '-a'), take = D.spots.find(s => s.id === 'cuckoo-' + q.id + '-take');
    const title = arrow.title;
    arrow.title = take.title = () => D.machine.moves.some(([id]) => id === q.id) ? title().replace(' a ', ' ' + KEYS.clack + ' ') : KEYS.cut;
    /* The whole disc can pick up the first broken end. Once he can call, the centre belongs to the ring and the rim to the arrow. */
    const open = arrow.when, whole = take.when;
    const mark = D.spots.find(s => s.id === 'cuckoo-' + q.id + '-final'), can = mark.when;
    mark.when = () => D.there(q.id) && can();
    take.when = () => whole() && !mark.when();
    arrow.when = () => open() && !(D.over === q.id && mark.when());
  }
  function name() {
    path = chain(D.machine);
    for (const id of path.drop) D.sink(id);
    path.ids.forEach((id, i) => D.name(id, NAMES[i]));
  }
  function clear() { red = guide = null; D.blame(null); }
  function fail(fault) {
    red = fault; D.blame(red.blame);
    const which = red.type + (red.blame.arrow?.[0] ?? red.target), n = times[which] = (times[which] ?? 0) + 1;
    guide = n >= 3;
    return guide ? SAY.third[red.blame.arrow ? red.target ? 'back' : 'fresh' : red.type] : n === 2 ? SAY.second[red.type] : '';
  }
  function controls(cut, rings, edit, dt) {
    const socket = cut ? [path.last, 'a'] : null, grip = guide ? red.blame.arrow : socket;
    const to = guide ? red.target ? [red.target] : D.down : null;
    waiting = cut ? waiting + dt : 0;
    D.may({ arrows: grip ? [grip] : edit && !guide, centre: rings && !(guide && grip) ? 'final' : null, to });
    D.hint(grip ? D.held ? guide || waiting >= 15 ? { states: to ?? [...D.down, ...D.laid] } : null : { socket: grip } : guide ? { state: red.target } : null);
  }
  function restLamp() { if (D.held) D.drop(); D.hurry(); D.lamp(null); D.may(null); D.hint(null); clear(); }
  function reset() { restLamp(); D.load(''); name(); times = {}; D.group.visible = false; }
  reset();
  return { D, reset, restLamp, fail, clear, controls, get red() { return red; }, get guide() { return guide; }, get path() { return path; } };
}
