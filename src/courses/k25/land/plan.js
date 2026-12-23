/* Where everything of an automaton on the ground is (floor.js), without a picture: test/floor.test.js reads it in Node.
   Everything is measured on the page: x to the right and y down for whoever reads the floor from where `face` says, in metres. So it is the same
   drawing as on paper (layout() of src/ui/drawing.js), and the whole floor only has to be turned once to lie in the world.

     createPlan(machine, { y, post, poles }) → { face, r, s, y, alphabet, states, layout, drawing, world(px, py), page(x, z), … }
       s                    how large everything is beside a floor of r 1.7
       rails(moves)         one for each pair of discs: [{ key, from, to, letters, pts, length, head, plates: { a: { x, y } } }]
       plate(from, letter, to)   where the plate of this arrow lies
       socket(from, letter) { x, y, deg, pts: the dashed piece, ask: { x, y }, pole: { x, y, h } }
       seat(id)             where the lantern stands on a disc       mark(id)  the two strokes of the > there
       disc(x, z)           the disc under a point of the world      tread(x, z, moves)  plates near a point: [{ from, letter, to, off }], the nearest
                            first. off: metres from its edge, below 0 on it
       path(from, to)       the way of the lantern, from seat to seat     way(from, to)  the line of an arrow */
import { along, layout, merge, rim } from '../../../ui/drawing.js';

