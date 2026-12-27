/* The rails of a regular expression (rails.js) without a picture: where every piece lies, how the expression is written, and what somebody does who
   walks there. along.js guides his feet. test/rails.test.js plays it in Node.

   What becomes what. A letter is a straight with its plate. What stands side by side follows each other. ∪ opens into branches and closes again, ε is a straight without a
   plate. A star is a round beside the line: on the straight line lies a small turning disc, and from it a track goes round, on the side of the reader, over what stands before the
   star, and back to the same disc. It leaves the disc the way he was going and comes back from behind, as a train has to (the user, 26/12/2026: «so he continues forward and ends up back»). So on the far
   side one goes from right to left, and a star inside a star turns once more. Whoever walks straight on does not take it. Whoever turns in goes round, stands where he was, and can turn in again.

     createNet(tree, { x, z, face, fit, tall, least }) → { s, foot, box, nodes: [{ x, y }], edges, discs, start, end, fits, world, page, … }
        Measured on the page, as plan.js does: x to the right, y down, the > at 0, 0. s: how large a metre is (down to least, usually .5). foot: how large a step is on still smaller drawings. An edge is a piece of track from one node to the next:
        { i, key, from, to, letter | null, path, part, ring, pts, length, plate: { x, y } | null, at }     at: metres to its plate. ring: the path of the star on whose
        round it lies, or null. part 'none': a piece that is still missing (null in the tree), nobody gets over it. A piece that something is written behind stays where it is, and keeps its key
        discs [{ n, x, y, path }] where a round begins and ends      gaps [{ x, y }] where a part is still empty (∅)
        ahead(edge) → { nodes, edges }: all that can still come once the letter of this edge is read, two Sets. What it has no more is behind him for good, unless he goes back
     room(tree) → { long, up, down }       spell(tree) → [{ text, path }] the expression in pieces, each with the part it belongs to       within(path, whole)
     pieces(text, tree) → the same as spell(), of a text as somebody has written it, with the brackets it could do without        shaded(net, pieces, dark) → how dark each of these pieces is, 0 to 1. dark(edge): the same of a piece of track.
        A letter is as dark as its plate, a star or a bracket as the brightest letter in it, and ∪ is bright as long as there are two branches to choose from
     route(net, word) → { edges, read, yes, letter }    the way of a word, or as far as it comes      chain(edges) → { pts, plates: [metres], length } as one line
     round(net, disc) → { pts, stops: [{ s, edge | null }] }    where somebody goes who turns in: past the plates, up to where he has to decide something, or back to the disc
     createWalk(net, { on }) → his word, without his feet. It holds the trail: every edge from the > to where he stands, in the order he came over them. The word is the letters of the trail, and
        nothing else ever changes it. Forward puts an edge behind it, back cuts it off where he came over that edge last: whoever goes back past a disc loses what he won there. Only the rails move
        it (along.js), at the points and as he passes the near edge of a plate, never how near something is. While he is beside them the train waits
        enter(edge, metres)  meet(node)  go(edge, dir)  on(edge, metres)  begin()  end()  open()  drop()      fits(edge, metres)  may(node)  back(node) → the edges he may go back on from there
        gone(x, z)  beside(x, z)  next()  keeps(node)  ahead(n)  trail  news  reading → { word, ready, over, path }     ready: there is a train. Where a letter is missing between the > and him there is none. over: it is finished, until he goes back along it
        It tells ready() · step({ letter, i, word, path }) · back({ i, word }) · end({ word, news }), news: he has been away from the end since he came in or opened it · open() · gone()
     walk.shut(edge, n)   is this piece closed, once the first n letters are read? It can no longer come, and it is not simply what he has come by: a letter that hangs on his train is not lost, so it stays as it was.
        The round of a star is closed even if he has been on it: there he could go again and again, and now he cannot
     picture(net, points, { w, h, y, tilt, free }) → { from, at, across }    from where all of these points, [x, y, metres over the ground]…, are seen on a screen of w × h, clear of what lies
        on it. tilt: how steeply one looks down. free: { x, low, high } the part of the screen that is free, from −1 to 1, if it is not the usual one */
