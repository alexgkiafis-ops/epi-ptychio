/* Ο Φρουρός της Στοάς: a large cat in a cleaner's smock and a headscarf, holding a mop the way
   a palace guard holds a halberd, on the one piece of floor that is still dry. Metres, facing +z.
     createGuard()   { root, update(dt, time, who), scold() }
     GUARD_SAYS      what it has noticed about the pile of desks, one line for each of its steps (layout.js, STEPS) */
import * as THREE from 'three';
import { POSES } from '../config.js';
import { fill } from '../engine/paint.js';
import { loft, pose, shape } from '../engine/shapes.js';
import { rig } from '../engine/rig.js';
import { INK } from '../engine/ink.js';
import { spot } from '../player/avatar.js';
import { CLEANER } from './layout.js';
import { TAU, paint, tones } from './kit.js';

const RAD = Math.PI / 180;
const FUR = ['#8f4a1c', '#b9662a', '#dc8a3c', '#f0ac5c', '#f8cf8c'], CREAM = '#f7efdf', PINK = '#e8799b';
const BLUE = ['#284f8f', '#3a6cb4', '#5b8fd4', '#8ab4ea'], EYE = ['#c9b21e', '#ead83c', '#f8f08c'];

/* The head: [height above the neck, half width, half depth]. The face is painted between rows 20 and 50. */
const HEAD = [[0, .12, .11], [.05, .24, .2], [.14, .3, .24], [.26, .28, .24], [.36, .2, .19], [.42, .06, .06]];

/** Like loft(), but every corner may be pulled in or pushed out: warp(side, ring) → factor. */
function turned(rings, sides, warp) {
  const P = rings.map(([y, rx, rz = rx], j) => Array.from({ length: sides + 1 }, (_, i) => { const k = warp(i % sides, j), a = i / sides * TAU; return [-Math.sin(a) * rx * k, y, -Math.cos(a) * rz * k]; }));
  const n = rings.length - 1;
  return shape(tri => {
    for (let j = 0; j < n; j++) for (let i = 0; i < sides; i++) {
      const u = i / sides, w = (i + 1) / sides, A = [...P[j][i], u, j / n], B = [...P[j][i + 1], w, j / n], C = [...P[j + 1][i + 1], w, (j + 1) / n], D = [...P[j + 1][i], u, (j + 1) / n];
      tri(A, B, C); tri(A, C, D);
    }
    for (let i = 0; i < sides; i++) {
      tri([...P[n][i], i / sides, 1], [...P[n][i + 1], (i + 1) / sides, 1], [0, rings[n][0], 0, (i + .5) / sides, 1]);
      tri([...P[0][i + 1], (i + 1) / sides, 0], [...P[0][i], i / sides, 0], [0, rings[0][0], 0, (i + .5) / sides, 0]);
    }
  });
}

