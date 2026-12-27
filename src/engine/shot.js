/* Where the picture is taken from. A shot is a point to look at, and how to stand to it:
     { x, y, z, yaw, pitch, reach, lift, through }
     yaw: the direction it looks along   pitch > 0 looks down   reach: metres back from the point
     lift: raised above that line (camera.js does it over soil)   through: put there by hand, so walls do not count
     alone: the player stands in front of the face that is filmed, so this picture is better without him
   Each kind of shot writes itself into `to` on every frame, because what it looks at may be walking, and returns how many times
   further back than usual this screen makes it stand (the labels want to know). createLens() shows them,
   and goes from one to the next without a jump, whatever moves meanwhile. No three.js, so the tests can stand in every corner.
   aside(): for ordinary talk, where the camera stays the player's: the yaw to swing it to, so that the face of whoever talks is seen.
   toward(): the same for somebody who talks from far away: the yaw from which he stands in the picture.
   free(): is nothing that stands between a lens and a point? Both use it, so that no post, booth, sign or neighbour is in front of who
   talks. And neither lets him stand under what lies on the picture: the talk box, the open card of the task, a panel (over). */
import { SIDE, fit, stretch } from './camera.js';
import { cast } from './physics.js';

const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const put = (to, x, y, z, yaw, pitch, reach, lift = 0, through = false) => { to.x = x; to.y = y; to.z = z; to.yaw = yaw; to.pitch = pitch; to.reach = reach; to.lift = lift; to.through = through; to.alone = false; };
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
export const behind = (to, c) => { put(to, c.tx, c.ty, c.tz, c.yaw, c.tilt, c.reach, c.y - c.ty - Math.sin(c.tilt) * c.reach, !!c.frame?.through); return stretch(c); };

/** Exactly from one point towards another. Straight down, north is at the top. across: metres from side to side round `at` that every
    screen has to show: a narrow one stands back along the same line, but only as far as that takes. Without it, `wide` times as far. */
export function still(to, { from, at, across }, wide) {
  const dx = at.x - from.x, dy = at.y - from.y, dz = at.z - from.z, flat = Math.hypot(dx, dz), own = Math.hypot(flat, dy);
  const k = across ? fit(own, across, wide) : wide;
  put(to, at.x, at.y, at.z, flat > .01 ? Math.atan2(dx, dz) : Math.PI, Math.atan2(-dy, flat), own * k, 0, true);
  return k;
}

/* Where to stand, as an angle away from the line between the two: over the player's shoulder if there is room. */
const TURNS = [.8, -.8, 1.1, -1.1, 1.3, -1.3, .5, -.5, 1.5, -1.5, 0];
/* Measured on the models. What can be in the way of the player: the head, the tip of the beak, the body and the chest. [how far ahead
   of the middle of him, half its width, and the faces it can hide: from this height, to that]
   FACE: half the width of the face of somebody 1.7 m tall, and how far it is ahead of the middle of him. */
const PLAYER = [[.34, .17, 1.1, 1.75], [.65, .04, 1.1, 1.75], [0, .36, 0, 1.25], [.15, .3, 0, 1.25]], FACE = { half: .24, out: .25 };
/** Metres between the middles of two who talk. If more than LACK of it is missing when somebody begins, he takes a step back, or moves the player, until no more than NEARLY is.
    ASKEW: whoever has the player further round than that turns his whole body to him, and not only his head (all of it in actor.js). */
