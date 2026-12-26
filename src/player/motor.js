/* How the player moves and which act it is playing. No three.js here, so the tests can drive it.
   The body moves on every frame; the pose only changes POSES times a second.

     motor(x, z, yaw, y)               a new one, standing there. y: its feet, for a floor that is not the ground
     drive(m, world, want, dt, also)   one frame. also: solids that stand in his way and in nobody else's (physics.js, move), or null
     world.beforeDrive(m, want, dt) → want for this step. pace, if given, scales speed and stride for this step alone
     act(m, name | null, { secs, hit, end })   a move from moves.js on top of the legs: peck throw cheer sad sit hurt, and blow on the bench.
                                       null lets the one that is on come to its end. hit(): the moment it counts.
                                       A peck reaches 1.2 m ahead, or as far as there is room: m.doing.room
                                       end(whole): it is over. whole is false if something else cut it short
     push(m, vx, vy, vz)               thrown or shoved: from now on it moves like this, and for a moment the legs can do little about it
     shove(m, vx, vz)                  the same as long as it is said again in every frame, and then he stands: another player pushes him along (src/online)
     fly(m, to, secs, { arc, pose, done })   through the air to { x, y, z }, through anything: nothing stops it and the player waits.
                                       arc: metres it rises above the straight line. pose: 'fly' beats its wings, 'drift' only hangs,
                                       'duck' goes along the ground, flat (arc: 0)
     put(m, x, z, yaw, y)   face(m, x, z)   freeze(m, true | 'calm' | false)   m.rate (speed, 1 as usual)
     m.world, m.also                  where the last step was taken, to make room for what he holds even between poses
     m.bank                            radians that he leans to his right, for a place that carries him round a bend (the slide of the wheel). It sets it back itself
     m.jumps = false                   it stays on the ground. main.js still tells the place about the key
     quit(m)                           nobody will drive it again, because the player has left the place: its flight and its move
                                       end where they are, cut short, so that whoever waits for done or end hears of it

   m.events fills with what happened: step jump flap land slip insist, and peck throw cheer knock strain blow. */
import { body, cast, floorAt, move } from '../engine/physics.js';
import { PIGEON_SCALE, POSES } from '../config.js';
import { ACTS, MOVES, PECK_FAR, THAWING } from './moves.js';

export { phase } from './moves.js';

/** Speeds that match the animation, so the feet do not skate. */
export const RUN = 6.4 * PIGEON_SCALE;
/** Whoever is in a hurry (want.dash) is so many times as fast, a moment later. */
export const DASH = 1.7;
export const HEIGHT = .95 * PIGEON_SCALE, AIR = .5;
export const GRAVITY = 8 * HEIGHT / AIR ** 2, LIFT = GRAVITY * AIR / 2;

export const GRIP = 45;   /* m/s² with which the feet hold on */
const AIR_GRIP = 16, SLIP_GRIP = 22, SLIP = 5.4;
const LATE = .1;    /* a jump still counts this long after leaving an edge */
const EARLY = .13;  /* and this long before landing */
const LAND = .19;
/** Pushing against a barrier this long counts as insisting. */
const INSIST = .3, INSIST_AGAIN = 4;
/* After a push the legs have this much of their grip, for this long once they are on the ground again. */
const LOOSE = .12, REEL = .3;
/** A knock that nobody aimed: backwards at this speed, and this fast upwards. */
const KNOCK = { back: 2.4, up: 3.8 };
/** A frozen pigeon answers the stick this often. */
const STRAIN = .45;
/** The longest stride, as a share of the usual one. Faster than that, the steps get quicker instead. */
const STRIDE = 1.15;

/** world: { solids, slide?(x, z) → [dx, dz] | null, surface?(floor, x, z) → name } */
export const motor = (x, z, yaw = 0, y = 0) => ({
  body: body(x, y, z), yaw, bank: 0, act: 'idle', time: 0, pose: 0, fresh: true,
  sinceGround: 0, sinceAsk: 9, jumped: false, slipping: false, pushing: null, pushed: 0,
  /* What the eye sees lags behind sudden corrections, so nothing pops. */
  soft: { x: 0, y: 0, z: 0 }, speed: 0, events: [],
  jumps: true, flight: null, rate: 1, hurry: 0, gait: 1, stride: 0, doing: null, frozen: false, strain: -1, sinceStrain: 9, pullX: 0, pullZ: 0, reel: 0, facing: null
});