function art() {
  const face = paint(128, 56, [...FUR, CREAM, '#d8c8b0', ...EYE, INK, '#5a2c10'], (g, w, h) => {
    fill(g, w, h, FUR[3], FUR[2], FUR[2], FUR[1]);
    /* tabby bars everywhere but the face */
    g.fillStyle = FUR[1];
    for (const x of [4, 13, 22, 31, 97, 106, 115, 124]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, 0); g.lineTo(x + 1.6, 34); g.lineTo(x - 1, 30); g.fill(); }
    for (const s of [-1, 1]) for (const [y, len] of [[32, 9], [37, 12], [42, 9]]) { g.beginPath(); g.moveTo(64 + s * 34, y); g.lineTo(64 + s * (34 - len), y + 1.4); g.lineTo(64 + s * 34, y + 3); g.fill(); }
    g.fillStyle = FUR[0]; for (const x of [58, 63.2, 68.4]) g.fillRect(x, 0, 2, 19);
    /* pale round the mouth, and the jowls */
    g.fillStyle = FUR[4]; g.beginPath(); g.ellipse(64, 43, 19, 10, 0, 0, TAU); g.fill();
    g.fillStyle = CREAM; g.beginPath(); g.ellipse(64, 45, 12, 8.6, 0, 0, TAU); g.fill();
    g.fillStyle = '#d8c8b0'; g.beginPath(); g.ellipse(64, 53, 10, 3, 0, 0, TAU); g.fill();
    /* whiskers */
    g.strokeStyle = CREAM; g.lineWidth = .9;
    for (const s of [-1, 1]) for (const dy of [-4.6, -.4, 3.8]) { g.beginPath(); g.moveTo(64 + s * 10, 42.6 + dy * .3); g.lineTo(64 + s * 27, 42 + dy * 1.5); g.stroke(); }
    for (const s of [-1, 1]) {
      const x = 64 + s * 9.5;
      /* dark rim, the eye, a slit of a pupil */
      g.fillStyle = '#5a2c10'; g.beginPath(); g.ellipse(x, 30, 7.2, 6.2, 0, 0, TAU); g.fill();
      g.fillStyle = EYE[1]; g.beginPath(); g.ellipse(x, 30.2, 6, 5, 0, 0, TAU); g.fill();
      g.fillStyle = EYE[0]; g.beginPath(); g.ellipse(x, 32.4, 5.2, 2.8, 0, 0, Math.PI); g.fill();
      g.fillStyle = EYE[2]; g.beginPath(); g.ellipse(x - s * 2, 28, 2, 1.4, 0, 0, TAU); g.fill();
      g.fillStyle = INK; g.beginPath(); g.ellipse(x - s * .8, 30.2, 1.5, 4.6, 0, 0, TAU); g.fill();
      /* the brow comes down towards the nose: it has seen your shoes */
      g.fillStyle = '#5a2c10'; g.beginPath(); g.moveTo(x + s * 8.4, 20.6); g.lineTo(x - s * 7.4, 25); g.lineTo(x - s * 7.4, 27.6); g.lineTo(x + s * 8.4, 23.6); g.fill();
      /* a bag under it */
      g.strokeStyle = FUR[1]; g.lineWidth = 1.1; g.beginPath(); g.ellipse(x, 31.6, 7.6, 6.4, 0, .6, Math.PI - .6); g.stroke();
    }
  }, { grain: 8, after: g => { for (const s of [-1, 1]) { g.fillStyle = '#ffffff'; g.fillRect(Math.round(64 + s * 9.5 - s * 2.5) - 1, 27, 2, 1); } } });

  const muzzle = paint(40, 20, [CREAM, '#d8c8b0', PINK, '#b84a68', INK, '#5a2c10'], (g, w, h) => {
    fill(g, w, h, CREAM, CREAM, '#d8c8b0');
    g.fillStyle = PINK; g.beginPath(); g.moveTo(15.4, 3); g.lineTo(24.6, 3); g.lineTo(20, 8.2); g.fill();
    g.fillStyle = '#b84a68'; g.fillRect(16, 3, 8, 1.2);
    /* the mouth: one line, corners down */
    g.strokeStyle = '#5a2c10'; g.lineWidth = 1.5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(20, 8); g.lineTo(20, 10.6); g.moveTo(11, 14.6); g.quadraticCurveTo(15.4, 10.4, 20, 10.8); g.quadraticCurveTo(24.6, 10.4, 29, 14.6); g.stroke();
    g.fillStyle = '#5a2c10'; for (const s of [-1, 1]) for (const [x, y] of [[7, 6.6], [9.6, 9], [6.4, 10.6]]) g.fillRect(20 + s * x - .6, y, 1.3, 1.3);
  }, { grain: 4 });

  const lid = paint(16, 12, [...FUR, '#5a2c10'], (g, w, h) => { fill(g, w, h, FUR[2], FUR[2], FUR[1]); g.fillStyle = '#5a2c10'; g.fillRect(0, h - 2.6, w, 2.6); }, { grain: 6 });
  const ear = paint(24, 16, [...FUR, PINK, '#b84a68'], (g, w, h) => {
    fill(g, w, h, FUR[2], FUR[2], FUR[1]);
    g.fillStyle = '#b84a68'; g.beginPath(); g.moveTo(6, h); g.lineTo(12, 1); g.lineTo(18, h); g.fill();
    g.fillStyle = PINK; g.beginPath(); g.moveTo(8, h); g.lineTo(12, 4); g.lineTo(16, h); g.fill();
  }, { grain: 8 });

  /* A kerchief with dots and a blue hem, knotted under the chin. */
  const cloth = ['#d9d2c0', '#f4eede', '#ffffff', '#d8321f', BLUE[1]];
  const scarf = paint(64, 32, cloth, (g, w, h) => {
    fill(g, w, h, cloth[2], cloth[1], cloth[1], cloth[0]);
    g.fillStyle = cloth[3]; for (let y = 3; y < h - 4; y += 6) for (let x = (y / 6 % 2) * 4 + 2; x < w; x += 8) { g.beginPath(); g.arc(x, y, 1.5, 0, TAU); g.fill(); }
    g.fillStyle = cloth[4]; g.fillRect(0, h - 4, w, 1.6); g.fillRect(0, 13, w, 1);
    g.fillStyle = cloth[0]; g.fillRect(0, h - 1.4, w, 1.4);
  }, { grain: 6 });

  /* The smock: buttons, two pockets, a white collar, and a hem that has met a lot of bleach. */
  const smock = paint(104, 60, [...BLUE, CREAM, '#d8c8b0', '#f2c230', INK], (g, w, h) => {
    fill(g, w, h, BLUE[3], BLUE[2], BLUE[2], BLUE[1]);
    g.fillStyle = BLUE[1]; for (let x = 5; x < w; x += 13) g.fillRect(x, 16, 1.2, h);
    g.fillStyle = BLUE[0]; g.fillRect(0, h - 2.6, w, 2.6); g.fillRect(51.4, 8, 1.2, h);
    g.fillStyle = BLUE[3]; for (let i = 0; i < 9; i++) g.fillRect((i * 37) % w, h - 10 + (i * 5) % 6, 5 + i % 4, 2);
    g.fillStyle = CREAM; g.fillRect(0, 0, w, 3);
    g.beginPath(); g.moveTo(33, 0); g.lineTo(52, 15); g.lineTo(71, 0); g.lineTo(63, 0); g.lineTo(52, 9); g.lineTo(41, 0); g.fill();
    for (const y of [20, 29, 38, 47]) { g.fillStyle = CREAM; g.beginPath(); g.arc(52, y, 1.7, 0, TAU); g.fill(); g.fillStyle = BLUE[0]; g.fillRect(51.5, y - .5, 1, 1); }
    for (const x of [28, 64]) { g.fillStyle = BLUE[1]; g.fillRect(x, 36, 13, 12); g.fillStyle = BLUE[2]; g.fillRect(x + 1, 37.6, 11, 9.4); g.fillStyle = CREAM; g.fillRect(x, 35, 13, 1.8); }
    /* a sponge keeps one pocket company, a badge the other side */
    g.fillStyle = '#f2c230'; g.fillRect(66, 31, 8, 4.4);
    g.fillStyle = CREAM; g.fillRect(31, 19, 7, 8); g.fillStyle = FUR[2]; g.fillRect(33, 20.6, 3, 3); g.fillStyle = INK; g.fillRect(32, 25, 5, .8);
  }, { grain: 8 });
  const knot = paint(16, 12, cloth, (g, w, h) => { fill(g, w, h, cloth[2], cloth[1], cloth[0]); g.fillStyle = cloth[3]; g.fillRect(3, 3, 2, 2); g.fillRect(10, 6, 2, 2); g.fillStyle = cloth[4]; g.fillRect(0, h - 2, w, 1.4); }, { grain: 5 });
  const sleeve = paint(24, 12, BLUE, (g, w, h) => { fill(g, w, h, BLUE[3], BLUE[2], BLUE[1]); g.fillStyle = BLUE[0]; g.fillRect(0, h - 2, w, 2); }, { grain: 8 });
  const collar = paint(16, 4, [CREAM, '#d8c8b0'], (g, w, h) => fill(g, w, h, CREAM, '#d8c8b0'), { grain: 4 });

  const G = ['#b8436a', '#e0628c', '#f08fb0', '#fbc4d6'];
  const glove = paint(24, 16, G, (g, w, h) => {
    fill(g, w, h, G[2], G[1], G[1], G[0]);
    g.fillStyle = G[3]; g.fillRect(3, 2, 2, 8); g.fillStyle = G[0]; g.fillRect(0, 0, w, 2); g.fillRect(0, 3, w, .8);
  }, { grain: 7 });
  const paw = paint(24, 12, G, (g, w, h) => { fill(g, w, h, G[2], G[1], G[0]); g.fillStyle = G[0]; for (const x of [6, 12, 18]) g.fillRect(x, 3, 1, 7); }, { grain: 6 });
  const sock = paint(16, 16, ['#b99a7c', '#d9bc9c', '#ecd6ba'], (g, w, h) => { fill(g, w, h, '#ecd6ba', '#d9bc9c', '#d9bc9c'); g.fillStyle = '#b99a7c'; for (const y of [5, 9, 12.4]) g.fillRect(0, y, w, 1); }, { grain: 8 });
  const S = ['#5c1626', '#8a2238', '#b83a52', '#e8c9a0'];
  const slipper = paint(32, 14, S, (g, w, h) => {
    fill(g, w, h, S[2], S[1], S[0]);
    g.fillStyle = S[0]; for (let x = 0; x < w; x += 5) g.fillRect(x, 0, 1.2, h); for (const y of [4, 9]) g.fillRect(0, y, w, 1.2);
    g.fillStyle = S[3]; g.fillRect(0, 0, w, 1.6);
  }, { grain: 7 });
  const pom = paint(8, 8, ['#e8c9a0', '#fff6e0', '#c9a67c'], (g, w, h) => fill(g, w, h, '#fff6e0', '#e8c9a0', '#c9a67c'), { grain: 14 });
  const tail = paint(24, 24, [...FUR, CREAM], (g, w, h) => {
    fill(g, w, h, FUR[3], FUR[2], FUR[2]);
    g.fillStyle = FUR[1]; for (let y = 4; y < h; y += 6) g.fillRect(0, y, w, 2.6);
  }, { grain: 10 });
  const tip = paint(16, 12, [...FUR, CREAM, '#d8c8b0'], (g, w, h) => { fill(g, w, h, CREAM, CREAM, '#d8c8b0'); g.fillStyle = FUR[1]; g.fillRect(0, h - 2.6, w, 2.6); }, { grain: 8 });

  const wood = tones('#c79a58', .62, .82, 1, 1.2);
  const pole = paint(6, 24, wood, (g, w, h) => { fill(g, w, h, wood[3], wood[2], wood[2], wood[1]); g.fillStyle = wood[0]; g.fillRect(4, 0, 2, h); g.fillRect(0, 9, w, .8); g.fillRect(0, 17, w, .8); }, { grain: 7 });
  const M = ['#6a6a76', '#a09fa6', '#d6d3c8', '#f6f2e6'];
  const strands = paint(48, 28, M, (g, w, h) => {
    fill(g, w, h, M[3], M[3], M[3], M[2]);
    /* thick yarn: a light string, a dark gap, and grey where it met the floor */
    for (let x = 0; x < w; x += 4) { g.fillStyle = M[1]; g.fillRect(x + 3, 3 + (x % 3), 1, h); g.fillStyle = M[2]; g.fillRect(x + 2, 8, 1, h); }
    g.fillStyle = M[1]; g.fillRect(0, h - 7, w, 7); g.fillStyle = M[0]; for (let x = 0; x < w; x += 4) g.fillRect(x + 1, h - 4 - (x % 3), 2, 5);
  }, { grain: 7 });
  const clamp = paint(12, 6, BLUE, (g, w, h) => { fill(g, w, h, BLUE[3], BLUE[1]); g.fillStyle = BLUE[0]; g.fillRect(0, h - 1.4, w, 1.4); }, { grain: 5 });
  const spray = paint(16, 16, ['#d8f0f0', '#9fd4d8', '#5aa8b4', '#d8321f', '#ffffff'], (g, w, h) => { fill(g, w, h, '#d8f0f0', '#9fd4d8', '#5aa8b4'); g.fillStyle = '#ffffff'; g.fillRect(4, 6, 8, 6); g.fillStyle = '#d8321f'; g.fillRect(5, 8, 6, 2); }, { grain: 6 });
  const trigger = paint(8, 6, ['#a8281a', '#d8321f', '#f2604a'], (g, w, h) => fill(g, w, h, '#f2604a', '#d8321f', '#a8281a'), { grain: 5 });
  return { face, muzzle, lid, ear, scarf, knot, smock, sleeve, collar, glove, paw, sock, slipper, pom, tail, tip, pole, strands, clamp, spray, trigger };
}

