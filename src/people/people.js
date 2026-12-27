/* People: one skeleton and one set of poses for every creature of the game, from one that fits in a hand to one of three metres.
   Two draw calls each (body and outline), up to 700 triangles, and 900 for the one human, whose hair is made of pieces (`most` in heads.js). Metres, facing +z, its left is +x.

     person(look) → { root, joints, triangles, strike(pose, t, extra), free(), hold, tall, eye, r, girth, berth, nose, gait, poses, body, line }
       look.species   an animal from SPECIES (heads.js): dog bulldog cat goat owl frog tortoise hedgehog fox rabbit crow fish …
                      crow owl stork gull pigeon are birds all over (bird.js): an egg of feathers with a breast and a tail on thin legs, and
                      one wing from each shoulder. Never an arm, a sleeve or a hand. What they wear goes round the breast, and no trousers
                      human: the only one, who makes the game (cast.js). Skin for fur, hands that go into a pocket, look.hair, and glasses made for his face
       look.build     a name from BUILDS, or { tall, round, legs, head, arms, broad, neck, stand } over 'student', or [name, { … }]
       look.fur, alt  colours of the coat and of its paler parts         look.eye, look.nose
       look.top, bottom, shoes   a name from wear.js, or [name, colour, second colour]. A bird wears no bottom: socks in its shoes
       look.extras    names from EXTRAS: glasses shades beanie cap straw headphones backpack frappe phone clipboard papers lanyard tie scythe …
                      and their colours: frames glass hat hat2 phones pack lanyard tie scarf scarf2 shawl shawl2 hair band paint
                      ponytail: hair tied high behind the head (band), on joints of its own, `hair` and `hairEnd`: it stands up from its band and falls to his left shoulder, swings
                      after him when he turns and walks, streams back when he runs and hangs however he holds his head. brush: stuck through its band (paint: what is on it).
                      pencil: in the right hand. pocket: the left hand is in it, not drawn meanwhile, and comes out for whatever needs that arm or the whole body.
                      glass: the glasses of a human catch the light
                      scythe: he works with it in both hands. At work the pose says where the heel of its blade is ('mow'), so it lies flat over the
                      ground whoever he is, and his hands are brought to its two grips. While he walks it is over his right shoulder, and while he
                      stands it stands beside him on its blade with his right hand at it: the left one talks. Only for whoever has hands
       look.face      { lids: 0 wide … 1 shut, frown: 1 cross … -1 sorry }, and look.marks: bags blush freckles scar patch
       look.style     { bounce, swagger, swing } for the walk, mow: seconds for a stroke of the scythe. look.seed: so that a crowd does not breathe together
                      walk, run: seconds for two steps, a whole number of sixteenths, for whoever takes longer over them than his legs would
                      hip: 1 or -1, he stands on his left or his right leg. chin: degrees his head is bowed while he stands, with his eyes on you all the same (poses.js, idle)
                      palm: degrees his head comes down into his left hand, which lies up his face then, where others wipe their brow ('wipe')
       look.tail      wag long bushy stub puff thin rope curl fan, if not the animal's own. look.ears: 'flop' (rabbit), look.pattern: 'plain' (cat)
     strike(pose, t, extra)   takes the pose at t seconds. Call it only when the picture should change: 16 times a second.
       pose    idle walk run talk sit sleep cheer sad angry point hold think wave stuck knit give teach write show mow wipe stoop push puff hop (poses.js)
               mow: he goes on meanwhile, gait.speed.mow metres a second: whoever moves him so has no foot that skates (aboard() of an actor)
               stoop: down to the ground with both hands and up again. With carry, what he carries goes down and comes up in his hands
               push: both hands on what he pushes, and he walks. t is metres gone / gait.speed.walk then, so no foot skates however slowly it gives      puff: sit, out of breath
               think: whoever has hands lays his left forearm before his belly, not through it, with the hand under his other elbow
               A pose is written for arms. A wing has no elbow: it points to where the wrist of that arm is, and folds a little when that is
               near. So a bird points with a stretched wing, waves with a raised one, and writes and shows with the tip of it
       extra   { look: [to its left, up, aside] in radians or null, talk: the mouth moves, seat: height of what it sits on, carry: arms under hold,
                 doze: { nod, tilt, lean, roll, mouth, arms } asleep on a seat, each in his own way: degrees over the pose, arms 'lap' 'hang' 'crossed',
                 sheet: { at, out, up } what he draws on in 'write', as his root sees it: a point of it, the way it looks and its own up, [x, y, z] each. The tip
                 of his pencil goes round that point then. Without it he writes in the air before him, as far off as his arm is long }
               aside: the head is turned away by so much more while the eyes stay on what they look at (a long beak near the player)
               A bird on a chair (a seat higher than half its shin) sits up to EDGE forwards, so that its egg is not in the backrest, with
               its tail drawn in and level. Asleep there its wings hang from its shoulders
     free()    gives back what it holds on the graphics card: its own, and the shapes others hung on its joints, but not what it
               carries. An actor does it in remove(). Drawn again, it is all put back, so nothing breaks if it is still in use
     hold      an empty group between its hands, or the ends of its wings: whatever is added to it is carried
     joints    by name. arm, fore, hand, prop (what a hand holds), leg, shin, foot, each with L or R, hips chest head. A bird has them all, with
               nothing drawn on arm, fore and hand, and wingL wingR: move its arm yourself, as the hall does, and its wing goes along.
               Its prop and its tail hang from its chest: prop is the place in the wing where it holds
     tool      what it works with in both hands, or null: { long, lie, grips: { L, R }, far } as its joint `tool` has them (wear.js)
     r         the circle it needs to walk and to stand. girth: a bird's own, larger, with its wings and what it holds before it: nobody
               walks into that (actor.js). berth: larger still, for the player alone: from there on neither beak is in the other's face
               or breast. nose: how far its face reaches ahead of its middle, 0 without a muzzle or a beak
     gait      { walk, run: seconds for two steps, mow: for a stroke, speed: { walk, run, mow } in metres a second, so that the feet do not skate }
   SPECIES, BUILDS, TOPS, BOTTOMS, SHOES, EXTRAS, POSES: every name it understands. Finished characters: cast.js.
   A name that does not exist is left out or replaced by the plainest, and the console says which and what there is (names.js).
   Γιαγιά is not made here: she is the one of the yard, stood up (peristera.js), and answers as a person() does. */
