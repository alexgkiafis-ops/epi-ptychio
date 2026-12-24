/* What happens on a tape on the ground (strip.js): the configuration of the machine, the feet and the E of the player who is its head, the plates in the lines
   that are missing. No picture, and no opinion about what is right. test/land-plateau.test.js plays it in Node.

     createTape(machine, { loose, on, plain, cells }) → every word that strip.js promises for the tape, by foot and the plates, and
        feel(i | null)   the square he stands on now, null: beside the tape. deep: how far he is in it, 0 at its edge, 1 in its middle. Every frame
        begin(word, { foot })   a new word, the head on the ⊔ beside ▷          advance() → one step of the machine, as strip.step() gives it
     rows(machine, loose) → [{ key, line: [q, a], p, b, loose, only }]   the lines of the board, in the order of machine.moves; a loose one stands where its state is
     say(names, line) → 'δ(Γύρνα, a) = (Γύρνα, ←)'       config(names, c) → '(Γύρνα, ▷⊔̲ab)' */
import { begin, show, step } from '../../../theory/turing.js';

export const ARROWS = ['→', '←'], BLANK = '⊔', EDGE = '▷', KEEP = 60;
export const key = ([q, a]) => `${q} ${a}`;
const same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
export const named = (names, q) => names?.[q] ?? (q === 'yes' ? 'ΝΑΙ' : q === 'no' ? 'ΟΧΙ' : q);
export const say = (names, [q, a, p, b]) => `δ(${named(names, q)}, ${a}) = (${named(names, p)}, ${b})`;
export const config = (names, c) => show({ ...c, state: named(names, c.state) });
/** 'yes', 'no' or null for a state in which the machine halts. */
export const verdict = (machine, q) => !machine.halts.includes(q) ? null : /^(no|n|ΟΧΙ|όχι)$/i.test(q) ? 'no' : 'yes';

export function rows(machine, loose = null) {
  const out = machine.moves.filter(([, a]) => a !== EDGE).map(([q, a, p, b]) => ({ key: key([q, a]), line: [q, a], p, b, loose: false }));
  for (const line of loose?.lines ?? []) {
    const have = out.find(r => same(r.line, line)), to = loose.plates.map(p => p[0]), only = to.every(p => p === to[0]) ? to[0] : null, r = { key: key(line), line: [...line], p: only, b: null, loose: true, only };
    if (have) Object.assign(have, r);
    else { let i = out.length; for (let j = 0; j < out.length; j++) if (out[j].line[0] === line[0]) i = j + 1; out.splice(i, 0, r); }
  }
  return out;
}