/* A strip over one eye, hugging the head. It slides down to blink. */
function eyelid(side, [h0, h1]) {
  const at = (deg, y) => { const a = deg * RAD; return [Math.sin(a) * .302 * side, y, Math.cos(a) * .252]; };
  return shape(tri => {
    for (let i = 0; i < 3; i++) {
      const a = 6 + i * 13, b = a + 13, u = i / 3, w = (i + 1) / 3;
      const A = [...at(a, h0), u, 0], B = [...at(b, h0), w, 0], C = [...at(b, h1), w, 1], D = [...at(a, h1), u, 1];
      side > 0 ? (tri(A, B, C), tri(A, C, D)) : (tri(B, A, D), tri(B, D, C));
    }
  });
}

const HIPS = .62, SHOULDER = [.27, .5], UPPER = .24, FORE = .22, GRIP = .87;
const JOINTS = {
  base: [null, 0, 0, 0], hips: ['base', 0, HIPS, 0], torso: ['hips', 0, 0, 0],
  head: ['torso', 0, .62, .02], lid: ['head', 0, 0, 0], earL: ['head', .17, .34, .02], earR: ['head', -.17, .34, .02],
  armL: ['torso', SHOULDER[0], SHOULDER[1], 0], foreL: ['armL', 0, -UPPER, 0],
  armR: ['torso', -SHOULDER[0], SHOULDER[1], 0], foreR: ['armR', 0, -UPPER, 0], mop: ['foreR', 0, -FORE, 0],
  tail1: ['hips', 0, -.12, -.26], tail2: ['tail1', 0, .1, -.3]
};

