/* People: one skeleton and one set of poses for every creature of the game, from one that fits in a hand to one of three metres.
   Two draw calls each (body and outline), up to 700 triangles. Metres, facing +z, its left is +x.

     person(look) → { root, joints, triangles, strike(pose, t, extra), free(), hold, tall, eye, r, gait, poses, body, line }
       look.species   an animal from SPECIES (heads.js): dog bulldog cat goat owl frog tortoise hedgehog fox rabbit crow fish …
       look.build     a name from BUILDS, or { tall, round, legs, head, arms, broad, neck } over 'student', or [name, { … }]
       look.fur, alt  colours of the coat and of its paler parts         look.eye, look.nose
       look.top, bottom, shoes   a name from wear.js, or [name, colour, second colour]
       look.extras    names from EXTRAS: glasses shades beanie cap headphones backpack frappe phone clipboard papers lanyard tie …
                      and their colours: frames hat hat2 phones pack lanyard tie scarf scarf2 shawl shawl2 hair
       look.face      { lids: 0 wide … 1 shut, frown: 1 cross … -1 sorry }, and look.marks: bags blush freckles scar patch
       look.style     { bounce, swagger, swing } for the walk, look.seed: so that a crowd does not breathe together
       look.tail      wag long bushy stub puff thin rope curl fan, if not the animal's own. look.ears: 'flop' (rabbit), look.pattern: 'plain' (cat)
     strike(pose, t, extra)   takes the pose at t seconds. Call it only when the picture should change: 16 times a second.
       pose    idle walk run talk sit sleep cheer sad angry point hold think wave stuck knit give teach write show (poses.js)
       extra   { look: [to its left, up] in radians or null, talk: the mouth moves, seat: height of what it sits on, carry: arms under hold,
                 doze: { nod, tilt, lean, roll, mouth, arms } asleep on a seat, each in his own way: degrees over the pose, arms 'lap' 'hang' 'crossed' }
     free()    gives back what it holds on the graphics card: its own, and the shapes others hung on its joints, but not what it
               carries. An actor does it in remove(). Drawn again, it is all put back, so nothing breaks if it is still in use
     hold      an empty group between its hands: whatever is added to it is carried
     work(n)   only on somebody who has work with him (Γιαγιά: her knitting, peristera.js): how far it has got
     gait      { walk, run: seconds for two steps, speed: { walk, run } in metres a second, so that the feet do not skate }
   SPECIES, BUILDS, TOPS, BOTTOMS, SHOES, EXTRAS, POSES: every name it understands. Finished characters: cast.js.
   A name that does not exist is left out or replaced by the plainest, and the console says which and what there is (names.js).
   What an extra (wear.js) may do besides adding pieces: x.own.torso, skirt, thigh, sleeves, shin: it brings that piece itself.
   x.joints: joints of its own. x.after(j, s, pose, extra, root): poses them, after everything else. x.late(joint, shape, picture, matrix):
   pieces that are drawn only in the poses of x.work. x.most: triangles it may cost. x.ready(rig) → what the model can do besides. */
import * as THREE from 'three';
import { rig } from '../engine/rig.js';
import { pose } from '../engine/shapes.js';
import { RAD, lens, tube } from './form.js';
import { MARKS, coat, head, ramp } from './heads.js';
import { miss } from './names.js';
import { NAMES, POSE, blank, gait, mixed } from './poses.js';
import { BODY, EXTRA, EXTRAS, dress } from './wear.js';
import { fill } from '../engine/paint.js';
import { paint } from '../world/kit.js';

export { SPECIES } from './heads.js';
export { NAMES as POSES } from './poses.js';
export { BOTTOMS, EXTRAS, SHOES, TOPS } from './wear.js';

/** tall: metres to the top of the skull. round: 0 a rake, 1 a ball. legs, head: their share of the height.
    arms, broad: 1 as usual. neck: in heads. */
export const BUILDS = {
  student: { tall: 1.6, round: .5, legs: .36, head: .31, arms: 1, broad: 1, neck: 0 },
  thin: { tall: 1.74, round: .12, legs: .42, head: .27 },
  round: { tall: 1.48, round: 1, legs: .3, head: .31 },
  short: { tall: 1.18, round: .6, legs: .3, head: .38 },
  tall: { tall: 1.94, round: .35, legs: .44, head: .24 },
  broad: { tall: 1.86, round: .72, legs: .36, head: .25, arms: 1.12, broad: 1.3 },
  official: { tall: 2.4, round: .06, legs: .5, head: .17, arms: 1.12, neck: .8 },
  giant: { tall: 2.8, round: .9, legs: .3, head: .23, arms: 1.2, broad: 1.2 },
  mite: { tall: .2, round: .7, legs: .22, head: .46 }
};

