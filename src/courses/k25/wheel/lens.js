/* Where the picture is taken from while he rides. The wheel is solid («while on the wheel the wheel becomes transparent a bit cause of camera», the user, 26/12/2026), so it is the lens
   that has to keep out of the wood, and to see him past it. No three.js: the tests ride with it for whole laps.

     hides({ x, y, z }, { x, y, z }, a) → 0 to 5    how many of five points of him, who stands there, are behind wood for an eye there, when the wheel stands at a (ride.angle)
     inWood({ x, y, z }, a, pad)                    is that point in the wood, or nearer to it than so many metres?
     within(p), through(p, q)                       is it in the wheel, and does one look through it from the one to the other?
     createView() → { step(c, who, seat, dt, a), rest() }
         step    in every frame that he is in a tray. c: the camera that follows (engine/camera.js), and only its yaw is touched. who: his feet. seat: where on the circle his tray is
                 Left alone it goes round the outside of the wheel and looks from beyond the rim over the plain, the village and the sea. As soon as he turns the camera himself it is his, and it
                 gives way only where it would stand in the wood, or where he would be behind a beam for longer than a moment: a little to the side, as slowly as a head turns */
import { EYE } from '../../../engine/camera.js';
import { GAP, RATE, TAU, WHEEL, bucket, here, local } from '../land/far/mill.js';

const RIMS = 1.07, TRAY = { u: 1.54, low: -.28, high: .47, v: .97 }, COS = Math.cos(.39), SIN = Math.sin(.39);
const POINTS = [[0, .55], [0, .85], [0, 1.15], [-.17, .85], [.17, .85]];
/** On the disc of one rim, by its middle: a spoke, one of the two rings, the nave? */
function onRim(u, h, a, pad) {
  const rho = Math.hypot(u, h); if (rho > 12 + pad) return false;
  if (rho < 1.82 + pad) return true;
  const turn = Math.atan2(-u, -h) - a, off = Math.abs(turn - Math.round(turn / GAP) * GAP), along = rho * Math.cos(off), board = rho * Math.cos(GAP / 2 - off);
  return along < 11.57 + pad && rho * Math.sin(off) < .22 + pad || Math.abs(board - 11.41) < .29 + pad || Math.abs(board - 8.4) < .2 + pad;
}
/** On the trestle beside it. h: over the axle. */
function onLeg(u, h, pad) {
  const dy = h + WHEEL.y - 5.85;
  for (const s of [-1, 1]) { const du = u - 2.55 * s; if (Math.abs(du * COS + dy * SIN * s) < .42 + pad && Math.abs(dy * COS - du * SIN * s) < 7.5 + pad) return true; }
  return Math.abs(u) < 4 + pad && Math.abs(dy + 1.36) < .24 + pad;
}
const tray = (i, a) => { const t = a + i * GAP; return [-Math.sin(t) * WHEEL.radius, -Math.cos(t) * WHEEL.radius]; };