function cat() {
  const A = art(), part = (joint, s, picture, m) => [joint, s, picture, m];
  /* the kerchief: one size larger than the head, pulled inside it wherever the face shows */
  const face = (i, j) => Math.abs(i - 6) <= [1, 2, 2, 2, 0, 0][j] && j > 0 && j < 4;
  const hood = turned(HEAD.map(([y, rx, rz], j) => [y + (j ? .012 : -.02), rx, rz]), 12, (i, j) => face(i, j) ? .84 : j === 0 ? 1.3 : 1.085);
  const arm = (r0, r1) => loft([[-UPPER - .02, r1], [-UPPER * .5, r0], [.02, r0 * .92]], 6);
  const parts = [
    part('torso', loft([[-.22, .36, .33], [-.2, .385, .35], [0, .365, .335], [.2, .335, .3], [.38, .285, .25], [.52, .22, .19], [.6, .125, .115]], 12), A.smock),
    part('torso', loft([[.56, .16, .15], [.63, .135, .125]], 10), A.collar),
    part('head', loft(HEAD, 12), A.face), part('head', hood, A.scarf),
    part('head', loft([[-.07, .03], [-.045, .1, .06], [0, .125, .078], [.035, .085, .062], [.058, .02]], 8), A.muzzle, pose(0, .105, .2)),
    part('head', loft([[-.04, .025], [0, .055, .045], [.04, .025]], 6), A.knot, pose(0, -.02, .21)),
    part('head', loft([[-.13, .012], [-.05, .05, .022], [.01, .028]], 4), A.knot, pose(-.035, -.045, .21, 0, 1, .25, -.42)),
    part('head', loft([[-.12, .012], [-.05, .05, .022], [.01, .028]], 4), A.knot, pose(.04, -.045, .2, 0, 1, .25, .5)),
    part('lid', eyelid(1, [0, .1]), A.lid), part('lid', eyelid(-1, [0, .1]), A.lid),
    ...['L', 'R'].map(s => part('ear' + s, loft([[-.06, .1, .05], [.02, .085, .04], [.18, .008]], 6), A.ear)),
    ...['L', 'R'].flatMap(s => [
      part('arm' + s, arm(.1, .085), A.sleeve),
      part('fore' + s, loft([[-FORE + .04, .07], [-.08, .075], [.03, .07]], 6), A.glove),
      part('fore' + s, loft([[-.09, .04, .05], [-.04, .085, .095], [.03, .08, .09], [.06, .05]], 6), A.paw, pose(0, -FORE, 0))
    ]),
    ...[1, -1].flatMap(s => [
      part('base', loft([[.06, .07], [.3, .08], [.44, .085]], 5), A.sock, pose(s * .14, 0, 0)),
      part('base', loft([[0, .095, .16, 0, .05], [.05, .1, .17, 0, .05], [.09, .085, .13, 0, .03], [.115, .05, .07, 0, 0]], 6), A.slipper, pose(s * .15, 0, .02, s * .22)),
      part('base', loft([[-.04, .02], [0, .045], [.04, .02]], 5), A.pom, pose(s * .19, .11, .13))
    ]),
    part('tail1', loft([[-.04, .05], [.06, .075], [.34, .07]], 6), A.tail, pose(0, 0, 0, 0, 1, -1.25)),
    part('tail2', loft([[-.04, .07], [.2, .065], [.34, .055]], 6), A.tail, pose(0, 0, 0, 0, 1, -.1)),
    part('tail2', loft([[0, .055], [.1, .05], [.16, .015]], 6), A.tip, pose(0, .33, .035, 0, 1, .25)),
    /* the mop, held where the hand is: GRIP below it, the rest above */
    part('mop', loft([[-GRIP, .02], [1.12, .02]], 5), A.pole),
    part('mop', loft([[1.08, .04], [1.1, .06], [1.17, .055], [1.19, .03]], 5), A.clamp),
    /* wet strings, hanging the wrong way up */
    part('mop', turned([[.68, .05], [.64, .17, .15], [.8, .18, .16], [1, .15, .14], [1.14, .09], [1.21, .03]], 10, (i, k) => k < 2 ? (i % 2 ? 1.14 : .5) + (i % 3) * .1 : k === 2 ? (i % 2 ? 1.08 : .84) : 1), A.strands),
    /* armed */
    part('torso', loft([[-.02, .04], [.1, .045], [.14, .02], [.2, .02]], 5), A.spray, pose(.37, -.02, .08, 0, 1, 0, -.12)),
    part('torso', loft([[0, .03, .02], [.05, .025, .02]], 4), A.trigger, pose(.37, .17, .12, 0, 1, 1.2))
  ];
  return rig(JOINTS, parts, { line: .02, tall: 2.9 });
}

