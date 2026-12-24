/* What happens to an automaton with several lanterns (many.js), without a picture: arrows that are turned round, discs that are taken away, and a word that is
   walked by one while the others go by themselves. test/land-plain.test.js plays it in Node.

     createCrowd(machine, { plan, yours, on }) → { turn put away clear text load walk rest feel may, moves machine reading start finals lights }  as many.js promises
     closure(moves, ids)            these, and where one comes from them by arrows without a letter (ε)
     read(moves, ids, letter)       → { lights, went: [[from, letter, to]…], out: [ids] }   one letter for all lanterns. out: they had no arrow for it
     trace(machine, word)           → [ids], one way that ends on a double ring, disc after disc, ε arrows too. null: there is none */
const EDGE = .3, NEAR = 1.1, WELL = -.06, E = 'ε', empty = l => l === E || l === '';

export function closure(moves, ids) { const all = new Set(ids); for (const p of all) for (const [a, l, b] of moves) if (a === p && empty(l)) all.add(b); return [...all]; }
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
  let turned = new Set(), gone = new Set(), start = machine.start ?? null, finals = new Set(machine.finals ?? []), allowed = { turn: false, centre: null }, over = null, R = null, wrong = null;
  const lies = i => { const [p, l, q] = first[i]; return turned.has(i) ? [q, l, p] : [p, l, q]; }, there = i => !gone.has(first[i][0]) && !gone.has(first[i][2]);
  const all = () => first.map((_, i) => i).filter(there), moves = () => { const seen = new Set(); return all().map(lies).filter(m => { const k = m.join(' '); return !seen.has(k) && seen.add(k); }); };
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
  function put(what, id) {
    if (!ids.includes(id) || gone.has(id) || !yours[what === 'start' ? 'start' : 'finals']) return false;
    if (what === 'start') { start = start === id ? null : id; tell('changed'); tell('start', start); }
    else { const yes = !finals.has(id); yes ? finals.add(id) : finals.delete(id); tell('changed'); tell('final', id, yes); }
    return true;
  }
  function away(list) { gone = new Set((list ?? []).filter(q => ids.includes(q))); if (gone.has(start)) start = null; tell('changed'); }
  function clear() { turned = new Set(); gone = new Set(); start = machine.start ?? null; finals = new Set(machine.finals ?? []); R = null; tell('changed'); }
  const text = () => JSON.stringify({ turned: [...turned].sort((a, b) => a - b).map(i => first[i]), away: ids.filter(q => gone.has(q)), ...yours.start && { start }, ...yours.finals && { finals: ids.filter(q => finals.has(q)) } });
  function load(words) {
    let t = null;
    try { t = JSON.parse(words); } catch { /* a text that was cut off is no text */ }
    clear();
    if (!t || typeof t !== 'object') return;
    for (const m of Array.isArray(t.turned) ? t.turned : []) { const i = Array.isArray(m) ? first.findIndex(o => o.join(' ') === m.join(' ')) : -1; if (i >= 0 && first[i][0] !== first[i][2]) turned.add(i); }
    if (Array.isArray(t.away)) gone = new Set(t.away.filter(q => ids.includes(q)));
    if (yours.start && (t.start === null || ids.includes(t.start) && !gone.has(t.start))) start = t.start;
    if (yours.finals && Array.isArray(t.finals)) finals = new Set(t.finals.filter(q => ids.includes(q)));
    tell('changed');
  }

  /* ---------- Walking: he is one of the lanterns ---------- */
  const due = () => R?.letters[R.i] ?? null, ways = () => R.at === null ? [] : moves().filter(([p, l]) => p === R.at && l === due());
  function walk(word, { from = start } = {}) { wrong = null; R = { letters: [...word ?? ''], i: 0, at: from, ready: false, pressed: null, over: false, lights: [], near: null, by: Infinity }; }
  function finish() { R.over = true; const by = R.lights.filter(q => finals.has(q)); tell('end', { word: R.letters.join(''), lights: [...R.lights], yes: by.length > 0, by }); }
  /** He has come to a disc and looks at the next letter. */
  function look() {
    if (due() === null) return finish();
    if (ways().length) return;
    const l = due(), M = moves(), alive = R.lights.filter(q => q !== R.at && M.some(m => m[0] === q && m[1] === l)), was = R.at;
    if (!alive.length) {   /* all of them go out at once, and the rest of the word cannot be read */
      const out = [...R.lights]; R.i++; R.at = null; R.lights = [];
      tell('step', { letter: l, i: R.i, left: R.letters.slice(R.i).join(''), at: null, lights: [], born: [], out, from: was });
      if (R) finish();
      return;
    }
    const far = q => { const a = plan.state(q), b = plan.state(was); return Math.hypot(a.x - b.x, a.y - b.y); };
    R.near = alive.sort((a, b) => far(a) - far(b))[0];
    tell('lost', { letter: l, at: was, near: R.near });
  }
  function stepped(arrow) {
    const { lights, went, out } = read(moves(), R.lights, arrow.letter), mine = [arrow.from, arrow.letter, arrow.to].join(' ');
    R.at = arrow.to; R.pressed = null; R.by = Infinity; R.lights = lights; R.i++; wrong = `disc ${arrow.to}`;
    tell('step', { letter: arrow.letter, i: R.i, left: R.letters.slice(R.i).join(''), at: R.at, from: arrow.from, lights: [...lights], born: went.filter(m => m.join(' ') !== mine), out });
    if (R && !R.over) look();
  }
  function no(name, e) { if (wrong === name) return; wrong = name; tell('wrong', { ...e, at: R.at, want: due() }); }
  function feel(x, z) {
    const was = over;
    over = plan.disc(x, z); if (gone.has(over)) over = null;
    if (!R || R.over) return;
    if (!R.ready) {
      if (!over || over !== R.at) return;
      R.ready = true; R.lights = closure(moves(), [R.at]); wrong = `disc ${over}`; tell('ready', over);
      return look();
    }
    if (R.near) {
      if (over === R.near) { R.at = over; R.near = null; wrong = `disc ${over}`; tell('found', over); }
      return;
    }
    if (!R.pressed) {
      const plates = plan.tread(x, z, moves()), good = plates.find(p => p.from === R.at && p.letter === due());
      if (good && good.off < EDGE) { const { off, ...arrow } = good; R.pressed = arrow; wrong = null; tell('press', arrow); return; }
      if (good) { R.by = Math.min(R.by, good.off); R.past = good; }
      const other = plates[0];
      if (other && other.off < WELL) { const { off, ...arrow } = other; return no(`plate ${other.from} ${other.letter} ${other.to}`, other.from === R.at ? { kind: 'letter', got: other.letter, arrow } : { kind: 'away', arrow }); }
    }
    if (!over) { if (wrong?.startsWith('disc') || plan.tread(x, z, moves())[0]?.off > EDGE) wrong = null; return; }
    if (R.pressed) {
      const arrow = R.pressed;
      if (over === arrow.to) return stepped(arrow);
      R.pressed = null; R.by = Infinity;
      if (over === R.at) { wrong = `disc ${over}`; return tell('back', arrow); }
      return no(`disc ${over}`, { kind: 'disc', arrow, to: over });
    }
    if (over === R.at) { if (was !== over) { R.by = Infinity; wrong = `disc ${over}`; } return; }
    /* An arrow without a letter: he is the lantern that has gone along it already. */
    if (closure(moves(), [R.at]).includes(over)) { R.at = over; wrong = `disc ${over}`; return tell('found', over); }
    const meant = ways().find(m => m[2] === over);
    if (meant && R.by < NEAR && R.past?.to === over) { const arrow = { from: meant[0], letter: meant[1], to: over }; tell('press', arrow); return stepped(arrow); }
    no(`disc ${over}`, { kind: 'disc', arrow: ways()[0] ? { from: R.at, letter: due(), to: ways()[0][2] } : null, to: over });
  }

  return {
    ids, first, turn, put, away, clear, text, load, walk, feel, rest() { R = null; wrong = null; }, may(o) { allowed = o === null ? { turn: false, centre: null } : { ...allowed, ...o }; },
    mayTurn: (from, letter, to) => { const i = find(from, letter, to); return i !== undefined && mayTurn(i); },
    /** The arrows as they were given, and how each lies now, or null when it is away. */
    get arrows() { return first.map((m, i) => ({ i, was: m, now: there(i) ? lies(i) : null })); },
    get turned() { return [...turned].map(i => [...first[i]]); }, get gone() { return [...gone]; }, get allowed() { return allowed; }, get over() { return over; },
    get moves() { return moves(); }, get start() { return start; }, get finals() { return ids.filter(q => finals.has(q) && !gone.has(q)); },
    get machine() { return { alphabet: [...alphabet], states: ids.filter(q => !gone.has(q)), start, finals: ids.filter(q => finals.has(q) && !gone.has(q)), moves: moves().map(([p, l, q]) => [p, empty(l) ? '' : l, q]) }; },
    get reading() { return R && { word: R.letters.join(''), i: R.i, letter: R.over ? null : due(), at: R.at, ready: R.ready, pressed: R.pressed && { ...R.pressed }, over: R.over, lights: [...R.lights], near: R.near }; }
  };
}
