/* The working mill, without a scene. drive() asks beforeDrive once before moving the rider. The fifteen
   rafts, the child, the water and the view from the plain all use the same angle. The jump and splash
   are ordinary gravity. Only the little step across the gap aims for where a bucket WILL be. */
import { box, poly, raft, turned } from '../../../engine/physics.js';
import { act, fly, GRAVITY, push } from '../../../player/motor.js';
import { BOARD, CHANNEL, CISTERN, DECK, GAP, LEVEL, RATE, SPANS, WATER, WHEEL, bucket, downhill, here, local, phase, sections } from '../land/far/mill.js';
import { ground } from './ground.js';

export const trough = sections(CHANNEL), start = trough.at(-2), end = trough.at(-1), run = Math.hypot(end.x - start.x, end.z - start.z);
export const across = (s, w = 0) => [start.x + (s * Math.sin(end.yaw) - w * Math.cos(end.yaw)), start.z + s * Math.cos(end.yaw) + w * Math.sin(end.yaw)];
/* The last two metres are open onto the apron. A runner turning for the slide cuts this corner. */
export function lip(q, w, h = 0) {
  const [x, y, z] = q.at(w, h);
  return q === end ? [x - 2 * Math.sin(q.yaw), y, z - 2 * Math.cos(q.yaw)] : [x, y, z];
}
export const TREADS = Array.from({ length: 10 }, (_, i) => [19 - .46 * i, DECK - (9 - i) * .16]);
const hidden = { cam: false }, air = { ...hidden, air: true }, wood = { ...hidden, surface: 'wood' };
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
const STEP = .38, TAKE = .63, TIP = Math.PI + .045, NINE = 9;
const still = { x: 0, z: 0 };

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
  solids.push(box(...CISTERN, LEVEL - 1.5, LEVEL, hidden));
  for (let i = 1; i < trough.length; i++) {
    const p = trough[i - 1], q = trough[i], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
    const strip = (a, b, foot, head, edge = w => q.at(w)) => poly([p.at(a), edge(a), edge(b), p.at(b)].map(([x, , z]) => [x, z]), foot, head, hidden);
    solids.push(strip(-1.35, 1.35, LEVEL - .64, LEVEL));
    for (const s of [-1, 1]) solids.push(strip(s * 1.1, s * 1.35, LEVEL - .12, LEVEL + .5, w => lip(q, w)));
    const r = raft((p.x + q.x) / 2, LEVEL, (p.z + q.z) / 2, 2.2, d + .18, Math.atan2(dx, dz));
    Object.assign(r, { flowX: 1.5 * dx / d, flowZ: 1.5 * dz / d, surface: 'wet', channel: i }); rafts.push(r);
  }
  for (let i = 0; i <= SPANS; i++) solids.push(turned(...across(i * run / SPANS), 2.2, 2.4, end.yaw, -.6, 14.1));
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
  let aboard, skip, held, chute, seconds, pour, high, falling, last;
  function reset() {
    if (chute) rafts.splice(rafts.indexOf(chute), 1);
    aboard = skip = held = chute = pour = last = null; high = falling = seconds = 0; turn(); turn(ride.angle);
  }
  function beforeDrive(m, want, dt) {
    if (last !== m) { reset(); last = m; }
    turn();
    const b = m.body, [u, v] = local(b.x, b.z), [du, dv] = local(want.x, want.z);
    const tray = b.grounded && b.floor?.bucket ? b.floor : null;
    /* Reading a book stops the feet, while the wheel still tells the time. Rejoin it here without
       giving a jump a whole minute of travel as its starting speed. */
    if (tray && Math.hypot(tray.dx, tray.dy, tray.dz) > 1) {
      b.x += tray.dx; b.y += tray.dy; b.z += tray.dz; tray.to(tray.x, tray.y, tray.z);
    }
    m.rate = !tray && b.y < WATER ? .6 : 1;
    if (chute) {
      seconds += dt;
      const p = downhill(seconds / NINE);
      chute.to(p.x, Math.max(p.y, ground(p.x, p.z), p.z < -2.55 ? LEVEL : 0) + .025, p.z); m.yaw = p.yaw;
      if (seconds < NINE) return still;
      rafts.pop(); chute = null; b.floor = null; act(m, null); push(m, -7, 1.5, -.8);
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
    if (tray) {
      if (tray.a < 1.4) skip = null;
      if (want.jump && tray.a > 2.87 && tray.a < 3.8) skip = tray;
      if (tray !== skip && tray.a >= TIP && tray.a < 3.8) {
        const [x, z] = here(3.2, -4.4);
        pour = { x, z }; b.floor = null;
        push(m, 0, 1.1, 0); sound('spill', b);
      } else {
        if (held && (dv > -.25 || Math.abs(du) > .6 || want.jump)) held = false;
        if (held) return still;
      }
    }
    if (pour) {
      if (b.grounded) { pour = null; m.reel = 0; b.vx = b.vz = 0; }
      else {
        const t = Math.max(dt, (b.vy + Math.sqrt(Math.max(0, b.vy ** 2 + 2 * GRAVITY * (b.y - LEVEL)))) / GRAVITY);
        b.vx = (pour.x - b.x) / t; b.vz = (pour.z - b.z) / t;
        return still;
      }
    }
    if (b.grounded && b.y >= LEVEL - .6 && b.y <= LEVEL + .1 && b.x > 84.5 && b.x < 89.2 && b.z >= -4.25 && b.z < -2.5 && want.z > .05) {
      chute = raft(b.x, b.y, b.z, 1.9, 1.9); rafts.push(chute);
      b.floor = chute; b.vx = b.vz = 0; seconds = 0; act(m, 'sit', { secs: NINE }); sound('rush', b);
      return still;
    }
    if (held && b.floor?.channel && dv < -.25 && Math.abs(du) < .6) {
      const yaw = trough[b.floor.channel].yaw;
      return { ...want, x: Math.sin(yaw), z: Math.cos(yaw) };
    }
    if (!tray) held = false;
    return want;
  }
  function after(m) {
    const b = m.body;
    if (!b.grounded) {
      high = Math.max(high, b.y);
      if (!falling && high - b.y > 4) { sound('dive', b); falling = true; }
    } else {
      if (!b.floor?.bucket && high - b.y > 1.1 && b.y < WATER) sound('splash', b);
      else if (high - b.y > 4 && !b.floor?.bucket && b.y >= WATER && !m.doing) {
        act(m, 'hurt', { secs: .55 }); m.doing.begun = true;
      }
      high = b.y; falling = false;
    }
  }
  const ride = { world, buckets, turn, after, reset, get slide() { return !!chute; }, get pouring() { return !!pour; } };
  reset(); return ride;
}
