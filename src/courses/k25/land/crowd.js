/* What happens to an automaton with several lanterns (many.js), without a picture: arrows that are turned round, discs that are taken away, a new start whose arrows he lays, and
   the second rings. test/land-plain.test.js plays it in Node.

     createCrowd(machine, { plan, yours, on }) → { turn put away clear text load may feel, begin take lay drop, moves machine start finals held missing }  as many.js promises
                                    feel(x, z, dt): where he is, in every frame     over: the disc he stands on, or null. place: the same, though it is not there yet     ready: may he let go of the arrow he holds?
                                    mayTurn(from, letter, to)  mayTake(from, letter)  takes(id): is it one that answers now?
     spread(moves, start)           → [ids] the lanterns before the first letter: from a start that has only arrows without a letter one goes along each of them and none stays
     read(moves, ids, letter)       → { lights, went: [[from, letter, to]…], out: [ids] }   one letter for all lanterns. out: they had no arrow for it
     trace(machine, word)           → [ids], one way that ends on a double ring, disc after disc, ε arrows too. null: there is none */
const GONE = .5, SETTLED = .5, empty = l => l === '' || l.startsWith('ε');   /* GONE, SETTLED: as in hands.js. Two arrows without a letter from one disc are told apart: ε and ε2 */

/** These, and where one comes from them by arrows without a letter. */
function closure(moves, ids) { const all = new Set(ids); for (const p of all) for (const [a, l, b] of moves) if (a === p && empty(l)) all.add(b); return [...all]; }
export function spread(moves, start) { const all = closure(moves, [start]), mine = moves.filter(m => m[0] === start); return all.length > 1 && mine.every(m => empty(m[1])) ? all.filter(q => q !== start) : all; }
export function read(moves, ids, letter) {
  const went = moves.filter(([p, l]) => l === letter && ids.includes(p));
  return { lights: closure(moves, went.map(m => m[2])), went, out: ids.filter(p => !went.some(m => m[0] === p)) };
}
export function trace({ moves, start, finals }, word) {
  const letters = [...word], seen = new Set([`${start} 0`]), queue = start ? [{ q: start, i: 0, up: null }] : [];
  for (const c of queue) {
    if (c.i === letters.length && finals.includes(c.q)) { const way = []; for (let o = c; o; o = o.up) way.push(o.q); return way.reverse(); }
    for (const [p, l, q] of moves) if (p === c.q && (empty(l) || l === letters[c.i])) { const i = c.i + (empty(l) ? 0 : 1), k = `${q} ${i}`; if (!seen.has(k)) { seen.add(k); queue.push({ q, i, up: c }); } }
  }
  return null;
}