export const TRACK = { wide: .86, bed: 1.42, plate: .86, disc: .8, sym: 2.2, top: 1.55, eps: 1.5, lead: 1.4, gap: 1.95, fork: 1.75, deep: 3.2, neck: 1.4, reach: 2.7, turn: 1.25 };
const T = TRACK, MOST = 60;   /* edges */
const kids = t => t.slice(1), kind = t => !Array.isArray(t) || t[0] === 'sym' && typeof t[1] !== 'string' ? 'none' : t[0] === 'cat' && t.length < 2 ? 'eps' : t[0] === 'or' && t.length < 2 ? 'none' : t[0];
const sub = (path, i) => path === '' ? String(i) : `${path}.${i}`;
export const within = (path, whole) => path !== null && whole !== null && (whole === '' || path === whole || String(path).startsWith(whole + '.'));

/* ---------- How much room ---------- */
/* top: it lies on a round, where the plates stand closer. A round that has one plate is as good as a circle. */
function measure(t, top = false) {
  const k = kind(t);
  if (k === 'sym') return { w: top ? T.top : T.sym, up: 0, dn: 0 };
  if (k === 'eps' || k === 'none') return { w: top ? T.plate : T.eps, up: 0, dn: 0 };
  if (k === 'star') { const { w, deep, dn } = loop(t[1] ?? null); return { w, up: 0, dn: deep + dn }; }
  const m = kids(t).map(c => measure(c, top));
  if (k === 'cat') return { w: m.reduce((n, a, i) => n + a.w + joint(t, i), 0), up: Math.max(...m.map(a => a.up)), dn: Math.max(...m.map(a => a.dn)) };
  const ys = fan(m);
  return { w: Math.max(...m.map(a => a.w)) + 2 * forks(ys), up: Math.max(...m.map((a, i) => a.up - ys[i])), dn: Math.max(...m.map((a, i) => a.dn + ys[i])) };
}
/** Between two forks there is a piece of straight, or one could not tell them apart. */
const joint = (t, i) => i && kind(t[i]) === 'or' && kind(t[i + 1]) === 'or' ? 1 : 0;
/** The round over t: half: from its disc to its side, deep: from the line to what lies on it, inner: how wide that is. */
function loop(t) {
  const m = kind(t) === 'sym' ? { w: T.plate, up: 0, dn: 0 } : measure(t, true), half = m.w / 2 + T.turn;
  return { inner: m.w, half, deep: Math.max(T.deep, T.neck + m.up + T.bed), dn: m.dn, w: 2 * half + T.bed + .1 };
}
/** How high each branch lies: the axis is in the middle of the first and the last. */
function fan(m) { const ys = [0]; for (let i = 1; i < m.length; i++) ys.push(ys[i - 1] + m[i - 1].dn + T.gap + m[i].up); const mid = ys.at(-1) / 2; return ys.map(y => y - mid); }
/** How long a fork is: the further its branches lie apart, the longer, so that it opens and does not break. */
const forks = ys => Math.max(T.fork, .5 + Math.max(...ys) * 1.1);
export function room(tree) { const m = measure(tree), h = T.bed / 2, n = v => Math.round(v * 10) / 10; return { long: n(m.w + 2 * T.lead), up: n(m.up + h), down: n(m.dn + h) }; }

