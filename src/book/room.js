/* Where the arrows, the letters and the notes of a drawn automaton stand, so that no word lies on anything: no note, no letter and no name on a line, a loop, a circle or another word.
   tools/book/overlaps.mjs looks after it in every figure of the book. The circles stand where strokes.js puts them. No page. All measures are those of the svg: the radius of a circle
   is 100, and the letters are as large as basic.css says.

     room({ states, arrows, wait, stubs, start, free }) → { way(from, to), letters(arrows, d?), tags, mark, box, wrong }
         states   [{ id, x, y, loop, note }…]      arrows   [{ from, to, text }…] that are drawn      wait   those that may still come      stubs   the pieces that are asked for, as layout() has them
         clear    how far a bow stays away from a circle, in radii: 2.1 leaves room for a note     sides   [1]: it goes round on its right only, as in layout()
         way      { pts, tip, length }: straight, a loop, or in a bow round whoever stands between them, on the side where there is room
         letters  → Map of 'from>to' → { x, y }, the middle of the letters. Beside the middle of their arrow, or further along it where something is in the way
         tags     Map of id → { rows, x, first }: a note in one, two or three lines, under its circle or above it, and the height of its first line
         mark     the sign > of the start: its three points, or null         box   what all of it covers         wrong   how many words found no place. Then the rows have to move apart */
import { along, arch, bearing, ends, rim, wide } from '../ui/drawing.js';

export const R = 100, NOTE = 35, LETTER = 44, ROW = 38;
const TURN = 13, HIGH = 1.147, HIT = 100, HEAD = 30;
const key = a => `${a.from}>${a.to}`;

/* ---------- What a line of letters covers ---------- */
const LOW = /^[aceimnoprsuvwxyzαγεηικμνοπρςστυχω,. :]*$/, FOOT = /[gjpqyβγζηθμξρφχψς,;(){}Q]/;
const ink = (text, x, y, size) => { const w = wide(text, size) / 2; return { x0: x - w, x1: x + w, y0: y - (LOW.test(text) ? .56 : .75) * size, y1: y + (FOOT.test(text) ? .2 : .02) * size }; };
const touch = (a, b, mx, my) => a.x0 < b.x1 + mx && b.x0 < a.x1 + mx && a.y0 < b.y1 + my && b.y0 < a.y1 + my;
/** How near two of them stand side by side, from 0 (as far as `wide` or more) to 1: what stands in one line is read as one. */
const nearby = (a, b, wide, my = 0) => a.y0 < b.y1 + my && b.y0 < a.y1 + my ? Math.max(0, 1 - Math.max(0, a.x0 - b.x1, b.x0 - a.x1) / wide) : 0;
const off = (b, x, y) => Math.max(b.x0 - x, x - b.x1, b.y0 - y, y - b.y1);
const gap = (b, x, y) => Math.hypot(Math.max(b.x0 - x, x - b.x1, 0), Math.max(b.y0 - y, y - b.y1, 0));
const dense = pts => { const out = []; for (let i = 1; i < pts.length; i++) { const [[x, y], [u, v]] = [pts[i - 1], pts[i]], n = Math.ceil(Math.hypot(u - x, v - y) / 9) || 1; for (let j = i > 1 ? 1 : 0; j <= n; j++) out.push([x + (u - x) * j / n, y + (v - y) * j / n]); } return out; };
const long = pts => { let n = 0; for (let i = 1; i < pts.length; i++) n += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return n; };

