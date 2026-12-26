/* The pigeon from demos/stop-motion.html: same shapes, same paint, same poses.
   WING: the stiff wing, also used to find where its feathers touch a board (arms.js).
   pigeon() → the rig of engine/rig.js, with strike(pose), crown(to), bag(yes): with its bag or without, scarf(yes) and whistle(yes). Whoever wears the scarf has the bag too.
   reads(book): the book that he is about to take out (src/book/lap.js, src/online/reader.js). As it grows out of his bag the whistle goes over his shoulder, and it comes back as it goes in.
   slung: it hangs there for another reason (avatar.js). */
import * as THREE from 'three';
import { feathers, fill, paint } from '../engine/paint.js';
import { loft, pose } from '../engine/shapes.js';
import { rig } from '../engine/rig.js';
import { INK } from '../engine/ink.js';
import { plumage } from './plumage.js';
import { bagParts } from './bag.js';
import { BACK, scarfParts } from './scarf.js';
import { NAPE, airParts, cordJoints, whistleParts, whistlePose } from './whistle.js';
import { SHIN, SOLE, THIGH } from './moves.js';

const RAD = Math.PI / 180, TAU = Math.PI * 2;
/** The top of the head, above the joint that turns it. */
const CROWN = .2;
export const WING = loft([[-.98, .012, .02, 0, -.27], [-.8, .045, .1, 0, -.2], [-.55, .07, .19, 0, -.12], [-.28, .085, .245, 0, -.05], [-.08, .08, .2], [.02, .05, .11]], 10);
const grey = ['#3f4a60', '#58657d', '#74829b', '#8f9db4', '#abb8c9', '#ccd6de'];