/* ---------- Where it lies ---------- */
const smooth = t => t * t * (3 - 2 * t), steps = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const swerve = (a, b, n = 12) => a.y === b.y ? [[a.x, a.y], [b.x, b.y]] : steps(n, t => [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * smooth(t)]);
/** A line with its corners made round, as round as r where there is room for that. */
export function bent(points, r) {
  const out = [points[0]], len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = points.slice(i - 1, i + 2), p = len(a, b), q = len(b, c), u = [(a[0] - b[0]) / p, (a[1] - b[1]) / p], v = [(c[0] - b[0]) / q, (c[1] - b[1]) / q];
    const turn = Math.PI - Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))), most = Math.min(i === 1 ? p : p / 2, i === points.length - 2 ? q : q / 2), t = Math.min(r * Math.tan(turn / 2), most);
    if (turn < .01) continue;
    const R = t / Math.tan(turn / 2), way = Math.hypot(u[0] + v[0], u[1] + v[1]) || 1, d = Math.hypot(R, t), m = [b[0] + (u[0] + v[0]) / way * d, b[1] + (u[1] + v[1]) / way * d], from = [b[0] + u[0] * t, b[1] + u[1] * t], a0 = Math.atan2(from[1] - m[1], from[0] - m[0]), side = Math.sign(u[1] * v[0] - u[0] * v[1]) || 1, n = Math.max(2, Math.ceil(turn / .27));
    for (let k = 0; k <= n; k++) out.push([m[0] + Math.cos(a0 + side * turn * k / n) * R, m[1] + Math.sin(a0 + side * turn * k / n) * R]);
  }
  out.push(points.at(-1));
  return out;
}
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