import * as THREE from 'three';
import { rig } from '../engine/rig.js';
import { pose } from '../engine/shapes.js';
import { armTo, plumage, rooted, wings } from './bird.js';
import { RAD, lens, tube } from './form.js';
import { MARKS, coat, head, ramp } from './heads.js';
import { miss } from './names.js';
import { ACROSS, NAMES, POSE, WIPE, blank, gait, mixed } from './poses.js';
import { BODY, EXTRA, EXTRAS, armWith, dress, plume } from './wear.js';
import { fill } from '../engine/paint.js';
import { paint } from '../world/kit.js';

export { SPECIES } from './heads.js';
export { NAMES as POSES } from './poses.js';
export { BOTTOMS, EXTRAS, SHOES, TOPS } from './wear.js';

/** tall: metres to the top of the skull. round: 0 a rake, 1 a ball. legs, head: their share of the height.
    arms, broad: 1 as usual. neck: in heads. stand: how high it carries its hips in everything it does. 1 as usual, with its knees bent a little: on long legs that is somebody who
    crouches, and 1.045 has them straight when he stands. */
export const BUILDS = {
  student: { tall: 1.6, round: .5, legs: .36, head: .31, arms: 1, broad: 1, neck: 0, stand: 1 },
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
    H, S, hipY, headY, headZ: rz * .1, neck, T, rx, rz, br, ar, lr, ankle, thigh, shin: thigh, bulge: rx * .2 * b.round, round: b.round, stand: b.stand,
    ua: H * .165 * b.arms, fa: H * .15 * b.arms, hand: H * .075, armX: br * .96 + ar * .35, armY: T * .86, armZ: 0,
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
  'frames', 'glass', 'hat', 'hat2', 'phones', 'pack', 'lanyard', 'tie', 'scarf', 'scarf2', 'shawl', 'shawl2', 'hair', 'band', 'paint'];
const list = v => [v ?? []].flat();

/* Which arms a pose needs for itself, so that a hand with a coffee in it does not let go. */
const OWN = { cheer: 'LR', angry: 'LR', hold: 'LR', think: 'LR', point: 'R', wave: 'R', knit: 'LR', give: 'LR', teach: 'R', write: 'R', mow: 'LR', wipe: 'L', stoop: 'LR', push: 'LR', puff: 'LR' };
const NONE = {}, CARRY = [24, 4, 90, 14];
/* A scythe that is not at work. STOOD: beside him, [where its blade points, where its shaft goes up] as he sees it, and how far to his right of his foot its heel
   is, in its own lengths. SHOULDERED: the same on his chest while he walks, and where his right hand has its lower grip: [of his shoulder's width, under his
   shoulder, before his breast], the last two in lengths of the scythe. ELBOW: where an arm bends to when a hand is brought somewhere, for the left arm. */
const STOOD = { blade: [-.7, 0, -.7], shaft: [.07, 1, .05], out: .17 }, SHOULDERED = { blade: [.8, -.6, 0], shaft: [.16, -.36, .92], hand: [.9, .1, .17] }, ELBOW = [.62, -.3, -.72];
/* Wings: at the sides of a bird on a seat, and round what it carries, which is in front of its breast. */
const FOLDED = [4, 9, 6, 4], ROUND = [40, -2, 52, 16];
/* A chair is made for somebody thin: its back is BACK behind the middle of its seat. A bird is an egg, so it sits forwards by what it
   has more behind it, up to EDGE, and its tail is drawn in and held level, under the backrest: at TUCK degrees from straight down. */
const BACK = .17, EDGE = .13, TUCK = 80, SHORT = .5, BERTH = .54, LONG = .62;
const e = new THREE.Euler(), a4 = new THREE.Matrix4(), b4 = new THREE.Matrix4(), c4 = new THREE.Matrix4(), qp = new THREE.Quaternion(), qt = new THREE.Quaternion(), qs = new THREE.Quaternion(), qi = new THREE.Quaternion();
const Hp = new THREE.Vector3(), A = new THREE.Vector3(), d = new THREE.Vector3(), P = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), K = new THREE.Vector3();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), bit = (n, k) => (n * 7919 + k * 104729) % 97 / 96;
let born = 0;

