/* Γιαγιά: the player's grandmother, who built the machines of the country before the Omniscient came. In the yard she sits on the kerb of the
   bed with the big trees, where an old lady would sit: in the shade, at the height of your eyes, knitting something that has no end. Her
   basket of wool stands on one side of her and the player's bag on the other, until she hands it over. Where she sits is GRANNY in
   layout.js, and there she is solid. On her feet, in the country, she is role('granny') of src/people/cast.js.
     addSeat(b)       what never moves, into the yard's batch: her cushion, the basket, the wool
     createGranny()   { root, name, voice, at, talk(yes), here(yes), has(yes), offer(yes), give(to, done), giving, busy, update(dt, time, who) }
       talk: her beak moves   here: she sits there, or has left for the village and only her wool is there
       has: is the bag still beside her?   offer: she holds it out, until told otherwise or until it is taken
       give: it goes to `to` ({ x, y, z }, may be walking), and then done()   busy: her wings are not free to knit */
import * as THREE from 'three';
import { POSES } from '../config.js';
import { flat } from '../engine/batch.js';
import { rig } from '../engine/rig.js';
import { feathers, fill } from '../engine/paint.js';
import { loft, pose, shape } from '../engine/shapes.js';
import { INK } from '../engine/ink.js';
import { pouch } from '../player/bag.js';
import { GRANNY, KERB, unseat } from './layout.js';
import { TAU, crate, pack, paint, pipe } from './kit.js';

const RAD = Math.PI / 180, S = .85, CUSHION = .08;
/** Where she sits: the top of her cushion on the kerb. And where the player's bag waits, standing on the same kerb. */
const SEAT = { x: GRANNY.x, y: KERB + CUSHION, z: GRANNY.z }, YAW = GRANNY.yaw, REST = { x: GRANNY.bag.x, y: KERB + .15, z: GRANNY.bag.z };
/** Where she holds it out: ahead of her, on the side it stood on. */
const OUT = { x: SEAT.x + Math.sin(YAW) * .8 + Math.cos(YAW) * .6, y: SEAT.y + 1.06, z: SEAT.z + Math.cos(YAW) * .8 - Math.sin(YAW) * .6 };

/* ---------- Her corner of the kerb ---------- */

export function addSeat(b) {
  const P = {}, wicker = ['#7a4f24', '#a9753a', '#d2a15a'];
  P.cushion = paint(24, 8, ['#a82a45', '#d8465e', '#ffd24a'], (g, w, h) => { fill(g, w, h, '#d8465e', '#a82a45'); g.fillStyle = '#ffd24a'; for (let x = 1; x < w; x += 6) g.fillRect(x, 3, 2, 2); }, { grain: 8 });
  P.basket = paint(24, 12, wicker, (g, w, h) => { fill(g, w, h, wicker[2], wicker[1], wicker[0]); g.fillStyle = wicker[0]; for (let y = 2; y < h; y += 4) for (let x = (y % 8 ? 0 : 3); x < w; x += 6) g.fillRect(x, y, 3, 1.4); g.fillRect(0, 0, w, 1.6); }, { grain: 8 });
  /* The same two colours as what she knits: ochre for a, blue for b. And one of cream, for the stitches. */
  const ball = (name, dark, mid, light) => { P[name] = paint(12, 12, [dark, mid, light], (g, w, h) => { fill(g, w, h, light, mid, dark); g.strokeStyle = dark; g.lineWidth = 1; for (let i = -h; i < w; i += 4) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } }, { grain: 6 }); };
  ball('ochre', '#a8641c', '#e0a030', '#f4c860'); ball('blue', '#3d7fa6', '#6fb4d8', '#a8d8ee'); ball('cream', '#c9ab74', '#f1e2bd', '#fff2cf');
  const { map, at } = pack(P, 64), material = flat(map), put = (s, o) => b.add(s, material, { line: true, ...o });
  material.name = 'granny seat';
  const wear = (s, [u0, v0, u1, v1]) => ({ ...s, uv: s.uv.map((v, i) => i % 2 ? v0 + (v1 - v0) * v : u0 + (u1 - u0) * v) });
  put(crate(-.3, .3, 0, CUSHION, -.24, .24, { all: at.cushion }), { at: pose(SEAT.x, KERB, SEAT.z, YAW) });
  /* A ball of wool is the size of a fist: three rings and no outline of its own, so that all of them cost less than the lantern did. */
  const { x, z } = GRANNY.wool, wool = loft([[-.085, .035], [0, .092], [.085, .035]], 5);
  put(wear(loft([[0, .15], [.17, .2], [.2, .21]], 6), at.basket), { at: pose(x, KERB, z, YAW) });
  put(wear(wool, at.ochre), { at: pose(x - .05, KERB + .2, z + .04, .4), line: false });
  put(wear(wool, at.blue), { at: pose(x + .08, KERB + .19, z - .05, 1.9, 1, .5), line: false });
  /* One has rolled out, as far as its thread lets it. */
  put(wear(wool, at.cream), { at: pose(x - .26, KERB + .085, z + .16, .8, 1, 1.2), line: false });
}