const art = ({ coat, neck, accent }) => {
  const tie = accent.slice(0, 4), shoe = [...accent.slice(4), '#ffffff'];
  const bare = paint(20, 16, ['#b04a34', '#d8694a', '#ee8a63', '#f8aa82'], (g, w, h) => fill(g, w, h, '#ee8a63', '#ee8a63', '#d8694a'), { grain: 16 });
  return {
    torso: [loft([[-.62, .03], [-.52, .17, .13], [-.3, .33, .29], [-.05, .44, .41], [.18, .46, .45], [.38, .38, .38], [.52, .24, .24]], 12),
      paint(84, 40, grey, (g, w, h) => {
        fill(g, w, h, '#a4b2c5', '#8f9db4', '#66748c');
        g.fillStyle = '#ccd6de'; g.beginPath(); g.ellipse(w / 2, h * .42, w * .15, h * .46, 0, 0, TAU); g.fill();
        feathers(g, w, h, '#74829b', 7, 5, 4);
        g.fillStyle = 'rgba(63,74,96,.55)'; g.fillRect(0, 0, 9, h); g.fillRect(w - 9, 0, 9, h);
      }, { recolour: coat })],
    neck: [loft([[-.1, .25], [.08, .2], [.24, .165, .17], [.38, .15, .16]], 10),
      paint(44, 18, ['#2c5f5a', '#3b8a74', '#58b08a', '#574a86', '#7c5aa6', '#a27cc0'], (g, w, h) => {
        fill(g, w, h, '#3b8a74', '#58b08a', '#7c5aa6', '#574a86');
        feathers(g, w, h, '#2c5f5a', 5, 4, 2);
      }, { recolour: neck, grain: 22 })],
    head: [loft([[-.2, .08, .09], [-.13, .18, .2], [0, .225, .255], [.1, .21, .24], [.18, .13, .155], [.215, .03]], 12),
      paint(56, 26, ['#3f4a60', '#58657d', '#74829b', '#8f9db4'], (g, w, h) => {
        fill(g, w, h, '#8f9db4', '#74829b', '#58657d', '#3f4a60');
      }, { recolour: coat, after: (g, w) => {
        for (const side of [-1, 1]) {
          const px = (x, y, n, m, c) => { g.fillStyle = c; g.fillRect(side < 0 ? w / 2 - 10 + x : w / 2 + 10 - x - n, 11 + y, n, m); };
          px(-4, -3, 8, 7, INK);
          px(-3, -2, 6, 5, '#ff9d1e');
          px(-3, 2, 6, 1, '#d96a12');
          px(-1, -2, 3, 4, INK);
          px(-1, -1, 1, 1, '#ffffff');
          px(-5, -6, 4, 2, INK); px(-3, -5, 4, 2, INK); px(-1, -4, 4, 2, INK); px(1, -3, 4, 2, INK);
        }
      } })],
    beak: [loft([[0, .07, .062], [.1, .06, .05], [.2, .035, .034, 0, .012], [.27, .008, .008, 0, .03]], 6),
      paint(16, 12, ['#8a5a4a', '#b5785c', '#d99a74'], (g, w, h) => fill(g, w, h, '#8a5a4a', '#b5785c', '#d99a74'))],
    cere: [loft([[-.045, .03], [0, .06, .05], [.04, .025]], 7), paint(8, 6, ['#d9d3c8', '#ffffff'], (g, w, h) => fill(g, w, h, '#ffffff', '#d9d3c8'))],
    collar: [loft([[-.05, .275], [.05, .235]], 12), paint(32, 6, ['#d8dbe2', '#ffffff'], (g, w, h) => fill(g, w, h, '#ffffff', '#ffffff', '#d8dbe2'))],
    knot: [loft([[-.07, .035, .025], [.04, .065, .04]], 4), paint(8, 6, ['#a81f16', '#d8321f', '#f25a3c'], (g, w, h) => fill(g, w, h, '#f25a3c', '#a81f16'), { recolour: tie })],
    tie: [loft([[-.56, .008], [-.46, .11, .018], [-.05, .05, .018], [0, .035, .018]], 4),
      paint(24, 24, ['#a81f16', '#d8321f', '#f25a3c', '#ffd24a'], (g, w, h) => {
        fill(g, w, h, '#d8321f', '#d8321f');
        g.strokeStyle = '#ffd24a'; g.lineWidth = 1.6;
        for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(-2, i * 8); g.lineTo(w + 2, i * 8 + 12); g.stroke(); }
      }, { recolour: tie, grain: 6 })],
    wing: [WING,
      paint(56, 40, grey, (g, w, h) => {
        fill(g, w, h, '#abb8c9', '#8f9db4', '#8f9db4');
        feathers(g, w, h * .5, '#74829b', 7, 5, 5);
        g.fillStyle = '#3f4a60';
        g.fillRect(0, h * .44, w, 3); g.fillRect(0, h * .58, w, 3); g.fillRect(0, h * .76, w, h);
        g.fillStyle = '#74829b';
        for (let x = 0; x < w; x += 7) g.fillRect(x, h * .66, 1.2, h);
      }, { recolour: coat })],
    tail: [loft([[-.52, .25, .02], [-.4, .24, .03], [0, .12, .08]], 6),
      paint(32, 20, grey, (g, w, h) => {
        fill(g, w, h, '#8f9db4', '#8f9db4');
        g.fillStyle = '#3f4a60'; g.fillRect(0, h * .62, w, h * .24);
        g.fillStyle = '#ccd6de'; g.fillRect(0, h * .86, w, h);
      }, { recolour: coat })],
    thigh: [loft([[-.44, .07], [-.34, .1], [-.14, .165, .175], [.06, .17, .18]], 9),
      paint(36, 18, grey, (g, w, h) => { fill(g, w, h, '#8f9db4', '#74829b', '#58657d'); feathers(g, w, h, '#58657d', 6, 5, 3); }, { recolour: coat })],
    knee: [loft([[-.08, .035], [0, .083, .088], [.08, .035]], 8), bare],
    shin: [loft([[-.3, .052], [-.12, .06, .066], [0, .06]], 8), bare],
    sock: [loft([[-.5, .066], [-.44, .066], [-.27, .078], [-.22, .072]], 8),
      paint(20, 12, ['#c9ccd6', '#ffffff', '#d8321f'], (g, w, h) => {
        fill(g, w, h, '#ffffff', '#ffffff', '#c9ccd6');
        g.fillStyle = '#d8321f'; g.fillRect(0, 2, w, 1); g.fillRect(0, 4, w, 1);
      }, { recolour: ['#c9ccd6', '#ffffff', accent[1]], grain: 4 })],
    sole: [loft([[-SOLE, .105, .215, 0, .07], [-.085, .112, .228, 0, .07]], 10), paint(24, 4, ['#cfd2da', '#ffffff'], (g, w, h) => fill(g, w, h, '#ffffff', '#cfd2da'))],
    shoe: [loft([[-.085, .102, .21, 0, .066], [-.03, .098, .19, 0, .052], [.03, .083, .125, 0, -.008], [.08, .075, .088, 0, -.03]], 10),
      paint(36, 14, ['#8f170f', '#c42a1a', '#e8472c', '#ffffff'], (g, w, h) => {
        fill(g, w, h, '#e8472c', '#c42a1a', '#8f170f');
        g.fillStyle = '#ffffff'; g.fillRect(w * .2, h * .45, 5, 2); g.fillRect(w * .67, h * .45, 5, 2); g.fillRect(w / 2 - 2, h * .2, 4, 1); g.fillRect(w / 2 - 2, h * .42, 4, 1);
      }, { recolour: shoe, grain: 5 })]
  };
};