function measure(build) {
  const [name, more = {}] = Array.isArray(build) ? build : typeof build === 'string' ? [build] : ['student', build ?? {}];
  if (!BUILDS[name]) miss('build', name, Object.keys(BUILDS));
  for (const key in more) if (!(key in BUILDS.student)) miss('measure of a build', key, Object.keys(BUILDS.student));
  const b = { ...BUILDS.student, ...BUILDS[name], ...more };
  const H = b.tall, S = b.head * H, hipY = b.legs * H, headY = H - S - hipY, neck = b.neck * S, T = headY - neck + S * .06;
  const rx = H * (.085 + .125 * b.round), rz = rx * (.8 + .06 * b.round), br = rx * (.84 + .12 * (1 - b.round)) * b.broad;
  const ar = H * (.03 + .02 * b.round), lr = H * (.04 + .028 * b.round), ankle = H * .04, thigh = (hipY - ankle) * .51;
  return {
    H, S, hipY, headY, headZ: rz * .1, neck, T, rx, rz, br, ar, lr, ankle, thigh, shin: thigh, bulge: rx * .2 * b.round, round: b.round,
    ua: H * .165 * b.arms, fa: H * .15 * b.arms, hand: H * .075, armX: br * .96 + ar * .35, armY: T * .86,
    hipW: rx * .42, stance: rx * .46, footL: H * .115, footW: lr * 1.08
  };
}

/* length and width in heights, how thin the end is, how far it tips back, which colour, and whether it is flat */
const TAILS = {
  wag: [.2, .03, .4, 1.1, 'fur'], long: [.36, .022, .7, 1.25, 'fur'], bushy: [.3, .06, .5, 1.3, 'tip'], stub: [.07, .03, .3, 1.2, 'fur'], puff: [.07, .05, .8, 1.4, 'alt'],
  thin: [.34, .012, .5, 1.5, 'pink'], rope: [.3, .014, 2.2, 2.3, 'tuft'], curl: [.09, .016, .6, .6, 'fur'], fan: [.16, .07, 1.3, 2.2, 'fur', true]
};

/* Everything a look may say: the extras' colours too. */
const LOOK = ['species', 'build', 'fur', 'alt', 'eye', 'nose', 'top', 'bottom', 'shoes', 'extras', 'face', 'marks', 'style', 'seed', 'tail', 'ears', 'pattern',
  'frames', 'hat', 'hat2', 'phones', 'pack', 'lanyard', 'tie', 'scarf', 'scarf2', 'shawl', 'shawl2', 'hair'];
const list = v => [v ?? []].flat();

/* Which arms a pose needs for itself, so that a hand with a coffee in it does not let go. */
const OWN = { cheer: 'LR', angry: 'LR', hold: 'LR', think: 'LR', point: 'R', wave: 'R', knit: 'LR', give: 'LR', teach: 'R', write: 'R' };
const NONE = {}, CARRY = [24, 4, 90, 14];
const e = new THREE.Euler(), a4 = new THREE.Matrix4(), b4 = new THREE.Matrix4(), qp = new THREE.Quaternion(), qt = new THREE.Quaternion(), qs = new THREE.Quaternion(), qi = new THREE.Quaternion();
const Hp = new THREE.Vector3(), A = new THREE.Vector3(), d = new THREE.Vector3(), P = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), K = new THREE.Vector3();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), bit = (n, k) => (n * 7919 + k * 104729) % 97 / 96;
let born = 0;

