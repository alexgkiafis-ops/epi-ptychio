/* Where the picture is taken from. A shot is a point to look at, and how to stand to it:
     { x, y, z, yaw, pitch, reach, lift, through }
     yaw: the direction it looks along   pitch > 0 looks down   reach: metres back from the point
     lift: raised above that line (camera.js does it over soil)   through: put there by hand, so walls do not count
   Each kind of shot writes itself into `to` on every frame, because what it looks at may be walking, and returns how many times
   further back than usual this screen makes it stand (the labels want to know). createLens() shows them,
   and goes from one to the next without a jump, whatever moves meanwhile. No three.js, so the tests can stand in every corner. */
import { SIDE, fit, stretch } from './camera.js';
import { cast } from './physics.js';

const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const put = (to, x, y, z, yaw, pitch, reach, lift = 0, through = false) => { to.x = x; to.y = y; to.z = z; to.yaw = yaw; to.pitch = pitch; to.reach = reach; to.lift = lift; to.through = through; };
const LOW = .24, MARGIN = .2;   /* how close the lens gets to the ground, and to a wall */

/** How much further away to stand, so that this screen shows as much from side to side as one of 16:9: about twice on a phone held upright. */
export const wide = ({ fov, aspect }) => Math.max(1, SIDE / (Math.tan(fov * Math.PI / 360) * aspect));

/* ---------- The kinds ---------- */

/* The start screen: low, from the front, with the pigeon on the right and room for the title on the left.
   yaw: turned away from the pigeon's own direction. up: height of the point it looks at. side: metres the pigeon sits right of centre. */
const POSTER = { yaw: Math.PI - .5, pitch: -.16, reach: 2.85, up: .86, side: 1.2 };
/* The same on a phone held upright: the title stands above the pigeon instead of beside it. */
const TALL = { yaw: Math.PI - .5, pitch: -.16, reach: 3.4, up: 1.7, side: .1 };
export function title(to, who, aspect, time) {
  const p = aspect < 1 ? TALL : POSTER, yaw = who.yaw + p.yaw + Math.sin(time * .35) * .1;
  put(to, who.x + Math.cos(yaw) * p.side, who.y + p.up, who.z - Math.sin(yaw) * p.side, yaw, p.pitch, p.reach);
  return 1;
}

/** Behind the player: c from camera.js. */
export const behind = (to, c) => { put(to, c.tx, c.ty, c.tz, c.yaw, c.tilt, c.reach, c.y - c.ty - Math.sin(c.tilt) * c.reach); return stretch(c); };

/** Exactly from one point towards another. Straight down, north is at the top. across: metres from side to side round `at` that every
    screen has to show: a narrow one stands back along the same line, but only as far as that takes. Without it, `wide` times as far. */
export function still(to, { from, at, across }, wide) {
  const dx = at.x - from.x, dy = at.y - from.y, dz = at.z - from.z, flat = Math.hypot(dx, dz), own = Math.hypot(flat, dy);
  const k = across ? fit(own, across, wide) : wide;
  put(to, at.x, at.y, at.z, flat > .01 ? Math.atan2(dx, dz) : Math.PI, Math.atan2(-dy, flat), own * k, 0, true);
  return k;
}

/* Where to stand, as an angle away from the line between the two: over the player's shoulder if there is room. */
const TURNS = [.8, -.8, 1.1, -1.1, .5, -.5, 1.5, -1.5, 0];
/** Somebody, from the player's side of him and past the player's shoulder, so that both are in the picture. Or a point { x, y, z }.
    o: { dist, height, side, yaw, pitch }. height: of what it looks at, above the feet (his face). side: metres between him and the middle of
    the picture, away from the player. Without them, whoever is big is filmed from further away. yaw is now where the picture looks: of two good places, the nearer one wins.
    It chooses its place once, where there is room, and moves along with whoever walks. Returns to => … for every frame. */
