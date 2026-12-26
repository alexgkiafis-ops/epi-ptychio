/* What the hands and the feet do to an automaton on the ground (floor.js): which arrows lie there, which end is held, how far a word is walked.
   No picture, and no opinion about what is right. test/floor.test.js plays it in Node.

     createHands(machine, { plan, yours, on, opens }) → { moves, start, finals, held, over, reading, missing, machine, … }   with every call that
        floor.js promises for building and for walking: take lay drop put clear text load walk end rest, and
        feel(x, z, dt)   where the player is now, every frame, and the seconds since the last one. Everything he does by walking comes out of this.
                     Without dt there is no patience: a plate that does not count is told at once, and not after PAUSE
        walk(null, { from, prefix })   continue the word already walked from the circle it reached. A guided step must land before end().
        may({ arrows, centre, to })
        takes(id)    may what he holds be laid here now, or a ring?
     on: what floor.js tells, and changed(): something lies elsewhere now
     lead(arrow, from)   somebody who can take the player along an arrow (floor.js). Then walking a word is: he steps off the disc where an arrow
                     begins, or onto any part of it, shaft or point ('foot'), or on its plate ('plate'), and is taken to its end. Whoever takes him says
                     tread(arrow) when he is on the plate, arrive(arrow) when he is on the disc, or lost(arrow) if he never got there. Meanwhile his feet
                     read nothing: reading.led is the arrow.
                     An arrow with another letter than the word wants does not take him: wrong, kind 'letter', once until he is back on a disc. One that
                     begins at another disc than the word is at: kind 'away', if he stays on it for PAUSE.
                     Without lead he walks every step himself, plate and disc, as the tests do
     opens(arrow)    does it take him now? If not, it is shut: refused(arrow), nothing is read and he stays where the word is. lead(arrow, 'back') sets him back there
     ready           may he let go of the arrow he holds? Not in the first moment, and not where he has just taken it: whoever presses twice has decided nothing
     machine.down    discs that are not there yet, only their places. Nobody stands on one, but for whoever has an arrow in his hand: he may lay it there, the
                     disc comes up under it, and lay says so: { from, letter, to, fresh: true }. hands.there(id)
                                     An arrow that lies across such a place has closed it: open(id)
     raise(id) → was it down?     sink(id) → [[from, letter]…] the arrows that led to it and are missing again, or null: it was not up
     wire(list)      [[from, letter, to]…] arrows that are the machine's own lie like this from now on. to null: it is gone */

/* Degrees round the rim from where an arrow begins: within TIGHT he stands on it, within WIDE he went towards it, and it is the one the word wants. */
const TIGHT = 17, WIDE = 45;

/* How far from a plate a foot may pass and still have meant it. EDGE: beside the right one. NEAR: when he then arrives on the right disc. */
const EDGE = .3, NEAR = 1.1;
/* Seconds on a plate that does not count before he is told: whoever only crosses it on his way has not chosen it. */
const PAUSE = .7;
/* An arrow he has just taken may be laid when he has gone so many metres with it, or after so many seconds. */
const GONE = .5, SETTLED = .5;