/* ---------- The arrows ---------- */
/** The two strokes at the end of a line. */
const point = (pts, length) => { const e = along(pts, length), b = along(pts, Math.max(0, length - R * .2)), a = Math.atan2(e.y - b.y, e.x - b.x), p = t => [e.x - Math.cos(a + t) * HEAD, e.y - Math.sin(a + t) * HEAD]; return [p(.48), [e.x, e.y], p(-.48)]; };
function ways(states, looped, clear, sides) {
  const by = new Map(states.map(s => [s.id, s])), done = new Map(), bows = [];
  const blocked = (pts, others, wide) => dense(pts).some(([x, y]) => others.some(o => Math.hypot(x - o.x, y - o.y) < R * wide || o.top && Math.hypot(x - o.top.x, y - o.top.y) < R * (HIGH / 2 + .3)));
  return (from, to) => {
    const k = `${from}>${to}`, a = by.get(from), b = by.get(to); if (done.has(k) || !a || !b) return done.get(k) ?? null;
    let pts, side = 1;
    if (a === b) pts = arch(a, a.loop, R);
    else {
      const e = ends(a, b, R, TURN), others = states.filter(s => s !== a && s !== b).map(o => ({ x: o.x, y: o.y, top: looped(o.id) && rim(o, o.loop, R * (1 + HIGH / 2)) }));
      pts = [[e.x0, e.y0], [e.x1, e.y1]];
      if (blocked(pts, others, 1.3)) {
        const l = Math.hypot(b.x - a.x, b.y - a.y), nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l, tries = [];
        const bend = bow => { const c = { x: (a.x + b.x) / 2 + nx * 2 * bow, y: (a.y + b.y) / 2 + ny * 2 * bow }, p = rim(a, bearing(a, c), R), q = rim(b, bearing(b, c), R); return Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = 1 - t; return [u * u * p.x + 2 * u * t * c.x + t * t * q.x, u * u * p.y + 2 * u * t * c.y + t * t * q.y]; }); };
        /* On its right, as far out as it takes, or on its left if that is much nearer. Never where the way back lies already. */
        for (const s of sides) for (const wide of [clear, 1.3, 1.12]) { let found = null; for (let bow = .5; bow < 5 && !found; bow += .2) { const line = bend(s * bow * R); if (!blocked(line, others, wide)) found = { line, s, cost: bow + (s < 0 ? 1 : 0) + (wide < clear ? .4 : 0) + (bows.some(o => o.from === to && o.to === from && o.s === -s) ? 9 : 0) }; } if (found) { tries.push(found); break; } }
        const best = tries.sort((p, q) => p.cost - q.cost)[0]; if (best) { pts = best.line; side = best.s; bows.push({ from, to, s: side }); }
      }
    }
    const length = long(pts), tip = point(pts, length), dots = [...dense(pts), ...dense(tip)], xs = dots.map(p => p[0]), ys = dots.map(p => p[1]), way = { pts, tip, side, loop: a === b, length, dots, area: { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) } }; done.set(k, way); return way;
  };
}

/* ---------- The letters ---------- */
/** Every place for the letters of an arrow, the best first if nothing were in the way. */
function besides(way, a, text) {
  const h = 50, w = Math.max(h, Math.min(([...text.replace(/, /g, '')].length * 1.1 - .14) * 42, wide(text, LETTER) + 24)), out = [], put = (x, y, cost) => out.push({ x, y, cost, box: ink(text, x, y + 14, LETTER) });
  if (way.loop) {
    const u = rim({ x: 0, y: 0 }, a.loop, 1);
    for (const [k, c] of [[.5, 0], [.45, 1], [.55, 1], [.4, 2], [.6, 2]]) put(a.x + u.x * R * (1 + HIGH * k), a.y + u.y * R * (1 + HIGH * k), c);
    const d = R * (1 + HIGH) + 12 + Math.abs(u.x) * w / 2 + Math.abs(u.y) * 24; put(a.x + u.x * d, a.y + u.y * d, 6);
    for (const s of [1, -1]) put(a.x + u.x * R * 1.7 - u.y * s * (R * .8 + w / 2), a.y + u.y * R * 1.7 + u.x * s * (R * .8 + 24), 12);
    return out;
  }
  for (const t of [.5, .42, .58, .35, .65, .28, .72, .22, .78, .17, .83]) for (const s of [1, -1]) for (const more of [0, 8, 16, 26]) {
    const p = along(way.pts, way.length * t), nx = -p.dy * s * way.side, ny = p.dx * s * way.side, d = 10 + more + Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2;
    put(p.x + nx * d, p.y + ny * d, Math.abs(t - .5) * 30 + (s < 0 ? 8 : 0) + more / 4);
  }
  return out.sort((p, q) => p.cost - q.cost);
}

