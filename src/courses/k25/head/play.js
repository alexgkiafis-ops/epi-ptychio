/* What one does inside a head, without any three.js, so that the tests can walk through it (docs/places/opening.md, 2.5 and 3).

   plan(door)          where everything stands: { discs: [{ id, i, x, z, loops, reels: { a: { deg, x, z }, b }, hook: { deg, x, z } }], start, tube: { x, z },
                       disc(id), path(from, letter, to) }
   path                { id: 'quiet-a', from, letter, to, loop, length, pts: [[x, z], …], out, in, half }: the middle line of a bridge, from kerb to kerb
   stub(plan, from, letter)   the one plank of a bridge that is not tied: a path that sticks out beside its reel, and ends at STUB
   point(path, s, o)   { x, z, dx, dz } after s metres of it: where, and which way it goes. Fills o if there is one
   stand(plan, body)   the disc under somebody, or null
   aside(disc)         a place on it that is in nobody's way: { x, z }
   aim(plan, from, x, z, wanted)   to which disc one flies who pushes that way (3.4). wanted: discs where something blinks. null: nobody is there
   keepIn(disc, body)  the kerb: nobody walks over it. true if he leans on it
   mouth(ways, disc, body, x, z)   which of these paths begins where he leans outwards, or null
   ride(on, x, z, dt, speed)  one step along a bridge. on: { path, s, v, end }: end is where it stops short, if it does
   comes(door, m, word)      what comes of a word in this mind: run() of mind.js and { word, says, kind: null | 'hole' | 'opened' | 'shut' }
   customer(door, m, words)  the first of the queue that comes out wrong, or null if this mind is right for every word there is
   steps(m, word)      the bridges it takes: [{ from, letter, to }]
   pace(i)             seconds for one knock of the i-th word
   createClock()       { wait(secs, each), until(f), tick(dt), cut() }: promises that go by the time of the game. After cut() none of the old ones is ever kept */
import { judge, run, step } from '../doors/mind.js';

export const R = 1.7, THICK = .5, FEET = 1.34;   /* a disc, and how far from its middle the pigeon can stand */
export const FACE = { near: { z: -8.5, y: 1.5 }, far: { z: -14.5, y: 2.5 }, eye: 4.2, r: 3, mouth: 1.5 };   /* y: of the eyes. mouth: below them */
export const STUB = .75, SLICES = 7;
const TURN = 13, D = Math.PI / 180, MOUTH = 19;

/* ---------- Where things stand ---------- */
export const rim = (c, deg, r = R) => ({ deg, x: c.x + Math.sin(deg * D) * r, z: c.z - Math.cos(deg * D) * r });
const bearing = (a, b) => (Math.atan2(b.x - a.x, a.z - b.z) / D + 360) % 360;
const apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);

export function plan(door) {
  const discs = door.moods.map((m, i) => {
    const c = { id: m.id, i, x: m.at[0], z: m.at[1] }, on = m.rim, reels = Object.fromEntries(door.alphabet.map(l => [l, rim(c, on.reels[l])]));
    return { ...c, loops: on.loops, reels, hook: rim(c, on.hook) };
  });
  const disc = id => discs.find(d => d.id === id), start = disc(door.start);
  return {
    discs, disc, start, tube: rim(start, 180, 1.1),
    path(from, letter, to) {
      const a = disc(from), b = disc(to), loop = from === to;
      let pts, out, back;
      if (loop) {
        [out, back] = a.loops[letter];
        /* An arch outside the kerb, with both feet on it. The one of b fits under the one of a. */
        const mid = (out + back) / 2, wide = back - out, high = wide > 40 ? 1.95 : .85, n = 14;
        pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n * Math.PI, p = rim(a, mid - wide / 2 * Math.cos(t), R + high * Math.sin(t) ** .75); return [p.x, p.z]; });
      } else {
        const way = bearing(a, b);
        out = (way + TURN) % 360; back = (way + 180 - TURN) % 360;
        const p = rim(a, out), q = rim(b, back);
        pts = [[p.x, p.z], [q.x, q.z]];
      }
      let length = 0;
      for (let i = 1; i < pts.length; i++) length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      return { id: `${from}-${letter}`, from, letter, to, loop, length, pts, out, in: back, half: loop ? .25 : .35 };
    }
  };
}

/** It points nowhere in particular: where the bridge should lead is not ours to say. */
export function stub(plan, from, letter) {
  const d = plan.disc(from), { deg } = d.reels[letter], a = rim(d, deg), b = rim(d, deg, R + 2);
  return { id: `${from}-${letter}`, from, letter, to: null, loop: false, length: 2, pts: [[a.x, a.z], [b.x, b.z]], out: deg, in: deg, half: .35 };
}

export function point(path, s, o = {}) {
  const { pts } = path;
  let i = 1, left = Math.max(0, Math.min(path.length, s));
  for (; i < pts.length - 1; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (left <= l) break; left -= l; }
  const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], l = Math.hypot(x1 - x0, z1 - z0);
  o.dx = (x1 - x0) / l; o.dz = (z1 - z0) / l; o.x = x0 + o.dx * left; o.z = z0 + o.dz * left;
  return o;
}

