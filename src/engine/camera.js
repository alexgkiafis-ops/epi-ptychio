/* Camera behind the player, with a side view when the train blocks it and a continuous limit on turns towards it. Pure maths, so the tests can check that it never leaves the yard. */
import { cast, fixedFloorAt } from './physics.js';

/** Angles in radians. pitch > 0 looks down on the player. */
export const LENS = { fov: 55, near: .1, far: 160 };
export const EYE = 1.38;        /* what it looks at, above the player's feet */
const FAR = 5.2, CLOSE = 2.7, MARGIN = .2; /* MARGIN clears the corners of the near plane, up to 21:9 */
export const PITCH = { min: -.42, start: .16, max: 1.15 };
const STEEP = 1.54, LOW = .24;  /* how close the lens gets to the ground */

/** Half of what a screen of 16:9 shows from side to side, for every metre of distance. */
export const SIDE = Math.tan(LENS.fov * Math.PI / 360) * 16 / 9;
/** How many times further back than `reach` to stand, so that `across` metres fit from side to side on this screen: as many as that
    takes, and never nearer than was asked for. wide: see wide() in shot.js. */
export const fit = (reach, across, wide) => Math.max(1, across / 2 * wide / SIDE / reach);

/** wide: how much further away a frame has to be on this screen, see wide() in shot.js. */
export const follow = (yaw = 0) => ({ yaw, pitch: PITCH.start, reach: FAR, tilt: PITCH.start, x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, spinX: 0, spinY: 0, idle: 9, settled: false, frame: null, rest: null, over: null, aside: 0, wide: 1 });

/** Follow from another distance and height: { reach, pitch, yaw, up, across, about }, whichever matter. The player still turns the camera,
    but it no longer drifts behind him: whoever asks for a frame wants what lies on the ground to keep still. null: as before.
    across: metres from side to side round the player that every screen has to show. Without it, as many as it stands away: on a phone
    held upright it is then as near him as anywhere else, and he is not a dot.
    then: afterwards it looks down on him at least so steeply, until he has walked on for a while: whoever comes down from above still has the ground before him, and sees himself over a low wall.
    through: put there by hand, so that nothing that stands between holds it back, neither here nor on its way (shot.js).
    about: { x, z, k } looks at a point between the player (k 0) and this one (1), so that what he walks on stays in the picture.
    It is there at the next track(). Getting there smoothly is the lens's work (shot.js). */
export function reframe(c, f) {
  const was = c.frame ? c.frame.was : c.rest ?? c.pitch, then = c.frame?.then ?? 0;
  c.frame = f ? { reach: f.reach ?? FAR, across: f.across ?? f.reach ?? FAR, up: f.up ?? EYE, about: f.about ?? null, through: !!f.through, then: f.then ?? 0, top: Math.min(STEEP, Math.max(PITCH.max, (f.pitch ?? 0) + .2)), was } : null;
  c.pitch = f?.pitch ?? Math.max(was, then); c.rest = !f && then > was ? was : null;
  if (f?.yaw !== undefined) c.yaw = f.yaw;
  if (!f) c.idle = 0;   /* his own picture again: it stays as it looks for a moment, before it drifts behind him */
  c.settled = false;
}

/** How many times further back than it was asked to it stands on this screen. */
export const stretch = c => c.frame ? fit(c.frame.reach, c.frame.across, c.wide) : 1;

/* yaw is the direction the camera looks along, so it stands on the other side.
   The ground stops it too, and very steep views stay closer, so it never rises above the roofs. */
function reach(world, c, pitch, ground, lid) {
  const up = Math.sin(pitch), out = Math.cos(pitch);
  let max = c.frame ? c.frame.reach * stretch(c) : c.over ? FAR : FAR - 2 * Math.max(0, pitch - .6);
  if (c.frame?.through) return max;
  if (up < 0) max = Math.min(max, Math.max(.4, (c.ty - ground - LOW) / -up));
  if (c.over) { const south = -Math.cos(c.yaw) * out; if (south > 1e-6) max = Math.min(max, (c.over.z - c.tz) / south); }
  return cast(world, c.tx, c.ty, c.tz, -Math.sin(c.yaw) * out, up, -Math.cos(c.yaw) * out, max, MARGIN, lid);
}

/* world.narrow(x, z): there runs a way between walls (the ramps of the hill over the coast). There the lens stays on his side of every wall that is higher
   than his BREAST, and does not climb over it: from the other side one saw the wall, and not him. So it comes near, looks over his head (OVER more than
   usual), and as steeply as it takes to have him in the picture from the WAIST up. It never comes nearer to that point than ARM: whoever leans with his
   back on a wall has it over him, and it looks past his HEAD, which is in the lower half of the picture, at what lies before him. TIGHT: with so much
   room behind him all of that begins. LEVEL: whoever looks higher than this does so on purpose, and then the lens lets him.
   { z }: there he walks north of something long in the open, a train at its platform. Beside it the lens would be in his neck, or before a wagon. It never goes further south than that z, however high that thing is and whatever hangs
   over from it, and swings to the nearest side with room for him. ASIDE leaves room for the corners of the lens. */