export const APART = 1.4, LACK = .1, NEARLY = .015, ASKEW = 1.15;
const BACK = .08;   /* so much more room than it takes, before a player who was left out of the picture comes back into it */
/** Is the player between a lens at x, z and the face of `of`? height: of the face. slack: metres more to each side. */
function covers(x, z, of, height, player, slack) {
  const k = (of.tall ?? 1.7) / 1.7, yaw = player.yaw ?? Math.atan2(of.x - player.x, of.z - player.z);
  const fx = of.x + Math.sin(of.yaw) * FACE.out * k - x, fz = of.z + Math.cos(of.yaw) * FACE.out * k - z, far = Math.hypot(fx, fz) || 1;
  for (const [ahead, half, low, high] of PLAYER) {
    if (height < low || height > high) continue;
    const dx = player.x + Math.sin(yaw) * ahead - x, dz = player.z + Math.cos(yaw) * ahead - z, deep = (dx * fx + dz * fz) / far;
    if (deep > 0 && deep < far + .1 && Math.abs(dx * fz - dz * fx) / far < half + slack + FACE.half * k * deep / far) return true;
  }
  return false;
}
/** Somebody, from the player's side of him and past the player's shoulder, so that both are in the picture. Or a point { x, y, z }.
    His face is always free: the closer the two stand, the further to the side it goes, and if that is not enough it says `alone`.
    o: { dist, height, side, yaw, pitch }. height: of what it looks at, above the feet (his face). side: metres between him and the middle of
    the picture, away from the player. Without them, whoever is big is filmed from further away. yaw is now where the picture looks: of two good places, the nearer one wins.
    It chooses its place once, where there is room, and moves along with whoever walks. Returns to => … for every frame. */
export function portrait(world, of, player, o, yaw, wide) {
  const man = of.yaw !== undefined, { height = man ? (of.tall ?? 1.7) * .82 : 0, pitch = .1, dist = man ? Math.max(.6, (of.tall ?? 1.7) * 1.76) : 4, side = man ? Math.min(.45, dist * .15) : 0 } = o;
  const hx = player.x - of.x, hz = player.z - of.z, apart = Math.hypot(hx, hz), met = of !== player && apart > .3 && apart < 6;
  const front = met ? Math.atan2(hx, hz) : man ? of.yaw : yaw + Math.PI, up = Math.sin(pitch), out = Math.cos(pitch);
  /* One face fits any screen. The wider the view that was asked for, the more an upright phone has to step back. */
  const far = dist * (1 + (wide - 1) * Math.max(0, Math.min(1, (dist - 2.5) / 4)));
  /* A character may be solid himself, so look for walls from a little in front of him. */
  const skip = Math.min(.4, far * .3);
  const room = (x, y, z, sin, cos) => {
    const most = up < 0 ? Math.min(far, Math.max(.6, (height - LOW) / -up)) : far;
    return Math.min(most, skip + cast(world, x - sin * out * skip, y + up * skip, z - cos * out * skip, -sin * out, up, -cos * out, Math.max(0, most - skip), MARGIN));
  };
  const at = a => {
    const sin = Math.sin(a), cos = Math.cos(a), across = hz * sin - hx * cos, shift = side * (met && across < 0 ? -1 : 1);
    return { a, sin, cos, across, before: -hx * sin - hz * cos, dx: -cos * shift, dz: sin * shift };
  };
  /* How they will stand in a moment, when he has turned to the player and taken his step back. So he is filmed from where both are seen then, and best of all from where they are now already. */
  const step = apart < APART - LACK ? (APART - NEARLY) / apart : 1, turns = man && Math.abs(turn(of.yaw, front)) > ASKEW, moves = step > 1 || turns;
  const soon = man && met ? [{ x: of.x, z: of.z, tall: of.tall, yaw: turns ? front : of.yaw }, { x: of.x + hx * step, z: of.z + hz * step, yaw: player.yaw }] : null;
  /** What it costs that the player is before him, for a lens at x, z. */
  const hides = (s, x, z) => {
    if (!met) return 0;
    if (!man) return s.before > 0 && s.before < far && Math.abs(s.across) < .6 ? 3 : 0;
    return covers(x, z, soon[0], height, soon[1], moves ? BACK : 0) ? 3 : moves && covers(x, z, of, height, player, 0) ? 1 : 0;
  };
  let best = null, top = -Infinity;
  if (o.yaw !== undefined) best = at(o.yaw);
  else for (const t of TURNS) {
    const s = at(front + t + Math.PI), x = of.x + s.dx, z = of.z + s.dz, back = room(x, (of.y ?? 0) + height, z, s.sin, s.cos), clear = back / far;
    const score = 4 * clear - hides(s, x - s.sin * out * back, z - s.cos * out * back) - .35 * Math.abs(turn(yaw, s.a)) - .4 * Math.abs(Math.abs(t) - .8);
    if (score > top) { top = score; best = s; }
  }
  const { a, sin, cos, dx, dz } = best;
  let alone = false;
  return to => {
    const x = of.x + dx, y = (of.y ?? 0) + height, z = of.z + dz, back = room(x, y, z, sin, cos);
    put(to, x, y, z, a, pitch, back);
    /* Once he is out of the picture he comes back only when there is really room for him. */
    to.alone = alone = man && of !== player && covers(x - sin * out * back, z - cos * out * back, of, height, player, alone ? BACK : 0);
    return far / dist;
  };
}