const JOINTS = {
  hips: [null, 0, 1, 0], torso: ['hips', 0, 0, 0], neck: ['torso', 0, .7, .28], head: ['neck', 0, .43, .03],
  ...cordJoints('torso'), air: ['torso', 0, 0, 0],
  scarf: BACK, tie: ['torso', 0, .66, .56], tail: ['torso', 0, -.08, -.28],
  wingL: ['torso', .41, .6, .1], wingR: ['torso', -.41, .6, .1],
  hipL: ['hips', .19, 0, 0], kneeL: ['hipL', 0, -THIGH, 0], ankleL: ['kneeL', 0, -SHIN, 0],
  hipR: ['hips', -.19, 0, 0], kneeR: ['hipR', 0, -THIGH, 0], ankleR: ['kneeR', 0, -SHIN, 0]
};

const SMALL = .075;   /* the book of lap.js, while it is in his bag */
export function pigeon(style = 0) {
  const kit = art(plumage(style)), bag = bagParts(), scarf = scarfParts(), part = (joint, name, x = 0, y = 0, z = 0, rx = 0) => [joint, ...kit[name], pose(x, y, z, 0, 1, rx)];
  const air = airParts(), brass = whistleParts().filter((part, i) => i !== NAPE);
  const r = rig(JOINTS, [
    ...air, ...brass,
    part('torso', 'torso', 0, .3, 0, .62), part('torso', 'collar', 0, .7, .285, .3), part('neck', 'neck'),
    part('head', 'head'), part('head', 'beak', 0, -.045, .215, 98 * RAD), part('head', 'cere', 0, .015, .265),
    part('tie', 'knot'), part('tie', 'tie', 0, -.05), part('tail', 'tail'), part('wingL', 'wing'), part('wingR', 'wing'),
    ...['L', 'R'].flatMap(s => [part('hip' + s, 'thigh'), part('knee' + s, 'knee'), part('knee' + s, 'shin'), part('knee' + s, 'sock'), part('ankle' + s, 'sole'), part('ankle' + s, 'shoe')]),
    ...bag.map(([s, picture]) => ['torso', s, picture]), ...scarf
  ]);
  const j = r.joints, wings = [j.wingL, j.wingR], legs = ['L', 'R'].map(s => ({ hip: j['hip' + s], knee: j['knee' + s], ankle: j['ankle' + s] }));
  const spine = [j.hips, j.torso, j.neck, j.head], top = new THREE.Matrix4();

  /* Air and whistle at the beginning, bag and scarf at the end. Any combination still takes just two draws. */
  const size = ps => ps.reduce((n, [s]) => n + s.pos.length / 3, 0), all = r.triangles * 3, knit = size(scarf.map(([, s]) => [s])), whole = all - knit, own = size(bag);
  const breath = size(air.map(([, s]) => [s])), bare = breath + size(brass.map(([, s]) => [s]));
  let packed = false, warm = false, worn = false, puff = false, book = null, away = 0;
  const wear = () => {
    const start = !worn ? bare : puff ? 0 : breath, end = warm ? all : packed ? whole : whole - own;
    r.body.geometry.setDrawRange(start, end - start);
    const ink = Math.max(start, breath);   /* the strokes of air stay white from either side */
    r.line.geometry.setDrawRange(ink, end - ink);
  };
  r.whistle = yes => { worn = !!yes; wear(); };
  r.reads = b => { book = b; b.scale.setScalar(SMALL); };
  r.bag = yes => { packed = !!yes; wear(); };
  r.scarf = yes => { warm = !!yes; wear(); };
  wear();

  /** Take a pose from moves.js. The legs are bent so that each foot ends up where the pose wants it. */
  r.strike = q => {
    const reach = q.reach ?? 1, shift = q.shift ?? 0, splay = (q.splay ?? 0) * RAD;
    j.hips.position.set(q.side ?? 0, q.hips, shift);
    j.torso.rotation.set(q.lean * RAD, q.twist * RAD, q.roll * RAD);
    j.torso.scale.set(1 / Math.sqrt(q.squash), q.squash, 1 / Math.sqrt(q.squash));
    j.neck.rotation.set((q.headX - q.lean + q.bob * 160) * RAD, (q.headY - q.twist) * RAD, -q.roll * RAD);
    j.neck.scale.y = reach;
    j.head.position.z = .03 + q.bob;
    j.head.rotation.x = -q.bob * 160 * RAD;
    j.head.scale.y = 1 / reach;
    if (puff !== !!q.puff) { puff = !!q.puff; wear(); }
    /* Never all of it at once, also where the film is cut short. */
    const out = r.slung ? 1 : book?.parent === r.root ? Math.min(1, (book.scale.x - SMALL) / (1 - SMALL)) : 0;
    away += Math.max(-.25, Math.min(.25, out - away));
    if (worn) whistlePose(j, q, warm, away);
    else j.tie.rotation.set(-(q.tie + q.lean * .6) * RAD, 0, 0);
    j.scarf.rotation.set((5 + Math.max(0, q.tie) * .62 - q.lean * .3) * RAD, 0, q.roll * -.6 * RAD);
    j.tail.rotation.x = q.tail * RAD;
    wings.forEach((w, i) => w.rotation.set(-q.swing[i] * RAD, 0, (i ? -1 : 1) * q.flare[i] * RAD));
    legs.forEach((l, i) => {
      const f = q.feet[i], z = f.z - shift, dy = q.hips - f.y, d = Math.min(Math.hypot(z, dy), THIGH + SHIN - .002);
      const hip = Math.atan2(z, dy) + Math.acos((THIGH ** 2 + d * d - SHIN ** 2) / (2 * THIGH * d));
      const knee = Math.PI - Math.acos((THIGH ** 2 + SHIN ** 2 - d * d) / (2 * THIGH * SHIN));
      l.hip.rotation.set(-hip, 0, (i ? -1 : 1) * splay);
      l.knee.rotation.x = knee;
      l.ankle.rotation.x = f.pitch * RAD + hip - knee;
    });
  };
  /** Where the top of the head is after the last strike, in the pigeon's own units: fills `to` (a Vector3).
      Returns how far the head is tipped forwards, in radians. */
  r.crown = to => {
    for (const b of spine) b.updateMatrix();
    top.multiplyMatrices(j.hips.matrix, j.torso.matrix).multiply(j.neck.matrix).multiply(j.head.matrix);
    to.set(0, CROWN, 0).applyMatrix4(top);
    return Math.atan2(top.elements[6], top.elements[5]);
  };
  return r;
}