/* ---------- The notes ---------- */
/* A line never ends in «σε», «δεν» or «ένα», and never begins with the sign that belongs to the word before it. */
const ON = /^(ο|η|οι|το|τα|τη|την|τον|του|της|των|σε|με|ή|και|δεν|μη|μην|από|για|ως|στο|στα|στη|στην|στον|ένα|μία)$/i, SIGN = /^[^α-ωά-ώ]+$/i;
const phrases = note => (String(note).match(/(?:\{[^}]*\}|\([^)]*\)|\S)+/g) ?? []).reduce((all, w) => { const last = all.at(-1); if (last && (ON.test(last.split(' ').at(-1)) || w === 'ή' && last.length < 5 || SIGN.test(w) && !/[,:]$/.test(last) || SIGN.test(last))) all[all.length - 1] += ` ${w}`; else all.push(w); return all; }, []);
/** A note in so many lines, as narrow as it gets, or null. */
function broken(note, rows) {
  const p = phrases(note); let best = null;
  const cut = (from, done) => {
    if (done.length < rows - 1) { for (let i = from + 1; i < p.length; i++) cut(i, [...done, p.slice(from, i).join(' ')]); return; }
    const all = [...done, p.slice(from).join(' ')], w = Math.max(...all.map(t => wide(t, NOTE))); if (from < p.length && (!best || w < best.w)) best = { rows: all, w };
  };
  cut(0, []); return best;
}
/** Every place that a note may have, with what is wrong about it: HIT for each thing that it lies on, and little for what is only less beautiful. */
function unders(s, states, { dots, words, asks, core }) {
  const near = dots.filter(([x, y]) => Math.abs(x - s.x) < 420 && Math.abs(y - s.y) < 340), others = states.filter(o => o.id !== s.id), out = [];
  /* His own ground ends half way to the next circle of the row: a note that lies closer to somebody else is read as his. */
  const next = others.filter(o => Math.abs(o.y - s.y) < 150).map(o => (o.x + s.x) / 2), left = Math.max(-Infinity, ...next.filter(x => x < s.x)), right = Math.min(Infinity, ...next.filter(x => x > s.x));
  let was = Infinity;
  for (const n of [1, 2, 3]) {
    const b = broken(s.note, n); if (!b || b.w > .8 * was) continue;
    was = b.w;
    for (const side of [1, -1]) for (let i = 0; i <= 2 * Math.ceil((b.w / 2 + R) / 12); i++) {
      const dx = Math.ceil(i / 2) * 12 * (i % 2 ? 1 : -1), x = s.x + dx, first = side > 0 ? s.y + 156 : s.y - 134 - (n - 1) * ROW, lines = b.rows.map((t, i) => ({ ...ink(t, x, first + i * ROW, NOTE), y0: first + i * ROW - .75 * NOTE }));
      const far = c => Math.min(...lines.map(r => gap(r, c.x, c.y))) - c.r, x0 = x - b.w / 2, x1 = x + b.w / 2;
      const crossed = near.reduce((n, [x, y]) => n + lines.some(r => off(r, x, y) < 10), 0), beside = words.reduce((n, w) => n + Math.max(...lines.map(r => nearby(r, w, 60))), 0);
      const hits = words.filter(w => lines.some(r => touch(r, w, 20, 11))).length + asks.filter(c => far(c) < 8).length + 3 * states.filter(o => far({ ...o, r: R }) < 8).length + +(crossed > 0);
      const spill = Math.max(0, core.x0 - x0, x1 - core.x1), over = Math.max(0, left - x0, x1 - right), close = others.reduce((n, o) => n + Math.max(0, 60 - far({ ...o, r: R })), 0);
      out.push({ rows: b.rows, x, first, lines, hits, cost: HIT * hits + crossed + spill / 60 + over / 20 + close / 6 + 4 * beside + Math.max(0, b.w - 330) / 60 + Math.abs(dx) / b.w + (side < 0 ? .15 : 0) + [0, .35, .9][n - 1] });
    }
  }
  return out;
}

/** Each takes the best place that the others leave, and again, until nobody moves. lists: for each its places, { cost, … }. pair(a, b): what two of them cost each other, HIT if one
    lies on the other. → the places, and how many are wrong */