/* ---------- Herself ---------- */

const GREY = ['#5c5f6e', '#7d8191', '#a0a3b0', '#c0c2ca', '#dcdce0'];
/** Her shapes and her pictures, in her own units: [shape, picture] by name. src/people/peristera.js stands the same ones on their feet. */
export function art() {
  const knit = ['#4a2467', '#6b3a8e', '#8d57b4', '#b586d6'];
  return {
    body: [loft([[-.5, .12], [-.42, .36, .34], [-.14, .53, .49], [.16, .5, .46], [.4, .34, .32]], 9),
      paint(64, 32, GREY, (g, w, h) => { fill(g, w, h, '#c0c2ca', '#a0a3b0', '#7d8191'); g.fillStyle = '#dcdce0'; g.beginPath(); g.ellipse(w / 2, h * .55, w * .15, h * .4, 0, 0, TAU); g.fill(); feathers(g, w, h, '#7d8191', 7, 5, 3); })],
    shawl: [loft([[-.02, .57, .55], [.2, .55, .51], [.46, .33, .32], [.6, .19, .19]], 9),
      paint(72, 24, knit, (g, w, h) => {
        fill(g, w, h, '#8d57b4', '#6b3a8e');
        g.strokeStyle = '#b586d6'; g.lineWidth = 1; for (const y of [5, 10, 15]) { g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, y + (x / 4 % 2 ? 1.6 : -1.6)); g.stroke(); }
        g.fillStyle = '#4a2467'; for (let x = 0; x < w; x += 4) g.fillRect(x, h - 4, 2, 4);
      }, { grain: 9 })],
    neck: [loft([[-.1, .2], [.16, .15]], 7), paint(28, 8, ['#4d6d68', '#6e9a8a', '#8f7ab0'], (g, w, h) => fill(g, w, h, '#6e9a8a', '#8f7ab0', '#4d6d68'), { grain: 18 })],
    head: [loft([[-.2, .08, .09], [-.13, .19, .21], [0, .235, .26], [.1, .22, .245], [.19, .1, .12]], 9), paint(48, 22, GREY, (g, w, h) => fill(g, w, h, '#dcdce0', '#c0c2ca', '#a0a3b0', '#7d8191'))],
    bun: [loft([[-.1, .05], [-.01, .12], [.1, .06]], 6), paint(20, 10, GREY, (g, w, h) => { fill(g, w, h, '#dcdce0', '#c0c2ca'); feathers(g, w, h, '#7d8191', 5, 3, 1); })],
    beak: [loft([[0, .07, .062], [.12, .055, .048], [.26, .008, .008, 0, .03]], 5), paint(12, 10, ['#8a5a4a', '#b5785c', '#d99a74'], (g, w, h) => fill(g, w, h, '#8a5a4a', '#b5785c', '#d99a74'))],
    cere: [loft([[-.045, .04], [.03, .04]], 5), paint(8, 6, ['#d9d3c8', '#ffffff'], (g, w, h) => fill(g, w, h, '#ffffff', '#d9d3c8'))],
    /* A round glass with her eye in it. The picture lies flat on the disc. */
    glass: [shape(tri => {
      const n = 8, R = .15, p = (a, r, z) => [Math.sin(a) * r, Math.cos(a) * r, z, .5 + Math.sin(a) * .5 * r / R, .5 + Math.cos(a) * .5 * r / R];
      for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; tri(p(0, 0, .035), p(b, R, .03), p(a, R, .03)); tri(p(a, R, 0), p(a, R, .03), p(b, R, .03)); tri(p(a, R, 0), p(b, R, .03), p(b, R, 0)); }
    }), paint(18, 18, ['#d99a35', '#ffd98a', '#eaf4f4', '#ffffff', INK, '#ff9d1e'], (g, w, h) => {
      const disc = (r, c, x = w / 2, y = h / 2) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
      disc(9.4, '#d99a35'); disc(6.9, '#eaf4f4'); disc(4.3, '#ff9d1e'); disc(2.9, INK); disc(1, '#ffffff', w / 2 - 1.2, h / 2 - 1.4);
      g.fillStyle = '#a0a3b0'; g.beginPath(); g.arc(w / 2, h / 2, 6.9, Math.PI * 1.12, Math.PI * 1.88); g.fill();
    }, { grain: 0 })],
    wing: [loft([[-.86, .02, .03, 0, -.16], [-.6, .06, .14, 0, -.1], [-.25, .085, .2, 0, -.03], [.02, .05, .1]], 6), paint(40, 28, GREY, (g, w, h) => { fill(g, w, h, '#c0c2ca', '#a0a3b0'); feathers(g, w, h * .5, '#7d8191', 7, 5, 4); g.fillStyle = '#5c5f6e'; g.fillRect(0, h * .56, w, 2); g.fillRect(0, h * .72, w, h); })],
    leg: [loft([[-.42, .05], [0, .075]], 5), paint(12, 10, ['#b04a34', '#d8694a', '#ee8a63'], (g, w, h) => fill(g, w, h, '#ee8a63', '#d8694a'))],
    ring: [loft([[-.03, .08], [.03, .08]], 5), paint(12, 4, ['#a9701f', '#d99a35', '#ffd98a'], (g, w, h) => fill(g, w, h, '#ffd98a', '#a9701f'))],
    slipper: [loft([[-.06, .1, .2, 0, .08], [.02, .1, .19, 0, .07], [.07, .07, .1, 0, .12]], 6), paint(24, 10, ['#8f170f', '#c42a1a', '#e8472c', '#fff2cf'], (g, w, h) => { fill(g, w, h, '#e8472c', '#c42a1a'); g.fillStyle = '#fff2cf'; g.beginPath(); g.arc(w / 2, 3, 2.6, 0, TAU); g.fill(); }, { grain: 5 })],
    needle: [pipe([[0, -.3, 0, .014], [0, .24, 0, .014], [0, .27, 0, .032]], 3, [0, 0, 1, 1]), paint(4, 8, ['#8a8f99', '#dfe3ea'], (g, w, h) => fill(g, w, h, '#dfe3ea', '#8a8f99'))],
    /* What she knits: as long as it has got. */
    knitting: [crate(-.17, .17, -.8, 0, -.02, .02, [0, 0, 1, 1]), paint(16, 40, ['#a8641c', '#e0a030', '#f4c860', '#6fb4d8', '#fff2cf'], (g, w, h) => {
      /* ochre is a, blue is b. She reads as she knits: every a comes right after a b */
      const rows = ['#6fb4d8', '#6fb4d8', '#e0a030', '#6fb4d8', '#e0a030']; for (let y = 0, i = 0; y < h; y += 5, i++) { g.fillStyle = rows[i % 5]; g.fillRect(0, y, w, 5); g.fillStyle = i % 5 === 2 || i % 5 === 4 ? '#a8641c' : '#fff2cf'; for (let x = i % 2 ? 0 : 2; x < w; x += 4) g.fillRect(x, y + 3, 2, 1); }
    }, { grain: 7 })]
  };
}
const JOINTS = {
  body: [null, 0, .5, 0], neck: ['body', 0, .56, .12], head: ['neck', 0, .3, .05], wingL: ['body', .42, .42, .14], wingR: ['body', -.42, .42, .14],
  legL: ['body', .24, -.36, .34], legR: ['body', -.24, -.36, .34], hands: ['body', 0, .02, .62], needleL: ['hands', .07, 0, 0], needleR: ['hands', -.07, 0, 0], cloth: ['hands', .3, -.02, .02]
};