const BREAST = 1, OVER = .22, WAIST = .8, HEAD = 1.7, ARM = .95, TIGHT = 2.2, LEVEL = .07, ASIDE = .6, HALF = Math.tan((LENS.fov / 2 - 1) * Math.PI / 180);
const over = room => Math.sqrt(Math.max(0, ARM * ARM - room * room));
function steep(room) {
  const b = Math.max(.02, room), m = (EYE + OVER - WAIST) / b, line = m > HALF ? Math.atan((Math.sqrt(m * m * HALF * HALF + 4 * HALF * (m - HALF)) - m * HALF) / 2 / HALF) : 0;
  if (b > ARM * Math.cos(line)) return line;
  return Math.max(Math.atan((EYE + OVER - WAIST + over(b)) / b) - Math.atan(HALF), Math.atan((EYE + OVER - HEAD + over(b)) / b) - Math.atan(HALF / 2));
}

export function look(c, dx, dy) {
  c.yaw -= dx; if (dy) c.rest = null;
  c.pitch = Math.max(PITCH.min, Math.min(c.frame ? c.frame.top : PITCH.max, c.pitch + dy));
  c.idle = 0;
}

/* The arrow keys: radians a second, and how quickly the camera gathers that speed and brakes. */
const SWING = { yaw: 2.4, pitch: 1.3, start: 10, stop: 18 };

/** Arrow keys. x, y: -1, 0 or 1, positive to the right and down. speed: the player's own setting.
    Worked out exactly, so it turns as far on a slow computer as on a fast one. */
export function swing(c, x, y, dt, speed = 1) {
  const turn = (name, want) => {
    const ease = want ? SWING.start : SWING.stop, k = 1 - Math.exp(-dt * ease), off = c[name] - want;
    c[name] = want || Math.abs(off) > .01 ? want + off * (1 - k) : 0;
    return want * dt + off * k / ease;
  };
  const dx = turn('spinX', x * SWING.yaw * speed), dy = turn('spinY', y * SWING.pitch * speed);
  if (dx || dy) look(c, dx, dy);
}