export const stand = (plan, b) => plan.discs.find(d => Math.hypot(b.x - d.x, b.z - d.z) < R + .1) ?? null;

/** Where somebody stands on a disc without being in the way of its hook, its reels and whoever lands in the middle. */
export function aside(d) {
  const taken = [d.hook.deg, 180, ...Object.values(d.reels).map(r => r.deg)], room = deg => Math.min(...taken.map(t => apart(t, deg)));
  let best = 0;
  for (let deg = 0; deg < 360; deg += 15) if (room(deg) > room(best)) best = deg;
  return rim(d, best, 1.1);
}

export function aim(plan, from, x, z, wanted = []) {
  const way = Math.atan2(x, -z) / D;
  const near = plan.discs.filter(d => Math.hypot(d.x - from.x, d.z - from.z) > R + .1).map(d => ({ d, off: apart(way, bearing(from, d)) })).sort((a, b) => a.off - b.off);
  if (!near.length || near[0].off > 60) return null;
  const tie = near.filter(n => n.off - near[0].off < 10);
  return (tie.find(n => wanted.includes(n.d.id)) ?? (tie.length > 1 ? tie.sort((a, b) => b.d.x - a.d.x)[0] : near[0])).d;
}

/* ---------- Feet ---------- */
export function keepIn(d, b) {
  const dx = b.x - d.x, dz = b.z - d.z, far = Math.hypot(dx, dz);
  if (far <= FEET) return far > FEET - .06;
  const nx = dx / far, nz = dz / far, out = b.vx * nx + b.vz * nz;
  b.x = d.x + nx * FEET; b.z = d.z + nz * FEET;
  if (out > 0) { b.vx -= nx * out; b.vz -= nz * out; }
  return true;
}

export function mouth(ways, d, b, x, z) {
  const dx = b.x - d.x, dz = b.z - d.z, far = Math.hypot(dx, dz), l = Math.hypot(x, z);
  if (far < FEET - .25 || l < .1 || (dx * x + dz * z) / far / l < .45) return null;
  const at = Math.atan2(dx, -dz) / D;
  let best = null, min = MOUTH;
  for (const p of ways) { const off = apart(at, p.out); if (off < min) { min = off; best = p; } }
  return best;
}

const p = {};
/** Any push that is not backwards goes forward, so an arch is walked without steering. Returns 'there', 'gap', 'back' (off it again, where it begins) or null. */
export function ride(on, x, z, dt, speed) {
  point(on.path, on.s, p);
  const l = Math.min(1, Math.hypot(x, z)), along = l > .1 ? (x * p.dx + z * p.dz) / Math.hypot(x, z) : 0;
  /* Whoever lets go on the last plank still arrives. */
  const want = l > .1 ? (along > -.45 ? Math.max(along, .75) : -.8) * speed : on.end === undefined && on.s > on.path.length - .6 ? speed / 2 : 0;
  on.v += Math.max(-40 * dt, Math.min(40 * dt, want - on.v));
  on.s = Math.max(.05, on.s + on.v * dt);
  if (on.v < 0 && on.s <= .05) return 'back';
  if (on.end !== undefined && on.s >= on.end) { on.s = on.end; return 'gap'; }
  if (on.s >= on.path.length) { on.s = on.path.length; return 'there'; }
  return null;
}

/* ---------- The queue ---------- */
export function comes(door, m, word) {
  const r = run(m, word), says = door.rule.test(word);
  return { ...r, word, says, kind: r.fell ? 'hole' : r.opens === says ? null : r.opens ? 'opened' : 'shut' };
}
export function customer(door, m, words) {
  for (const w of words) { const c = comes(door, m, w); if (c.kind) return c; }
  const j = judge(door, m);
  return j ? comes(door, m, j.word) : null;
}
export const same = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
export const pace = i => i < 3 ? .6 : i < 7 ? .3 : .15;
/* to: null for the bridge that is not there. */
export const steps = (m, word) => { const out = []; let q = m.start; for (const c of word) { const to = step(m, q, c); out.push({ from: q, letter: c, to }); if (to === null) break; q = to; } return out; };

/* ---------- Time ---------- */
export function createClock() {
  let on = [];
  const add = w => new Promise(ok => { w.ok = ok; on.push(w); });
  return {
    /** each(k): on every frame, k from 0 to 1, and always 1 in the end */
    wait: (secs, each) => { let t = 0; return add({ tick(dt) { t += dt; each?.(t < secs ? t / secs : 1); return t >= secs; } }); },
    until: f => f() ? Promise.resolve() : add({ tick: () => !!f() }),
    tick(dt) { for (const w of [...on]) if (on.includes(w) && w.tick(dt)) { on = on.filter(x => x !== w); w.ok(); } },
    cut() { on = []; }
  };
}