export function createNet(tree, { x = 0, z = 0, face = Math.PI, fit = 40, tall = 40, least = .5 } = {}) {
  const right = [-Math.cos(face), Math.sin(face)], ahead = [Math.sin(face), Math.cos(face)];
  const page = (wx, wz) => ({ x: (wx - x) * right[0] + (wz - z) * right[1], y: -((wx - x) * ahead[0] + (wz - z) * ahead[1]) });
  const world = (px, py) => ({ x: x + px * right[0] - py * ahead[0], z: z + px * right[1] - py * ahead[1] });
  const nodes = [], raw = [], gaps = [], rounds = [], at = (x, y) => nodes.push({ x, y }) - 1;
  const edge = (from, to, path, part, ring, pts, letter = null) => raw.push({ from, to, letter, path, part, ring, pts, plate: letter === null ? null : { x: (pts[0][0] + pts.at(-1)[0]) / 2, y: pts[0][1] } });
  const link = (a, b, path, part, ring) => edge(a, b, path, part, ring, swerve(nodes[a], nodes[b]));
  /** to: 1 where one goes to the right, −1 on the far side of a round, where one comes back. */
  function place(t, path, S, E, ring, to = 1) {
    const k = kind(t), m = measure(t, ring !== null), a = nodes[S], b = nodes[E], spare = (b.x - a.x) * to - m.w;
    if (spare > .01 && k !== 'sym') {   /* more room than it needs: it lies in the middle */
      const p = at(a.x + to * spare / 2, a.y), q = at(b.x - to * spare / 2, b.y);
      link(S, p, path, 'join', ring); link(q, E, path, 'join', ring);
      return place(t, path, p, q, ring, to);
    }
    if (k === 'sym') return edge(S, E, path, 'sym', ring, [[a.x, a.y], [b.x, b.y]], t[1]);
    if (k === 'eps') return link(S, E, path, 'eps', ring);
    if (k === 'none') { gaps.push({ x: (a.x + b.x) / 2, y: a.y, path }); return link(S, E, path, 'none', ring); }
    if (k === 'star') {
      const c = loop(t[1] ?? null), n = at((a.x + b.x) / 2, a.y), o = nodes[n], p = at(o.x + to * c.inner / 2, o.y + c.deep), q = at(o.x - to * c.inner / 2, o.y + c.deep);
      const arm = side => bent([[o.x, o.y], [o.x + side * Math.min(c.half, T.reach), o.y + T.neck], ...c.half > T.reach + .3 ? [[o.x + side * c.half, o.y + T.neck]] : [], [o.x + side * c.half, o.y + c.deep], [o.x + side * c.inner / 2, o.y + c.deep]], T.turn);
      rounds.push({ n, path });
      link(S, n, path, 'join', ring); link(n, E, path, 'join', ring);
      edge(n, p, path, 'round', path, arm(to)); place(t[1] ?? null, sub(path, 0), p, q, path, -to); return edge(q, n, path, 'round', path, arm(-to).reverse());
    }
    const list = kids(t), ms = list.map(c => measure(c, ring !== null));
    if (k === 'cat') {
      let p = S, px = a.x;
      return list.forEach((c, i) => {
        const gap = joint(t, i);
        if (gap) { const n = at(px += to * gap, a.y); link(p, n, path, 'join', ring); p = n; }
        px += to * ms[i].w;
        const q = i === list.length - 1 ? E : at(px, a.y);
        place(c, sub(path, i), p, q, ring, to); p = q;
      });
    }
    const ys = fan(ms), long = forks(ys);
    ys.forEach((y, i) => { const p = at(a.x + to * long, a.y + y), q = at(b.x - to * long, a.y + y); link(S, p, sub(path, i), 'fork', ring); place(list[i], sub(path, i), p, q, ring, to); link(q, E, sub(path, i), 'fork', ring); });
  }
  const m = measure(tree), long = m.w + 2 * T.lead, up = m.up + T.bed / 2, s = Math.max(least, Math.min(1, fit / long, tall / (up + m.dn + T.bed / 2)));
  const start = at(0, 0), S = at(T.lead, 0), E = at(T.lead + m.w, 0), end = at(long, 0);
  link(start, S, null, 'in', null); place(tree, '', S, E, null); link(E, end, null, 'out', null);

  const big = p => ({ x: p.x * s, y: p.y * s }), f = v => v.toFixed(1);
  const edges = raw.map((e, i) => {
    const pts = e.pts.filter((p, j) => !j || Math.hypot(p[0] - e.pts[j - 1][0], p[1] - e.pts[j - 1][1]) > 1e-6).map(p => [p[0] * s, p[1] * s]), plate = e.plate && big(e.plate);
    return { ...e, i, pts, plate, length: measureOf(pts), at: plate ? closest(pts, plate.x, plate.y).s : null, key: [e.letter ?? e.part, ...[pts[0], pts[pts.length >> 1], pts.at(-1)].flat().map(f)].join(' ') };
  });
  for (const e of edges) e.star = rounds.some(d => within(e.path, d.path));   /* it belongs to a star */
  const left = new Map(), rounded = new Set(rounds.map(d => d.n));
  return {
    x, z, face, s, foot: Math.min(1, s * 2), page, world, edges, start, end, nodes: nodes.map(big), gaps: gaps.map(g => ({ ...big(g), path: g.path })), discs: rounds.map(({ n, path }) => ({ n, path, ...big(nodes[n]) })),
    box: { x0: -1.2 * s, x1: long * s + 1.3, y0: -up * s, y1: (m.dn + T.bed / 2) * s }, fits: long * s <= fit + 1e-6 && (up + m.dn + T.bed / 2) * s <= tall + 1e-6 && edges.length <= MOST,
    out: n => edges.filter(e => e.from === n && e.part !== 'none'),
    /** Every node one comes to from this one without a plate. */
    reach(n) { const all = new Set([n]); for (const m of all) for (const e of edges) if (e.from === m && e.letter === null && e.part !== 'none') all.add(e.to); return all; },
    ahead(e) {
      if (left.has(e)) return left.get(e);
      const now = new Set([e.to]); for (const n of now) for (const o of edges) if (o.from === n && o.part !== 'none') now.add(o.to);
      const on = new Set(edges.filter(o => now.has(o.from)));
      /* The straight before a disc belongs to its star. As long as that can still come it is not left behind: on (ba)* nothing ever is. */
      for (let n = -1; n < on.size;) { n = on.size; for (const o of edges) if (!on.has(o) && o.letter === null && !['round', 'none'].includes(o.part) && (rounded.has(o.to) ? now.has(o.to) : !rounded.has(o.from) && !now.has(o.to) && edges.some(k => k.from === o.to && on.has(k)))) on.add(o); }
      const all = { nodes: now, edges: on }; left.set(e, all); return all;
    },
    /** The shortest way to another node without a plate: its edges, or null. */
    way(from, to) {
      const far = new Map([[from, { l: 0 }]]), list = [from], way = [];
      for (const n of list) for (const e of edges) { const l = far.get(n).l + e.length; if (e.from === n && e.letter === null && e.part !== 'none' && !(far.get(e.to)?.l <= l)) { far.set(e.to, { l, e }); list.push(e.to); } }
      if (!far.has(to)) return null;
      for (let e = far.get(to).e; e; e = far.get(e.from).e) way.unshift(e);
      return way;
    }
  };
}

