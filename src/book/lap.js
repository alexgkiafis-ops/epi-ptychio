/* How he takes the book out and reads it, where he stands: he reaches into his bag, takes out the red book with the gold, opens it, sits down with his legs apart and reads.
   Then the camera goes into his head, and what is seen is what he sees: the open book in his lap, his legs with the socks and the red shoes beside it, the ground. Of him
   only his legs are drawn then: no wing lies on the pages (the user, the same day: «I do not like the wings on the book»).
   The moves, the book and the way the wings are aimed at it are the user's own animation (25/12/2026, pigeon-reading/scene.js: «Codex made me this nice animation for when
   the book opens»), number for number, on its clock (t). Its garden and its light are not here: he is in the world, in its light and with its black lines.

   The pages are no business of this file. Whoever shows them (src/book/ingame.js) gives two things, and nothing more:
     pages() → { left, top, width, height, span } | null
                the rectangle of the paper on the screen, in the pixels of CSS: of both pages together (span 2), or of the one (span 1, and then the other half of the book
                is folded back). null: not known yet, and he sits and reads the blank book until it is. It is asked again whenever the window changes
     show()     the moment to appear: the blank paper of the book lies exactly on that rectangle now, and from here on the picture stands still. Appear at once
   and to go they call up() when they are gone, or going: the blank book is still under them.

     createLap({ view, picture, avatar }) → lap
     lap.begin({ world, m, eye, pages, show, cut }) → true if he sits down. false: he cannot sit here (no level ground under him and before him, in the air, in the middle
                of a move, something on his head), and nothing has changed: he reads as he is. world, m: the place and the motor of the moment. eye: where the camera
                is ({ x, y, z, yaw, pitch }), and where it will be again. cut: no way there, only the last picture (less motion wished for, a weak computer)
     lap.step(dt) → true if there is a new picture to draw. Whoever holds the game still calls it for every frame instead of the step of the game
     lap.skip()    at the open book at once
     lap.up() → Promise    the way back: he is on his feet where he stood, with the camera where it was, within BACK seconds. Kept when he is there
     lap.on        is he at it?
     moves(t), TIMES    what scene.js works out for a moment of its clock, and its three moments. For the tests

   The first time in a visit it takes about three seconds, every later time one: the same moves, quicker. */
import * as THREE from 'three';
import { PIGEON_SCALE as S } from '../config.js';
import { ink, pixel } from '../engine/ink.js';
import { sheet } from '../engine/paint.js';
import { cast } from '../engine/physics.js';
import { toon } from '../engine/rig.js';
import { block, placed, pose } from '../engine/shapes.js';
import { share } from '../engine/share.js';
import { footing } from '../people/steer.js';
import { blend } from '../player/moves.js';

const { sin, cos, tan, atan, atan2, hypot, PI: pi } = Math, RAD = pi / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = x => (x = clamp(x), x * x * (3 - 2 * x)), mix = (a, b, k) => a + (b - a) * k;
const turn = (a, b) => atan2(sin(b - a), cos(b - a));

/* The clock of scene.js: at FROM he begins to reach, at INTO he sits and the camera goes into his head, at READS he reads. */
const FROM = .5, INTO = 3.45, READS = 4;
export const TIMES = { from: FROM, into: INTO, reads: READS };
const FIRST = { out: 2.25, into: .75 }, LATER = { out: .52, into: .34 }, BACK = .36;   /* seconds: until he sits, and into his head. And the way back */
const CUT = .42;     /* of the way into his head: so far the camera flies at his face, then it looks out of it */
const FACE = .34;    /* m before his head: nearer than this his head fills the picture, and his body is not drawn */
/* What scene.js films with: a lens of 29° on a picture of 16:9. Ours is wider, so it stands nearer and shows as much. */
const TELE = tan(14.5 * RAD);
/* Out of his eyes. First wide and ahead, then down at the book. His shoes are to be seen: beside the paper where the screen has room at its sides, and there his legs
   go as far apart as that asks. Else beyond its upper edge, with his legs together, and he looks down as steeply as that asks. */