const start = (m, act) => { m.act = act; m.time = 0; m.pose = 0; m.stride = 0; m.fresh = true; };
/* A new pose now, and it lasts as long as any other. */
const strike = m => { m.time = m.pose / POSES; m.fresh = true; };
const say = (m, type, more) => { m.events.push({ type, ...more }); };
const surface = (m, world) => world.surface?.(m.body.floor, m.body.x, m.body.z) ?? 'stone';
const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/* ---------- Moves on top of the legs ---------- */

function finish(m, whole) {
  const d = m.doing;
  m.doing = null; m.fresh = true;
  d.end?.(whole);
}

export function act(m, name, { secs, hit, end } = {}) {
  const old = m.doing;
  if (!name) { if (old) old.left = 0; return; }
  const move = MOVES[name], b = m.body;
  if (!move) throw new Error(`The pigeon cannot ${name}. It can: ${Object.keys(MOVES).join(' ')}`);
  if (old) finish(m, false);
  /* left: seconds it still has. free: the player may end it, by letting go of the stick and pushing it again, or with a jump */
  m.doing = { name, part: 0, pose: 0, left: secs ?? move.secs ?? 0, free: move.free === true && secs === undefined, let: false, begun: false, struck: false, room: -1, hit, end };
  strike(m);
  if (name === 'hurt') say(m, 'knock', { x: b.x, z: b.z });
}

/* One pose further in the move that is on. */
function advance(m, world) {
  const d = m.doing, move = MOVES[d.name], part = move.parts[d.part];
  d.pose++;
  if (part.loop) {
    if (part.loop === 'air' ? m.body.grounded : d.left <= 0) { d.part++; d.pose = 0; } else d.pose %= part.n;
  } else if (d.pose >= part.n) {
    if (d.part + 1 < move.parts.length) { d.part++; d.pose = 0; }
    else if (move.parts.length === 1 && d.left >= part.n / POSES) { d.pose = 0; d.struck = false; }
    else return finish(m, true);
  }
  if (d.part) return;
  if (d.pose === move.land) say(m, 'land', { surface: surface(m, world), hard: 0 });
  if (d.pose === move.hit && !d.struck) {
    const b = m.body, far = d.name === 'peck' ? d.room : 0;
    d.struck = true;
    say(m, d.name, { x: b.x + Math.sin(m.yaw) * far, z: b.z + Math.cos(m.yaw) * far });
    d.hit?.();
  }
}

export function push(m, vx, vy, vz) {
  const b = m.body;
  ended(m, false);
  b.vx = vx; b.vz = vz;
  if (vy > 0) { b.vy = vy; b.grounded = false; m.jumped = true; m.sinceGround = 9; }
  m.reel = REEL;
}

export function shove(m, vx, vz) { m.body.vx = vx; m.body.vz = vz; m.reel = Math.max(m.reel, .06); }

/* ---------- Through the air ---------- */

/** Beats of the wings are heard on every fourth pose. */
const BEAT = 4;
function ended(m, whole) { const f = m.flight; if (f) { m.flight = null; m.sinceGround = 9; f.done?.(whole); } }