const D = Math.PI / 180;
/** TURN: how far apart the two lanes between two discs lie. A foot wants more room than a pencil (13), and the paper gets the same. */
export const R = 1.7, TURN = 20, RISE = .07;
/** Metres at r 1.7. rail: how wide. head: the point of an arrow, long and wide. plate: a side. OUT: the middle of a socket, beyond the rim. */
export const SIZE = { rail: .5, head: { long: 1.25, wide: 1.24 }, plate: .86, gap: .07, socket: .6, OUT: .16, dash: .62, ask: .33 };
const APART = 64;   /* degrees between two sockets of a disc: from one of them the other is out of reach */
const turned = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createPlan(machine, { y = 0, post = machine.post, poles = {} } = {}) {
  const face = machine.face ?? Math.PI, r = machine.r ?? R, s = r / R, small = Math.max(s, .62), alphabet = [...machine.alphabet];
  const right = [-Math.cos(face), Math.sin(face)], ahead = [Math.sin(face), Math.cos(face)], north = Math.atan2(ahead[0], -ahead[1]) / D;
  const page = (x, z) => ({ x: x * right[0] + z * right[1], y: -(x * ahead[0] + z * ahead[1]) });
  const world = (px, py) => ({ x: px * right[0] - py * ahead[0], z: px * right[1] - py * ahead[1] });
  const size = { rail: SIZE.rail * small, head: { long: SIZE.head.long * small, wide: SIZE.head.wide * small }, plate: SIZE.plate * Math.max(s, .68), gap: SIZE.gap * small, socket: SIZE.socket * Math.max(s, .75), dash: SIZE.dash * small, ask: SIZE.ask * Math.max(s, .75) };

  /* ----- the discs, and round each of them where the ends of its arrows are taken hold of ----- */
  const flat = machine.states.map(q => ({ id: q.id, name: q.name ?? q.id, ...page(q.x, q.y), loop: (((q.loop ?? 0) - north) % 360 + 360) % 360 }));
  const missing = machine.miss ?? [], first = layout({ states: flat, alphabet, r, turn: TURN });
  function chairs(q) {
    const mine = alphabet.filter(l => missing.some(([from, k]) => from === q.id && k === l));
    if (!mine.length) return {};
    /* What leaves or arrives here one day, and how much of the rim it wants to each side. */
    const busy = [[q.loop, 33 + 16], [first.state(q.id).mark.deg, 14], ...flat.filter(o => o !== q).flatMap(o => [[first.route(q.id, o.id).out, 11], [first.route(o.id, q.id).in, 20]])];
    const room = deg => Math.min(...busy.map(([d, half]) => turned(d, deg) - half));
    /* What reaches out further than the socket: the other discs. */
    const clear = deg => { const p = rim(q, deg, r + SIZE.OUT * s + size.socket / 2 + size.dash + size.ask); return flat.every(o => o === q || dist(p, o) > r + size.ask) ? 0 : -60; };
    const at = Array.from({ length: 72 }, (_, i) => i * 5), good = d => Math.min(room(d), 28) + clear(d) + Math.cos((d - 180) * D);   /* near the reader, where nothing else decides */
    let best = null;
    const seek = (list, sum) => {
      if (list.length === mine.length) { if (!best || sum > best.sum) best = { sum, list }; return; }
      for (const d of at) if (list.every(e => turned(e, d) >= Math.min(APART, 300 / mine.length))) { const g = good(d); seek([...list, d], Math.min(sum, g) + g * .001); }
    };
    /* More than three letters: evenly, from the best place on. */
    if (mine.length > 3) { const d = at.reduce((a, b) => good(b) > good(a) ? b : a); best = { list: mine.map((_, i) => (d + i * 360 / mine.length) % 360) }; } else seek([], Infinity);
    /* a before b, as one reads: from the left, and from above. */
    const read = best.list.map(d => rim({ x: 0, y: 0 }, d, 1)).map((p, i) => ({ d: best.list[i], n: p.x + p.y * .5 })).sort((a, b) => a.n - b.n);
    return Object.fromEntries(mine.map((l, i) => [l, read[i].d]));
  }
  /* The paper knows nothing of sockets, so its layout is the one that counts: a > stands in the same place on both. */
  const plan = first, states = plan.states.map(q => ({ ...q, stubs: chairs(q) })), known = new Map(states.map(q => [q.id, q])), by = id => known.get(id);

  /* ----- the arrows ----- */
  /* The paper's loop comes in sideways. A point as large as this one has to look at the disc it leads to: the same feet and the same height, but
     straight out and straight in. */
  function loop(q, way) {
    const [a, b] = [way.out, way.in].map(d => rim(q, d, r)), long = Math.max(...way.pts.map(([x, y]) => Math.hypot(x - q.x, y - q.y))), up = (long - r * Math.cos(33 * D)) / .75 / Math.cos(33 * D), [c, d] = [way.out, way.in].map(k => rim(q, k, r + up));
    return Array.from({ length: 21 }, (_, i) => { const t = i / 20, u = 1 - t, f = k => u ** 3 * a[k] + 3 * u * u * t * c[k] + 3 * u * t * t * d[k] + t ** 3 * b[k]; return [f('x'), f('y')]; });
  }
  const ways = new Map();
  function way(from, to) {
    const key = `${from}>${to}`, w = plan.route(from, to);
    if (w && !ways.has(key)) { const pts = w.loop ? loop(by(from), w) : w.pts; ways.set(key, { ...w, pts, length: pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0) }); }
    return ways.get(key) ?? null;
  }
  function rail(from, to, letters) {
    const w = way(from, to), long = Math.min(size.head.long, w.length * .45), mid = w.loop ? w.length / 2 : (w.length - long) / 2, p = along(w.pts, mid);
    /* Several letters lie next to each other along the arrow, in the order of the alphabet for whoever reads from left to right. */
    const step = (size.plate + size.gap) / Math.max(Math.abs(p.dx), Math.abs(p.dy)), turn = p.dx < -.3 || Math.abs(p.dx) <= .3 && p.dy < 0 ? -1 : 1;
    const plates = Object.fromEntries(letters.map((l, i) => { const d = (i - (letters.length - 1) / 2) * step * turn; return [l, { x: p.x + p.dx * d, y: p.y + p.dy * d }]; }));
    return { key: w.key, from, to, letters, pts: w.pts, length: w.length, loop: w.loop, head: long, plates };
  }
  const rails = moves => merge(moves, alphabet).filter(m => by(m.from) && by(m.to)).map(m => rail(m.from, m.to, m.letters));

  const sockets = new Map();
  function socket(from, letter) {
    const key = `${from} ${letter}`, q = by(from), deg = q?.stubs?.[letter];
    if (deg === undefined) return null;
    if (!sockets.has(key)) {
      const c = rim(q, deg, r + SIZE.OUT * s), a = r + SIZE.OUT * s + size.socket / 2, b = rim(q, deg, a + size.dash), far = rim(q, deg, r + 4.5), told = poles[key], p = told ? page(told.x, told.z) : far;
      sockets.set(key, { ...c, deg, pts: [[rim(q, deg, a).x, rim(q, deg, a).y], [b.x, b.y]], ask: rim(q, deg, a + size.dash + size.ask + .04), pole: { ...p, h: told ? told.y - y : 3.4 } });
    }
    return sockets.get(key);
  }
  const seat = id => { const q = by(id); return q && { x: q.x, y: q.y - r * .5 }; };
  function path(from, to) { const a = seat(from), b = seat(to), w = way(from, to); return [[a.x, a.y], ...w.pts, [b.x, b.y]]; }

  /* ----- what is under a foot ----- */
  const disc = (x, z) => { const p = page(x, z); return states.find(q => dist(p, q) < r)?.id ?? null; };
  function tread(x, z, moves) {
    const p = page(x, z), half = size.plate / 2, out = [];
    for (const w of rails(moves)) for (const l of w.letters) {
      const c = w.plates[l], dx = Math.abs(p.x - c.x) - half, dy = Math.abs(p.y - c.y) - half;
      out.push({ from: w.from, letter: l, to: w.to, off: dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy) });
    }
    return out.sort((a, b) => a.off - b.off);
  }

  /* ----- the whole, for a camera, for the sand, and for the post ----- */
  const all = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const hold = (x, y, m) => { all.x0 = Math.min(all.x0, x - m); all.y0 = Math.min(all.y0, y - m); all.x1 = Math.max(all.x1, x + m); all.y1 = Math.max(all.y1, y + m); };
  for (const q of states) { hold(q.x, q.y, r); for (const [x, y] of way(q.id, q.id).pts) hold(x, y, size.plate / 2); for (const l in q.stubs) { const a = socket(q.id, l).ask; hold(a.x, a.y, size.ask); } }
  const box = { x: (all.x0 + all.x1) / 2, y: (all.y0 + all.y1) / 2, w: all.x1 - all.x0, h: all.y1 - all.y0 };
  const stand = post === null ? null : post ? { ...page(post.x, post.z), face: post.face ?? face + Math.PI, tall: post.tall ?? 2.9 } : { x: all.x0 + .4, y: all.y0 - .6, face: face + Math.PI, tall: 2.9 };
  return {
    face, r, s, y, size, alphabet, states, layout: plan, box, post: stand, page, world,
    drawing: { states: flat, alphabet, r, turn: TURN },
    rails, way, socket, seat, path, disc, tread,
    plate: (from, letter, to, letters = [letter]) => rail(from, to, letters).plates[letter],
    mark: id => by(id)?.mark ?? null, state: by,
    inside: (x, z, m = 0) => { const p = page(x, z); return Math.abs(p.x - box.x) < box.w / 2 + m && Math.abs(p.y - box.y) < box.h / 2 + m; }
  };
}