export function person(look = {}) {
  for (const key in look) if (!LOOK.includes(key)) miss('part of a look', key, LOOK);
  for (const m of list(look.marks)) if (!MARKS.includes(m)) miss('mark', m, MARKS);
  const B = measure(look.build), R = coat(look.species), parts = [], add = (joint, shape, picture, matrix) => parts.push([joint, shape, picture, matrix]);
  const C = { fur: ramp(look.fur ?? R.fur), alt: ramp(look.alt ?? R.alt) }, base = [0, B.headY, B.headZ];
  const plain = (c, draw) => paint(16, 12, [...c, ...C.alt, '#3a2c2a', '#1c1208'], (g, w, h) => { fill(g, w, h, c[3], c[2], c[1]); draw?.(g, w, h); }, { grain: 7 });
  const x = { add, B, C, look, base, chest: [], habit: { L: null, R: null }, k: null, fowl: R.hands === 'wing' };
  const extras = list(look.extras).filter(n => EXTRA[n] || miss('extra', n, EXTRAS));
  for (const n of extras) EXTRA[n].before?.(x);

  /* ---------- Body ---------- */
  const { T, rx, rz, br, ar, lr, bulge } = B, kind = R.hands, J = {};
  if (look.tail && !TAILS[look.tail]) miss('tail', look.tail, Object.keys(TAILS));
  const tail = TAILS[look.tail] ?? TAILS[R.tail];
  /* whoever has wings is a bird all over (bird.js), and the rest of this part is for the others */
  const fowl = kind === 'wing' ? plumage({ add, B, C, look, draws: x.chest, fan: tail === TAILS.fan }, plume({ ...look, chest: { draw: x.chest } }, C)) : null;
  if (fowl) x.wing = fowl.wing;
  if (fowl?.joints.tail) Object.assign(J, { tail: fowl.joints.tail, tip: fowl.joints.tip });
  if (fowl?.joints.skirt) J.skirt = fowl.joints.skirt;
  if (!fowl) {
    const D = dress({ ...look, chest: { draw: x.chest } }, C, R);
    add('chest', tube([[-rx * .34, rx * .55, rz * .55], [T * .08, rx * .97, rz * .97, 0, bulge * .6], [T * .42, rx, rz, 0, bulge], [T * .9, br, br * .76], [T * 1.03, br * .5, br * .45]], 8, { spin: .5, ends: [false, true] }), D.torso);
    if (D.skirt) add('hips', tube([[-B.thigh * D.skirt.part, rx * D.skirt.flare, rz * D.skirt.flare], [T * .1, rx * .99, rz * .99, 0, bulge * .5]], 8, { spin: .5, ends: [false, false] }), D.skirt.pic);
    if (D.hood) add('chest', lens(br * .72, T * .2, 6, rz * .4, 0), D.hood, pose(0, T * .93, -br * .55, Math.PI, 1, .55));
    /* a collar that stands: off the neck all round, and open in front, where its two ends go in to the throat */
    if (D.collar) add('chest', tube([[T * .97, br * .6, br * .54], [T * 1.03 + Math.max(B.neck, B.S * .1) * .62, B.S * .235, B.S * .225, 0, -B.S * .02]], 8, { spin: .5, ends: [false, false], warp: (i, j) => j && (i === 3 || i === 4) ? .7 : 1 }), D.collar);
    const hr = ar * 1.4;
    const hands = {
      paw: [[[-B.hand, hr * .6], [-B.hand * .5, hr], [0, hr * .82]], plain(C.fur, (g, w, h) => { g.fillStyle = C.fur[0]; for (const u of [.38, .5, .62]) g.fillRect(w * u - .5, h - 5, 1, 5); })],
      hoof: [[[-B.hand * .9, hr * .8], [-B.hand * .45, hr * .95], [0, hr * .8]], plain(C.fur, (g, w, h) => { g.fillStyle = '#3a2c2a'; g.fillRect(0, h - 6, w, 6); g.fillStyle = '#1c1208'; g.fillRect(w / 2 - .6, h - 6, 1.2, 6); })],
      web: [[[-B.hand, hr * 1.5, hr * .5], [-B.hand * .5, hr * 1.3, hr * .7], [0, hr * .8]], plain(C.fur, (g, w, h) => { g.fillStyle = C.fur[0]; for (const u of [.3, .5, .7]) g.fillRect(w * u - .5, h - 6, 1, 6); })],
      /* of a human: narrower than a paw, with a back and a palm, and thick enough not to be a blade when it is seen from its edge */
      hand: [[[-B.hand, hr * .3, hr * .42], [-B.hand * .52, hr * .44, hr * .62, 0, hr * .04], [0, hr * .44, hr * .5]], plain(C.fur, (g, w, h) => { g.fillStyle = C.fur[1]; for (const u of [.36, .5, .64]) g.fillRect(w * u - .4, h - 5, .8, 5); g.fillRect(0, 0, w, 1.4); })]
    }[kind];
    /* a sleeve that ends flat on top is a box at each side of somebody narrow: a human's shoulder is round */
    const upper = kind === 'hand' ? [[-B.ua, ar * .88], [-ar * .1, ar * 1.08], [ar * .62, ar * .6]] : [[-B.ua, ar * .88], [ar * .3, ar * 1.08]];
    for (const s of ['L', 'R']) {
      add('arm' + s, tube(upper, 6, { ends: [false, true] }), D.upper);
      add('fore' + s, tube([[-B.fa, ar * .82, ar * .82], [0, ar * .98]], 6, { ends: [false, true] }), D.fore);
      add('hand' + s, tube(hands[0], 5, { ends: [true, false] }), hands[1]);
      const thin = !D.shod && R.feet === 'claw' ? .42 : 1, wide = !D.shod && R.feet === 'web' ? 1.5 : 1, fl = B.footL * (D.shod || R.feet !== 'hoof' ? 1 : .7), fw = B.footW;
      add('leg' + s, tube([[-B.thigh, lr * .86 * (thin < 1 ? .6 : 1)], [lr * .2, lr * 1.12]], 6, { ends: [false, false] }), D.thigh);
      add('shin' + s, tube([[-B.shin, lr * .7 * thin], [0, lr * .92 * thin]], 6, { ends: [false, true] }), D.shin);
      add('foot' + s, tube([[-B.ankle, fw * wide, fl * .5, 0, fl * .28], [-B.ankle * .35, fw * 1.05 * wide, fl * .52, 0, fl * .3], [B.ankle * .3, fw * .7, fl * .3, 0, fl * .08]], 5, { ends: [false, true] }), D.foot);
    }
  }

  /* ---------- Tail ---------- */
  if (tail && !fowl?.joints.tail) {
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
  if (!fowl?.necked && B.neck > B.S * .12 && k.skin.at(0, 0).p[1] > -B.S * .3) add('chest', tube([[B.T * .96, B.S * .17], [B.headY + B.S * .1, B.S * .15]], 6, { ends: [false, false] }), plain(C.fur));
  if (k.body) BODY[k.body](x);
  for (const n of extras) EXTRA[n].make?.(x);
  if (x.tool) J.tool = [null, 0, 0, 0];   /* nobody's child: it is where its work is */

  const joints = {
    hips: [null, 0, B.hipY, 0], chest: ['hips', 0, 0, 0], head: ['chest', ...base], ...J,
    ...Object.fromEntries(Object.entries(k.joints).map(([n, p]) => [n, typeof p[0] === 'string' ? p : ['head', ...p]]))
  };
  for (const [s, side] of [['L', 1], ['R', -1]]) Object.assign(joints, {
    ['arm' + s]: ['chest', side * B.armX, B.armY, B.armZ], ['fore' + s]: ['arm' + s, 0, -B.ua, 0], ['hand' + s]: ['fore' + s, 0, -B.fa, 0],
    ...(fowl ? { ['wing' + s]: fowl.joints['wing' + s], ['root' + s]: fowl.joints['root' + s], ['prop' + s]: fowl.joints['prop' + s] } : { ['prop' + s]: ['hand' + s, 0, -B.hand * .5, 0] }),
    ['leg' + s]: ['hips', side * B.hipW, 0, 0], ['shin' + s]: ['leg' + s, 0, -B.thigh, 0], ['foot' + s]: ['shin' + s, 0, -B.shin, 0]
  });
  const r = rig(joints, parts, { line: Math.min(.02, B.H * .0125), tall: B.H * 1.25 }), j = r.joints, hold = new THREE.Group();
  r.root.add(hold);
  if (fowl) rooted(r, fowl.wing);
  if (r.triangles > R.most) console.warn(`A ${look.species} of ${r.triangles} triangles: ${R.most} is the limit.`);
  j.head.rotation.order = j.foreL.rotation.order = j.foreR.rotation.order = 'YXZ';
  /* A wing has no elbow, so a hand at the chin is a wing folded into a lump at the shoulder. A bird that thinks lays its right wing across
     its breast instead, long, with its tip under its beak */
  const chin = fowl && armTo(B, [-B.armX * .08, B.headY + B.S * .1, B.headZ + B.S * .5]);
  /* An arm is as long as it is, and a brow as high: whoever wipes his has the wrist before it, a little to that side */
  /* style.palm: he does not wipe it, he takes his head in his hand (poses.js, wipe). His head comes down by so much, and his wrist is before his nose then, a glass off it: from there the hand
     turns at the wrist and lies up his face, along `way` as his chest sees it. Short arms do not reach a brow that is half a head above the shoulders, and a hand that goes on as the forearm does
     points past the face */
  const bows = ((look.style?.palm ?? 0) + (look.style?.chin ?? 0) - 3) * RAD, ahead = k.skin.at(.5, .5).p[2] + B.S * .1, up = B.S * .3;
  const palm = !fowl && look.style?.palm ? { to: [B.S * .05, B.headY + up * Math.cos(bows) - ahead * Math.sin(bows), B.headZ + up * Math.sin(bows) + ahead * Math.cos(bows)], way: new THREE.Vector3(-.12, Math.cos(bows), Math.sin(bows) - .12).normalize() } : null;
  const temple = k.skin.at(.5, .58).p, brow = !fowl && armTo(B, palm ? palm.to : [B.S * .08, B.headY + temple[1], B.headZ + temple[2] + B.S * .05 + B.hand * .3]);
  /* A forearm laid across the belly as the pose has it ('think') is in the ribs of somebody narrow, and its hand comes out of his other side. Whoever has hands lays it before his belly, from an
     elbow that is out beside him, and the hand is under his other elbow */
  const across = kind === 'hand' && armWith(B, [-rx * .12, T * .44, rz + ar * 1.25], [1, -.4, .2]);
  const fly = fowl && wings(j, fowl.wing), bottom = fowl ? fowl.sit : rx * .36, forth = fowl ? clamp(fowl.behind - BACK, 0, EDGE) : 0;

  /* ---------- Posing ---------- */
  const seed = look.seed ?? ++born, L = B.hipY, g = gait(L), face = { lids: R.lids, frown: R.frown, ...look.face };
  const S = { phase: seed * .618 % 1, walk: g.walk, run: g.run, mow: g.mow, bounce: 1.25 - B.round * .5, swagger: .55 + B.round * .9, swing: 1 - B.round * .3, ...look.style };
  /* whoever takes his time over two steps, or over a stroke, gets on that much slower: so no foot skates */
  for (const k of ['walk', 'run', 'mow']) if (S[k] !== g[k]) { g.speed[k] *= g[k] / S[k]; g[k] = S[k]; }
  const q = blank(), shown = blank(), gaze = [0, 0, 0], limbs = [['L', 1, 'aL', 'fL'], ['R', -1, 'aR', 'fR']], droop = [...FOLDED], bent = [0, 0, 0, 0];
  const eyes = k.eyes.map(o => {
    const E = new THREE.Matrix4().makeBasis(new THREE.Vector3(...o.X), new THREE.Vector3(...o.Y), new THREE.Vector3(...o.Z)), back = E.clone().transpose();
    j['lid' + o.s].matrixAutoUpdate = false;
    return { ...o, E: E.setPosition(...o.c), back, lid: j['lid' + o.s], pup: j['pup' + o.s], rl: o.r * 1.1 };
  });
  let last = null, drew = false, n = Math.floor(S.phase * 97);

  /* ---------- What he draws with ---------- */
  /* tip: from his wrist to the tip of it. n: turns the hand as it is made into one whose pencil points along the second axis, with the back of the hand to the first */
  const nib = !fowl && x.nib && (() => {
    const V = (...v) => new THREE.Vector3(...v), way = V(...x.nib.way).normalize(), across = V().crossVectors(way, V(0, -1, 0)).normalize();
    return { tip: V(...x.nib.tip).add(V(0, -B.hand * .5, 0)), n: new THREE.Matrix4().makeBasis(across, way, V().crossVectors(across, way)).transpose(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), N: V(), U: V(), R: V(), T: V(), W: V(), F: V() };
  })();
  /* ---------- What he works with in both hands ---------- */
  const tool = x.tool && wielded(x.tool);
  function wielded({ long, lie, grips }) {
    const own = j.tool, V = (...v) => new THREE.Vector3(...v), GL = V(...grips.L), GR = V(...grips.R), to = V(), turn = new THREE.Quaternion(), work = new THREE.Quaternion(), g = V();
    /* how it is turned when its blade points along `blade` and its shaft goes from the heel along `shaft` */
    const frame = (blade, shaft) => { const u = V(...shaft).normalize(), bx = V(...blade); bx.addScaledVector(u, -bx.dot(u)).normalize(); const w = V().crossVectors(bx, u); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(bx, u.clone().multiplyScalar(Math.sin(lie)).addScaledVector(w, Math.cos(lie)), w.multiplyScalar(Math.sin(lie)).addScaledVector(u, -Math.cos(lie)))); };
    const stood = { q: frame(STOOD.blade, STOOD.shaft), p: V(-(B.stance + B.footW + STOOD.out * long), .014, B.footL * .25) };
    const borne = { q: frame(SHOULDERED.blade, SHOULDERED.shaft), p: V(-B.armX * SHOULDERED.hand[0], B.armY - SHOULDERED.hand[1] * long, Math.max(B.rz, B.br * .76) + SHOULDERED.hand[2] * long) }; borne.p.sub(g.copy(GR).applyQuaternion(borne.q));
    let was = -1;
    for (const m of [r.body, r.line]) m.boundingSphere.radius = Math.max(m.boundingSphere.radius, long * 2.2);   /* its blade is further from him than his own hands */
    /** → 2: both hands are at it, 1: the right one */
    return (s, name) => {
      const on = Math.min(1, s.tool[5]), goes = name === 'walk' || name === 'run';
      j.hips.updateMatrix(); j.chest.updateMatrix(); b4.multiplyMatrices(j.hips.matrix, j.chest.matrix); c4.copy(b4).invert();
      if (goes) { to.copy(borne.p).applyMatrix4(b4); turn.copy(qp).multiply(j.chest.quaternion).multiply(borne.q); } else { to.copy(stood.p); turn.copy(stood.q); }
      if (on > 0) {
        /* a pose that is half of another one has half of every number, and of the last one too */
        e.set(s.tool[4] / on * RAD, s.tool[3] / on * RAD, 0, 'YXZ');
        to.lerp(g.set(s.tool[0], s.tool[1], s.tool[2]).multiplyScalar(long / on), on); turn.slerp(work.setFromEuler(e), on);
      }
      /* from one way of having it to another it goes in a few poses, and a little higher meanwhile: no blade goes through the ground on its way */
      if (was < 0 || on === 1 && was === 1) { own.position.copy(to); own.quaternion.copy(turn); } else { const left = own.quaternion.angleTo(turn); own.position.lerp(to, .5); own.quaternion.slerp(turn, .5); own.position.y += Math.min(.12, left * .1) * long; }
      was = on;
      reach('R', -1, g.copy(GR).applyQuaternion(own.quaternion).add(own.position).applyMatrix4(c4));
      if (on <= .5) return 1;
      reach('L', 1, g.copy(GL).applyQuaternion(own.quaternion).add(own.position).applyMatrix4(c4));
      return 2;
    };
  }
  /** A hand to a point, as the chest sees it: the elbow goes out, down and back. As leg() does it for a foot. la: from the elbow to what is at that point, the middle of the hand if nothing is said. */
  function reach(s, side, at, la = B.fa + B.hand * .5) {
    const ua = B.ua;
    Hp.set(side * B.armX, B.armY, B.armZ); d.subVectors(at, Hp);
    const far = clamp(d.length(), .02, ua + la - .001);
    d.normalize(); P.set(side * ELBOW[0], ELBOW[1], ELBOW[2]); P.addScaledVector(d, -P.dot(d)).normalize();
    const cos = (ua * ua + far * far - la * la) / (2 * ua * far), sin = Math.sqrt(Math.max(0, 1 - cos * cos));
    X.crossVectors(P, d); Y.copy(d).multiplyScalar(-cos).addScaledVector(P, -sin);
    K.copy(Hp).addScaledVector(Y, -ua);
    j['arm' + s].quaternion.setFromRotationMatrix(a4.makeBasis(X, Y, Z.crossVectors(X, Y)));
    qt.copy(j['arm' + s].quaternion);
    A.copy(Hp).addScaledVector(d, far); Y.subVectors(K, A).normalize();
    j['fore' + s].quaternion.copy(qi.copy(qt).invert()).multiply(qs.setFromRotationMatrix(a4.makeBasis(X, Y, Z.crossVectors(X, Y))));
  }

  /** His pencil on the sheet before him, in short strokes round one spot of it (extra.sheet). The wrist goes to where the tip wants it, the arm follows, and the hand turns so that the pencil meets the
      paper from before it, a little from below and from his own side. With the pose alone the hand is where his arm ends: a goat's was before the paper, a man's was in it (the user, 27/12/2026).
      off: metres before the paper, for the first picture of it: from wherever that hand was it comes to it from in front. */
  function draws({ at, out, up }, t, off) {
    const { N, U, R: side, T, W, F, m, n: from, q: hand } = nib, u = t / 1.5 * Math.PI * 2;
    N.set(...out); U.set(...up); side.crossVectors(U, N);
    T.set(...at).addScaledVector(side, .045 * Math.sin(u * 2)).addScaledVector(U, .03 * Math.sin(u * .5) + .012 * Math.cos(u * 2)).addScaledVector(N, .003 + off);
    j.hips.updateMatrix(); j.chest.updateMatrix(); c4.multiplyMatrices(j.hips.matrix, j.chest.matrix).invert();
    T.applyMatrix4(c4); W.copy(N).multiplyScalar(-1).addScaledVector(U, .3).addScaledVector(side, -.35).transformDirection(c4);   /* W: from the blunt end of the pencil to its tip */
    F.set(-B.armX, B.armY, B.armZ).sub(T).multiplyScalar(-1).normalize();                                                          /* F: where his hand comes from */
    X.crossVectors(W, F).normalize(); m.makeBasis(X, W, Z.crossVectors(X, W)); hand.setFromRotationMatrix(m.multiply(from));
    reach('R', -1, T.sub(P.copy(nib.tip).applyQuaternion(hand)), B.fa);
    j.handR.quaternion.copy(j.armR.quaternion).multiply(j.foreR.quaternion).invert().multiply(hand);
  }

  /** On top of his knee, as the chest sees it: there his hand stays, however his back goes up and down. */
  function knee(side) {
    j.hips.updateMatrix(); j.chest.updateMatrix(); j['leg' + side].updateMatrix(); c4.copy(j.chest.matrix).invert();
    return A.set(0, -B.thigh, 0).applyMatrix4(j['leg' + side].matrix).add(P.set(0, B.lr + B.hand * .3, -B.hand * .2)).applyMatrix4(c4);
  }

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

  function apply(s, name, extra, t, first) {
    const sit = s.sit > .5, seat = extra.seat ?? 0, chair = sit && seat > B.shin * .5, own = OWN[name] ?? '', squash = s.squash, wide = 1 / Math.sqrt(squash);
    /* hips and legs */
    j.hips.position.set(s.hx * L, sit ? seat + bottom : s.hy * L * B.stand, sit ? (chair ? forth : -L * .2) : s.hz * L);
    j.hips.rotation.set(s.pelvis[0] * RAD, s.pelvis[1] * RAD, s.pelvis[2] * RAD);
    qp.copy(j.hips.quaternion);
    leg('L', 1, s.fL, sit, chair, s.pelvis[1] * RAD * .5); leg('R', -1, s.fR, sit, chair, s.pelvis[1] * RAD * .5);

    /* where it looks: the eyes first, then the head, and the chest only a little */
    const want = extra.look, idle = !want && !s.still && n % 80 > 58 && n % 80 < 74 ? (bit(Math.floor(n / 80), 3) - .5) * 1.6 : 0;
    gaze[0] += ((want ? clamp(want[0], -1.5, 1.5) : idle) - gaze[0]) * .5; gaze[1] += ((want ? clamp(want[1], -.7, .7) : 0) - gaze[1]) * .5; gaze[2] += ((want?.[2] ?? 0) - gaze[2]) * .5;
    /* aside: the head is turned away by so much and the eyes are not, so that one of them looks (a long beak, actor.js) */
    const turn = clamp(gaze[0] * .66 + gaze[2], -1.2, 1.2), nod = gaze[1] * .6 * (1 - Math.abs(gaze[2]) * .5), habit = x.habit, down = (!own && (habit.R?.head ?? habit.L?.head)) || 0;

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
    if (j.hair) swing(name);
    /* a bird on a chair: its tail is short and level behind it, however it leans, so that it is in no backrest */
    /* and the tails of its coat are drawn up from whatever it sits on */
    if (j.skirt) j.skirt.scale.y = sit ? fowl.tuck : 1;
    if (fowl?.joints.tail) { j.tail.scale.setScalar(chair ? SHORT : 1); if (chair) j.tail.rotation.x = (TUCK - fowl.down) * RAD - j.chest.rotation.x - j.hips.rotation.x; }
    /* brows, on whoever has them: up when the eyes open wide, down and in when it is cross, out when it is sorry */
    /* as the lids do: cross, their inner ends go down, and sorry, their outer ones */
    if (j.browL) for (const o of eyes) { const b = j['brow' + o.s]; b.position.y = k.joints['brow' + o.s][1] + B.S * (.05 * clamp(-s.brow, -.6, 1) - .02 * Math.abs(frown)); b.rotation.z = o.side * frown * 1.5; }
    /* the corner of a mouth that is turned up (heads.js, human) is not, on somebody who is sorry */
    if (j.smirk) j.smirk.scale.setScalar(frown < -.15 ? .001 : 1);

    /* arms. A hand that holds something keeps it, unless the pose needs that arm */
    /* a bird whose left wing is full shows and gives with its right one */
    const lend = !!fly && !extra.carry && !!habit.L && (name === 'show' || name === 'give' && !!habit.L.press), grip = tool ? tool(s, name) : 0;
    for (const [side, sign, arm] of limbs) {
      if (grip > (side === 'R' ? 0 : 1)) continue;   /* that hand is at its work */
      let a = lend && side === 'R' ? s.aL : s[arm], sip = 0;
      /* what a bird presses to its breast with both wings is not let go: the left one keeps it, whatever the right one is asked to do */
      /* and a hand that is only in a pocket comes out of it for whatever is done with the whole body (loose, in wear.js) */
      const h = habit[side], kept = h && !extra.carry && !(lend && side === 'R') && !h.loose?.includes(name) && (!own.includes(side) || !!fly && h.press && side === 'L');
      /* whoever bends down with something in his arms takes it down with him: they go where the pose has them, by as much as he bends */
      if (extra.carry && name === 'stoop' && !fly) { const b = clamp((s.lean - 3) / 60, 0, 1); for (let i = 0; i < 4; i++) bent[i] = CARRY[i] + (a[i] - CARRY[i]) * b; a = bent; }
      else if (extra.carry) a = fly ? ROUND : CARRY;
      else if (brow && name === 'wipe' && side === 'L' && !kept) { const f = clamp((a[2] - 16) / (WIPE[2] - 16), 0, 1); for (let i = 0; i < 4; i++) bent[i] = a[i] + (brow[i] - WIPE[i]) * f; a = bent; }
      else if (across && name === 'think' && side === 'L' && !kept) { const f = clamp((a[2] - 16) / (ACROSS[2] - 16), 0, 1); for (let i = 0; i < 4; i++) bent[i] = a[i] + (across[i] - ACROSS[i]) * f; a = bent; }
      else if (fly && name === 'think' && !kept) a = side === 'R' ? chin : FOLDED;
      else if (fly && name === 'sit' && !kept && extra.doze?.arms !== 'crossed') { a = FOLDED; if (extra.doze) { droop[0] = FOLDED[0] + s.lean * .6; a = droop; } }   /* a bird on a seat keeps its wings at its sides. Asleep over a desk they hang from its shoulders */
      else if (kept) {
        a = h.arm;
        if (h.sip && !s.still && name !== 'sleep') { const c = n % (h.every * 16); sip = c < 5 ? c / 5 : c < 22 ? 1 : c < 27 ? (27 - c) / 5 : 0; }
      }
      const to = kept && sip ? h.sip : a;
      j['arm' + side].rotation.set(-(a[0] + (to[0] - a[0]) * sip) * RAD, 0, sign * (a[1] + (to[1] - a[1]) * sip) * RAD);
      j['fore' + side].rotation.set(-(a[2] + (to[2] - a[2]) * sip) * RAD, -sign * (a[3] + (to[3] - a[3]) * sip) * RAD, 0);
      /* a hand in a pocket is not there (wear.js, pocket), and one that holds a head lies on it */
      if (h?.hidden) j['hand' + side].scale.setScalar(kept ? .001 : 1);
      if (palm && side === 'L') {
        const f = name === 'wipe' && !kept && !extra.carry ? clamp((s.aL[2] - 16) / (WIPE[2] - 16), 0, 1) : 0, hand = j.handL.quaternion.identity();
        if (f) { qt.copy(j.armL.quaternion).multiply(j.foreL.quaternion).invert(); hand.slerp(qs.setFromUnitVectors(Y.set(0, -1, 0), Z.copy(palm.way).applyQuaternion(qt)), f); }
      }
      /* a cup stays upright whatever the arm does */
      const prop = j['prop' + side];
      if (fly) { fly[side](!!(kept && h.press)); prop.quaternion.copy(qp).multiply(j.chest.quaternion).invert(); }
      else if (h && !h.tilted) prop.quaternion.copy(qp).multiply(j.chest.quaternion).multiply(j['arm' + side].quaternion).multiply(j['fore' + side].quaternion).invert();
      if (kept && sip && side === 'R') j.head.rotation.x -= sip * .22;
    }
    if (nib) { if (name === 'write' && extra.sheet && !extra.carry) draws(extra.sheet, t, first ? .1 : 0); else j.handR.quaternion.identity(); }
    if (name === 'puff' && chair && !fowl && !extra.carry) for (const [side, sign] of limbs) if (own.includes(side)) reach(side, sign, knee(side));
    /* what it carries lies on both hands */
    if (hold.children.length) {
      r.root.updateMatrixWorld(true);
      hold.position.setFromMatrixPosition(j.propL.matrixWorld).add(P.setFromMatrixPosition(j.propR.matrixWorld)).multiplyScalar(.5);
      r.root.worldToLocal(hold.position);
      hold.position.y += B.hand * .6;
    }
  }

  /* A tail of hair (wear.js, ponytail) hangs, and is worked out anew with every pose: two pendulums, one from side to side and one from front to back. It stays behind when his head turns, with him or on
     his neck, and when his hips go from one foot to the other, comes after it and swings out, twice or so. It flies up when he comes down from a jump, streams back when he runs, and hangs
     straight down whichever way his head is bowed or tilted: but not into his own collar, so with a head bowed far it goes along. HANGS: metres from the knot to the middle of it. */
  const mane = { yaw: null, x: 0, y: 0, side: 0, go: 0, back: 0, rise: 0 }, HANGS = B.S * .8;
  function swing(name) {
    const yaw = r.root.rotation.y + j.hips.rotation.y + j.chest.rotation.y + j.head.rotation.y, bow = j.hips.rotation.x + j.chest.rotation.x + j.head.rotation.x, x = j.hips.position.x, y = j.hips.position.y;
    const first = mane.yaw === null, turned = first ? 0 : Math.atan2(Math.sin(yaw - mane.yaw), Math.cos(yaw - mane.yaw)), hang = clamp(-bow, -Math.min(.3, Math.max(0, .75 - bow)), .5) + (name === 'run' ? .42 : name === 'walk' ? .06 : 0);
    mane.go += clamp(turned, -.9, .9) * .5 - (first ? 0 : clamp((x - mane.x) / HANGS, -.3, .3)) * .6 - mane.side * .3 - mane.go * .45; mane.side = clamp(mane.side + mane.go, -.6, .6);
    mane.rise += (first ? 0 : clamp((mane.y - y) / HANGS, -.3, .3)) * .7 - (mane.back - hang) * .16 - mane.rise * .3; mane.back = first ? hang : clamp(mane.back + mane.rise, hang - .2, hang + .9);
    mane.yaw = yaw; mane.x = x; mane.y = y;
    j.hair.rotation.set(mane.back, 0, mane.side - j.head.rotation.z * .8); j.hairEnd.rotation.set(Math.max(0, mane.back - hang) * .5 + Math.abs(mane.side) * .2, 0, mane.side * .9);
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
    const first = last !== null && name !== last;
    if (first) mixed(shown, shown, q, .5); else mixed(shown, q, q, 0);
    /* from a sheet that hand does not go by way of the pose it was not in: that is in the paper */
    if (first && drew) for (let i = 0; i < 4; i++) shown.aR[i] = q.aR[i];
    drew = !!nib && name === 'write' && !!extra.sheet;
    last = name; n++;
    apply(shown, name, extra, t, first);
  }
  strike('idle', 0);

  /* Two shapes, one picture and the bones' own are on the graphics card for each of us. The steps of the light are everybody's. */
  function free() {
    r.root.traverse(o => { if (o.isMesh && !inHold(o)) o.geometry.dispose(); });
    r.body.material.map.dispose(); r.body.material.dispose(); r.line.material.dispose(); r.body.skeleton.dispose();
  }
  const inHold = o => { for (; o; o = o.parent) if (o === hold) return true; return false; };
  /* how far its face reaches ahead of its middle, where that is far: a long beak */
  const mz = k.kit.muzzle, nose = mz ? B.headZ + (mz[1] + mz[4][mz[4].length - 1][0] * Math.cos(mz[2] * RAD)) * B.S : 0;
  /* The player's own beak reaches further than he is round. BERTH: whoever is kept so far off has it before its face and not in it, LONG: also a
     stork, whose own beak is turned aside by then (actor.js). Something as small as a mouse is under all that */
  const girth = fowl ? Math.max(fowl.girth, (x.ahead ?? 0) + .02) : undefined, berth = fowl && B.H > 1 ? Math.max(girth, BERTH, Math.min(LONG, nose - .06)) : undefined;
  return { ...r, strike, free, hold, tall: B.H, eye: B.hipY + B.headY + B.S * .6, r: Math.max(rx, br) * 1.05, girth, berth, nose, beak: fowl ? nose : 0, gait: g, poses: NAMES, look, measures: B, tool: x.tool ?? null };
}
