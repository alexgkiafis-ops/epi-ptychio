/* What the feet do on a stack machine on the ground (stacker.js): how far a word is walked, what is on the stack, which arrow can be taken. No picture, and no
   opinion about what is right. test/land-mountain.test.js plays it in Node.

     arrows(moves) → [{ i, from, to, read, out, in }]     '' is ε, null is a cell that is not written yet
     cellplan(plan, moves, size) → { rails(), at(i) → { x, y }, tread(x, z) → [{ i, off }] nearest first }   the wide plates with three cells, on the page of plan.js
     createStackHands(machine, { plan, tread, on }) → every call that stacker.js promises for walking and for writing cells, and feel(x, z) in every frame
       on: what stacker.js tells, and stack({ out, in }, undone) when the pile changes, changed() when a cell does */
import { along } from '../../../ui/drawing.js';

const EDGE = .3, NEAR = 1.1;   /* as in hands.js */
export const CELLS = ['read', 'out', 'in'];
export const key = i => `k${i}`;
export const arrows = moves => moves.map(([from, read, out, to, put], i) => ({ i, from, to, read, out, in: put }));

export function cellplan(plan, moves, { w, h, gap = .08 }) {
  /** A wide plate on a short arrow: off the disc it comes from, and rather over the back of the point. */
  const clear = (r, mid) => { const p = along(r.pts, r.length / 2), half = Math.min(w / 2 / Math.max(.01, Math.abs(p.dx)), h / 2 / Math.max(.01, Math.abs(p.dy))) + .05, far = Math.hypot(mid.x - r.pts[0][0], mid.y - r.pts[0][1]); return far < half ? along(r.pts, half) : mid; };
  const list = arrows(moves), rails = plan.rails(list.map(a => [a.from, key(a.i), a.to])), at = new Map();
  /* Several plates of one arrow stand one over the other: the first of them where a single one lies, the others away from the disc. */
  for (const r of rails) {
    const all = Object.values(r.plates), mid = all.reduce((o, p) => ({ x: o.x + p.x / all.length, y: o.y + p.y / all.length }), { x: 0, y: 0 }), q = plan.state(r.from), { x, y } = r.loop ? mid : clear(r, mid), down = r.loop ? Math.sign(y - q.y) || -1 : 0;
    r.letters.forEach((l, j) => { const p = r.plates[l] = { x, y: y + (down ? down * j : j - (r.letters.length - 1) / 2) * (h + gap) }; at.set(+l.slice(1), p); });
  }
  return {
    rails, at: i => at.get(i) ?? null,
    tread(x, z) {
      const p = plan.page(x, z), out = [];
      for (const [i, c] of at) { const dx = Math.abs(p.x - c.x) - w / 2, dy = Math.abs(p.y - c.y) - h / 2; out.push({ i, off: dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy) }); }
      return out.sort((a, b) => a.off - b.off);
    }
  };
}

