/* The pigeon's animation: key poses, one for every sixteenth of a second. Angles in degrees, lengths in the pigeon's
   own units (it is 2.4 units tall). No three.js here, so the tests can read the poses.

   ACTS    what the legs do by themselves: run idle jump slip reel frozen thaw, and fly drift duck while hero.fly has it. pose(u, m): the whole body at u (0 to 1)
   MOVES   what is played on top, when somebody asks: peck throw cheer sad sit hurt (src/game/hero.js), and at a desk: seat sat nap doze alight. On the bench: blow (lift: how far to the beak, puff: air, bounce: off the tie)
           still: the whole body, and the player waits. Otherwise only the top half, and the legs go on running.
           parts: [{ n: poses, t: table, loop: 'time' (for secs) | 'air' (until it lands) }]
           hit: the pose of the first part at which it counts. free: the player may end it. secs: how long, if nobody says
   figure(m, load)   the pose of a motor (motor.js) right now, with the move on top and with what it carries

   A pose: hips (height), feet [{ z, y, pitch }] left and right, lean twist roll squash (the body), headX headY bob reach
   (nod, turn, thrust, length of the neck), swing flare [left, right] (wings: forwards, sideways), tie, tail,
   shift (hips forwards, feet stay), side (all of it to its left), air (all of it off the ground), splay (legs apart).

   At a desk: the motor stands on the seat of a chair, CHAIR over the floor, a little before the middle of it, and the desk is in front.
     seat    sits down on it and stays, like somebody with long thin legs: the thighs lie on the seat, the shins hang from its edge, and the
             shoes just reach the floor. Until the player has had enough: then it turns to its left, where it will get off
     sat     the same for somebody who sits there already
     nap     asleep with its cheek on the desk, for secs, and then it lifts its head. Whoever asked goes on with `sat`
     doze    the other way round: its head sinks, it catches itself once, and then it lies on the desk for secs
     alight  on the floor, to the left of the chair it sat on a moment ago: it slides off the seat and stands. Whoever asked has put it there */
import { PIGEON_SCALE, POSES } from '../config.js';

export const THIGH = .46, SHIN = .52, SOLE = .14;

/** Value of a looping list of keys at u (0 to 1). */
const at = (k, u) => {
  const n = k.length, x = (u % 1 + 1) % 1 * n, i = Math.floor(x), f = x - i;
  const a = k[(i + n - 1) % n], b = k[i % n], c = k[(i + 1) % n], d = k[(i + 2) % n];
  return b + f / 2 * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
};

const G = SOLE; /* ankle height when the shoe is flat on the ground */
const foot = (k, u) => ({ z: at(k.z, u), y: Math.max(G, at(k.y, u)), pitch: at(k.pitch, u) });
const STEP = { z: [.48, .1, -.34, -.62, -.72, -.35, .15, .54], y: [.17, G, .15, .3, .66, .84, .68, .38], pitch: [-14, 0, 8, 44, 74, 60, 22, -10] };
const LEAP = [
  { z: [.05, .05, .05, -.05, -.12, .3, .34, .16, .08, .06], y: [G, G, G, .24, .46, .6, .42, .18, G, G], pitch: [0, 0, 0, 46, 40, 10, -8, 0, 0, 0] },
  { z: [-.05, -.05, -.05, -.12, -.38, -.42, -.2, -.05, -.05, -.05], y: [G, G, G, .24, .4, .52, .36, .18, G, G], pitch: [0, 0, 0, 50, 66, 62, 30, 4, 0, 0] }
];

const mix = (a, b, k) => a + (b - a) * k;
/** Between two poses: halfway, for changing from one act to another without a pop. Past 1 it exaggerates. */
export function blend(p, q, k) {
  const r = {};
  for (const key in q)
    r[key] = key === 'feet' ? q.feet.map((f, i) => ({ z: mix(p.feet[i].z, f.z, k), y: mix(p.feet[i].y, f.y, k), pitch: mix(p.feet[i].pitch, f.pitch, k) }))
      : Array.isArray(q[key]) ? q[key].map((v, i) => mix(p[key][i], v, k)) : mix(p[key] ?? q[key], q[key], k);
  return r;
}

/* ---------- Tables: one column per pose ---------- */

const FEET = [{ z: .09, y: G, pitch: 0 }, { z: -.07, y: G, pitch: 0 }];
/** Standing still. Whatever a table leaves out is as it is here. */
const STAND = { hips: 1.05, feet: FEET, lean: 3, twist: 0, roll: 0, squash: 1, headX: 0, headY: 0, bob: 0, reach: 1, swing: [-4, -4], flare: [16, 16], tie: 4, tail: 66, shift: 0, side: 0, air: 0, splay: 0 };

const pick = (v, i) => typeof v === 'number' ? v : v[Math.min(i, v.length - 1)];
/** Pose i of a table. A row is one number for all poses or one for each (the last is held). swing and flare: one row for
    both wings, or [left, right]. feet: [left, right] of { z, y, pitch }, with y counted from the ground. */