export function inWood(p, a, pad = 0) {
  const [u, v] = local(p.x, p.z), h = p.y - WHEEL.y, w = Math.abs(v);
  if (Math.abs(w - RIMS) < .1 + pad && onRim(u, h, a, pad)) return true;
  if (Math.abs(w - 3.15) < .5 + pad && onLeg(u, h, pad)) return true;
  if (Math.hypot(u, h) < (w < 1.6 ? 1.82 : w < 3.9 ? .8 : 0) + pad) return true;
  if (w < TRAY.v + pad) for (let i = 0; i < WHEEL.count; i++) { const [x, y] = tray(i, a); if (Math.abs(u - x) < TRAY.u + pad && h - y > TRAY.low - pad && h - y < TRAY.high + pad) return true; }
  return false;
}
export const within = p => { const [u, v] = local(p.x, p.z); return Math.abs(v) < 1.5 && Math.hypot(u, p.y + 1 - WHEEL.y) < 14; };
export function through(p, q) {
  const [u, v] = local(p.x, p.z), [a, b] = local(q.x, q.z); if (v * b > 0 && Math.min(Math.abs(v), Math.abs(b)) > 1.45) return false;
  for (let i = 0; i <= 8; i++) { const k = i / 8, w = v + (b - v) * k; if (Math.abs(w) < 1.6 + Math.abs(b - v) / 16 && Math.hypot(u + (a - u) * k, p.y + (q.y + 1 - p.y) * k - WHEEL.y) < 13.4) return true; }
  return false;
}
function between(u0, v0, h0, u1, v1, h1, a) {
  const du = u1 - u0, dv = v1 - v0, dh = h1 - h0, at = v => { const t = (v - v0) / dv; return t > 0 && t < 1 ? t : null; };
  for (const s of [-1, 1]) {
    let t = at(s * RIMS); if (t !== null && onRim(u0 + du * t, h0 + dh * t, a, 0)) return true;
    t = at(s * 3.15); if (t !== null && onLeg(u0 + du * t, h0 + dh * t, 0)) return true;
    t = at(s * 1.6); if (t !== null && Math.hypot(u0 + du * t, h0 + dh * t) < 1.82) return true;
  }
  for (let i = 0; i < WHEEL.count; i++) {
    const [x, y] = tray(i, a); let from = 0, to = 1;
    for (const [p, d, low, high] of [[u0 - x, du, -TRAY.u, TRAY.u], [h0 - y, dh, TRAY.low, TRAY.high], [v0, dv, -TRAY.v, TRAY.v]]) {
      if (Math.abs(d) < 1e-9) { if (p < low || p > high) to = -1; continue; }
      const m = (low - p) / d, n = (high - p) / d; from = Math.max(from, Math.min(m, n)); to = Math.min(to, Math.max(m, n));
    }
    if (from < to) return true;
  }
  return false;
}
export function hides(eye, who, a) {
  const [u, v] = local(eye.x, eye.z), h = eye.y - WHEEL.y, dx = who.x - eye.x, dz = who.z - eye.z, d = Math.hypot(dx, dz) || 1; let n = 0;
  for (const [side, high] of POINTS) { const [p, q] = local(who.x - dz / d * side, who.z + dx / d * side); if (between(u, v, h, p, q, who.y + high - WHEEL.y, a)) n++; }
  return n;
}

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/* From beyond the outer rim on the way up, over the plain. Whoever stays in his tray at the top goes down on the other side, where the channel and the trestles would come between:
   there it looks at him from the middle of the wheel, out between the rims, from FROM to TO of his way round. */
const UP = WHEEL.yaw + .64, DOWN = WHEEL.yaw + 1.54, FROM = 3.62, TO = 6.1;
/* Where he stands in his tray decides whether the near rim is before him: from the middle of it, or from its other end, it would be, half the way up. LEAN: so far the lens goes on round, towards
   the front of the wheel, until it has him in the clear all the way. Nothing hides him there, wherever he stands. */
const LEAN = .9, STRIDE = .1, BLINK = .12, BOTTOM = .42;
const CALM = .3, AHEAD = [0, .2, .4, .6, .8, 1, 1.2], PAD = .32, MOST = .95;   /* seconds that his own hand on the camera is waited for, seconds that it thinks ahead, metres that the lens keeps from the wood, and radians a second */

