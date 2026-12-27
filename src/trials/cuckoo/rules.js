/* One glass, one arrow out of each circle. arrive is the clock in both the game and the tests. The oven counts from the last tray,
   the lantern from the last winding. They never reset each other. Nothing here needs a picture or a timer. */
export const RIGHT = { start: 'p0', states: ['p0', 'p1', 'p2'], moves: [['p0', 'a', 'p1'], ['p1', 'a', 'p2'], ['p2', 'a', 'p1']], finals: ['p2'] };
const next = (m, id) => m.moves.find(([from]) => from === id)?.[2];

/** A pull (from = null) puts the lantern at the start without using an arrow. With a cut arrow the same clack waits for its destination. */
export function arrive(m, from, clacks, guard = false) {
  const at = from === null ? m.start : next(m, from);
  if (!at) return null;
  const call = m.finals.includes(at);
  return { at, call, take: clacks >= 3 || (guard ? clacks === 2 : call), wrong: call !== (clacks === 2) };
}

/** A call just before a turn catches that turn while the maker runs over. A golden tray is safe the instant the pigeon calls. */
export const caught = (clacks, left) => clacks < 2 && left <= .500001 ? clacks + 1 : clacks;

/** Name the discs by first visit. A moved arrow can leave a whole piece of the old drawing out of reach. */
export function chain(m) {
  const ids = [];
  let to = m.start;
  while (to && !ids.includes(to)) { ids.push(to); to = next(m, to); }
  return { ids, last: ids.at(-1), to, drop: m.states.filter(id => !ids.includes(id)) };
}

/** Walk the two drawings until they disagree, or the same pair is about to do the same thing again. A wrong call on a first visit
    belongs to the ring. On a return it is the arrow that took us back too soon, even if the silence is heard one turn later. */
export function judge(m) {
  const { ids, last, to } = chain(m), seen = new Set();
  let word = '', a = m.start, b = RIGHT.start;
  while (a && !seen.has(a + '/' + b)) {
    const call = m.finals.includes(a);
    if (call !== RIGHT.finals.includes(b)) {
      if (word.length >= ids.length) return { word, type: to === m.start ? 'start' : 'same', blame: { arrow: [last, 'a'] }, target: ids.length === 3 ? ids[1] : null };
      return { word, type: call ? 'extra' : 'missing', blame: call ? { final: a } : { state: a }, target: a };
    }
    seen.add(a + '/' + b); a = next(m, a); b = next(RIGHT, b); word += 'a';
  }
  return null;
}

/** Only turn something red if he has just seen that kind of mistake. An empty word can only be seen when winding. */
export const witnessed = (fault, clacks) => !!fault?.word && fault.word.length % 2 === clacks % 2;