const WIDE = { pitch: 38 * RAD, more: 12 }, DOWN = { pitch: 62 * RAD, steep: 86 * RAD, least: 34, most: 76 }, SPLAY = [4, 58], BESIDE = .14, ABOVE = .1;

/* ---------- The book: the boxes of scene.js in its colours, as one piece for everything that moves together ---------- */
const DARK = 0, RED = 1, GOLD = 2, BLOCK = 3, PAGE = 4, EDGE = 5, LINE = 6, BAND = 7, LEAF = 8, FAINT = 9;
const PAINT = ['#501d27', '#ab2331', '#ffcc61', '#f8dc9c', '#ffefc6', '#e1ad6b', '#90614b', '#208282', '#ffedbf', '#ac8669'];
const HALF = { w: .53, h: .663, x: .276, face: -.0475 };   /* one page of paper: its size, its middle, and how far its face is before the fold */
const SHUT = 1.47, OPEN = .31;                             /* how far each half is turned in */

function tome() {
  const c = sheet(16, 1), g = c.getContext('2d');
  PAINT.forEach((p, i) => { g.fillStyle = p; g.fillRect(i, 0, 1, 1); });
  const map = new THREE.CanvasTexture(c);
  map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false;
  const paint = toon(map), black = ink({ line: .018 });
  /** boxes: [colour, x, y, z, w, h, d, turned, with a black line round it] */
  const piece = (parent, boxes, x = 0, y = 0, z = 0) => {
    const pos = [], nor = [], uv = [], rim = [[], []], group = new THREE.Group();
    for (const [colour, bx, by, bz, w, h, d, turned = 0, line = false] of boxes) {
      const s = placed(block(-w / 2, w / 2, -h / 2, h / 2, -d / 2, d / 2, { size: 0 }), pose(bx, by, bz, 0, 1, 0, turned));
      for (const v of s.pos) pos.push(v);
      for (const v of s.nor) nor.push(v);
      for (let i = 0; i < s.pos.length; i += 3) uv.push((colour + .5) / 16, .5);
      if (line) { for (const v of s.pos) rim[0].push(v); for (const v of s.soft) rim[1].push(v); }
    }
    group.add(new THREE.Mesh(share({ position: [pos, 3], normal: [nor, 3], uv: [uv, 2] }), paint));
    if (rim[0].length) group.add(new THREE.Mesh(share({ position: [rim[0], 3], normal: [rim[1], 3] }), black));
    group.position.set(x, y, z); parent.add(group);
    return group;
  };
  let seed = 291;
  const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const book = new THREE.Group(), halves = [-1, 1].map(s => {
    const b = [[DARK, .282 * s, 0, .047, .571, .722, .047, 0, true], [RED, .282 * s, 0, .071, .56, .71, .021], [BLOCK, .276 * s, 0, -.006, .527, .661, .068, 0, true], [PAGE, HALF.x * s, 0, -.043, HALF.w, HALF.h, .009]];
    for (const a of [-1, 1]) b.push([GOLD, s * .282, .303 * a, .083, .46, .012, .005], [GOLD, s * (.282 + .23 * a), 0, .083, .01, .614, .005], [EDGE, .54 * s, 0, -.004 + .015 * a, .004, .661, .004]);
    b.push([GOLD, s * .282, .03, .086, .165, .165, .009, pi / 4], [DARK, s * .282, .03, .092, .11, .11, .009, pi / 4], [GOLD, s * .282, .03, .097, .04, .04, .01, pi / 4]);
    for (let k = 0; k < 3; k++) b.push([GOLD, s * .282, -.159 - k * .032, .087, k === 1 ? .26 : .15, .012, .006]);
    for (let k = 0; k < 10; k++) b.push([k === 0 ? RED : LINE, s * .278, .247 - .052 * k, -.05, .26 + rand() * .16, .014, .002]);
    return piece(book, b);
  });
  piece(book, [[DARK, 0, 0, .064, .071, .73, .081, 0, true], ...[-.29, -.23, .23, .29].map(y => [GOLD, 0, y, .067, .077, .022, .087])]);
  const ribbon = piece(book, [[BAND, 0, 0, 0, .055, .19, .018]], .065, -.354, .02);
  const leaf = piece(book, [[LEAF, .256, 0, 0, .501, .653, .006], ...Array.from({ length: 9 }, (_, i) => [FAINT, .249, .248 - i * .057, -.004, .34, .012, .003])], 0, 0, -.057);
  book.rotation.order = 'YXZ';
  return { book, halves, ribbon, leaf, tone: paint.color };
}

