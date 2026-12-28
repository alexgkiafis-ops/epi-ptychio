/* The working mill, without a scene. drive() asks beforeDrive once before moving the rider. The fifteen
   rafts, the child, the water and the view from the plain all use the same angle. The jump and splash
   are ordinary gravity. Only the little step across the gap aims for where a bucket WILL be. */
import { box, poly, raft, turned } from '../../../engine/physics.js';
import { act, fly, GRAVITY, push } from '../../../player/motor.js';
import { BOARD, CHANNEL, CISTERN, DECK, GAP, LEVEL, LONG, MOUTH, RATE, SLIDE, SPANS, WATER, WHEEL, bucket, downhill, downstream, flume, here, local, mix, phase, sections, wade } from '../land/far/mill.js';
import { ground } from './ground.js';

export const trough = sections(CHANNEL), start = trough.at(-2), end = trough.at(-1), run = Math.hypot(end.x - start.x, end.z - start.z);
export const across = (s, w = 0) => [start.x + (s * Math.sin(end.yaw) - w * Math.cos(end.yaw)), start.z + s * Math.cos(end.yaw) + w * Math.sin(end.yaw)];
/* The last two metres are open onto the apron. A runner turning for the slide cuts this corner. */
export function lip(q, w, h = 0) {
  const [x, y, z] = q.at(w, h);
  return q === end ? [x - 2 * Math.sin(q.yaw), y, z - 2 * Math.cos(q.yaw)] : [x, y, z];
}
export const TREADS = Array.from({ length: 10 }, (_, i) => [19 - .46 * i, DECK - (9 - i) * .16]);
/* The wheel for the lens of whoever stands beside it: as wide at every height as it is there. Their feet know nothing of it, for them there are the trays. */
const DISC = [[-.7, 3, 8.9], [3, 6, 11.3], [6, 17.6, 12.8], [17.6, 20.6, 11.3], [20.6, 23.7, 8.9]];
const hidden = { cam: false }, air = { ...hidden, air: true }, wood = { ...hidden, surface: 'wood' };
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
const STEP = .38, TAKE = .63, TIP = Math.PI + .045, NINE = 9;
/* The first slide: seconds from under the wheel to the cistern, how much of its speed it has at the beginning, where it lets go of him (metres before its end), and how often the water is heard. */
const TEN = 10, SLOW = .36, OUT = LONG - 1.6, FROM = wade(...here(3.2, -4.4)), HISS = 1.35;
/* The floor of the channel goes down in steps of two or three centimetres: nobody feels them, and nobody floats. */
const TREAD = .026;
const still = { x: 0, z: 0 };

const STREAM = 2.2;   /* m/s that the water takes along whoever only stands in it */