export function createCrowd(machine, { plan, yours = {}, on = {} } = {}) {
  const ids = machine.states.map(q => q.id), first = machine.moves.map(m => [...m]), alphabet = [...machine.alphabet].filter(l => !empty(l)), tell = (name, ...a) => on[name]?.(...a);
  let turned = new Set(), gone = new Set(), start = machine.start ?? null, finals = new Set(machine.finals ?? []), allowed = { turn: false, centre: null, arrows: true, away: null, begin: false }, place = null;
  /* The new start: it is not there yet, and its arrows are missing. held: the one he has in his beak. */
  const begins = machine.begin?.id ?? null, loose = (machine.miss ?? []).map(([from, letter]) => ({ from, letter, to: null }));
  let begun = !begins, held = null, since = 0, from0 = null;
  const lies = i => { const [p, l, q] = first[i]; return turned.has(i) ? [q, l, p] : [p, l, q]; }, there = i => !gone.has(first[i][0]) && !gone.has(first[i][2]), here = q => ids.includes(q) && !gone.has(q) && (begun || q !== begins);
  const all = () => first.map((_, i) => i).filter(there), moves = () => { const seen = new Set(); return [...all().map(lies), ...loose.filter(o => o.to && here(o.from) && here(o.to)).map(o => [o.from, o.letter, o.to])].filter(m => { const k = m.join(' '); return !seen.has(k) && seen.add(k); }); };
  const find = (from, letter, to) => all().find(i => { const [p, l, q] = lies(i); return p === from && l === letter && (to === undefined || q === to); });
  const same = (a, b) => a[0] === b[0] && a[1] === b[1] && (a[2] === undefined || b[2] === undefined || a[2] === b[2]);

  /* ---------- What he changes ---------- */
  const mayTurn = i => { const [p, l, q] = lies(i); return p !== q && there(i) && (allowed.turn === true || Array.isArray(allowed.turn) && allowed.turn.some(m => same(m, first[i]) || same(m, lies(i)))); };
  function turn(from, letter, to) {
    const i = find(from, letter, to);
    if (i === undefined || from === lies(i)[2]) return false;
    const [p, l, q] = lies(i);
    turned.has(i) ? turned.delete(i) : turned.add(i);
    tell('changed'); tell('turn', { from: q, letter: l, to: p, was: { from: p, to: q } });
    return true;
  }
  /** 'final' is all there is to put here: the > moves on by itself when the new disc comes up. */
  function put(what, id) {
    if (what !== 'final' || held || !yours.finals || !here(id)) return false;
    const yes = !finals.has(id); yes ? finals.add(id) : finals.delete(id);
    tell('changed'); tell('final', id, yes);
    return true;
  }
  /** The new disc comes up and has the >. */
  function begin() { if (begun) return false; begun = true; start = begins; tell('changed'); tell('start', start); return true; }
  const arrow = (from, letter) => loose.find(o => o.from === from && o.letter === letter);
  function take(from, letter) {
    const o = arrow(from, letter);
    if (held || !o || !here(from)) return false;
    const lifted = !!o.to; o.to = null; held = { from, letter }; since = 0; from0 = null;
    tell('changed'); tell('take', { from, letter, lifted });
    return true;
  }
  function lay(id = place) {
    if (!held || !here(id)) return false;
    const { from, letter } = held, twice = loose.some(o => o.from === from && o.to === id);
    arrow(from, letter).to = id; held = null;
    tell('changed'); tell('lay', { from, letter, to: id, ...twice && { twice } });
    return true;
  }
  function drop() { if (!held) return false; const was = held; held = null; tell('changed'); tell('drop', was); return true; }
  function away(list) { gone = new Set((list ?? []).filter(q => ids.includes(q))); if (gone.has(start)) start = null; tell('changed'); }
  function clear() { held = null; begun = !begins; for (const o of loose) o.to = null; turned = new Set(); gone = new Set(); start = machine.start ?? null; finals = new Set(machine.finals ?? []); tell('changed'); }
  const text = () => JSON.stringify({ turned: [...turned].sort((a, b) => a - b).map(i => first[i]), away: ids.filter(q => gone.has(q)), ...begins && { begun, laid: loose.map(o => o.to) }, ...yours.finals && { finals: ids.filter(q => finals.has(q)) } });
  function load(words) {
    let t = null;
    try { t = JSON.parse(words); } catch { /* a text that was cut off is no text */ }
    clear();
    if (!t || typeof t !== 'object') return;
    for (const m of Array.isArray(t.turned) ? t.turned : []) { const i = Array.isArray(m) ? first.findIndex(o => o.join(' ') === m.join(' ')) : -1; if (i >= 0 && first[i][0] !== first[i][2]) turned.add(i); }
    if (Array.isArray(t.away)) gone = new Set(t.away.filter(q => ids.includes(q)));
    if (begins && t.begun === true) { begun = true; start = begins; loose.forEach((o, i) => { if (here(t.laid?.[i])) o.to = t.laid[i]; }); }
    if (yours.finals && Array.isArray(t.finals)) finals = new Set(t.finals.filter(q => ids.includes(q)));
    tell('changed');
  }

  /** Where he stands, and whether he has had the arrow in his beak long enough to lay it: it does not fall on the disc he took it from. */
  function feel(x, z, dt = Infinity) {
    place = plan.disc(x, z);
    if (held) { since += dt; from0 ??= { x, z }; if (Math.hypot(x - from0.x, z - from0.z) > GONE) since = Infinity; }
  }

  return {
    ids, first, turn, put, away, clear, text, load, feel, begin, take, lay, drop, here, get held() { return held && { ...held }; }, get ready() { return !!held && since >= SETTLED; }, get missing() { return loose.filter(o => !o.to && here(o.from)).map(o => [o.from, o.letter]); }, to: (from, letter) => arrow(from, letter)?.to ?? null, loose: loose.map(o => [o.from, o.letter]),
    may(o) { allowed = o === null ? { turn: false, centre: null, arrows: false, away: null, begin: false } : { ...allowed, ...o }; },
    mayTurn: (from, letter, to) => { const i = find(from, letter, to); return i !== undefined && mayTurn(i); }, mayTake: (from, letter) => allowed.arrows === true || !!allowed.arrows && allowed.arrows.some(a => same(a, [from, letter])), takes: id => here(id) && (!allowed.to || allowed.to.includes(id)),
    /** The arrows as they were given, and how each lies now, or null when it is away. */
    get arrows() { return first.map((m, i) => ({ i, was: m, now: there(i) ? lies(i) : null })); },
    get turned() { return [...turned].map(i => [...first[i]]); }, get gone() { return ids.filter(q => !here(q)); }, get allowed() { return allowed; }, get place() { return place; }, get over() { return here(place) ? place : null; },
    get moves() { return moves(); }, get start() { return start; }, get finals() { return ids.filter(q => finals.has(q) && !gone.has(q)); },
    get machine() { return { alphabet: [...alphabet], states: ids.filter(here), start, finals: ids.filter(q => finals.has(q) && !gone.has(q)), moves: moves().map(([p, l, q]) => [p, empty(l) ? '' : l, q]) }; }
  };
}
