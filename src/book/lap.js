/* He takes the book out and reads it, where he stands: he reaches into his bag, takes out the red book with the gold, opens it and sits down with it. The camera goes round behind him and looks straight down
   at the open pages, and he himself goes away, so that nothing lies on them. On the way back he shuts it, gets up and puts it into his bag.
   The film is the one that Codex made and the user approved (25/12/2026), number for number and on its clock, which runs PACE times as fast as ours. On 27/12/2026 its end was changed (up to the horizon), then all of
   it (straight to the pages), and he wanted neither: «the camera movement makes me dizzy, it was better how it moved before», «lets keep the original movement we had». So nothing in it moves otherwise again.
   What only the world asks for is added here:
     - the camera comes from where the game had it, and goes back there; it stands on his other side, or nearer, where a wall is in its way. On a seat he stays seated
     - a screen that is not as wide as the film sees more above and below him, and at the end the paper lies on the pages of that screen to the pixel (test/lap.test.js)
     - while the pages are still on their way he goes on reading, and the camera waits
     - «you are looking at the floor and do not have a view you may like behind the book» (the user, the same day): once the pages cover the paper, the picture behind them melts into the view he had before he took the
       book out. Nothing moves for it. There he can look round (look), lift his eyes (raise) and come back (centre). As he shuts the book it melts back, and the film goes on from its last picture

   The pages are no business of this file. Whoever shows them (src/book/ingame.js) gives two things:
     pages() → { left, top, width, height, span, side, lay } | null
                the rectangle of the paper on the screen, in the pixels of CSS: of both pages together (span 2), or of the one in sight (span 1, side 0: a left one, 1: a right one)
     show()     the moment to appear: the paper of the book lies exactly there now. After FADE it is taken away behind them, and what stays is the ground he sits on
   and a picture of them, paint(canvas), which is then on the paper. Until it comes, or where the browser cannot make one, the paper is blank.

     readingPitch(camera)          the same horizon on a ride, with the walking lens
     outlook(world, m, yaw, seated)   which way he looks while he reads, in radians from where he faces: where the lens of the game looked (yaw), or else where most is open
     settles(world, m)             how far he turns to be able to sit down here, or null
     stands(m)                     are his feet and his wings free for it?
     readingPace(soft)            how often the world behind the pages is drawn, by what each picture costs
     createLap({ view, picture, avatar }) → lap
     lap.begin({ world, m, eye, pages, show, cut, seated, aside }) → true if he takes it out. false: he cannot sit here (no level ground under him and before him, in the air, in the middle of a move,
                something on his head), and nothing has changed: he reads as he is. world, m: the place and the motor of the moment, and he stands still from now on. aside: from outlook().
                eye: where the camera is ({ x, y, z, yaw, pitch }), and where it will be again. cut: no way there, only the last picture (less motion wished for)
     lap.carry({ x, y, z, yaw })   move the shot with the tray or platform before placing his feet
     lap.step(dt) → true if there is a new picture to draw, with lap.draw(scene). Whoever holds the game still calls it for every frame instead of the step of the game
     lap.paint(canvas)      lap.skip()    to the end of the film at once, there or back
     lap.up(canvas) → Promise    the way back: he is on his feet where he stood, with the camera where it was. Kept when he is there
     lap.on        is he at it?        lap.going     does he move: on the way there or back?
     moves(t, u, c), path(c, y, z), laid(p, aspect), TIMES    what the film works out for a moment, without a page and without a place. level(world, m): can he sit there? Also for whoever sees him from outside
     lap.reads     has he the book out, and has not begun to put it away?
   Somebody else who reads is seen from outside, without this lens and without pages: src/online/reader.js does it with the same moves(), tome(), blank() and hold(). */
import * as THREE from 'three';
import { PIGEON_SCALE as S } from '../config.js';
import { LENS } from '../engine/camera.js';
import { pixel } from '../engine/ink.js';
import { sheet } from '../engine/paint.js';
import { cast } from '../engine/physics.js';
import { toon } from '../engine/rig.js';
import { soft } from '../engine/samples.js';
import { fades } from '../engine/batch.js';
import { block, placed, pose } from '../engine/shapes.js';
import { share } from '../engine/share.js';
import { footing } from '../people/steer.js';
import { put } from '../player/motor.js';
import { spot } from '../player/avatar.js';
import { blend, figure } from '../player/moves.js';

const { sin, cos, tan, atan, atan2, hypot, PI: pi } = Math, RAD = pi / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = x => (x = clamp(x), x * x * (3 - 2 * x)), mix = (a, b, k) => a + (b - a) * k;
const turn = (a, b) => atan2(sin(b - a), cos(b - a));

/* The clock of the film. There it runs from 0 to TOP, when the lens looks straight down at the paper. Back it runs from 0 to END, and the camera goes the same way as it came, REWIND times as fast. */
const PACE = 1.25, TOP = 5.25, END = 100 / 24, REWIND = 1.6;
const WAITS = 3.05;               /* so far the camera goes without knowing where the pages are: after that the lens is made for them */
const COMES = 1.55, GOES = 3, HOME = 4.5;   /* by when the camera has come from the game to where the film begins. From when on it goes back there, once the book is nearly in the bag, and when it is there: a moment after the film */
export const TIMES = { top: TOP, end: END, rewind: REWIND, pace: PACE, home: HOME };
const FADE = .4, MELTS = 700;     /* seconds after which the pages have covered the paper (.32 in held.css), and ms in which one picture behind them goes over into the other */
const NEAREST = 1, WIDEST = tan(42 * RAD);   /* m from the middle of him, where something is in the way of the lens. And how far it opens for that */
/* The lens of the film: 29° on a picture of 16:9. SEEN: how much of that picture, from side to side, the narrowest screen has to show. */
const TELE = tan(14.5 * RAD), SEEN = .56;

/* ---------- The book: the boxes of camera.js in its colours, as one piece for everything that moves together ---------- */
const DARK = 0, RED = 1, GOLD = 2, BLOCK = 3, PAGE = 4, EDGE = 5, BAND = 6, LEAF = 7, FAINT = 8, DUST = 9;
const PAINT = ['#501d27', '#ab2331', '#ffcc61', '#f8dc9c', '#ffefc6', '#e1ad6b', '#208282', '#ffedbf', '#ac8669', '#ffdb9c'];
const FACE = { w: .55, h: .704, z: -.051 };   /* the paper of one page: its size, and how far it is before the fold */
const AWAY = .91 + FACE.z;                    /* from the lens to the paper, at the end */
const UPF = .45;                              /* where the horizon lies, from the top, while he looks up */
const REST = [0, .54, .64];                   /* where the book lay at the end of the film that was approved, on his lap */
const HELD = [0, 1.2, .62];                  /* where he would hold it up to read. From there he sees the view behind the pages */