/* ---------- Whoever talks is seen ---------- */
/* How far round to try, the nearest first. NEAR: metres beyond which a face is too small to turn for. The face has to be inside this
   share of the picture: EDGE to the sides (an upright phone has no room to give away), TOP and BOTTOM from its middle (the talk box is
   below, the goal above). It is never shown from behind: from there a face is the back of a head, and from the side only where nothing
   better is found (AWAY, in radians of swing). HEAD: whoever talks turns his head to the player by this share of the way (actor.js). */
const SWINGS = Array.from({ length: 20 }, (_, i) => i * .13).flatMap(a => a ? [a, -a] : [0]), NEAR = 7, EDGE = .8, TOP = .74, BOTTOM = .5, GAP = .02, TIGHTLY = .9, HEAD = .66, AWAY = .8;
const THIN = .12, FAT = .5, OWN = .45, BODY = .7;   /* metres. THIN: what stands is this much wider for the eye than for the feet. FAT: so much air a good view keeps from it, for the roofs
                                             and boards that hang over a wall. OWN: the end of the way belongs to the one looked at, with his seat or his counter.
                                             BODY: a character so near the point is the one looked at himself */
/** The picture of a camera that turns round c.tx, c.ty, c.tz: a, tilt: its angles, room: how far back it stands. → see(x, y, z), which
    gives a point to the side, up, and how deep, the first two as tangents. */
function pose(c, a, tilt, room) {
  const sa = Math.sin(a), ca = Math.cos(a), sin = Math.sin(tilt), cos = Math.cos(tilt), ex = c.tx - sa * cos * room, ey = c.ty + sin * room, ez = c.tz - ca * cos * room;
  return { a, sa, ca, room, ex, ey, ez, see: (x, y, z) => { const dx = x - ex, dy = y - ey, dz = z - ez, deep = dx * sa * cos - dy * sin + dz * ca * cos; return [(dz * sa - dx * ca) / deep, (dx * sa * sin + dy * cos + dz * ca * sin) / deep, deep]; } };
}
/** over: what lies on the picture, [{ l, r, b, t }] from -1 to 1. Is a head of that size, all in the same measure, under any of it? */
const under = (over, x, y, w, h) => over.some(o => x + w > o.l && x - w < o.r && y + h > o.b && y - h < o.t);

/** Is the way from a lens at ex, ey, ez to the point x, y, z free of everything that stands, with `grow` metres to spare? The camera's own
    arm goes through posts, booths, signs and benches (cam: false), so that it does not jump; a face behind one of them is hidden all
    the same, so here they count, but for a wall that nobody sees (air: true: the edge of the water). So does another character who stands in the way, but not the one looked at. world.blocks, if somebody
    has gathered it (sight.js): what is only seen and never felt, a board, a roof, a sail. Makes nothing new. */