export function fly(m, to, secs = .6, { arc, pose = 'fly', done } = {}) {
  const b = m.body, far = Math.hypot(to.x - b.x, to.z - b.z);
  ended(m, false);
  m.flight = { x0: b.x, y0: b.y, z0: b.z, x1: to.x, y1: to.y ?? b.y, z1: to.z, t: 0, secs: Math.max(.01, secs), arc: arc ?? .4 + far * .14, done };
  if (far > .3) m.yaw = Math.atan2(to.x - b.x, to.z - b.z);
  m.facing = null; m.slipping = false; m.jumped = true; m.soft.x = m.soft.y = m.soft.z = 0;
  b.grounded = false; b.touching.length = 0;
  start(m, ACTS[pose] ? pose : 'fly');
  if (m.act === 'fly') say(m, 'flap');
}
function glide(m, world, dt) {
  const f = m.flight, b = m.body, u = Math.min(1, (f.t += dt) / f.secs), x = b.x, y = b.y, z = b.z;
  b.x = f.x0 + (f.x1 - f.x0) * u; b.z = f.z0 + (f.z1 - f.z0) * u; b.y = f.y0 + (f.y1 - f.y0) * u + 4 * f.arc * u * (1 - u);
  b.ground = Math.min(b.y, floorAt(world, b.x, b.z, b.r * .8, b.y));
  if (dt > 0) { b.vx = (b.x - x) / dt; b.vy = (b.y - y) / dt; b.vz = (b.z - z) / dt; }
  m.speed = Math.hypot(b.vx, b.vz); m.sinceGround += dt; m.sinceAsk = 9; m.time += dt;
  const pose = Math.floor(m.time * POSES + 1e-6);
  if (pose !== m.pose) {
    for (let p = m.pose + 1; p <= pose; p++) {
      if (m.act === 'fly' && p % BEAT === 0 && u < 1) say(m, 'flap');
      if (m.doing !== null) advance(m, world);
    }
    m.pose = pose; m.fresh = true;
  }
  /* There: from here on it falls like anything else, unless there is a floor under it. */
  if (u >= 1) { b.vx = b.vz = 0; b.vy = Math.min(0, b.vy); ended(m, true); }
}

/** The last of a motor: every place gets a new one, and whatever this one was in the middle of will never come to its end. */
export function quit(m) {
  ended(m, false);
  if (m.doing !== null) finish(m, false);
}

/** Stands there at once. y: its feet, for a floor that is not the ground. */
export function put(m, x, z, yaw = m.yaw, y = 0) {
  const b = m.body;
  ended(m, false);
  b.x = x; b.y = b.ground = y; b.z = z; b.vx = b.vy = b.vz = 0; b.grounded = true; b.floor = null;
  m.yaw = yaw; m.soft.x = m.soft.y = m.soft.z = 0; m.speed = 0; m.reel = 0; m.facing = null; m.fresh = true;
  m.jumped = m.slipping = false; m.sinceGround = 0; m.sinceAsk = 9; m.pushing = null;
}

/** Turns to look at a point, as quickly as it turns when it runs. */
export function face(m, x, z) {
  if (Math.hypot(x - m.body.x, z - m.body.z) > .01) m.facing = Math.atan2(x - m.body.x, z - m.body.z);
}

/** true: a statue, and it shows. 'calm': it only stays where it is, for a talk or a panel. */
export function freeze(m, on) {
  m.frozen = on === 'calm' ? on : !!on;
  m.strain = -1;
}

/* ---------- One frame ---------- */