/* ---------- How it is written ---------- */
export function spell(tree) {
  const say = (t, path) => {
    const k = kind(t), one = text => [{ text, path }];
    if (k === 'sym') return one(t[1]);
    if (k === 'eps') return one('ε');
    if (k === 'none') return one('∅');
    const wrap = list => [{ text: '(', path }, ...list, { text: ')', path }];
    if (k === 'star') { const c = t[1] ?? null, inner = say(c, sub(path, 0)); return [...['sym', 'eps', 'none'].includes(kind(c)) ? inner : wrap(inner), { text: '*', path }]; }
    return kids(t).flatMap((c, i) => { const inner = say(c, sub(path, i)); return k === 'or' ? [...i ? one(' ∪ ') : [], ...inner] : kind(c) === 'or' ? wrap(inner) : inner; });
  };
  return say(tree, '');
}

export function pieces(text, tree) {
  const list = spell(tree).filter(o => !/^[()]$/.test(o.text)), out = [], open = []; let i = 0;
  for (const c of text) {
    if (c === ' ') continue;
    if (c === '(') { open.push(out.length); out.push({ text: c, path: null }); continue; }
    if (c === ')') { const from = open.pop(); if (from === undefined) return null; const inner = out.slice(from + 1).map(o => o.path), path = inner.reduce((a, b) => within(b, a) ? a : within(a, b) ? b : common(a, b), inner[0] ?? ''); out[from].path = path; out.push({ text: c, path }); continue; }
    if (c === '*' && out.at(-1)?.text === '*') { out.push({ ...out.at(-1) }); continue; }   /* two stars are one */
    const o = list[i++]; if (o?.text.trim() !== c) return null;
    out.push(o);
  }
  return i === list.length && !open.length ? out : null;
}
const common = (a, b) => { const p = a.split('.'), q = b.split('.'); let i = 0; while (i < p.length && p[i] === q[i]) i++; return p.slice(0, i).join('.'); };
export function shaded(net, list, dark) {
  const leaves = net.edges.filter(e => e.letter !== null || e.part === 'eps');
  return list.map(({ text, path }) => {
    if (path === null) return 0;
    const mine = leaves.filter(e => within(e.path, path)); if (!mine.length) return 0;
    if (text.trim() !== '∪') return Math.min(...mine.map(dark));
    const by = new Map(), at = path === '' ? 0 : path.split('.').length; for (const e of mine) { const k = e.path.split('.')[at]; by.set(k, Math.min(by.get(k) ?? 1, dark(e))); }
    return [...by.values()].sort((a, b) => a - b)[1] ?? 1;
  });
}