export function tome() {
  const c = sheet(16, 1), g = c.getContext('2d');
  PAINT.forEach((p, i) => { g.fillStyle = p; g.fillRect(i, 0, 1, 1); });
  const map = new THREE.CanvasTexture(c);
  map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false;
  const paint = toon(map);
  /** boxes: [colour, x, y, z, w, h, d, turned] */
  const made = shapes => {
    const pos = [], nor = [], uv = [];
    for (const [colour, s] of shapes) { for (const v of s.pos) pos.push(v); for (const v of s.nor) nor.push(v); for (let i = 0; i < s.pos.length; i += 3) uv.push((colour + .5) / 16, .5); }
    return share({ position: [pos, 3], normal: [nor, 3], uv: [uv, 2] });
  };
  const piece = (parent, boxes, x = 0, y = 0, z = 0) => {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(made(boxes.map(([colour, bx, by, bz, w, h, d, turned = 0]) => [colour, placed(block(-w / 2, w / 2, -h / 2, h / 2, -d / 2, d / 2, { size: 0 }), pose(bx, by, bz, 0, 1, 0, turned))])), paint));
    group.position.set(x, y, z); parent.add(group);
    return group;
  };
  const book = new THREE.Group(), faces = [], halves = [-1, 1].map(s => {
    const b = [[DARK, .282 * s, 0, .047, .571, .722, .047], [RED, .282 * s, 0, .071, .56, .71, .021], [BLOCK, .276 * s, 0, -.006, .527, .661, .068], [PAGE, .276 * s, 0, -.043, .53, .663, .009]];
    for (const a of [-1, 1]) b.push([GOLD, s * .282, .303 * a, .083, .46, .012, .005], [GOLD, s * (.282 + .23 * a), 0, .083, .01, .614, .005], [EDGE, .54 * s, 0, -.004 + .015 * a, .004, .661, .004]);
    b.push([GOLD, s * .282, .03, .086, .165, .165, .009, pi / 4], [DARK, s * .282, .03, .092, .11, .11, .009, pi / 4], [GOLD, s * .282, .03, .097, .04, .04, .01, pi / 4]);
    for (let k = 0; k < 3; k++) b.push([GOLD, s * .282, -.159 - k * .032, .087, k === 1 ? .26 : .15, .012, .006]);
    const half = piece(book, b);
    /* The paper shows its own colours, as in the film: it is what one reads, whatever light there is. */
    const face = new THREE.Mesh(new THREE.PlaneGeometry(FACE.w, FACE.h), new THREE.MeshBasicMaterial({ fog: false }));
    face.rotation.y = pi; face.position.set(s * FACE.w / 2, 0, FACE.z); half.add(face); faces.push(face.material);
    return half;
  });
  const spine = piece(book, [[DARK, 0, 0, .064, .071, .73, .081]]);
  /* The gold must still stand out when the binding is pressed flat. */
  const bars = piece(spine, [-.29, -.23, .23, .29].map(y => [GOLD, 0, y, .067, .077, .022, .087]));
  const gold = bars.children[0].material = paint.clone();
  gold.onBeforeCompile = paint.onBeforeCompile; gold.customProgramCacheKey = paint.customProgramCacheKey; gold.color = paint.color;
  gold.polygonOffset = true; gold.polygonOffsetUnits = -2;
  const ribbon = piece(book, [[BAND, 0, 0, 0, .055, .19, .018]], .065, -.354, .02);
  const leaf = piece(book, [[LEAF, .256, 0, 0, .501, .653, .006], ...Array.from({ length: 9 }, (_, i) => [FAINT, .249, .248 - i * .057, -.004, .34, .012, .003])], 0, 0, -.057);
  book.rotation.order = 'YXZ';
  /* What flies up where he sits down, and what is dark under him and under his shoes. */
  const crumb = new THREE.IcosahedronGeometry(1, 0), at = crumb.attributes, flat = { pos: [...at.position.array], nor: [...at.normal.array] }, one = made([[DUST, flat]]);
  const dust = Array.from({ length: 11 }, () => new THREE.Mesh(one, paint)), dark = [spot(1), spot(1), spot(1)];
  return { book, halves, faces, spine, ribbon, leaf, dust, dark, tone: paint.color };
}

/** Both pages with nothing on them but the lines where the words will be. */
export function blank() {
  const c = sheet(256, 164), g = c.getContext('2d');
  for (const x of [0, 128]) {
    const r = g.createLinearGradient(x, 0, x + 128, 0), fold = x ? 0 : 1; r.addColorStop(1 - fold, '#ecd6a5'); r.addColorStop(fold ? .06 : .94, '#fbefd0'); r.addColorStop(fold ? .88 : .12, '#faecc9'); r.addColorStop(fold, '#d9bc8e');
    g.fillStyle = r; g.fillRect(x, 0, 128, 164); g.fillStyle = '#cbb587'; g.fillRect(x + 9, 12, 110, 1); g.fillRect(x + 9, 151, 110, 1);
    g.fillStyle = 'rgba(115,94,67,.38)'; for (let i = 0; i < 11; i++) g.fillRect(x + 9, 24 + i * 11, 60 + (i * 37 + x) % 50, 3);
  }
  return c;
}

/* ---------- The film ---------- */
/** All that frame() of camera.js works out for a moment. t: its clock on the way there. u: on the way back, else null. c: how far the camera is, if it had to wait. Below 0: it is not there, and the book stays with him.
    → the pose (q, for strike() of the pigeon), the book in his own measure, and how far each move has come. */