/** want: { x, z } direction in the world with length up to 1, jump: true on the frame it was pressed, dash: he is in a hurry. */
export function drive(m, world, want, dt, also = null) {
  m.world = world; m.also = also;
  if (world.beforeDrive) want = world.beforeDrive(m, want, dt);
  if (m.flight !== null) return glide(m, world, dt);
  const b = m.body, d = m.doing, asked = Math.hypot(want.x, want.z);

  /* Who has the legs: the player, a move that takes the whole body, or whoever froze it. */
  const held = m.frozen !== false || d !== null && MOVES[d.name].still === true;
  const wx = held ? 0 : want.x, wz = held ? 0 : want.z, wanted = held ? 0 : asked;
  if (d !== null) {
    const parts = MOVES[d.name].parts;
    if (!d.begun) {
      const sin = Math.sin(m.yaw), cos = Math.cos(m.yaw);
      d.begun = true;
      /* A knock that came without a push gets one of its own. */
      if (d.name === 'hurt' && b.grounded && m.reel <= 0) push(m, -sin * KNOCK.back, KNOCK.up, -cos * KNOCK.back);
      /* How far the beak can go before it meets something: a button on a wall is pressed, not run through. */
      if (d.name === 'peck') d.room = Math.max(PECK_FAR.min, Math.min(PECK_FAR.max, cast(world, b.x, b.y + PECK_FAR.high, b.z, sin, 0, cos, PECK_FAR.max, 0) + PECK_FAR.press));
    }
    if (asked < .1) d.let = true;
    if (d.free && (d.let && asked > .1 || want.jump)) d.left = 0;
    else if (parts.length === 1 || parts[d.part].loop === 'time') d.left -= dt;
  }
  m.sinceStrain += dt;
  if (m.frozen === true && m.act === 'frozen' && m.pose > 2 && m.sinceStrain > STRAIN && (asked > .1 || want.jump)) {
    const sin = Math.sin(m.yaw), cos = Math.cos(m.yaw), l = asked || 1;
    m.pullX = (want.x * cos - want.z * sin) / l; m.pullZ = asked ? (want.x * sin + want.z * cos) / l : -1;
    m.strain = 0; m.sinceStrain = 0;
    strike(m); say(m, 'strain');
  }

  const wasX = b.x, wasY = b.y, wasZ = b.z, wasGrounded = b.grounded, wasVy = b.vy;

  /* Wet floor: no grip, no jumping, and it carries you back where you came from. */
  const slide = b.grounded ? world.slide?.(b.x, b.z) : null;
  if (slide && !m.slipping) { m.slipping = true; say(m, 'slip'); start(m, 'slip'); }
  if (!slide && m.slipping && b.grounded) m.slipping = false;

  m.sinceAsk = want.jump && !held && m.jumps ? 0 : m.sinceAsk + dt;
  if (m.sinceAsk <= EARLY && !held && !m.slipping && !m.jumped && (b.grounded || m.sinceGround <= LATE)) {
    b.vy = LIFT; b.grounded = false; m.jumped = true; m.sinceAsk = 9;
    start(m, 'jump'); say(m, 'jump', { surface: surface(m, world) });
  }

  m.hurry += ((want.dash && wanted > .5 && !slide ? 1 : 0) - m.hurry) * (1 - Math.exp(-dt * 7));
  const flung = d !== null && d.name === 'hurt', rate = m.rate * (want.pace ?? 1) * (1 + (DASH - 1) * m.hurry), top = RUN * rate;
  /* Half the speed is not the same run in slow motion: the strides get shorter and only a little slower. */
  m.gait = Math.min(STRIDE + .2 * m.hurry, Math.sqrt(rate));
  const tx = slide ? slide[0] * SLIP + wx : wx * top, tz = slide ? slide[1] * SLIP + wz : wz * top;
  /* Knocked into the air it goes where it was sent. */
  const grip = flung && !b.grounded ? 0 : (slide ? SLIP_GRIP : b.grounded ? GRIP : AIR_GRIP) * (m.reel > 0 ? LOOSE : 1) * dt;
  const ax = tx - b.vx, az = tz - b.vz, a = Math.hypot(ax, az), k = a > grip ? grip / a : 1;
  b.vx += ax * k; b.vz += az * k;
  const px = b.vx, pz = b.vz, deck = b.grounded && b.floor?.deck ? b.floor : null;
  move(world, b, dt, GRAVITY, also);
  if (m.reel > 0 && b.grounded) m.reel -= dt;

  /* Hide sudden corrections: stepping on a ledge, or being pushed off an edge. */
  /* A moving floor is already continuous. Smoothing its translation as a bump would leave his feet
     behind the bucket, and send that same lag to whoever sees him. */
  const along = deck && b.floor === deck;
  const jx = b.x - wasX - px * dt - (along ? deck.dx + dt * deck.flowX : 0), jz = b.z - wasZ - pz * dt - (along ? deck.dz + dt * deck.flowZ : 0), pop = Math.hypot(jx, jz) - Math.hypot(px, pz) * dt;
  if (pop > .02) { m.soft.x -= jx; m.soft.z -= jz; }
  if (wasGrounded && b.grounded) m.soft.y -= b.y - wasY - (along ? deck.dy : 0);
  const fade = Math.exp(-dt * 16);
  m.soft.x *= fade; m.soft.y *= fade; m.soft.z *= fade;

  m.speed = Math.hypot(b.x - wasX, b.z - wasZ) / dt;
  if (wanted > .1 && !m.slipping) {
    m.yaw += turn(m.yaw, Math.atan2(wx, wz)) * (1 - Math.exp(-dt * 14));
    m.facing = null;
  } else if (flung && d.part < 2 && Math.hypot(b.vx, b.vz) > .6) m.yaw += turn(m.yaw, Math.atan2(-b.vx, -b.vz)) * (1 - Math.exp(-dt * 18));
  else if (m.facing !== null) {
    const left = turn(m.yaw, m.facing);
    m.yaw += left * (1 - Math.exp(-dt * 14));
    if (Math.abs(left) < .01) m.facing = null;
  }

  /* Leaning on something that will not let you through */
  let wall = null;
  if (wanted > 0 && !m.slipping) for (const t of b.touching) if (t.solid.barrier && wx * -t.nx + wz * -t.nz > .45) { wall = t.solid.barrier; break; }
  if (wall !== m.pushing) { m.pushing = wall; m.pushed = 0; }
  if (wall) {
    const before = m.pushed;
    m.pushed += dt;
    if (before < INSIST && m.pushed >= INSIST) say(m, 'insist', { barrier: wall });
    if (m.pushed > INSIST + INSIST_AGAIN) m.pushed = 0;
  }

  /* Which act, and which of its poses */
  m.time += dt;
  if (b.grounded) {
    if (!wasGrounded) {
      const hard = -wasVy;
      m.jumped = false;
      if (hard > 1.5) say(m, 'land', { surface: surface(m, world), hard });
      if (hard > 1.5 && !m.slipping) start(m, 'land');
      /* Whoever was knocked through the air is down now, and stays where it fell. */
      if (d !== null && m.doing === d && MOVES[d.name].parts[d.part].loop === 'air') { d.part++; d.pose = 0; m.reel = 0; strike(m); }
    }
    m.sinceGround = 0;
    const slow = Math.min(1, m.rate), moving = wanted > .1 && m.speed > .5 * slow;
    const next = m.reel > 0 && m.speed > 1 ? 'reel' : m.frozen === true ? 'frozen' : moving ? 'run' : 'idle';
    if (m.slipping) { if (m.act !== 'slip') start(m, 'slip'); }
    else if (m.act === 'land') { if (m.time > (moving ? LAND / 2 : LAND)) start(m, next); }
    else if (m.act === 'frozen' && next === 'idle') start(m, 'thaw');
    else if (m.act === 'thaw' && next === 'idle') { if (m.time > THAWING) start(m, next); }
    else if (m.act !== next) start(m, next);
  } else {
    m.sinceGround += dt;
    /* Off an edge, or thrown: it joins the jump where the feet have left the ground, with the two flaps of its beginning. */
    if (m.act !== 'jump' && m.act !== 'drift' && m.sinceGround > .05) { start(m, 'jump'); m.time = .25; m.pose = 4; say(m, 'flap'); say(m, 'flap'); }
  }

  const pose = Math.floor(m.time * POSES + 1e-6);
  if (pose !== m.pose) {
    /* On a slow computer several poses can pass in one frame. None of their sounds may be skipped twice or lost. */
    for (let p = m.pose + 1; p <= pose; p++) {
      if (m.act === 'run') {
        /* A foot lands an eighth and five eighths into the cycle, which at full speed is poses 1 and 5 of 8. */
        const before = Math.floor(m.stride * 2 - .25);
        m.stride += (m.gait ? rate / m.gait : 0) / 8;
        const foot = Math.floor(m.stride * 2 - .25);
        if (foot !== before) say(m, 'step', { foot: foot & 1, surface: surface(m, world) });
      }
      if (m.act === 'jump' && (p === 1 || p === 4)) say(m, 'flap');
      if ((m.act === 'slip' || m.act === 'reel') && p % 4 === 2) say(m, 'flap');
      if (m.strain >= 0 && ++m.strain > 3) m.strain = -1;
      if (m.doing !== null) advance(m, world);
    }
    m.pose = pose; m.fresh = true;
  }
}
