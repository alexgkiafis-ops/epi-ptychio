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
     room(tree) → { long, up, down }       spell(tree) → [{ text, path }] the expression in pieces, each with the part it belongs to       within(path, whole)
     route(net, word) → { edges, read, yes, letter }    the way of a word, or as far as it comes      chain(edges) → { pts, plates: [metres], length } as one line
     round(net, disc) → { pts, stops: [{ s, edge | null }] }    where somebody goes who turns in: past the plates, up to where he has to decide something, or back to the disc
     createWalk(net, { on }) → { feel(x, z, back), press(edge), next(), reading }    he walks as he likes, and every plate he comes to writes its letter: tells what rails.js promises. Whoever goes away
        from the line in the middle of a word has done with it: otherwise he ended it minutes later, when he only crossed the yard. back: the rails lead him back towards the >. Then
        nothing is read, and the plate he read last gives its letter back as he leaves it: whoever turned round in the middle of (ba)* would come to the end with half a round, and nothing would happen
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
  return {
    x, z, face, s, foot: Math.min(1, s * 2), page, world, edges, start, end, nodes: nodes.map(big), gaps: gaps.map(g => ({ ...big(g), path: g.path })), discs: rounds.map(({ n, path }) => ({ n, path, ...big(nodes[n]) })),
    box: { x0: -1.2 * s, x1: long * s + 1.3, y0: -up * s, y1: (m.dn + T.bed / 2) * s }, fits: long * s <= fit + 1e-6 && (up + m.dn + T.bed / 2) * s <= tall + 1e-6 && edges.length <= MOST,
    out: n => edges.filter(e => e.from === n && e.part !== 'none'),
    /** Every node one comes to from this one without a plate. */
    reach(n) { const all = new Set([n]); for (const m of all) for (const e of edges) if (e.from === m && e.letter === null && e.part !== 'none') all.add(e.to); return all; }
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
const EDGE = .3, GONE = 1.7;   /* so far beside a plate a foot is still on it · so far from all of it he has gone away */
export function createWalk(net, { on = {} } = {}) {
  /* On the telegraph alone he can write so much that the drawing must shrink below half size.
     Shrink the reach of a foot there too, or it touches the next line, or both ends of a short one. */
  const tell = (name, ...a) => on[name]?.(...a), { start, end, s, box, foot } = net, home = net.nodes[start], last = net.nodes[end], half = T.plate / 2 * Math.max(s, .68 * foot), plated = net.edges.filter(e => e.letter !== null);
  /* One level for each letter that is read: the edge that read it, and every node he can go to from there without a plate. */
  let levels = [], ready = false, over = false, away = false, under = null;
  const level = (edge, n) => ({ edge, reach: net.reach(n) }), top = () => levels.at(-1), word = () => levels.slice(1).map(l => l.edge.letter).join('');
  function begin() { levels = [level(null, start)]; ready = true; over = away = false; tell('ready'); }
  function press(e) { levels.push(level(e, e.to)); tell('step', { letter: e.letter, i: levels.length - 1, word: word(), path: e.path }); }
  /** The plate under his feet, if any: the nearest one. */
  const plate = p => plated.map(e => { const dx = Math.abs(p.x - e.plate.x) - half, dy = Math.abs(p.y - e.plate.y) - half; return { e, off: dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy) }; }).filter(o => o.off < EDGE * foot).sort((a, b) => a.off - b.off)[0]?.e ?? null;
  function tread(e) {
    if (top().reach.has(e.from)) return press(e);
    /* Over a plate he has read he may walk back as he likes. If he went back to a fork and takes the other branch, the letters since then are not read any more. */
    if (levels.some(l => l.edge === e)) return;
    const k = levels.findLastIndex(l => l.reach.has(e.from));
    if (k < 0) return tell('wrong', { got: e.letter, path: e.path });
    levels.length = k + 1; tell('back', { i: k, word: word() }); press(e);
  }
  return {
    net, get levels() { return levels; },
    /** Every frame while he is on his own feet: where he is. While something carries him only press() reads. */
    feel(x, z, back = false) {
      const p = net.page(x, z), far = Math.hypot(p.x - home.x, p.y - home.y), now = plate(p);
      if (far > 2.2 * s) away = true;
      if (ready && !over && (p.x < box.x0 - GONE || p.x > box.x1 + GONE || p.y < box.y0 - GONE || p.y > box.y1 + GONE)) ready = false;
      if (far < 1.1 * foot && (!ready || away)) { under = now; return begin(); }
      if (now !== under) {
        const left = under; under = now;
        if (ready && !over && back) { if (left && top().edge === left) { levels.pop(); tell('back', { i: levels.length - 1, word: word() }); } }
        else if (now && ready && !over) tread(now);
      }
      if (ready && !over && Math.hypot(p.x - last.x, p.y - last.y) < 1.1 * foot && top().reach.has(end)) { over = true; tell('end', { word: word() }); }
    },
    press(e) { under = e; if (ready && !over) tread(e); },
    /** What comes next, on the page: the > before he has begun, the end when it can be reached, otherwise the plate that is nearest to him. null: the word is over. */
    next(x, z) {
      if (over) return null;
      if (!ready) return home;
      if (top().reach.has(end)) return last;
      const p = net.page(x, z), list = plated.filter(e => top().reach.has(e.from)).map(e => e.plate);
      return list.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0] ?? last;
    },
    /** Can he turn in at this disc now? */
    may: disc => ready && !over && top().reach.has(disc.n),
    get reading() { return { word: ready ? word() : '', ready, over, path: top()?.edge?.path ?? null }; }
  };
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