/* ---------- Poses ---------- */

/* How it holds things. Angles in degrees: [arm forward, arm out, forearm bend, forearm twist] for each side, then the
   mop [tipped forward, tipped to its left], body lean, squash, eyes (1 wide open, 0 shut), ears (1 flat back)
   and lash (1: the tail is cross). */
const REST = { R: [20, 16, 62, 0], L: [-10, 52, 112, -80], mop: [0, 0], lean: 0, squash: 1, eyes: .62, ears: 0, lash: 0 };
const UP = { R: [58, 30, 70, 0], L: [40, 30, 100, 0], mop: [-12, 6], lean: -7, squash: 1.05, eyes: 1, ears: .5, lash: 1 };
const BAR = { R: [64, -22, 58, 0], L: [52, 8, 84, 0], mop: [14, 82], lean: 9, squash: .95, eyes: .8, ears: 1, lash: 1 };
/* Scolding, pose by pose: up, down hard, a bounce, hold, and back with a thump. About a second and a half. */
const SCOLD = [[REST, UP, .5], [UP, UP, 0], [UP, BAR, .7], [BAR, BAR, 0, -8], [BAR, BAR, 0, 5], [BAR, BAR, 0, -2], ...Array(13).fill([BAR, BAR, 0]),
  [BAR, UP, .5], [UP, REST, .4], [UP, REST, .8], [REST, REST, 0, 0, .92], [REST, REST, 0, 0, 1.03]];