export function createStackHands(machine, { plan, tread, on = {} }) {
  const ids = machine.states.map(q => q.id), finals = new Set(machine.finals), moves = machine.moves.map(m => [...m]), tell = (name, ...a) => on[name]?.(...a);
  const own = new Map(machine.moves.flatMap(([, u, b, , c], i) => { const k = [u, b, c].flatMap((v, j) => v === null || v === undefined ? [j] : []); return k.length ? [[i, k]] : []; }));
  const arrow = i => arrows(moves)[i], find = a => typeof a === 'number' ? a : Array.isArray(a) ? moves.findIndex(([p, u]) => p === a[0] && (u ?? '') === (a[1] === 'ε' ? '' : a[1])) : a?.i ?? -1;
  let R = null, over = null, wrong = null, may = { write: false }, pen = null;

  /* ---------- The word and the stack ---------- */
  const due = () => R?.letters[R.i] ?? null, topOf = () => R?.stack.at(-1) ?? null, whole = a => [a.read, a.out, a.in].every(v => v !== null && v !== undefined);
  const fits = a => whole(a) && a.from === R.at && (a.read === '' || a.read === due()), can = a => fits(a) && (a.out === '' || a.out === topOf());
  const open = () => R?.ready && !R.pressed && !R.over ? arrows(moves).filter(can) : [];
  const left = () => R.letters.slice(R.i).join('');
  function walk(word, { from = machine.start, stack = [] } = {}) { wrong = null; pen = null; R = { word: word ?? '', letters: [...word ?? ''], i: 0, at: from, ready: false, pressed: null, over: false, stack: [...stack], near: Infinity }; tell('laid', [...R.stack]); }
  function finish() {
    if (!R?.ready || R.pressed || R.over) return null;
    R.over = true;
    const final = finals.has(R.at), empty = !R.stack.length, e = { word: R.word, left: left(), at: R.at, stack: [...R.stack], final, empty, yes: final && empty && !left() };
    tell('end', e);
    return e;
  }
  /** All letters are read: it is over, unless an arrow with ε leads on and there is still something to do. */
  function settle() {
    if (R && !R.over && R.i >= R.letters.length && (finals.has(R.at) && !R.stack.length || !open().length)) finish();
    else if (R && !R.over && !open().length && !arrows(moves).some(a => a.from === R.at && (a.read === due() || a.read === '' || !whole(a)))) tell('stuck', { at: R.at, want: due(), left: left(), stack: [...R.stack], arrow: null });
  }
  const shift = (a, undone) => { const [off, put] = undone ? [a.in, a.out] : [a.out, a.in]; if (off) R.stack.pop(); if (put) R.stack.push(put); tell('stack', { out: off, in: put }, undone); };
  function pressed(a) { R.pressed = a; wrong = null; shift(a, false); tell('press', a); }
  function stepped(a) {
    R.at = a.to; R.pressed = null; R.near = Infinity; wrong = `disc ${a.to}`; if (a.read) R.i++;
    tell('step', { ...a, n: R.i, left: left(), word: R.word, stack: [...R.stack] });
    settle();
  }
  function no(name, e) { if (wrong === name) return false; wrong = name; tell('wrong', { ...e, at: R.at, want: due() }); return true; }

  function feel(x, z) {
    const was = over;
    over = plan.disc(x, z);
    if (!R) return;
    if (!R.ready) { if (over !== R.at) return; R.ready = true; wrong = `disc ${over}`; tell('ready', over); settle(); return; }
    if (R.over) return;
    if (!R.pressed) {
      const under = tread(x, z).map(p => ({ ...arrow(p.i), off: p.off })), good = under.find(can), clean = ({ off, ...a }) => a;
      if (good && good.off < EDGE) return pressed(clean(good));
      if (good) R.near = Math.min(R.near, good.off);
      const other = under[0];
      if (other && other.off < -.06) {
        const a = clean(other), name = `plate ${a.i}`;
        if (fits(other)) { if (no(name, { kind: 'stack', arrow: a, top: topOf() }) && !open().length) tell('stuck', { at: R.at, want: due(), left: left(), stack: [...R.stack], arrow: a }); return; }
        return void no(name, whole(a) ? { kind: other.from === R.at ? 'letter' : 'away', arrow: a } : { kind: 'unwritten', arrow: a });
      }
    }
    if (!over) { if (wrong?.startsWith('disc') || tread(x, z)[0]?.off > EDGE) wrong = null; return; }
    if (R.pressed) {
      const a = R.pressed;
      /* A loop leads back to where it began, so only the far end of the way counts: he has to have left the disc. */
      if (over === a.to) return stepped(a);
      R.pressed = null; R.near = Infinity; shift(a, true);
      if (over === R.at) { wrong = `disc ${over}`; return tell('back', a); }
      return void no(`disc ${over}`, { kind: 'disc', arrow: a, to: over });
    }
    if (over === R.at) { if (was !== over) { R.near = Infinity; wrong = `disc ${over}`; } return; }
    const meant = R.near < NEAR && open().find(a => a.to === over);
    if (meant) { pressed(meant); return stepped(meant); }
    if (wrong !== `disc ${over}`) no(`disc ${over}`, { kind: 'disc', arrow: open()[0] ?? null, to: over });
  }

  /* ---------- Writing the cells ---------- */
  const signs = j => j ? [...machine.stack, 'ε'] : [...machine.alphabet, 'ε'];
  const cells = i => { const a = arrow(i); return a && [a.read, a.out, a.in]; };
  function put(i, j, sign) { if (!own.get(i)?.includes(j)) return false; moves[i][[1, 2, 4][j]] = sign === 'ε' ? '' : sign; R = null; tell('changed'); return true; }
  function write(i) { if (i === null) { pen = null; tell('changed'); return true; } if (!own.has(i)) return false; pen = { i, j: own.get(i)[0] }; R = null; tell('changed'); return true; }
  function choose(sign) {
    if (!pen || !signs(pen.j).includes(sign)) return false;
    const { i, j } = pen, next = own.get(i)[own.get(i).indexOf(j) + 1];
    pen = next === undefined ? null : { i, j: next };
    put(i, j, sign); tell('cell', { i, cell: j, sign });
    if (!pen) tell('write', { i, cells: cells(i) });
    return true;
  }
  function clear() { pen = null; R = null; for (const [i, k] of own) for (const j of k) moves[i][[1, 2, 4][j]] = null; tell('changed'); }
  const text = () => JSON.stringify([...own].map(([i, k]) => [i, k.map(j => cells(i)[j])]));
  function load(words) {
    let t = null;
    try { t = JSON.parse(words); } catch { /* a text that was cut off is no text */ }
    clear();
    for (const e of Array.isArray(t) ? t : []) if (Array.isArray(e) && own.has(e[0]) && Array.isArray(e[1])) own.get(e[0]).forEach((j, n) => { const s = e[1][n]; if (typeof s === 'string' && signs(j).includes(s || 'ε')) put(e[0], j, s); });
    tell('changed');
  }

  return {
    arrow, find, open, cells, own: i => own.has(i), signs, feel, walk, end: finish, rest() { R = null; wrong = null; tell('laid', []); },
    write, choose, put, clear, text, load, get pen() { return pen && { ...pen }; }, get over() { return over; }, may(o) { may = o ? { ...may, ...o } : { write: false }; }, get allowed() { return may; },
    get arrows() { return arrows(moves); },
    get machine() { return { alphabet: [...machine.alphabet], stack: [...machine.stack], states: [...ids], start: machine.start, finals: [...finals], moves: moves.map(m => [...m]) }; },
    get reading() { return R && { word: R.word, i: R.i, letter: due(), left: left(), at: R.at, ready: R.ready, pressed: R.pressed && { ...R.pressed }, over: R.over, stack: [...R.stack], open: open() }; }
  };
}
