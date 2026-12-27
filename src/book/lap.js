/* He takes the book out and reads it, where he stands or sits: he reaches into his bag, takes out the red book with the gold and opens it, and the lens goes straight to its pages from where the game had
   it. On the way back the lens returns to that place while he shuts the book and puts it into his bag.
   27/12/2026, the user: «honestly, just having the animation of it taking the book out and the camera moving infront of the book after would be enough, no need for more in between animations». Before that the
   lens went round him by more than 200 degrees and he sat down, and it made him dizzy. So the lens does not turn at all where he stands: he turns to where it looks, and that view is the one behind the pages.
     - on a seat he cannot turn. There he holds the book towards where the lens looks, as far as that goes, and only where it looks him in the face it goes round him, slowly, while he takes the book out
     - he goes away in little squares as the lens comes near, and only his wings are left at the corners of the book
     - at the end the paper lies on the pages of the screen to the pixel (test/lap.test.js). The horizon lies in the part of the screen that they leave free
     - while the pages are still on their way he goes on reading, and the camera waits
   While he reads he can look round (look), lift his eyes (raise) and come back (centre).
   moves(), tome() and hold() are the film approved on 26/12/2026, with sitting down on the ground. That one is what the others see (src/online/reader.js).

   The pages are no business of this file. Whoever shows them (src/book/ingame.js) gives two things:
     pages() → { left, top, width, height, span, side, lay } | null
                the rectangle of the paper on the screen, in the pixels of CSS: of both pages together (span 2), or of the one in sight (span 1, side 0: a left one, 1: a right one)
     show()     the moment to appear: the paper of the book lies exactly there now. After FADE it is taken away behind them, and what stays is the ground he sits on
   and a picture of them, paint(canvas), which is then on the paper. Until it comes, or where the browser cannot make one, the paper is blank.

     readingPitch(camera)          the same horizon on a ride, with the walking lens
     turned(m, yaw, seated)        how far he turns, in radians, so that the pages open where the lens looks (yaw). Seated: how far he turns the book
     stands(m)                     are his feet and his wings free for it?
     readingPace(soft)            how often the world behind the pages is drawn, by what each picture costs
     createLap({ view, picture, avatar }) → lap
     lap.begin({ world, m, eye, pages, show, cut, seated, aside }) → true if he takes it out. false: he cannot (in the air, in the middle of a move), and nothing has changed: he reads as he is.
                world, m: the place and the motor of the moment, and he stands still from now on. eye: where the camera is ({ x, y, z, yaw, pitch }), and where it will be again.
                cut: no way there, only the last picture (less motion wished for)
     lap.carry({ x, y, z, yaw })   move the shot with the tray or platform before placing his feet
     lap.step(dt) → true if there is a new picture to draw, with lap.draw(scene). Whoever holds the game still calls it for every frame instead of the step of the game
     lap.paint(canvas)      lap.skip()    to the end of the film at once, there or back
     lap.up(canvas) → Promise    the way back: he is on his feet where he stood, with the camera where it was. Kept when he is there
     lap.on        is he at it?        lap.going     does he move: on the way there or back?
     moves(t, u, c), laid(p, aspect, lens), TIMES, OWN    what the film works out for a moment, without a page and without a place. level(world, m): can he sit there? For whoever sees him from outside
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
import { blend, figure } from '../player/moves.js';

const { sin, cos, tan, atan, atan2, hypot, PI: pi } = Math, RAD = pi / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = x => (x = clamp(x), x * x * (3 - 2 * x)), mix = (a, b, k) => a + (b - a) * k;
const turn = (a, b) => atan2(sin(b - a), cos(b - a));

/* The clock of the film that the others see. There it runs from 0 to TOP. Back it runs from 0 to END, and the camera of that film went the same way as it came, REWIND times as fast. */
const PACE = 1.25, TOP = 5.25, END = 100 / 24, REWIND = 1.6, HOME = 4.5;
export const TIMES = { top: TOP, end: END, rewind: REWIND, pace: PACE, home: HOME };
/* His own, on the same clock but quicker. LEAVES: the lens sets out as the book comes before him. OPENS: it is there, and so are the pages. Until WAITS it goes without knowing where they are.
   Back: it is where it was after LANDS, and he has put the book away at SHUT. In the film he gets up between SKIP and SKIP + GAP, and here nothing happens then. */