/* ---------- The moves of scene.js ---------- */
/** Everything that scene.js works out for a moment of its clock: the pose (q, for strike() of the pigeon), and how far each of its moves has come. */
export function moves(t) {
  const ease = (a, b) => smooth((t - a) / (b - a)), pulse = (a, b, c) => ease(a, b) - ease(b, c);
  const reach = pulse(.55, 1.14, 1.98), lift = ease(1.05, 1.66), front = ease(1.53, 2.1), open = ease(1.93, 2.56), sit = ease(2.84, 3.21), read = ease(3.43, 4), fall = clamp((t - 2.85) / .36) ** 2;
  const land = pulse(3.14, 3.23, 3.4), bounce = pulse(3.21, 3.39, 3.64), dip = pulse(2.48, 2.75, 2.98), breath = sin((t - 4) * pi * 1.2);
  const cycle = ((t - 4) % 5 + 5) % 5;
  const flip = smooth((cycle - 2.78) / .7), flipLift = read * sin(pi * flip), scan = sin(cycle * 2 * pi / 2.5), nod = sin(4 * pi * cycle / 2.5);
  const hips = 1.05 - .81 * fall - .065 * reach - .09 * dip - .026 * land + .072 * bounce + .012 * breath;
  const shift = -.22 * sit, tilt = 3 + 9 * reach + 7 * dip - 12 * sit - 9 * land + 6 * bounce + 2 * read;
  const q = {
    hips, shift, feet: [1, -1].map(s => ({ z: (s === 1 ? .09 : -.07) * (1 - sit) + .72 * sit, y: .14 + .03 * sit + .18 * sin(sit * pi) + .038 * bounce, pitch: -64 * sit - 7 * bounce + 4 * read * sin(2 * pi * cycle / 2.5 + s) })),
    lean: tilt, twist: 17 * reach, roll: -7 * reach + 3 * land, squash: 1 - .06 * dip - .16 * land + .07 * bounce + .009 * breath,
    headX: 2 + 14 * reach + 11 * open - 17 * pulse(2.76, 3.15, 3.32) + 14 * land + read * (16 + 3 * nod - 5 * flipLift), headY: 18 * pulse(.02, .36, .78) + 60 * reach + read * (13 * scan - 8 * flipLift),
    bob: .014 * breath - .04 * land, reach: 1 - .11 * land + .035 * bounce, swing: [-5, -4], flare: [16, 16], tie: 5 + 16 * reach + 33 * land, tail: 65 + 37 * sit, splay: 24 * sit
  };
  return { q, t, reach, lift, front, open, sit, read, land, breath, flip, flipLift, nod, shift, hips, cycle };
}

/** Is there level ground for him to sit on, with room for his legs, and is he doing nothing else? */
function level(world, m, laden) {
  const b = m.body, fx = sin(m.yaw), fz = cos(m.yaw);
  if (laden || !b.grounded || m.doing || m.flight || m.frozen || !['idle', 'walk', 'run', 'land'].includes(m.act)) return false;
  for (const [side, ahead] of [[0, -.3], [0, .35], [-.6, .75], [.6, .75], [0, 1.05]]) {
    const x = b.x + (fx * ahead + fz * side) * S, z = b.z + (fz * ahead - fx * side) * S;
    if (Math.abs(footing(world, x, z, b.r * .5, b.y, b.h) - b.y) > .07) return false;
  }
  return cast(world, b.x, b.y + .3, b.z, fx, 0, fz, 1.1 * S, .05) > S;
}