function cut(t, i) {
  const q = {};
  for (const k in t) {
    const v = t[k];
    q[k] = k === 'feet' ? v.map(f => ({ z: pick(f.z, i), y: G + pick(f.y ?? 0, i), pitch: pick(f.pitch ?? 0, i) }))
      : k === 'swing' || k === 'flare' ? (Array.isArray(v) && Array.isArray(v[0]) ? [pick(v[0], i), pick(v[1], i)] : [pick(v, i), pick(v, i)])
      : pick(v, i);
  }
  return q;
}

/** Where the beak lands, in metres ahead of the middle of the body and above its feet: as far as max if nothing is in the way,
    else a little way (press) into what is. With less room the hips go back instead (give, in metres at most), and after that
    the lunge gets shorter. */
export const PECK_FAR = { max: 1.2, min: .55, high: .6, press: .04, give: .3, pull: [.4, .8, 1, 1, .5, 0] };
/* Rears back for two poses, strikes on the third and stays in it for one more: that pause is the weight. */
const PECK = {
  dip: [.03, .05, -.09, -.11, -.03, 0], shift: [-.05, -.08, .13, .15, .04, 0],
  lean: [-10, -16, 44, 48, 18, 6], squash: [1.04, 1.08, .92, .9, 1.02, 1],
  headX: [-24, -34, 40, 46, 8, 0], headY: 0, bob: [0, 0, .1, .1, .03, 0], reach: [.9, .82, 1.3, 1.34, 1.05, 1],
  swing: [10, 20, -58, -64, -20, -6], flare: [26, 40, 22, 20, 24, 18], tie: [20, 36, 20, 70, 40, 10], tail: [52, 44, 104, 110, 80, 68]
};
/* Sinks under the load with both wings on it, springs up, lets go on the fourth pose, and the wings follow it down. */
const THROW = {
  dip: [-.1, -.17, -.03, .07, .02, -.06, -.02, 0], shift: [-.04, -.1, 0, .14, .16, .1, .04, 0],
  lean: [-12, -22, -4, 26, 38, 30, 14, 5], squash: [.92, .84, 1.08, 1.14, 1, .95, 1, 1],
  headX: [-10, -16, -6, 30, 24, 10, 2, 0], headY: 0, bob: 0, reach: [.82, .72, 1.1, 1.3, 1.1, 1, 1, 1],
  swing: [-12, -14, -20, -80, 74, 50, 16, -4], flare: [150, 156, 166, 158, 34, 26, 20, 18], tie: [10, 0, 30, 80, 60, 30, 14, 6], tail: [78, 88, 60, 96, 112, 100, 80, 68]
};
/* A star jump: down, up with the wings thrown open, down hard, and one more flourish. */
const CHEER = {
  air: [0, 0, 0, .14, .38, .46, .38, .14, 0], hips: [1, .88, .8, 1.08, 1.06, 1.02, 1.06, 1.08, .8, .92, 1.05, 1.06],
  feet: [{ z: [.09, .09, .09, .12, .26, .34, .28, .14, .09], y: [0, 0, 0, .06, .2, .26, .2, .04, 0], pitch: [0, 0, 0, 48, 34, 20, 10, -6, 0] },
    { z: [-.07, -.07, -.07, -.1, -.26, -.36, -.28, -.12, -.07], y: [0, 0, 0, .06, .16, .2, .16, .04, 0], pitch: [0, 0, 6, 54, 60, 50, 30, 6, 0] }],
  lean: [4, 12, 18, 0, -8, -10, -6, 2, 16, 10, 5, 3], twist: [0, 0, 0, 0, 10, 0, -10, 0, 0, 8, -6, 0], squash: [1, .9, .84, 1.12, 1.08, 1.02, 1.04, 1.08, .82, .94, 1.03, 1],
  headX: [0, 10, 16, -20, -28, -30, -24, -10, 14, 0, -4, 0], reach: [1, .95, .9, 1.1, 1.1, 1.06, 1.04, 1, .9, 1, 1, 1],
  swing: [-10, -30, -44, -10, -6, -4, -6, -8, -20, -8, -6, -5], flare: [20, 12, 8, 110, 150, 162, 150, 128, 70, 104, 60, 24],
  tie: [4, 0, -6, 30, 80, 100, 70, 20, 64, 30, 10, 4], tail: [66, 56, 48, 80, 90, 84, 78, 70, 96, 80, 70, 66]
};
/* Breathes in, then everything hangs: head, wings, tail. While it lasts, a sigh every second. */
const SAD = [
  { hips: [1.07, 1.03, .9, .93], lean: [0, 10, 27, 22], squash: [1.05, .99, .88, .92], headX: [-8, 18, 64, 52], reach: [1.04, 1, .82, .88],
    swing: [-4, 6, 26, 22], flare: [18, 10, 2, 4], tie: [4, 2, -8, -6], tail: [66, 54, 22, 30] },
  { hips: [.93, .935, .94, .95, .96, .97, .975, .95, .9, .905, .91, .915, .92, .925, .93], lean: [22, 22, 21, 20, 19, 18, 18, 23, 27, 26, 25, 24, 23, 22],
    squash: [.92, .93, .94, .955, .97, .98, .985, .94, .88, .89, .9, .905, .91, .915, .92], headX: [52, 51, 49, 47, 45, 43, 42, 50, 62, 60, 58, 56, 54, 53, 52],
    headY: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 12, 0, -12, -9, 0], reach: [.88, .88, .89, .9, .91, .92, .92, .88, .82, .83, .84, .85, .86, .87, .88],
    swing: [22, 22, 21, 20, 19, 18, 18, 23, 27, 26, 25, 24, 23, 22], flare: [4, 4, 5, 6, 7, 8, 8, 4, 2, 2, 3, 3, 4], tie: -6,
    tail: [30, 30, 31, 33, 35, 37, 38, 30, 22, 24, 26, 27, 28, 29, 30] },
  { hips: [1, 1.06, 1.05], lean: [12, 2, 3], squash: [.98, 1.04, 1], headX: [26, -4, 0], reach: [.96, 1.03, 1], swing: [8, -2, -4], flare: [10, 18, 16], tie: [0, 8, 4], tail: [46, 70, 66] }
];
const SEAT = { z: .72, y: .02, pitch: -66 }, SAT = { hips: .22, shift: -.2, feet: [SEAT, SEAT], splay: 36, lean: -8, swing: 14, flare: 13, tie: 12, tail: 100 };
/* Getting up, also after a fall: rocks back, pulls the feet in under it, and pushes. */
const RISE = {
  hips: [.24, .34, .7, 1.1, 1.05], shift: [-.24, -.1, 0], splay: [20, 10, 0],
  feet: [{ z: [.72, .4, .14, .09], y: [.1, .14, 0], pitch: [-50, -20, 0] }, { z: [.72, .36, .02, -.07], y: [.12, .16, .08, 0], pitch: [-44, -16, 6, 0] }],
  lean: [-20, 26, 30, 4, 3], squash: [1.02, .88, 1.04, 1.06, 1], headX: [-10, 20, 10, -6, 0],
  swing: [30, -40, -30, -8, -4], flare: [40, 30, 44, 26, 16], tie: [30, 0, 20, 10, 4], tail: [96, 90, 80, 62, 66]
};
/* Down on the floor with the legs out in a V, so that the shoes show from behind. */
const SIT = [
  { hips: [.9, .6, .2, .27, .22], shift: [0, -.12, -.2], splay: [0, 8, 22, 28, 26],
    feet: [{ z: [.09, .3, .66, .72], y: [0, .1, .16, .04, .02], pitch: [0, -20, -58, -70, -66] }, { z: [-.07, .22, .64, .72], y: [0, .12, .2, .06, .02], pitch: [0, -16, -50, -72, -66] }],
    lean: [14, 4, -16, -4, -8], squash: [.94, 1.04, .8, 1.06, .98], headX: [8, -6, 14, -4, 0], reach: [1, 1.04, .88, 1.04, 1],
    swing: [-20, 10, 20, 0, -4], flare: [24, 50, 64, 36, 22], tie: [10, 50, 80, 30, 12], tail: [60, 80, 112, 104, 100] },
  { ...SAT, squash: [.98, .99, 1, 1.01, 1.02, 1.01, 1, .99, .98, .99, 1, 1.01, 1.02, 1.01, 1, .99], headY: [30, 30, 28, 20, 0, -20, -28, -30, -30, -30, -28, -20, 0, 20, 28, 30],
    feet: [{ ...SEAT, pitch: [-66, -56, -66, -56, -66] }, { ...SEAT, pitch: [-66, -66, -66, -66, -66, -66, -66, -66, -66, -56, -66, -56, -66] }] },
  RISE
];
/* Knocked off its feet: folds round the blow, flies with the legs in front, lands sitting, sees stars, gets up. He looks ahead while he flies, and the tie stays well under the beak: with the head on
   his breast it went right through his face (the user, 25/12/2026: «mouth looks weird for a frame»). */