export function createView() {
  const eye = { x: 0, y: 0, z: 0 }, him = { x: 0, y: 0, z: 0 };
  let mine = true, speed = 0, goal = null, due = 0;   /* mine: he has not turned it himself in this ride */
  let lean = 0, tries = 0; const spot = { u: 9, v: 9, reach: 0 };   /* lean: what it has found for the spot he stands on. tries: what it asks about next, or -1 when it knows */
  /** Does he vanish behind wood on what is left of his way up, for longer than a BLINK, when one looks along yaw? */
  function veiled(c, u, v, seat, a, yaw) {
    const out = Math.cos(c.tilt) * spot.reach, up = Math.sin(c.tilt) * spot.reach; let row = 0;
    for (let s = Math.max(seat, .9); s < 3.15; s += RATE * .06) {
      const q = bucket(s), w = a + s - seat; [him.x, him.z] = here(q.u + u, v); him.y = q.y;
      eye.x = him.x - Math.sin(yaw) * out; eye.z = him.z - Math.cos(yaw) * out; eye.y = q.y + EYE + up;
      if (inWood(eye, w, .1)) return true;
      row = hides(eye, him, w) > 2 ? row + .06 : 0; if (row > BLINK) return true;
    }
    return false;
  }
  /** One question a frame, so that no picture waits for the answer. */
  function clear(c, who, seat, a) {
    if (seat > 3.2 || seat < BOTTOM) { lean = tries = 0; spot.u = 9; return UP; }   /* over the top, and through the pool between the feet of the trestles. For his second time up it is all asked again */
    const [x, v] = local(who.x, who.z), u = x + Math.sin(seat) * WHEEL.radius, reach = c.frame?.reach ? Math.max(c.reach, c.frame.reach) : c.reach;
    if (Math.hypot(u - spot.u, v - spot.v) > .15 || Math.abs(reach - spot.reach) > .5) { spot.u = u; spot.v = v; spot.reach = reach; tries = 0; }
    if (tries >= 0) { const by = Math.min(LEAN, tries * STRIDE); if (by === LEAN || !veiled(c, spot.u, spot.v, seat, a, UP + by)) { lean = by; tries = -1; } else tries++; }
    return UP + lean;
  }
  /** How bad it is to look along yaw during the next second. Below 1 it is good. */
  function trouble(c, who, seat, a, yaw) {
    const out = Math.cos(c.tilt) * c.reach, up = Math.sin(c.tilt) * c.reach; let row = 0, sum = 0;
    for (const t of AHEAD) {
      const s = seat + t * RATE, w = a + t * RATE, du = (Math.sin(seat) - Math.sin(s)) * WHEEL.radius, y = who.y + (Math.cos(seat) - Math.cos(s)) * WHEEL.radius;
      him.x = who.x + du * Math.cos(WHEEL.yaw); him.z = who.z - du * Math.sin(WHEEL.yaw); him.y = y;
      eye.x = him.x - Math.sin(yaw) * out; eye.z = him.z - Math.cos(yaw) * out; eye.y = y + EYE + up;
      if (inWood(eye, w, PAD)) sum += 1.5;
      row = hides(eye, him, w) > 3 ? row + 1 : 0; if (row) sum += row > 2 ? 1 : .2;
    }
    return sum;
  }
  function aside(c, who, seat, a) {
    if (trouble(c, who, seat, a, c.yaw) < 1) return null;
    let best = null, least = Infinity;
    for (let i = 1; i <= 24; i++) for (const s of [1, -1]) { const yaw = c.yaw + s * i * .13, cost = trouble(c, who, seat, a, yaw) + i * .02; if (cost < least) { least = cost; best = yaw; } if (least < i * .02 + .02) return best; }
    return best;
  }
  return {
    rest() { mine = true; speed = 0; goal = null; due = 0; lean = LEAN / 2; tries = 0; spot.u = 9; },
    step(c, who, seat, dt, a) {
      if (c.idle <= dt + .001) { mine = false; goal = null; }
      if (c.idle < (mine ? .6 : CALM)) { speed = 0; return; }
      let left = 0;
      if (mine) {
        /* When he has just stepped in it goes round the outside of the wheel, and not through it. */
        const to = seat > FROM && seat < TO ? DOWN : clear(c, who, seat, a), off = wrap(c.yaw - to), room = ((to - WHEEL.yaw + Math.PI / 2) % TAU + TAU) % TAU;
        left = off < -room ? -(off + TAU) : off > TAU - room ? TAU - off : -off;
      } else {
        if ((due -= dt) <= 0) { due = .2; const to = aside(c, who, seat, a); if (to === null) { if (goal !== null && Math.abs(goal - c.yaw) < .05) goal = null; } else if (goal === null || trouble(c, who, seat, a, goal) >= 1) goal = to; }
        if (goal !== null) { left = goal - c.yaw; if (Math.abs(left) < .01) goal = null; }
      }
      const want = Math.sign(left) * Math.min(MOST, Math.abs(left) * 1.8);
      speed += (want - speed) * (1 - Math.exp(-dt * 4));
      c.yaw += Math.abs(speed * dt) < Math.abs(left) ? speed * dt : left;
    }
  };
}
