/* How the player moves and which act it is playing. No three.js here, so the tests can drive it.
   The body moves on every frame; the pose only changes POSES times a second. */
import { body, move } from '../engine/physics.js';
import { PIGEON_SCALE, POSES } from '../config.js';
import { FOOTFALLS } from './moves.js';

/** Speeds that match the animation, so the feet do not skate. */
export const RUN = 6.4 * PIGEON_SCALE;
export const HEIGHT = .95 * PIGEON_SCALE, AIR = .5;
export const GRAVITY = 8 * HEIGHT / AIR ** 2, LIFT = GRAVITY * AIR / 2;

const GRIP = 45, AIR_GRIP = 16, SLIP_GRIP = 22, SLIP = 5.4;
const LATE = .1;    /* a jump still counts this long after leaving an edge */
const EARLY = .13;  /* and this long before landing */
const LAND = .19;
/** Pushing against a barrier this long counts as insisting. */
const INSIST = .3, INSIST_AGAIN = 4;

/** world: { solids, slide?(x, z) → [dx, dz] | null, surface?(floor, x, z) → name } */
export const motor = (x, z, yaw = 0) => ({
  body: body(x, 0, z), yaw, act: 'idle', time: 0, pose: 0, fresh: true,
  sinceGround: 0, sinceAsk: 9, jumped: false, slipping: false, pushing: null, pushed: 0,
  /* What the eye sees lags behind sudden corrections, so nothing pops. */
  soft: { x: 0, y: 0, z: 0 }, speed: 0, events: []
});

const start = (m, act) => { m.act = act; m.time = 0; m.pose = 0; m.fresh = true; };

/** want: { x, z } direction in the world with length up to 1, jump: true on the frame it was pressed. */
export function drive(m, world, want, dt) {
  const b = m.body, was = { x: b.x, y: b.y, z: b.z, grounded: b.grounded, vy: b.vy };
  const say = (type, more) => m.events.push({ type, ...more });
  const surface = () => world.surface?.(b.floor, b.x, b.z) ?? 'stone';

  /* Wet floor: no grip, no jumping, and it carries you back where you came from. */
  const slide = b.grounded ? world.slide?.(b.x, b.z) : null;
  if (slide && !m.slipping) { m.slipping = true; say('slip'); start(m, 'slip'); }
  if (!slide && m.slipping && b.grounded) m.slipping = false;

  m.sinceAsk = want.jump ? 0 : m.sinceAsk + dt;
  if (m.sinceAsk <= EARLY && !m.slipping && !m.jumped && (b.grounded || m.sinceGround <= LATE)) {
    b.vy = LIFT; b.grounded = false; m.jumped = true; m.sinceAsk = 9;
    start(m, 'jump'); say('jump', { surface: surface() });
  }

  const tx = slide ? slide[0] * SLIP + want.x : want.x * RUN, tz = slide ? slide[1] * SLIP + want.z : want.z * RUN;
  const grip = (slide ? SLIP_GRIP : b.grounded ? GRIP : AIR_GRIP) * dt, ax = tx - b.vx, az = tz - b.vz, a = Math.hypot(ax, az);
  const k = a > grip ? grip / a : 1;
  b.vx += ax * k; b.vz += az * k;
  const px = b.vx, pz = b.vz;
  move(world, b, dt, GRAVITY);

  /* Hide sudden corrections: stepping on a ledge, or being pushed off an edge. */
  const jx = b.x - was.x - px * dt, jz = b.z - was.z - pz * dt, pop = Math.hypot(jx, jz) - Math.hypot(px, pz) * dt;
  if (pop > .02) { m.soft.x -= jx; m.soft.z -= jz; }
  if (was.grounded && b.grounded) m.soft.y -= b.y - was.y;
  const fade = Math.exp(-dt * 16);
  m.soft.x *= fade; m.soft.y *= fade; m.soft.z *= fade;

  m.speed = Math.hypot(b.x - was.x, b.z - was.z) / dt;
  const wanted = Math.hypot(want.x, want.z);
  if (wanted > .1 && !m.slipping) {
    const goal = Math.atan2(want.x, want.z), turn = Math.atan2(Math.sin(goal - m.yaw), Math.cos(goal - m.yaw));
    m.yaw += turn * (1 - Math.exp(-dt * 14));
  }

  /* Leaning on something that will not let you through */
  const wall = m.slipping ? null : b.touching.find(t => t.solid.barrier && want.x * -t.nx + want.z * -t.nz > .45)?.solid.barrier ?? null;
  if (wall !== m.pushing) { m.pushing = wall; m.pushed = 0; }
  if (wall) {
    const before = m.pushed;
    m.pushed += dt;
    if (before < INSIST && m.pushed >= INSIST) say('insist', { barrier: wall });
    if (m.pushed > INSIST + INSIST_AGAIN) m.pushed = 0;
  }

  /* Which act, and which of its poses */
  m.time += dt;
  if (b.grounded) {
    if (!was.grounded) {
      const hard = -was.vy;
      m.jumped = false;
      if (hard > 1.5) say('land', { surface: surface(), hard });
      if (hard > 1.5 && !m.slipping) start(m, 'land');
    }
    m.sinceGround = 0;
    const moving = wanted > .1 && m.speed > .5;
    if (m.slipping) { if (m.act !== 'slip') start(m, 'slip'); }
    else if (m.act === 'land' ? m.time > (moving ? LAND / 2 : LAND) : m.act !== (moving ? 'run' : 'idle')) start(m, moving ? 'run' : 'idle');
  } else {
    m.sinceGround += dt;
    if (m.act !== 'jump' && m.sinceGround > .05) { start(m, 'jump'); m.time = .25; }
  }

  const pose = Math.floor(m.time * POSES + 1e-6);
  if (pose !== m.pose) {
    /* On a slow computer several poses can pass in one frame. None of their sounds may be skipped twice or lost. */
    for (let p = m.pose + 1; p <= pose; p++) {
      if (m.act === 'run' && p % 8 in FOOTFALLS) say('step', { foot: FOOTFALLS[p % 8], surface: surface() });
      if (m.act === 'jump' && (p === 1 || p === 4)) say('flap');
      if (m.act === 'slip' && p % 4 === 2) say('flap');
    }
    m.pose = pose; m.fresh = true;
  }
}

/** The point of the act's cycle to show, 0 to 1. */
export function phase(m) {
  const t = m.pose / POSES;
  if (m.act === 'run' || m.act === 'slip') return t / .5 % 1;
  if (m.act === 'idle') return t % 1;
  if (m.act === 'land') return Math.min(.95, .78 + t);
  const u = .27 + t;
  return u < .7 ? u : .5 + (u - .5) % .2; /* still falling: keep flapping */
}