export function moves(t, u = null, c = t, { seated = false, standing = false, end = REST, tilt = 1.1, aside = 0, there = null } = {}) {
  const shut = u !== null, ease = (a, b) => smooth((t - a) / (b - a)), pulse = (a, b, c) => ease(a, b) - ease(b, c), move = (a, b) => shut ? smooth((u - a) / (b - a)) : 0, arc = (a, b, c) => move(a, b) - move(b, c);
  /* on a seat he sits already, and stays, and in his own film (standing) he stays on his feet: the sitting down and the getting up are taken out of the film, and nothing else. there: how far the lens is, if not as in the film */
  const still = seated || standing, sits = seated ? 1 : 0, gather = still ? 0 : arc(1.34, 1.82, 2.38), rise = still ? 0 : move(1.75, 2.39), settle = still ? 0 : arc(2.16, 2.38, 2.61);
  const { reach, lift, front, open, sit, read, fall, land, bounce, dip } = shut
    ? { reach: arc(2.48, 3.28, 3.88), lift: 1 - move(2.97, 3.44), front: 1 - move(2.49, 3.05), open: 1 - move(1.04, 1.59), sit: still ? sits : 1 - rise, read: 1 - move(.93, 1.55), fall: still ? sits : 1 - rise, land: 0, bounce: 0, dip: 0 }
    : still ? { reach: pulse(.55, 1.14, 1.98), lift: ease(1.05, 1.66), front: ease(1.53, 2.1), open: ease(1.93, 2.56), sit: sits, read: ease(3.43, 4), fall: sits, land: 0, bounce: 0, dip: 0 }
    : { reach: pulse(.55, 1.14, 1.98), lift: ease(1.05, 1.66), front: ease(1.53, 2.1), open: ease(1.93, 2.56), sit: ease(2.84, 3.21), read: ease(3.43, 4), fall: clamp((t - 2.85) / .36) ** 2, land: pulse(3.14, 3.23, 3.4), bounce: pulse(3.21, 3.39, 3.64), dip: pulse(2.48, 2.75, 2.98) };
  const breath = sin(((shut ? TOP + u : t) - 4) * pi * 1.2), cycle = ((t - 4) % 5 + 5) % 5;
  const flip = smooth((cycle - 2.78) / .7), flipLift = read * sin(pi * flip), scan = sin(cycle * 2 * pi / 2.5), nod = sin(4 * pi * cycle / 2.5);
  const hips = .045 * settle - .024 * gather + 1.05 - .81 * fall - .065 * reach - .09 * dip - .026 * land + .072 * bounce + .012 * breath;
  const shift = seated ? .04 : standing ? 0 : shut ? -.22 * (1 - move(1.57, 2.17)) : -.22 * sit, bend = 3 + 9 * reach + 7 * dip - 12 * sit - 9 * land + 6 * bounce + 2 * read + (seated ? 8 : 0);
  const q = {
    hips, shift, feet: [1, -1].map(s => ({ z: (s === 1 ? .09 : -.07) * (1 - sit) + .72 * sit, y: .14 + .03 * sit + .18 * sin(sit * pi) + .038 * bounce, pitch: -64 * sit - 7 * bounce + 4 * read * sit * sin(2 * pi * cycle / 2.5 + s) })),
    lean: bend, twist: 17 * reach, roll: -7 * reach + 3 * land, squash: 1 - .06 * dip - .16 * land + .07 * bounce + .009 * breath,
    headX: 2 + 14 * reach + 11 * open - (c < 0 && !shut ? 16 * pulse(2, 2.6, 3.4) : 0) - 17 * pulse(2.76, 3.15, 3.32) + 14 * land + read * (16 - 4 * sits + 3 * nod - 14 * flipLift), headY: 18 * pulse(.02, .36, .78) + 60 * reach + read * (13 * scan - 8 * flipLift),
    bob: .014 * breath - .04 * land, reach: 1 - .11 * land + .035 * bounce, swing: [-5, -4], flare: [16, 16], tie: 5 + 16 * reach + 33 * land, tail: 65 + 37 * sit, splay: 24 * sit
  };
  if (shut) {
    if (!still) {
      q.feet = [1, -1].map(s => { const plant = move(1.38 + .08 * s, 1.96 + .08 * s); return { z: .72 * (1 - plant) + (s === 1 ? .09 : -.07) * plant, y: .17 - .03 * plant + .087 * sin(pi * plant), pitch: -64 * (1 - plant) }; });
      q.lean += 24 * gather - 4 * settle; q.squash += .048 * settle - .065 * gather; q.tie += 17 * gather - 9 * settle;
    }
    q.headX = 2 + 20 * read + 9 * gather - 6 * settle + 16 * reach; q.headY = 7 * read + 62 * arc(2.33, 3.19, 3.8) - 9 * arc(3.55, 3.87, 4.14);
  }
  /* his legs hang from the seat as they did (HANG and SEATED of player/moves.js), one foot swings as he reads */
  if (seated) { q.feet = [{ z: .4, y: -.576, pitch: 22 }, { z: .37 + .05 * read * (.5 + .5 * sin(2 * pi * cycle / 2.5)), y: -.586, pitch: 14 - 10 * read * (.5 + .5 * sin(2 * pi * cycle / 2.5)) }]; q.tail = 94; q.splay = 5; }
  /* The book as he holds it, and (pov) how far it has come to where the lens sees it. 27/12/2026, «does the bird's beak go through the book»: on a seat it did, and every leaf he turned went through it
     (test/reader.test.js). So on a seat the book is a little further off, and at each leaf he lifts his head and the book goes down and away by as much */
  const h = hips + .03 + .55 * lift - .11 * front - .09 * sit + (shut ? .11 * gather : .18 * sin(pi * sit)) - .035 * read + .016 * nod * read - .03 * sits * read - (standing && there === null ? .3 * open : 0) - .03 * flipLift, pov = there ?? (c < 0 ? 0 : shut ? 1 - move(.02, 1.17) : smooth((c - 3.32) / 1.89));
  const at = [.5 + .28 * lift - .78 * front - .19 * front * (1 - open), h, .19 * gather + shift - .36 + .33 * lift + .79 * front + .18 * front * (1 - open) - .01 * read + .04 * sits * read + .03 * flipLift].map((v, i) => mix(v, end[i], pov));
  const turned = [mix(.26 * lift + .24 * open + .12 * read + .21 * land + .015 * breath, tilt, pov), -1.13 * (1 - open), -.24 * sin(pi * front) + .09 * reach + .04 * flipLift * (1 - pov) - .21 * arc(2.81, 3.21, 3.53)];
  /* on a seat that looks at something close he holds it up towards where it is open (aside, to his left), and the lens goes with it: the same end, turned about him */
  const depth = at[2];   /* before turning: the lens follows this point and then turns with the book */
  if (aside && pov) { const a = aside * pov, x = at[0], z = at[2]; at[0] = x * cos(a) + z * sin(a); at[2] = -x * sin(a) + z * cos(a); turned[1] += a; }
  return {
    q, t, depth, back: shut, reach, lift, front, open, sit, read, land, flip, flipLift, shift, hips, pov, at, turned, size: .075 + .925 * lift, fold: ((1 - open) * 1.47 + .31 * open) * (1 - pov), out: shut ? u < 3.44 : t > 1.05,
    ribbon: .14 * sin(2 * pi * t) + .18 * land, wings: shut ? [1 - move(3.35, 3.88), 1 - move(2.53, 2.92)] : [ease(.57, 1.07), ease(1.59, 2.04)],
    follow: shut ? move(1.64, 2.46) - smooth((TOP - REWIND * u - 3.82) / (2.72 - 3.82)) : 0   /* on the way back the lens stays low until both feet are under him */
  };
}

const tip = V(), aim = new THREE.Quaternion(), rest = V(0, -.8, -.2).normalize(), white = new THREE.Color(1, 1, 1);
/** He holds the book as this moment of the film wants it, in the light he stands in, with the tip of a wing at each of its lower corners. rig: he, in his pose already. kit: a book, from tome(), that hangs on
    him. now: from moves(). tall: how much it is drawn out in its height at the end (laid). */