export function free(world, ex, ey, ez, x, y, z, grow = THIN) {
  const dx = x - ex, dy = y - ey, dz = z - ez, d = Math.hypot(dx, dy, dz);
  if (d <= OWN) return true;
  const end = 1 - OWN / d, x0 = Math.min(ex, x) - grow, x1 = Math.max(ex, x) + grow, z0 = Math.min(ez, z) - grow, z1 = Math.max(ez, z) + grow, solids = world.solids;
  if (world.ground) for (let t = .5; t < d - OWN; t += .5) if (world.ground(ex + dx * t / d, ez + dz * t / d) > ey + dy * t / d) return false;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s.air || s.x0 > x1 || s.x1 < x0 || s.z0 > z1 || s.z1 < z0 || s.tag === 'actor' && (Math.hypot(s.x - x, s.z - z) < BODY || Math.hypot(s.x - ex, s.z - ez) < s.r + .3)) continue;
    /* a to b: the part of the way, 0 at the lens and 1 at the point, that is inside this solid */
    let a = 0, b = end;
    if (Math.abs(dy) < 1e-9) { if (ey < s.y0 || ey > s.y1) continue; }
    else { const p = (s.y0 - ey) / dy, q = (s.y1 - ey) / dy; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); if (a >= b) continue; }
    if (s.edges === undefined) {
      const ox = ex - s.x, oz = ez - s.z, R = s.r + grow, A = dx * dx + dz * dz, B = ox * dx + oz * dz, C = ox * ox + oz * oz - R * R;
      if (A < 1e-12) { if (C > 0) continue; } else {
        const D = B * B - A * C;
        if (D <= 0) continue;
        const r = Math.sqrt(D);
        a = Math.max(a, (-B - r) / A); b = Math.min(b, (-B + r) / A);
      }
    } else for (let k = 0; k < s.edges.length && a < b; k++) {
      const e = s.edges[k], out = (ex - e.x) * e.nx + (ez - e.z) * e.nz - grow, slope = dx * e.nx + dz * e.nz;
      if (Math.abs(slope) < 1e-9) { if (out > 0) b = a; }
      else if (slope < 0) a = Math.max(a, -out / slope); else b = Math.min(b, -out / slope);
    }
    if (a < b) return false;
  }
  return !(grow === THIN && world.blocks?.(ex, ey, ez, x, y, z, OWN));
}
/** A head, `half` metres wide across the way the lens looks (sa, ca), and the pigeon's own head: are both seen from the lens?
    0: no. 1: yes. 2: yes, and with air around the way to each, so that no roof or board hangs into the picture in front of them. */
function seen(world, ex, ey, ez, F, half, sa, ca, player) {
  const py = player.y + 1.4;
  if (!free(world, ex, ey, ez, F.x, F.y, F.z) || !free(world, ex, ey, ez, F.x + ca * half, F.y, F.z - sa * half) || !free(world, ex, ey, ez, F.x - ca * half, F.y, F.z + sa * half) || !free(world, ex, ey, ez, player.x, py, player.z)) return 0;
  return free(world, ex, ey, ez, F.x, F.y, F.z, FAT) && free(world, ex, ey, ez, player.x, py, player.z, FAT) ? 2 : 1;
}

/** Somebody else stands between the lens and whoever talks, F, who is `far` away: how much of the width of the picture is his, 0 to 1. A sight line that is free
    does not say that: somebody close to the lens is a wall beside it. see: of pose(). side, up: half of what the picture shows, as tangents. */
const CROWD = .09, SHOVES = 2.4;   /* so much of it nobody minds. Then what it costs, in radians of swing */
function crowded(world, F, far, see, side, up) {
  let most = 0;
  for (const s of world.solids) {
    if (s.tag !== 'actor' || Math.hypot(s.x - F.x, s.z - F.z) < BODY) continue;
    const [x, y, deep] = see(s.x, s.y1, s.z);
    if (deep < .25 || deep > far - .3 || y < -up * BOTTOM) continue;
    most = Math.max(most, (Math.min(side, x + s.r / deep) - Math.max(-side, x - s.r / deep)) / 2 / side);
  }
  return most > CROWD ? most : 0;
}