const mixed = { R: [0, 0, 0, 0], L: [0, 0, 0, 0], mop: [0, 0], lean: 0, squash: 1, eyes: 0, ears: 0, lash: 0 };
function between(a, b, k) {
  for (const key in mixed) {
    if (Array.isArray(mixed[key])) for (let i = 0; i < mixed[key].length; i++) mixed[key][i] = a[key][i] + (b[key][i] - a[key][i]) * k;
    else mixed[key] = a[key] + (b[key] - a[key]) * k;
  }
  return mixed;
}

/* It stacked them, it counts them, and it does not leave the arcade to do either. */
export const GUARD_SAYS = [
  'Δεκαοχτώ θρανία σε τρία πατώματα. Τα στοίβαξα μόνη μου. Δεν ακουμπάμε.',
  'Λείπει ένα από την κορυφή. Το πήρε αυτός που γύρισε στην τάξη. Το θρανίο ακολουθεί τον φοιτητή.',
  'Δύο λείπουν. Από πάνω, όπως πρέπει. Στοίβα είναι, όχι μπουφές.',
  'Πήραν και το θρανίο με την καρέκλα μου. Από εκεί πάνω επέβλεπα τη στοά.',
  'Τέσσερα πίσω στην τάξη. Εκεί μέσα πατάνε με παπούτσια. Το ξέρω, δεν χρειάζεται να δω.',
  'Το πάνω πάτωμα τελείωσε. Μένουν δύο. Η στοά, πάντως, δεν στέγνωσε.',
  'Άρχισαν το μεσαίο. Από την άκρη, με τη σειρά. Κάποιος τους έμαθε τρόπους.',
  'Εφτά. Η στοίβα κόντυνε τόσο που τη βλέπω στα μάτια. Δεν μου αρέσει αυτό που βλέπω.',
  'Οχτώ. Αν συνεχίσουν έτσι, θα πρέπει να σφουγγαρίσω και εκεί που στέκονταν.',
  'Εννιά. Και μην κοιτάς την κάτω σειρά. Οι καρέκλες είναι ανάποδα επίτηδες.',
  'Δέκα. Στο μεσαίο έμεινε ένα θρανίο. Κάθεται εκεί πάνω σαν να μην ξέρει.',
  'Έμεινε η κάτω σειρά. Αυτή φεύγει όλη μαζί ή καθόλου: το ένα θρανίο κρατάει το άλλο.',
  'Έφυγε και η κάτω σειρά. Ένα πήγε στην τάξη, τα άλλα τα ζήτησε η Γραμματεία, για την ουρά. Ο δρόμος άνοιξε.'
].map(text => ({ who: 'Φρουρός της Στοάς', voice: 'guard', text }));

