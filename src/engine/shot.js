/* A camera position described around a character, so the start screen can glide into the game. */

/** The start screen: low, from the front, with the pigeon on the right and room for the title on the left.
    yaw: turned away from the pigeon's own direction. up: height of the point it looks at. side: metres the pigeon sits right of centre. */
const POSTER = { yaw: Math.PI - .5, pitch: -.16, reach: 2.85, up: .86, side: 1.2 };
/** The same on a phone held upright: the title stands above the pigeon instead of beside it. */
const TALL = { yaw: Math.PI - .5, pitch: -.16, reach: 3.4, up: 1.7, side: .1 };
export const poster = aspect => aspect < 1 ? TALL : POSTER;

const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const between = (a, b, k) => ({
  yaw: a.yaw + turn(a.yaw, b.yaw) * k, pitch: a.pitch + (b.pitch - a.pitch) * k, reach: a.reach + (b.reach - a.reach) * k,
  up: a.up + (b.up - a.up) * k, side: a.side + (b.side - a.side) * k
});

export function shoot(view, who, s) {
  const out = Math.cos(s.pitch) * s.reach, sin = Math.sin(s.yaw), cos = Math.cos(s.yaw);
  view.aim(who.x - sin * out + cos * s.side, Math.max(who.y + .2, who.y + s.up + Math.sin(s.pitch) * s.reach), who.z - cos * out - sin * s.side, s.yaw, s.pitch);
}
