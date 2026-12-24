/* The rails of a regular expression (rails.js) without a picture: where every piece lies, how the expression is written, and what somebody does who
   walks there. test/land-plain.test.js plays it in Node.

     createNet(tree, { x, z, face, fit, miss }) → { s, box, nodes: [{ x, y }], edges, start, end, fits, world, page, … }
        Measured on the page, as plan.js does: x to the right, y down, the > at 0, 0. s: how large a metre is. What has nothing to decide between two
        forks or plates is one edge: { i, key, from, to, letter | null, path, part, pts, length, plate: { x, y } | null, at }     at: metres to its plate
        spans { '1.0': [node, node] } where a part of the expression begins and ends      gaps  [{ x, y }] where a part is still empty (∅)
     room(tree) → { long, up, down }       spell(tree, { ask }) → [{ text, path }] the expression in pieces, each with the part it belongs to. ask: a star that is a «?»
     node(tree, path)     within(path, whole)   is this part inside that one     close(tree, path, at)  the tree with the star at path round its parts from at on
     route(net, word) → { edges, read, yes, why, letter }    the way of the cart, or as far as it comes
     createWalk(net, { word, tree, on }) → { feel(x, z), reading, undo(), track(x, z) → { pts, s, plates: [metres] } … }   tells what rails.js promises */
import { accepts } from '../../../theory/regex.js';

export const TRACK = { wide: .86, plate: .86, sym: 4, eps: 3, lead: 3, gap: 2.5, over: 2.35, under: 2.2, fork: 1.9, bulge: 1.2 };
const T = TRACK, MOST = 60;   /* edges */
const kids = t => t.slice(1), kind = t => !Array.isArray(t) || t[0] === 'sym' && typeof t[1] !== 'string' ? 'none' : t[0] === 'cat' && t.length < 2 ? 'eps' : t[0] === 'or' && t.length < 2 ? 'none' : t[0];
const joint = (a, b) => a === 'star' && b === 'star' ? 2.8 : a && b ? 1.6 : 0;
const sub = (path, i) => path === '' ? String(i) : `${path}.${i}`;
export const within = (path, whole) => path !== null && whole !== null && (whole === '' || path === whole || String(path).startsWith(whole + '.'));
export const pathOf = p => Array.isArray(p) ? p.join('.') : p;
export const node = (tree, path) => (pathOf(path) === '' ? [] : pathOf(path).split('.')).reduce((t, i) => t?.[Number(i) + 1] ?? null, tree);

/* ---------- How much room ---------- */
function measure(t) {
  const k = kind(t);
  if (k === 'sym') return { w: T.sym, up: 0, dn: 0 };
  if (k === 'eps' || k === 'none') return { w: T.eps, up: 0, dn: 0 };
  const m = kids(t).map(measure);
  if (k === 'cat') return { w: m.reduce((n, a, i) => n + a.w + (i ? joint(m[i - 1].r, a.l) : 0), 0), up: Math.max(...m.map(a => a.up)), dn: Math.max(...m.map(a => a.dn)), l: m[0].l, r: m.at(-1).r };
  if (k === 'star') { const a = measure(t[1] ?? null); return { w: a.w, up: a.up + T.over, dn: a.dn + T.under, l: 'star', r: 'star' }; }
  const { ys } = fan(m);
  return { w: Math.max(...m.map(a => a.w + (a.l ? 1.2 : 0) + (a.r ? 1.2 : 0))) + 2 * T.fork, up: Math.max(...m.map((a, i) => a.up - ys[i])), dn: Math.max(...m.map((a, i) => a.dn + ys[i])), l: 'fork', r: 'fork' };
}
/** How high each branch lies: the axis is in the middle of the first and the last. */
function fan(m) { const ys = [0]; for (let i = 1; i < m.length; i++) ys.push(ys[i - 1] + m[i - 1].dn + T.gap + m[i].up); const mid = ys.at(-1) / 2; return { ys: ys.map(y => y - mid) }; }
export function room(tree) { const m = measure(tree), h = T.wide / 2 + .1, n = v => Math.round(v * 10) / 10; return { long: n(m.w + 2 * T.lead), up: n(m.up + h), down: n(m.dn + h) }; }

