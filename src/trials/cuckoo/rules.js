/* One glass, one arrow out of each circle. The oven counts from the last tray, the lantern from the last winding.
   Both recipes and all the checks of a drawing work here without clocks, pictures or a browser. */
export function right(n = 2) {
  const states = Array.from({ length: n + 1 }, (_, i) => 'p' + i);
  return { start: states[0], states, moves: states.map((id, i) => [id, 'a', states[i + 1] ?? states[1]]), finals: [states[n]] };
}
export const RIGHT = right();
const next = (m, id) => m.moves.find(([from]) => from === id)?.[2];

/** A pull puts the lantern at the start without using an arrow. A cut end waits for its destination. */
export function arrive(m, from, clacks, guard = false, n = 2) {
  const at = from === null ? m.start : next(m, from);
  if (!at) return null;
  const call = m.finals.includes(at);
  /* Even under his eye, a call ends this tray. He can also rescue it when it is ready. */
  return { at, call, take: call || clacks > n || guard && clacks === n, wrong: call !== (clacks === n) };
}

/** A turn within half a second of the call catches up while the maker runs over. */
export const caught = (clacks, left, n = 2) => clacks < n && left <= .500001 ? clacks + 1 : clacks;

/** Name the discs by first visit. A part left off this path is still there, ready to be joined again. */
export function chain(m) {
  const ids = [];
  let to = m.start;
  while (to && !ids.includes(to)) { ids.push(to); to = next(m, to); }
  return { ids, last: ids.at(-1), to, blank: m.states.filter(id => !ids.includes(id)) };
}

/** The arrow out of the last circle is for the first clack of the next tray. */
export function beat(k, n) { return k && (k - 1) % n + 1; }

/** Compare until the same circle and the same point in the recipe meet again. The first visit is the ring's responsibility.
    A later disagreement belongs to the arrow that took us back, even when the silence comes several turns later. */
export function judge(m, n = 2) {
  const { ids, last, to, blank } = chain(m), seen = new Set();
  for (let id = m.start, k = 0; id; id = next(m, id), k++) {
    const clack = beat(k, n), pair = id + '/' + clack;
    if (seen.has(pair)) break;
    seen.add(pair);
    const call = m.finals.includes(id);
    if (call === (clack === n)) continue;
    const word = 'a'.repeat(k);
    if (k < ids.length) return { word, type: call ? 'extra' : 'missing', blame: call ? { final: id } : { state: id }, target: id };
    return { word, type: 'arrow', blame: { arrow: [last, 'a'] }, target: ids.length > n ? ids[1] : blank[0] ?? null, to };
  }
  return null;
}

/** Never point at a fault the guarded tray could not have shown. An empty word can only be seen when winding. */
export const witnessed = (fault, clacks, n = 2) => !!fault?.word && fault.word.length % n === clacks % n;