export function hold(rig, { book, halves, faces, ribbon, leaf, tone }, now, tall = 1) {
  const root = rig.root, { front, open, flipLift, pov } = now;
  book.position.fromArray(now.at); book.rotation.set(...now.turned); book.scale.set(now.size, now.size * mix(1, tall, pov), now.size);
  halves[0].rotation.y = -now.fold; halves[1].rotation.y = now.fold;
  leaf.visible = !now.back && now.read > 0 && now.flip > 0 && now.flip < 1; leaf.rotation.y = now.fold + (pi - 2 * now.fold) * now.flip;
  ribbon.rotation.z = now.ribbon;
  tone.copy(rig.body.material.color); for (const f of faces) f.color.copy(tone).lerp(white, .5 + .5 * pov);
  root.updateMatrixWorld(true);
  /* His wings: each tip goes for a lower corner of the book. What is added to a point is added in his own measure. */
  for (let i = 0; i < 2; i++) {
    const side = i ? -1 : 1, wing = rig.joints[i ? 'wingR' : 'wingL'], pt = root.worldToLocal(halves[1 - i].localToWorld(tip.set(side * .49, -.205 - .28 * pov, .112 + .22 * pov))), u = now.wings[i];
    if (i === 0) { pt.x -= .09 * (1 - front); pt.z += .18 * front * (1 - open) + .13 * flipLift; pt.y += .23 * flipLift; } else { pt.x -= .4 * (1 - open); pt.z += .1 * front * (1 - open); }
    const far = wing.parent.worldToLocal(root.localToWorld(pt)).sub(wing.position), length = far.length();
    wing.quaternion.slerp(aim.setFromUnitVectors(rest, far.normalize()), u); wing.scale.set(1, 1 + u * (clamp(length / (.845 + .13 * (1 - front)), .56, 1.19) - 1), 1);
  }
  root.updateMatrixWorld(true);
}

/** Where the lens is, in his own measure: he looks along +Z, and on his left is +X (camera-path.js). y, z: where the book is. near: it cuts away what is right before it. gone: how much of him has faded. */
export function path(c, y, z) {
  const ease = (a, b) => smooth((c - a) / (b - a)), orbit = ease(2.55, 5.25), tilt = ease(2.78, 5.23), zoom = ease(3.08, 5.25);
  return {
    angle: .81 + (pi - .81) * orbit, up: .17 + .93 * tilt + .43 * sin(pi * tilt), radius: .91 + (5.2 - .84 * ease(2.64, 3.98)) * (1 - zoom) ** 1.5, zoom, near: .05 + .72 * ease(4.21, 4.95), gone: c >= 4.5 ? 1 : ease(4.02, 4.5),
    y: (1.15 - .42 * ease(2.72, 3.82)) * (1 - zoom) + y * zoom, z: .055 + (z - .055) * ease(3.1, 4.35) + .15 * sin(pi * zoom)
  };
}

/** The lens and the book of the last picture, for this rectangle on this screen. p: { x, y: its middle, from −1 to 1, w, h: how much of the screen it takes, span, side }, aspect: of the screen.
    → half: how wide the lens is (the tangent of half its angle, up and down), tall: how much the book is drawn out in its height, aside: how far beside the fold the lens looks,
    whole: do both halves of the book carry the paper? One page alone that is wider than high lies across both of them: on one it would be a third as high as it is. */
export function laid(p, aspect) {
  const shape = p.w * aspect / p.h, one = FACE.w / FACE.h, whole = p.span !== 1 || shape * shape > one * 2 * one, across = whole ? 2 * FACE.w : FACE.w, half = across / (2 * AWAY * p.w * aspect);
  return { whole, half, tall: p.h * 2 * AWAY * half / FACE.h, aside: whole ? 0 : p.side ? -FACE.w / 2 : FACE.w / 2 };
}

/* ---------- The view behind the pages ---------- */
/* Where the horizon lies, from the top of the screen: over the pages of a phone held upright, where the world is a band, and beside them everywhere else. */
export const horizon = (lay, top) => lay === 'band' ? top * .62 : lay === 'low' ? .48 : .36;
/** The lens for it, as if he held the paper up before his eyes. p: { x, y: its middle, from −1 to 1, w, h: how much of the screen it takes, span, side, lay }, aspect: of the screen, lens: of the game, as the tangent
    of half its angle: it stays as wide as it is.
    → half: how wide the lens is, tall: how much the book is drawn out in its height, aside: how far beside the fold the lens looks, away: the distance to the paper, tilt: how far it looks down */
export function facing(p, aspect, lens) {
  const whole = p.span !== 1, across = whole ? 2 * FACE.w : FACE.w, half = Math.min(lens, .7), away = across / (2 * half * p.w * aspect), top = (1 - p.y - p.h) / 2;
  return { whole, half, away, tilt: atan((1 - 2 * horizon(p.lay, top)) * half), tall: p.h * 2 * away * half / FACE.h, aside: whole ? 0 : p.side ? -FACE.w / 2 : FACE.w / 2 };
}

/** Can he sit down where he stands, with room for his legs, and is he doing nothing else? What is under him has to be nearly level. Before him it may fall away, a slope, a step or the edge of a roof: there his
    legs hang down. It may not rise: they would be in it. Whoever sees him read asks this (src/online/others.js), and on a slope or before a wall he reads on his feet. */
export function level(world, m, laden) {
  const b = m.body, fx = sin(m.yaw), fz = cos(m.yaw);
  if (laden || !stands(m)) return false;
  if (b.floor?.bucket) return true;   /* the tray travels above the floor of the river */
  for (const [side, ahead] of [[0, -.3], [0, .35], [-.6, .75], [.6, .75], [0, 1.05]]) {
    const x = b.x + (fx * ahead + fz * side) * S, z = b.z + (fz * ahead - fx * side) * S;
    const up = footing(world, x, z, b.r * .5, b.y, b.h) - b.y; if (up > (ahead < .7 ? .07 : .13) || up < (ahead < .7 ? -.13 : -Infinity)) return false;
  }
  return cast(world, b.x, b.y + .3, b.z, fx, 0, fz, 1.1 * S, .05) > S;
}
/** How far he turns to sit down here, in radians, the nearest way first: on a slope he sits along it or looking down. null: there is no room any way. */
export function settles(world, m) {
  for (let k = 0; k <= 8; k++) for (const by of [k, -k]) if (level(world, { ...m, yaw: m.yaw + by * pi / 8 })) return by * pi / 8;
  return null;
}
export const stands = m => m.body.grounded && !m.doing && !m.flight && !m.frozen && ['idle', 'walk', 'run', 'land'].includes(m.act);