/* ---------- Where it lies ---------- */
const smooth = t => t * t * (3 - 2 * t), steps = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const swerve = (a, b, n = 8) => a.y === b.y ? [[a.x, a.y], [b.x, b.y]] : steps(n, t => [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * smooth(t)]);
const bend = (a, b, out, n = 9) => steps(n, t => { const u = 1 - t; return [u ** 3 * a.x + 3 * u * t * (a.x + b.x + 2 * out) / 2 + t ** 3 * b.x, (u ** 3 + 3 * u * u * t) * a.y + (3 * u * t * t + t ** 3) * b.y]; });
const measureOf = pts => pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
/** The nearest point of a line: how far away, and how many metres along. */
export function closest(pts, x, y) {
  let best = { d: Infinity, s: 0 }, s = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], dx = pts[i][0] - ax, dy = pts[i][1] - ay, l = Math.hypot(dx, dy), t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l / l)) : 0, d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
    if (d < best.d) best = { d, s: s + l * t };
    s += l;
  }
  return best;
}
/** A point so many metres along, and where it goes there. Before the beginning and after the end it goes straight on. */
export function point(pts, s) {
  let i = 1, l = 0;
  for (; i < pts.length; i++) { l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (s <= l || i === pts.length - 1) break; s -= l; }
  const [a, b] = [pts[i - 1], pts[i]], dx = (b[0] - a[0]) / (l || 1), dy = (b[1] - a[1]) / (l || 1);
  return { x: a[0] + dx * s, y: a[1] + dy * s, dx, dy };
}

export function createNet(tree, { x = 0, z = 0, face = Math.PI, fit = 40 } = {}) {
  const right = [-Math.cos(face), Math.sin(face)], ahead = [Math.sin(face), Math.cos(face)];
  const page = (wx, wz) => ({ x: (wx - x) * right[0] + (wz - z) * right[1], y: -((wx - x) * ahead[0] + (wz - z) * ahead[1]) });
  const world = (px, py) => ({ x: x + px * right[0] - py * ahead[0], z: z + px * right[1] - py * ahead[1] });
  const nodes = [], raw = [], gaps = [], spans = {}, at = (x, y) => nodes.push({ x, y }) - 1;
  const edge = (from, to, path, part, pts, letter = null) => raw.push({ from, to, letter, path, part, pts, plate: letter === null ? null : { x: (pts[0][0] + pts.at(-1)[0]) / 2, y: pts[0][1] } });
  const link = (a, b, path, part) => edge(a, b, path, part, swerve(nodes[a], nodes[b]));
  function place(t, path, S, E) {
    const k = kind(t), m = measure(t), a = nodes[S], b = nodes[E], spare = b.x - a.x - m.w;
    if (spare > .01) {   /* more room than it needs: it lies in the middle */
      const p = at(a.x + spare / 2, a.y), q = at(b.x - spare / 2, b.y);
      link(S, p, path, 'join'); link(q, E, path, 'join');
      return place(t, path, p, q);
    }
    spans[path] = [S, E];
    if (k === 'sym') return edge(S, E, path, 'sym', [[a.x, a.y], [b.x, b.y]], t[1]);
    if (k === 'eps') return link(S, E, path, 'eps');
    if (k === 'none') return gaps.push({ x: (a.x + b.x) / 2, y: a.y, path });
    if (k === 'star') {
      const up = m.up, dn = m.dn, o = T.bulge, e = { x: b.x, y: b.y - up }, f = { x: a.x, y: a.y - up }, w = Math.min(1.5, (b.x - a.x) * .3);
      place(t[1] ?? null, sub(path, 0), S, E);
      edge(E, S, path, 'back', [...bend(b, e, o), ...bend(f, a, -o)]);
      return edge(S, E, path, 'past', [...swerve(a, { x: a.x + w, y: a.y + dn }), ...swerve({ x: b.x - w, y: b.y + dn }, b)]);
    }
    const list = kids(t), ms = list.map(measure);
    if (k === 'cat') {
      let p = S, px = a.x;
      return list.forEach((c, i) => {
        const gap = i ? joint(ms[i - 1].r, ms[i].l) : 0;
        if (gap) { const n = at(px += gap, a.y); link(p, n, path, 'join'); p = n; }
        px += ms[i].w;
        const q = i === list.length - 1 ? E : at(px, a.y);
        place(c, sub(path, i), p, q); p = q;
      });
    }
    fan(ms).ys.forEach((y, i) => { const p = at(a.x + T.fork, a.y + y), q = at(b.x - T.fork, a.y + y); link(S, p, sub(path, i), 'fork'); place(list[i], sub(path, i), p, q); link(q, E, sub(path, i), 'fork'); });
  }
  const m = tree ? measure(tree) : { w: 0, up: 0, dn: 0 }, long = m.w + 2 * T.lead, s = Math.max(.5, Math.min(1, fit / long));
  const start = at(0, 0), S = at(T.lead, 0), E = at(T.lead + m.w, 0), end = at(long, 0);
  if (tree) { link(start, S, null, 'in'); place(tree, '', S, E); link(E, end, null, 'out'); }

  /* Two edges with nothing to decide between them are one. */
  const RANK = ['sym', 'back', 'past', 'eps', 'in', 'out', 'fork', 'join'];
  for (let again = true; again;) {
    again = false;
    for (let n = 0; n < nodes.length; n++) {
      if (n === start || n === end || gaps.some(g => Math.abs(g.x - nodes[n].x) < T.eps && g.y === nodes[n].y)) continue;
      const into = raw.filter(e => e.to === n), out = raw.filter(e => e.from === n);
      if (into.length !== 1 || out.length !== 1 || into[0] === out[0] || into[0].letter !== null && out[0].letter !== null || out[0].part === 'out') continue;   /* the end is walked to, also behind a plate */
      const [a, b] = [into[0], out[0]], main = RANK.indexOf(a.part) <= RANK.indexOf(b.part) ? a : b;
      raw.splice(raw.indexOf(b), 1);
      Object.assign(a, { to: b.to, letter: a.letter ?? b.letter, path: main.path, part: main.part, plate: a.plate ?? b.plate, pts: [...a.pts, ...b.pts.slice(1)] });
      again = true;
    }
  }
  const big = p => ({ x: p.x * s, y: p.y * s }), f = v => v.toFixed(1);
  const edges = raw.map((e, i) => {
    const pts = e.pts.filter((p, j) => !j || Math.hypot(p[0] - e.pts[j - 1][0], p[1] - e.pts[j - 1][1]) > 1e-6).map(p => [p[0] * s, p[1] * s]), plate = e.plate && big(e.plate);
    return { ...e, i, pts, plate, length: measureOf(pts), at: plate ? closest(pts, plate.x, plate.y).s : null, key: [e.letter ?? e.part, ...[pts[0], pts[pts.length >> 1], pts.at(-1)].flat().map(f)].join(' ') };
  });
  const box = { x0: -1.4 * s, x1: long * s + .3, y0: -(m.up + T.wide / 2 + .1) * s, y1: (m.dn + T.wide / 2 + .1) * s };
  const net = {
    x, z, face, s, page, world, box, nodes: nodes.map(big), edges, start, end, spans, gaps: gaps.map(g => ({ ...big(g), path: g.path })), fits: long <= fit * 2 + 1e-6 && edges.length <= MOST,
    out: n => edges.filter(e => e.from === n),
    find: (path, part = 'sym') => edges.find(e => (part === 'in' || part === 'out' || e.path === pathOf(path)) && e.part === part) ?? (part === 'in' || part === 'out' ? edges[part === 'in' ? 0 : edges.length - 1] : null),
    /** Every node one comes to from these without a plate. */
    reach(from) { const all = new Set(from); for (const n of all) for (const e of edges) if (e.from === n && e.letter === null) all.add(e.to); return all; }
  };
  return net;
}