/* ---------- The way of a word, and of whoever turns in ---------- */
export function route(net, word) {
  const first = { n: net.start, i: 0, by: null, up: null }, seen = new Set([`${net.start} 0`]), queue = [first], full = c => { const list = []; for (; c.by; c = c.up) list.push(c.by); return list.reverse(); };
  let far = first;
  for (const c of queue) {
    if (c.n === net.end) { if (c.i === word.length) return { edges: full(c), read: word, yes: true, letter: null }; continue; }
    if (c.i > far.i) far = c;
    for (const e of net.out(c.n)) {
      if (e.letter !== null && e.letter !== word[c.i]) continue;
      const next = { n: e.to, i: c.i + (e.letter === null ? 0 : 1), by: e, up: c }, k = `${next.n} ${next.i}`;
      if (!seen.has(k)) { seen.add(k); queue.push(next); }
    }
  }
  return { edges: full(far), read: word.slice(0, far.i), yes: false, letter: word[far.i] ?? null };
}
/** One line out of many edges, with the metres at which the plates lie. */
export function chain(edges) {
  const pts = [], plates = []; let s = 0;
  for (const e of edges) { if (e.letter !== null) plates.push(s + e.at); pts.push(...pts.length ? e.pts.slice(1) : e.pts); s += e.length; }
  return { pts, plates, length: s };
}
export function round(net, disc) {
  const way = []; let e = net.out(disc.n).find(o => o.ring === disc.path);
  while (e && !way.includes(e)) { way.push(e); const on = e.to === disc.n ? [] : net.out(e.to); e = on.length === 1 ? on[0] : null; }
  const line = chain(way), read = way.filter(o => o.letter !== null), stops = []; let from = 0;
  /* Samples close enough to trace a curve, including each plate exactly. */
  for (const [i, s] of [...line.plates, line.length].entries()) { const n = Math.max(1, Math.round((s - from) / 1.75)); for (let k = 1; k <= n; k++) stops.push({ s: from + (s - from) * k / n, edge: k === n ? read[i] ?? null : null }); from = s; }
  return { pts: line.pts, stops };
}

