/* The measures of classroom Κ25, and the arithmetic of coming in, going out and being looked at. Numbers only, no three.js, so the
   tests can stand in the doorway. x: -W at the windows to W. z: -D at the blackboard to D at the way out. Angles as everywhere:
   yaw 0 looks south, π/2 east, and a pitch above 0 looks down.

     W, D, H             half its width, half its depth, its height        DOOR   the way out: { w: half its width, h, deep }
     EXIT                { x, z, r }: the circle of docs/engine.md that takes whoever steps into the doorway out to the yard
     WINDOWS             the three in the west wall: { z0, z1, y0, y1 }
     entry(tall)         where the pigeon stands when it comes in from the yard: { x, z, yaw, pitch }. tall: the screen is higher than it is wide
     SEATED              the camera while one sits in his own chair and listens, for game.frame
     RESTED              the same when he has woken up there: from higher, so that he sees what he sits on and at
     DROWSY              { from, at }: the eyes of whoever falls asleep there, for a still picture. at: the middle of the blackboard
     PROF                where the professor stands: left and right of the blackboard
     heed(dx, dz, was)   somebody who sits is spoken to from (dx, dz) away: { side, look, yaw, reach }
     PORTRAIT            how that somebody is filmed meanwhile: { tall, pitch, side, low, secs, leave } */

export const W = 5.5, D = 4.5, H = 3.2, DOOR = { w: .95, h: 2.4, deep: 1 };

/** Whoever steps into the doorway is out, wherever in its width he crosses. The circle is so large that its edge is almost a line
    across the threshold, and its middle so deep that it does not reach anybody who only walks along the wall inside. */
export const EXIT = { x: 0, z: D + .9, r: 1.05 };

export const WINDOWS = [-.9, 1.1, 3.1].map(z => ({ z0: z - .75, z1: z + .75, y0: 1, y1: 2.6 }));

/** Two steps inside, in the way between the desks, facing the class: the professor beside the board, everybody who sleeps, and at the right the one
    empty desk with its chair pulled out. The camera is turned a little to that desk, so that its chair is in the picture too, but no further:
    it would lose the professor, who speaks, and go looking for him (aside in src/engine/shot.js). An upright phone sees half as much from side to side:
    there it is turned to him, and the mark of the goal says where the desk is. */
export const entry = (tall = false) => ({ x: 0, z: 2.55, yaw: Math.PI + (tall ? .34 : -.15), pitch: tall ? .24 : .12 });

/** At his desk he looks over the heads at the board, and the camera is still his to turn. */
export const SEATED = { yaw: Math.PI + .3, pitch: .2, reach: 1.75, up: 1.3, across: 1.6 };
/** Nobody speaks for long now, and what matters is that he sits: his chair with the bag on it, his desk before him, and still the whole board. */
export const RESTED = { yaw: Math.PI + .44, pitch: .32, reach: 1.85, up: .94, across: 2 };
/** From his own head, over the row in front. Tall phones see the whole width of the board only from further back, so for them it is the same place. */
export const DROWSY = { from: { x: 1.9, y: 1.6, z: 2.3 }, at: { x: 0, y: 1.58, z: -D } };
export const PROF = { left: { x: -4.05, z: -3.45, yaw: .5 }, right: { x: 4.05, z: -3.5, yaw: -.5 } };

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
