/* What the feet do on a stack machine on the ground (stacker.js): how far a word is walked, what is on the stack, which arrow can be taken. And where its lantern is while somebody
   feeds it a word from outside. No picture, and no opinion about what is right. test/land-mountain.test.js and test/stack-feed.test.js play it in Node.

     arrows(moves) → [{ i, from, to, read, out, in }]     '' is ε, null is a cell that is not written yet
     after(machine, word, from) → { word, left, at, stack, final, empty, yes, stuck, path: [ids], way: [i…] }     the machine after this word, as src/theory has it: along the way that
                                  accepts, or else the one that gets furthest. stack: from the bottom up. stuck: no arrow reads the next letter, and left is what stays unread
     cellplan(plan, moves, size) → { rails(), at(i) → { x, y }, tread(x, z) → [{ i, off }] nearest first }   the wide plates with three cells, on the page of plan.js
     createTrail(plan, arrow) → the lantern: it knows which arrows it has come along, and never leaves them
       put(from, way)     it is there at once: where these arrows end that begin at the disc `from`
       go(way, secs, done)   it goes to the end of these, back over every arrow that is not among them and on from there, and is there after secs. In the middle of an arrow it goes on, or turns
                          round if this one is not wanted any more. done: it is there, or has to go somewhere else now
       tick(dt)  hurry()  x  y  on the page     at  the disc it stands on, null on its way     on  the arrow it is on, null when it stands     way  the arrows to where it goes     from  long(i)
     createStackHands(machine, { plan, tread, lead, on }) → every call that stacker.js promises for walking and for writing cells, and feel(x, z, dt) in every frame, dt as in hands.js
       on         what stacker.js tells, and stack(list, undone) and laid(list, over): what is on the stack from now on, after one arrow or at once. over: nobody reads any more (rest). changed():
                  a cell is another now
       lead(arrow, from)   somebody who can take him along an arrow, as in hands.js. Then he steps off the disc where an arrow begins, or onto any part of it, 'foot', or on its plate, 'plate',
                  and whoever takes him says trod(arrow) on the plate, arrive(arrow) on the disc, or lost(arrow). 'back': the arrow is right but it is shut, or the stack has something
                  else on top: he is set back on his disc. Where two arrows lie side by side as one, only a plate says which of them is meant. How near to where an arrow begins he has to
                  step off: SOME degrees beside a straight one, and WIDE if it is the only one that takes him. TIGHT beside a loop, which is broad as it is, and for one that does not count
                  The walk begins on the disc where the word is, or with an arrow that leaves it: an open plate there and then, any other part and any other plate when he stays on it for PAUSE.
                  From then on whatever leaves his disc answers at once. What begins at another disc answers when he goes along it from there, or stays on it for PAUSE
       shut(i)    is this one shut        stop()   nothing is read any more, and nobody is told */
import { accepts, run } from '../../../theory/pushdown.js';
import { along } from '../../../ui/drawing.js';

const EDGE = .3, NEAR = 1.1, TIGHT = 17, WIDE = 45, PAUSE = .7;   /* as in hands.js */
const SOME = 26;   /* degrees: whoever goes straight from one disc to the next passes 20 beside where the arrow begins, and he means it */
const JUST = 1.2;   /* seconds: whoever comes onto a plate so soon after the disc where its arrow begins has not crossed it, he goes along it */
const NONE = { write: false, shut: [] };
export const CELLS = ['read', 'out', 'in'];
export const key = i => `k${i}`;
export const arrows = moves => moves.map(([from, read, out, to, put], i) => ({ i, from, to, read, out, in: put }));

export function after(machine, word, from = machine.start) {
  const M = { ...machine, start: from }, { trace } = run(M, word), end = trace.at(-1) ?? { state: from, left: word, stack: '' }, final = M.finals.includes(end.state);
  return { word, left: end.left, at: end.state, stack: [...end.stack].reverse(), final, empty: !end.stack, yes: accepts(M, word), stuck: !!end.left, path: trace.map(t => t.state), way: trace.slice(1).map(t => t.move) };
}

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