/* ---------- Somebody walks ---------- */
const GONE = 1.7;   /* so far from all of it he has gone away */
export function createWalk(net, { on = {} } = {}) {
  /* On the telegraph alone he can write so much that the drawing must shrink below half size. The plates shrink less than the line. */
  const tell = (name, ...a) => on[name]?.(...a), { start, end, s, box, foot, edges } = net, half = T.plate / 2 * Math.max(s, .68 * foot), bare = net.reach(start), discs = new Set(net.discs.map(d => d.n));
  const rings = net.discs.map(d => { const pts = edges.filter(e => e.ring === d.path).flatMap(e => e.pts), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; });
  /* trail: null as long as there is no train. down: he is past the near edge of the plate on its last edge. read: the edges whose letters are on the train. guess: so many of the first edges he has
     not walked himself, because he came in further on. away: he has been outside the circle of the end */
  let trail = null, down = false, read = [], over = false, guess = 0, away = false;
  const word = () => read.map(e => e.letter).join(''), last = () => trail.at(-1), past = (e, m) => e.letter !== null && m >= e.at - half, unread = i => i === trail.length - 1 && trail[i].letter !== null && !down;
  function sync() {
    const now = trail?.filter((e, i) => e.letter !== null && !unread(i)) ?? [];
    let k = 0; while (k < read.length && read[k].letter === now[k]?.letter) k++;
    const less = k < read.length; read = now.slice(0, k); if (less) tell('back', { i: k, word: word() });
    for (const e of now.slice(k)) { read.push(e); tell('step', { letter: e.letter, i: read.length, word: word(), path: e.path }); }
  }
  /** His own trail as far as it goes to this node, or on from its end without a letter. null: it does not lead there. */
  function own(n) {
    if (!trail) return null;
    const i = trail.findLastIndex((e, i) => e.to === n && !unread(i)); if (i >= 0) return trail.slice(0, i + 1);
    for (let j = trail.length - 1; j >= 0; j--) {
      if (unread(j)) continue;
      const way = net.way(trail[j].to, n); if (way) return [...trail.slice(0, j + 1), ...way];
      if (trail[j].letter !== null) return null;
    }
    return null;
  }
  /** The trail there: his own, or a new one if no letter is missing before it. */
  const to = n => { const mine = own(n), t = mine ?? net.way(start, n); return t && { t, mine: !!mine }; };
  function leads(e, m) {
    const i = trail ? trail.lastIndexOf(e) : -1; if (i >= 0) return { t: trail.slice(0, i + 1), mine: true };
    const o = past(e, m) ? null : to(e.from); return o && { ...o, t: [...o.t, e] };
  }
  function take(o, d = false) {
    if (!o) { walk.drop(); return false; }
    walk.open(); trail = o.t; down = d; guess = o.mine ? Math.min(guess, trail.length) : trail.length; sync(); if (!o.mine) { away = false; tell('ready'); }
    return true;
  }
  const walk = {
    net, get trail() { return trail; }, get news() { return away; },
    /** The rails take him here, on an edge or on a disc. → is there a train? */
    enter(e, m) { return e === edges[0] ? trail?.length === 1 || walk.begin() : take(leads(e, m), past(e, m)) && walk.on(e, m); }, meet: n => take(to(n)),
    begin: () => take({ t: [edges[0]] }),
    /** Over the points. dir: 1 on, −1 back. */
    go(e, dir) {
      if (trail && last() !== e) {
        if (dir > 0) { if (last().from === e.from) trail.pop(); trail.push(e); guess = Math.min(guess, trail.length - 1); }
        else { const i = trail.lastIndexOf(e); if (i >= 0) trail.length = i + 1; else trail = [...net.way(start, e.from), e]; guess = i >= 0 ? Math.min(guess, trail.length) : trail.length; }
        down = dir < 0 && e.letter !== null; sync();
      }
    },
    /** So far along the edge he is on. The same line counts both ways, with a hand's breadth of play. */
    on(e, m) {
      if (!trail) { if (!bare.has(e.from) || past(e, m)) return false; take({ t: [...net.way(start, e.from), e] }); }
      const d = e.letter !== null && m >= e.at - half - (down ? .1 * s : 0); if (d !== down) { down = d; sync(); }
      away ||= e.to !== end || e.length - m > 1.1 * foot; return true;
    },
    end() { const news = away; over = true; away = false; tell('end', { word: word(), news }); }, open() { if (over) { over = false; tell('open'); } },
    drop() { if (trail) { trail = null; over = down = false; sync(); tell('gone'); } },
    fits: (e, m) => !!leads(e, m), may: n => !!to(n),
    /** The edges on which he may go back from here: the one he came by. Whoever has not walked it himself has all that need no letter, or, where a letter is missing, all there are. */
    back(n) {
      const all = edges.filter(e => e.to === n && e.part !== 'none' && !(discs.has(n) && e.part === 'round')), i = trail ? trail.findLastIndex(e => all.includes(e)) : -1;
      return all.length < 2 ? all : i >= guess ? [trail[i]] : bare.has(n) ? all.filter(e => e.letter === null && bare.has(e.from)) : all;
    },
    /** Goes he back from here: how many letters are left when the next one goes, or all that he won at a disc. at: the node he stands on, or null. null: there is nothing to lose. */
    keeps(at = null) {
      if (!trail || !read.length) return null;
      const letters = list => list.filter(e => e.letter !== null).length; let list = trail.slice(), n = at;
      if (unread(list.length - 1)) n ??= list.pop().from; else if (last().letter !== null && at !== last().to) return read.length - 1;
      while (list.length) {
        n ??= list.at(-1).from; const i = list.findLastIndex(e => e.to === n && !(discs.has(n) && e.part === 'round')); if (i < 0) return null;
        list = list.slice(0, i + 1); const left = letters(list); if (left < read.length) return left;
        if (list.at(-1).letter !== null) return left - 1;
        n = null;
      }
      return null;
    },
    /** Metres from the edge of the nearest bed, 0 on it and inside a round. */
    beside(x, z) {
      const p = net.page(x, z); if (rings.some(r => p.x > r.x0 && p.x < r.x1 && p.y > r.y0 && p.y < r.y1)) return 0;
      return Math.max(0, Math.min(...edges.map(e => closest(e.pts, p.x, p.y).d)) - T.bed / 2 * s);
    },
    /** Is he away from all of it? */
    gone(x, z) { const p = net.page(x, z); return p.x < box.x0 - GONE || p.x > box.x1 + GONE || p.y < box.y0 - GONE || p.y > box.y1 + GONE; },
    /** What comes next, on the page: the > before he has begun, the end when it can be reached, otherwise the plate that is due. Where he may choose it is the end as well: an arrow over one of two branches would choose for him. null: the word is over. */
    next() {
      if (over) return null;
      if (!trail) return net.nodes[start];
      const all = net.reach(unread(trail.length - 1) ? last().from : last().to), due = edges.filter(e => e.letter !== null && all.has(e.from));
      return all.has(end) || due.length !== 1 ? net.nodes[end] : due[0].plate;
    },
    /** All that can still come after the first n letters of his word (net.ahead). null: nothing is read yet, and all of it can. */
    ahead: n => n > 0 && read.length ? net.ahead(read[Math.min(n, read.length) - 1]) : null,
    shut(e, n) { const all = walk.ahead(n); return !!all && !all.edges.has(e) && (e.star || !trail.includes(e)); },
    get reading() { return { word: word(), ready: !!trail, over, path: read.at(-1)?.path ?? null }; }
  };
  return walk;
}