const HURT = [
  { air: [.06, .1], hips: [.98, 1.04], shift: [-.1, -.16], feet: [{ z: [.3, .5], y: [.16, .34], pitch: [-20, -36] }, { z: [.16, .38], y: [.1, .28], pitch: [-10, -30] }],
    lean: [-26, -42], squash: [.78, 1.12], twist: [8, -6], roll: [6, -4], headX: [18, 6], reach: [.86, 1.1], swing: [64, 84], flare: [44, 70], tie: [40, 52], tail: [30, 14] },
  { air: .1, hips: 1.02, shift: -.18,
    feet: [{ z: [.56, .4, .52, .36], y: [.4, .3, .36, .26], pitch: [-40, -24, -36, -20] }, { z: [.36, .54, .4, .56], y: [.26, .38, .3, .4], pitch: [-20, -38, -26, -40] }],
    lean: [-50, -56, -60, -54], squash: [1.06, 1, 1.04, .98], roll: [5, -5, 4, -4], twist: [6, -6, 5, -5], headX: [2, -6, 0, -8], reach: 1.06,
    swing: [[70, 40, 66, 44], [40, 70, 44, 66]], flare: [[80, 112, 84, 108], [112, 80, 108, 84]], tie: [58, 66, 62, 64], tail: [12, 20, 10, 18] },
  { ...SAT, hips: [.2, .36, .22], splay: [30, 34, 28, 26], feet: [{ z: [.6, .78, .72], y: [.56, .3, .06, .02], pitch: [-30, -50, -64, -66] }, { z: [.56, .7, .72], y: [.44, .36, .1, .02], pitch: [-20, -44, -60, -66] }],
    lean: [-44, -12, -16, -8], squash: [.72, 1.1, .92, .98], headX: [-26, 22, 6, 0], reach: [.84, 1.08, .96, 1], swing: [6, 20, 4, -4], flare: [86, 60, 34, 24], tie: [58, 44, 20, 12], tail: [120, 110, 102, 100] },
  { ...SAT, squash: .98, flare: 26, headY: [22, 16, 0, -16, -22, -16, 0, 16], headX: [0, 10, 14, 10, 0, -10, -14, -10], roll: [4, 3, 0, -3, -4, -3, 0, 3] },
  { ...RISE, headY: [0, 0, 24, -22, 0] }
];
/* ---------- On a chair, at a desk ---------- */