/* The view behind the pages is what the lens of the game had before he took the book out: that is what he saw. If there is a wall right before it, it is wherever most is open. On a seat he looks as far aside as one does
   with a book in one's hands (FAR), and never over its back (FACES). Nothing moves for it, so it may be any way at all. */
const FAR = 1.6, FACES = 2, OPEN = 8;
export function outlook(world, m, yaw, seated) {
  const b = m.body, free = by => cast(world, b.x, b.y + HELD[1] * S, b.z, sin(m.yaw + by), 0, cos(m.yaw + by), 25, .05), by = turn(m.yaw, yaw), own = !seated ? by : Math.abs(by) > FACES ? 0 : clamp(by, -FAR, FAR);
  let best = own, far = free(own); if (far >= OPEN) return own;
  for (let k = -5; k <= 6; k++) { const a = k * pi / 6; if (seated && Math.abs(a) > FAR) continue; const f = free(a); if (f > far * 1.25 && f > 2) { far = f; best = a; } }
  return best;
}

/* A ride has no film. Set the horizon in the same window as at the end of it. The walking camera on a tall phone can be wider than the film's 70 degrees. SKY: how much of an upright phone the world keeps above the pages
   (held.css, chat.css and bookcard.css have the same number, test/lap.test.js). */
export const SKY = .17;
export function readingPitch(camera) {
  const w = globalThis.innerWidth || 1280, h = globalThis.innerHeight || 720, lay = h < 550 ? 'low' : w < 980 ? 'band' : 'two';
  return atan((1 - 2 * horizon(lay, SKY + 18 / h)) * tan(camera.fov * RAD / 2));
}

/* Time in ms. With a card the code counts. Where the processor paints, wait for a pixel, seldom, and take the best of three:
   one reading during a page turn once said 274 ms for a picture of 50. */
export function readingPace(soft) {
  let cost = 0, next = 1500, still = 0, count = 0;
  const samples = [], rate = focus => !focus ? 4 : soft ? (cost > 50 ? 4 : 8) : cost <= 8 ? Infinity : cost <= 16 ? 30 : 8;
  return {
    rate, get cost() { return cost; },
    rest(now, ms) { still = Math.max(still, now + ms); },
    due(now, elapsed, focus) { const hz = rate(focus); return hz === Infinity || now >= still && elapsed + .0001 >= 1 / hz; },
    probe(ms) { return soft && ms >= next; },
    sample(ms, spent) {
      if (!soft) { cost = count++ ? cost + (spent - cost) * .1 : spent; return; }
      samples[count++ % 3] = spent; cost = Math.min(...samples); next = count < 3 ? 1500 * (count + 1) : ms + 30000;
    }
  };
}

