/* Where everything of an automaton on the ground is (floor.js), without a picture: test/floor.test.js reads it in Node.
   Everything is measured on the page: x to the right and y down for whoever reads the floor from where `face` says, in metres. So it is the same
   drawing as on paper (layout() of src/ui/drawing.js), and the whole floor only has to be turned once to lie in the world.

     createPlan(machine, { y, post, see }) → { face, r, s, y, alphabet, states, layout, drawing, world(px, py), page(x, z), … }
       machine.pitch        a fixed angle for a landing between roofs. Otherwise a wide screen looks more from the side
       s                    how large everything is beside a floor of r 1.7
       rails(moves)         one for each pair of discs: [{ key, from, to, letters, pts, length, head, plates: { a: { x, y } } }]
       plate(from, letter, to)   where the plate of this arrow lies
       socket(from, letter) { x, y, deg, pts: the dashed piece, ask: { x, y } }
       seat(id)             where the lantern stands on a disc       mark(id)  the two strokes of the > there
       disc(x, z)           the disc under a point of the world      tread(x, z, moves)  plates near a point: [{ from, letter, to, off }], the nearest
                            first. off: metres from its edge, below 0 on it
       foot(id, x, z, moves)  he has stepped off this disc: the arrows that begin there, [{ from, to, letters, off }], the nearest first. off: degrees
                            round the rim from where it begins to where he is. Nothing while he is still on the disc, or further out than REACH
       on(x, z, moves)      the arrows under a point, shaft and head: [{ from, to, letters, off }], the nearest first. off: metres from its edge, below 0 on it
       land(from, to)       where somebody stands who has come along this arrow: on its disc, clear of the name
       path(from, to)       the way of the lantern, from seat to seat     way(from, to)  the line of an arrow
       label(id)            { x, y, w, h, up } the plate with the name of a disc, at its rim: a name of four letters or more cannot be read inside the
                            disc from where the whole machine is seen, and nobody stands on a plate. Below the disc, or above it (up) where an arrow leaves
                            downwards. null: the name is short and stands in the disc, as q_0 does on paper
       tags(rails)          where these plates are while those arrows lie there, id → { x, y, w, h, up }: an arrow of the player may come in just where a name
                            stands, and then the name gives way, to the right or left of it or above the disc
       box                  { x, y, w, h } everything there may ever be: discs, loops with their plates, sockets, names
       track                where the wagon of discs-wagon.js rolls past, y on the page. With passes: true the picture holds it too
       What else a machine may say of itself, for the discs that somebody finds (discs.js), the row that counts (counter.js) and the copy (many.js):
         down               [ids] discs that are not there yet, only their places: down.has(id). Everything of theirs has its place all the same. finds: true: the player brings them up,
                            and nobody knows which. Then arrows are straight, on the side of each other where they do not cross, and one may lie across an empty place:
                            crossed(id, moves) → true, and there no disc can come up any more. stands(ids) says which discs are up
         rows: 2            its names are broken at the space, and their plates are as wide as a disc and two lines high: twelve letters in one line are too small to
                            read from where a large machine is seen. words(name): as it stands on the plate
         states[].stubs     { a: degrees } where its sockets are, instead of the best place that chairs() finds. states[].arms: degrees where its > is. states[].side: 'up' or 'down', where its name is. wide: room for so many letters
         arcs: true         its discs stand in one row: an arrow to the right goes over the row and one to the left under it, as on paper
         signs              { e: 'ε' } what is written for a letter: sign(letter)
         near: true         its picture comes as near as the screen allows, and its post is in it too. Otherwise the top left corner stays free, for whoever explains the machine there
         below: metres      so much under the middle of its discs belongs into the picture: somebody writes there. On a screen that is held upright only while lower(true) says that it is written
         window: metres     a row that is much wider than high: on a screen that is held upright so much of it is seen at a time, and it goes along with him
         also: [plan]       other drawings that are read together with this one: all of them are in the picture, with the boards that tell them apart. On a screen that is held upright
                            they are small then: alone(true), and there it is only this one, as long as he is at work on it
       focus(ids | null, ways)   only these discs have to be in the picture from now on, and not the post: so it comes nearer. null: all of it again
                            ways() → [moves…]: the arrows that lie there now, and those that will. Wherever the names are then, they are in the picture
       frame                for game.frame(): all of it in the picture, between what the screen writes above and below, and the picture stands still.
                            fit(aspect, tan, taken, thumbs, base) makes it right for a screen of that shape (tan: of half its angle up and down). taken: { x0, x1, y1 }, a strip
                            that hangs from the top over the picture and hides what is behind it. thumbs: { top, low?, left: { x, y }, right: { x, y } }, a phone on its
                            side: what is said has the picture above `top`, and the thumbs and their buttons the corners outside and below these two points. All of the
                            drawing is between them then. base: on a screen that is held upright what stands below, over the thumbs, begins here. frame.home: the middle it
                            looks at, on the page. see: [{ x, z, up }…] other points of the world that belong into it, such as its lever: anywhere on the screen, if only
                            they are not cut off. up: metres over the ground. follow(x, z, dt) lets it go with somebody who walks out of the picture, and back when he returns */