/* ---------- How it is written ---------- */
export function spell(tree, { ask = null } = {}) {
  const say = (t, path) => {
    const k = kind(t), one = text => [{ text, path }];
    if (k === 'sym') return one(t[1]);
    if (k === 'eps') return one('ε');
    if (k === 'none') return one('∅');
    const wrap = list => [{ text: '(', path }, ...list, { text: ')', path }];
    if (k === 'star') { const c = t[1] ?? null, inner = say(c, sub(path, 0)); return [...['sym', 'eps', 'none'].includes(kind(c)) ? inner : wrap(inner), { text: pathOf(ask) === path && ask !== null ? '?' : '*', path }]; }
    return kids(t).flatMap((c, i) => { const inner = say(c, sub(path, i)); return k === 'or' ? [...i ? one(' ∪ ') : [], ...inner] : kind(c) === 'or' ? wrap(inner) : inner; });
  };
  return tree ? say(tree, '') : [];
}

/** The star at path goes round its parts from `at` on. null: there is no star. Only the kids of a juxtaposition can be told apart. */
export function close(tree, path, at) {
  const go = (t, steps) => {
    if (steps.length) return t.map((c, i) => i === steps[0] + 1 ? go(c, steps.slice(1)) : c);
    const c = t[1], list = kind(c) === 'cat' ? kids(c) : [c];
    if (at === null) return c;
    if (!at) return ['star', c];
    const rest = list.slice(at);
    return ['cat', ...list.slice(0, at), ['star', rest.length > 1 ? ['cat', ...rest] : rest[0]]];
  };
  const p = pathOf(path);
  return go(tree, p === '' ? [] : p.split('.').map(Number));
}