function settle(lists, pair) {
  const at = lists.map(() => null), worth = (c, i) => { let n = c.cost; for (let j = 0; j < at.length; j++) if (j !== i && at[j]) n += pair(c, at[j]); return n; };
  for (let turn = 0, moved = true; moved && turn < 6; turn++) {
    moved = false;
    lists.forEach((list, i) => { let best = at[i], cost = best ? worth(best, i) - .01 : Infinity; for (const c of list) { const v = c.cost < cost ? worth(c, i) : Infinity; if (v < cost) { best = c; cost = v; } } if (best !== at[i]) { at[i] = best; moved = true; } });
  }
  return { at, wrong: at.reduce((n, c, i) => n + (c && worth(c, i) >= HIT), 0) };
}

export function room({ states, arrows, wait = [], stubs = [], start = null, free = false, clear = 2.1, sides = [1, -1] }) {
  const all = [...arrows, ...wait], loops = new Set(all.filter(a => a.from === a.to).map(a => a.from)), way = ways(states, id => free || loops.has(id), clear, sides), by = new Map(states.map(s => [s.id, s]));
  const asks = stubs.map(t => t.ask), pieces = stubs.flatMap(t => dense(t.pts));
  /* The letter of a piece that is asked for stays where layout() has put it, unless somebody stands there: two pieces of one circle leave it side by side. */
  const dotted = list => list.map(a => way(a.from, a.to).dots), drawn = dotted(arrows), may = dotted(wait), given = settle(stubs.map((t, i) => {
    const text = t.letter || 'ε', length = long(t.pts), w = wide(text, LETTER), places = [{ x: t.label.x, y: t.label.y, cost: 0 }], rest = [...drawn, ...stubs.filter((_, j) => j !== i).map(o => dense(o.pts))];
    for (const k of [.5, .38, .62, .26, .74, .14, .86]) for (const s of [1, -1]) for (const more of [0, 8, 18, 30]) { const p = along(t.pts, length * k), nx = -p.dy * s, ny = p.dx * s, d = 10 + more + Math.abs(nx) * w / 2 + Math.abs(ny) * 25; places.push({ x: p.x + nx * d, y: p.y + ny * d, cost: 1 + Math.abs(k - .5) * 10 + more / 8 }); }
    return places.map(p => { const box = ink(text, p.x, p.y + 14, LETTER), hits = [dense(t.pts).some(([x, y]) => off(box, x, y) < 4), rest.some(l => l.some(([x, y]) => off(box, x, y) < 5)), states.some(o => gap(box, o.x, o.y) < R + 4), asks.some(o => gap(box, o.x, o.y) < o.r + 4)].filter(Boolean).length, near = may.filter(l => l.some(([x, y]) => off(box, x, y) < 5)).length; return { ...p, box, cost: p.cost + HIT * hits + 12 * near }; });   /* an arrow that may come is worse to stand on than nothing, and better than another letter */
  }), (p, q) => touch(p.box, q.box, 8, 5) ? HIT : 0);
  stubs.forEach((t, i) => { t.label = { ...t.label, x: given.at[i].x, y: given.at[i].y }; });
  const named = stubs.map(t => ink(t.letter || 'ε', t.label.x, t.label.y + 14, LETTER));
  /* The sign of the start stays where layout() saw it, unless a bow goes there now. */
  const s = start && by.get(start.id), shape = deg => { const tip = rim(s, deg, R * 1.02), arm = t => { const p = rim(tip, deg + t, R * .62); return [p.x, p.y]; }; return [arm(35), [tip.x, tip.y], arm(-35)]; }, lines = all.map(a => way(a.from, a.to).dots);
  const good = pts => dense(pts).every(([x, y], i) => (i % 2 || lines.every(l => l.every(p => Math.hypot(p[0] - x, p[1] - y) > 16))) && states.every(o => o === s || Math.hypot(o.x - x, o.y - y) > R + 8) && named.every(b => off(b, x, y) > 6));
  const mark = s ? [start.deg, ...Array.from({ length: 24 }, (_, i) => 270 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 15)].map(shape).find(good) ?? shape(start.deg) : null, sign = mark ? dense(mark) : [];

  /** tags: notes that stand already, and view: what is seen. For whoever draws on a sheet that is made. */
  function letters(list, { tags = null, view = null } = {}) {
    const lined = list.map(a => way(a.from, a.to)), notes = tags ? [...tags.values()].flatMap(t => t.lines) : [];
    const lists = list.map((a, i) => {
      const w = lined[i], found = []; let clear = 0;
      for (const c of besides(w, by.get(a.from), a.text)) {
        const b = c.box; let n = 0, mine = Infinity, other = Infinity;
        for (const [x, y] of w.dots) mine = Math.min(mine, off(b, x, y));
        lined.forEach((l, j) => { const r = l.area; if (j === i || r.x0 > b.x1 + 40 || r.x1 < b.x0 - 40 || r.y0 > b.y1 + 40 || r.y1 < b.y0 - 40) return; let d = Infinity; for (const [x, y] of l.dots) { const o = off(b, x, y); if (o < d) d = o; } if (d < 6) n++; if (d < other) other = d; });
        if (mine < (w.loop ? 4 : 7)) n++;
        for (const o of states) if (gap(b, o.x, o.y) < R + 5) n++;
        for (const o of asks) if (gap(b, o.x, o.y) < o.r + 5) n++;
        for (const o of [...named, ...notes]) if (touch(b, o, 8, 6)) n++;
        if (sign.some(([x, y]) => off(b, x, y) < 6) || pieces.some(([x, y]) => off(b, x, y) < 6)) n++;
        if (view && (b.x0 - 6 < view.x || b.y0 - 6 < view.y || b.x1 + 6 > view.x + view.w || b.y1 + 6 > view.y + view.h)) n++;
        const doubt = other < mine + 4;   /* closer to another arrow than to its own */
        found.push({ ...c, cost: c.cost + HIT * n + (doubt ? 12 : 0) }); if (!n && !doubt && ++clear > 9) break;   /* enough to choose from */
      }
      return found;
    }), { at, wrong } = settle(lists, (p, q) => touch(p.box, q.box, 10, 6) ? HIT : 6 * nearby(p.box, q.box, 40, 22));
    return Object.assign(new Map(list.map((a, i) => [key(a), at[i]])), { wrong });
  }
  const set = letters(all), noted = states.filter(s => s.note), dots = [...lines.flat(), ...sign, ...pieces], xs = [...dots.map(p => p[0]), ...states.flatMap(s => [s.x - R, s.x + R])];
  const core = { x0: Math.min(...xs), x1: Math.max(...xs) }, placed = settle(noted.map(s => unders(s, states, { dots, words: [...[...set.values()].map(c => c.box), ...named], asks, core })), (a, b) => a.lines.some(p => b.lines.some(q => touch(p, q, 18, 12))) ? HIT : 4 * Math.max(...a.lines.flatMap(p => b.lines.map(q => nearby(p, q, 70)))));
  const tags = new Map(noted.map((s, i) => [s.id, placed.at[i]]));
  const box = { x0: core.x0, x1: core.x1, y0: Infinity, y1: -Infinity }, grow = (x0, y0, x1, y1) => { box.x0 = Math.min(box.x0, x0); box.y0 = Math.min(box.y0, y0); box.x1 = Math.max(box.x1, x1); box.y1 = Math.max(box.y1, y1); };
  for (const s of states) grow(s.x - R, s.y - R, s.x + R, s.y + R);
  for (const [x, y] of dots) grow(x, y, x, y);
  for (const b of [...[...set.values()].map(c => c.box), ...named, ...[...tags.values()].flatMap(t => t.lines), ...asks.map(c => ({ x0: c.x - c.r, x1: c.x + c.r, y0: c.y - c.r, y1: c.y + c.r }))]) grow(b.x0, b.y0, b.x1, b.y1);
  return { way, letters, set, tags, mark, box: { x: box.x0, y: box.y0, w: box.x1 - box.x0, h: box.y1 - box.y0 }, wrong: set.wrong + placed.wrong + given.wrong };
}