export function createTrail(plan, arrow) {
  const lines = new Map(), line = i => { if (!lines.has(i)) { const { from, to } = arrow(i), pts = plan.path(from, to); lines.set(i, { pts, long: pts.slice(1).reduce((n, p, j) => n + Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1]), 0) }); } return lines.get(i); };
  /* way: the arrows it has come along, of the last one s metres. legs: what lies before it, each along the last arrow of a way, from s metres to so many. */
  let from = null, way = [], s = 0, legs = [], goal = [], speed = 0, then = null;
  const long = w => w.length ? line(w.at(-1)).long : 0, told = () => { const f = then; then = null; f?.(); };
  function land() { legs = []; way = goal; s = long(way); told(); }
  function put(id, to) { from = id; goal = [...to]; land(); }
  function go(to, secs, done) {
    told();
    let same = 0; while (same < way.length && same < to.length && way[same] === to[same]) same++;
    legs = same < way.length ? way.slice(same).map((_, i) => way.slice(0, way.length - i)).map((w, i) => ({ way: w, s: i ? long(w) : s, to: 0 })) : s < long(way) ? [{ way, s, to: long(way) }] : [];
    for (let n = same + 1; n <= to.length; n++) { const w = to.slice(0, n); legs.push({ way: w, s: 0, to: long(w) }); }
    const all = legs.reduce((n, l) => n + Math.abs(l.to - l.s), 0);
    goal = [...to]; then = done; speed = all / secs;
    if (all < 1e-9) land();
  }
  function tick(dt) {
    let left = dt * speed;
    while (legs.length) {
      const l = legs[0], d = l.to - l.s;
      way = l.way;
      if (left < Math.abs(d)) { s = l.s += Math.sign(d) * left; return; }
      left -= Math.abs(d); legs.shift();
      if (!legs.length) land();
    }
  }
  const spot = () => way.length ? along(line(way.at(-1)).pts, s) : plan.seat(from);
  return {
    put, go, tick, hurry() { if (legs.length) land(); }, long: i => line(i).long, get x() { return spot().x; }, get y() { return spot().y; },
    get at() { return legs.length ? null : way.length ? arrow(way.at(-1)).to : from; }, get on() { return legs[0]?.way.at(-1) ?? null; }, get way() { return goal; }, get from() { return from; }
  };
}