/* ---------- The way of the cart ---------- */
export function route(net, word) {
  const first = { n: net.start, i: 0, by: null, up: null }, seen = new Set([`${net.start} 0`]), queue = [first], full = c => { const list = []; for (; c.by; c = c.up) list.push(c.by); return list.reverse(); };
  let far = first, won = null;
  for (const c of queue) {
    if (c.n === net.end) { if (c.i === word.length) { won = c; break; } continue; }
    if (c.i > far.i) far = c;
    for (const e of net.out(c.n)) {
      if (e.letter !== null && e.letter !== word[c.i]) continue;
      const next = { n: e.to, i: c.i + (e.letter === null ? 0 : 1), by: e, up: c }, k = `${next.n} ${next.i}`;
      if (!seen.has(k)) { seen.add(k); queue.push(next); }
    }
  }
  if (won) return { edges: full(won), read: word, yes: true, why: 'out', letter: null };
  /* It goes on until it stands before a plate that is not its letter. Where there is none, it comes out too early. */
  const left = word.slice(far.i), way = queue.filter(c => c.i === far.i), before = way.map(c => [c, net.out(c.n).find(e => e.letter !== null)]).find(([, e]) => e), out = way.find(c => c.n === net.end);
  const [c, e] = before ?? [out ?? far, null];
  return { edges: [...full(c), ...e ? [e] : []], halt: !!e, read: word.slice(0, far.i), yes: false, why: !left ? 'short' : e ? 'stuck' : 'left', letter: left[0] ?? null };
}
/** One line out of many edges, with the metres at which the plates lie. */
export function chain(edges) {
  const pts = [], plates = []; let s = 0;
  for (const e of edges) { if (e.letter !== null) plates.push(s + e.at); pts.push(...pts.length ? e.pts.slice(1) : e.pts); s += e.length; }
  return { pts, plates, length: s };
}

