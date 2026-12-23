/* Γιαγιά Περιστέρα: forty years a postwoman, now on the arm of the lamp post that everybody passes under, knitting something that has
   no end. The lamp is part of the yard, she is not solid and nobody can reach her. The bag hangs from her lantern until she drops it.
     addLamp(b)       what never moves, into the yard's batch: the post, its arm, the lantern, her cushion, her basil
     createGranny()   { root, name, voice, talk(yes), point(secs), has(yes), drop(to, done), update(dt, time, who) }
       talk: her beak moves   point: a wing towards the door with the light   has: is the bag still on the lantern?
       drop: kicks it off. It falls on `to` ({ x, y, z }, may be walking), and then done() */
import * as THREE from 'three';
import { POSES } from '../config.js';
import { flat } from '../engine/batch.js';
import { rig } from '../engine/rig.js';
import { feathers, fill, sheet } from '../engine/paint.js';
import { loft, pose, shape } from '../engine/shapes.js';
import { INK } from '../engine/ink.js';
import { pouch } from '../player/bag.js';
import { LAMP, SPAWN } from './layout.js';
import { C } from './palette.js';
import { TAU, crate, pack, paint, part, pipe, tones } from './kit.js';

const RAD = Math.PI / 180, S = .68;
/** The middle of the lantern, and where she sits. */
const LANTERN = { x: LAMP.x - LAMP.arm, y: 2.36, z: LAMP.z }, SEAT = { x: LAMP.x - .46, y: LAMP.y + .1, z: LAMP.z };
const YAW = Math.atan2(SPAWN.x - SEAT.x, SPAWN.z - SEAT.z);

/* ---------- The lamp ---------- */

export function addLamp(b) {
  const iron = tones(C.green, .55, .8, 1.05, 1.4), glow = ['#ffd45e', '#ffe89a', '#fff6cf'], P = {};
  P.iron = paint(8, 16, iron, (g, w, h) => { fill(g, w, h, iron[2], iron[1], iron[1], iron[0]); g.fillStyle = iron[3]; g.fillRect(2, 0, 1.2, h); }, { grain: 7 });
  P.glass = paint(12, 14, [...glow, iron[1]], (g, w, h) => { fill(g, w, h, glow[1], glow[2], glow[1], glow[0]); g.fillStyle = iron[1]; g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h); g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1); }, { grain: 5 });
  P.cushion = paint(24, 8, ['#a82a45', '#d8465e', '#ffd24a'], (g, w, h) => { fill(g, w, h, '#d8465e', '#a82a45'); g.fillStyle = '#ffd24a'; for (let x = 1; x < w; x += 6) g.fillRect(x, 3, 2, 2); }, { grain: 8 });
  P.pot = paint(16, 10, ['#8a4326', '#b8603a', '#dc8656'], (g, w, h) => { fill(g, w, h, '#dc8656', '#b8603a', '#8a4326'); g.fillStyle = '#8a4326'; g.fillRect(0, 2.4, w, .8); }, { grain: 8 });
  P.basil = paint(20, 14, ['#3f6b22', '#5d8f30', '#86bd48', '#b4dc6c'], (g, w, h) => { fill(g, w, h, '#86bd48', '#5d8f30', '#3f6b22'); feathers(g, w, h, '#b4dc6c', 4, 3, 1); }, { grain: 20 });
  const { map, at } = pack(P, 64), material = flat(map), { x, z, r, h, y, arm } = LAMP, put = (s, o) => b.add(s, material, { line: true, ...o });
  material.name = 'lamp';
  put(pipe([[x, 0, z, r * 2.1], [x, .16, z, r * 1.9], [x, .34, z, r * 1.1], [x, 1.6, z, r], [x, h - .1, z, r * .8], [x, h, z, r * 1.5], [x, h + .12, z, .02]], 6, at.iron));
  /* The arm, and under it the scroll that holds it. */
  put(pipe([[x, y, z, .045], [x - arm, y, z, .04]], 4, at.iron));
  put(pipe([[x - .05, y - .52, z, .028], [x - .2, y - .42, z, .028], [x - .34, y - .22, z, .028], [x - .42, y, z, .028]], 3, at.iron, { ends: [null, null] }));
  const { x: a, y: m } = LANTERN;
  put(pipe([[a, y, z, .02], [a, m + .2, z, .02]], 4, at.iron, { ends: [null, null] }));
  put(wear6(loft([[-.2, .1], [.16, .16]], 6, true), at.glass), { at: pose(a, m, z), lit: false });
  put(wear6(loft([[.16, .2], [.2, .19], [.29, .05], [.32, .02]], 6, true), at.iron), { at: pose(a, m, z) });
  put(wear6(loft([[-.24, .06], [-.2, .12]], 6, true), at.iron), { at: pose(a, m, z) });
  put(crate(-.25, .25, 0, .09, -.21, .21, { all: at.cushion }), { at: pose(SEAT.x, y + .04, z, YAW) });
  /* The basil, tied to the post with wire. */
  put(wear6(loft([[0, .1], [.17, .14], [.2, .15]], 6), at.pot), { at: pose(x + .02, 2.02, z + .25) });
  put(wear6(loft([[.17, .1], [.26, .2], [.4, .19], [.5, .1]], 6), at.basil), { at: pose(x + .02, 2.02, z + .25) });
  put(crate(-.12, .12, 0, .025, -.02, .3, { all: part(at.iron, 0, 0, 1, .3) }), { at: pose(x, 2.13, z), line: false });

  function wear6(s, [u0, v0, u1, v1]) { return { ...s, uv: s.uv.map((v, i) => i % 2 ? v0 + (v1 - v0) * v : u0 + (u1 - u0) * v) }; }
}

/* ---------- Herself ---------- */

