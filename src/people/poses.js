/* The poses that every person shares, whatever it looks like. Numbers only, no three.js, so the tests can check them.
     POSE[name](q, t, style)   fills the record q with the pose at t seconds (hop: fraction of the leap). style: { phase, walk, run, mow, bounce, swagger, swing }, and hip, chin for whoever stands in a way of his own (idle),
                               palm for whoever takes his head in his hand where a mower wipes his brow (wipe)
     NAMES                     idle walk run talk sit sleep cheer sad angry point hold think wave stuck knit give teach write show mow wipe stoop push puff hop
     gait(leg)                 how fast legs of that length walk and run, and go on behind a scythe, so that feet do not skate
   A record holds angles in degrees and lengths in leg lengths (hip to sole), so one set of poses fits a creature of
   twenty centimetres and one of three metres. src/people/people.js turns it into joints, 16 times a second.
   Arms are written for whoever has arms. A bird takes the same pose with its wings (bird.js). */

export const NAMES = ['idle', 'walk', 'run', 'talk', 'sit', 'sleep', 'cheer', 'sad', 'angry', 'point', 'hold', 'think', 'wave', 'stuck', 'knit', 'give', 'teach', 'write', 'show', 'mow', 'wipe', 'stoop', 'push', 'puff', 'hop'];
export const RATE = 16;

const TAU = Math.PI * 2;
/** Value of a looping list of keys at u (0 to 1): a smooth curve through them. */
const at = (k, u) => {
  const n = k.length, x = (u % 1 + 1) % 1 * n, i = Math.floor(x), f = x - i;
  const a = k[(i + n - 1) % n], b = k[i % n], c = k[(i + 1) % n], d = k[(i + 2) % n];
  return b + f / 2 * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
};
/** A sine that goes round n times in a loop. */
const wave = (u, n = 1, from = 0) => Math.sin((u * n + from) * TAU);
const set = (list, ...v) => { for (let i = 0; i < v.length; i++) list[i] = v[i]; };

/** hx, hz: hips sideways (to its left) and forwards. hy: their height, 1 with straight legs. sit: 1 on a seat or the ground.
    pelvis, head: [pitch, turn to its left, tilt to its right]. lean, twist, roll, squash: the chest.
    aL, aR: [arm forwards, arm out, elbow, forearm turned inwards]. fL, fR: [out, up, forwards, toes down, toes out].
    brow: 0 as the face is at rest, 1 shut, -1 wide open. frown: 1 angry, -1 sorry. mouth: 0 to 1. gaze: [to its left, up]. ears: 1 pricked, -1 flat.
    tail: [raised, to its left]. still: 1 does not even blink.
    tool: what he works with in both hands, a scythe (wear.js): [to its left, up, forwards] of the heel of its blade, in lengths of the tool and not of his legs,
    [turned to its left, tipped up] in degrees: at 0 the blade lies flat and points to his left, and the shaft comes back to him. The last: 1 the pose says
    where it is, 0 he has it as he has it when he does nothing with it (people.js). */
export const blank = () => ({
  hx: 0, hy: 1, hz: 0, sit: 0, pelvis: [0, 0, 0], lean: 0, twist: 0, roll: 0, squash: 1, head: [0, 0, 0],
  aL: [0, 0, 0, 0], aR: [0, 0, 0, 0], fL: [0, 0, 0, 0, 0], fR: [0, 0, 0, 0, 0],
  brow: 0, frown: 0, mouth: 0, gaze: [0, 0], ears: 0, tail: [0, 0], still: 0, tool: [0, 0, 0, 0, 0, 0]
});

/** Loop lengths and speeds for legs of a given length in metres. Short legs are quick, long ones take their time. */
export function gait(leg) {
  const pace = Math.sqrt(Math.max(.04, leg) / .5), whole = (secs, least) => Math.max(least, Math.round(secs * pace * RATE)) / RATE;
  const walk = whole(.75, 4), run = whole(.5, 4), mow = whole(1.9, 16);
  return { walk, run, mow, speed: { walk: 2 * STEP.walk * leg / (.5 * walk), run: 2 * STEP.run * leg / (STANCE * run), mow: STEP.mow * leg / mow } };
}
/* Half a step, in leg lengths, and the part of a running stride with a foot on the ground. mow: how far he goes on with every stroke of the scythe. */
const STEP = { walk: .4, run: .46, mow: .34 }, STANCE = .36;