/* ---------- Somebody walks ---------- */
const EDGE = .3, WELL = -.06;
export function createWalk(net, { word = null, tree, on = {} } = {}) {
  const free = word === null, letters = free ? [] : [...word], s = net.s, tell = (name, ...a) => on[name]?.(...a), may = free || accepts(tree, word);
  const { edges, start, end } = net, home = net.nodes[start], half = T.plate / 2 * Math.max(s, .68), plated = edges.filter(e => e.letter !== null);
  /* One level for each letter that is read: the edge that read it, where he has been since, and how he came there. */
  let levels = [], ready = false, over = false, wrong = null, away = false, spot = null;
  /* What only joins two pieces need not be walked in its middle: whoever is at one end is at the other. */
  const level = (edge, n) => { const reached = new Map([[n, null]]); for (const m of reached.keys()) for (const e of net.out(m)) if (['in', 'join'].includes(e.part) && e.letter === null && !reached.has(e.to)) reached.set(e.to, e); return { edge, reached, half: new Set(), tried: new Set() }; };
  const come = (l, n, e) => { if (!l.reached.has(n)) for (const [m, o] of level(null, n).reached) if (!l.reached.has(m)) l.reached.set(m, m === n ? e : o); };
  const top = () => levels.at(-1), count = () => levels.length - 1, due = () => free ? null : letters[count()] ?? null, text = () => free ? levels.slice(1).map(l => l.edge.letter).join('') : word;
  const no = (name, e) => { if (wrong === name) return; wrong = name; tell('wrong', { i: count(), want: due(), ...e }); };
  function finish(yes, why) { over = true; tell('end', { word: text(), yes, why }); }
  function begin() { levels = [level(null, start)]; ready = true; over = false; wrong = null; away = false; tell('ready'); if (!free && !letters.length) ended(); }
  /** All letters are read. If no way leads out from here without a plate, that is the end of it. */
  function ended() { if (!free && count() === letters.length && !net.reach(top().reached.keys()).has(end)) may ? no('dead', { kind: 'dead' }) : finish(false, 'short'); }
  function press(e) {
    levels.push(level(e, e.to)); wrong = null;
    tell('step', { letter: e.letter, i: count(), word: free ? text() : letters.slice(0, count()).join(''), path: e.path });
    ended();
  }
  function feel(x, z) {
    const p = net.page(x, z), far = Math.hypot(p.x - home.x, p.y - home.y);
    spot = p;
    if (far > 2.4 * s) away = true;
    if (!ready) { if (far < 1.3) begin(); return; }
    if (far < 1.2 * s && away && (free || !over) && count()) { begin(); return; }
    if (over) return;
    /* Where there is no plate: he has gone along a piece when he was in the middle of it, and is then at its end. */
    const t = top();
    for (const n of [...t.reached.keys()]) for (const e of net.out(n)) {
      if (e.letter !== null || t.reached.has(e.to) && e.part !== 'back') continue;
      const c = closest(e.pts, p.x, p.y);
      if (c.d < 1.05 * s && c.s > e.length * .3 && c.s < e.length * .75) t.half.add(e);
      const q = net.nodes[e.to];
      if (!t.half.has(e) || Math.hypot(p.x - q.x, p.y - q.y) > 1.3 * s) continue;
      t.half.delete(e);
      come(t, e.to, e);
      if (e.part === 'back') tell('around', { path: e.path, i: count() });
      if (e.part === 'past') tell('past', { path: e.path });
      if (e.to === end) {
        if (free || count() === letters.length) return finish(true, 'out');
        may ? no('left', { kind: 'left' }) : finish(false, 'left');
        return;
      }
    }
    const under = plated.map(e => { const dx = Math.abs(p.x - e.plate.x) - half, dy = Math.abs(p.y - e.plate.y) - half; return { e, off: dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy) }; }).sort((a, b) => a.off - b.off);
    const good = under.find(({ e, off }) => off < EDGE && t.reached.has(e.from) && (free || e.letter === due()));
    if (good) return press(good.e);
    const { e, off } = under[0] ?? {};
    if (!e || off > EDGE) { wrong = wrong?.startsWith('plate') ? null : wrong; return; }
    if (off > WELL || e === t.edge) return;
    if (t.reached.has(e.from)) {
      const next = net.reach(t.reached.keys()), ahead = plated.filter(o => next.has(o.from)), dead = !ahead.some(o => o.letter === due());
      t.tried.add(e);
      no(`plate ${e.i}`, { kind: due() === null ? 'over' : 'letter', got: e.letter, dead: dead && may, path: e.path });
      if (dead && !may && due() !== null && ahead.every(o => t.tried.has(o))) finish(false, 'stuck');
      return;
    }
    /* He went back to a fork: the letters since then are not read. Over a plate he has read he may walk back as he likes. */
    if (levels.some(l => l.edge === e)) return;
    for (let k = levels.length - 1; k > 0; k--) if (levels[k - 1].reached.has(e.from)) {
      if (!free && e.letter !== letters[k - 1]) return no(`plate ${e.i}`, { kind: 'letter', got: e.letter, want: letters[k - 1], i: k - 1, path: e.path });
      levels.length = k; tell('back', { i: k - 1, word: free ? text() : letters.slice(0, k - 1).join('') });
      return press(e);
    }
    no(`plate ${e.i}`, { kind: 'away', got: e.letter, path: e.path });
  }
  /** The edges from the beginning of a level to a place in it. */
  const inside = (l, n) => { const list = []; for (let e = l.reached.get(n); e; e = l.reached.get(e.from)) list.push(e); return list.reverse(); };
  /** The way he came, up to where he is now. */
  function track(x, z) {
    if (!ready) return null;
    const p = x === undefined ? spot : net.page(x, z), list = levels.flatMap((l, i) => [...l.edge ? [l.edge] : [], ...levels[i + 1] ? inside(l, levels[i + 1].edge.from) : []]), t = top(), base = list.reduce((n, e) => n + e.length, 0);
    let best = null;
    const offer = (more, e, floor = 0) => { const c = closest(e.pts, p.x, p.y), d = c.d + more.length * .02; if (!best || d < best.d) best = { d, more, s: base + more.slice(0, -1).reduce((n, o) => n + o.length, 0) + Math.max(floor, c.s) }; };
    if (t.edge) { const c = closest(t.edge.pts, p.x, p.y); best = { d: c.d, more: [], s: base - t.edge.length + Math.max(t.edge.at, c.s) }; }
    for (const n of t.reached.keys()) { const way = inside(t, n); for (const e of net.out(n)) offer([...way, e], e); }
    const all = [...list, ...best?.more ?? []];
    return { edges: all, ...chain(all), s: best?.s ?? 0 };
  }
  return {
    feel, track, net, get levels() { return levels; },
    undo() { if (count() < 1) return false; levels.pop(); over = false; wrong = null; tell('back', { i: count(), word: free ? text() : letters.slice(0, count()).join('') }); return true; },
    /** Which part he is in: the plate he read last until he has come to somewhere else. */
    get path() { return top()?.edge?.path ?? null; },
    get reading() { return { free, word: text(), i: Math.max(0, count()), letter: due(), ready, over }; }
  };
}