import { along, bearing, ends, layout, merge, rim } from '../../../ui/drawing.js';

const D = Math.PI / 180;
/** TURN: how far apart the two lanes between two discs lie. A foot wants more room than a pencil (13), and the paper gets the same. */
/* The same board for the painter, the lens and whoever walks into it. SLIP: a row of words beneath the lamps. The words of a row stand side by side: every row more
   makes the board higher, and with it the lens stands further away and the drawing is smaller. */
export const SLIP = .7, lampWidth = p => p.rows ? 1.94 : p.wide ? 1.36 : 1.3;
export const boardWidth = p => (p.wide ? 2 * lampWidth(p) + .1 : lampWidth(p)) + .16;
export const R = 1.7, TURN = 20, RISE = .07;
/** Metres at r 1.7. rail: how wide. head: the point of an arrow, long and wide. plate: a side. OUT: the middle of a socket, beyond the rim. */
export const SIZE = { rail: .5, head: { long: 1.25, wide: 1.24 }, plate: .86, gap: .07, socket: .8, OUT: .2, dash: .5, ask: .33, label: .9 };
const APART = 55, WIDE = 1.2, AIR = .1;   /* APART: degrees between two sockets of a disc: from one of them the other is out of reach. WIDE: from the middle of one arrow to that of the next: from here on it makes no difference. AIR: round a name */
/** Metres beyond the rim: from OUT on he has left the disc, and as far as REACH he is at the beginning of what leaves it. */
export const OUT = .1, REACH = 1.05;
const turned = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** How far a point is from a line of points, and how far along the line the nearest point of it is: { d, s }. */
function nearby(pts, p) {
  let d = Infinity, s = 0, run = 0;
  for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay) || 1e-6, t = Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / l / l)), e = Math.hypot(p.x - ax - (bx - ax) * t, p.y - ay - (by - ay) * t); if (e < d) { d = e; s = run + l * t; } run += l; }
  return { d, s };
}
/** A name that is read where it stands in the disc: q_0, ΝΑΙ. A longer one gets a plate of its own. */
export const short = name => [...String(name ?? '').replace(/[_^{}]/g, '')].length < 4;
/* The lens of the game: half its angle up and down on a screen that is wider than high. */
const LENS = Math.tan(27.5 * D);