function stand(q) {
  q.hx = 0; q.hy = .975; q.hz = 0; q.sit = 0; q.lean = 1; q.twist = 0; q.roll = 0; q.squash = 1;
  set(q.pelvis, 0, 0, 0); set(q.head, 0, 0, 0);
  set(q.aL, 2, 9, 16, 12); set(q.aR, 2, 9, 16, 12);
  set(q.fL, 0, 0, .03, 0, 10); set(q.fR, 0, 0, -.03, 0, 10);
  q.brow = 0; q.frown = 0; q.mouth = 0; set(q.gaze, 0, 0); q.ears = 0; set(q.tail, 0, 0); q.still = 0; set(q.tool, 0, 0, 0, 0, 0, 0);
}

/* One foot through a step: on the ground it goes straight back, so the body can go straight on. s: 0 as the heel lands. */
function stride(f, s, half, lift, stance, kick) {
  s = (s % 1 + 1) % 1;
  if (s < stance) {
    const k = s / stance;
    f[1] = 0; f[2] = half * (1 - 2 * k);
    f[3] = k < .15 ? -18 * (1 - k / .15) : k > .62 ? 40 * ((k - .62) / .38) ** 1.4 : 0;
  } else {
    const k = (s - stance) / (1 - stance), e = k * k * (3 - 2 * k);
    f[1] = lift * Math.sin(Math.PI * Math.min(1, k * 1.12)) ** .8; f[2] = half * (2 * e - 1);
    f[3] = k < .3 ? 40 + (kick - 40) * k / .3 : kick + (-18 - kick) * ((k - .3) / .7) ** .8;
  }
}

/* A foot that goes on by `step` in every loop while the body goes on evenly: on the ground it goes straight back, and from `from` on, for LIFT of the loop, it is put
   forwards. c: where it is in the middle of all that. */
const LIFT = .17;
function shuffle(f, u, from, c, step) {
  const k = Math.max(0, Math.min(1, (u - from) / LIFT)), e = k * k * (3 - 2 * k);
  f[2] = c + step * (e - u - (.5 - from - LIFT / 2)); f[1] = k < 1 ? .07 * Math.sin(Math.PI * k) : 0; f[3] = k < 1 ? -12 * Math.sin(Math.PI * k) : 0;
}
/* One stroke of the scythe in sixteen parts. SWING: where the heel of the blade is, degrees to his left of straight ahead. BACK: how high it is carried back, in its
   own lengths. CUT: how hard he pulls. */
const SWING = [54, 47, 30, 6, -22, -46, -61, -68, -68, -55, -14, 32, 57, 61, 57, 55], BACK = [.03, .06, .085, .095, .09, .075, .05, .025, .005, 0, 0, 0, 0, 0, .005, .015], CUT = [0, 0, 0, 0, 0, 0, 0, .05, .3, .85, 1, .85, .4, .1, 0, 0];
/* The scythe at work. REACH: how far the heel of its blade is from the point it goes round, which is AHEAD of him: both in its own lengths. OPEN: degrees its shaft is
   turned off that point, so that its upper grip is before his left hip. */
export const SCYTHE = { reach: .95, ahead: .1, open: 7, low: .024 };
/* The left arm at the brow, for somebody of the usual build. Whoever is built otherwise has his own brow elsewhere, and people.js takes his wrist there. */
export const WIPE = [112, 14, 128, 74];
/* The left arm across the belly of whoever thinks, the hand under the other elbow. Whoever has hands and a narrow body lays his own there (people.js). */
export const ACROSS = [12, -2, 88, 80];