/* ---------- The picture of it ---------- */
/* Which part of the screen is free, from −1 to 1. On a computer the goal is above and whoever talks below. On a phone on its side whoever talks is above, and both lower corners belong to the
   thumbs; held upright he is above too, and the thumbs have all of the lower half. */
const STEEP = .93;
/** Half of what the lens sees up and down, as a tangent: more where the screen is narrow (src/engine/view.js). */
const lens = (w, h) => Math.max(Math.tan(55 * Math.PI / 360), Math.min(1, .62 * h / w));
const usual = (w, h) => w <= h ? { x: .97, low: -.3, high: .5 } : h < 480 ? { x: .93, low: -.42, high: .43 } : { x: .95, low: -.56, high: .84 };
export function picture(net, points, { w, h, y = 0, tilt = STEEP, free = usual(w, h) }) {
  const half = lens(w, h), wide = half * w / h, { x, low, high } = free, sin = Math.sin(tilt), cos = Math.cos(tilt);
  let cx = (Math.min(...points.map(p => p[0])) + Math.max(...points.map(p => p[0]))) / 2, cy = (Math.min(...points.map(p => p[1])) + Math.max(...points.map(p => p[1]))) / 2, D = 7;
  for (; D < 60; D *= 1.03) {
    let ok = false;
    for (let i = 0; i < 12 && !ok; i++) {
      const at = points.map(([px, py, up]) => { const n = cy - py, deep = D + n * cos - up * sin; return [(px - cx) / deep / wide, (n * sin + up * cos) / deep / half]; }), l = Math.min(...at.map(p => p[0])), r = Math.max(...at.map(p => p[0])), b = Math.min(...at.map(p => p[1])), t = Math.max(...at.map(p => p[1]));
      ok = l > -x && r < x && b > low && t < high;
      cx += (l + r) / 2 * D * wide; cy -= ((b + t) / 2 - (low + high) / 2) * D * half / sin;
    }
    if (ok) break;
  }
  const at = net.world(cx, cy), from = net.world(cx, cy + D * cos);
  return { from: { x: from.x, y: y + D * sin, z: from.z }, at: { x: at.x, y, z: at.z }, across: .1 };
}