export function createRide({ clock = phase, sound = () => {} } = {}) {
  const solids = [], rafts = [], world = { solids, rafts, floor: -.7, ground, beforeDrive, passenger, surface: (s, x, z) => s?.surface ?? (ground(x, z) < WATER ? 'wet' : 'soil') };
  const wall = (...a) => solids.push(box(...a, -2, 60, air));
  wall(-88, 115, -50, -48); wall(-88, 115, 52, 54);
  solids.push(box(114, 116, -49, 53, -2, 60));
  wall(-88.1, -87.6, -49, 18.45); wall(-88.1, -87.6, 21.55, 53); wall(-93, -92, 18, 22);
  for (const z of [18.2, 21.8]) wall(-92, -87.6, z - .25, z + .25);
  solids.push(box(-92, -87.5, 18.45, 21.55, .4, 1.08, wood), box(-45, -31, 32.4, 35.6, .75, 1.22, wood));
  for (const z of [32.4, 35.6]) solids.push(box(-45, -31, z - .1, z + .1, 1.22, 1.93, wood));
  const beam = (a, b, c, d, low, high, extra = wood) => solids.push(turned(...here((a + b) / 2, (c + d) / 2), b - a, d - c, WHEEL.yaw, low, high, extra));
  for (const [v, h] of TREADS) beam(BOARD - 1.55, BOARD + 1.55, v - .46, v, -.3, h);
  beam(BOARD - 1.55, BOARD + 1.55, 3.9, 14.4, 2.27, DECK);
  beam(-11.5, -3.4, 1.12, 4, 2.27, DECK);
  for (const u of [BOARD - 1.55, BOARD + 1.55]) beam(u - .08, u + .08, 3.9, 14.5, DECK, DECK + .69);
  for (const [u, w] of [[-11.5, BOARD - 1.45], [BOARD + 1.45, -3.4]]) beam(u, w, 1.12, 1.31, DECK, DECK + .69);
  /* The legs carry on under the boarding deck. The braces lean inwards, so each metre of
     one stands a little nearer the axle. Leave the water between them open. */
  for (const sign of [-1, 1]) {
    const u = BOARD + sign * 1.5;
    for (const z of [4, 9.2, 14.4]) beam(u - .14, u + .14, z - .14, z + .14, -.4, 2.27);
    for (const x of [u, sign < 0 ? -11.4 : -3.5]) beam(x - .12, x + .12, 1.21, 1.46, -.3, 2.27);
    const v = sign * 3.15;
    beam(-4, 4, v - .55, v + .55, 4.25, 4.72);
    for (const side of [-1, 1]) for (let i = 0; i < 14; i++) {
      const a = side * (2.55 + (5.85 - i) * Math.tan(.39));
      beam(a - .46, a + .46, v - .47, v + .47, i - .5, Math.min(12.95, i + .5));
    }
  }
  for (const y of [6.4, 13.6]) beam(-1.4, 1.7, -4.6, -4.2, y, y + .4);
  const disc = DISC.map(([low, high, half]) => turned(0, 0, 2 * half, 2.5, WHEEL.yaw, low, high, { veil: true, air: true })); solids.push(...disc);
  solids.push(box(...CISTERN, LEVEL - 1.5, LEVEL, hidden));
  beam(1.55, 2.45, -4.85, -3.95, -.3, 18, hidden); beam(-1.95, -1.25, -4.75, -4.05, -.3, 18, hidden);   /* the two posts under the channel stand in the pool */
  beam(MOUTH - .12, MOUTH + .02, -5.79, -3.01, flume(MOUTH) - .68, flume(MOUTH) + .54, hidden);
  /* Both runs use the very corners of the stone and wood in works.js. The lower one has
     no current unless he sits down. From the bank he can jump onto its rim and walk in it. */
  const slide = sections(SLIDE), below = [];   /* below: the floor and the walls of the lower one */
  for (const path of [trough, slide]) for (let i = 1; i < path.length; i++) {
    const lower = path === slide, width = lower ? 1.32 : 1.1, p = path[i - 1], q = path[i], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), n = Math.ceil((p.y - q.y) / (lower ? .18 : TREAD));
    for (let j = 0; j < n; j++) {
      const y = mix(p.y, q.y, (j + .5) / n), k = (j + .5) / n;
      const strip = (a, b, foot, head, edge = w => q.at(w)) => poly([[a, j], [a, j + 1], [b, j + 1], [b, j]].map(([w, e]) => { const [x, , z] = p.at(w), [u, , v] = edge(w); return [mix(x, u, e / n), mix(z, v, e / n)]; }), foot, head, hidden);
      const made = [strip(-width - .25, width + .25, y - .64, y), ...[-1, 1].map(s => strip(s * width, s * (width + .25), y - .12, y + .5, w => lip(q, w)))]; solids.push(...made);
      if (lower) { below.push(...made); continue; }
      const r = raft(mix(p.x, q.x, k), y, mix(p.z, q.z, k), 2.2, d / n + .18, Math.atan2(dx, dz));
      Object.assign(r, { flowX: STREAM * dx / d, flowZ: STREAM * dz / d, surface: 'wet', channel: i }); rafts.push(r);
    }
  }
  /* On the high bank one walks straight into the masonry above the capitals. Follow
     the eight chords of each arch there. Further down only a falling rider gets near it. */
  const span = run / SPANS, radius = span / 2 - 1.2;
  for (let i = 0; i <= SPANS; i++) {
    const t = i * span, under = mix(start.y, end.y, i / SPANS) - .58;
    solids.push(turned(...across(t), 2.2, 2.4, end.yaw, -.6, under), turned(...across(t), 2.58, 2.74, end.yaw, 13.55, 14.13));
    if (i === SPANS) break;
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 8, b = a + Math.PI / 8, l = radius * Math.cos(a), r = radius * Math.cos(b);
      solids.push(turned(...across(t + span / 2 - (l + r) / 2), 2.2, l - r, end.yaw, 14.1 + radius * Math.sin((a + b) / 2), under));
    }
  }
  const buckets = Array.from({ length: WHEEL.count }, (_, i) => {
    const { x, y, z } = bucket(clock() + i * GAP);
    return Object.assign(raft(x, y, z, 3, 1.8, WHEEL.yaw), { bucket: true, surface: 'wood' });
  });
  rafts.push(...buckets);
  function turn(a = clock()) {
    buckets.forEach((s, i) => {
      const q = bucket(a + i * GAP); s.to(q.x, q.y, q.z); s.a = q.a; s.u = q.u;
    });
    ride.angle = a;
  }
  /* A received position can be old by several tenths of a second. Find its place on the circle, then
     on this clock's nearest tray. Keep the two friends' separate places across and along the tray. */
  function passenger(s) {
    if (s.act === 'jump' || s.act === 'fly' || s.act === 'drift' || s.y < .45) return s;
    const [u, v] = local(s.x, s.z), h = WHEEL.y - s.y;
    if (Math.abs(v) > 1.17 || Math.abs(Math.hypot(u, h) - WHEEL.radius) > 1.8) return s;
    const near = closest(Math.atan2(-u, h)), edge = Math.sqrt(Math.max(0, WHEEL.radius ** 2 - h * h));
    const offset = Math.max(-1.4, Math.min(1.4, u - Math.sign(u) * edge));
    const [x, z] = here(near.u + offset, v);
    return { ...s, x, y: near.y, z, riding: true };
  }
  const closest = a => buckets.reduce((best, q) => Math.abs(angle(q.a - a)) < Math.abs(angle(best.a - a)) ? q : best);
  let aboard, skip, held, chute, way, bears = 0, seconds, pour, tipped, hiss, plunge, high, falling, last;
  function reset() {
    if (chute) rafts.splice(rafts.indexOf(chute), 1); stairs(true);
    aboard = skip = held = chute = way = pour = tipped = plunge = last = null; high = falling = seconds = 0; turn(); turn(ride.angle);
  }
  /* The two ways down with the water. One sits on a floor of one's own that goes along the course: { secs, first, at: seconds → where, out(m): how one leaves it }. */
  /* 28/12/2026, «on the slide I am glitching a bit as I slide down second slide». Its floor is a stair of steps up to eighteen centimetres, for whoever walks in it, and he was thrown up by every one of them. As he goes down
     with the water they are not there for him, and are again once he has come down somewhere. */
  let gone = false;
  const stairs = yes => { if (gone === !yes) return; gone = !yes; for (const s of below) { if (gone) { s.was = [s.y0, s.y1]; s.y0 = s.y1 = -1e6; } else [s.y0, s.y1] = s.was; } };
  const second = { secs: NINE, at(t) { const p = downhill(t / NINE); p.y = Math.max(p.y, ground(p.x, p.z), p.z < -2.55 ? LEVEL : 0) + .025; return p; }, out: m => push(m, -7, 1.5, -.8) };
  /* From wherever he has come down in the channel. Always the same push from the water, so whoever landed further on is a little sooner there. */
  function first({ x, y, z }) {
    const from = wade(x, z), long = OUT - from, secs = TEN * Math.min(1, .15 + .85 * long / (OUT - FROM)), o = downstream(from), dx = x - o.x, dz = z - o.z, how = k => from + long * k * (SLOW + (1 - SLOW) * k);
    return { secs, first: true, speed: t => long / secs * (SLOW + 2 * (1 - SLOW) * t / secs),
      at(t) {
        const k = t / secs, d = how(k), p = downstream(d), ahead = downstream(d + 1.2).yaw, bend = angle(ahead - downstream(d - 1.2).yaw), off = Math.exp(-t * 3), side = -.42 * bend;
        /* The bend carries him up against its outer side, and he leans into it. */
        return { x: p.x + dx * off + side * Math.cos(p.yaw), y: p.y + .025, z: p.z + dz * off - side * Math.sin(p.yaw), yaw: p.yaw, bank: -.62 * bend };
      },
      out(m) { push(m, 6.6 * Math.sin(end.yaw), 2.6, 6.6 * Math.cos(end.yaw)); plunge = true; } };
  }
  function sit(m, course) {
    const b = m.body;
    way = course; chute = raft(b.x, b.y, b.z, 1.9, 1.9); rafts.push(chute); if (!way.first) stairs(false);
    bears = way.at(0).yaw; b.floor = chute; b.vx = b.vz = 0; seconds = hiss = 0; act(m, 'sit', { secs: way.secs }); sound('rush', b);
    return still;
  }
  function rise(m) { rafts.splice(rafts.indexOf(chute), 1); chute = way = null; m.body.floor = null; m.bank = 0; act(m, null); }
  function beforeDrive(m, want, dt) {
    if (last !== m) { reset(); last = m; }
    turn();
    const b = m.body, [u, v] = local(b.x, b.z), [du, dv] = local(want.x, want.z);
    if (gone && !chute && b.grounded) stairs(true);
    const tray = b.grounded && b.floor?.bucket ? b.floor : null;
    /* Reading a book stops the feet, while the wheel still tells the time. Rejoin it here without
       giving a jump a whole minute of travel as its starting speed. */
    if (tray && Math.hypot(tray.dx, tray.dy, tray.dz) > 1) {
      b.x += tray.dx; b.y += tray.dy; b.z += tray.dz; tray.to(tray.x, tray.y, tray.z);
    }
    m.rate = !tray && b.y < WATER ? .6 : 1;
    if (chute) {
      /* Somebody has put him elsewhere meanwhile: then it goes on without him. */
      if (Math.hypot(b.x - chute.x, b.y - chute.y, b.z - chute.z) > 2.5) { rise(m); return want; }
      /* Whatever happened to him on the way, a menu, a friend, a word, he sits where the water is. */
      Object.assign(b, { x: chute.x, y: chute.y, z: chute.z, vx: 0, vy: 0, vz: 0, grounded: true, floor: chute });
      if (m.doing?.name !== 'sit') act(m, 'sit', { secs: way.secs - seconds });
      seconds += dt;
      const p = way.at(Math.min(seconds, way.secs)); bears = p.yaw;
      chute.to(p.x, p.y, p.z); m.yaw = way.first ? m.yaw + angle(p.yaw - m.yaw) * (1 - Math.exp(-dt * 9)) : p.yaw; m.bank = p.bank ?? 0;
      if (way.first && (hiss -= dt) <= 0) { const k = seconds / way.secs; hiss += HISS; sound('rapids', { gain: .45 + .55 * k, rate: .82 + .36 * k }); }
      if (seconds < way.secs) return still;
      const { out } = way;
      rise(m); out(m);
      return still;
    }
    if (!pour && !aboard && !tray && v > .3 && v < 1.68 && Math.abs(u - BOARD) < 1.7 && b.y >= DECK - .15 && b.y < DECK + 1 && dv < -.1) {
      aboard = closest(TAKE - STEP * RATE); held = true;
      fly(m, aboard, STEP, { arc: .36, pose: 'drift' });
    }
    if (aboard) {
      if (m.flight) {
        const { x, y, z } = bucket(aboard.a + (STEP - m.flight.t - dt) * RATE);
        Object.assign(m.flight, { x1: x, y1: y, z1: z });
      } else {
        const q = aboard; aboard = null;
        Object.assign(b, { x: q.x - q.dx, y: q.y - q.dy, z: q.z - q.dz, grounded: true, floor: q, vy: 0 });
        m.jumped = false; m.yaw = WHEEL.yaw + Math.PI;
      }
      return still;
    }
    /* From a tray into the channel, tipped or by a jump of his own: that is the way down. Whoever has come up on foot from the cistern walks in it. */
    if (tray) tipped = true; else if (b.y < LEVEL - .6 || b.x > 85) tipped = false;
    if (tray) {
      if (tray.a < 1.4) skip = null;
      if (want.jump && tray.a > 2.87 && tray.a < 3.8) skip = tray;
      if (tray !== skip && tray.a >= TIP && tray.a < 3.8) {
        const [x, z] = here(3.2, -4.4);
        pour = { x, z }; b.floor = null;
        push(m, 0, 2.3, 0); sound('spill', b);
      } else {
        if (held && (dv > -.25 || Math.abs(du) > .6 || want.jump)) held = false;
        if (held) return still;
      }
    }
    if (pour) {
      if (b.grounded) { pour = null; m.reel = 0; b.vx = b.vz = 0; }
      else {
        const t = Math.max(dt, (b.vy + Math.sqrt(Math.max(0, b.vy ** 2 + 2 * GRAVITY * (b.y - flume(3.2))))) / GRAVITY);
        b.vx = (pour.x - b.x) / t; b.vz = (pour.z - b.z) / t;
        return still;
      }
    }
    if (b.grounded && b.y >= LEVEL - .6 && b.y <= LEVEL + .1 && b.x > 84.5 && b.x < 89.2 && b.z >= -4.25 && b.z < -2.5 && want.z > .05) {
      return sit(m, second);
    }
    if (tipped && b.grounded && b.floor?.channel) { tipped = held = false; sound('splash', b); return sit(m, first(b)); }
    if (!tray) held = false;
    return want;
  }
  function after(m) {
    const b = m.body;
    if (!b.grounded) {
      high = Math.max(high, b.y);
      if (!falling && high - b.y > 4) { sound('dive', b); falling = true; }
    } else {
      if (plunge || !b.floor?.bucket && high - b.y > 1.1 && b.y < WATER) { sound('splash', b); plunge = false; }
      else if (high - b.y > 4 && !b.floor?.bucket && b.y >= WATER && !m.doing) {
        act(m, 'hurt', { secs: .55 }); m.doing.begun = true;
      }
      high = b.y; falling = false;
    }
  }
  /** clear(true): the lens stays out of the wheel. false: he is in it himself, and it goes where it likes (lens.js looks after it) */
  const clear = yes => { for (const s of disc) s.cam = yes ? undefined : false; };
  const ride = { world, buckets, turn, after, reset, clear, get slide() { return !!chute && !way.first; }, get pouring() { return !!pour; },
    /* which way the water runs where he sits. He himself turns to it in the first moment */ get bears() { return bears; },
    /* how fast he goes down the first one, m/s, or 0 */ get rushing() { return chute && way.first ? way.speed(seconds) : 0; } };
  reset(); return ride;
}
