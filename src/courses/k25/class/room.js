/* The measures of classroom Κ25, and the arithmetic of coming in, going out and being looked at. Numbers only, no three.js, so the
   tests can stand in the doorway. x: -W at the windows to W. z: -D at the blackboard to D at the way out. Angles as everywhere:
   yaw 0 looks south, π/2 east, and a pitch above 0 looks down.

     W, D, H             half its width, half its depth, its height        DOOR   the way out: { w: half its width, h, deep }
     EXIT                { x, z, r }: the circle of docs/engine.md that takes whoever steps into the doorway out to the yard
     entry(shut, tall)   where the pigeon stands when it comes in from the yard: { x, z, yaw, pitch }
                         shut: the door in the east wall has not been opened yet. tall: the screen is higher than it is wide
     SIGHT               the first picture on an upright phone while that door is shut: { from, at, across } for game.frame, and hold, turn, yaw
     heed(dx, dz, was)   somebody who sits is spoken to from (dx, dz) away: { side, look, yaw, reach }
     PORTRAIT            how that somebody is filmed meanwhile: { tall, pitch, side, low, secs, leave } */

export const W = 5.5, D = 4.5, H = 3.2, DOOR = { w: .95, h: 2.4, deep: 1 };

/** Whoever steps into the doorway is out, wherever in its width he crosses. The circle is so large that its edge is almost a line
    across the threshold, and its middle so deep that it does not reach anybody who only walks along the wall inside. */
export const EXIT = { x: 0, z: D + .9, r: 1.05 };

const IN = 3.5, ASKEW = .3, ROUND = .8;
/** Well inside, on the way between the desks, on a line from the middle of the doorway. The camera looks along that line, so it stands
    in the doorway behind the pigeon and the first thing seen is the room: who is back in it, the board, and in the east wall the
    door that is asleep. And whoever presses S at once walks straight back out.
    While that door is shut the line is ASKEW, so that the pigeon stands between the board and the door, turned to it.
    An upright phone sees almost twice as far up and down and half as far to the sides. With the usual look half its picture is ceiling,
    so it looks down more, and then the camera is under the ceiling and not in the doorway. And to have that door in its picture at all the
    pigeon has to turn ROUND to it, further than a line through the doorway can lean: there S leads out only until the picture has turned. */
export function entry(shut = false, tall = false) {
  const turn = !shut ? 0 : tall ? ROUND : ASKEW, lean = tall ? 0 : turn;
  return { x: IN * Math.sin(lean), z: D - IN * Math.cos(lean), yaw: Math.PI - turn, pitch: tall ? .42 : .16 };
}

/** The first picture on an upright phone while that door is shut, for game.frame. The count on the board and the door are 44° apart
    even from the best corner of the room, and such a phone sees 50°. So it reads the board for `hold` seconds, and then comes round
    in `turn` to where the pigeon looks. across: 1 keeps a narrow screen from stepping back through the wall. */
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