export function createPlan(machine, { y = 0, post = machine.post, see = [], also = [] } = {}) {
  const face = machine.face ?? Math.PI, r = machine.r ?? R, s = r / R, small = Math.max(s, .62), alphabet = [...machine.alphabet];
  const right = [-Math.cos(face), Math.sin(face)], ahead = [Math.sin(face), Math.cos(face)], north = Math.atan2(ahead[0], -ahead[1]) / D;
  const page = (x, z) => ({ x: x * right[0] + z * right[1], y: -(x * ahead[0] + z * ahead[1]) });
  const world = (px, py) => ({ x: px * right[0] - py * ahead[0], z: px * right[1] - py * ahead[1] });
  const size = { rail: SIZE.rail * small, head: { long: SIZE.head.long * small, wide: SIZE.head.wide * small }, plate: SIZE.plate * Math.max(s, .68), gap: SIZE.gap * small, socket: SIZE.socket * Math.max(s, .75), dash: SIZE.dash * small, ask: SIZE.ask * Math.max(s, .75), label: SIZE.label * small };

  /* ----- the discs, and round each of them where the ends of its arrows are taken hold of ----- */
  const flat = machine.states.map(q => ({ id: q.id, name: q.name ?? q.id, ...q.stubs && { given: q.stubs }, ...q.side && { side: q.side }, ...q.arms !== undefined && { arms: q.arms }, ...q.wide && { wide: q.wide }, ...page(q.x, q.y), loop: (((q.loop ?? 0) - north) % 360 + 360) % 360 }));
  const here = id => flat.some(q => q.id === id), missing = machine.miss ?? [], real = (machine.moves ?? []).map((m, i) => m.length > 3 ? [m[0], alphabet[i], m[3]] : m).filter(([p, , t]) => here(p) && here(t));   /* a stacker (stacker.js) writes [from, reads, takes, to, puts], and its letters are the numbers of its arrows */
  /* A disc that has no loop of its own may still get one from the player. It then sits beside the name, and not on it. */
  const two = machine.rows === 2, words = name => two && !short(name) ? String(name).replace(' ', '\n') : String(name ?? ''), long = q => q.wide ?? Math.max(...words(q.name).split('\n').map(l => [...l].length));
  const rect = (q, up, k = 0) => { const w = Math.min(4.1, .5 + .37 * long(q)) * small, h = size.label * (two ? 1.7 : 1), y = q.y + (up ? -1 : 1) * (r - .12 * small + h / 2); return { x: q.x + k * (w / 2 - .12 * small), y, w, h, up }; };
  /* Where a name in two lines finds room, one after the other: on its own side of the disc and further and further to one side, beside it a little higher or lower, and last on the
     other side, where a lantern may stand before it. */
  const around = q => { const up = q.side === 'up', row = up => [-.5, .5, -1, 1, -1.4, 1.4, -2.15, 2.15].map(k => rect(q, up, k)); return [...row(up), ...[0, .5, -.5, .7, -.7].flatMap(k => [1, -1].map(side => { const b = rect(q, up); return { ...b, x: q.x + side * (r * (k ? .97 : 1) - .12 * small + b.w / 2), y: q.y + k * r }; })), rect(q, !up), ...row(!up)]; };
  const hit = (b, pts, m) => pts.some(([x, y]) => Math.abs(x - b.x) < b.w / 2 + m && Math.abs(y - b.y) < b.h / 2 + m);
  const trial = layout({ states: flat, alphabet, r, turn: TURN }), labels = new Map(), lines = real.filter(([p, , t]) => trial.route(p, t)).map(([p, , t]) => { const w = trial.route(p, t); return Array.from({ length: 41 }, (_, i) => { const a = along(w.pts, w.length * i / 40); return [a.x, a.y]; }); });
  for (const q of flat) if (q.wide || !short(q.name)) {
    if (q.side) { labels.set(q.id, rect(q, q.side === 'up')); continue; }
    /* Below its disc, where one reads it first and no foot covers it. Where an arrow of the machine as it should be leaves downwards: beside that
       arrow, to its right or to its left. Above only if all of that is taken. */
    const free = b => !lines.some(l => hit(b, l, size.rail / 2 + .12)) && ![...labels.values()].some(o => Math.abs(o.x - b.x) < (o.w + b.w) / 2 + .2 && Math.abs(o.y - b.y) < (o.h + b.h) / 2 + .1) && flat.every(o => o === q || Math.hypot(Math.max(0, Math.abs(o.x - b.x) - b.w / 2), Math.max(0, Math.abs(o.y - b.y) - b.h / 2)) > r + .2);
    labels.set(q.id, [rect(q, false), rect(q, false, 1), rect(q, false, -1), rect(q, true)].find(free) ?? rect(q, false));
  }
  let moved = false;
  for (const q of flat) {
    const b = labels.get(q.id), side = b?.up ? 0 : 180;
    if (!b || turned(q.loop, side) >= 80 || real.some(([p, , t]) => p === q.id && t === q.id)) continue;
    const taken = real.filter(([p, , t]) => (p === q.id) !== (t === q.id)).map(([p, , t]) => bearing(q, flat.find(o => o.id === (p === q.id ? t : p)))), free = d => Math.min(360, ...taken.map(t => turned(t, d)));
    moved = true; q.loop = [45, 315, 135, 225].filter(d => turned(d, side) > 80).reduce((a, d) => free(d) > free(a) ? d : a);
  }
  const first = moved ? layout({ states: flat, alphabet, r, turn: TURN }) : trial;
  function chairs(q) {
    const mine = alphabet.filter(l => missing.some(([from, k]) => from === q.id && k === l));
    if (!mine.length) return {};
    if (q.given) return Object.fromEntries(mine.map(l => [l, q.given[l]]));
    /* What leaves or arrives here one day, and how much of the rim it wants to each side. */
    /* Between the two lanes that join it to another disc is no place for a third thing. A > that is only tried there may come close. */
    const lanes = o => { const out = first.route(q.id, o.id).out, come = first.route(o.id, q.id).in, mid = out + (((come - out) % 360 + 540) % 360 - 180) / 2; return [[out, 11], [come, 20], [mid, turned(out, come) / 2 + 11]]; };
    const busy = [[q.loop, 33 + 16], [first.state(q.id).mark.deg, machine.start === q.id || !machine.start ? 14 : 8], ...flat.filter(o => o !== q).flatMap(lanes)];
    const reach = r + SIZE.OUT * s + size.socket / 2 + size.dash + size.ask;
    const room = deg => Math.min(...busy.map(([d, half]) => turned(d, deg) - half));
    /* What reaches out further than the socket: the other discs, and the plates with the names. */
    const clear = deg => { const p = rim(q, deg, reach), line = [r + SIZE.OUT * s, reach - size.ask, reach].map(d => { const c = rim(q, deg, d); return [c.x, c.y]; }); return flat.every(o => o === q || dist(p, o) > r + size.ask) && ![...labels.values()].some(b => hit(b, line, size.socket / 2 + .08)) ? 0 : -60; };
    const at = Array.from({ length: 72 }, (_, i) => i * 5), known = at.map(d => Math.min(room(d), 28) + clear(d) + Math.cos((d - 180) * D)), good = d => known[d / 5];   /* near the reader, where nothing else decides */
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
  /** The two strokes of a > that a machine has told where it is, as layout() draws them. */
  const arms = (q, deg) => { const tip = rim(q, deg, r * 1.02), arm = t => { const p = rim(tip, deg + t, r * .62); return [p.x, p.y]; }; return { deg, pts: [arm(35), [tip.x, tip.y], arm(-35)] }; };
  const plan = first, states = plan.states.map(q => ({ ...q, stubs: chairs(q), ...q.arms !== undefined && { mark: arms(q, q.arms) } })), known = new Map(states.map(q => [q.id, q])), by = id => known.get(id);

  /* ----- the arrows ----- */
  /* The paper's loop comes in sideways. A point as large as this one has to look at the disc it leads to: the same feet and the same height, but
     straight out and straight in. */
  function loop(q, way) {
    const [a, b] = [way.out, way.in].map(d => rim(q, d, r)), long = Math.max(...way.pts.map(([x, y]) => Math.hypot(x - q.x, y - q.y))), up = (long - r * Math.cos(33 * D)) / .75 / Math.cos(33 * D), [c, d] = [way.out, way.in].map(k => rim(q, k, r + up));
    return Array.from({ length: 21 }, (_, i) => { const t = i / 20, u = 1 - t, f = k => u ** 3 * a[k] + 3 * u * u * t * c[k] + 3 * u * t * t * d[k] + t ** 3 * b[k]; return [f('x'), f('y')]; });
  }
  /* In a row: up out of one disc and down into the next, or the same below. */
  function span(a, b) {
    const right = b.x > a.x, [out, back] = right ? [38, 322] : [218, 142], p = rim(a, out, r), q = rim(b, back, r), up = Math.abs(q.x - p.x) * .5 + .35 * r, c = rim(a, out, r + up), d = rim(b, back, r + up);
    return { out, in: back, pts: Array.from({ length: 21 }, (_, i) => { const t = i / 20, u = 1 - t, f = k => u ** 3 * p[k] + 3 * u * u * t * c[k] + 3 * u * t * t * d[k] + t ** 3 * q[k]; return [f('x'), f('y')]; }) };
  }
  /* Where the discs are found: a straight arrow, whatever lies between that is not up. Right of the line from disc to disc like every other, unless there it would run across an arrow
     that lies already, or too close beside it, or over a disc, and nobody comes back on the other side. lanes: how it was decided for each arrow that lies, and so it stays as long as it can. */
  let standing = new Set(machine.states.map(q => q.id).filter(id => !(machine.down ?? []).includes(id)));
  const lanes = new Map(), crosses = (p, q, pts) => pts.slice(1).some(([x, y], i) => { const [u, v] = pts[i], side = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)), a = { x: u, y: v }, b = { x, y }; return side(p, q, a) !== side(p, q, b) && side(a, b, p) !== side(a, b, q); });
  function lane(from, to, list) {
    const a = by(from), b = by(to), side = turn => { const e = ends(a, b, r, turn), pts = [[e.x0, e.y0], [e.x1, e.y1]]; return { key: `${from}>${to}`, from, to, pts, out: e.out, in: e.in, bow: 0, turn }; }, all = list.filter(w => w.key !== `${from}>${to}`);
    const free = w => !all.some(o => crosses({ x: w.pts[0][0], y: w.pts[0][1] }, { x: w.pts[1][0], y: w.pts[1][1] }, o.pts)) && !states.some(q => q !== a && q !== b && standing.has(q.id) && nearby(w.pts, q).d < r + size.rail), [one, other] = [side(TURN), side(-TURN)], was = lanes.get(`${from}>${to}`);
    /* How much room is left between it and the others, where they are not both at the same disc. */
    const room = (w, v) => { const ends = [w.from, w.to].filter(q => q === v.from || q === v.to).map(by), [[x0, y0], [x1, y1]] = w.pts; return Math.min(...Array.from({ length: 21 }, (_, i) => ({ x: x0 + (x1 - x0) * i / 20, y: y0 + (y1 - y0) * i / 20 })).filter(p => ends.every(q => dist(p, q) > r + .9 * s)).map(p => nearby(v.pts, p).d)); };
    const clear = w => free(w) ? Math.min(WIDE * s, ...all.map(o => Math.min(room(w, o), room(o, w)))) : -1;
    if (all.some(o => o.from === to && o.to === from)) return one;
    return was && free(was) ? was : clear(one) >= clear(other) ? one : other;
  }
  const ways = new Map();
  function way(from, to) {
    const known = machine.finds && from !== to && by(from) && by(to) ? lanes.get(`${from}>${to}`) ?? lane(from, to, lying) : plan.route(from, to), w = known && !known.loop && machine.arcs ? { ...known, ...span(by(from), by(to)) } : known, key = `${from}>${to}${known?.turn < 0 ? ' other' : ''}`;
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
  /* Asked many times in a frame, and it changes only when an arrow is laid. */
  let lying = [], last = null;
  const rails = moves => {
    const now = moves.join(';'); if (now === last) return lying;
    last = now; const list = merge(moves, alphabet).filter(m => by(m.from) && by(m.to));
    if (machine.finds) { const done = list.filter(m => m.from !== m.to).reduce((done, m) => [...done, lane(m.from, m.to, done)], []); lanes.clear(); for (const w of done) lanes.set(w.key, w); }
    return lying = list.map(m => rail(m.from, m.to, m.letters));
  };

  const sockets = new Map();
  function socket(from, letter) {
    const key = `${from} ${letter}`, q = by(from), deg = q?.stubs?.[letter];
    if (deg === undefined) return null;
    if (!sockets.has(key)) {
      const c = rim(q, deg, r + SIZE.OUT * s), a = r + SIZE.OUT * s + size.socket / 2, b = rim(q, deg, a + size.dash);
      sockets.set(key, { ...c, deg, pts: [[rim(q, deg, a).x, rim(q, deg, a).y], [b.x, b.y]], ask: rim(q, deg, a + size.dash + size.ask + .04) });
    }
    return sockets.get(key);
  }
  /* In the upper half, where it covers no name. Where the name lies over the disc: below the middle of it. */
  const seat = id => { const q = by(id); return q && { x: q.x, y: q.y - r * (labels.get(id)?.up ? -.15 : .5) }; };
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

  function foot(id, x, z, moves) {
    const q = by(id), p = page(x, z), d = q ? dist(p, q) - r : -1;
    if (d < OUT * small || d > REACH * small) return [];
    const deg = bearing(q, p);
    return rails(moves).filter(w => w.from === id).map(w => ({ from: w.from, to: w.to, letters: w.letters, off: w.loop ? Math.max(0, turned(deg, q.loop) - 33) : turned(deg, way(w.from, w.to).out) })).sort((a, b) => a.off - b.off);
  }
  function on(x, z, moves) {
    const p = page(x, z), half = size.rail / 2 + .1;
    return rails(moves).map(w => { const { d, s } = nearby(w.pts, p), tip = w.length - s; return { from: w.from, to: w.to, letters: w.letters, off: d - Math.max(half, tip < w.head ? size.head.wide / 2 * Math.min(1, tip / w.head + .25) : 0) }; }).sort((a, b) => a.off - b.off);
  }
  const stands = ids => { standing = new Set(ids); }, crossed = (id, moves) => { const q = by(id); return !!machine.finds && !standing.has(id) && rails(moves).some(w => nearby(w.pts, q).d < 1.3 * r); };
  function tags(list) {
    const out = new Map(), lines = list.flatMap(w => { const n = Math.ceil(w.length / .2), wide = size.head.wide * (w.loop ? .82 : 1) / 2; return Array.from({ length: n + 1 }, (_, i) => { const a = along(w.pts, w.length * i / n), tip = w.length * (1 - i / n); return [a.x, a.y, tip < w.head ? wide * Math.max(.2, tip / w.head) : size.rail / 2]; }); });
    if (machine.finds) for (const id of [machine.start, machine.begin?.id]) if (standing.has(id)) for (const [a, b] of [[0, 1], [1, 2]]) for (let i = 0; i <= 4; i++) { const m = by(id).mark.pts; lines.push([m[a][0] + (m[b][0] - m[a][0]) * i / 4, m[a][1] + (m[b][1] - m[a][1]) * i / 4, .15]); }
    /* A socket is only there as long as its arrow is not. */
    const up = machine.finds ? states.filter(q => standing.has(q.id)) : states, stands = [...up.flatMap(q => Object.keys(q.stubs).filter(l => !list.some(w => w.from === q.id && w.letters.includes(l))).flatMap(l => { const o = socket(q.id, l); return [[o.x, o.y, size.socket / 2], [o.ask.x, o.ask.y, size.ask]]; })), ...list.flatMap(w => Object.values(w.plates).map(c => [c.x, c.y, size.plate / 2]))];
    for (const q of up) {
      const home = labels.get(q.id);
      if (!home) continue;
      const free = (b, all = states, air = 0) => ![...lines, ...stands].some(([x, y, m]) => Math.abs(x - b.x) < b.w / 2 + m + air && Math.abs(y - b.y) < b.h / 2 + m + air) && all.every(o => o === q || Math.hypot(Math.max(0, Math.abs(o.x - b.x) - b.w / 2), Math.max(0, Math.abs(o.y - b.y) - b.h / 2)) > r) && ![...labels].some(([id, o]) => id !== q.id && (!machine.finds || standing.has(id)) && (c => Math.abs(c.x - b.x) < (c.w + b.w) / 2 && Math.abs(c.y - b.y) < (c.h + b.h) / 2)(out.get(id) ?? o));
      const spots = two ? [home, ...around(q)] : [home, rect(q, home.up, -.5), rect(q, home.up, .5), rect(q, false), rect(q, false, 1), rect(q, false, -1), rect(q, true), rect(q, true, 1), rect(q, true, -1)];
      out.set(q.id, machine.finds && (spots.find(b => free(b, states, AIR)) ?? spots.find(b => free(b, up, AIR))) || (spots.find(b => free(b)) ?? home));   /* better on an empty place than on an arrow */
    }
    return out;
  }
  /* On the side he comes from. A short name is written across the lower half of its disc: there he lands in the upper one. A name on a plate above
     the disc: not in front of it. */
  const land = (from, to) => { const q = by(to), w = way(from, to), b = labels.get(to); if (!q || !w) return null; const p = rim(q, w.in, r * .56), y = b ? Math.max(p.y, q.y - r * (b.up ? 0 : .34)) : Math.min(p.y, q.y - r * .34), x = q.x + Math.max(-r * .5, Math.min(r * .5, p.x - q.x)); return { x, y }; };

  /* ----- the whole, for a camera, for the sand, and for the post ----- */
  const all = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const hold = (x, y, m, n = m) => { all.x0 = Math.min(all.x0, x - m); all.y0 = Math.min(all.y0, y - n); all.x1 = Math.max(all.x1, x + m); all.y1 = Math.max(all.y1, y + n); };
  for (const q of states) {
    hold(q.x, q.y, r + .06);
    /* Its loop, with a plate for every letter side by side on it, as it lies when it carries them all. */
    const w = rail(q.id, q.id, alphabet);
    for (const [x, y] of w.pts) hold(x, y, size.rail / 2 + .1);
    for (const l of alphabet) hold(w.plates[l].x, w.plates[l].y, size.plate / 2 + .08);
    for (const l in q.stubs) { const a = socket(q.id, l).ask; hold(a.x, a.y, size.ask); }
    const b = labels.get(q.id); if (b) hold(b.x, b.y, b.w / 2, b.h / 2);
  }
  const box = { x: (all.x0 + all.x1) / 2, y: (all.y0 + all.y1) / 2, w: all.x1 - all.x0, h: all.y1 - all.y0 };
  const track = box.y - box.h / 2 - .75;
  const stand = post === null ? null : post ? { ...page(post.x, post.z), face: post.face ?? face + Math.PI, tall: post.tall ?? 2.9, tilt: post.tilt ?? 0, asks: post.asks ?? null, wide: !!post.wide, left: !!post.left, rows: post.rows ?? 0 } : { x: all.x0 + .4, y: all.y0 - .6, face: face + Math.PI, tall: 2.9 };
  /* The picture from which one reads it. Everything of the machine as it should be lies between what the screen writes at its top (the goal) and
     what it writes below (whoever speaks, or the thumbs of a phone), and clear of the top left corner on a wide screen: behind the machine stand its post
     with ΝΑΙ and ΟΧΙ and whoever explains it, and they are in the picture too as long as it does not come nearer than that. All in halves of the screen from its middle: −1 is its top and its left edge. A screen that is held upright
     looks down more steeply: it has the height to spare, and the letters are less squeezed. `home` is where the camera sees the ground. */
  const UP = 1, frame = { yaw: face, pitch: 1.06, reach: 10, across: 6, up: UP, about: { x: 0, z: 0, k: 1 }, home: { x: box.x, y: box.y }, lens: null };
  const aim = () => { const sh = frame.shift ??= { x: 0, y: 0 }, c = world(frame.home.x + sh.x, frame.home.y + sh.y + frame.lens.back); frame.about.x = c.x; frame.about.z = c.z; };
  /* What has to be read: points round every disc, along every arrow it should have, on its plates, its sockets and its names. The third: whose they are, for focus(). */
  const marks = [], names = real.length ? tags(rails(real)) : labels;   /* a name stands where the arrows of the whole machine leave it */
  for (const q of states) {
    const of = [q.id];
    for (let i = 0; i < 12; i++) { const c = rim(q, i * 30, r + .06); marks.push([c.x, c.y, of]); }
    const b = names.get(q.id); if (b) for (const i of [-1, 0, 1]) for (const j of [-1, 1]) marks.push([b.x + i * b.w / 2, b.y + j * b.h / 2, of]);
    for (const l in q.stubs) { const o = socket(q.id, l); marks.push([o.x, o.y, of], [o.ask.x, o.ask.y, of]); }
  }
  /* Where the player finds the discs, each of them may get its loop. */
  for (const w of [...rails(real), ...machine.down && !real.length ? states.map(q => rail(q.id, q.id, alphabet)) : []]) { const of = [w.from, w.to]; for (const [x, y] of w.pts) for (const [i, j] of [[-1, -1], [1, 1]]) marks.push([x + i * size.rail / 2, y + j * size.rail / 2, of]); for (const c of Object.values(w.plates)) for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) marks.push([c.x + i * size.plate / 2, c.y + j * size.plate / 2, of]); }
  if (by(machine.start)) for (const [x, y] of by(machine.start).mark.pts) marks.push([x, y, ['>']]);
  if (machine.below) for (const q of states) marks.push([q.x, q.y + machine.below, ['below']]);
  if (machine.passes) for (const x of [-1, 2, 5]) marks.push([Math.min(box.x + box.w / 2, x), track - 1, ['pass']]);   /* as high as a wagon looks from there. On the left it may go behind the line of the goal */
  const posts = machine.near && stand ? [-1, 1].flatMap(k => [0, 1].map(up => ({ x: stand.x + k * boardWidth(stand) / 2, y: stand.y - up * Math.sin(stand.tilt) * (stand.tall + .7), up: up * (stand.tall + (stand.wide ? .1 + .6 * (stand.asks?.split('\n').length ?? 1) : 1)) }))) : [];   /* its foot and its head */
  const reach = list => list.reduce((o, [x, y]) => ({ x0: Math.min(o.x0, x), x1: Math.max(o.x1, x), y0: Math.min(o.y0, y), y1: Math.max(o.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  const more = [...see.map(o => ({ ...page(o.x, o.z), up: o.up })), ...posts, ...also.flatMap(o => o.posts)], together = also.length ? [...marks, ...also.flatMap(o => o.marks)] : marks;
  let only = null, deep = false, single = false;
  const lower = yes => { deep = !!yes; }, alone = yes => { single = !!yes; };
  function focus(ids, ways = () => []) {
    if (ids?.join() === only?.key) return;
    const corners = b => [-1, 1].flatMap(i => [-1, 1].map(j => [b.x + i * b.w / 2, b.y + j * b.h / 2]));
    only = ids && { key: ids.join(), list: [...marks.filter(m => m[2].every(q => ids.includes(q))), ...ways().flatMap(moves => [...tags(rails(moves)).values()].flatMap(corners)), ...by(machine.begin?.id)?.mark.pts ?? []] };
  }
  function fit(aspect = 16 / 9, tan = LENS, taken = null, thumbs = null, base = null) {
    if (thumbs) taken = null;   /* the band at the top is where it hangs */
    const key = `${only?.key ?? ''} ${deep} ${single} ${base?.toFixed(2)} ${aspect.toFixed(3)} ${tan.toFixed(3)} ${taken ? [taken.x0, taken.x1, taken.y1].map(v => v.toFixed(2)) : ''} ${thumbs ? [thumbs.top, thumbs.low ?? .985, thumbs.left.x, thumbs.left.y, thumbs.right.x, thumbs.right.y].map(v => v.toFixed(2)) : ''}`;
    if (frame.lens?.key === key) return frame;
    const upright = aspect < 1, slice = upright && machine.window, list = only ? only.list : upright && (single || !also.length) ? marks.filter(([x, , of]) => (deep || of[0] !== 'below') && (!slice || Math.abs(x - box.x) < slice / 2)) : together, boards = only ? [] : upright && single ? posts : more, span = reach(list), pitch = machine.pitch ?? (upright ? 1.26 : 1.06), [top, low] = upright ? [-.36, Math.max(-.05, Math.min(.5, base ?? .5))] : thumbs ? [thumbs.top, thumbs.low ?? .985] : [-.8, .6], corner = upright || thumbs || machine.near ? null : { x: -.34, y: -.4 }, sin = Math.sin(pitch), cos = Math.cos(pitch), side = tan * aspect;
    /* How far towards the camera (a) and away from it (b) the band reaches on the ground, for every metre the camera stands back. */
    const a = low * tan / (sin + low * tan * cos), b = -top * tan / (sin + top * tan * cos), xs = [span.x0, span.x1, ...upright && !slice ? boards.map(o => o.x) : []], x = (Math.min(...xs) + Math.max(...xs)) / 2, h = span.y1 - span.y0 + .3;
    const on = (mx, my, cy, far, cx, up = 0) => { const t = my - cy, deep = far - t * cos - up * sin; return [(mx - cx) / deep / side, (t * sin - up * cos) / deep / tan]; }, held = (nx, ny) => thumbs && (nx < thumbs.left.x && ny > thumbs.left.y || nx > thumbs.right.x && ny > thumbs.right.y);
    const seen = (far, cy, cx) => list.every(([mx, my]) => { const [nx, ny] = on(mx, my, cy, far, cx); return Math.abs(nx) < .95 && ny > top && ny < low && !held(nx, ny) && !(corner && nx < corner.x && ny < corner.y) && !(taken && nx > taken.x0 && nx < taken.x1 && ny < taken.y1); }) && (slice ? [] : boards).every(o => { const [nx, ny] = on(o.x, o.y, cy, far, cx, o.up); return Math.abs(nx) < .9 && ny > (thumbs && also.length ? top : -.93) && ny < .93 && !(taken && stand?.rows && nx > taken.x0 && nx < taken.x1 && ny < taken.y1); });   /* a board with words on it may stand beside the card at the top, not behind it */
    /* As near as that allows, and then as high on the screen as it allows: the room that is left is below, where a place writes on the ground. */
    let far = Math.max(3, h / (a + b)), home = null;
    /* Between two thumbs that take different corners it may stand a little to one side. */
    for (; !home && far < 90; far *= home ? 1 : 1.02) for (const aside of thumbs ? [0, .08, -.08, .16, -.16] : [0]) for (let i = 0; i <= 16 && !home; i++) { const cy = span.y0 - .15 + b * far - i / 16 * ((a + b) * far - h), cx = x + aside * far * side; if (seen(far, cy, cx)) home = { x: cx, y: cy }; }
    home ??= { x, y: box.y };
    /* The camera looks at a point UP above the ground, so that the ground is not in its way: that point is nearer to it than `home`. */
    const back = far - UP / sin;
    Object.assign(frame, { pitch, reach: back, across: Math.min(Math.max(...xs) - Math.min(...xs), 2 * back * side), home, lens: { key, a, b, cos, side, aspect, tan, far, back: UP * cos / sin, slice } });
    aim();
    return frame;
  }
  fit();
  /** Somebody at x, z walks out of the picture: it goes with him, softly, and comes back when he does. Without dt: at once. */
  function follow(x, z, dt = Infinity) {
    const p = page(x, z), { a, b, cos, side, far: D } = frame.lens, sh = frame.shift, t = p.x - frame.home.x, u = p.y - frame.home.y;
    const lo = -(b + .04) * D, hi = (a + .1) * D, v = Math.max(lo, Math.min(hi, u)), half = (D - v * cos) * side * (frame.lens.slice ? .22 : .86), k = 1 - Math.exp(-dt * 4.5);
    const slice = frame.lens.slice, most = slice ? Math.max(0, (box.w - slice) / 2) : Infinity;   /* a window over a row does not go past its ends */
    sh.x += (Math.max(-most, Math.min(most, t - Math.max(-half, Math.min(half, t)))) - sh.x) * k; sh.y += (u - v - sh.y) * k;
    if (Math.abs(sh.x) < .004) sh.x = 0; if (Math.abs(sh.y) < .004) sh.y = 0;
    aim();
  }
  return {
    face, r, s, y, size, alphabet, states, layout: plan, box, post: stand, page, world, frame, fit, focus, lower, alone, follow, on, label: id => labels.get(id) ?? null, tags, marks, posts, track, stands, crossed,
    near: !!machine.near, down: new Set(machine.down ?? []), words, rows: two ? 2 : 1, sign: l => machine.signs?.[l] ?? l,
    drawing: { states: flat, alphabet, r, turn: TURN },
    rails, way, socket, seat, path, disc, tread, foot, land,
    plate: (from, letter, to, letters = [letter]) => rail(from, to, letters).plates[letter],
    mark: id => by(id)?.mark ?? null, state: by,
    inside: (x, z, m = 0) => { const p = page(x, z); return Math.abs(p.x - box.x) < box.w / 2 + m && Math.abs(p.y - box.y) < box.h / 2 + m; }
  };
}