const QUICK = 1.35, BACK = 1.9, LEAVES = 1.8, WAITS = 1.95, OPENS = 3.2, LANDS = 1.5, SKIP = 1.6, GAP = .86, SHUT = HOME - GAP;
export const OWN = { pace: QUICK, back: BACK, leaves: LEAVES, opens: OPENS, lands: LANDS, shut: SHUT };
const FADE = .4;                  /* seconds after which the pages have covered the paper (.32 in held.css) */

/* ---------- The book: the boxes of camera.js in its colours, as one piece for everything that moves together ---------- */
const DARK = 0, RED = 1, GOLD = 2, BLOCK = 3, PAGE = 4, EDGE = 5, BAND = 6, LEAF = 7, FAINT = 8, DUST = 9;
const PAINT = ['#501d27', '#ab2331', '#ffcc61', '#f8dc9c', '#ffefc6', '#e1ad6b', '#208282', '#ffedbf', '#ac8669', '#ffdb9c'];
const FACE = { w: .55, h: .704, z: -.051 };   /* the paper of one page: its size, and how far it is before the fold */
const AWAY = .91 + FACE.z;                    /* from the lens to the paper, as long as the pages have not said where they are */
const UPF = .45;                              /* where the horizon lies, from the top, while he looks up */
const FLAT = .05;                             /* how thick the book still is when its paper lies on the pages */
const REST = [0, .54, .64];                   /* where the book lay at the end of the film that was approved, on his lap */
const HELD = [0, 1.2, .62];                  /* where he holds it up to read */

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
  return { book, halves, faces, spine, ribbon, leaf, tone: paint.color };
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
export function hold(rig, { book, halves, faces, spine, ribbon, leaf, tone }, now, tall = 1, bare = -1) {
  const root = rig.root, { front, open, flipLift, pov } = now;
  book.position.fromArray(now.at); book.rotation.set(...now.turned); book.scale.set(now.size, now.size * mix(1, tall, pov), now.size);
  halves[0].rotation.y = -now.fold; halves[1].rotation.y = now.fold;
  /* where one page is read beside the world, the half without it is folded back behind the other, as one holds a paperback in one hand (bare: that half, or −1) */
  /* it swings right round behind the other (pi, between pov .2 and .7), and then the whole book is pressed flat (FLAT of its thickness, between pov .55 and 1) about the plane of its paper: the lens stands beside a page
     that is at the side of the picture, and whatever has depth would show its flank there, the back and the half behind as a dark strip with gold bars. Nothing is switched off: it is behind the page when the pages come */
  const swing = bare < 0 ? 0 : smooth((pov - .2) / .5), f = mix(1, FLAT, smooth((pov - .55) / .45));
  for (let i = 0; i < 2; i++) { const k = i === bare ? swing : 0; halves[i].rotation.y += (i ? -1 : 1) * pi * k; halves[i].scale.z = f; halves[i].position.z = FACE.z * (1 - f) + k * (.2 * f + .004); }
  spine.scale.set(1 - .08 * swing, 1, f); spine.position.set(bare < 0 ? 0 : (bare ? -1 : 1) * .018 * swing, 0, FACE.z * (1 - f));
  ribbon.scale.set(1 - swing, 1 - swing, f); ribbon.position.set(.065 * (1 - swing), -.354, .02 * f + FACE.z * (1 - f));
  leaf.visible = !now.back && now.read > 0 && now.flip > 0 && now.flip < 1 && swing <= .01; leaf.rotation.y = now.fold + (pi - 2 * now.fold) * now.flip;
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

/* Where the horizon lies, from the top of the screen: over the pages of a phone held upright, where the world is a band, and beside them everywhere else. */
export const horizon = (lay, top) => lay === 'band' ? top * .62 : lay === 'low' ? .48 : .36;
/** The lens and the book of the last picture, for this rectangle on this screen. p: { x, y: its middle, from −1 to 1, w, h: how much of the screen it takes, span, side, lay }, aspect: of the screen,
    lens: of the game, as the tangent of half its angle. It stays as wide as it is: only the distance changes.
    → half: how wide the lens is, tall: how much the book is drawn out in its height, aside: how far beside the fold the lens looks, away: the distance to the paper, tilt: how far it looks down */
export function laid(p, aspect, lens) {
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
export const stands = m => m.body.grounded && !m.doing && !m.flight && !m.frozen && ['idle', 'walk', 'run', 'land'].includes(m.act);

/* 27/12/2026. «the camera movement makes me dizzy». What he sees when he takes the book out is what he sees behind it. On his feet he turns to it, however far. On a seat he turns the book, as far as FAR. If the lens
   looks him in the face (from FACES on) no turn of the book is enough, and he reads straight ahead. */
const FAR = 1.25, FACES = 2;
export const turned = (m, yaw, seated) => { const by = turn(m.yaw, yaw); return !seated ? by : Math.abs(by) > FACES ? 0 : clamp(by, -FAR, FAR); };

/* A ride has no film. Set the horizon in the same window as at the end of it. The walking camera on a tall phone can be wider than the film's 70 degrees. SKY: how much of an upright phone the world keeps above the pages
   (held.css, chat.css and bookcard.css have the same number, test/lap.test.js). */
export const SKY = .17;
export function readingPitch(camera) {
  const w = globalThis.innerWidth || 1280, h = globalThis.innerHeight || 720, lay = h < 550 ? 'low' : w < 980 ? 'band' : 'two';
  return atan((1 - 2 * horizon(lay, SKY + 18 / h)) * tan(camera.fov * RAD / 2));
}

/* The lens of the game goes through a bench back or a shutter that juts out. This one cannot. */
const furniture = world => ({ ground: world.ground, solids: world.solids.map(o => o.bench || o.tag === 'post' ? { ...o, cam: true } : o) });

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
  const rig = avatar.model, j = rig.joints, lens = view.camera, kit = tome(), { book, faces } = kit;
  const at = V(), across = V();
  /* close: how far he has gone already, 0 to 1, as a distance from the lens (fades of batch.js): his coat and his line. While only his wings are drawn they are there. */
  const close = { value: .001 }, GOES = [.3, .62]; for (const m of [rig.body, rig.line]) fades(m, 1, 2, close);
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

  /** The rectangle of the paper as the lens knows it. */
  function paper() {
    const r = s.pages(), p = picture.getBoundingClientRect();
    if (!r?.width || !p.width) return null;
    return { x: (r.left + r.width / 2 - p.left) / p.width * 2 - 1, y: 1 - (r.top + r.height / 2 - p.top) / p.height * 2, w: r.width / p.width, h: r.height / p.height, lay: r.lay, span: r.span === 1 ? 1 : 2, side: r.side ? 1 : 0 };
  }

  /** The moment as it is now: his pose, the book, the lens. */
  const last = V(), eye = V(), own = { yaw: 0, pitch: 0 };
  function strike() {
    const back = s.u !== null, lies = s.paper && laid(s.paper, lens.aspect, s.rest), root = rig.root, b = s.m.body;
    /* k: how far the lens is, from the game (0) to the pages (1) */
    const k = back ? s.k0 * (1 - smooth(s.u / LANDS)) : smooth((s.c - LEAVES) / (OPENS - LEAVES)), tilt = lies?.tilt ?? .2;
    const held = [0, HELD[1], s.held], now = moves(back ? Math.max(0, TOP - REWIND * s.u) : s.t, back ? s.u < SKIP ? s.u : s.u + GAP : null, s.c, { seated: s.seated, standing: !s.seated, end: held, tilt, aside: s.aside, there: k }), { q } = now;
    /* The motor already faces the view. Nobody calls avatar.show during the film, so turn his body too, while he reaches for the bag. */
    if (s.swung) root.rotation.y = s.m.yaw - s.swung * (back ? 0 : 1 - smooth(s.t / (.35 + .12 * Math.abs(s.swung))));
    /* He begins as he stood, and ends as he will stand. */
    rig.strike(!back && s.t < .3 ? blend(s.stood, q, smooth(s.t / .3)) : back && s.from && s.u - s.from.u < .3 ? blend(s.from.q, q, smooth((s.u - s.from.u) / .3)) : back && s.u > SHUT - .4 ? blend(q, s.stands, smooth((s.u - SHUT + .4) / .4)) : q);
    s.q = q;
    book.visible = now.out && !s.clean;
    deal(s.paper, lies);
    hold(rig, kit, now, lies?.tall, lies && !lies.whole ? (s.paper.side ? 1 : 0) : -1);
    ground();

    /* ---------- The lens ---------- */
    /* Where it is at the end: before the paper as it lies then, whatever he does meanwhile. Seen from where his feet are and the way he will look, not from his body, which may still be turning. */
    const yaw = s.m.yaw + s.aside, away = (lies?.away ?? AWAY) - FACE.z, out = (held[2] - away * cos(tilt)) * S, half = lies?.half ?? s.rest;
    last.set(b.x + sin(yaw) * out, b.y + (held[1] + away * sin(tilt)) * S, b.z + cos(yaw) * out);
    /* The middle of the pages is not always the middle of the screen: the lens is beside it by as much. right: the right of the picture. up: its top */
    if (lies) {
      const d = lies.away * S * half, right = -s.paper.x * d * lens.aspect - lies.aside * S, up = -s.paper.y * d;
      last.x += -cos(yaw) * right + sin(yaw) * sin(tilt) * up; last.y += cos(tilt) * up; last.z += sin(yaw) * right + cos(yaw) * sin(tilt) * up;
      /* 27/12/2026. A right leaf shifts the eye almost half a metre towards the wall behind Lena's bench. Bring it back to his head by as much as is missing, and the paper by exactly the same: the letters do not jump. */
      at.set(b.x, b.y + .96, b.z);
      const far = across.subVectors(last, at).length(), clear = far > .01 ? cast(s.world, at.x, at.y, at.z, across.x / far, across.y / far, across.z / far, far, .075) : far;
      if (clear < far) { across.multiplyScalar(clear / far - 1); last.add(across); book.position.add(root.worldToLocal(across.multiplyScalar(k).add(root.position))); }
    }
    /* Straight there. Only on a seat, where the lens may look at him from the side or from before him, it goes round him, all the time while he takes the book out. */
    const w = s.round ? back ? k : s.t >= OPENS ? 1 : smooth((s.t - .15) / (OPENS - .15)) : k;
    if (s.round) {
      const a0 = atan2(s.eye.x - b.x, s.eye.z - b.z), a = a0 + s.round * w, r = mix(hypot(s.eye.x - b.x, s.eye.z - b.z), hypot(last.x - b.x, last.z - b.z), k);
      eye.set(b.x + r * sin(a), mix(s.eye.y, last.y, k), b.z + r * cos(a)).lerp(last, smooth((k - .75) / .25));
    } else eye.lerpVectors(s.eye, last, k);
    own.yaw = s.eye.yaw + (s.round || turn(s.eye.yaw, yaw)) * w; own.pitch = mix(s.eye.pitch, tilt, k);
    const open = mix(s.half, half, k);
    view.aim(eye.x, eye.y, eye.z, own.yaw, own.pitch);
    /* The paper on a phone can be only .32 away. Leave room for it. */
    lens.near = s.clean || k < .9 ? LENS.near : Math.max(LENS.near, Math.min(.2, (lies?.away ?? AWAY) - .32) * S);
    lens.fov = 2 * atan(open) / RAD; lens.updateProjectionMatrix(); pixel.value = 2 * open / view.height;
    s.folded = lies && !lies.whole ? (s.paper.side ? 1 : 0) : -1;
    s.swing = smooth((now.pov - .2) / .5);
    /* he goes away in little squares while the lens comes, from GOES[0] of its way to GOES[1], and then only his wings are there */
    s.gone = smooth((k - GOES[0]) / (GOES[1] - GOES[0]));
    seen(!s.clean && s.gone < 1);
    /* he turns his head while he reads (s.turn: yaw and pitch, from whoever holds the picture), and the lens turns where it stands */
    if (s.shown) { lens.rotation.y += s.turn.yaw; lens.rotation.x -= s.turn.pitch; }
    /* while he holds the world the book is aside, and he lifts his eyes: the horizon comes to UPF of the height, wherever it lay for reading, and goes back when he lets go */
    if (s.shown && lies && s.lift.k) lens.rotation.x += (lies.tilt - atan((1 - 2 * UPF) * lies.half)) * smooth(s.lift.k);
    if (s.shown && s.seated && s.lift.k && s.neighbours?.size) beside();
    avatar.shadow.visible = !s.clean && s.gone < .5;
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

  /** The dark under him lies where he stands. */
  function ground() {
    const o = avatar.shadow; o.position.copy(rig.root.position); o.position.y = s.ground + .015; o.scale.set(1, 1, 1); o.rotation.y = s.m.yaw;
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

  /* 27/12/2026. «his wings hold it». From inside his head one still sees his hands.
     Each triangle of the rig belongs to one bone. Share its vertices and skeleton, keeping
     just the two wings in the index. This costs one draw of the world even during the turn. */
  let hands;
  const wrist = V(), edge = V(), reach = V(0, -.98, -.27), point = reach.clone().normalize();
  const arms = [j.wingL, j.wingR].map(w => ({ w, pos: V(), q: w.quaternion.clone(), size: V() }));
  function grip({ w, pos, q, size }, i) {
    pos.copy(w.position); q.copy(w.quaternion); size.copy(w.scale);
    /* In his own view the wings come from below the picture. Keep the two tips on the
       paper, sliding one to the spine as its leaf folds behind the other. */
    const side = i ? -1 : 1, fold = 1 - i === s.folded ? s.swing : 0;
    kit.halves[1 - i].localToWorld(edge.set(side * mix(.49, .014, fold), -.307, -.075));
    if (fold) edge.lerp(book.localToWorld(at.set(side * .012, -.307, -.075)), fold);
    wrist.copy(edge); lens.worldToLocal(wrist);
    const depth = Math.max(.19, -.74 * wrist.z);
    wrist.set(wrist.x * .74 - side * .17, -depth * tan(lens.fov * RAD / 2) - .16, -depth);
    w.position.copy(w.parent.worldToLocal(lens.localToWorld(wrist)));
    w.parent.worldToLocal(edge).sub(w.position);
    w.scale.setScalar(edge.length() / reach.length());
    w.quaternion.setFromUnitVectors(point, edge.normalize());
    w.updateMatrixWorld(true);
  }
  function wings(mesh) {
    const g = new THREE.BufferGeometry(), { attributes, index } = mesh.geometry;
    g.attributes = attributes;
    g.setIndex(Array.from(index.array).filter(i => {
      const bone = mesh.skeleton.bones[attributes.skinIndex.getX(i)];
      return bone === j.wingL || bone === j.wingR;
    }));
    const o = mesh.clone(false); o.geometry = g;
    return o;
  }
  function draw(scene) {
    close.value = .001;
    if (soft.on && s?.clean && !s.lift.k && !s.lift.goal && performance.now() >= s.lift.back) return covered(scene);
    if (!s || s.clean) return view.draw(scene);
    if (rig.body.layers.mask) { close.value = s.gone ? .5 + 7 * s.gone : .001; try { return view.draw(scene); } finally { close.value = .001; } }
    hands ??= [wings(rig.body), wings(rig.line)];
    arms.forEach(grip);
    for (const o of hands) { o.layers.enable(0); rig.root.add(o); }
    try { return view.draw(scene); } finally {
      for (const o of hands) o.removeFromParent();
      for (const { w, pos, q, size } of arms) { w.position.copy(pos); w.quaternion.copy(q); w.scale.copy(size); w.updateMatrixWorld(true); }
    }
  }

  /** Everything is his own again: the pose that his motor wants, the lens of the game. */
  function end() {
    const { done, was, eye } = s;
    removeEventListener('resize', again);
    for (const w of [j.wingL, j.wingR]) w.scale.set(1, 1, 1);
    book.removeFromParent();
    seen(true); rig.root.visible = was; avatar.shadow.rotation.y = 0; avatar.again();
    lens.near = LENS.near; view.fit(); view.aim(eye.x, eye.y, eye.z, eye.yaw, eye.pitch);
    s = null;
    for (const f of done) f();
  }
  /* view.fit has restored the game lens. Take its new width, also when a phone is turned on its side. */
  const again = () => { if (s) { s.rest = tan(lens.fov * RAD / 2); s.resize = s.fresh = true; } };

  return {
    get on() { return !!s; }, get side() { return s?.side; }, get going() { return !!s && !s.shown; }, get reads() { return !!s && s.u === null; }, paint, draw,
    begin({ world, m, eye: e, pages, show, cut = false, seated = false, aside = 0, neighbours, lean = false }) {
      if (s || !seated && (!stands(m) || avatar.carrying)) return false;
      const b = m.body, root = rig.root, half = tan(lens.fov * RAD / 2), stood = avatar.pose, ground = b.y;
      /* He stands still, also in the eyes of the game: it goes on from here. */
      if (!seated) { put(m, b.x, b.z, m.yaw, b.y); m.act = 'idle'; m.time = m.pose = 0; }
      const yaw = m.yaw + aside, by = turn(e.yaw, yaw), all = furniture(world);
      /* Right before a wall he holds it nearer to his face, or it would be in the wall. */
      const held = clamp(cast(all, b.x, b.y + HELD[1] * S, b.z, sin(yaw), 0, cos(yaw), 1.5, .05) / S - .16, .3, HELD[2]);
      s = { world: all, lean, neighbours, m, pages, show, eye: Object.assign(V(e.x, e.y, e.z), { yaw: e.yaw, pitch: e.pitch }), half, held, side: 1, ground, stood, stands: figure(m), seated, aside, round: seated && Math.abs(by) > .35 ? by : 0, rest: half, turn: { yaw: 0, pitch: 0 }, home: null, lift: { goal: 0, k: 0, back: 0 }, swung: seated ? 0 : turn(root.rotation.y, m.yaw), t: 0, c: 0, k0: 1, u: null, from: null, gone: 0, shown: false, clean: false, fresh: false, resize: false, jump: cut, cut, paper: null, rests: 0, was: root.visible, done: [] };
      paint(null);
      root.visible = true; root.add(book); book.visible = false;
      addEventListener('resize', again);
      return true;
    },
    /* 27/12/2026. Carry both ends of the film with the floor, including the place
       the game camera will return to. The pages themselves stay put on screen. */
    carry(p) {
      if (!s) return;
      const b = s.m.body, a = p.yaw - s.m.yaw;
      for (const v of [s.eye, rig.root.position]) {
        const x = v.x - b.x, z = v.z - b.z;
        v.x = p.x + x * cos(a) + z * sin(a); v.z = p.z + z * cos(a) - x * sin(a); v.y += p.y - b.y;
      }
      s.ground = p.y; s.eye.yaw += a; rig.root.rotation.y += a;
      s.fresh = true;
    },
    step(dt) {
      if (!s) return false;
      const go = dt * (s.u === null ? QUICK : BACK);
      if (s.u !== null) {
        s.u = s.jump || s.cut ? SHUT : s.u + go;
        /* 27/12/2026. Take the plate back before the film ends. An idle motor may wait indefinitely to strike another pose. */
        if (!s.lean && s.u >= SHUT - .46 && (avatar.laid || avatar.carrying)) {
          if (avatar.laid) { avatar.laid.visible = true; avatar.lift(); avatar.again(); }
          avatar.show(s.m, s.u >= SHUT ? .31 : dt); s.stands = avatar.pose;
        }
        if (s.u >= SHUT) { end(); return true; }
      } else if (s.shown) {
        if (s.rests > 0 && (s.rests -= dt) <= 0) s.clean = s.fresh = true;   /* the pages have covered it */
        if (s.lift.k !== s.lift.goal) { const l = s.lift; l.k = l.goal > l.k ? Math.min(l.goal, l.k + dt / .22) : Math.max(l.goal, l.k - dt / .22); s.fresh = true; }
        if (s.home) { const h = s.home, k = smooth((h.t += dt) / .25); s.turn.yaw = h.yaw * (1 - k); s.turn.pitch = h.pitch * (1 - k); s.fresh = true; if (k >= 1) { s.home = null; h.done(); } }
        if (!s.fresh) return false;
        s.fresh = false; if (s.resize && !s.lift.k && !s.lift.goal) { s.paper = paper() ?? s.paper; s.resize = false; }   /* not while the book is aside: the lens stays where it is */
      } else {
        const there = !!(s.paper = paper() ?? s.paper);
        if (s.cut && !there) return false;   /* no picture of the way there */
        if (s.jump && there) s.t = s.c = OPENS;
        else { s.t += go; s.c = Math.min(OPENS, there || s.c + go < WAITS ? s.c + go : s.c); }
        if (s.c >= OPENS) { strike(); s.shown = true; s.rests = FADE; s.show(); return true; }
      }
      strike();
      return true;
    },
    skip() { if (s && !s.shown) s.jump = true; },
    /** he turns his head so far from where the film left it. */
    look(yaw, pitch) { if (!s || s.home) return; s.turn.yaw = clamp(yaw, -1.75 - s.aside, 1.75 - s.aside); s.turn.pitch = clamp(pitch, -.5, .35); s.fresh = true; }, get turn() { return s?.turn ?? null; }, get shown() { return !!s?.shown; }, get clean() { return !!s?.clean; },
    /** he holds the world (the book steps aside), or has let go. */
    raise(on) { if (s) { s.lift.goal = on ? 1 : 0; if (!on) s.lift.back = performance.now() + 220; s.fresh = true; } },
    /** Bring his head back before the pages go. The paper lines up only from here. */
    centre() { return new Promise(done => { if (!s?.shown || s.home || !(s.turn.yaw || s.turn.pitch || s.lift.k)) return done(); s.home = { yaw: s.turn.yaw, pitch: s.turn.pitch, t: 0, done }; }); },
    up(canvas = null) {
      if (!s) return Promise.resolve();
      const p = new Promise(f => s.done.push(f));
      if (s.u !== null) return p;
      if (canvas) paint(canvas);
      s.paper = paper() ?? s.paper; s.jump = s.clean = false;
      /* Called back before he was there: from where the camera is now, and out of the pose he is in. */
      if (s.shown) s.u = 0; else { s.k0 = smooth((s.c - LEAVES) / (OPENS - LEAVES)); s.u = s.k0 ? 0 : 3 - GAP; s.from = { u: s.u, q: s.q ?? s.stood }; }
      s.shown = false;
      return p;
    }
  };
}
