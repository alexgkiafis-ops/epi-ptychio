/* The measures of classroom Κ25, and the arithmetic of coming in, going out and being looked at. Numbers only, no three.js, so the
   tests can stand in the doorway. x: -W at the windows to W. z: -D at the blackboard to D at the way out. Angles as everywhere:
   yaw 0 looks south, π/2 east, and a pitch above 0 looks down.

     W, D, H             half its width, half its depth, its height        DOOR   the way out: { w: half its width, h, deep }
     EXIT                { x, z, r }: the circle of docs/engine.md that takes whoever steps into the doorway out to the yard
     GLASS               the emergency exit in the west wall, which leads to the coast
     entry(tall)         where the pigeon stands when it comes in from the yard: { x, z, yaw, pitch }. tall: the screen is higher than it is wide
     BACK                the same when it comes back from the coast
     SIGHT               the first picture on an upright phone: { from, at, across } for game.frame, and hold, turn, yaw
     heed(dx, dz, was)   somebody who sits is spoken to from (dx, dz) away: { side, look, yaw, reach }
     PORTRAIT            how that somebody is filmed meanwhile: { tall, pitch, side, low, secs, leave } */

export const W = 5.5, D = 4.5, H = 3.2, DOOR = { w: .95, h: 2.4, deep: 1 };

/** Whoever steps into the doorway is out, wherever in its width he crosses. The circle is so large that its edge is almost a line
    across the threshold, and its middle so deep that it does not reach anybody who only walks along the wall inside. */
export const EXIT = { x: 0, z: D + .9, r: 1.05 };

/** The emergency exit in the west wall, where the third window was: a door of glass (z0 to split) and beside it a pane that does not open, with
    a paper on it (split to z1). h: how high both are. Whoever is `out` beyond the wall is on his way to the coast. It opens by itself for whoever
    is `near` its middle. */
export const GLASS = { z0: 2.25, split: 3.4, z1: 3.95, h: 2.4, out: .3, near: 2.1 };
const MIDDLE = (GLASS.z0 + GLASS.split) / 2;

const PLACE = { x: .85, z: 1.2 }, WIDE = .9, TALL = 1.47;   /* how far the picture is turned from the blackboard to the west */
/** Well inside, in the way between the desks. The camera stands in the corner behind the pigeon, so the first thing seen is the whole room: who is back in it,
    the count on the board, and at the left the door of glass with the light of the evening.
    An upright phone sees almost twice as far up and down and half as far to the sides, so it cannot have both in one picture. With the usual look half
    its picture is ceiling, so it looks down more. It reads the board first (SIGHT), and then it looks at the door. */
export const entry = (tall = false) => ({ ...PLACE, yaw: Math.PI + (tall ? TALL : WIDE), pitch: tall ? .3 : .16 });

/** Back from the coast: just inside the door of glass, and looking at the class. */
export const BACK = { x: -W + 2.6, z: MIDDLE + .13, yaw: 2.1, pitch: .16 };

/** The first picture on an upright phone, for game.frame. It reads the board for `hold` seconds, and then comes round in `turn` to where the pigeon
    looks. across: 1 keeps a narrow screen from stepping back through the wall. */
export const SIGHT = { from: { x: .5, y: 2.6, z: 4.25 }, at: { x: 0, y: 0, z: .33 }, across: 1, hold: 1.4, turn: 1.6 };
SIGHT.yaw = Math.atan2(SIGHT.at.x - SIGHT.from.x, SIGHT.at.z - SIGHT.from.z);   /* the way it looks: W goes there while it lasts */

const NECK = 1.5, FRONT = .5, ASIDE = .8, BESIDE = .12, GAP = 1.15;
/** Whoever sits faces the blackboard, and somebody speaks to it from (dx, dz) away from its chair.
      side   1: the speaker is to the east of it, -1: to the west. Straight ahead and straight behind it is `was`, so that it does not flip
      look   [to its left, up] for strike() of src/people/people.js: round to the speaker, as far as a neck goes
      yaw    where a camera looks along to see its face: from where the speaker stands, but never from further round than ASIDE,
             because a neck does not go much further, and never from straighter ahead than FRONT, where whatever stands on its
             desk hides its mouth. A speaker who is between the two is not drawn (src/main.js), one who is behind it is
      reach  how far back that camera may stand: it stays in the gap before the desk, short of the heads of the row in front,
             and ASIDE keeps it clear of whoever sits beside */
export function heed(dx, dz, was = 1) {
  const side = Math.abs(dx) < BESIDE ? was : Math.sign(dx), round = Math.abs(Math.atan2(dx, -dz)), from = Math.max(FRONT, Math.min(ASIDE, round));
  return { side, look: [-side * Math.min(NECK, round), .15], yaw: -side * from, reach: GAP / Math.cos(from) };
}
/** How that camera stands. tall: on an upright phone, which sees half as much from side to side, no further than this from the face.
    side: how far the face is from the middle of the picture, away from the pigeon. low: on a phone on its side the talk box has the top
    of the picture, so the face goes this much lower, but not as low as the stick and the buttons. secs: for the camera to get there.
    leave: the pigeon walks this far away, and the picture is its own again. */
export const PORTRAIT = { tall: 1.45, pitch: .1, side: .15, low: .1, secs: .45, leave: .6 };