/** A chair of the department is .465 m high, and so far to the side of it the pigeon stands when it has got off. */
export const CHAIR = .465 / PIGEON_SCALE, ASIDE = .66 / PIGEON_SCALE;
/* The feet as they hang from the edge of the seat, toes down to the floor. y from the seat. */
const HANG = [{ z: .4, y: -CHAIR + .07, pitch: 22 }, { z: .37, y: -CHAIR + .06, pitch: 14 }];
const SEATED = { hips: .24, shift: .04, feet: HANG, splay: 5, lean: -1, swing: 5, flare: 12, tie: 6, tail: 94 };
/* Comes down on it: hangs over the seat for a pose, drops, and the springs of nobody answer. */
const SEAT_DOWN = {
  hips: [.52, .34, .19, .27, .24], shift: [-.04, 0, .04], lean: [12, 6, -6, 1, -1], squash: [.98, 1.04, .86, 1.05, 1], headX: [6, -4, 12, -4, 0],
  feet: [{ z: [.2, .32, .4], y: [-CHAIR + .02, -CHAIR + .12, -CHAIR + .07], pitch: [0, 30, 22] }, { z: [.1, .26, .37], y: [-CHAIR + .02, -CHAIR + .1, -CHAIR + .06], pitch: [0, 26, 14] }],
  splay: [0, 3, 5], swing: [-10, 8, 14, 6, 5], flare: [30, 44, 26, 14, 12], tie: [10, 40, 50, 14, 6], tail: [70, 84, 100, 96, 94]
};
/* Sits and listens: breathes, looks at the board, now and then at whoever sits beside it, and swings one foot. */
const SEAT_STAY = { ...SEATED, squash: [1, 1.005, 1.012, 1.016, 1.018, 1.016, 1.012, 1.005, 1, .996, .992, .99, .989, .99, .992, .996],
  headX: [-3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -2, 0, 0, -2, -3, -3], headY: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8, 14, 14, 8, 0, 0],
  feet: [HANG[0], { ...HANG[1], z: [.37, .37, .37, .37, .39, .43, .45, .43, .39, .37], pitch: [14, 14, 14, 14, 10, 4, 0, 4, 10, 14] }] };
/* His feet stay planted on the same footrest. Five poses to draw breath, twelve for the pea.
   The wing on the far side cups the barrel. He lets it fall before he turns to the engine. */