export function portrait(world, of, player, o, yaw, wide) {
  const man = of.yaw !== undefined, { height = man ? (of.tall ?? 1.7) * .82 : 0, side = man ? .45 : 0, pitch = .1, dist = man ? Math.max(1.3, (of.tall ?? 1.7) * 1.76) : 4 } = o;
  const hx = player.x - of.x, hz = player.z - of.z, apart = Math.hypot(hx, hz), met = of !== player && apart > .3 && apart < 6;
  const front = met ? Math.atan2(hx, hz) : man ? of.yaw : yaw + Math.PI, up = Math.sin(pitch), out = Math.cos(pitch);
  /* One face fits any screen. The wider the view that was asked for, the more an upright phone has to step back. */
  const far = dist * (1 + (wide - 1) * Math.max(0, Math.min(1, (dist - 2.5) / 4)));
  /* A character may be solid himself, so look for walls from a little in front of him. */
  const room = (x, y, z, sin, cos) => {
    const most = up < 0 ? Math.min(far, Math.max(.6, (height - LOW) / -up)) : far;
    return Math.min(most, .4 + cast(world, x - sin * out * .4, y + up * .4, z - cos * out * .4, -sin * out, up, -cos * out, Math.max(0, most - .4), MARGIN));
  };
  const at = a => {
    const sin = Math.sin(a), cos = Math.cos(a), across = hz * sin - hx * cos, shift = side * (met && across < 0 ? -1 : 1);
    return { a, sin, cos, across, before: -hx * sin - hz * cos, dx: -cos * shift, dz: sin * shift };
  };
  let best = null, top = -Infinity;
  if (o.yaw !== undefined) best = at(o.yaw);
  else for (const t of TURNS) {
    const s = at(front + t + Math.PI), clear = room(of.x + s.dx, (of.y ?? 0) + height, of.z + s.dz, s.sin, s.cos) / far;
    const hides = met && s.before > 0 && s.before < far && Math.abs(s.across) < .6;
    const score = 4 * clear - (hides ? 2 : 0) - .35 * Math.abs(turn(yaw, s.a)) - .4 * Math.abs(Math.abs(t) - .8);
    if (score > top) { top = score; best = s; }
  }
  const { a, sin, cos, dx, dz } = best;
  return to => { const x = of.x + dx, y = (of.y ?? 0) + height, z = of.z + dz; put(to, x, y, z, a, pitch, room(x, y, z, sin, cos)); return far / dist; };
}

/* ---------- Showing them ---------- */
const PARTS = ['x', 'y', 'z', 'yaw', 'pitch', 'reach', 'lift'];
const blank = () => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, reach: 0, lift: 0, through: false });

/** go(secs)            what comes next is another shot: get there in this time
    take(to, dt, world)  one frame. eye { x, y, z, yaw, pitch, roll } is where the camera stands
    k                    how much of the way there is done. Write 1 to be there now
    shake(k)             0 to 1 */
export function createLens() {
  const now = blank(), off = blank(), eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 };
  let k = 1, secs = 1, fresh = false, walls = false, room = 0, shaking = 0, clock = 0;
  return {
    eye,
    get k() { return k; }, set k(v) { k = v; if (v >= 1) fresh = false; },
    go(s) { fresh = s > 0; k = s > 0 ? 0 : 1; secs = s; },
    shake(v) { shaking = Math.max(shaking, Math.min(1, v)); },
    take(to, dt, world) {
      /* What is left of the old shot melts away on top of the new one, which stays alive all the while. */
      if (fresh) {
        for (const p of PARTS) off[p] = now[p] - to[p];
        off.yaw = turn(to.yaw, now.yaw); walls = !to.through && !now.through; room = now.reach; fresh = false;
      }
      if (k < 1) k = Math.min(1, k + dt / secs);
      const left = 1 - k * k * (3 - 2 * k);
      for (const p of PARTS) now[p] = to[p] + off[p] * left;
      now.through = to.through;
      const sin = Math.sin(now.yaw), cos = Math.cos(now.yaw), out = Math.cos(now.pitch), up = Math.sin(now.pitch);
      let back = now.reach;
      if (k < 1 && walls) {
        /* On the way it goes round corners it never chose. In at once, out slowly, like the camera behind the player. */
        const free = cast(world, now.x, now.y, now.z, -sin * out, up, -cos * out, back, MARGIN);
        back = room = Math.min(back, free < room ? free : room + (free - room) * (1 - Math.exp(-dt * 6)));
      }
      eye.x = now.x - sin * out * back; eye.y = now.y + up * back + now.lift; eye.z = now.z - cos * out * back;
      eye.yaw = now.yaw; eye.pitch = now.pitch; eye.roll = 0;
      if (shaking > 0) {
        /* Waves that never agree with each other, weaker by the square, so a small knock is really small. */
        const a = shaking * shaking;
        clock += dt; shaking = Math.max(0, shaking - dt * 1.8);
        eye.yaw += a * .035 * Math.sin(clock * 53); eye.pitch += a * .03 * Math.sin(clock * 41 + 1); eye.roll = a * .045 * Math.sin(clock * 34 + 2);
      }
    }
  };
}
