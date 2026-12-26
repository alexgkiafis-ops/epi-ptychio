/* Γιαγιά on her feet: the grandmother who sits on the kerb of the yard (src/world/granny.js), stood up. The same shapes, the same
   pictures and the same size: art() of that file, nothing drawn anew but her tail. Only her legs have a knee, so that she can walk. She is
   an egg with wings, not a body with arms, so she is not made from the kit: she takes its poses (poses.js) in her own way, and
   answers as person() does, so that an actor and a role can be made of her (cast.js).
     granny() → { root, joints, body, line, triangles, strike(pose, t, extra), work(n), free(), hold, tall, eye, r, berth, gait, poses, look, measures }
       strike   every pose of poses.js. extra: { look, talk, seat, carry } as for person(). On a seat she sits as in the yard: the egg
                on it, her legs hanging in front. knit, give: her needles and what she knits are out, otherwise they are not drawn.
                A wing grows out of her shoulder from inside the shawl, whatever it does. One that hangs lies round her: out over the knit, down
                past the hem, and in to the egg below it (LIE). Its skin is one piece, and stretched, raised or knitting it is as straight as
                in the yard. Asleep, her eyes are shut. On her feet she has a tail, under the knit. On a seat it is not there, as in the yard
       startle()   she jumps in her seat and screws her eyes shut, still holding her needles
       work(n)  n stripes at the end of what she knits, 0 to 5, one for each region that is done (docs/world.md): STRIPES
   Two draw calls, under 700 triangles, and 60 more while she knits. */
import * as THREE from 'three';
import { rig } from '../engine/rig.js';
import { loft, pose } from '../engine/shapes.js';
import { art } from '../world/granny.js';
import { INK } from '../engine/ink.js';
import { fill } from '../engine/paint.js';
import { crate, paint } from '../world/kit.js';
import { disc } from './form.js';
import { NAMES, POSE, blank, gait, mixed } from './poses.js';

export const STRIPES = ['#f08a6c', '#e8b030', '#9a6ac8', '#7cc4e8', '#2f4f9a'];
/* U: metres for one of her own units, as in the yard. Her leg from the top to the knee, to the ankle, and the sole under it. */
const U = .85, RAD = Math.PI / 180, T1 = .23 * U, T2 = .23 * U, ANKLE = .06 * U, HIP = .2 * U, L = (T1 + T2 + ANKLE) / .955;
/* The middle of the egg above the tops of her legs, and where they hang from when she sits: in front, as on the kerb. */
const EGG = [0, .4 * U, -.04 * U], SAT = [.24 * U, .04 * U, .3 * U], BAND = .04 * U;
const JOINTS = {
  hips: [null, 0, L, 0], chest: ['hips', ...EGG], neck: ['chest', 0, .56 * U, .12 * U], head: ['neck', 0, .3 * U, .05 * U], lids: ['head', 0, 0, 0],
  tail: ['chest', 0, -.2 * U, -.3 * U], work: ['chest', 0, .02 * U, .62 * U], needleL: ['work', .07 * U, 0, 0], needleR: ['work', -.07 * U, 0, 0], cloth: ['work', .3 * U, -.02 * U, .02 * U], stripes: ['cloth', 0, -.8 * U, 0]
};
for (const [s, side] of [['L', 1], ['R', -1]]) Object.assign(JOINTS, {
  ['wing' + s]: ['chest', side * .42 * U, .42 * U, .14 * U], ['bend' + s]: ['wing' + s, 0, -.25 * U, -.03 * U], ['bow' + s]: ['bend' + s, 0, -.175 * U, -.035 * U], ['tip' + s]: ['bow' + s, 0, -.175 * U, -.035 * U],
  ['ink' + s]: ['bend' + s, 0, 0, 0], ['blot' + s]: ['bow' + s, 0, 0, 0], ['prop' + s]: ['tip' + s, 0, -.2 * U, -.04 * U],
  ['leg' + s]: ['hips', side * HIP, 0, 0], ['shin' + s]: ['leg' + s, 0, -T1, 0], ['foot' + s]: ['shin' + s, 0, -T2, 0]
});
/* How a wing lies on her when it hangs. root: where it starts in the shoulder, inside the shawl. Then degrees: out over the slope of the knit, back to
   straight down where the shawl is widest and in again below the hem, a third of it at each of its three joints, so that it is a bow and has no
   elbow. And how far all of it lies back, as on the pigeon. FORTH, UP: the root of one that is stretched ahead, and of one that is raised to the side. */
