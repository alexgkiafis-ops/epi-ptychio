/* The pigeon's animation from demos/stop-motion.html: evenly spaced key poses with a smooth curve
   through them. Angles in degrees, lengths in the pigeon's own units (it is 2.4 units tall). */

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

/** loop: seconds per cycle. pose(u): the whole body at u. */
export const ACTS = {
  run: { loop: .5, pose: u => ({
    hips: at([1.02, .97, 1.01, 1.12, 1.02, .97, 1.01, 1.12], u),
    feet: [foot(STEP, u), foot(STEP, u + .5)],
    lean: at([15, 19, 16, 11, 15, 19, 16, 11], u), twist: at([-13, -8, 0, 8, 13, 8, 0, -8], u), roll: at([0, 4, 4, 2, 0, -4, -4, -2], u),
    squash: at([.97, .93, 1, 1.06, .97, .93, 1, 1.06], u),
    headX: 2, headY: 0, bob: at([.09, .07, .01, 0, .09, .07, .01, 0], u),
    swing: [at([-62, -44, 0, 44, 62, 44, 0, -44], u), at([62, 44, 0, -44, -62, -44, 0, 44], u)],
    flare: [18, 18], tie: at([20, 34, 48, 30, 20, 34, 48, 30], u), tail: at([66, 58, 70, 84, 66, 58, 70, 84], u)
  }) },
  idle: { loop: 1, pose: u => ({
    hips: at([1.06, 1.05, 1.03, 1.04], u),
    feet: [{ z: .09, y: G, pitch: 0 }, { z: -.07, y: G, pitch: 0 }],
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
  /* New: losing its footing on the wet floor. Feet pedal forwards, body leans back, wings paddle. */
  slip: { loop: .5, pose: u => ({
    hips: at([.98, .9, .96, 1.02], u),
    feet: [0, .5].map(o => ({ z: .2 + .34 * Math.cos((u + o) * Math.PI * 2), y: G + Math.max(0, .34 * Math.sin((u + o) * Math.PI * 2)), pitch: -22 + 18 * Math.sin((u + o) * Math.PI * 2) })),
    lean: at([-16, -24, -14, -26], u), twist: at([12, 0, -12, 0], u), roll: at([9, 0, -9, 0], u), squash: at([1, .95, 1.03, .96], u),
    headX: -4, headY: at([10, 0, -10, 0], u), bob: at([0, .06, 0, .06], u),
    swing: [at([80, 0, -60, 20], u), at([-60, 20, 80, 0], u)], flare: [at([70, 116, 60, 100], u), at([60, 100, 70, 116], u)],
    tie: at([70, 96, 60, 88], u), tail: at([80, 92, 74, 88], u)
  }) }
};

/** Pose at which each foot of the run lands: 8 poses per cycle at 16 poses per second. */
export const FOOTFALLS = { 1: 0, 5: 1 };

const mix = (a, b, k) => a + (b - a) * k;
/** Halfway between two poses, for changing from one act to another without a pop. */
export function blend(p, q, k) {
  const r = {};
  for (const key in q)
    r[key] = key === 'feet' ? q.feet.map((f, i) => ({ z: mix(p.feet[i].z, f.z, k), y: mix(p.feet[i].y, f.y, k), pitch: mix(p.feet[i].pitch, f.pitch, k) }))
      : Array.isArray(q[key]) ? q[key].map((v, i) => mix(p[key][i], v, k)) : mix(p[key], q[key], k);
  return r;
}