const TOWARD = [0, 3, 8, 12, ...Array(14).fill(13), 9, 5];
const BLOW = {
  ...SEATED,
  lean: [-1, 3, 5, -2, -9, 3, 7, 5, 8, 6, 8, 6, 9, 7, 9, 7, 9, 6, 4, 1, -3, -5, -5, -4, -4, -4, -3, -2, -1],
  squash: [1, .97, 1, 1.07, 1.14, 1.08, 1.04, 1.05, 1.01, 1.02, .98, 1, .96, .97, .94, .95, .92, .93, .97, 1, 1.04, 1.02, 1],
  headX: [0, 13, 9, -8, -18, 5, 9, 6, 10, 7, 11, 8, 11, 8, 12, 9, 12, 10, 6, 1, -6, -12, -16, -18, -18, -18, -14, -8, -3],
  headY: [...TOWARD, -12, -44, -80, -108, -116, -116, -88, -43, 0],
  twist: [...TOWARD, -4, -12, -20, -23, -23, -23, -17, -8, 0],
  swing: [[18, 68, 98, 117, 139, 130, 130, 131, 130, 131, 130, 131, 130, 131, 130, 131, 130, 116, 92, 61, 29, 10, 5], [5, 0, -6, -13, -16, -8, 4, 1, 4, 1, 4, 1, 4, 1, 4, 1, 4, 10, 14, 9, 5]],
  flare: [[12, -12, -21, -18, ...Array(13).fill(-20.5), -14, 4, 22, 24, 16, 12], [12, 16, 22, 28, 36, 24, 17, 20, 17, 20, 17, 20, 17, 20, 17, 20, 17, 13, 12]],
  tie: [6, 5, 4, 10, 21, 64, 83, 68, 87, 73, 86, 70, 88, 70, 87, 70, 79, 43, 18, 6, 4, 9, 6],
  lift: [0, 0, .28, .68, ...Array(13).fill(1), .83, .51, .16, 0], puff: [0, 0, 0, 0, 0, 1, .78, 1.12, .91, 1.05, .86, 1.14, .87, 1.1, .82, 1, .8, 0],
  bounce: [...Array(21).fill(0), .12, .07, 0, .035, 0]
};
/* Has had enough: leans out to its left, over the edge of the seat. */
const SEAT_OFF = { ...SEATED, lean: [6, 10], twist: [10, 18], roll: [-5, -9], headY: [24, 34], side: [.05, .12], flare: [[20, 30], [12, 12]] };
/* Asleep on the desk: the breast on its edge, the neck along it, one cheek down. It breathes with its back. */
const SLEPT = { hips: .24, shift: .02, feet: [{ ...HANG[0], z: .3, pitch: 34 }, { ...HANG[1], z: .44, pitch: 8 }], splay: 5, lean: 41, roll: -3, headX: 86, headY: 78, reach: .84, swing: 20, flare: [[15], [11]], tie: 50, tail: 80 };
const NAP = [
  { ...SLEPT, squash: [1, 1.006, 1.014, 1.022, 1.028, 1.03, 1.028, 1.022, 1.014, 1.006, 1, .996, .994, .993, .994, .996], reach: [.84, .84, .845, .85, .855, .86, .855, .85, .845, .84] },
  /* Lifts its head, not at the first try, blinks at the board, and is there. */
  { ...SEATED, lean: [41, 34, 38, 22, 8, -4, 1, -1], roll: [-3, -2, -3, 0], squash: [1, 1.03, .99, 1.04, 1.05, .98, 1.01, 1], headX: [86, 70, 78, 46, 16, -10, 2, 0],
    headY: [78, 60, 66, 30, 8, -10, 6, 0], reach: [.84, .9, .88, 1, 1.06, 1.04, 1, 1], swing: [20, 16, 18, 10, 4, 6, 5], flare: [13, 18, 16, 26, 30, 16, 12], tie: [50, 40, 44, 24, 10, 0, 6], tail: [80, 84, 82, 90, 98, 92, 94],
    feet: [{ ...HANG[0], z: [.3, .3, .3, .34, .4], pitch: [34, 34, 34, 28, 22] }, { ...HANG[1], z: [.44, .44, .44, .4, .37], pitch: [8, 8, 8, 12, 14] }] }
];
/* Falls asleep where it sits: nods, catches itself, and the head goes down for good. */
const DOZE = { ...SLEPT, lean: [2, 10, 4, 20, 34, 41], roll: [0, 0, 0, -1, -2, -3], headX: [10, 30, 8, 50, 76, 86], headY: [0, 0, 8, 34, 64, 78], reach: [1, .98, 1.02, .94, .88, .84], squash: [1, .98, 1.03, .97, .96, 1],
  swing: [6, 10, 6, 14, 18, 20], tie: [10, 24, 8, 34, 46, 50], tail: [92, 90, 94, 86, 82, 80], feet: [{ ...HANG[0], z: [.4, .4, .4, .36, .32, .3], pitch: [22, 22, 22, 28, 32, 34] }, { ...HANG[1], z: [.37, .37, .37, .4, .43, .44], pitch: [14, 14, 14, 11, 9, 8] }] };
/* Off the chair, which is to its right now: the hips slide over the edge of the seat, the left foot finds the floor, the other follows. */
const ALIGHT = {
  side: [-ASIDE, -ASIDE * .72, -ASIDE * .4, -ASIDE * .14, 0, 0], hips: [CHAIR + .24, CHAIR + .2, .98, 1.08, 1.04, 1.05], shift: [.04, .02, 0],
  feet: [{ z: [.4, .16, .09], y: [.07, 0], pitch: [22, 0] }, { z: [.37, .3, .08, -.07], y: [.06, .14, .1, 0], pitch: [14, 20, 10, 0] }],
  lean: [8, 14, 10, 2, 4, 3], roll: [-9, -12, -6, 3, 0], twist: [18, 10, 0], squash: [1, .96, 1.03, 1.05, .98, 1], headX: [4, 10, 4, -4, 0], headY: [34, 20, 0],
  splay: [5, 3, 0], swing: [5, -10, -14, -6, -4], flare: [[30, 44, 30, 18, 16], [12, 20, 24, 18, 16]], tie: [6, 30, 20, 8, 4], tail: [94, 84, 72, 62, 66]
};
/* Caught: one jolt, then a statue on tiptoe with its wings half out. */
const TOES = z => ({ z, y: [.1, .02, .06], pitch: [34, 6, 22] });
const FROZEN = { hips: [1.15, 1.05, 1.11], feet: [TOES(.09), TOES(-.07)], lean: [-7, 2, -2], squash: [1.16, .94, 1.06], headX: [-16, 4, -6], reach: [1.18, .98, 1.1],
  swing: [4, -8, -5], flare: [64, 30, 42], tie: [64, 20, 38], tail: [30, 54, 40] };