export function person(look = {}) {
  for (const key in look) if (!LOOK.includes(key)) miss('part of a look', key, LOOK);
  for (const m of list(look.marks)) if (!MARKS.includes(m)) miss('mark', m, MARKS);
  const B = measure(look.build), R = coat(look.species), parts = [], add = (joint, shape, picture, matrix) => parts.push([joint, shape, picture, matrix]);
  const C = { fur: ramp(look.fur ?? R.fur), alt: ramp(look.alt ?? R.alt) }, base = [0, B.headY, B.headZ];
  const plain = (c, draw) => paint(16, 12, [...c, ...C.alt, '#3a2c2a', '#1c1208'], (g, w, h) => { fill(g, w, h, c[3], c[2], c[1]); draw?.(g, w, h); }, { grain: 7 });
  const late = [], x = { add, B, C, look, base, chest: [], habit: { L: null, R: null }, k: null, own: {}, joints: {}, after: [], late: (...p) => late.push(p), work: [], most: 700, ready: null };
  const extras = list(look.extras).filter(n => EXTRA[n] || miss('extra', n, EXTRAS));
  for (const n of extras) EXTRA[n].before?.(x);

  /* ---------- Body ---------- */
  const { T, rx, rz, br, ar, lr, bulge } = B, kind = R.hands;
  const D = dress({ ...look, chest: { draw: x.chest } }, C, R);
  if (!x.own.torso) add('chest', tube([[-rx * .34, rx * .55, rz * .55], [T * .08, rx * .97, rz * .97, 0, bulge * .6], [T * .42, rx, rz, 0, bulge], [T * .9, br, br * .76], [T * 1.03, br * .5, br * .45]], 8, { spin: .5, ends: [false, true] }), D.torso);
  if (D.skirt && !x.own.skirt) add('hips', tube([[-B.thigh * D.skirt.part, rx * D.skirt.flare, rz * D.skirt.flare], [T * .1, rx * .99, rz * .99, 0, bulge * .5]], 8, { spin: .5, ends: [false, false] }), D.skirt.pic);
  if (D.hood) add('chest', lens(br * .72, T * .2, 6, rz * .4, 0), D.hood, pose(0, T * .93, -br * .55, Math.PI, 1, .55));
  const wing = kind === 'wing', bare = wing && !x.own.sleeves, hr = ar * 1.4, feather = wing && plain(C.fur, (g, w, h) => { g.fillStyle = C.fur[0]; for (let i = 2; i < w; i += 4) g.fillRect(i, 3, 1, h); g.fillRect(0, h - 3, w, 3);  });
  /* a pigeon's wing: two dark bars across it, and dark at the ends of the long feathers */
  const barred = wing && R.bars ? plain(C.fur, (g, w, h) => { g.fillStyle = C.fur[0]; g.fillRect(0, h * .3, w, 2.2); g.fillRect(0, h * .66, w, 2.2); }) : feather;
  const tips = wing && R.bars ? plain([C.fur[0], C.fur[0], C.fur[1], C.fur[2]], (g, w, h) => { g.fillStyle = C.fur[3]; for (let i = 1; i < w; i += 4) g.fillRect(i, 0, 1, h); }) : feather;
  const hands = {
    paw: [[[-B.hand, hr * .6], [-B.hand * .5, hr], [0, hr * .82]], plain(C.fur, (g, w, h) => { g.fillStyle = C.fur[0]; for (const u of [.38, .5, .62]) g.fillRect(w * u - .5, h - 5, 1, 5); })],
    hoof: [[[-B.hand * .9, hr * .8], [-B.hand * .45, hr * .95], [0, hr * .8]], plain(C.fur, (g, w, h) => { g.fillStyle = '#3a2c2a'; g.fillRect(0, h - 6, w, 6); g.fillStyle = '#1c1208'; g.fillRect(w / 2 - .6, h - 6, 1.2, 6); })],
    web: [[[-B.hand, hr * 1.5, hr * .5], [-B.hand * .5, hr * 1.3, hr * .7], [0, hr * .8]], plain(C.fur, (g, w, h) => { g.fillStyle = C.fur[0]; for (const u of [.3, .5, .7]) g.fillRect(w * u - .5, h - 6, 1, 6); })],
    wing: [[[-B.hand * 2.4, hr * .35, hr * .15], [-B.hand * 1.1, hr * 1.5, hr * .4], [0, hr * 1.1, hr * .6]], tips]
  }[kind];
  for (const s of ['L', 'R']) {
    add('arm' + s, tube([[-B.ua, ar * .88], [ar * .3, ar * 1.08]], 6, { ends: [false, true] }), bare ? feather : D.upper);
    add('fore' + s, tube([[-B.fa, ar * (wing ? 1.1 : .82), ar * (wing ? .5 : .82)], [0, ar * .98]], 6, { ends: [false, true] }), bare ? barred : D.fore);
    add('hand' + s, tube(hands[0], 5, { ends: [true, false] }), hands[1]);
    const thin = !D.shod && (R.feet === 'claw' || R.feet === 'web' && wing) ? .42 : 1, wide = !D.shod && R.feet === 'web' ? 1.5 : 1, fl = B.footL * (D.shod || R.feet !== 'hoof' ? 1 : .7), fw = B.footW;
    if (!x.own.thigh) add('leg' + s, tube([[-B.thigh, lr * .86 * (thin < 1 ? .6 : 1)], [lr * .2, lr * 1.12]], 6, { ends: [false, false] }), D.thigh);
    add('shin' + s, tube([[-B.shin, lr * .7 * thin], [0, lr * .92 * thin]], 6, { ends: [false, true] }), x.own.shin ?? D.shin);
    add('foot' + s, tube([[-B.ankle, fw * wide, fl * .5, 0, fl * .28], [-B.ankle * .35, fw * 1.05 * wide, fl * .52, 0, fl * .3], [B.ankle * .3, fw * .7, fl * .3, 0, fl * .08]], 5, { ends: [false, true] }), D.foot);
  }

  /* ---------- Tail ---------- */
  if (look.tail && !TAILS[look.tail]) miss('tail', look.tail, Object.keys(TAILS));
  const tail = TAILS[look.tail] ?? TAILS[R.tail], J = {};
  if (tail) {
    const [len, wide, thin, back, colour, flat] = tail, l = len * B.H / 2, w = wide * B.H, deep = flat ? .25 : 1, m = pose(0, 0, 0, 0, 1, -back), up = [0, l * Math.cos(back), -l * Math.sin(back)];
    const pink = ramp('#e8a0a8'), pic = colour === 'pink' ? plain(pink) : colour === 'alt' ? plain(C.alt) : plain(C.fur, (g, a, h) => { if (flat) { g.fillStyle = C.fur[0]; for (let i = 2; i < a; i += 4) g.fillRect(i, 0, 1, h); } });
    const end = colour === 'tip' ? plain(C.alt) : colour === 'tuft' ? plain(ramp('#2a1c18')) : pic;
    add('tail', tube([[0, w * .8, w * .8 * deep], [l, w * (flat ? 1.1 : 1), w * deep]], 5, { ends: [false, false] }), pic, m);
    add('tip', tube([[0, w * (flat ? 1.1 : 1), w * deep], [l * .6, w * Math.max(1, thin), w * Math.max(1, thin) * deep], [l, w * Math.min(1, thin) * (thin > 1 ? .5 : 1), w * deep * Math.min(1, thin) * .6]], 5, { ends: [false, true] }), end, m);
    J.tail = ['hips', 0, T * .04, -rz * .78]; J.tip = ['tail', ...up];
  }

  /* ---------- Head, and whatever else it wears ---------- */
  const k = head(look.species, { S: B.S, C, look, add, base });
  x.k = k.kit;
  if (B.neck > B.S * .12 && k.skin.at(0, 0).p[1] > -B.S * .3) add('chest', tube([[T * .96, B.S * .17], [B.headY + B.S * .1, B.S * .15]], 6, { ends: [false, false] }), plain(C.fur));
  if (k.body) BODY[k.body](x);
  for (const n of extras) EXTRA[n].make?.(x);

  const joints = {
    hips: [null, 0, B.hipY, 0], chest: ['hips', 0, 0, 0], head: ['chest', ...base], ...J,
    ...Object.fromEntries(Object.entries(k.joints).map(([n, p]) => [n, ['head', ...p]]))
  };
  for (const [s, side] of [['L', 1], ['R', -1]]) Object.assign(joints, {
    ['arm' + s]: ['chest', side * B.armX, B.armY, 0], ['fore' + s]: ['arm' + s, 0, -B.ua, 0], ['hand' + s]: ['fore' + s, 0, -B.fa, 0], ['prop' + s]: ['hand' + s, 0, -B.hand * .5, 0],
    ['leg' + s]: ['hips', side * B.hipW, 0, 0], ['shin' + s]: ['leg' + s, 0, -B.thigh, 0], ['foot' + s]: ['shin' + s, 0, -B.shin, 0]
  });
  Object.assign(joints, x.joints);
  const r = rig(joints, [...parts, ...late], { line: Math.min(.02, B.H * .0125), tall: B.H * 1.25 }), j = r.joints, hold = new THREE.Group();
  r.root.add(hold);
  /* What it works with is the end of the list of corners, as the bag is on the pigeon: put away, it is not drawn. */
  const away = late.reduce((n, p) => n + p[1].pos.length / 9, 0), always = r.triangles - away;
  let out = true;
  const take = yes => { if (yes === out) return; out = yes; for (const m of [r.body, r.line]) m.geometry.setDrawRange(0, (yes ? r.triangles : always) * 3); };
  if (away) take(false);
  if (always > x.most) console.warn(`A ${look.species} of ${always} triangles: ${x.most} is the limit.`);
  j.head.rotation.order = j.foreL.rotation.order = j.foreR.rotation.order = 'YXZ';

  /* ---------- Posing ---------- */
  const seed = look.seed ?? ++born, L = B.hipY, g = gait(L), face = { lids: R.lids, frown: R.frown, ...look.face };
  const S = { phase: seed * .618 % 1, walk: g.walk, run: g.run, bounce: 1.25 - B.round * .5, swagger: .55 + B.round * .9, swing: 1 - B.round * .3, ...look.style };
  const q = blank(), shown = blank(), gaze = [0, 0], limbs = [['L', 1, 'aL', 'fL'], ['R', -1, 'aR', 'fR']];
  const eyes = k.eyes.map(o => {
    const E = new THREE.Matrix4().makeBasis(new THREE.Vector3(...o.X), new THREE.Vector3(...o.Y), new THREE.Vector3(...o.Z)), back = E.clone().transpose();
    j['lid' + o.s].matrixAutoUpdate = false;
    return { ...o, E: E.setPosition(...o.c), back, lid: j['lid' + o.s], pup: j['pup' + o.s], rl: o.r * 1.1 };
  });
  let last = null, n = Math.floor(S.phase * 97);

  function leg(s, side, f, sit, chair, yaw) {
    const T1 = B.thigh, T2 = B.shin, toes = side * f[4] * RAD;
    Hp.set(side * B.hipW, 0, 0).applyQuaternion(qp).add(j.hips.position);
    if (!sit) { A.set(side * (B.stance + f[0] * L), B.ankle + f[1] * L, f[2] * L); P.set(Math.sin(toes), 0, Math.cos(toes)); }
    else if (chair) { A.set(side * (B.stance + f[0] * L), Math.max(B.ankle, Hp.y - T2 * .98 + f[1] * L), Hp.z + T1 * .96 + f[2] * L); P.set(Math.sin(toes) * .4, 1, .3); }
    else { A.set(side * (B.stance * 1.5 + f[0] * L), B.ankle * .8, Hp.z + (T1 + T2) * .9); P.set(side * .25, 1, 0); }
    d.subVectors(A, Hp);
    const far = clamp(d.length(), .02, T1 + T2 - .001);
    d.normalize();
    P.addScaledVector(d, -P.dot(d));
    if (P.lengthSq() < 1e-6) P.set(0, 0, 1).addScaledVector(d, -d.z);
    P.normalize();
    const cos = (T1 * T1 + far * far - T2 * T2) / (2 * T1 * far), sin = Math.sqrt(Math.max(0, 1 - cos * cos));
    X.crossVectors(P, d);
    Y.copy(d).multiplyScalar(-cos).addScaledVector(P, -sin);             /* up along the thigh */
    K.copy(Hp).addScaledVector(Y, -T1);
    qt.setFromRotationMatrix(a4.makeBasis(X, Y, Z.crossVectors(X, Y)));
    j['leg' + s].quaternion.copy(qi.copy(qp).invert()).multiply(qt);
    A.copy(Hp).addScaledVector(d, far);
    Y.subVectors(K, A).normalize();
    qs.setFromRotationMatrix(a4.makeBasis(X, Y, Z.crossVectors(X, Y)));
    j['shin' + s].quaternion.copy(qi.copy(qt).invert()).multiply(qs);
    e.set((sit && !chair ? -70 : f[3]) * RAD, toes + yaw, 0, 'YXZ');
    j['foot' + s].quaternion.copy(qi.copy(qs).invert()).multiply(qt.setFromEuler(e));
  }

  function apply(s, name, extra) {
    const sit = s.sit > .5, seat = extra.seat ?? 0, chair = sit && seat > B.shin * .5, own = OWN[name] ?? '', squash = s.squash, wide = 1 / Math.sqrt(squash);
    /* hips and legs */
    j.hips.position.set(s.hx * L, sit ? seat + rx * .36 : s.hy * L, sit ? (chair ? 0 : -L * .2) : s.hz * L);
    j.hips.rotation.set(s.pelvis[0] * RAD, s.pelvis[1] * RAD, s.pelvis[2] * RAD);
    qp.copy(j.hips.quaternion);
    leg('L', 1, s.fL, sit, chair, s.pelvis[1] * RAD * .5); leg('R', -1, s.fR, sit, chair, s.pelvis[1] * RAD * .5);

    /* where it looks: the eyes first, then the head, and the chest only a little */
    const want = extra.look, idle = !want && !s.still && n % 80 > 58 && n % 80 < 74 ? (bit(Math.floor(n / 80), 3) - .5) * 1.6 : 0;
    gaze[0] += ((want ? clamp(want[0], -1.5, 1.5) : idle) - gaze[0]) * .5; gaze[1] += ((want ? clamp(want[1], -.7, .7) : 0) - gaze[1]) * .5;
    const turn = clamp(gaze[0] * .66, -1, 1), nod = gaze[1] * .6, habit = x.habit, down = (!own && (habit.R?.head ?? habit.L?.head)) || 0;

    /* chest, head */
    j.chest.rotation.set((s.lean - s.pelvis[0]) * RAD, (s.twist - s.pelvis[1]) * RAD + gaze[0] * .12, (s.roll - s.pelvis[2]) * RAD);
    j.chest.scale.set(wide, squash, wide);
    const talk = extra.talk ? [0, .55, .9, .3, .7, 1, .15, .6][n % 8] * (.6 + .4 * bit(n, 1)) : 0;
    j.head.rotation.set((s.head[0] - s.lean * .6 + down) * RAD - nod + talk * .05, (s.head[1] - s.twist * .7) * RAD + turn, (s.head[2] - s.roll * .8) * RAD - turn * .08);
    if (j.jaw) j.jaw.rotation.x = Math.max(talk, clamp(s.mouth, 0, 1.4)) * k.open * RAD;

    /* eyes: the lid comes down from the top of the eye, and tilts when it is cross or sorry */
    const blink = !s.still && s.brow < .9 && (n % 71 === 5 || n % 71 === 6 || n % 113 === 40), rest = face.lids;
    const shut = blink ? 1 : clamp(rest * (1 + Math.min(0, s.brow)) + (1 - rest) * Math.max(0, s.brow), 0, 1), frown = clamp(s.frown + face.frown, -1.2, 1.2) * .38;
    const gx = clamp((gaze[0] - turn) * 2.2 + s.gaze[0], -1, 1), gy = clamp((gaze[1] - nod) * 3 + s.gaze[1] - (down ? .7 : 0), -1, 1);
    for (const o of eyes) {
      const sc = Math.max(.07, shut);
      o.lid.matrix.copy(o.E).multiply(a4.makeRotationZ(frown * o.side)).multiply(a4.makeTranslation(0, o.rl * (1 - sc), 0)).multiply(a4.makeScale(1, sc, 1)).multiply(o.back);
      o.lid.matrixWorldNeedsUpdate = true;
      if (o.pup) { const u = gx * o.room, v = gy * o.room * .7 - o.r * .1 * shut; o.pup.position.set(o.c[0] + o.X[0] * u + o.Y[0] * v, o.c[1] + o.X[1] * u + o.Y[1] * v, o.c[2] + o.X[2] * u + o.Y[2] * v); }
    }
    if (j.earL) {
      const twitch = !s.still && n % 47 === 11 ? .4 : 0, back = s.ears * k.earK[0], out = s.ears * k.earK[1];
      j.earL.rotation.set(back, 0, out + twitch); j.earR.rotation.set(back, 0, -out);
    }
    if (j.tail) { j.tail.rotation.set(s.tail[0] * .45, s.tail[1] * .5, 0); j.tip.rotation.set(s.tail[0] * .4, s.tail[1] * .7, 0); }
    /* brows, on whoever has them: up when the eyes open wide, down and in when it is cross, out when it is sorry */
    if (j.browL) for (const o of eyes) { const b = j['brow' + o.s]; b.position.y = k.joints['brow' + o.s][1] + B.S * (.05 * clamp(-s.brow, -.6, 1) - .02 * Math.abs(frown)); b.rotation.z = -o.side * frown * 1.5; }

    /* arms. A hand that holds something keeps it, unless the pose needs that arm */
    for (const [side, sign, arm] of limbs) {
      let a = s[arm], sip = 0;
      const h = habit[side], kept = h && !own.includes(side) && !extra.carry;
      if (extra.carry) a = CARRY;
      else if (kept) {
        a = h.arm;
        if (h.sip && !s.still && name !== 'sleep') { const c = n % (h.every * 16); sip = c < 5 ? c / 5 : c < 22 ? 1 : c < 27 ? (27 - c) / 5 : 0; }
      }
      const to = kept && sip ? h.sip : a;
      j['arm' + side].rotation.set(-(a[0] + (to[0] - a[0]) * sip) * RAD, 0, sign * (a[1] + (to[1] - a[1]) * sip) * RAD);
      j['fore' + side].rotation.set(-(a[2] + (to[2] - a[2]) * sip) * RAD, -sign * (a[3] + (to[3] - a[3]) * sip) * RAD, 0);
      /* a cup stays upright whatever the arm does */
      const prop = j['prop' + side];
      if (h && !h.tilted) prop.quaternion.copy(qp).multiply(j.chest.quaternion).multiply(j['arm' + side].quaternion).multiply(j['fore' + side].quaternion).invert();
      if (kept && sip && side === 'R') j.head.rotation.x -= sip * .22;
    }
    /* what it carries lies on both hands */
    if (hold.children.length) {
      r.root.updateMatrixWorld(true);
      hold.position.setFromMatrixPosition(j.propL.matrixWorld).add(P.setFromMatrixPosition(j.propR.matrixWorld)).multiplyScalar(.5);
      r.root.worldToLocal(hold.position);
      hold.position.y += B.hand * .6;
    }
    for (const f of x.after) f(j, s, name, extra, r.root);
  }

  /** Out cold in his chair: the pose is as it was, the head goes where it falls, and he breathes slowly. */
  function asleep({ nod = 26, tilt = 0, lean = 6, roll = 0, mouth = .12, arms = 'lap' }, t) {
    const b = Math.sin((t / 4.6 + S.phase) * Math.PI * 2);
    q.still = 1; q.brow = 1; q.ears = -.5; q.mouth = mouth * (1 + .5 * b); q.squash = 1 + .035 * b;
    q.lean = lean + 1.6 * b; q.roll = roll; q.head[0] = nod + lean * .6 - 2.5 * b; q.head[1] = 0; q.head[2] = tilt + roll * .8;
    if (arms === 'hang') { q.aL.splice(0, 4, 4, 9, 6, 4); q.aR.splice(0, 4, 4, 9, 6, 4); }
    if (arms === 'crossed') { q.aL.splice(0, 4, 24, -4, 92, 74); q.aR.splice(0, 4, 32, -6, 84, 70); }
  }

  function strike(name = 'idle', t = 0, extra = NONE) {
    (POSE[name] ?? (miss('pose', name, NAMES), POSE.idle))(q, t, S);
    if (extra.doze) asleep(extra.doze, t);
    /* the first pose of something new is halfway there, so nothing pops */
    if (last !== null && name !== last) mixed(shown, shown, q, .5); else mixed(shown, q, q, 0);
    last = name; n++;
    if (away) take(x.work.includes(name));
    apply(shown, name, extra);
  }
  strike('idle', 0);

  /* Two shapes, one picture and the bones' own are on the graphics card for each of us. The steps of the light are everybody's. */
  function free() {
    r.root.traverse(o => { if (o.isMesh && !inHold(o)) o.geometry.dispose(); });
    r.body.material.map.dispose(); r.body.material.dispose(); r.line.material.dispose(); r.body.skeleton.dispose();
  }
  const inHold = o => { for (; o; o = o.parent) if (o === hold) return true; return false; };
  return { ...r, triangles: always, strike, free, hold, tall: B.H, eye: B.hipY + B.headY + B.S * .6, r: Math.max(rx, br) * 1.05, gait: g, poses: NAMES, look, measures: B, ...x.ready?.(r) };
}