export const POSE = {
  /* Breathing, and the weight going slowly from one leg to the other. */
  idle(q, t, S) {
    stand(q);
    /* S.hip: he stands on one leg, 1 his left and -1 his right, with that hip out and his shoulders the other way, and the other foot is set out before him. His weight stays there, and sways only a little */
    const u = t / 4 + S.phase, b = wave(u, 1.5), w = S.hip ? S.hip * (1.08 + .1 * wave(u)) : wave(u), tilt = S.hip ? 1.6 : 1;
    if (S.hip) { const free = S.hip > 0 ? q.fR : q.fL, firm = S.hip > 0 ? q.fL : q.fR; free[0] = .04; free[2] = .1; free[4] = 24; firm[2] = -.03; firm[4] = 6; }
    q.hx = .085 * w; q.pelvis[2] = 3 * w * tilt; q.roll = -2.2 * w * tilt; q.hy = .972 - .012 * Math.min(1, Math.abs(w)) + .008 * b;
    q.squash = 1 + .024 * b; q.lean = 1.5 + 1.2 * b;
    q.aL[0] = 2 + 3 * wave(u, 1, .2); q.aR[0] = 2 - 3 * wave(u, 1, .2); q.aL[1] = q.aR[1] = 9 + 2.5 * b;
    q.head[2] = 2 * wave(u, 1, .3); q.head[0] = -1.5 * b;
    /* S.chin: degrees his head is bowed while his eyes stay on what is before him: a look over the rim of his glasses */
    if (S.chin) { q.head[0] += S.chin; q.gaze[1] = S.chin / 10; }
    q.tail[1] = .6 * wave(u, 2); q.tail[0] = .1 * b;
  },

  /* One hand makes the point, twice, then the other agrees. The mouth is not ours to move. */
  talk(q, t, S) {
    POSE.idle(q, t, S);
    const u = t / 2.5 + S.phase, r = at([0, .9, 1, .8, 1, .9, .25, 0, 0, 0, 0, 0], u), l = at([0, 0, 0, 0, 0, 0, .3, .85, 1, .8, .3, 0], u);
    const beat = at([0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0], u);
    set(q.aR, 2 + 50 * r, 9 + 10 * r, 16 + 74 * r - 26 * beat * r, 12 - 34 * r);
    set(q.aL, 2 + 34 * l, 9 + 8 * l, 16 + 62 * l - 22 * beat * l, 12 - 20 * l);
    q.lean += 3.5 * beat; q.head[0] += 6 * beat - 2; q.head[2] += 3 * wave(u); q.hy -= .012 * beat;
    q.brow = -.3; q.ears = .3;
  },

  walk(q, t, S) {
    stand(q);
    const u = t / S.walk, c = Math.cos(u * TAU), s = Math.sin(u * TAU), two = Math.cos((u - .29) * 2 * TAU);
    stride(q.fL, u, STEP.walk, .2, .5, 58); stride(q.fR, u + .5, STEP.walk, .2, .5, 58);
    q.fL[4] = q.fR[4] = 6;
    q.hy = .905 + .03 * S.bounce * two; q.hx = .06 * S.swagger * s;
    set(q.pelvis, 0, -9 * c, 4 * S.swagger * s);
    q.lean = 5 + 1.5 * two; q.twist = 7 * S.swing * c; q.roll = -3 * S.swagger * s; q.squash = 1 + .022 * S.bounce * two;
    set(q.aL, -27 * S.swing * c, 9, 18 + 12 * Math.max(0, -c), 12); set(q.aR, 27 * S.swing * c, 9, 18 + 12 * Math.max(0, c), 12);
    q.head[0] = -2 - 1.5 * two; q.head[1] = -3 * S.swing * c;
    q.tail[1] = .8 * s; q.ears = .1 * two;
  },

  /* The path already lifts the whole body. Fold both legs, spread the wings for balance and
     reach with the leading foot on the way down. t runs from take-off to landing. */
  hop(q, t) {
    stand(q);
    const k = Math.min(1, Math.max(0, t)), up = 4 * k * (1 - k);
    q.hy = .82 + .1 * up; q.lean = 14 - 9 * up; q.head[0] = 18 * k - 10;
    q.squash = .92 + .12 * up; q.ears = .6; q.brow = -.35;
    set(q.aL, 10, 32 + 77 * up, 28, 0); set(q.aR, 14, 32 + 77 * up, 24, 0);
    set(q.fL, .06, .36 * up, .13 + .24 * k, 14 - 26 * k, 8);
    set(q.fR, .06, .28 * up, -.32 + .23 * k, 38 * up, 10);
    set(q.tail, .7 * up, 0);
  },

  /* Both feet leave the ground twice in every stride. */
  run(q, t, S) {
    stand(q);
    const u = t / S.run, c = Math.cos(u * TAU), s = Math.sin(u * TAU), two = Math.cos((u - .18) * 2 * TAU);
    stride(q.fL, u, STEP.run, .46, STANCE, 82); stride(q.fR, u + .5, STEP.run, .46, STANCE, 82);
    q.fL[4] = q.fR[4] = 2;
    q.hy = .84 - .06 * two; q.hx = .03 * s;
    set(q.pelvis, 4, -12 * c, 3 * s);
    q.lean = 17 - 3 * two; q.twist = 13 * c; q.roll = -3 * s; q.squash = 1 - .045 * two;
    set(q.aL, -52 * c - 6, 12, 84 - 14 * c, 8); set(q.aR, 52 * c - 6, 12, 84 + 14 * c, 8);
    q.head[0] = -9 + 2 * two; q.head[1] = -5 * c;
    q.tail[0] = .6; q.tail[1] = s; q.ears = -.5 - .3 * two; q.brow = -.3;
  },

  /* On a seat if the model is given one, otherwise on the ground. The model works out the legs. */
  sit(q, t, S) {
    stand(q);
    const u = t / 4 + S.phase, b = wave(u, 1.5);
    q.sit = 1; q.lean = 5 + 1.2 * b; q.squash = 1 + .024 * b; q.head[0] = -3 - 1.5 * b; q.head[2] = 2 * wave(u);
    set(q.aL, 34, 5, 46, 14); set(q.aR, 34, 5, 46, 14);
    set(q.fL, .1, 0, 0, 0, 16); set(q.fR, .1, 0, 0, 0, 16);
    q.tail[1] = .5 * wave(u, 2);
  },

  /* Out on its feet. Now and then the head drops too far and comes back up with a start. */
  sleep(q, t, S) {
    stand(q);
    const u = t / 5 + S.phase, b = wave(u, 2), start = at([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .3, 1, -2.2, -.6], u);
    q.hy = .94 - .012 * b; q.hx = .07; q.pelvis[2] = 3; q.roll = -2;
    q.lean = 15 + 3 * b + 2 * start; q.squash = 1 + .04 * b;
    set(q.head, 36 + 4 * b + 9 * start, -8, 12 + 2 * start);
    set(q.aL, 7 + b, 5, 8, 24); set(q.aR, 7 + b, 5, 8, 24);
    q.brow = start < -1 ? -.6 : 1; q.mouth = .14 + .1 * Math.max(0, b); q.ears = -.6; set(q.tail, -.8, 0);
  },

  /* Down, up off the ground with both arms, down hard, and once more with feeling. One second. */
  cheer(q, t) {
    stand(q);
    const u = t;
    const air = at([0, 0, 0, 0, .14, .3, .36, .3, .14, 0, 0, 0, 0, 0, 0, 0], u), up = Math.max(0, air);
    q.hy = at([.95, .84, .78, .92, 1.1, 1.24, 1.29, 1.23, 1.08, .88, .8, .87, .96, .99, .97, .96], u);
    q.lean = at([4, 12, 18, 6, -6, -8, -6, -2, 4, 12, 16, 8, 2, 0, 2, 4], u);
    q.squash = at([1, .95, .9, 1.04, 1.08, 1.04, 1, 1, 1.02, .92, .88, .96, 1.02, 1, 1, 1], u);
    const out = at([20, 24, 30, 90, 150, 165, 168, 165, 160, 150, 140, 152, 162, 150, 110, 50], u), bend = at([40, 70, 92, 40, 10, 5, 5, 8, 14, 30, 40, 24, 12, 20, 40, 48], u);
    set(q.aL, 6, out, bend, 0); set(q.aR, 6, out + 4 * wave(u, 4), bend, 0);
    set(q.fL, .04 + .1 * up, up, .02, 70 * up, 14); set(q.fR, .04 + .1 * up, up * .9, -.02, 60 * up, 14);
    q.head[0] = -14 * Math.min(1, up * 4) + 6 * (q.squash < .95 ? 1 : 0);
    q.brow = -1; q.mouth = .35 + 1.6 * up; q.ears = .8; set(q.tail, .9, wave(u, 4));
  },

  /* Everything hangs. Every few seconds a sigh goes through it. */
  sad(q, t, S) {
    stand(q);
    const u = t / 4.5 + S.phase, sigh = at([0, 0, 0, .2, 1, -.7, -.25, 0], u), w = wave(u);
    q.hy = .955 + .012 * sigh; q.hx = .03 * w; q.lean = 13 - 4 * sigh; q.squash = 1 + .05 * sigh; q.roll = 1.5 * w;
    set(q.head, 30 - 7 * sigh, 0, 4 * w);
    set(q.aL, 10, 3, 6, 26); set(q.aR, 10, 3, 6, 26);
    set(q.fL, -.02, 0, 0, 0, -4); set(q.fR, -.02, 0, 0, 0, -4);
    q.brow = .34; q.frown = -1; q.ears = -1; set(q.tail, -1, 0); set(q.gaze, 0, -.8);
  },

  /* Fists, elbows out, shaking, and one foot that comes down on the ground as if the ground had done it. */
  angry(q, t) {
    stand(q);
    const u = t / 1.5, shake = Math.floor(t * RATE + .001) % 2 ? 1 : -1;
    const foot = Math.max(0, at([0, 0, 0, 0, 0, .1, .3, .34, 0, 0, 0, 0], u)), slam = Math.max(0, at([0, 0, 0, 0, 0, 0, 0, 0, 1, .4, .1, 0], u));
    q.hy = .95 + .14 * foot - .08 * slam; q.squash = 1 + .1 * foot - .1 * slam; q.lean = 9 + 7 * slam - 12 * foot; q.hx = .05 + .05 * Math.min(1, foot * 4);
    set(q.head, -5 + 10 * slam, shake * 1.5, shake * 1.5);
    set(q.aL, -12, 21 + shake * 3, 98 + shake * 5, 34); set(q.aR, -12, 21 - shake * 3, 98 - shake * 5, 34);
    set(q.fL, .04, 0, -.04, 0, 16); set(q.fR, .05, foot, .14, -30 * Math.min(1, foot * 4), 16);
    q.brow = .3; q.frown = 1; q.ears = -.8; set(q.tail, .5, shake); q.mouth = .55 * slam;
  },

  /* The right arm, straight at it, and again in case it was not clear. The other hand is on the hip. */
  point(q, t) {
    stand(q);
    const u = t / 1.75, jab = at([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, .5, .3, 1.16, 1.04], u), back = Math.max(0, 1 - jab), over = Math.max(0, jab - 1);
    q.hy = .95; q.hz = .05 + .3 * over; q.lean = 5 + 30 * over; q.twist = 13 - 8 * back; q.squash = 1 - .2 * over;
    set(q.aR, 86 - 28 * back, 2, 5 + 84 * back, 0); set(q.aL, -18, 40, 104, 74);
    set(q.fL, .03, 0, -.12, 0, 20); set(q.fR, .02, 0, .2, 0, 6);
    set(q.head, -2, 0, 0); q.brow = .16; q.frown = .55; q.ears = .5; set(q.tail, .3, 0);
  },

  /* Both arms under something, and the back a little the other way. */
  hold(q, t, S) {
    POSE.idle(q, t, S);
    const u = t / 4 + S.phase, b = wave(u, 1.5);
    set(q.aL, 22 + b, 4, 88 + 2 * b, 16); set(q.aR, 22 + b, 4, 88 + 2 * b, 16);
    q.lean -= 5; q.head[0] += 3;
  },

  /* A hand to the chin, the other arm across, the weight on one leg, eyes on the ceiling, and a toe that taps. */
  think(q, t, S) {
    stand(q);
    const u = t / 4 + S.phase, tap = Math.max(0, at([0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0], u)), toe = Math.max(0, wave(t, 2));
    q.hx = .08; q.pelvis[2] = 4; q.roll = -3; q.lean = -1 + wave(u, 1.5); q.squash = 1 + .02 * wave(u, 1.5);
    set(q.aR, 60, -8, 134 - 9 * tap, 42); set(q.aL, ...ACROSS);
    set(q.head, -7 + 2 * wave(u), 13, -8 - 2 * tap);
    set(q.fL, 0, 0, -.03, 0, 12); set(q.fR, .04, 0, .12, -16 * toe, 18);
    q.brow = .1; q.frown = .35; set(q.gaze, .7, .7); q.ears = .4; set(q.tail, .2, .5 * wave(u, 2));
  },

  /* The whole arm, from the shoulder, as if you were on a ship that is leaving. */
  wave(q, t) {
    stand(q);
    const u = t / .375, w = wave(u), slow = wave(t / 3);
    q.hx = .05; q.hy = .985; q.roll = -4 - 1.5 * w; q.pelvis[2] = 2; q.lean = -1;
    set(q.aR, 6, 148 + 12 * w, 30 + 24 * wave(u, 1, .2), 0); set(q.aL, 2, 12, 22, 12);
    set(q.fL, 0, 0, .02, 10, 12); set(q.fR, 0, 0, -.02, 10, 12);
    set(q.head, -5, 0, 6 + 2 * slow); q.brow = -1; q.mouth = .45; q.ears = .8; set(q.tail, .8, w);
  },

  /* On a seat, with needles: the two hands work against each other, twice a second, and her feet do not reach the ground.
     Every few rows she stops and counts them. */
  knit(q, t, S) {
    POSE.sit(q, t, S);
    const u = t / 4 + S.phase, count = Math.max(0, at([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .9, 1, 1, .2], t / 9 + S.phase)), c = Math.sin(t * 2 * TAU) * (1 - count), swing = wave(t / 2.6);
    q.lean = 5 + 1.2 * wave(u, 1.5); set(q.head, 11 + 8 * count, 0, 2 * wave(u) + 5 * count);
    set(q.aL, 26 + 3 * c, 5, 88 - 5 * c, 44 + 5 * c); set(q.aR, 26 - 3 * c, 5, 88 + 5 * c, 44 - 5 * c);
    set(q.fL, .02, .1 + .03 * swing, .26, -24, 8); set(q.fR, .02, .1 - .03 * swing, .26, -24, 8);
    set(q.gaze, 0, -.6); q.brow = .12 - .2 * count;
  },

  /* On the same seat: the left hand goes down beside her for what stands there, and holds it out. The right one keeps her work. */
  give(q, t, S) {
    POSE.knit(q, 0, S);
    const out = Math.min(1, Math.max(0, (t - .3) / .3)), e = out * out * (3 - 2 * out), b = wave(t / 4 + S.phase, 1.5);
    set(q.aL, 8 + 56 * e + b, 58 - 34 * e, 16 + 8 * e, 0); set(q.aR, 20, 4, 74, 36);
    q.lean = 6 + 5 * e; q.twist = 12 * (1 - e) + 4; set(q.head, 2, 0, 0); set(q.gaze, 0, 0); q.brow = -.25;
  },

  /* A lecture: slowly, the hand with the chalk makes the point, the other rests behind the back, and the weight goes from foot to foot. */
  teach(q, t, S) {
    POSE.idle(q, t, S);
    const u = t / 5 + S.phase, r = at([.2, .7, 1, 1, .8, 1, .9, .4, .2, .2], u), beat = at([0, 0, 1, 0, 0, 1, 0, 0, 0, 0], u);
    set(q.aR, 8 + 38 * r, 8 + 8 * r, 30 + 62 * r - 18 * beat * r, 8 - 20 * r); set(q.aL, -22, 6, 62, 58);
    q.lean += 2 + 2 * beat; q.head[0] += 3 * beat - 2; q.head[2] += 3 * wave(u); q.brow = -.15; q.ears = .2;
  },

  /* At the blackboard, facing it: the arm is up, and the chalk goes along in short strokes. */
  write(q, t) {
    stand(q);
    const u = t / 1.5, stroke = wave(u, 2), along = wave(u, .5);
    q.lean = 4; q.hy = .97; q.twist = -6 + 2 * along;
    set(q.aR, 96 + 7 * stroke, 6 + 8 * along, 34 - 12 * stroke, 0); set(q.aL, -14, 6, 52, 50);
    set(q.head, -8 + 2 * stroke, -6 + 3 * along, 0); set(q.gaze, -.2, .3); q.brow = .1; q.ears = .3;
  },

  /* Beside the blackboard, half turned to the class: the open hand shows what is on it, and stays there while it is being said. */
  show(q, t, S) {
    POSE.idle(q, t, S);
    const u = t / 4 + S.phase, b = wave(u, 1.5), nod = Math.max(0, at([0, 0, 1, 0, 0, 0, 1, 0], u));
    q.twist = 14; q.lean += 1; q.roll = 3;
    set(q.aL, 30 + 2 * b, 58 + 3 * b, 34 + 12 * nod, -30); set(q.aR, 6, 8, 40, 16);
    set(q.head, -2 + 4 * nod, -12, 3); q.brow = -.2; q.ears = .3;
  },

  /* With a scythe: the blade goes back to his right, high and slowly, waits there, and comes round to his left flat over the ground, with his whole body behind it and
     his weight going from the right foot to the left. With every stroke a small step: the right foot while the blade goes back, the left one before it comes. He goes
     on evenly, at gait().speed.mow, and then no foot skates. Without a scythe (wear.js) it is only the body. */
  mow(q, t, S) {
    stand(q);
    const u = ((t / (S.mow ?? 2)) % 1 + 1) % 1, swing = at(SWING, u), back = Math.max(0, at(BACK, u)), cut = Math.max(0, at(CUT, u)), k = swing / 60, a = swing * Math.PI / 180;
    q.hx = .13 * k; q.hy = .86 - .035 * cut + .25 * back; q.hz = .02 + .05 * cut;
    set(q.pelvis, 5, .3 * swing, 2.5 * k); q.lean = 25 + 7 * cut - 30 * back; q.twist = .56 * swing + .22 * Math.max(0, swing); q.roll = -4.5 * k;
    set(q.head, 17 - 40 * back, .3 * swing, 0); set(q.gaze, 0, -.5);
    shuffle(q.fR, u, .04, -.05, STEP.mow); shuffle(q.fL, u, .27, .05, STEP.mow);
    q.fL[0] = q.fR[0] = .17; q.fL[4] = 20; q.fR[4] = 14;
    set(q.aR, 30 - 10 * k, 8, 40 + 12 * k, 8); set(q.aL, 28 + 12 * k, 4, 60 - 10 * k, 20);
    set(q.tool, SCYTHE.reach * Math.sin(a), SCYTHE.low + back, SCYTHE.ahead + SCYTHE.reach * Math.cos(a), swing - SCYTHE.open, 0, 1);
    q.brow = .15 + .2 * cut; q.frown = .25 * cut; q.mouth = .22 * Math.max(0, at(CUT, u - .22)); q.ears = -.2 * cut; set(q.tail, .2, -.8 * k);
  },

  /* A breath between two rows: he stands up straight, the back of his left arm goes over his brow, twice, and comes down again. After that he only stands and breathes.
     S.palm: somebody who does not mow. His head comes down by so many degrees into his left hand, which lies up his face (people.js), and he shakes it there, slowly, and breathes out. */
  wipe(q, t, S) {
    POSE.idle(q, t, S);
    const up = Math.max(0, Math.min(1, t / .45)) * Math.max(0, Math.min(1, (2.6 - t) / .5)), e = up * up * (3 - 2 * up), rub = e * Math.sin(Math.max(0, t - .45) * TAU / 1.05), puff = Math.max(0, Math.min(1, (t - 2.5) / .5)) * Math.max(0, Math.min(1, (4 - t) / .9));
    set(q.aL, q.aL[0] + (WIPE[0] - q.aL[0]) * e + 3 * rub, 9 + (WIPE[1] - 9) * e + 8 * rub, 16 + (WIPE[2] - 16) * e, 12 + (WIPE[3] - 12) * e);
    q.lean += -4 * e + 5 * puff; q.squash += .03 * e - .05 * puff; q.head[0] += -9 * e + 7 * puff; q.head[2] += 5 * e - 4 * rub;
    if (S.palm) { q.lean += 7 * e; q.head[0] += (S.palm + 9) * e; q.head[2] -= 5 * e - 4 * rub; q.head[1] += 3 * rub; q.aL[0] -= 3 * rub; q.aL[1] -= 8 * rub; set(q.gaze, 0, -.5 * e); }
    q.brow = .75 * e + .2 * puff; q.mouth = .3 * puff; q.ears = -.3 * e;
  },

  /* Down to the ground with both hands and up again, a second and a half, and then he stands: to take something up, or to put it down. What he carries meanwhile
     stays in his hands all the way (people.js). */
  stoop(q, t, S) {
    POSE.idle(q, t, S);
    const k = Math.max(0, Math.min(1, t / .55)) * Math.max(0, Math.min(1, (1.5 - t) / .6)), b = k * k * (3 - 2 * k);
    q.hx *= 1 - b; q.hy -= .28 * b; q.hz = -.16 * b; q.pelvis[0] = 12 * b; q.lean += 62 * b; q.roll *= 1 - b; q.squash = 1 + (q.squash - 1) * (1 - b);
    q.head[0] += 16 * b; set(q.gaze, 0, -.6 * b);
    for (const arm of [q.aL, q.aR]) set(arm, arm[0] + (62 - arm[0]) * b, 9 - 3 * b, 16 + 26 * b, 12 + 8 * b);
    q.fL[0] = q.fR[0] = .07 * b; q.tail[0] = .5 * b;
  },

  /* Both hands on something heavy before him, at the height of his breast, and his weight behind them. The legs are those of the walk.
     As long as it does not give he stands there braced (t: metres gone, divided by gait().speed.walk). */
  push(q, t, S) {
    POSE.walk(q, t, S);
    const c = Math.cos(t / S.walk * TAU);
    q.fL[3] = Math.max(0, q.fL[3]); q.fR[3] = Math.max(0, q.fR[3]);   /* he sets his feet down flat, and stands on both of them until it gives */
    q.hy -= .045; q.hz = -.1; q.pelvis[0] = 5; q.lean = 19 + .4 * (q.lean - 5); q.twist *= .35; q.roll *= .5;
    set(q.aL, 98 + 2.5 * c, -13, 13 - 5 * c, 12); set(q.aR, 98 - 2.5 * c, -13, 13 + 5 * c, 12);
    q.head[0] = 1; q.head[1] = 0; q.brow = .12; q.frown = .2; q.ears = -.35; set(q.tail, .2, .4 * q.tail[1]);
  },

  /* On a seat and out of breath: his hands on his knees (knee() in people.js brings them there) and his whole back going up and down. */
  puff(q, t, S) {
    POSE.sit(q, t, S);
    const b = wave(t / 1.3), slow = wave(t / 5.2 + S.phase);
    q.lean = 21 - 5 * b; q.squash = 1 + .042 * b; q.roll = 1.2 * slow; q.head[0] = 3 - 7 * b; q.head[2] = 2 * slow;
    set(q.aL, 40 + 4 * b, 9, 30 - 4 * b, 10); set(q.aR, 40 + 4 * b, 9, 30 - 4 * b, 10);
    q.mouth = .24 + .16 * b; q.brow = .2 - .1 * b; q.ears = -.4;
  },

  /* In a loop: the first half of a step, then back at the start with a jolt, for ever. */
  stuck(q, t, S) {
    const p = Math.floor(t * RATE + .001) % 10;
    POSE.walk(q, Math.min(p, 5) / 12 * S.walk, S);
    if (p === 6 || p === 7) { q.head[1] = 16; q.head[2] = 9; q.squash = .96; }
    q.brow = -1; q.mouth = .16; q.still = 1; q.ears = 0; set(q.tail, 0, 0);
  }
};

/** a + (b - a) × k for every number of a record, into `out`. */
export function mixed(out, a, b, k) {
  for (const key in out) {
    if (typeof out[key] === 'number') out[key] = a[key] + (b[key] - a[key]) * k;
    else for (let i = 0; i < out[key].length; i++) out[key][i] = a[key][i] + (b[key][i] - a[key][i]) * k;
  }
  return out;
}