const THAW = { hips: [.98, 1.03, 1.06, 1.05], lean: [9, 5, 3], squash: [.9, .98, 1.03, 1], twist: [0, 14, -12, 4], headX: [10, 2, 0], headY: [0, -22, 18, -6], reach: [.94, 1], swing: [4, -8, -6, -5], flare: [10, 34, 28, 18], tie: [0, 20, 10, 4], tail: [60, 72, 62, 66] };
/* How the statue answers a player who pushes the stick: four poses of pulling that way, each weaker. */
const PULL = [1, -.55, .7, -.25];

/* ---------- What the legs do by themselves ---------- */

const slip = u => ({
  hips: at([.98, .9, .96, 1.02], u),
  feet: [0, .5].map(o => ({ z: .2 + .34 * Math.cos((u + o) * Math.PI * 2), y: G + Math.max(0, .34 * Math.sin((u + o) * Math.PI * 2)), pitch: -22 + 18 * Math.sin((u + o) * Math.PI * 2) })),
  lean: at([-16, -24, -14, -26], u), twist: at([12, 0, -12, 0], u), roll: at([9, 0, -9, 0], u), squash: at([1, .95, 1.03, .96], u),
  headX: -4, headY: at([10, 0, -10, 0], u), bob: at([0, .06, 0, .06], u),
  swing: [at([80, 0, -60, 20], u), at([-60, 20, 80, 0], u)], flare: [at([70, 116, 60, 100], u), at([60, 100, 70, 116], u)],
  tie: at([70, 96, 60, 88], u), tail: at([80, 92, 74, 88], u)
});
/* The run with strides of no length at all. A slower pigeon is somewhere between this and the run. */
const TROT = { hips: 1.04, feet: [{ z: 0, y: G, pitch: 0 }, { z: 0, y: G, pitch: 0 }], lean: 5, twist: 0, roll: 0, squash: 1, headX: 2, headY: 0, bob: 0, swing: [0, 0], flare: [18, 18], tie: 8, tail: 66 };