const GREY = ['#5c5f6e', '#7d8191', '#a0a3b0', '#c0c2ca', '#dcdce0'];
function art() {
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
    knitting: [crate(-.17, .17, -1.18, 0, -.02, .02, [0, 0, 1, 1]), paint(16, 56, ['#a8641c', '#e0a030', '#f4c860', '#6fb4d8', '#fff2cf'], (g, w, h) => {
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
  g.root.scale.setScalar(S); g.root.position.set(SEAT.x, SEAT.y - .02, SEAT.z); g.root.rotation.y = YAW;

  /* The bag on the lantern: the same as the one on the pigeon, hanging from its strap. */
  const strap = pipe([[-.27, .16, 0, .022], [-.12, .52, 0, .022], [0, .68, 0, .022], [.12, .52, 0, .022], [.27, .16, 0, .022]], 4, [0, 0, 1, 1]);
  const bag = rig({ bag: [null, 0, 0, 0] }, [...pouch().map(([s, picture]) => ['bag', s, picture]), ['bag', strap, pouch()[1][1]]], { line: .02, tall: 1 });
  bag.root.scale.setScalar(.72); bag.root.rotation.y = YAW + .35;
  const hook = { x: LANTERN.x, y: LANTERN.y - .24 - .49, z: LANTERN.z };

  /* The light it throws on the ground, though the sun has not set. */
  const c = sheet(32, 32), q = c.getContext('2d'), r = q.createRadialGradient(16, 16, 1, 16, 16, 16);
  r.addColorStop(0, 'rgb(150,104,36)'); r.addColorStop(.45, 'rgb(104,68,20)'); r.addColorStop(1, '#000'); q.fillStyle = r; q.fillRect(0, 0, 32, 32);
  const map = new THREE.CanvasTexture(c); map.magFilter = THREE.NearestFilter;
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  pool.position.set(LANTERN.x, .02, LANTERN.z); pool.renderOrder = 1;

  const root = new THREE.Group(); root.name = 'granny'; root.add(g.root, bag.root, pool);
  const j = g.joints, FALL = .42;
  let talking = false, pointing = 0, kick = 0, clock = 1, pose16 = 0, turn = 0, falling = null;
  const strike = (time, who) => {
    const n = pose16++, beat = n % 8, stitch = [0, 1, 2, 1, 0, -1, -2, -1][beat], pause = n % 90 > 74;   /* now and then she looks up from it */
    const dx = who.x - SEAT.x, dz = who.z - SEAT.z, off = Math.atan2(Math.sin(Math.atan2(dx, dz) - YAW), Math.cos(Math.atan2(dx, dz) - YAW));
    const see = talking || pause || kick > 0, want = see ? Math.max(-1.2, Math.min(1.2, off)) : 0;
    turn += (want - turn) * .45;
    const nod = talking ? [0, -7, 3, -4][n % 4] : 0;
    j.body.rotation.set(.05, turn * .2, .02 * Math.sin(time * 1.7)); j.body.scale.y = 1 + .012 * Math.sin(time * 2.2);
    j.neck.rotation.x = .12; j.head.rotation.set((see ? 16 : 30) * RAD + nod * RAD, turn * .8, talking ? .06 * Math.sin(n) : 0, 'YXZ');
    j.needleL.rotation.set(0, 0, pointing > 0 ? 0 : stitch * .16); j.needleR.rotation.set(0, 0, pointing > 0 ? 0 : -stitch * .16); j.hands.position.y = .02 + (pointing > 0 ? 0 : .012 * Math.abs(stitch));
    j.wingL.rotation.set(-64 * RAD + stitch * .05, 0, -22 * RAD);
    if (pointing > 0) j.wingR.rotation.set((-96 + (n % 4 < 2 ? 4 : -4)) * RAD, 26 * RAD, 0); else j.wingR.rotation.set(-64 * RAD - stitch * .05, 0, 22 * RAD);
    j.cloth.rotation.set(.04 * Math.sin(time * 1.3), 0, .05 * Math.sin(time * 1.1 + 1));
    const swing = .12 * Math.sin(time * 2.1);
    j.legL.rotation.x = -.25 + swing - (kick > 0 ? 1.1 : 0); j.legR.rotation.x = -.25 - swing;
  };
  return {
    root, name: 'Γιαγιά Περιστέρα', voice: 'peristera', at: { x: SEAT.x, y: SEAT.y, z: SEAT.z },
    talk(yes) { talking = !!yes; },
    point(secs = 3) { pointing = secs; },
    has(yes) { bag.root.visible = !!yes; if (yes) falling = null; },
    drop(to, done) { if (!bag.root.visible || falling) return; kick = .5; falling = { to, done, t: 0, far: Math.hypot(to.x - hook.x, to.z - hook.z) }; },
    get falling() { return !!falling; },
    update(dt, time, who) {
      pointing -= dt; kick -= dt; clock += dt * POSES;
      if (clock >= 1) { clock %= 1; strike(time, who); }
      if (falling) {
        /* It follows whoever it was meant for. */
        const f = falling, u = Math.min(1, (f.t += dt) / (FALL + f.far * .045)), y = f.to.y + .75;
        bag.root.position.set(hook.x + (f.to.x - hook.x) * u, hook.y + (y - hook.y) * u * u + Math.min(1.2, f.far * .16) * 4 * u * (1 - u), hook.z + (f.to.z - hook.z) * u);
        bag.root.rotation.z = u * f.far * .9;
        if (u >= 1) { falling = null; bag.root.visible = false; bag.root.rotation.z = 0; f.done?.(); }
      } else if (bag.root.visible) { bag.root.position.set(hook.x, hook.y, hook.z); bag.root.rotation.z = .07 * Math.sin(time * 1.6); }
    }
  };
}