export function createHands(machine, { plan, yours = {}, on = {}, lead = null, opens = null } = {}) {
  const key = (from, letter) => `${from} ${letter}`, ids = machine.states.map(q => q.id), alphabet = [...machine.alphabet], tell = (name, ...a) => { if (name === 'changed') plan.stands?.(ids.filter(there)); on[name]?.(...a); };
  const mine = (machine.miss ?? []).map(([from, letter]) => [from, letter]), own = new Set(mine.map(k => key(...k)));
  const hid = new Set(machine.down ?? []), there = id => !hid.has(id), open = id => there(id) || !plan.crossed?.(id, moves());
  const laid = new Map(machine.moves.filter(([p, l]) => !own.has(key(p, l))).map(([p, l, q]) => [key(p, l), q]));
  let start = yours.start ? null : machine.start ?? null, finals = new Set(yours.finals ? [] : machine.finals ?? []);
  let lately = null, spent = 0;   /* the plate that does not count under his feet, and for how long */
  let busy = null, leaving = false, refused = null, shut = null;   /* the arrow that takes him · he has just stepped off the disc · the arrow that would not take him · the one that did not open */
  let held = null, since = 0, from0 = null, over = null, may = { arrows: true, centre: null }, R = null, wrong = null;   /* wrong: what he was told already, until he leaves it */

  const to = (from, letter) => laid.get(key(from, letter)) ?? null;
  const takes = id => ids.includes(id) && open(id) && (!may.to || may.to.includes(id));
  const moves = () => ids.flatMap(p => alphabet.filter(l => laid.has(key(p, l))).map(l => [p, l, to(p, l)]));

  /* ---------- Building ---------- */
  function grasp(from, letter) {
    if (held || !own.has(key(from, letter)) || !there(from)) return false;
    const was = to(from, letter);
    laid.delete(key(from, letter)); held = { from, letter }; since = 0; from0 = null;
    tell('changed'); tell('take', { from, letter, lifted: was !== null, was });
    return true;
  }
  function lay(id = over) {
    if (!held || !takes(id)) return false;
    const { from, letter } = held, fresh = hid.delete(id);
    laid.set(key(from, letter), id); held = null;
    tell('changed'); tell('lay', { from, letter, to: id, ...fresh && { fresh } });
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
    if (held || !ids.includes(id) || !there(id) || !yours[what === 'start' ? 'start' : 'finals']) return false;
    if (what === 'start') { start = start === id ? null : id; tell('changed'); tell('start', start); }
    else { const yes = !finals.has(id); yes ? finals.add(id) : finals.delete(id); tell('changed'); tell('final', id, yes); }
    return true;
  }
  /** The disc comes up. */
  function raise(id) { if (!hid.delete(id)) return false; tell('changed'); return true; }
  /** It goes down again, and every arrow that touches it is gone with it. */
  function sink(id) {
    if (!ids.includes(id) || !there(id)) return null;
    const now = moves(), off = now.filter(([p, , q]) => q === id && p !== id).map(([p, l]) => [p, l]);
    for (const [p, l, q] of now) if (p === id || q === id) laid.delete(key(p, l));
    if (held?.from === id) held = null;
    hid.add(id); finals.delete(id); if (start === id) start = null;
    if (over === id && !held) over = null;
    tell('changed');
    return off;
  }
  function wire(list) { for (const [p, l, q] of list) q ? laid.set(key(p, l), q) : laid.delete(key(p, l)); tell('changed'); }
  function clear() {
    held = null;
    for (const k of own) laid.delete(k);
    for (const id of machine.down ?? []) hid.add(id);
    if (yours.start) start = null;
    if (yours.finals) finals.clear();
    tell('changed');
  }
  const text = () => JSON.stringify({ ...machine.down && { up: machine.down.filter(there) }, moves: mine.filter(k => laid.has(key(...k))).map(([p, l]) => [p, l, to(p, l)]), ...yours.start && { start }, ...yours.finals && { finals: ids.filter(q => finals.has(q)) } });
  function load(words) {
    let t = null;
    try { t = JSON.parse(words); } catch { /* a text that was cut off is no text */ }
    clear();
    for (const id of Array.isArray(t?.up) ? t.up : []) hid.delete(id);
    for (const m of Array.isArray(t?.moves) ? t.moves : []) if (Array.isArray(m) && own.has(key(m[0], m[1])) && ids.includes(m[2]) && there(m[0]) && there(m[2])) laid.set(key(m[0], m[1]), m[2]);
    if (yours.start && ids.includes(t?.start) && there(t.start)) start = t.start;
    if (yours.finals && Array.isArray(t?.finals)) for (const q of t.finals) if (ids.includes(q) && there(q)) finals.add(q);
    tell('changed');
  }

  /* ---------- Walking a word ---------- */
  const due = () => R && !R.free ? R.letters[R.i] ?? null : null;
  /* A free walk may resume with the letters already walked, on the circle they reached. */
  function walk(word, { from = start, once = false, prefix = '' } = {}) {
    wrong = lately = busy = refused = null; leaving = false;
    R = { once, free: word === null || word === undefined, letters: [...word ?? prefix], i: prefix.length, at: from ?? ids[0], from: from ?? ids[0], ready: !!prefix, pressed: null, over: false, near: Infinity };
  }
  const word = () => R.letters.join('');
  function finish() {
    if (busy || !R?.ready || R.pressed || R.over) return null;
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

  /** He is taken along it from here on, unless it is shut. */
  function take(arrow, from) {
    if (closed(arrow)) return;
    busy = arrow; leaving = false; wrong = null;
    if (from === 'plate') { R.pressed = arrow; R.over = false; tell('press', arrow); }
    lead(arrow, from);
  }
  function closed(arrow) {
    if (!opens || opens(arrow)) return false;
    if (shut !== `${arrow.from} ${arrow.letter}`) { shut = `${arrow.from} ${arrow.letter}`; leaving = false; tell('refused', arrow); if (lead) { busy = arrow; lead(arrow, 'back'); } }
    return true;
  }
  const tread = arrow => { if (busy !== arrow || !R || R.pressed) return; R.pressed = arrow; R.over = false; tell('press', arrow); };
  const arrive = arrow => { if (busy !== arrow) return; busy = null; if (!R) return; over = arrow.to; if (!R.pressed) { R.pressed = arrow; tell('press', arrow); } stepped(arrow); };
  const lost = arrow => { if (busy !== arrow) return; busy = null; if (R?.pressed) { R.pressed = null; tell('back', arrow); } };

  function feel(x, z, dt = Infinity) {
    const was = over;
    over = plan.disc(x, z); if (over && !(held ? open(over) : there(over))) over = null;
    if (held) { since += dt; from0 ??= { x, z }; if (Math.hypot(x - from0.x, z - from0.z) > GONE) since = Infinity; }
    if (!R || busy) return;
    if (!R.ready) {
      if (over !== R.at) return;
      R.ready = true; wrong = `disc ${over}`; tell('ready', over);
      if (R && !R.free && !R.letters.length) finish();
      return;
    }
    if (over) shut = null;
    if (R.over && (!R.free || R.once)) return;
    const want = due(), goal = R.free ? null : to(R.at, want);
    if (lead && !R.pressed) {
      /* He steps off the disc where an arrow begins: it takes him, if it is one the word may take. */
      if (over) { leaving = false; refused = null; } else if (was === R.at) leaving = true;
      const f = leaving ? plan.foot(R.at, x, z, moves()) : [];
      if (leaving && !f.length) { const q = plan.state(R.at), p = plan.page(x, z); if (Math.hypot(p.x - q.x, p.y - q.y) > plan.r * 1.2) leaving = false; }   /* gone past every beginning */
      const mine = f.find(a => R.free ? a.letters.length === 1 : a.letters.includes(want)) ?? null, first = f[0];
      if (mine && (mine === first || !R.free) && mine.off < (R.free ? TIGHT : WIDE) && !(first !== mine && first.off < TIGHT / 2)) return take({ from: mine.from, letter: R.free ? mine.letters[0] : want, to: mine.to }, 'foot');
      if (first && !R.free && !first.letters.includes(want) && first.off < TIGHT && refused !== `${first.from}>${first.to}`) {
        refused = `${first.from}>${first.to}`;
        return tell('wrong', { kind: 'letter', got: first.letters[0], arrow: { from: first.from, letter: first.letters[0], to: first.to }, at: R.at, want });
      }
      /* Or he comes onto it from the side, anywhere along it: the whole arrow is the arrow, not only its plate. */
      const under = over ? null : plan.on(x, z, moves()).find(a => a.off < 0) ?? null, plated = plan.tread(x, z, moves()).some(p => p.off < -.05);
      if (under?.from === R.at && !plated && (R.free ? under.letters.length === 1 : under.letters.includes(want))) return take({ from: under.from, letter: R.free ? under.letters[0] : want, to: under.to }, 'foot');
      if (under && !R.free && !plated) {
        const here = `${under.from}>${under.to}`, letter = under.letters[0], arrow = { from: under.from, letter, to: under.to };
        spent = here === lately ? spent + dt : dt; lately = here;
        if (spent < PAUSE || refused === here) return;
        if (under.from === R.at) { refused = here; return tell('wrong', { kind: 'letter', got: letter, arrow, at: R.at, want }); }
        return no(`rail ${here}`, { kind: 'away', arrow });
      }
    }
    if (!R.pressed) {
      const plates = plan.tread(x, z, moves()), good = plates.find(p => p.from === R.at && (R.free || p.letter === want));
      if (good && good.off < (lead ? -.05 : EDGE)) {   /* whoever is taken from there has to stand on it */
        const { off, ...arrow } = good;
        if (lead) return take(arrow, 'plate');
        if (closed(arrow)) return;
        R.pressed = arrow; R.over = false; wrong = null; tell('press', arrow);
        return;
      }
      if (good && !R.free) R.near = Math.min(R.near, good.off);
      const other = plates[0];
      if (other && other.off < -.06) {   /* well on it, not only brushing past */
        const { off, ...arrow } = other, here = `${other.from} ${other.letter}`;
        spent = here === lately ? spent + dt : dt; lately = here;
        if (spent < PAUSE || refused === `${other.from}>${other.to}`) return;
        return no(`plate ${other.from} ${other.letter}`, other.from === R.at ? { kind: 'letter', got: other.letter, arrow } : { kind: 'away', arrow });
      }
    }
    lately = null;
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
    get held() { return held && { ...held }; }, get ready() { return !!held && since >= SETTLED; }, get over() { return over; }, get allowed() { return may; },
    get missing() { return mine.filter(k => !laid.has(key(...k)) && there(k[0])); },   /* the one in his beak too */
    get down() { return ids.filter(id => !there(id)); }, there, open, takes, raise, sink, wire,
    get machine() { return { alphabet: [...alphabet], states: ids.filter(there), start, finals: ids.filter(q => finals.has(q)), moves: moves() }; },
    get reading() { return R && { free: R.free, word: word(), i: R.i, letter: due(), at: R.at, from: R.from, ready: R.ready, pressed: R.pressed && { ...R.pressed }, over: R.over, led: busy && { ...busy } }; },
    mine, to, isMine: (from, letter) => own.has(key(from, letter)) && there(from),
    may(o) { may = o === null ? { arrows: false, centre: null } : { ...may, ...o }; },
    take: grasp, lay, drop, put, clear, text, load, walk, end: finish, rest() { R = null; wrong = busy = refused = null; leaving = false; }, feel, tread, arrive, lost
  };
}