/** loop: seconds per cycle. pose(u, m): the whole body at u. */
export const ACTS = {
  /* m.gait: the length of the stride, 1 as usual (motor.js makes the steps as much quicker or slower as the speed asks) */
  run: { loop: .5, pose: (u, m) => {
    const q = {
      hips: at([1.02, .97, 1.01, 1.12, 1.02, .97, 1.01, 1.12], u),
      feet: [foot(STEP, u), foot(STEP, u + .5)],
      lean: at([15, 19, 16, 11, 15, 19, 16, 11], u), twist: at([-13, -8, 0, 8, 13, 8, 0, -8], u), roll: at([0, 4, 4, 2, 0, -4, -4, -2], u),
      squash: at([.97, .93, 1, 1.06, .97, .93, 1, 1.06], u),
      headX: 2, headY: 0, bob: at([.09, .07, .01, 0, .09, .07, .01, 0], u),
      swing: [at([-62, -44, 0, 44, 62, 44, 0, -44], u), at([62, 44, 0, -44, -62, -44, 0, 44], u)],
      flare: [18, 18], tie: at([20, 34, 48, 30, 20, 34, 48, 30], u), tail: at([66, 58, 70, 84, 66, 58, 70, 84], u)
    }, gait = m?.gait ?? 1;
    return gait === 1 ? q : blend(TROT, q, gait);
  } },
  idle: { loop: 1, pose: u => ({
    hips: at([1.06, 1.05, 1.03, 1.04], u),
    feet: FEET,
    lean: at([2, 3, 5, 3], u), twist: at([3, 3, 0, 0, -3, -3, 0, 0], u), roll: 0, squash: at([1.02, 1, .97, .99], u),
    headX: at([0, 0, 4, 0, 0, 0, 4, 0], u), headY: at([34, 34, 30, 0, -30, -30, -24, 6], u), bob: at([0, .02, .1, .02, 0, .02, .1, .02], u),
    swing: [at([-6, -4, 0, -4], u), at([-6, -4, 0, -4], u)], flare: [at([14, 17, 22, 17], u), at([14, 17, 22, 17], u)],
    tie: at([2, 5, 8, 4], u), tail: at([66, 66, 74, 66], u)
  }) },
  /* In the air from u = .25 to u = .75. */
  jump: { loop: 1, pose: u => ({
    hips: at([1.04, .92, .68, 1.06, 1.1, 1.04, 1.04, 1.04, .7, .92], u),
    feet: LEAP.map(l => foot(l, u)),
    lean: at([4, 16, 34, -4, -6, 4, 10, 12, 32, 15], u), twist: 0, roll: at([0, 0, 0, 0, 4, 6, 4, 0, 0, 0], u),
    squash: at([1, .96, .88, 1.1, 1.05, 1, 1.02, 1.05, .84, .96], u),
    headX: at([0, 4, 8, -18, -12, 2, 8, 8, 12, 4], u), headY: 0, bob: at([0, .02, .05, 0, 0, 0, 0, .02, .08, .03], u),
    swing: [0, 1].map(() => at([0, -30, -72, 10, 14, 0, 0, 0, -34, -12], u)),
    flare: [0, 1].map(() => at([14, 16, 24, 118, 66, 124, 74, 112, 34, 16], u)),
    tie: at([2, 6, 14, -4, 24, 70, 96, 60, 8, 4], u), tail: at([66, 60, 52, 88, 80, 70, 62, 58, 80, 68], u)
  }) },
  /* hero.fly: stretched out along the way with the legs behind it, one beat of the wings in four poses. */
  fly: { loop: .25, pose: u => ({
    hips: at([1.1, 1.02, 1.04, 1.12], u),
    feet: [{ z: -.34, y: .34, pitch: 58 }, { z: -.5, y: .46, pitch: 70 }],
    lean: at([34, 40, 38, 32], u), twist: 0, roll: at([3, 0, -3, 0], u), squash: at([1.06, .95, .98, 1.05], u),
    headX: -6, headY: 0, bob: at([0, .05, .04, 0], u), reach: 1.08,
    swing: [0, 1].map(() => at([-26, -8, 26, 6], u)), flare: [0, 1].map(() => at([152, 96, 44, 104], u)),
    tie: at([86, 70, 62, 80], u), tail: at([88, 78, 72, 84], u)
  }) },
  /* A fall in a dream: it hangs from its own wings, and everything that is loose floats. */
  drift: { loop: 1, pose: u => ({
    hips: at([1.04, 1.07, 1.05, 1.02], u),
    feet: [{ z: .16 + .16 * Math.sin(u * Math.PI * 2), y: .36, pitch: 16 }, { z: -.12 - .16 * Math.sin(u * Math.PI * 2), y: .28, pitch: 34 }],
    lean: at([-14, -10, -15, -19], u), twist: at([8, 0, -8, 0], u), roll: at([0, 9, 0, -9], u), squash: at([1.05, 1.03, 1.05, 1.07], u),
    headX: at([10, 4, -4, 4], u), headY: at([16, 0, -16, 0], u), bob: 0, reach: 1.06,
    swing: [at([20, 8, -8, 6], u), at([-8, 6, 20, 8], u)], flare: [at([128, 140, 130, 118], u), at([130, 118, 128, 140], u)],
    tie: at([104, 116, 122, 112], u), tail: at([96, 88, 98, 104], u), splay: 9
  }) },
  /* Under something low: folded flat, the neck stretched out before it and the wings along its sides, with short quick steps. Nothing of it is higher than 1 m. */
  duck: { loop: .3, pose: u => ({
    hips: at([.66, .6, .66, .6], u),
    feet: [0, .5].map(o => ({ z: .3 * Math.cos((u + o) * Math.PI * 2), y: G + Math.max(0, .2 * Math.sin((u + o) * Math.PI * 2)), pitch: 16 * Math.sin((u + o) * Math.PI * 2) })),
    lean: at([70, 74, 70, 74], u), twist: at([5, 0, -5, 0], u), roll: 0, squash: at([.96, .92, .96, .92], u),
    headX: at([44, 50, 44, 50], u), headY: 0, bob: at([.06, 0, .06, 0], u), reach: 1.04,
    swing: [-6, -6], flare: [9, 9], tie: at([64, 74, 64, 74], u), tail: at([22, 16, 22, 16], u)
  }) },
  /* Losing its footing on the wet floor. Feet pedal forwards, body leans back, wings paddle. */
  slip: { loop: .5, pose: slip },
  /* The same when somebody has pushed it: the feet run after the body, so they do not skate. */
  reel: { loop: .5, pose: slip },
  /* Held by somebody (hero.freeze). Now and then it trembles, and it strains when the player pushes: m.strain, m.pullX, m.pullZ */
  frozen: { pose: (u, m) => {
    const p = m.pose, q = { ...STAND, ...cut(FROZEN, p) }, k = PULL[m.strain] ?? 0, shiver = p > 6 && p % 20 > 16 ? p % 2 ? 1 : -1 : 0;
    q.lean += 13 * k * m.pullZ; q.roll = -11 * k * m.pullX + 2.5 * shiver; q.twist = 5 * k * m.pullX; q.squash -= .06 * Math.abs(k);
    q.headX += 10 * k * m.pullZ; q.tie += 22 * k; q.tail += 10 * k;
    q.flare = [q.flare[0] + 14 * Math.abs(k) + 4 * shiver, q.flare[1] + 14 * Math.abs(k) - 4 * shiver];
    return q;
  } },
  /* Let go: sags with relief and shakes it off. */
  thaw: { pose: (u, m) => ({ ...STAND, ...cut(THAW, m.pose) }) }
};

/** Pose at which each foot of the run lands: 8 poses per cycle at 16 poses per second. */
export const FOOTFALLS = { 1: 0, 5: 1 };
/** Seconds that letting go takes. */
export const THAWING = 4 / POSES;