/** who: { x, y, z, yaw, moving }. snap: skip all smoothing, after a teleport. */
export function track(c, world, who, dt, snap = false) {
  snap ||= !c.settled;
  c.settled = true;
  c.idle += dt;
  const ease = s => snap ? 1 : 1 - Math.exp(-dt * s);

  /* Left alone for a moment the camera drifts behind the player, so one hand is enough to play.
     Running towards the camera is left alone: swinging round there makes people dizzy. */
  if (who.moving && c.idle > 1.1 && !c.frame) {
    const d = Math.atan2(Math.sin(who.yaw - c.yaw), Math.cos(who.yaw - c.yaw));
    if (Math.abs(d) < 2.5) c.yaw += Math.sin(d) * 1.5 * dt;
  }

  if (c.rest != null && !c.frame && who.moving && c.idle > 2.5) { c.pitch += (c.rest - c.pitch) * (1 - Math.exp(-dt * .8)); if (c.pitch - c.rest < .01) c.rest = null; }

  const narrow = !c.frame && world.narrow?.(who.x, who.z) || 0, tight = narrow === true, lid = tight ? who.y + BREAST : Infinity, room = tight ? cast(world, who.x, who.y + EYE, who.z, -Math.sin(c.yaw), 0, -Math.cos(c.yaw), FAR, MARGIN, lid) : FAR;
  const least = room < TIGHT ? steep(room) + Math.min(0, c.pitch - LEVEL) : -Infinity;
  c.over = narrow?.z === undefined ? null : narrow;
  /* A number: in a room whose walls he can lean on, how many metres behind him the lens may stand at the least. There it comes close and looks from over his head into the
     room, instead of rising until it sees nothing but the floor. k: how much of that. */
  let k = 0;
  if (narrow && !tight && !c.over) { const out = Math.cos(c.pitch); k = Math.max(0, Math.min(1, (CLOSE - cast(world, who.x, who.y + EYE, who.z, -Math.sin(c.yaw) * out, Math.sin(c.pitch), -Math.cos(c.yaw) * out, CLOSE, MARGIN)) / 1.6)); }
  const up = (c.frame ? c.frame.up : EYE) + OVER * Math.max(0, Math.min(1, (TIGHT - room) / 1.1)) + .42 * k;
  const close = c.frame ? Math.min(CLOSE, c.frame.reach * stretch(c) * .9) : c.over ? CLOSE : k ? CLOSE - (CLOSE - narrow) * k : Math.min(CLOSE, room * .97);
  const a = c.frame?.about, lean = a ? a.k ?? .6 : 0;
  c.tx = a ? who.x + (a.x - who.x) * lean : who.x; c.tz = a ? who.z + (a.z - who.z) * lean : who.z;
  c.aside += ((c.over ? Math.max(0, who.z - c.over.z + ASIDE) : 0) - c.aside) * ease(8); c.tz -= c.aside;
  c.ty += (who.y + up - c.ty) * ease(13);
  const ground = Math.min(who.y, c.ty - up);

  /* A turn into the train stops at the last angle that fits. Search only
     between the last two headings: a whole step sideways would undo the turn. */
  if (c.over && !snap && c.clear != null && c.clear !== c.yaw && reach(world, c, c.pitch, ground, lid) < CLOSE) {
    let a = c.clear, b = c.yaw; c.yaw = a;
    if (reach(world, c, c.pitch, ground, lid) >= CLOSE) {
      for (let i = 0; i < 7; i++) { c.yaw = (a + b) / 2; if (reach(world, c, c.pitch, ground, lid) < CLOSE) b = c.yaw; else a = c.yaw; }
      c.yaw = a;
    } else c.yaw = b;
  }
  /* At the platform try the two sides at walking height. Keep the chosen
     side while approaching the train, including on the way down from a line. */
  if (c.over && reach(world, c, c.pitch, ground, lid) < CLOSE) {
    const yaw = c.yaw, side = Math.sin(yaw) >= 0 ? -1 : 1;
    let best = 0, to = yaw;
    for (let i = 1; i <= 12 && best < CLOSE; i++) for (const sign of [side, -side]) {
      c.yaw = yaw + i * sign * Math.PI / 12;
      const d = reach(world, c, c.pitch, ground, lid);
      if (d > best) { best = d; to = c.yaw; }
      if (best >= CLOSE) break;
    }
    c.yaw = to;
  }
  c.clear = c.over ? c.yaw : null;
  /* If a wall is right behind, rise and look down instead of pressing into the player's neck. */
  if (c.over) c.tilt = Math.min(c.tilt, PITCH.max);
  let tilt = Math.max(c.pitch, least), back = reach(world, c, tilt, ground, lid), under = false;
  if (back < close && tight) {
    /* In a narrow way there is always room towards the horizon: under a balcony, an awning or a tree the lens goes down, and stays with him under it. */
    const flat = Math.max(0, least), step = tilt > flat ? -.1 : .1;
    let hi = tilt, lo = null;
    for (let p = tilt; p !== flat && lo === null;) { p = step < 0 ? Math.max(flat, p + step) : Math.min(flat, p + step); if (reach(world, c, p, ground, lid) >= close) lo = p; else hi = p; }
    if (lo !== null) for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; reach(world, c, m, ground, lid) >= close ? lo = m : hi = m; }
    under = (lo ?? flat) < c.tilt; tilt = lo ?? flat;
  } else if (back < close) {
    let lo = tilt, hi = null, best = back, bestTilt = tilt;
    const top = c.over ? PITCH.max : STEEP;
    for (let p = tilt; p < top;) {
      p = Math.min(top, p + .1);
      const r = reach(world, c, p, ground, lid);
      if (r > best) { best = r; bestTilt = p; }
      if (r >= close) { hi = p; break; }
      lo = p;
    }
    if (hi !== null) for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; reach(world, c, m, ground, lid) >= close ? hi = m : lo = m; }
    tilt = hi ?? bestTilt;
  }
  c.tilt += (tilt - c.tilt) * (under ? 1 : ease(tilt > c.tilt ? 12 : 5));   /* down under something at once: otherwise the lens would jump at him first, and then go back */
  back = reach(world, c, c.tilt, ground, lid);
  /* In at once, out slowly. Where there is only air over a wall it need not be at once. */
  c.reach = back > c.reach ? c.reach + (back - c.reach) * ease(c.over ? 8 : 4) : tight ? Math.min(reach(world, c, c.tilt, ground), c.reach + (back - c.reach) * ease(14)) : back;

  let out = Math.cos(c.tilt) * c.reach, high = Math.sin(c.tilt) * c.reach;
  if (tight && high < over(out)) { const k = cast(world, c.tx, c.ty, c.tz, -Math.sin(c.yaw) * out / ARM, over(out) / ARM, -Math.cos(c.yaw) * out / ARM, ARM, MARGIN, lid) / ARM; high = Math.max(high, over(out) * k); out *= k; }
  c.x = c.tx - Math.sin(c.yaw) * out;
  c.y = c.ty + high;
  c.z = c.tz - Math.cos(c.yaw) * out;
  /* Raised beds do not stop the camera, so lift it out of their soil. */
  c.y = Math.max(c.y, fixedFloorAt(world, c.x, c.z, MARGIN, .5) + LOW);
  /* On a slope the ground rises behind whoever walks down: it stays well over the grass and the steps. */
  const slope = world.ground?.(c.x, c.z);
  if (slope !== undefined) c.y = Math.max(c.y, slope + 1.15);
}