export function createGranny() {
  const kit = art(), one = (joint, name, ...at) => [joint, ...kit[name], pose(...at)];
  const lens = side => one('head', 'glass', side * .15, .03, .195, side * .62, 1);
  const g = rig(JOINTS, [
    one('body', 'body'), one('body', 'shawl', 0, 0, 0), one('neck', 'neck'), one('head', 'head'), one('head', 'bun', 0, .25, -.08), one('head', 'beak', 0, -.06, .22, 0, 1, 100 * RAD), one('head', 'cere', 0, 0, .27),
    lens(1), lens(-1), one('wingL', 'wing'), one('wingR', 'wing'),
    ...['L', 'R'].flatMap(s => [one('leg' + s, 'leg'), one('leg' + s, 'slipper', 0, -.46, 0)]), one('legL', 'ring', 0, -.26, 0),
    one('needleL', 'needle', 0, 0, 0, 0, 1, 0, .9), one('needleR', 'needle', 0, 0, 0, 0, 1, 0, -.9), one('cloth', 'knitting')
  ], { line: .02, tall: 2 });
  g.root.scale.setScalar(S); g.root.position.set(SEAT.x, SEAT.y, SEAT.z); g.root.rotation.y = YAW;

  /* The player's bag beside her: the same as the one on the pigeon, standing on the kerb with its strap fallen over it. */
  const strap = pipe([[-.27, .12, 0, .022], [-.2, .26, .05, .022], [0, .3, .1, .022], [.2, .26, .05, .022], [.27, .12, 0, .022]], 4, [0, 0, 1, 1]);
  const bag = rig({ bag: [null, 0, 0, 0] }, [...pouch().map(([s, picture]) => ['bag', s, picture]), ['bag', strap, pouch()[1][1]]], { line: .02, tall: 1 });
  bag.root.scale.setScalar(.72);

  const root = new THREE.Group(); root.name = 'granny'; root.add(g.root, bag.root);
  const j = g.joints, HAND = .5;   /* seconds for her to reach for it and hold it out */
  let talking = false, reach = 0, offering = false, hold = 0, clock = 1, pose16 = 0, turn = 0, giving = null;
  const busy = () => reach > 0 || hold > .02 || !!giving;
  const strike = (time, who) => {
    const n = pose16++, beat = n % 8, stitch = [0, 1, 2, 1, 0, -1, -2, -1][beat], pause = n % 90 > 74;   /* now and then she looks up from it */
    const dx = who.x - SEAT.x, dz = who.z - SEAT.z, off = Math.atan2(Math.sin(Math.atan2(dx, dz) - YAW), Math.cos(Math.atan2(dx, dz) - YAW));
    const see = talking || pause || busy() || Math.hypot(dx, dz) < 3.2, want = see ? Math.max(-1.2, Math.min(1.2, off)) : 0;
    turn += (want - turn) * .45;
    const nod = talking ? [0, -7, 3, -4][n % 4] : 0;
    j.body.rotation.set(.05, turn * .2, .02 * Math.sin(time * 1.7)); j.body.scale.y = 1 + .012 * Math.sin(time * 2.2);
    j.neck.rotation.x = .12; j.head.rotation.set((see ? 16 : 30) * RAD + nod * RAD, turn * .8, talking ? .06 * Math.sin(n) : 0, 'YXZ');
    const knits = busy() ? 0 : stitch;
    j.needleL.rotation.set(0, 0, knits * .16); j.needleR.rotation.set(0, 0, -knits * .16); j.hands.position.y = .02 + .012 * Math.abs(knits);
    j.wingL.rotation.set(-64 * RAD + knits * .05, 0, -22 * RAD); j.wingR.rotation.set(-64 * RAD - knits * .05, 0, 22 * RAD);
    j.cloth.rotation.set(.04 * Math.sin(time * 1.3), 0, .05 * Math.sin(time * 1.1 + 1));
    const swing = .12 * Math.sin(time * 2.1);
    /* Her legs hang over the kerb, and her slippers just reach the ground. */
    j.legL.rotation.x = -.12 + swing * .5; j.legR.rotation.x = -.12 - swing * .5;
    /* The wing on the side of the bag goes down to it and holds it out. */
    if (reach > 0) j.wingL.rotation.set(-40 * RAD, 0, (-70 - 30 * Math.sin(Math.PI * Math.min(1, reach / HAND))) * RAD);
    else if (hold > 0) j.wingL.rotation.set((-80 - 34 * hold) * RAD, 0, 40 * RAD * hold);
  };
  return {
    /* at: her head, for what is said and shown over her. */
    root, name: 'Γιαγιά', voice: 'peristera', at: { x: SEAT.x, y: SEAT.y + 1.36 * S, z: SEAT.z }, seat: SEAT,
    talk(yes) { talking = !!yes; },
    here(yes) { root.visible = !!yes; if (!yes) unseat(); },
    has(yes) { bag.root.visible = !!yes; if (yes) giving = null; },
    offer(yes) { offering = !!yes; },
    give(to, done) { if (!bag.root.visible || giving) return; reach = HAND; offering = false; giving = { from: bag.root.position.clone(), to, done, t: 0 }; },
    get giving() { return !!giving; }, get busy() { return busy(); },
    update(dt, time, who) {
      if (!root.visible) return;
      reach -= dt; hold += ((offering ? 1 : 0) - hold) * (1 - Math.exp(-dt * 9)); if (hold < .01) hold = 0;
      clock += dt * POSES;
      if (clock >= 1) { clock %= 1; strike(time, who); }
      if (giving) {
        /* Up from the kerb in a small arc and over to whoever it is for, wherever he has got to meanwhile. */
        const f = giving, u = Math.min(1, (f.t += dt) / HAND), e = u * u * (3 - 2 * u), y = f.to.y + .78;
        bag.root.position.set(f.from.x + (f.to.x - f.from.x) * e, f.from.y + (y - f.from.y) * e + .35 * 4 * u * (1 - u), f.from.z + (f.to.z - f.from.z) * e);
        bag.root.rotation.set(0, YAW + .35 + e * 1.2, 0);
        if (u >= 1) { giving = null; bag.root.visible = false; f.done?.(); }
      } else if (bag.root.visible) { bag.root.position.lerpVectors(REST, OUT, hold); bag.root.position.y += .03 * hold * Math.sin(time * 3); bag.root.rotation.set(-.12 * (1 - hold), YAW + .35 * (1 - hold), 0); }
    }
  };
}