/** Somebody talks to the player while the camera is behind him (camera.js): is that face in the picture, clear of the pigeon, of the
    edges and of whatever stands in between (free)? Then null. Otherwise the yaw from which it is: over the shoulder that leaves the
    face free, the nearest one where the camera has room. null also if he is too far away to matter, or no place shows him.
    c: the camera. lens: { fov, aspect } of the picture, so that an upright phone gets its own answer.
    of: { x, y, z, yaw, tall } as an actor has them, or with at: { x, y, z }, the middle of his head. player: { x, y, z, yaw }.
    over: what lies on the picture and would cover him, see under(). */
export function aside(world, c, lens, of, player, over = []) {
  const tall = of.tall ?? 1.7, k = tall / 1.7, rf = FACE.half * k;
  const F = of.at ?? { x: of.x + Math.sin(of.yaw) * FACE.out * k, y: (of.y ?? 0) + tall * .82, z: of.z + Math.cos(of.yaw) * FACE.out * k };
  if (Math.hypot(F.x - player.x, F.z - player.z) > NEAR) return null;
  const ty = Math.tan(lens.fov * Math.PI / 360), tx = ty * lens.aspect * (lens.aspect < 1 ? .96 : EDGE), sin = Math.sin(c.tilt), cos = Math.cos(c.tilt), most = Math.max(c.reach, 2.7);
  const turned = of.yaw !== undefined, looks = turned ? of.yaw + HEAD * Math.max(-1.5, Math.min(1.5, turn(of.yaw, Math.atan2(player.x - of.x, player.z - of.z)))) : 0, ox = turned ? Math.sin(looks) : 0, oz = turned ? Math.cos(looks) : 0;
  const parts = PLAYER.map(([ahead, half, low, high]) => [player.x + Math.sin(player.yaw) * ahead, player.z + Math.cos(player.yaw) * ahead, half, player.y + low, player.y + high]);
  let best = null, least = Infinity;
  for (const d of SWINGS) {
    if (Math.abs(d) > least) break;
    const a = c.yaw + d, { sa, ca, ex, ey, ez, room, see } = pose(c, a, c.tilt, Math.min(most, cast(world, c.tx, c.ty, c.tz, -Math.sin(a) * cos, sin, -Math.cos(a) * cos, most, MARGIN)));
    const [fx, fy, deep] = see(F.x, F.y, F.z), size = rf / deep, front = turned ? ((ex - F.x) * ox + (ez - F.z) * oz) / deep : 1;
    let good = deep > 1 && Math.abs(fx) + size < tx && fy + size < ty * TOP && fy - size > -ty * BOTTOM && front > -.1 && !under(over, fx / (ty * lens.aspect), fy / ty, size / (ty * lens.aspect), size / ty);
    for (let i = 0; good && i < parts.length; i++) {
      const [px, pz, half, low, high] = parts[i], [sx, lo, near] = see(px, low, pz), hi = see(px, high, pz)[1];
      /* the tip of a beak may touch the edge of a face, a body may not */
      const wide = half < .1 ? size * .3 : size + GAP;
      good = !(near > 0 && near < deep && Math.abs(fx - sx) < half / near + wide && fy < hi + size && fy > lo - size);
    }
    const air = good ? seen(world, ex, ey, ez, F, rf, sa, ca, player) : 0;
    if (!air) continue;
    const others = crowded(world, F, deep, see, ty * lens.aspect, ty);
    if (!d && air > 1 && front > .2 && !others) return null;
    /* a little further round is better than pressed against a wall, or under what hangs from one, or at somebody's back */
    const cost = Math.abs(d) + (most - room) * .45 + (air > 1 ? 0 : TIGHTLY) + (front > .2 ? 0 : AWAY) + others * SHOVES;
    if (cost < least) { least = cost; best = d ? a : null; }
  }
  return best;
}