export function createStackHands(machine, { plan, tread, lead = null, on = {} }) {
  const ids = machine.states.map(q => q.id), finals = new Set(machine.finals), moves = machine.moves.map(m => [...m]), tell = (name, ...a) => on[name]?.(...a);
  const own = new Map(machine.moves.flatMap(([, u, b, , c], i) => { const k = [u, b, c].flatMap((v, j) => v === null || v === undefined ? [j] : []); return k.length ? [[i, k]] : []; }));
  const arrow = i => arrows(moves)[i], find = a => typeof a === 'number' ? a : Array.isArray(a) ? moves.findIndex(([p, u]) => p === a[0] && (u ?? '') === (a[1] === 'ε' ? '' : a[1])) : a?.i ?? -1;
  let R = null, over = null, wrong = null, may = NONE, pen = null;   /* wrong: what he was told already, until he leaves it */
  let busy = null, leaving = null, lately = null, spent = 0, last = null, ago = 0;   /* the arrow that takes him · the disc he has just stepped off · what he stands on that does not count, and for how long · the disc he was on last, and how long ago */

  /* ---------- The word and the stack ---------- */
  /** Tells it, and → is this still the same walk? Whoever hears it may have begun another one, or ended it. */
  const same = (...e) => { const was = R; tell(...e); return !!R && R === was; };
  const due = () => R && !R.free ? R.letters[R.i] ?? null : null, topOf = () => R?.stack.at(-1) ?? null, whole = a => [a.read, a.out, a.in].every(v => v !== null && v !== undefined);
  const shut = a => may.shut.some(s => Array.isArray(s) ? s[0] === a.from && (s[1] === 'ε' ? '' : s[1]) === a.read : find(s) === a.i);
  /* fits: the word allows it. can: so does the stack. takes: and nobody has shut it */
  const fits = a => whole(a) && a.from === R.at && (R.free || a.read === '' || a.read === due()), can = a => fits(a) && (a.out === '' || a.out === topOf()), takes = a => can(a) && !shut(a);
  const closed = () => R.over && (!R.free || R.once), open = () => R && !R.pressed && !closed() ? arrows(moves).filter(takes) : [];
  const left = () => R.free ? '' : R.letters.slice(R.i).join(''), word = () => R.letters.join(''), yes = () => finals.has(R.at) && !R.stack.length && !left();
  function stop() { R = wrong = busy = leaving = lately = last = null; }
  function walk(given, { from = machine.start, stack = [], begun = '', once = false } = {}) {
    const free = given === null || given === undefined, so = free && begun ? after(theory(), begun, from) : null, letters = [...free ? begun.slice(0, begun.length - (so?.left.length ?? 0)) : given];
    stop(); pen = null;
    R = { free, once, letters, i: free ? letters.length : 0, at: so?.at ?? from, stack: [...so?.stack ?? stack], ready: false, pressed: null, over: false, ends: false, near: Infinity };
    tell('laid', [...R.stack]);
  }
  function finish() {
    if (!R || R.over || !R.ready && !(R.free && R.letters.length)) return null;   /* what he had walked before he went away can be over before he stands on his disc again */
    if (R.pressed || busy) { R.ends = true; return null; }   /* as soon as he is on a disc again */
    R.over = true; R.ends = false;
    const e = { word: word(), left: left(), at: R.at, stack: [...R.stack], final: finals.has(R.at), empty: !R.stack.length, yes: yes() };
    tell('end', e);
    return e;
  }
  /** All letters are read: it is over, unless an arrow with ε leads on and there is still something to do. The word he makes as he goes is over when he says so. */
  function settle() {
    if (!R || R.over) return;
    if (R.ends || !R.free && R.i >= R.letters.length && (finals.has(R.at) && !R.stack.length || !open().length)) finish();
    else if (!R.free && !open().length && !arrows(moves).some(a => a.from === R.at && (a.read === due() || a.read === '' || !whole(a)))) tell('stuck', { at: R.at, want: due(), left: left(), stack: [...R.stack], arrow: null });
  }
  const shift = (a, undone) => { const [off, put] = undone ? [a.in, a.out] : [a.out, a.in]; if (off) R.stack.pop(); if (put) R.stack.push(put); return same('stack', [...R.stack], undone); };
  function pressed(a) { R.pressed = a; R.over = false; wrong = null; if (shift(a, false)) tell('press', a); }
  /** → is it still the same walk */
  function undone(a) { R.pressed = null; R.near = Infinity; return shift(a, true); }
  function stepped(a) {
    if (R?.pressed !== a) return;
    R.at = a.to; R.pressed = null; R.near = Infinity; wrong = `disc ${a.to}`; if (a.read) { if (R.free) R.letters.push(a.read); R.i++; }
    if (same('step', { ...a, n: R.i, left: left(), word: word(), stack: [...R.stack] })) settle();
  }
  function no(name, e) { if (wrong === name) return; wrong = name; tell('wrong', { ...e, at: R.at, want: due() }); }

  /* ---------- Taken along an arrow, or not ---------- */
  /** He has begun: he stands on the disc where the word is, or goes straight for an arrow that leaves it, as the goal and a finger on the drawing send him. → had he begun before? If not, this
      arrow has its turn in the next picture: whoever has just been told may have changed everything. */
  function begun() { if (R.ready) return true; R.ready = true; tell('ready', R.at); return false; }
  function take(a, from) { if (!begun()) return; busy = a; leaving = null; wrong = null; if (from === 'plate') pressed(a); if (busy === a) lead(a, from); }
  const trod = a => { if (busy === a && !R.pressed) pressed(a); };
  const arrive = a => { if (busy !== a) return; busy = null; over = a.to; if (!R.pressed) pressed(a); stepped(a); };
  const lost = a => { if (busy !== a) return; busy = null; if (R.pressed && undone(a)) tell('back', a); if (R?.ends) finish(); };
  /** Why this arrow does not take him, told once until he has left it. If it is the right one, he goes back to where he can do something about it. → was it told now */
  function refuse(a) {
    const name = `plate ${a.i}`, mine = fits(a), was = R;
    if (wrong === name) return false;
    if (mine && !begun()) return true;
    if (mine && shut(a)) { wrong = name; tell('shut', { arrow: a }); }
    else {
      no(name, mine ? { kind: 'stack', arrow: a, top: topOf() } : { kind: !whole(a) ? 'unwritten' : a.from === R.at ? 'letter' : 'away', arrow: a });
      if (R === was && mine && !R.free && !open().length) tell('stuck', { at: R.at, want: due(), left: left(), stack: [...R.stack], arrow: a });
    }
    if (R === was && mine && lead) { busy = a; wrong = null; lead(a, 'back'); }
    return true;
  }
  /** He has been on this for a moment. Whoever only crosses it has not chosen it. */
  const stays = (name, dt) => { spent = name === lately ? spent + dt : dt; lately = name; return spent >= PAUSE; };
  /** Off the disc where an arrow begins, or onto it from the side, shaft or point: it need not be the plate. → was there one */
  function rail(x, z, was, dt) {
    if (over) leaving = null; else if (was) leaving = was;
    const list = arrows(moves).map(a => [a.from, key(a.i), a.to]), of = w => w.letters.map(l => arrow(+l.slice(1))), one = w => { const t = of(w).filter(takes); return t.length === 1 ? t[0] : null; }, why = w => refuse(of(w).find(fits) ?? of(w)[0]);
    const foot = leaving ? plan.foot(leaving, x, z, list) : [], first = foot[0], mine = foot.find(one), other = leaving !== R.at, sure = open().length === 1, loop = w => w.from === w.to;
    if (leaving && !first) { const q = plan.state(leaving), p = plan.page(x, z); if (Math.hypot(p.x - q.x, p.y - q.y) > plan.r * 1.2) leaving = null; }   /* gone past every beginning */
    /* apt: the word would allow the nearest, only the stack or the place does not. A loop is broad as it is, and whoever walks as he likes has to have room to walk away. other: he goes from
       another disc straight to the next one, as he may have done before, only that this arrow does not count now. The loop there tells him when he is on its plate. */
    const apt = !!first && of(first).some(fits), about = (apt || other) && first && !loop(first) ? SOME : TIGHT, wide = mine && (sure && !(R.free && loop(mine)) ? WIDE : loop(mine) ? TIGHT : SOME);
    if (mine && mine.off < wide && (mine === first || sure && first.off >= (apt ? about : TIGHT / 2))) { take(one(mine), 'foot'); return true; }
    const near = first?.off < about && !of(first).some(takes) && !(other && loop(first));
    if (near && why(first)) return true;
    const side = over ? null : plan.on(x, z, list).find(w => w.off < 0), patient = () => stays(`rail ${side.from}>${side.to}`, dt);
    if (!side) return near;
    if (one(side)) { if (R.ready || patient()) take(one(side), 'foot'); } else if (!of(side).some(takes) && patient()) why(side);
    return true;
  }

  function feel(x, z, dt = Infinity) {
    const was = over;
    over = plan.disc(x, z);
    if (over) { last = over; ago = 0; } else ago += dt;
    if (!R || busy) return;
    /* On another disc than his he is told nothing before he has begun: his blinks. */
    if (!R.ready && over) { wrong = lately = null; if (over !== R.at) return; R.ready = true; wrong = `disc ${over}`; if (same('ready', over)) settle(); return; }
    if (closed()) return;
    if (!R.pressed) {
      const under = tread(x, z).map(p => ({ a: arrow(p.i), off: p.off })), good = under.find(p => takes(p.a)), other = under[0], on = other?.off < -.05 ? other.a.i : null;
      R.still = R.still === undefined || R.still === on ? on : null;   /* the plate on which the walk has found him: he has not stepped onto it, so it is his choice only when he stays there */
      if (good && good.off < (lead ? -.05 : EDGE)) return !R.ready && R.still === good.a.i && !stays(`plate ${good.a.i}`, dt) ? undefined : lead ? take(good.a, 'plate') : begun() && pressed(good.a);
      if (good && !R.free) R.near = Math.min(R.near, good.off);
      if (other?.off < -.06) { if ((R.ready && fits(other.a) || last === other.a.from && ago < JUST || stays(`plate ${other.a.i}`, dt)) && refuse(other.a)) last = null; return; }
      if (lead && rail(x, z, was, dt)) return;
    }
    lately = null;
    if (!over) { if (wrong?.startsWith('disc') || tread(x, z)[0]?.off > EDGE) wrong = null; return; }
    if (R.pressed) {
      const a = R.pressed;
      /* A loop leads back to where it began, so only the far end of the way counts: he has to have left the disc. */
      if (over === a.to) return stepped(a);
      if (!undone(a)) return;
      if (over === R.at) { wrong = `disc ${over}`; tell('back', a); } else no(`disc ${over}`, { kind: 'disc', arrow: a, to: over });
      if (R?.ends) finish();
      return;
    }
    if (over === R.at) { if (was !== over) { R.near = Infinity; wrong = `disc ${over}`; } return; }
    const meant = R.near < NEAR && open().find(a => a.to === over);
    if (meant) { pressed(meant); return stepped(meant); }
    no(`disc ${over}`, { kind: 'disc', arrow: R.free ? null : open()[0] ?? null, to: over });
  }

  /* ---------- Writing the cells ---------- */
  const signs = j => j ? [...machine.stack, 'ε'] : [...machine.alphabet, 'ε'];
  const cells = i => { const a = arrow(i); return a && [a.read, a.out, a.in]; };
  function put(i, j, sign) { if (!own.get(i)?.includes(j)) return false; moves[i][[1, 2, 4][j]] = sign === 'ε' ? '' : sign; stop(); tell('changed'); return true; }
  function write(i) { if (i === null) { pen = null; tell('changed'); return true; } if (!own.has(i)) return false; pen = { i, j: own.get(i)[0] }; stop(); tell('changed'); return true; }
  function choose(sign) {
    if (!pen || !signs(pen.j).includes(sign)) return false;
    const { i, j } = pen, next = own.get(i)[own.get(i).indexOf(j) + 1];
    pen = next === undefined ? null : { i, j: next };
    put(i, j, sign); tell('cell', { i, cell: j, sign });
    if (!pen) tell('write', { i, cells: cells(i) });
    return true;
  }
  function clear() { pen = null; stop(); for (const [i, k] of own) for (const j of k) moves[i][[1, 2, 4][j]] = null; tell('changed'); }
  const text = () => JSON.stringify([...own].map(([i, k]) => [i, k.map(j => cells(i)[j])]));
  function load(words) {
    let t = null;
    try { t = JSON.parse(words); } catch { /* a text that was cut off is no text */ }
    clear();
    for (const e of Array.isArray(t) ? t : []) if (Array.isArray(e) && own.has(e[0]) && Array.isArray(e[1])) own.get(e[0]).forEach((j, n) => { const s = e[1][n]; if (typeof s === 'string' && signs(j).includes(s || 'ε')) put(e[0], j, s); });
    tell('changed');
  }
  const theory = () => ({ alphabet: [...machine.alphabet], stack: [...machine.stack], states: [...ids], start: machine.start, finals: [...finals], moves: moves.map(m => [...m]) });

  return {
    arrow, find, open, cells, own: i => own.has(i), signs, feel, trod, arrive, lost, walk, end: finish, stop, rest() { stop(); tell('laid', [], true); }, shut: i => shut(arrow(i)),
    write, choose, put, clear, text, load, get pen() { return pen && { ...pen }; }, get over() { return over; }, may(o) { may = { ...NONE, ...o && may, ...o }; may.shut ??= []; }, get allowed() { return may; },
    get arrows() { return arrows(moves); }, get machine() { return theory(); },
    get reading() { return R && { free: R.free, word: word(), i: R.i, letter: due(), left: left(), at: R.at, ready: R.ready, pressed: R.pressed && { ...R.pressed }, led: busy && { ...busy }, over: R.over, yes: R.over && yes(), stack: [...R.stack], open: open() }; }
  };
}