const LIE = { root: [.325, .445, .02], out: 44, bow: [-16.5, -21, -18], back: 7.5 }, FORTH = [.36, .42, .14], UP = [.27, .42, .14];
/* The four steps of a stitch, and how her head goes when she talks: as in the yard. */
const TAIL = 58 * RAD, STITCH = [0, 1, 2, 1, 0, -1, -2, -1], NOD = [0, -7, 3, -4], CARRY = [24, 4, 90, 14], NONE = {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const e = new THREE.Euler(), a4 = new THREE.Matrix4(), qp = new THREE.Quaternion(), qt = new THREE.Quaternion(), qs = new THREE.Quaternion(), qi = new THREE.Quaternion();
const Hp = new THREE.Vector3(), A = new THREE.Vector3(), d = new THREE.Vector3(), P = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), K = new THREE.Vector3();
let born = 0;

export function granny() {
  const kit = art(), one = (joint, name, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => [joint, ...kit[name], pose(x * U, y * U, z * U, ry, U, rx, rz)];
  /* Her leg is one piece, as on the kerb: .42 long, .075 thick at the top and .05 at the end. Here it has a ring more where the knee is. */
  const LEG = .42, cut = T1 / U, leg1 = [loft([[-LEG, .05], [-cut, .075 - .025 * cut / LEG], [0, .075]], 5), kit.leg[1]];
  /* A wing is the one of the yard with a ring more, halfway between its widest place and its end: straight, it is the same wing. Hanging, it bends there too. */
  const WING = [loft([[-.86, .02, .03, 0, -.16], [-.6, .06, .14, 0, -.1], [-.425, .0725, .17, 0, -.065], [-.25, .085, .2, 0, -.03], [.02, .05, .1]], 6), kit.wing[1]], wing = s => ['wing' + s, ...WING, pose(0, 0, 0, 0, U)];
  /* What she adds to her knitting, a band for each region. The picture has them all, and shows as many as there are. */
  const bands = paint(16, 20, [...STRIPES, '#fff2cf'], (g, w, h) => { STRIPES.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 4, w, 4); g.fillStyle = '#fff2cf'; for (let x = i % 2 ? 0 : 2; x < w; x += 4) g.fillRect(x, i * 4 + 2, 2, 1); }); }, { grain: 5 });
  const late = [one('needleL', 'needle', 0, 0, 0, 0, 0, .9), one('needleR', 'needle', 0, 0, 0, 0, 0, -.9), one('cloth', 'knitting'),
    ['stripes', crate(-.17 * U, .17 * U, -5 * BAND, 0, -.02 * U, .02 * U, [0, 0, 1, 1]), bands]];
  const lens = side => one('head', 'glass', side * .15, .03, .195, side * .62);
  /* Her eyes are painted on her glasses, and in the yard she never shuts them. Asleep she does: a lid of her own feathers behind each
     glass, inside its rim, with the line of the lashes low on it. Awake it is not there */
  const shut = paint(16, 16, ['#c0c2ca', '#a0a3b0', '#7d8191', INK], (g, w, h) => {
    g.fillStyle = '#c0c2ca'; g.fillRect(0, 0, w, h); g.fillStyle = '#a0a3b0'; g.fillRect(0, h * .56, w, h);
    g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(2, h * .5); g.quadraticCurveTo(w / 2, h * .82, w - 2, h * .5); g.stroke();
  }, { grain: 4 });
  const lid = side => ['lids', disc(.112, .112, 8, .01), shut, pose(side * .15 * U, .03 * U, .195 * U, side * .62, U).multiply(pose(0, 0, .037))];
  /* A tail as the pigeon's, in her own greys: a dark band across it and a pale edge. It comes out of the egg under the knit. What nobody can ever
     see makes room for it: the top of the egg inside the shawl, and the ends of her neck, her bun and her beak that are in her head */
  const plumes = paint(32, 20, ['#5c5f6e', '#7d8191', '#a0a3b0', '#c0c2ca', '#dcdce0'], (g, w, h) => {
    fill(g, w, h, '#a0a3b0', '#a0a3b0', '#7d8191'); g.fillStyle = '#5c5f6e'; g.fillRect(0, h * .56, w, h * .26); g.fillStyle = '#dcdce0'; g.fillRect(0, h * .84, w, h);
  });
  const tail = ['tail', loft([[-.44, .21, .018], [-.33, .2, .03], [0, .11, .08]], 6), plumes, pose(0, 0, 0, 0, U, TAIL)];
  const seen = (part, hides) => { const o = part[1], keep = []; for (let i = 0; i < o.pos.length; i += 9) if (![0, 3, 6].every(k => hides(o.pos[i + k + 1]))) keep.push(i / 9);
    const pick = (list, n) => keep.flatMap(t => list.slice(t * n, t * n + n)); return [part[0], { pos: pick(o.pos, 9), uv: pick(o.uv, 6), nor: pick(o.nor, 9), soft: pick(o.soft, 9) }, part[2], part[3]]; };
  const r = rig(JOINTS, [
    seen(one('chest', 'body'), y => y > .15), one('chest', 'shawl'), seen(one('neck', 'neck'), y => y > .15), one('head', 'head'), seen(one('head', 'bun', 0, .25, -.08), y => y < -.09), seen(one('head', 'beak', 0, -.06, .22, 0, 100 * RAD), y => y < .01), one('head', 'cere', 0, 0, .27),
    lens(1), lens(-1), lid(1), lid(-1), wing('L'), wing('R'), tail,
    ...['L', 'R'].flatMap(s => [['leg' + s, ...leg1, pose(0, 0, 0, 0, U)], one('foot' + s, 'slipper')]), one('shinL', 'ring', 0, -.26 + cut, 0),
    ...late
  ], { line: .02, tall: 2 }), j = r.joints, hold = new THREE.Group();
  r.root.add(hold);
  j.head.rotation.order = 'YXZ';

  /* A wing and a leg are one piece each, over joints of their own: a corner follows the joint that `to` names for its place on the piece, in her units. A wing
     follows its shoulder, its widest place, the middle of the rest and its end, so that it can lie round her, a leg its hip and its knee. Where nothing is
     turned it is the one of the yard, corner for corner. The black line behind a wing (ink.js) would be in the wool it lies on: there what is behind it comes
     out, by the joints `ink` and `blot` */
  const names = Object.keys(j), skin = (joint, x, y, to) => { const own = names.indexOf(joint); for (const m of [r.body, r.line]) { const { position: p, skinIndex: k } = m.geometry.attributes;
    for (let v = 0; v < p.count; v++) if (k.getX(v) === own) { const at = to((p.getX(v) - x) / U, (p.getY(v) - y) / U, m === r.line); if (at) k.setX(v, names.indexOf(at)); } } };
  for (const [s, side] of [['L', 1], ['R', -1]]) {
    skin('wing' + s, side * .42 * U, L + EGG[1] + .42 * U, (x, y, line) => y > -.1 ? null : (line && y > -.7 && side * x < -.01 ? y > -.3 ? 'ink' : 'blot' : y > -.3 ? 'bend' : y > -.5 ? 'bow' : 'tip') + s);
    skin('leg' + s, side * HIP, L, (x, y) => y > -cut + .01 ? null : 'shin' + s);
  }

  /* Her knitting is the end of the list of corners, as the bag is on the pigeon: put away, it is not drawn. So are its bands. */
  const count = p => p[1].pos.length / 9, band = count(late[3]), always = r.triangles - late.reduce((n, p) => n + count(p), 0);
  let rows = 0, out = -1;
  const take = yes => { const now = !yes ? always : r.triangles - (rows ? 0 : band); if (now === out) return; out = now; for (const m of [r.body, r.line]) m.geometry.setDrawRange(0, now * 3); };
  take(false);
  /* The bands are one piece: its picture is cut off where they end, and it is as long as they are. */
  const uv = r.body.geometry.attributes.uv, bone = Object.keys(j).indexOf('stripes'), own = [];
  for (let v = 0; v < uv.count; v++) if (r.body.geometry.attributes.skinIndex.getX(v) === bone) own.push([v, uv.getY(v)]);
  const top = Math.max(...own.map(o => o[1]));
  function work(n) {
    rows = clamp(Math.round(n) || 0, 0, 5);
    for (const [v, y] of own) uv.setY(v, top - (top - y) * rows / 5);
    uv.needsUpdate = true; j.stripes.scale.y = Math.max(rows, .01) / 5;
  }
  work(0);

  const bows = { L: [j.bendL, j.bowL, j.tipL], R: [j.bendR, j.bowR, j.tipR] };
  const g = gait(L), seed = ++born, S = { phase: seed * .618 % 1, walk: g.walk, run: g.run, bounce: .6, swagger: 1.2, swing: .7 };
  const q = blank(), shown = blank(), gaze = [0, 0];
  let last = null, n = Math.floor(S.phase * 97);

  /* One leg from her hip to where the foot has to be, the knee forwards: as the kit does it (people.js). */
  function leg(s, side, f, yaw) {
    const toes = side * f[4] * RAD;
    Hp.set(side * HIP, 0, 0).applyQuaternion(qp).add(j.hips.position);
    A.set(side * (HIP + f[0] * L), ANKLE + f[1] * L, f[2] * L); P.set(Math.sin(toes), 0, Math.cos(toes));
    d.subVectors(A, Hp);
    const far = clamp(d.length(), .02, T1 + T2 - .001);
    d.normalize();
    P.addScaledVector(d, -P.dot(d));
    if (P.lengthSq() < 1e-6) P.set(0, 0, 1).addScaledVector(d, -d.z);
    P.normalize();
    const cos = (T1 * T1 + far * far - T2 * T2) / (2 * T1 * far), sin = Math.sqrt(Math.max(0, 1 - cos * cos));
    X.crossVectors(P, d);
    Y.copy(d).multiplyScalar(-cos).addScaledVector(P, -sin);
    K.copy(Hp).addScaledVector(Y, -T1);
    qt.setFromRotationMatrix(a4.makeBasis(X, Y, Z.crossVectors(X, Y)));
    j['leg' + s].quaternion.copy(qi.copy(qp).invert()).multiply(qt);
    A.copy(Hp).addScaledVector(d, far);
    Y.subVectors(K, A).normalize();
    qs.setFromRotationMatrix(a4.makeBasis(X, Y, Z.crossVectors(X, Y)));
    j['shin' + s].quaternion.copy(qi.copy(qt).invert()).multiply(qs);
    e.set(f[3] * RAD, toes + yaw, 0, 'YXZ');
    j['foot' + s].quaternion.copy(qi.copy(qs).invert()).multiply(qt.setFromEuler(e));
  }

  function apply(s, name, t, extra) {
    const sit = s.sit > .5, seat = extra.seat ?? 0, knit = name === 'knit', give = name === 'give', squash = s.squash, wide = 1 / Math.sqrt(squash);
    const want = extra.look, see = !!want || knit && n % 90 > 74, nod = extra.talk ? NOD[n % 4] : 0;
    gaze[0] += ((want ? clamp(want[0], -1.2, 1.2) : 0) - gaze[0]) * .45; gaze[1] += ((want ? clamp(want[1], -.6, .6) : 0) - gaze[1]) * .45;

    /* the egg, and her head on it. Whoever she looks at gets her head, and a little of the rest of her. Her legs are sticks, as on
       the kerb: she stands as high as they reach, so that they are straight when she stands still, and never higher */
    const reach = (f, side) => ANKLE + f[1] * L + Math.sqrt(Math.max(0, (T1 + T2 - .002) ** 2 - ((side * f[0] - s.hx) * L) ** 2 - ((f[2] - s.hz) * L) ** 2));
    j.hips.position.set(s.hx * L, sit ? seat + .1 * U : Math.min(s.hy * L, reach(s.fL, 1), reach(s.fR, -1)), sit ? 0 : s.hz * L);
    j.hips.rotation.set(s.pelvis[0] * RAD, s.pelvis[1] * RAD, s.pelvis[2] * RAD * .4);   /* her hips hardly tip: a stick has no knee to give */
    qp.copy(j.hips.quaternion);
    j.chest.rotation.set(sit ? .05 : (s.lean - s.pelvis[0]) * RAD, (s.twist - s.pelvis[1]) * RAD + gaze[0] * .2, sit ? .02 * Math.sin(t * 1.7) : (s.roll - s.pelvis[2]) * RAD);
    j.chest.scale.set(wide, squash, wide);
    j.neck.rotation.x = .12;
    const down = knit || give ? (see ? 16 : 30) : s.head[0] - s.lean * .6;
    j.head.rotation.set((down + nod) * RAD - gaze[1] * .7, (s.head[1] - s.twist * .7) * RAD + gaze[0] * .8, (s.head[2] - s.roll * .8) * RAD + (extra.talk ? .06 * Math.sin(n) : 0));
    j.lids.scale.setScalar(s.brow > .6 ? 1 : .001);

    /* her wings: one piece each, from the shoulder. What an arm does with its elbow, a wing does by going further */
    const carry = extra.carry || hold.children.length > 0, stitch = knit ? STITCH[n % 8] : 0;
    for (const [side, sign, arm] of [['L', 1, s.aL], ['R', -1, s.aR]]) {
      const w = j['wing' + side], bow = bows[side], ink = j['ink' + side], blot = j['blot' + side];
      if (knit || give) { w.position.set(sign * .42 * U, .42 * U, .14 * U); w.rotation.set(-64 * RAD + sign * stitch * .05, 0, -sign * 22 * RAD); for (const b of bow) b.rotation.z = 0; ink.position.x = blot.position.x = 0; continue; }
      /* hang: 1 where it hangs, 0 where it is stretched ahead or raised to the side (lift). The knit is a cone, wide at its hem: a straight wing would be in the
         air at the shoulder or in the wool at the hem. So one that hangs goes out over it, down, and in again under it */
      const a = carry ? CARRY : arm, fwd = (a[0] + a[2] * .45) * RAD, out = Math.max(-20, a[1] - a[3] * .4), lift = clamp((out - 14) / 56, 0, 1), hang = clamp(Math.cos(fwd), 0, 1) * (1 - lift);
      /* swing: how far it is from hanging straight, a little less than an arm goes. Its face turns with it to the side of her that it lies on, and it goes out a little, so that no edge
         of it dips into the wool */
      const at = i => (LIE.root[i] * hang + UP[i] * lift + FORTH[i] * (1 - hang - lift)) * U, swing = fwd * (1 - .3 * hang) - LIE.back * hang * RAD;
      w.position.set(sign * (at(0) + .04 * hang * Math.abs(Math.sin(swing)) * U), at(1), at(2));
      w.rotation.set(-swing, -sign * .7 * hang * swing, sign * (out * (1 - hang) + (LIE.out + Math.max(0, out - 4) * .5) * hang) * RAD);
      for (let i = 0; i < 3; i++) bow[i].rotation.z = sign * LIE.bow[i] * hang * RAD;
      ink.position.x = blot.position.x = sign * .062 * hang * U;
    }
    j.tail.scale.setScalar(sit ? .001 : 1); j.tail.rotation.set(s.tail[0] * .3, s.tail[1] * .3, 0);
    /* what she was asked for is held out in her left wing, and the right one keeps her work */
    if (give) { const k = clamp((t - .3) / .3, 0, 1), h = k * k * (3 - 2 * k); j.wingL.rotation.set((-40 - 74 * h) * RAD, 0, (-70 + 110 * h) * RAD); }
    if (knit || give) {
      j.needleL.rotation.set(0, 0, stitch * .16); j.needleR.rotation.set(0, 0, -stitch * .16); j.work.position.y = (.02 + .012 * Math.abs(stitch)) * U;
      j.cloth.rotation.set(.04 * Math.sin(t * 1.3), 0, .05 * Math.sin(t * 1.1 + 1));
    }

    /* her legs: under her when she stands, and hanging in front of whatever she sits on, as far down as there is room */
    for (const [side, sign, f] of [['L', 1, s.fL], ['R', -1, s.fR]]) {
      const top = j['leg' + side];
      if (!sit) { top.position.set(sign * HIP, 0, 0); leg(side, sign, f, s.pelvis[1] * RAD * .5); continue; }
      const room = (seat + .1 * U + SAT[1]) / (T1 + T2 + ANKLE), swing = .06 * Math.sin(t * 2.1) * sign;
      top.position.set(sign * SAT[0], SAT[1], SAT[2]);
      top.quaternion.setFromEuler(e.set(-Math.max(.12, Math.acos(clamp(room, 0, 1))) + swing, 0, 0, 'XYZ'));
      j['shin' + side].quaternion.identity(); j['foot' + side].quaternion.identity();
    }
    /* what she carries lies on the ends of her wings */
    if (hold.children.length) {
      r.root.updateMatrixWorld(true);
      hold.position.setFromMatrixPosition(j.propL.matrixWorld).add(P.setFromMatrixPosition(j.propR.matrixWorld)).multiplyScalar(.5);
      r.root.worldToLocal(hold.position);
      hold.position.y += .06;
    }
  }

  let shock = 0;
  function startle() { shock = 12; }
  function strike(name = 'idle', t = 0, extra = NONE) {
    (POSE[name] ?? POSE.idle)(q, t, S);
    /* the first pose of something new is halfway there, so nothing pops */
    if (last !== null && name !== last) mixed(shown, shown, q, .5); else mixed(shown, q, q, 0);
    last = name; n++;
    take(name === 'knit' || name === 'give');
    apply(shown, name, t, extra);
    if (shock && name === 'knit') {
      const i = 12 - shock--, up = [1, .9, .5, -.18, .1, 0][Math.min(i, 5)];
      j.hips.position.y += .09 * up;
      j.chest.rotation.x -= .17 * up;
      const back = Math.min(1, shock / 3);
      j.head.rotation.x -= .52 * back + .23 * up; j.head.rotation.y -= .7 * back;
      j.lids.scale.setScalar(i < 9 ? 1 : .001);
    } else shock = 0;
  }
  strike('idle', 0);

  function free() {
    r.root.traverse(o => { if (o.isMesh && !inHold(o)) o.geometry.dispose(); });
    r.body.material.map.dispose(); r.body.material.dispose(); r.line.material.dispose(); r.body.skeleton.dispose();
  }
  const inHold = o => { for (; o; o = o.parent) if (o === hold) return true; return false; };
  const tall = T1 + T2 + ANKLE + (.4 + .56 + .3 + .19) * U;
  /* berth: the player is stopped where his beak is before her glasses, and hers before his breast (actor.js) */
  return { ...r, triangles: always, strike, startle, work, free, hold, tall, eye: tall - .16 * U, r: .4, berth: .71, gait: g, poses: NAMES, look: { species: 'pigeon' },
    measures: { H: tall, S: .4 * U, hipY: L, ankle: ANKLE, thigh: T1, shin: T2, rx: .53 * U } };
}