export function createLap({ view, picture, avatar }) {
  const rig = avatar.model, j = rig.joints, lens = view.camera, kit = tome(), { book, faces, dust, dark } = kit;
  const at = V(), to = V(), from = V(), across = V();
  /* close: how far he has gone already, as a distance from the lens (fades of batch.js): his coat and his line */
  const close = { value: .001 }; for (const m of [rig.body, rig.line]) fades(m, 1, 2, close);
  let s = null, maps = null, bare = null;   /* what is on the paper, for each half of the book: of the pages (maps), or of a page with nothing on it (bare) */

  const pair = canvas => { const t = new THREE.CanvasTexture(canvas); t.anisotropy = Math.min(8, view.renderer.capabilities.getMaxAnisotropy()); return [t, t.clone()]; };
  /** Is he himself in the picture? By his layer and not by `visible`: that belongs to the place, which says before each picture who is near enough to be drawn (coast/index.js). */
  const seen = yes => { rig.body.layers.mask = rig.line.layers.mask = yes ? 1 : 0; };
  /** What stands on the paper from now on. */
  function paint(canvas) {
    for (const m of maps ?? []) m.dispose();
    maps = null;
    if (canvas) {
      const g = canvas.getContext('2d');   /* the corners of the pages are round, and nothing would be black on the book */
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#e6cf9f'; g.fillRect(0, 0, canvas.width, canvas.height); g.restore();
      maps = pair(canvas);
    }
    if (s?.shown) s.fresh = true;
  }
  /** Which part of it lies on which half: the left page is on his left (halves[1]). Beside a single page that has only one half the other one is bare. */
  function deal(p, lies) {
    if (!bare) { bare = pair(blank()); bare[0].offset.x = .5; for (const t of bare) t.repeat.x = .5; }
    const both = lies?.whole ?? true;
    faces.forEach((f, i) => {
      const t = maps && (both || i === (p.side ? 0 : 1)) ? maps[i] : bare[i], fresh = !f.map;
      if (t !== bare[i]) { t.repeat.x = both ? .5 : 1; t.offset.x = both && !i ? .5 : 0; }
      f.map = t; if (fresh) f.needsUpdate = true;
    });
  }

  /** Where the picture is taken from, towards what, how wide (the tangent of half its angle) and from how near on. */
  function film(p, look, half, near) {
    const dx = look.x - p.x, dy = look.y - p.y, dz = look.z - p.z;
    view.aim(p.x, p.y, p.z, atan2(dx, dz), atan2(-dy, hypot(dx, dz)));
    lens.near = near; lens.fov = 2 * atan(half) / RAD; lens.updateProjectionMatrix(); pixel.value = 2 * half / view.height;
  }
  /** The rectangle of the paper as the lens knows it. */
  function paper() {
    const r = s.pages(), p = picture.getBoundingClientRect();
    if (!r?.width || !p.width) return null;
    return { x: (r.left + r.width / 2 - p.left) / p.width * 2 - 1, y: 1 - (r.top + r.height / 2 - p.top) / p.height * 2, w: r.width / p.width, h: r.height / p.height, lay: r.lay, span: r.span === 1 ? 1 : 2, side: r.side ? 1 : 0 };
  }

  /** The moment of the film as it is now: his pose, the book, the lens. */
  function strike() {
    if (s.clean) return looks();
    const back = s.u !== null, c = back ? TOP - REWIND * s.u : s.c, now = moves(back ? Math.max(0, c) : s.t, s.u, c, { seated: s.seated }), root = rig.root, { q } = now;
    /* The motor has turned already (settles). Nobody calls avatar.show during the film, so his body comes after it while he looks round. */
    if (s.swung) root.rotation.y = s.m.yaw - s.swung * (back ? 0 : 1 - smooth(s.t / (.4 + .2 * Math.abs(s.swung))));
    /* He begins as he stood, and ends as he will stand. */
    rig.strike(!back && s.t < .3 ? blend(s.stood, q, smooth(s.t / .3)) : back && s.from && s.u - s.from.u < .3 ? blend(s.from.q, q, smooth((s.u - s.from.u) / .3)) : back && s.u > HOME - .4 ? blend(q, s.stands, smooth((s.u - HOME + .4) / .4)) : q);
    s.q = q;
    const lies = s.paper && laid(s.paper, lens.aspect), g = path(c, now.at[1], now.at[2]);
    book.visible = now.out;
    deal(s.paper, lies);
    hold(rig, kit, now, lies?.tall);
    ground(now, back);

    /* ---------- The lens ---------- */
    const out = g.radius * cos(g.up), k = back ? 1 - smooth((s.u - GOES) / (HOME - GOES)) : smooth(s.t / COMES), side = s.side, b = s.m.body;
    from.set(side * out * sin(g.angle), g.y + g.radius * sin(g.up) + .43 * now.follow, g.z + out * cos(g.angle)); to.set(0, g.y + .43 * now.follow, g.z);
    root.localToWorld(from); root.localToWorld(to);
    /* From the game's own place it goes round him to there, and the same way back. */
    if (k < 1) {
      const a = s.a0 + (s.da + turn(s.a1, atan2(from.x - b.x, from.z - b.z))) * k, r = mix(s.r0, hypot(from.x - b.x, from.z - b.z), k);
      from.set(b.x + r * sin(a), mix(s.eye.y, from.y, k), b.z + r * cos(a)); to.lerpVectors(s.look, to, k);
    }
    /* On a seat his hands go below the rail before him: there the way is checked from his eye and not from his lap. */
    const origin = s.seated ? at.set(b.x, b.y + .96, b.z) : to;
    const reach = from.distanceTo(origin), free = k > 0 ? cast(s.world, origin.x, origin.y, origin.z, (from.x - origin.x) / reach, (from.y - origin.y) / reach, (from.z - origin.z) / reach, reach, .2) : reach;
    const wide = Math.max(TELE, SEEN * TELE * 16 / 9 / lens.aspect); let half = mix(s.half, mix(wide, lies?.half ?? .46, g.zoom), k);
    /* A wall lets it no further back: then it opens as much more, and he is as large as he would have been. */
    if (free < reach) { const nearer = Math.max(NEAREST, free) / reach; if (nearer < 1) { from.lerpVectors(origin, from, nearer); half = Math.max(half, Math.min(WIDEST, half / mix(1, nearer, k * (1 - g.zoom)))); } }
    /* 27/12/2026. A bench puts his boots another .47 m below his hips.
       Frame both ends of the plate against its short side, clear of the
       skip key at bottom right. Give the lens back as it approaches the paper. */
    if (s.seated && g.zoom < .4) {
      const weight = k * (1 - smooth(g.zoom / .4)), board = s.lean;
      to.y -= .22 * weight;
      const aim = across.subVectors(to, from).normalize(), flat = hypot(aim.x, aim.z);
      let need = 1.18 / Math.max(1, from.distanceTo(to) - .55);
      if (board && flat > .01) for (const w of [-.44, .44]) {
        const x = board.x + w * cos(board.yaw) - from.x, y = board.y - from.y, z = board.z - w * sin(board.yaw) - from.z;
        const along = (aim.x * x + aim.z * z) / flat, side = (aim.z * x - aim.x * z) / flat;
        const depth = Math.max(.1, along * flat + aim.y * y);
        need = Math.max(need, Math.abs(side) / (.93 * depth * lens.aspect), (along * aim.y - y * flat) / (.75 * depth));
      }
      half = mix(half, Math.max(half, Math.min(need, WIDEST)), weight);
    }
    film(from, to, half, Math.max(LENS.near, g.near * S));
    /* The middle of the pages is not always the middle of the screen: the lens moves along the paper by as much. */
    if (lies && g.zoom) {
      lens.updateMatrixWorld(true);
      const d = AWAY * S * half * g.zoom; lens.position.addScaledVector(across.setFromMatrixColumn(lens.matrixWorld, 0), -s.paper.x * d * lens.aspect - lies.aside * S * g.zoom).addScaledVector(across.setFromMatrixColumn(lens.matrixWorld, 1), -s.paper.y * d);
    }
    s.gone = g.gone; seen(s.gone < 1);
    avatar.shadow.visible = true; for (const o of dark) o.visible = !s.seated;
  }

  /** And while the pages cover all that: the view, from where his eyes would be with the paper held up before them. Neither he nor the book is in it. */
  function looks() {
    const lies = s.paper && facing(s.paper, lens.aspect, s.rest), b = s.m.body, yaw = s.m.yaw + s.aside, tilt = lies?.tilt ?? .2, half = lies?.half ?? s.rest, away = (lies?.away ?? AWAY) - FACE.z, out = (HELD[2] - away * cos(tilt)) * S;
    from.set(b.x + sin(yaw) * out, b.y + (HELD[1] + away * sin(tilt)) * S, b.z + cos(yaw) * out);
    if (lies) {
      const d = lies.away * S * half, right = -s.paper.x * d * lens.aspect - lies.aside * S, up = -s.paper.y * d;
      from.x += -cos(yaw) * right + sin(yaw) * sin(tilt) * up; from.y += cos(tilt) * up; from.z += sin(yaw) * right + cos(yaw) * sin(tilt) * up;
    }
    /* 27/12/2026. A page at the side shifts the eye almost half a metre, towards the wall behind Lena's bench: no further than to it. */
    at.set(b.x, b.y + .96, b.z); const far = across.subVectors(from, at).length();
    if (far > .01) { const clear = cast(s.world, at.x, at.y, at.z, across.x / far, across.y / far, across.z / far, far, .075); if (clear < far) from.addScaledVector(across, clear / far - 1); }
    view.aim(from.x, from.y, from.z, yaw, tilt); lens.near = LENS.near; lens.fov = 2 * atan(half) / RAD; lens.updateProjectionMatrix(); pixel.value = 2 * half / view.height;
    /* he turns his head while he reads (s.turn: yaw and pitch, from whoever holds the picture), and the lens turns where it stands */
    lens.rotation.y += s.turn.yaw; lens.rotation.x -= s.turn.pitch;
    /* while he holds the world the book is aside, and he lifts his eyes: the horizon comes to UPF of the height, wherever it lay for reading, and goes back when he lets go */
    if (lies && s.lift.k) lens.rotation.x += (lies.tilt - atan((1 - 2 * UPF) * lies.half)) * smooth(s.lift.k);
    if (s.seated && s.lift.k && s.neighbours?.size) beside();
    seen(false); book.visible = avatar.shadow.visible = false; for (const o of [...dust, ...dark]) o.visible = false;
  }

  /* 27/12/2026. At a metre a turn of the head showed only a shoulder and half a face. As the page
     moves aside lean back a little to fit the neighbour from his cap to his feet. Respect walls behind the seat. */
  function beside() {
    const b = s.m.body, a = s.m.yaw + s.aside + s.turn.yaw, dx = sin(a), dz = cos(a);
    let k = 0;
    for (const v of s.neighbours.values()) {
      if (v.next || v.s?.doing !== 'seat' || Math.abs(v.s.y - b.y) > .3) continue;
      const x = v.s.x - b.x, z = v.s.z - b.z, d = hypot(x, z);
      if (d > .6 && d < 1.4) k = Math.max(k, smooth(((dx * x + dz * z) / d - .52) / .45));
    }
    if (!k) return;
    k *= smooth(s.lift.k);
    const yaw = s.m.yaw, x = b.x + .18 * sin(yaw), y = b.y + .87, z = b.z + .18 * cos(yaw);
    const back = cast(s.world, x, y, z, -dx, 0, -dz, .55, .14);
    lens.position.lerp(at.set(x - dx * back, y, z - dz * back), k);
    lens.rotation.x -= .17 * k;
    const half = mix(tan(lens.fov * RAD / 2), Math.max(.81, .46 / lens.aspect), k);
    lens.fov = 2 * atan(half) / RAD; lens.updateProjectionMatrix(); pixel.value = 2 * half / view.height;
  }

  /** The dark under him, and what flies up when he sits down. */
  function ground(now, back) {
    const { q, sit } = now, own = avatar.shadow, k = back ? 1 - smooth((s.u - GOES) / (HOME - GOES)) : smooth(s.t / COMES);
    own.position.copy(rig.root.localToWorld(at.set(.22 * k * .5, 0, now.shift - .12 * k))); own.position.y = s.ground + .015; own.scale.set(1 + .3 * k, 1, 1 + .08 * k); own.rotation.y = s.m.yaw; own.visible = true;
    dark[0].position.set(0, .012, now.shift); dark[0].scale.set(1.4, 1, 1); dark[0].material.opacity = s.seated ? 0 : .6 * sit;
    if (s.seated) { for (const m of dark) m.material.opacity = 0; for (const p of dust) p.visible = false; own.position.copy(rig.root.position); own.position.y = s.ground + .015; own.scale.set(1, 1, 1); return; }
    for (let i = 0; i < 2; i++) { const f = rig.root.worldToLocal(j[i ? 'ankleR' : 'ankleL'].getWorldPosition(at)), m = dark[i + 1]; m.position.set(f.x, .014, f.z + .06); m.scale.set(.49, 1, .66); m.material.opacity = Math.max(0, .66 - 1.6 * (q.feet[i].y - .14)) * k; }
    dust.forEach((p, i) => { const a = i * 2.4, u = back ? 1 : clamp((now.t - 3.19) / (.38 + .04 * (i % 4))); p.visible = u > 0 && u < 1; p.position.set((.31 + .68 * u) * cos(a), .04 + .15 * sin(u * pi), now.shift + (.27 + .5 * u) * sin(a)); p.scale.setScalar(.095 * sin(u * pi)); });
  }

  /* 27/12/2026. On the bench a picture still being painted cost the next page a frame (tools/fps.mjs --reads).
     Where the processor paints, write the depth of the paper first, a little inside its round corners. Leave the whole
     picture while he draws the book aside and until it has slid back. */
  let cover;
  function covered(scene) {
    if (!cover) {
      cover = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        colorWrite: false,
        vertexShader: 'void main() { gl_Position = vec4((modelMatrix * vec4(position, 1.)).xy, -1., 1.); }',
        fragmentShader: 'void main() { gl_FragColor = vec4(0.); }'
      }));
      cover.frustumCulled = false; cover.renderOrder = -Infinity;
    }
    const p = s.paper;
    cover.position.set(p.x, p.y, 0); cover.scale.set(p.w - 8 / view.width, p.h - 8 / view.height, 1);
    scene.add(cover);
    try { view.draw(scene); } finally { cover.removeFromParent(); }
  }

  /** What is on the screen stays over the next picture and melts into it, so that two pictures that have nothing to do with each other do not jump. hole: there it is gone at once, in the pixels of CSS. */
  function melt(hole) {
    const now = view.renderer.domElement; if (!now?.after || s.cut) return;
    const r = now.getBoundingClientRect(), c = document.createElement('canvas'), g = c.getContext('2d'), u = now.width / r.width, v = now.height / r.height;
    c.width = now.width; c.height = now.height; g.drawImage(now, 0, 0);
    if (hole) g.clearRect((hole.left - r.left) * u, (hole.top - r.top) * v, hole.width * u, hole.height * v);
    c.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;pointer-events:none;image-rendering:pixelated;transition:opacity ${MELTS}ms ease-in-out`;
    now.after(c); requestAnimationFrame(() => requestAnimationFrame(() => { c.style.opacity = 0; })); setTimeout(() => c.remove(), MELTS + 120);
  }
  function shot(scene) {
    close.value = s?.gone && rig.body.layers.mask ? .5 + 7 * s.gone : .001;
    try { return view.draw(scene); } finally { close.value = .001; }
  }
  function draw(scene) {
    if (s) s.scene = scene;
    /* the pages have covered the paper: the last picture of the film goes, and the view comes */
    if (s?.melts) { s.melts = false; shot(scene); melt(); s.clean = true; strike(); }
    if (soft.on && s?.clean && !s.lift.k && !s.lift.goal && performance.now() >= s.lift.back) return covered(scene);
    return shot(scene);
  }

  /** Everything is his own again: the pose that his motor wants, the lens of the game. */
  function end() {
    const { done, was, eye } = s;
    removeEventListener('resize', again);
    for (const w of [j.wingL, j.wingR]) w.scale.set(1, 1, 1);
    for (const o of [book, ...dust, ...dark]) o.removeFromParent();
    seen(true); rig.root.visible = was; avatar.shadow.visible = true; avatar.shadow.rotation.y = 0; avatar.again();
    lens.near = LENS.near; view.fit(); view.aim(eye.x, eye.y, eye.z, eye.yaw, eye.pitch);
    s = null;
    for (const f of done) f();
  }
  /* view.fit has restored the game lens. Take its new width, also when a phone is turned on its side. */
  const again = () => { if (s) { s.rest = tan(lens.fov * RAD / 2); s.resize = s.fresh = true; } };

  return {
    get on() { return !!s; }, get side() { return s?.side; }, get going() { return !!s && !s.shown; }, get reads() { return !!s && s.u === null; }, paint, draw,
    begin({ world, m, eye: e, pages, show, cut = false, seated = false, aside = 0, neighbours, lean = false }) {
      if (s || !seated && !level(world, m, !!avatar.carrying)) return false;
      const b = m.body, root = rig.root, r0 = hypot(e.x - b.x, e.z - b.z), a0 = atan2(e.x - b.x, e.z - b.z), half = tan(lens.fov * RAD / 2), out = cos(e.pitch), stood = avatar.pose, ground = b.y;
      /* He stands still, also in the eyes of the game: it goes on from here. */
      if (!seated) { put(m, b.x, b.z, m.yaw, b.y); m.act = 'idle'; m.time = m.pose = 0; }
      const stands = figure(m);
      /* What it looked at: the point of its line that is as far away as he is. */
      const look = V(e.x + sin(e.yaw) * out * r0, e.y - sin(e.pitch) * r0, e.z + cos(e.yaw) * out * r0);
      /* Before him on his left, as in the film, if nothing stands there. Else on his right, if there is more room. Here a tree counts too: the camera of the game goes through it, but it
         would stand before him for as long as he takes the book out. */
      const high = b.y + 1.15 * S, all = { ground: world.ground, solids: world.solids.map(o => o.cam === false && o.y1 > high - .5 ? { ...o, cam: true } : o) };
      const room = side => [.81, .81, .7, .95, 1.4].reduce((n, a) => n + cast(all, b.x, high, b.z, sin(m.yaw + side * a) * .985, .17, cos(m.yaw + side * a) * .985, 6.1 * S, .05), 0) / 5;
      const side = room(1) > 5.4 * S || room(1) >= room(-1) - .2 ? 1 : -1, a1 = m.yaw + side * .81;
      s = { world, lean, neighbours, m, pages, show, eye: Object.assign(V(e.x, e.y, e.z), { yaw: e.yaw, pitch: e.pitch }), look, half, a0, r0, a1, da: turn(a0, a1), side, ground, stood, stands, seated, aside, swung: seated ? 0 : turn(root.rotation.y, m.yaw), rest: half, turn: { yaw: 0, pitch: 0 }, home: null, lift: { goal: 0, k: 0, back: 0 },
        t: 0, c: 0, u: null, from: null, gone: 0, shown: false, melts: false, clean: false, fresh: false, resize: false, jump: cut, cut, paper: null, rests: 0, scene: null, was: root.visible, done: [] };
      paint(null);
      root.visible = true; root.add(book, ...dust, ...dark); book.visible = false; for (const p of dust) p.visible = false;
      addEventListener('resize', again);
      return true;
    },
    /* 27/12/2026. Carry both ends of the film with the floor, including the place
       the game camera will return to. The pages themselves stay put on screen. */
    carry(p) {
      if (!s) return;
      const b = s.m.body, a = p.yaw - s.m.yaw;
      for (const v of [s.eye, s.look, rig.root.position]) {
        const x = v.x - b.x, z = v.z - b.z;
        v.x = p.x + x * cos(a) + z * sin(a); v.z = p.z + z * cos(a) - x * sin(a); v.y += p.y - b.y;
      }
      s.ground = p.y; s.a0 += a; s.a1 += a; s.eye.yaw += a; rig.root.rotation.y += a;
      s.fresh = true;
    },
    step(dt) {
      if (!s) return false;
      const go = dt * PACE;
      if (s.u !== null) {
        s.u = s.jump || s.cut ? HOME : s.u + go;
        /* 27/12/2026. Take the plate back before the film ends. An idle motor may wait indefinitely to strike another pose. */
        if (!s.lean && s.u >= HOME - .46 && (avatar.laid || avatar.carrying)) {
          if (avatar.laid) { avatar.laid.visible = true; avatar.lift(); avatar.again(); }
          avatar.show(s.m, s.u >= HOME ? .31 : dt); s.stands = avatar.pose;
        }
        if (s.u >= HOME) { end(); return true; }
      } else if (s.shown) {
        if (s.melts) { s.melts = false; s.clean = s.fresh = true; }   /* nobody drew that picture: a tab that is not looked at */
        if (s.rests > 0 && (s.rests -= dt) <= 0) return s.melts = true;   /* the pages have covered it. draw() goes over to the view */
        if (s.lift.k !== s.lift.goal) { const l = s.lift; l.k = l.goal > l.k ? Math.min(l.goal, l.k + dt / .22) : Math.max(l.goal, l.k - dt / .22); s.fresh = true; }
        if (s.home) { const h = s.home, k = smooth((h.t += dt) / .25); s.turn.yaw = h.yaw * (1 - k); s.turn.pitch = h.pitch * (1 - k); s.fresh = true; if (k >= 1) { s.home = null; h.done(); } }
        if (!s.fresh) return false;
        s.fresh = false; if (s.resize && !s.lift.k && !s.lift.goal) { s.paper = paper() ?? s.paper; s.resize = false; }   /* not while the book is aside: the lens stays where it is */
      } else {
        const there = !!(s.paper = paper() ?? s.paper);
        if (s.cut && !there) return false;   /* no picture of the way there */
        if (s.jump && there) s.t = s.c = TOP;
        else { s.t += go; s.c = Math.min(TOP, there || s.c + go < WAITS ? s.c + go : s.c); }
        if (s.c >= TOP) { strike(); s.shown = true; s.rests = FADE; s.show(); return true; }
      }
      strike();
      return true;
    },
    skip() { if (s && !s.shown) s.jump = true; },
    /** he turns his head so far from where he looks while he reads. */
    look(yaw, pitch) { if (!s || s.home) return; const by = s.seated ? s.aside : 0; s.turn.yaw = clamp(yaw, -1.75 - by, 1.75 - by); s.turn.pitch = clamp(pitch, -.5, .35); s.fresh = true; }, get turn() { return s?.turn ?? null; }, get shown() { return !!s?.shown; }, get clean() { return !!s?.clean; },
    /** he holds the world (the book steps aside), or has let go. */
    raise(on) { if (s) { s.lift.goal = on ? 1 : 0; if (!on) s.lift.back = performance.now() + 220; s.fresh = true; } },
    /** Bring his head back before the pages go. */
    centre() { return new Promise(done => { if (!s?.shown || s.home || !(s.turn.yaw || s.turn.pitch || s.lift.k)) return done(); s.home = { yaw: s.turn.yaw, pitch: s.turn.pitch, t: 0, done }; }); },
    up(canvas = null) {
      if (!s) return Promise.resolve();
      const p = new Promise(f => s.done.push(f));
      if (s.u !== null) return p;
      if (canvas) paint(canvas);
      const viewed = s.clean, rect = s.pages(), { scene } = s;
      s.paper = paper() ?? s.paper; s.jump = s.melts = false;
      /* The pages go in this very moment. So the last picture of the film is drawn now, with the paper where theirs was, and only round it the view melts away. */
      if (viewed && scene) { shot(scene); melt(rect); }
      s.clean = false;
      /* Called back before he was there: from where the camera is now, and out of the pose he is in. */
      if (s.shown) s.u = 0; else { s.u = s.t < 2.84 ? 3 : (TOP - s.c) / REWIND; s.from = { u: s.u, q: s.q ?? s.stood }; }
      s.shown = false;
      if (viewed && scene) { strike(); shot(scene); }
      return p;
    }
  };
}