/** The point of the act's cycle to show, 0 to 1. */
export function phase(m) {
  const t = m.pose / POSES;
  if (m.act === 'run') return m.stride % 1;
  if (m.act === 'slip' || m.act === 'reel') return t / .5 % 1;
  if (m.act === 'idle') return t % 1;
  if (m.act === 'fly' || m.act === 'drift' || m.act === 'duck') return t / ACTS[m.act].loop % 1;
  if (m.act === 'land') return Math.min(.95, .78 + t);
  const u = .27 + t;
  return u < .7 ? u : .5 + (u - .5) % .2; /* still falling: keep flapping */
}

/* ---------- What is played on top ---------- */

export const MOVES = {
  peck: { parts: [{ n: 6, t: PECK }], hit: 2 },
  throw: { parts: [{ n: 8, t: THROW }], hit: 3 },
  cheer: { still: true, parts: [{ n: 12, t: CHEER }], hit: 3, land: 8 },
  sad: { still: true, free: true, secs: 1.1, parts: [{ n: 4, t: SAD[0] }, { n: 16, t: SAD[1], loop: 'time' }, { n: 3, t: SAD[2] }] },
  sit: { still: true, free: true, secs: Infinity, parts: [{ n: 5, t: SIT[0] }, { n: 16, t: SIT[1], loop: 'time' }, { n: 5, t: SIT[2] }] },
  hurt: { still: true, secs: .3, parts: [{ n: 2, t: HURT[0] }, { n: 4, t: HURT[1], loop: 'air' }, { n: 4, t: HURT[2] }, { n: 8, t: HURT[3], loop: 'time' }, { n: 5, t: HURT[4] }] },
  seat: { still: true, free: true, secs: Infinity, parts: [{ n: 5, t: SEAT_DOWN }, { n: 16, t: SEAT_STAY, loop: 'time' }, { n: 2, t: SEAT_OFF }] },
  sat: { still: true, free: true, secs: Infinity, parts: [{ n: 16, t: SEAT_STAY, loop: 'time' }, { n: 2, t: SEAT_OFF }] },
  nap: { still: true, secs: 2, parts: [{ n: 16, t: NAP[0], loop: 'time' }, { n: 8, t: NAP[1] }] },
  doze: { still: true, secs: 4, parts: [{ n: 6, t: DOZE }, { n: 16, t: NAP[0], loop: 'time' }, { n: 8, t: NAP[1] }] },
  alight: { still: true, parts: [{ n: 6, t: ALIGHT }] },
  blow: { still: true, parts: [{ n: 29, t: BLOW }], hit: 5 }
};

/** What a load on the head does to a pose: the neck gives, the head keeps still, the body stays under it.
    load: { weight: 0 to 1, hold: both wings go up to it, flare: how far up, press: how deep it sits in the neck just now, nod } */
function laden(q, l) {
  const w = l.weight, press = l.press ?? 0;
  q.hips -= .05 * w + press * .5;
  q.lean = q.lean * (1 - .5 * w) - 2 * w;
  q.twist *= 1 - .6 * w; q.roll *= 1 - .5 * w;
  q.squash *= 1 - .03 * w - press * .3;
  q.headX = q.headX * (1 - .8 * w) - 4 * w + (l.nod ?? 0);
  q.headY *= Math.max(0, 1 - 2.5 * w);
  q.bob *= 1 - .8 * w;
  q.reach = q.reach * (1 - .16 * w) - press;
  q.tail -= 8 * w;
  if (l.hold) { const s = (q.swing[0] - q.swing[1]) * .04; q.flare = [l.flare, l.flare]; q.swing = [-12 + s, -12 - s]; }
  else { q.swing = q.swing.map(s => s * .35); q.flare = q.flare.map(f => Math.max(f, 26 + 30 * w)); }
  return q;
}

/** The whole body of a motor at its present pose. load: what it carries on its head, as laden() wants it, or null. */
export function figure(m, load = null) {
  const d = m.doing, base = { ...STAND, ...ACTS[m.act === 'land' ? 'jump' : m.act].pose(phase(m), m) };
  let q = load ? laden(base, load) : base;
  if (!d) return q;
  const move = MOVES[d.name], top = cut(move.parts[d.part].t, d.pose);
  if (move.still) return load ? laden({ ...STAND, ...top }, load) : { ...STAND, ...top };
  const held = load?.hold && d.name !== 'throw', { dip, ...rest } = top;
  if (held) { delete rest.swing; delete rest.flare; }
  q = { ...q, ...rest, hips: q.hips + dip };
  if (d.name === 'throw') return q;
  /* A peck at something near: first the hips go back, then the lunge gets shorter. Under a load it pecks with care. */
  const short = d.room > 0 ? PECK_FAR.max - d.room : 0, back = Math.min(short, PECK_FAR.give), full = 1 - (short - back) / .7;
  q.shift -= back / PIGEON_SCALE * PECK_FAR.pull[d.pose];
  const k = full * (load ? 1 - .5 * load.weight : 1);
  return k < 1 ? blend(base, q, k) : q;
}