export function createLap({ view, picture, avatar }) {
  const rig = avatar.model, j = rig.joints, lens = view.camera, { book, halves, ribbon, leaf, tone } = tome();
  const head = V(), at = V(), to = V(), from = V(), aim = new THREE.Quaternion(), rest = V(0, -.8, -.2).normalize();
  const eye = new THREE.Object3D(), lies = new THREE.Matrix4(), spot = V(), way = new THREE.Quaternion(), size = V(), about = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), pi);
  eye.rotation.order = 'YXZ';
  let s = null, seen = false;

  /** Where the picture is taken from, towards what, and how wide. */
  function film(p, look, fov) {
    const dx = look.x - p.x, dy = look.y - p.y, dz = look.z - p.z;
    view.aim(p.x, p.y, p.z, atan2(dx, dz), atan2(-dy, hypot(dx, dz)));
    wide(fov);
  }
  function wide(fov) {
    if (Math.abs(lens.fov - fov) < 1e-4) return;
    lens.fov = fov; lens.updateProjectionMatrix(); pixel.value = 2 * tan(fov * RAD / 2) / view.height;
  }
  /** How much nearer our lens stands than the one of scene.js, to show as much of him: from side to side on a narrow screen. */
  const near = fov => { const half = tan(fov * RAD / 2); return Math.min(1.1, Math.max(TELE / half, TELE * 16 / 9 / (half * lens.aspect))); };
  /** The rectangle of the paper, as the lens knows it: its middle and half its size, from −1 to 1 across the picture. */
  function paper() {
    const r = s.pages(), p = picture.getBoundingClientRect();
    if (!r?.width || !p.width) return null;
    return { x: (r.left + r.width / 2 - p.left) / p.width * 2 - 1, y: 1 - (r.top + r.height / 2 - p.top) / p.height * 2, w: r.width / p.width, h: r.height / p.height, span: r.span === 1 ? 1 : 2 };
  }

  /** How steeply he looks down in the last picture (s.pitch) and how far apart his legs are (s.splay), so that his shoes are where the paper leaves room. q: how he sits.
      The legs follow one picture later: the pose is struck before his head is known. */
  function shoes(p, half, q, yaw) {
    const f = q.feet[0], ahead = f.z - q.shift, drop = q.hips - f.y, far = hypot(ahead, drop), beside = 1 - p.w - Math.abs(p.x) >= BESIDE || 1 - p.y - p.h < ABOVE;
    /** Where a shoe is in that picture, from the middle of it: [to the side, up], 1 at its edge. */
    const shoe = (splay, pitch) => {
      eye.position.copy(head); eye.rotation.set(-pitch, yaw + pi, 0); eye.updateMatrixWorld(true);
      eye.worldToLocal(rig.root.localToWorld(at.set(.19 + far * sin(splay), f.y + .1 + drop * (1 - cos(splay)), q.shift + ahead * cos(splay))));
      return [Math.abs(at.x / at.z) / (half * lens.aspect), at.y / -at.z / half];
    };
    /** The value between a and b for which what grows with it reaches `want`. */
    const find = (a, b, want, grows) => { for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (grows(m) < want) a = m; else b = m; } return (a + b) / 2; };
    s.pitch = beside ? DOWN.pitch : find(DOWN.pitch, DOWN.steep, (p.y + p.h + 1) / 2, v => shoe(.12, v)[1]);
    s.splay = find(SPLAY[0] * RAD, SPLAY[1] * RAD, beside ? (Math.min(1 - p.x, 1 + p.x) + p.w) / 2 : .5, v => shoe(v, s.pitch)[0]) / RAD;
  }

  /** The picture of this moment. into: 0 before the camera goes for his head, 1 when it looks at the book out of it. back: 0 to 1 on the way back, else −1. */
  function draw() {
    const now = moves(s.t), root = rig.root, away = s.back >= 0, inside = !away && s.into >= CUT, fit = inside ? smooth((s.into - CUT) / (1 - CUT)) : 0, home = away ? smooth(s.back) : 0;
    /* The pose. He begins as he stood, and his legs go further apart when he sees them himself: so that his shoes are beside the book. */
    let q = now.q;
    if (s.stand && s.t < FROM + .3) q = blend(s.stand, q, smooth((s.t - FROM) / .3));
    if (fit && s.splay !== null) q = { ...q, splay: mix(q.splay, s.splay, fit) };
    if (home) q = blend(q, s.stand ?? moves(FROM).q, home);
    rig.strike(q); j.neck.scale.x = j.neck.scale.z = 1;
    /* The book, as scene.js holds it. On the way back it shuts and goes where it came from. */
    const lift = now.lift * (1 - home), open = now.open * (1 - home), front = now.front * (1 - home), fold = (1 - open) * SHUT + OPEN * open;
    const h = now.hips + .03 + .55 * lift - .11 * front - .09 * now.sit + .18 * sin(pi * now.sit) - .035 * now.read + .016 * now.nod * now.read + .035 * now.flipLift;
    book.position.set(.5 + .28 * lift - .78 * front - .19 * front * (1 - open), mix(h, s.stand?.hips ?? 1.05, home), now.shift * (1 - home) - .36 + .33 * lift + .79 * front + .18 * front * (1 - open) - .01 * now.read);
    book.rotation.set(.26 * lift + .24 * open + (.12 * now.read + .21 * now.land + .015 * now.breath) * (1 - home), -1.13 * (1 - open), -.24 * sin(pi * front) + .09 * now.reach + .04 * now.flipLift);
    book.visible = s.t > 1.05 && home < .92; book.scale.setScalar(.075 + .925 * lift);
    halves[0].rotation.y = -fold; halves[1].rotation.y = fold;
    leaf.visible = now.read > 0 && now.flip > 0 && now.flip < 1 && !inside && !away; leaf.rotation.y = fold + (pi - 2 * fold) * now.flip;
    ribbon.rotation.z = .14 * sin(2 * pi * s.t) + .18 * now.land; ribbon.scale.setScalar(1 - fit);   /* the pages have a ribbon of their own */
    tone.copy(rig.body.material.color);
    root.updateMatrixWorld(true);
    /* His wings: each tip goes for a lower corner of the book, as in scene.js. What scene.js adds to a point of its world is added in the pigeon's own measure. */
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1, wing = j[i ? 'wingR' : 'wingL'], pt = root.worldToLocal(halves[1 - i].localToWorld(at.set(side * .49, -.205, .112)));
      if (i === 0) { pt.x -= .09 * (1 - front); pt.z += .18 * front * (1 - open) + .13 * now.flipLift; pt.y += .23 * now.flipLift; } else { pt.x -= .4 * (1 - open); pt.z += .1 * front * (1 - open); }
      const far = wing.parent.worldToLocal(root.localToWorld(pt)).sub(wing.position), length = far.length(), u = (i ? smooth((s.t - 1.59) / .45) : smooth((s.t - .57) / .5)) * (1 - home);
      wing.quaternion.slerp(aim.setFromUnitVectors(rest, far.normalize()), u); wing.scale.set(1, 1 + u * (clamp(length / (.845 + .13 * (1 - front)), .56, 1.19) - 1), 1);
    }
    root.updateMatrixWorld(true);
    j.head.localToWorld(head.set(0, .08, .06));

    /* ---------- The camera ---------- */
    /* Before him, as in scene.js: it goes round him to there from where it was, and never through a wall. */
    const pan = smooth((s.t - .45) / 3.55), swing = smooth((s.t - FROM) / 1.5), dist = 6.02 - 1.13 * smooth((s.t - 2.77) / 1.23), look = 1.15 - .43 * smooth((s.t - 2.72) / 1.14), k = near(s.fov);
    const angle = s.side ? s.side * (.81 - .4 * pan) : s.turn;
    root.localToWorld(to.set(0, look, .055)); root.localToWorld(from.set(dist * sin(angle) * k, look + (1.02 + .27 * pan) * k, .055 + (dist * cos(angle) - .055) * k));
    const b = s.m.body, a1 = atan2(from.x - b.x, from.z - b.z), a = s.a0 + (s.da + turn(s.a1, a1)) * swing, r = mix(s.r0, hypot(from.x - b.x, from.z - b.z), swing);
    from.set(b.x + r * sin(a), mix(s.eye.y, from.y, swing), b.z + r * cos(a)); to.lerpVectors(s.look, to, swing);
    const reach = from.distanceTo(to), free = swing > 0 ? cast(s.world, to.x, to.y, to.z, (from.x - to.x) / reach, (from.y - to.y) / reach, (from.z - to.z) / reach, reach, .2) : reach;
    if (free < reach) from.lerpVectors(to, from, Math.max(.3, free) / reach);
    let fov = s.fov, hidden = false;
    if (!away && s.into > 0 && !inside) {
      /* At his face, faster and faster. */
      const e = (s.into / CUT) ** 2, gap = from.distanceTo(head);
      to.lerp(head, smooth(s.into / CUT * 1.6)); from.lerpVectors(from, head, e * Math.max(0, 1 - FACE / gap));
    } else if (inside) {
      /* Out of his eyes: his head and his body are not in the way, his legs are. The blank book goes where the pages will be, to the hair. */
      const p = s.paper = paper() ?? s.paper, yaw = s.m.yaw, own = book.getWorldPosition(at).distanceTo(head);
      const one = p?.span === 1, across = (one ? HALF.w : 2 * (HALF.x + HALF.w / 2)) * S / 2;
      const half = p ? clamp(across / (own * p.w) / lens.aspect, tan(DOWN.least * RAD / 2), tan(DOWN.most * RAD / 2)) : tan(s.fov * RAD / 2), down = atan(half) * 2 / RAD;
      if (p) shoes(p, half, q, yaw);
      const pitch = mix(WIDE.pitch, s.pitch, fit); fov = mix(Math.min(80, Math.max(s.fov, down) + WIDE.more), down, fit); hidden = true;
      from.copy(head); to.set(head.x + sin(yaw) * cos(pitch), head.y - sin(pitch), head.z + cos(yaw) * cos(pitch));
      if (p && fit) {
        const deep = across / (p.w * half * lens.aspect);
        eye.position.copy(head); eye.rotation.set(-s.pitch, yaw + pi, 0); eye.updateMatrix();
        lies.compose(spot.set(p.x * deep * half * lens.aspect - (one ? HALF.x * S : 0), p.y * deep * half, -deep + HALF.face * S), about, size.set(S, p.h * deep * half / (HALF.h / 2), S)).premultiply(eye.matrix).premultiply(eye.matrix.copy(root.matrixWorld).invert());
        lies.decompose(spot, way, size);
        book.position.lerp(spot, fit); book.quaternion.slerp(way, fit); book.scale.lerp(size, fit);
        halves[0].rotation.y = -fold * (1 - fit); halves[1].rotation.y = one ? mix(fold, -pi / 2, fit) : fold * (1 - fit);
      }
    }
    if (away) {
      /* Back to where the camera was, in a straight line, turning as it goes. */
      lens.position.lerpVectors(s.gone.at, s.eye, home); lens.quaternion.slerpQuaternions(s.gone.way, s.eye.way, home); wide(mix(s.gone.fov, s.fov, home));
      if (s.gone.lies) { book.position.lerpVectors(s.gone.lies[0], book.position, home); book.quaternion.slerpQuaternions(s.gone.lies[1], book.quaternion, home); book.scale.lerpVectors(s.gone.lies[2], book.scale, home); }
    } else film(from, to, fov);
    /* From so near, and from inside, nothing of him above his legs is drawn: everything hangs on his body, and that is as small as a dot. */
    if (hidden || lens.position.distanceTo(head) < FACE) j.torso.scale.setScalar(1e-4);
  }

  /** Everything is his own again: the pose that his motor wants, the lens of the game. */
  function end() {
    const { done, was } = s;
    removeEventListener('resize', again);
    for (const w of [j.wingL, j.wingR]) w.scale.set(1, 1, 1);
    j.neck.scale.x = j.neck.scale.z = 1; j.torso.scale.set(1, 1, 1);
    book.removeFromParent(); rig.root.visible = was; avatar.again();
    view.fit(); view.aim(s.eye.x, s.eye.y, s.eye.z, s.eye.yaw, s.eye.pitch);
    s = null;
    for (const f of done) f();
  }
  const again = () => { if (s) s.fresh = true; };

  return {
    get on() { return !!s; },
    begin({ world, m, eye: e, pages, show, cut = false }) {
      if (s || !level(world, m, !!avatar.carrying)) return false;
      const b = m.body, root = rig.root, pace = seen ? LATER : FIRST, r0 = hypot(e.x - b.x, e.z - b.z), a0 = atan2(e.x - b.x, e.z - b.z), fov = lens.fov;
      const eye = Object.assign(V(e.x, e.y, e.z), { yaw: e.yaw, pitch: e.pitch, way: lens.quaternion.clone() });
      /* What it looked at: the point of its line that is as far away as he is. */
      const out = cos(e.pitch), look = V(e.x + sin(e.yaw) * out * r0, e.y - sin(e.pitch) * r0, e.z + cos(e.yaw) * out * r0);
      /* Before him on his left, as scene.js has it, if nothing stands there. Else on his right. Else it stays on the side where it is. */
      const k = near(fov) * S, high = b.y + 1.15 * S, room = side => [.81, .41].every(a => cast(world, b.x, high, b.z, sin(m.yaw + side * a) * .98, .19, cos(m.yaw + side * a) * .98, 6.1 * k, .2) > 5.2 * k);
      const side = room(1) ? 1 : room(-1) ? -1 : 0, turned = turn(m.yaw, a0), a1 = m.yaw + (side ? side * (.81 - .4 * smooth((FROM - .45) / 3.55)) : turned);
      s = { world, m, pages, show, eye, look, fov, a0, r0, a1, da: turn(a0, a1), side, turn: turned, t: FROM, into: 0, back: -1, shown: false, fresh: false, jump: cut, cut, pace, paper: null, gone: null,
        stand: avatar.pose, splay: null, pitch: DOWN.pitch, was: root.visible, done: [] };
      seen = true;
      root.visible = true; root.add(book); book.visible = false;
      addEventListener('resize', again);
      return true;
    },
    step(dt) {
      if (!s) return false;
      if (s.back >= 0) {
        s.back += s.cut ? 1 : dt / BACK;
        if (s.back >= 1) { end(); return false; }
      } else if (s.shown) {
        if (!s.fresh) return false;
        s.fresh = false; draw();
      } else {
        if (s.cut && !(s.paper ??= paper())) return false;   /* no picture of the way there */
        const there = s.t >= INTO && !!(s.paper ??= paper());
        if (s.jump) { s.t = Math.max(s.t, READS); if (s.paper ??= paper()) s.into = 1; }
        else if (s.t < INTO) s.t = Math.min(INTO, s.t + dt * (INTO - FROM) / s.pace.out);
        else { s.t += there ? dt * (READS - INTO) / s.pace.into : dt; if (there) s.into = Math.min(1, s.into + dt / s.pace.into); }
        if (s.into >= 1) { draw(); draw(); s.shown = true; s.show(); return true; }
      }
      draw();
      return true;
    },
    skip() { if (s && !s.shown && s.back < 0) s.jump = true; },
    up() {
      if (!s) return Promise.resolve();
      const p = new Promise(f => s.done.push(f));
      if (s.back < 0) {
        s.back = 0; s.fresh = false;
        s.gone = { at: lens.position.clone(), way: lens.quaternion.clone(), fov: lens.fov, lies: s.into >= CUT ? [book.position.clone(), book.quaternion.clone(), book.scale.clone()] : null };
      }
      return p;
    }
  };
}