export function createGuard() {
  const r = cat(), j = r.joints, shadow = spot(1.5);
  r.root.position.set(CLEANER.x, 0, CLEANER.z);
  r.root.rotation.y = -Math.PI / 2;
  shadow.position.y = .03;
  r.root.add(shadow);
  /* It never leaves the shade of the arcade. */
  r.body.material.color.setRGB(.7, .71, .82);

  const q = new THREE.Quaternion(), want = new THREE.Quaternion(), tilt = new THREE.Euler(0, 0, 0, 'YXZ');
  let shown = -1, scoldAt = -1, asked = false, look = 0, nod = 0;
  j.foreL.rotation.order = j.foreR.rotation.order = 'YXZ';

  function strike(p, time, who) {
    const s = scoldAt < 0 ? null : SCOLD[p - scoldAt];
    if (scoldAt >= 0 && !s) scoldAt = -1;
    const h = s ? between(s[0], s[1], s[2]) : REST, shake = s?.[3] ?? 0, thump = s?.[4] ?? 1;
    const breath = Math.sin(time * 1.7), squash = h.squash * thump * (1 + breath * .012);

    /* body */
    j.hips.position.y = HIPS * (.985 + .015 * squash);
    j.hips.rotation.set(0, 0, Math.sin(time * .55) * .02);
    j.torso.rotation.set(h.lean * RAD, look * .22, 0);
    j.torso.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));

    /* head: follows whoever is near, otherwise keeps an eye on the floor */
    const dx = who ? CLEANER.x - who.x : 99, dz = who ? who.z - CLEANER.z : 0, far = Math.hypot(dx, dz);
    const aim = far < 11 ? Math.max(-1.15, Math.min(1.15, Math.atan2(dz, dx))) : Math.sin(time * .37) * .5;
    const down = far < 11 ? Math.max(-.1, Math.min(.42, Math.atan2(.35, Math.max(.6, far)) - .05)) : .16 + Math.sin(time * .23) * .06;
    look += (aim - look) * .42; nod += (down - nod) * .42;
    j.head.rotation.set(nod - h.lean * RAD * .6 + breath * .008, look * .72, Math.sin(time * .31) * .02 - look * .05);

    /* eyes: heavy lids, a blink now and then, wide open when it shouts */
    const blink = !s && (p % 61 === 7 || p % 61 === 8 || p % 97 === 40);
    j.lid.position.y = .152 + (blink ? 0 : h.eyes) * .105;
    /* ears: a twitch of one, or both flat */
    const twitch = !s && p % 43 === 11 ? 1 : 0;
    j.earL.rotation.set(-h.ears * .9, 0, -.32 - h.ears * .5 - twitch * .35);
    j.earR.rotation.set(-h.ears * .9, 0, .32 + h.ears * .5);

    /* tail: slow when bored, quick when cross */
    const wag = time * (1.25 + h.lash * 7);
    j.tail1.rotation.set(0, Math.sin(wag) * (.45 + h.lash * .25), 0);
    j.tail2.rotation.set(Math.sin(wag * .5) * .12, Math.sin(wag - 1.1) * .6 + (p % 53 < 2 ? .5 : 0), 0);

    /* arms */
    j.armR.rotation.set(-h.R[0] * RAD, 0, -h.R[1] * RAD); j.foreR.rotation.set(-h.R[2] * RAD, h.R[3] * RAD, 0);
    j.armL.rotation.set(-h.L[0] * RAD, 0, h.L[1] * RAD); j.foreL.rotation.set(-h.L[2] * RAD, h.L[3] * RAD, 0);
    /* the mop keeps its own direction whatever the arm does */
    r.root.updateMatrixWorld(true);
    j.foreR.getWorldQuaternion(q).invert();
    tilt.set(h.mop[0] * RAD, 0, -(h.mop[1] + shake) * RAD);
    want.setFromEuler(tilt).premultiply(r.root.quaternion);
    j.mop.quaternion.copy(q).multiply(want);
  }

  return {
    root: r.root, triangles: r.triangles,
    /** who: { x, y, z } of the player. The pose only changes POSES times a second. */
    update(dt, time, who) {
      const p = Math.floor(time * POSES);
      if (p === shown) return;
      shown = p;
      if (asked) { asked = false; scoldAt = p; }
      strike(p, time, who);
    },
    /** Somebody stepped on the wet floor: the mop comes down across the way. */
    scold() { asked = true; }
  };
}