/* Beyond NEAR no face can be read, but one still wants to know who it is that talks and where he stands. SEEN: the share of the
   picture, from its middle, in which he counts as found. OFFS: how far to one side of him the camera may look, as shares of half of what
   it sees, the best first: he stands beside the pigeon, not behind it, and on a phone held upright that takes more. REACH: metres beyond which the camera stays where it is: the talk box says how far
   he is. TIGHT: with less room than this behind the pigeon the camera climbs and looks at the floor (camera.js), which shows nobody.
   LEVEL: how far down the camera may look at somebody far away, who stands near the top of the picture. */
const SEEN = .8, OFFS = [.3, -.3, .45, -.45, .15, -.15, .6, -.6, .8, -.8], REACH = 60, TIGHT = 2.7;
export const LEVEL = .2;
/** Somebody talks from further away than a face can be read (aside() said null). The yaw to swing the camera to, while its gaze is lifted
    to LEVEL, so that he stands in the picture beside the pigeon with nothing in front of either and nothing over him. Or null: he is
    close, he is seen already, he is too far away to turn for, or no place the camera could take shows him: a wall close behind the
    pigeon, or something that stands in the way from everywhere. Then the mark over his head and the name on the talk box say where he is
    (src/ui/voice.js). It tries the side he is on first. world, c, lens, of, player, over: as for aside(). */
export function toward(world, c, lens, of, player, over = []) {
  const p = of.at ?? of, far = Math.hypot(p.x - player.x, p.z - player.z);
  if (far <= NEAR || far > REACH) return null;
  const F = of.at ?? { x: of.x, y: (of.y ?? 0) + (of.tall ?? 1.7) * .82, z: of.z };
  const ty = Math.tan(lens.fov * Math.PI / 360), tx = ty * lens.aspect, half = Math.atan(tx), to = Math.atan2(p.x - c.tx, p.z - c.tz), off = turn(c.yaw, to);
  const most = Math.max(c.reach, 2.7), side = Math.sign(off) || 1;
  /* air: 0 if he cannot be seen from there: something is before him, the pigeon itself is, or a box lies over him. */
  const from = (a, tilt) => {
    const sin = Math.sin(tilt), cos = Math.cos(tilt), q = pose(c, a, tilt, Math.min(most, cast(world, c.tx, c.ty, c.tz, -Math.sin(a) * cos, sin, -Math.cos(a) * cos, most, MARGIN)));
    const [x, y, deep] = q.see(F.x, F.y, F.z), size = .3 / deep, [mx, high, near] = q.see(player.x, player.y + 1.85, player.z), low = q.see(player.x, player.y, player.z)[1];
    const hid = deep < 1 || Math.abs(x) > tx * SEEN || y > ty * .96 || under(over, x / tx, y / ty, size / tx, size / ty) || Math.abs(x - mx) < .42 / near + size && y < high + size && y > low;
    return { a, room: q.room, air: hid ? 0 : seen(world, q.ex, q.ey, q.ez, F, .3, q.sa, q.ca, player) };
  };
  if (from(c.yaw, c.tilt).air) return null;
  let best = null;
  const tilt = Math.min(c.tilt, LEVEL);
  /* Was it only that he looked at the ground? Then his gaze is lifted, and nothing turns. */
  if (tilt < c.tilt && from(c.yaw, tilt).air) return c.yaw;
  for (const o of OFFS) {
    const s = from(to - side * o * half, tilt);
    if (s.room < Math.min(TIGHT, most - .05) || !s.air) continue;
    /* Where the arm of the camera is cut short it stands against a wall, under whatever hangs from that: such a place is taken last. */
    if (s.air > 1 && s.room > most - .3) return s.a;
    if (s.air > 1) best ??= s;
  }
  return best && best.a;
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