export function createTape(machine, { loose = null, on = {}, plain = false, word: first = '' } = {}) {
  const tell = (name, e) => { on[name]?.(e); }, slots = loose?.lines ?? [], plates = loose?.plates ?? [], halts = machine?.halts ?? [];
  const lies = new Map(slots.filter(() => Number.isInteger(loose?.lies)).map(l => [key(l), loose.lies]));
  let held = null, swapped = false, may = { plates: false, swap: false };
  const other = q => swapped ? q === 'yes' ? 'no' : q === 'no' ? 'yes' : q : q;

  /** The machine as it is now. On ▷ it always goes right. */
  function now() {
    const own = new Set(slots.map(key)), moves = [];
    for (const r of rows(machine, loose)) {
      if (!own.has(r.key)) { moves.push([...r.line, other(r.p), r.b]); continue; }
      const i = lies.get(r.key);
      if (i !== undefined) moves.push([...r.line, other(plates[i][0]), plates[i][1]]);
    }
    const all = [...new Set([...machine.states, ...halts, ...swapped ? ['yes', 'no'] : []])], stops = [...new Set([...halts, ...swapped && halts.some(h => h === 'yes' || h === 'no') ? ['yes', 'no'] : []])];
    for (const q of all) if (!stops.includes(q)) { const e = machine.moves.find(m => m[0] === q && m[1] === EDGE); moves.push(e ?? [q, EDGE, q, '→']); }
    return { symbols: machine.symbols ?? [], states: all, start: machine.start, halts: stops, moves };
  }
  let m = machine && now();
  const changed = () => { if (machine) m = now(); tell('changed'); };

  /* ---------- The tape ---------- */
  let word = first, c = machine ? begin(m, word) : { state: '', tape: plain ? word : EDGE + BLANK + word, head: plain ? 0 : 1 }, steps = 0, trace = [], foot = null, gapped = false, over = false;
  const signs = () => [...c.tape], sign = i => i === undefined ? null : signs()[i] ?? BLANK;
  const lineOf = () => machine && !halts.includes(c.state) && !m.halts.includes(c.state) ? m.moves.find(([q, a]) => q === c.state && a === sign(c.head)) ?? null : null;
  const halted = () => !!m?.halts.includes(c.state);
  const note = () => { if (machine) { trace.push(config(machine.names, c)); if (trace.length > KEEP) trace.splice(1, trace.length - KEEP); } };
  function start(w = word, { by = null } = {}) {
    word = w; steps = 0; trace = []; gapped = false; over = false; foot = by;
    c = machine ? begin(m, word) : { state: '', tape: plain ? word : EDGE + BLANK + word, head: plain ? 0 : 1 };
    note();
  }
  start();
  /** What comes now: the line, and what it asks of whoever is the head. */
  function due() {
    const l = lineOf();
    if (!l) return null;
    const way = ARROWS.includes(l[3]) ? l[3] : null;
    return { line: [l[0], l[1]], way, sign: way ? null : l[3], same: !way && l[3] === l[1], state: l[2], edge: l[1] === EDGE };
  }
  function gap() { if (halted() || lineOf() || !machine) return false; if (!gapped) { gapped = true; tell('gap', { line: [c.state, sign(c.head)] }); } return true; }
  function advance() {
    const l = lineOf(), was = c;
    if (!l) { gap(); return null; }
    const read = sign(was.head);
    c = step(m, was); steps++; gapped = false; note();
    const way = ARROWS.includes(l[3]) ? l[3] : null, e = { line: [l[0], l[1]], way, sign: way ? null : l[3], from: was.head, to: c.head, was: read, state: c.state, steps, halted: halted() };
    if (way) tell('move', { from: e.from, to: e.to, way, line: e.line, state: c.state }); else tell('write', { at: c.head, sign: l[3], was: read, line: e.line, state: c.state });
    if (e.halted) { over = true; const v = verdict(m, c.state); tell('halt', { state: c.state, yes: v === 'yes' ? true : v === 'no' ? false : null, steps, word }); }
    tell('changed');
    return e;
  }

  /* ---------- By foot ---------- */
  /* foot: null, or { ready, off: he is on a wrong square, or beside the tape, since he left the head, told: the kind he was told already, at: where he was a frame ago } */
  const HOME = plain ? 0 : 1;
  function wrong(kind) { if (foot.told) return; foot.told = kind; const d = due(); tell('wrong', { kind, line: d?.line ?? null, want: d ? d.way ?? d.sign : null }); }
  function tread(i, deep) {
    if (i === c.head) { foot.told = null; foot.at = i; return; }
    const d = due(), way = i === c.head + 1 ? '→' : i === c.head - 1 ? '←' : null;
    if (!way) return;
    if (d?.way === way) { foot.told = null; foot.at = i; advance(); if (!halted()) gap(); return; }
    if (deep < .55 || !d) return;   /* he only brushes it, or there is nothing he could do */
    if (sign(c.head) === EDGE) wrong('edge'); else wrong(d.way ? 'way' : 'write');
  }
  function feel(i, deep = 1) {
    if (!foot || i === null || i === undefined || over) return;
    if (!foot.ready) { if (i !== HOME) return; foot.ready = true; foot.at = i; tell('ready'); tell('changed'); gap(); return; }
    /* Who runs is on every square between, even when the picture is slow. */
    const from = foot.at ?? i;
    if (Math.abs(i - from) > 1 && from === c.head) { const s = Math.sign(i - from); for (let j = from + s; j !== i && c.head === j - s; j += s) tread(j, 1); }
    if (!over) tread(i, deep);
  }
  function act() {
    if (!foot?.ready || over) return false;
    const d = due();
    if (!d) { gap(); return false; }
    if (d.way) { wrong(d.edge ? 'edge' : 'move'); return false; }
    foot.told = null; foot.at = c.head; advance(); if (!halted()) gap();
    return true;
  }

  /* ---------- Plates ---------- */
  const at = line => slots.find(l => same(l, line)) ?? null, one = line => line ? at(line) : slots.find(l => !lies.has(key(l))) ?? slots[0] ?? null;
  const plate = {
    take(i) { if (held !== null || !plates[i]) return false; held = i; changed(); tell('take', { plate: i }); return true; },
    lay(line = null) {
      const l = one(line);
      if (held === null || !l) return false;
      lies.set(key(l), held); const i = held; held = null; gapped = false; changed(); tell('lay', { plate: i, line: l });
      return true;
    },
    lift(line = null) {
      const l = line ? at(line) : slots.find(l => lies.has(key(l)));
      if (held !== null || !l || !lies.has(key(l))) return false;
      held = lies.get(key(l)); lies.delete(key(l)); changed(); tell('lift', { plate: held, line: l });
      return true;
    },
    drop() { if (held === null) return false; held = null; changed(); tell('drop'); return true; },
    swap(yes = !swapped) { yes = !!yes; if (yes === swapped) return false; swapped = yes; changed(); tell('swap', swapped); return true; }
  };
  const me = {
    get machine() { return m; }, get word() { return word; }, get c() { return c; }, get signs() { return signs(); }, sign, get steps() { return steps; }, get trace() { return trace; }, get halted() { return halted(); },
    get gap() { return !!machine && !halted() && !lineOf(); }, get due() { return due(); }, get foot() { return foot && { ready: !!foot.ready, told: foot.told ?? null, over }; }, get over() { return over; },
    start: (w, by) => start(w, { by }), advance, act, feel,
    walk(w = word) { start(w, { by: { ready: false, told: null, at: null } }); tell('changed'); },
    rest() { foot = null; tell('changed'); },
    /** A person writes on it: the machine does not notice. */
    write(i, s) { const t = signs(); while (t.length <= i) t.push(plain ? ' ' : BLANK); t[i] = s; c = { ...c, tape: t.join('') }; tell('changed'); },
    /** What the table can answer: 'yes', 'no', in this order. */
    get answers() { if (!machine) return []; const got = new Set(m.moves.map(l => verdict(m, l[2])).filter(Boolean)); return ['yes', 'no'].filter(v => got.has(v)); },
    ...plate, get held() { return held; }, lies: line => lies.get(key(line)) ?? null, get laid() { const l = slots.find(l => lies.has(key(l))); return l ? lies.get(key(l)) : null; }, get swapped() { return swapped; },
    get allowed() { return may; }, may(o) { may = { ...may, ...o }; },
    text: () => JSON.stringify({ lies: slots.map(l => lies.get(key(l)) ?? null), ...swapped && { swapped } }),
    load(text) {
      let t = null;
      try { t = JSON.parse(text); } catch { /* a text that was cut off is no text */ }
      held = null; lies.clear();
      const list = Array.isArray(t?.lies) ? t.lies : null;
      slots.forEach((l, i) => { const p = list ? list[i] : loose.lies; if (Number.isInteger(p) && plates[p]) lies.set(key(l), p); });
      swapped = t?.swapped === true; changed();
    }
  };
  return me;
}
