/* What the hands and the feet do to an automaton on the ground (floor.js): which arrows lie there, which end is held, how far a word is walked.
   No picture, and no opinion about what is right. test/floor.test.js plays it in Node.

     createHands(machine, { plan, yours, on }) → { moves, start, finals, held, over, reading, missing, machine, … }   with every call that
        floor.js promises for building and for walking: take lay drop put clear text load walk end rest, and
        feel(x, z)   where the player is now. Every frame. Everything he does by walking comes out of this
        may({ arrows, centre })
     on: what floor.js tells, and changed(): something lies elsewhere now */

/* How far from a plate a foot may pass and still have meant it. EDGE: beside the right one. NEAR: when he then arrives on the right disc. */
const EDGE = .3, NEAR = 1.1;

export function createHands(machine, { plan, yours = {}, on = {} } = {}) {
  const key = (from, letter) => `${from} ${letter}`, ids = machine.states.map(q => q.id), alphabet = [...machine.alphabet], tell = (name, ...a) => on[name]?.(...a);
  const mine = (machine.miss ?? []).map(([from, letter]) => [from, letter]), own = new Set(mine.map(k => key(...k)));
  const laid = new Map(machine.moves.filter(([p, l]) => !own.has(key(p, l))).map(([p, l, q]) => [key(p, l), q]));
  let start = yours.start ? null : machine.start ?? null, finals = new Set(yours.finals ? [] : machine.finals ?? []);
  let held = null, over = null, may = { arrows: true, centre: null }, R = null, wrong = null;   /* wrong: what he was told already, until he leaves it */

  const to = (from, letter) => laid.get(key(from, letter)) ?? null;
  const moves = () => ids.flatMap(p => alphabet.filter(l => laid.has(key(p, l))).map(l => [p, l, to(p, l)]));

  /* ---------- Building ---------- */
  function take(from, letter) {
    if (held || !own.has(key(from, letter))) return false;
    const was = to(from, letter);
    laid.delete(key(from, letter)); held = { from, letter };
    tell('changed'); tell('take', { from, letter, lifted: was !== null, was });
    return true;
  }
  function lay(id = over) {
    if (!held || !ids.includes(id)) return false;
    const { from, letter } = held;
    laid.set(key(from, letter), id); held = null;
    tell('changed'); tell('lay', { from, letter, to: id });
    return true;
  }
  function drop() {
    if (!held) return false;
    const was = held;
    held = null;
    tell('changed'); tell('drop', was);
    return true;
  }
  /** The > or the second ring, on this disc, or away from it if it is there. */
  function put(what, id) {
    if (held || !ids.includes(id) || !yours[what === 'start' ? 'start' : 'finals']) return false;
    if (what === 'start') { start = start === id ? null : id; tell('changed'); tell('start', start); }
    else { const yes = !finals.has(id); yes ? finals.add(id) : finals.delete(id); tell('changed'); tell('final', id, yes); }
    return true;
  }
  function clear() {
    held = null;
    for (const k of own) laid.delete(k);
    if (yours.start) start = null;
    if (yours.finals) finals.clear();
    tell('changed');
  }
  const text = () => JSON.stringify({ moves: mine.filter(k => laid.has(key(...k))).map(([p, l]) => [p, l, to(p, l)]), ...yours.start && { start }, ...yours.finals && { finals: ids.filter(q => finals.has(q)) } });
  function load(words) {
    let t = null;
    try { t = JSON.parse(words); } catch { /* a text that was cut off is no text */ }
    clear();
    for (const m of Array.isArray(t?.moves) ? t.moves : []) if (Array.isArray(m) && own.has(key(m[0], m[1])) && ids.includes(m[2])) laid.set(key(m[0], m[1]), m[2]);
    if (yours.start && ids.includes(t?.start)) start = t.start;
    if (yours.finals && Array.isArray(t?.finals)) for (const q of t.finals) if (ids.includes(q)) finals.add(q);
    tell('changed');
  }

  /* ---------- Walking a word ---------- */
  const due = () => R && !R.free ? R.letters[R.i] ?? null : null;
  function walk(word, { from = start } = {}) {
    wrong = null;
    R = { free: word === null || word === undefined, letters: [...word ?? ''], i: 0, at: from ?? ids[0], from: from ?? ids[0], ready: false, pressed: null, over: false, near: Infinity };
  }
  const word = () => R.letters.join('');
  function finish() {
    if (!R?.ready || R.pressed || R.over) return null;
    R.over = true;
    const e = { word: word(), at: R.at, yes: finals.has(R.at) };
    tell('end', e);
    return e;
  }
  function stepped(arrow) {
    R.at = arrow.to; R.pressed = null; R.near = Infinity; wrong = `disc ${arrow.to}`;
    if (R.free) R.letters.push(arrow.letter);
    R.i++;
    tell('step', { ...arrow, i: R.i, left: R.free ? '' : R.letters.slice(R.i).join(''), word: word() });
    if (R && !R.free && !R.over && R.i >= R.letters.length) finish();
  }
  /** Something that does not count, said once for as long as he stays on it. */
  function no(name, e) { if (wrong === name) return; wrong = name; tell('wrong', { ...e, at: R.at, want: due() }); }

  function feel(x, z) {
    const was = over;
    over = plan.disc(x, z);
    if (!R) return;
    if (!R.ready) {
      if (over !== R.at) return;
      R.ready = true; wrong = `disc ${over}`; tell('ready', over);
      if (R && !R.free && !R.letters.length) finish();
      return;
    }
    if (R.over && !R.free) return;
    const want = due(), goal = R.free ? null : to(R.at, want);
    if (!R.pressed) {
      const plates = plan.tread(x, z, moves()), good = plates.find(p => p.from === R.at && (R.free || p.letter === want));
      if (good && good.off < EDGE) {
        const { off, ...arrow } = good;
        R.pressed = arrow; R.over = false; wrong = null; tell('press', arrow);
        return;
      }
      if (good && !R.free) R.near = Math.min(R.near, good.off);
      const other = plates[0];
      if (other && other.off < -.06) {   /* well on it, not only brushing past */
        const { off, ...arrow } = other;
        return no(`plate ${other.from} ${other.letter}`, other.from === R.at ? { kind: 'letter', got: other.letter, arrow } : { kind: 'away', arrow });
      }
    }
    if (!over) { if (wrong?.startsWith('disc') || plan.tread(x, z, moves())[0]?.off > EDGE) wrong = null; return; }
    if (R.pressed) {
      const arrow = R.pressed;
      if (over === arrow.to) return stepped(arrow);
      R.pressed = null; R.near = Infinity;
      if (over === R.at) { wrong = `disc ${over}`; return tell('back', arrow); }
      return no(`disc ${over}`, { kind: 'disc', arrow, to: over });
    }
    if (over === R.at) { if (was !== over) { R.near = Infinity; wrong = `disc ${over}`; } return; }
    /* He is on another disc without having trodden on a plate. If it is the right one and he came past the plate, he meant it. */
    if (goal === over && R.near < NEAR) { const arrow = { from: R.at, letter: want, to: goal }; tell('press', arrow); return stepped(arrow); }
    if (wrong !== `disc ${over}`) no(`disc ${over}`, { kind: 'disc', arrow: goal ? { from: R.at, letter: want, to: goal } : null, to: over });
  }

  return {
    get moves() { return moves(); }, get start() { return start; }, get finals() { return ids.filter(q => finals.has(q)); },
    get held() { return held && { ...held }; }, get over() { return over; }, get allowed() { return may; },
    get missing() { return mine.filter(k => !laid.has(key(...k))); },   /* the one in his beak too */
    get machine() { return { alphabet: [...alphabet], states: [...ids], start, finals: ids.filter(q => finals.has(q)), moves: moves() }; },
    get reading() { return R && { free: R.free, word: word(), i: R.i, letter: due(), at: R.at, from: R.from, ready: R.ready, pressed: R.pressed && { ...R.pressed }, over: R.over }; },
    mine, to, isMine: (from, letter) => own.has(key(from, letter)),
    may(o) { may = o === null ? { arrows: false, centre: null } : { ...may, ...o }; },
    take, lay, drop, put, clear, text, load, walk, end: finish, rest() { R = null; wrong = null; }, feel
  };
}
