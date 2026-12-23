/* Classroom K25, Θεωρία Υπολογισμού. Its desks are outside, drying, so it is a blackboard, one forgotten chair,
   a clock that gave up, and the last of the afternoon coming in from the left. Its own light, not the yard's.
   x: -W at the windows to W. z: -D at the blackboard to D at the door. */
import * as THREE from 'three';
import { box, circle } from '../../engine/physics.js';
import { batch, flat } from '../../engine/batch.js';
import { dice, fill, sheet } from '../../engine/paint.js';
import { loft, pose } from '../../engine/shapes.js';
import { TAU, card, centred, crate, join, mix, pack, paint, part, tones, wear, write } from '../../world/kit.js';
import { C } from '../../world/palette.js';
import { furniture } from '../../world/desks.js';
import { props, wetSign } from '../../world/things.js';

const W = 5.5, D = 4.5, H = 3.2, DOOR = { w: .95, h: 2.4, deep: 1 };
const DAIS = { x: 3.4, z: -D + 1.5, h: .16 }, BOARD = { x: 2.4, y0: .98, y1: 2.38 };
const WINDOWS = [-.9, 1.1, 3.1].map(z => ({ z0: z - .75, z1: z + .75, y0: 1, y1: 2.6 }));
const CHAIR = { x: -.7, z: .6, turn: Math.PI - .5 }, SIGN = { x: 1.9, z: 2.9 };

/* The sun is low and comes from the west, a little from the south: one metre of height throws 2.4 m of light. */
const REACH = 2.4, DRIFT = [.95, -.31];
const PATCHES = WINDOWS.map(({ z0, z1, y0, y1 }) => {
  const at = (y, z) => [-W + y * REACH * DRIFT[0], z + y * REACH * DRIFT[1]];
  return [at(y0, z0), at(y0, z1), at(y1, z1), at(y1, z0)];
});
const inPatch = (x, z) => PATCHES.some(p => p.every(([ax, az], i) => { const [bx, bz] = p[(i + 1) % 4]; return (bx - ax) * (z - az) - (bz - az) * (x - ax) <= 0; }));

/* ---------- Pictures ---------- */

const CHALK = '#f0eedc', COOL = '#8f86b0';

function boardPictures() {
  /* One board, 4.8 m long, painted in one go and cut in three, because no sheet may be wider than 128. */
  const G = tones('#2f5d48', .7, .85, 1, 1.16), yellow = '#f2dc7a', pale = '#a8c2a8';
  const whole = paint(384, 112, [...G, CHALK, yellow, pale], (g, w, h) => {
    fill(g, w, h, G[2], G[2], G[1]);
    g.fillStyle = G[3]; g.globalAlpha = .6;
    for (const [x, y, rx, ry, a] of [[120, 40, 90, 24, -.08], [300, 30, 60, 18, .1], [70, 88, 60, 14, .05], [310, 86, 60, 16, -.04], [200, 70, 50, 10, 0]]) { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = G[0]; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
  }, { grain: 7, after: g => {
    const chalk = (t, x, y, o = {}, c = CHALK) => write(g, t, x, y, c, { wear: .1, ...o });
    chalk('Κ25', 16, 10, { size: 40, wear: .05 });
    g.fillStyle = CHALK; for (let x = 14; x < 76; x++) { if (x % 13 !== 5) g.fillRect(x, 43 + (x > 40 ? 1 : 0), 1, 1); if (x % 11 !== 3) g.fillRect(x, 47, 1, 1); }
    chalk('Το μάθημα αρχίζει μόλις', 104, 14, { size: 20 });
    chalk('γυρίσουν τα θρανία.', 104, 40, { size: 20 });
    chalk('Τα θρανία γυρίζουν μόλις αρχίσει το μάθημα.', 104, 66, { wear: .16 }, pale);
    chalk('ΠΑΡΟΝΤΑ ΘΡΑΝΙΑ: 0', 16, 62, {}, pale);
    for (let i = 0; i < 5; i++) g.fillRect(18 + i * 5, 76, 1, 9); g.fillRect(16, 81, 26, 1);
    /* A small machine that is in a state: q0 → q1 → q2, and q1 likes it where it is. */
    const ring = (x, y, r) => { for (let a = 0; a < 64; a++) g.fillRect(Math.round(x + Math.cos(a / 64 * TAU) * r), Math.round(y + Math.sin(a / 64 * TAU) * r), 1, 1); };
    g.fillStyle = yellow;
    [[262, 'q0'], [306, 'q1'], [350, 'q2']].forEach(([x, name], i) => {
      ring(x, 92, 10); if (i === 2) ring(x, 92, 7);
      write(g, name, x - 5, 89, CHALK);
      if (i < 2) { g.fillStyle = yellow; g.fillRect(x + 12, 92, 20, 1); for (let k = 0; k < 3; k++) { g.fillRect(x + 31 - k, 92 - k, 1, 1); g.fillRect(x + 31 - k, 92 + k, 1, 1); } write(g, i ? 'β' : 'α', x + 19, 82, yellow); }
      g.fillStyle = yellow;
    });
    g.fillRect(240, 92, 10, 1); for (let k = 0; k < 3; k++) { g.fillRect(249 - k, 92 - k, 1, 1); g.fillRect(249 - k, 92 + k, 1, 1); }
    for (let a = 0; a < 40; a++) { const t = Math.PI * (1.12 + a / 40 * .76); g.fillRect(Math.round(306 + Math.cos(t) * 7), Math.round(79 + Math.sin(t) * 6 + 1), 1, 1); }
    write(g, 'α', 303, 63, yellow);
  } });
  return [0, 1, 2].map(i => { const c = sheet(128, 112); c.getContext('2d').drawImage(whole, -i * 128, 0); return c; });
}

function pictures() {
  const rnd = dice(25), P = {}, wall = tones(C.cream, .58, .76, .92, 1.04), dado = tones(mix(C.green, '#8fa89a', .62), .62, .8, 1, 1.12);
  const blob = (g, n, w, h, colours, lo, hi) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = lo + rnd() * (hi - lo); g.fillStyle = colours[Math.floor(rnd() * colours.length)]; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * .7, rnd() * 3, 0, TAU); g.fill(); } } };
  const [b0, b1, b2] = boardPictures();
  P.board0 = b0; P.board1 = b1; P.board2 = b2;

  /* Terrazzo: plain, with the marks of a desk for two, and freshly mopped. */
  const T = ['#6f6a78', '#8a8490', '#a39c9f', '#bdb4ac', '#3f3a4a', '#d8cfc0'];
  const floor = kind => paint(64, 64, T, (g, w, h) => {
    g.fillStyle = kind === 'wet' ? T[1] : T[2]; g.fillRect(0, 0, w, h);
    blob(g, 70, w, h, [T[1], T[3], T[3], T[0]], .8, 2.2); blob(g, 30, w, h, [T[5], T[4]], .5, 1);
    g.fillStyle = T[0]; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h);
    if (kind === 'mark') {
      /* where the legs stood for thirty years, and where two chairs scraped back every hour */
      g.fillStyle = T[3]; g.globalAlpha = .8; g.fillRect(4, 13, 57, 23); g.globalAlpha = 1; g.fillStyle = T[5]; g.fillRect(4, 13, 57, 1); g.fillRect(4, 13, 1, 23);
      g.fillStyle = T[0]; g.fillRect(4, 36, 57, 1.2); g.fillRect(61, 13, 1.2, 24);
      g.fillStyle = T[4]; for (const [x, y] of [[6, 15], [56, 15], [6, 32], [56, 32]]) { g.fillRect(x, y, 3, 3); }
      for (const x of [14, 40]) { g.fillStyle = T[3]; g.globalAlpha = .6; g.fillRect(x - 1, 43, 13, 13); g.globalAlpha = 1; g.fillStyle = T[4]; for (const [dx, dy] of [[0, 0], [9, 0], [0, 9], [9, 9]]) g.fillRect(x + dx, 44 + dy, 2, 2); g.strokeStyle = T[0]; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x + 1, 55); g.lineTo(x - 1, 63); g.moveTo(x + 10, 55); g.lineTo(x + 11, 63); g.stroke(); }
    }
    if (kind === 'wet') { g.strokeStyle = T[5]; g.lineWidth = 1.2; g.globalAlpha = .7; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-4, 8 + i * 10); g.quadraticCurveTo(30, i * 10 - 4 + (i % 2) * 12, 68, 6 + i * 10); g.stroke(); } g.globalAlpha = 1; }
  }, { grain: 12 });
  P.floor = floor('plain'); P.mark = floor('mark'); P.wet = floor('wet');

  /* A wall from the floor up: skirting, oil paint to shoulder height, plaster. */
  P.wall = paint(64, 128, [...wall, ...dado, '#4a4038'], (g, w, h) => {
    fill(g, w, h, wall[2], wall[3], wall[3], wall[2]);
    g.fillStyle = dado[2]; g.fillRect(0, 74, w, h); g.fillStyle = dado[3]; g.fillRect(0, 74, w, 14); g.fillStyle = dado[1]; g.fillRect(0, 108, w, 20);
    g.fillStyle = dado[0]; g.fillRect(0, 72, w, 2.4); g.fillStyle = '#4a4038'; g.fillRect(0, h - 6, w, 6);
    g.fillStyle = wall[2]; g.globalAlpha = .7; for (let i = 0; i < 4; i++) { const x = rnd() * w, y = 4 + rnd() * 50; for (const dx of [-w, 0, w]) { g.beginPath(); g.ellipse(x + dx, y, 5 + rnd() * 9, 2 + rnd() * 3, 0, 0, TAU); g.fill(); } } g.globalAlpha = 1;
    g.fillStyle = wall[1]; g.fillRect(0, 0, w, 3);
    g.fillStyle = dado[1]; for (let i = 0; i < 9; i++) g.fillRect(rnd() * w, 90 + rnd() * 26, 3 + rnd() * 6, 1);
  }, { grain: 9 });
  P.plain = paint(16, 16, wall, (g, w, h) => fill(g, w, h, wall[2], wall[3]), { grain: 8 });
  /* ceiling tiles, one of them stained by a pipe that nobody found */
  P.ceil = paint(32, 32, wall, (g, w, h) => { g.fillStyle = wall[3]; g.fillRect(0, 0, w, h); g.fillStyle = wall[1]; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); g.fillStyle = wall[2]; for (let i = 0; i < 40; i++) g.fillRect(rnd() * w, rnd() * h, 1, 1); }, { grain: 6 });
  P.stain = paint(32, 32, [...wall, '#9a8660'], (g, w, h) => { g.fillStyle = wall[3]; g.fillRect(0, 0, w, h); g.fillStyle = wall[1]; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); g.fillStyle = wall[2]; g.beginPath(); g.ellipse(17, 15, 11, 8, .4, 0, TAU); g.fill(); g.strokeStyle = '#9a8660'; g.lineWidth = 1; g.beginPath(); g.ellipse(17, 15, 11, 8, .4, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(14, 17, 5, 3.4, .2, 0, TAU); g.stroke(); }, { grain: 6 });
  const wood = tones('#a8763e', .5, .72, .9, 1.1);
  P.wood = paint(32, 32, wood, (g, w, h) => { fill(g, w, h, wood[3], wood[2]); g.fillStyle = wood[1]; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h); for (let i = 0; i < 20; i++) g.fillRect(rnd() * w, rnd() * h, 1, 3 + rnd() * 6); g.fillStyle = wood[0]; g.fillRect(0, h - 2, w, 2); }, { grain: 10 });

  /* What the glass lets in */
  const sun = ['#ffe9a8', '#ffd070', '#ffb14a', '#f08a3a', '#c9643a'], frame = tones(C.green, .7, 1, 1.3);
  P.window = paint(48, 52, [...sun, ...frame, '#fff6d8'], (g, w, h) => {
    fill(g, w, h, sun[0], sun[1], sun[2], sun[3]);
    g.fillStyle = '#fff6d8'; g.beginPath(); g.ellipse(30, 14, 9, 7, 0, 0, TAU); g.fill();
    g.fillStyle = sun[4]; g.beginPath(); g.moveTo(0, h); g.lineTo(0, 40); g.quadraticCurveTo(8, 30, 15, 39); g.quadraticCurveTo(20, 33, 26, 42); g.lineTo(48, 46); g.lineTo(48, h); g.fill();
    g.fillStyle = frame[1]; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h); g.fillRect(22.6, 0, 2.8, h); g.fillRect(0, 17, w, 2.4);
    g.fillStyle = frame[2]; g.fillRect(0, 0, w, 1); g.fillStyle = frame[0]; g.fillRect(0, h - 1, w, 1);
  }, { grain: 7 });
  const R = tones(C.white, .5, .68, .86);
  P.radiator = paint(32, 20, R, (g, w, h) => { fill(g, w, h, R[2], R[1]); g.fillStyle = R[0]; for (let x = 0; x < w; x += 4) g.fillRect(x + 2.6, 1, 1.4, h - 2); g.fillRect(0, h - 1.4, w, 1.4); g.fillStyle = R[2]; for (let x = 0; x < w; x += 4) g.fillRect(x, 1, 1, h - 3); }, { grain: 6 });

  /* The clock. It stopped just after the Secretariat closed. */
  P.clock = paint(32, 32, ['#22222a', '#f2ecdc', '#cfc7b4', C.red, '#6a6660'], (g, w, h) => {
    g.fillStyle = '#6a6660'; g.fillRect(0, 0, w, h); g.fillStyle = '#22222a'; g.beginPath(); g.arc(16, 16, 15.6, 0, TAU); g.fill();
    g.fillStyle = '#f2ecdc'; g.beginPath(); g.arc(16, 16, 13, 0, TAU); g.fill(); g.fillStyle = '#cfc7b4'; g.beginPath(); g.arc(17, 18, 11, .2, 2.4); g.fill();
    g.fillStyle = '#22222a'; for (let i = 0; i < 12; i++) g.fillRect(15.4 + Math.sin(i * TAU / 12) * 11, 15.4 - Math.cos(i * TAU / 12) * 11, 1.3, 1.3);
    g.strokeStyle = '#22222a'; g.lineCap = 'round';
    g.lineWidth = 2; g.beginPath(); g.moveTo(16, 16); g.lineTo(16 + Math.sin(-.5) * 6.4, 16 - Math.cos(-.5) * 6.4); g.stroke();
    g.lineWidth = 1.3; g.beginPath(); g.moveTo(16, 16); g.lineTo(16 + Math.sin(.63) * 10, 16 - Math.cos(.63) * 10); g.stroke();
    g.strokeStyle = C.red; g.lineWidth = .8; g.beginPath(); g.moveTo(16, 16); g.lineTo(6.6, 17.6); g.stroke();
    g.strokeStyle = '#6a6660'; g.beginPath(); g.moveTo(20, 5); g.lineTo(23, 11); g.lineTo(21, 15); g.lineTo(26, 20); g.stroke();
  }, { grain: 4 });

  /* The way out: door leaves like the yard's, and the yard itself, far too bright after this room. */
  const dg = tones(C.green, .6, .8, 1, 1.2);
  P.door = paint(24, 60, [...dg, '#c9a548'], (g, w, h) => { fill(g, w, h, dg[2], dg[2], dg[1]); g.fillStyle = dg[0]; g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h); for (const [y, hh] of [[4, 20], [28, 12], [44, 12]]) { g.fillStyle = dg[1]; g.fillRect(4, y, w - 8, hh); g.fillStyle = dg[3]; g.fillRect(4, y, w - 8, 1); g.fillStyle = dg[0]; g.fillRect(4, y + hh - 1, w - 8, 1); } g.fillStyle = '#c9a548'; g.fillRect(w - 4, 30, 2, 5); }, { grain: 7 });
  P.outside = paint(32, 40, [C.sky, C.haze, '#fff2c0', mix(C.stone, C.haze, .4), mix(C.cream, C.haze, .3), mix(C.green, C.haze, .5)], (g, w, h) => {
    fill(g, w, h, C.sky, C.haze, '#fff2c0'); g.fillStyle = mix(C.cream, C.haze, .3); g.fillRect(0, 12, w, 14); g.fillStyle = mix(C.green, C.haze, .5); for (const x of [4, 14, 24]) g.fillRect(x, 15, 5, 4);
    g.fillStyle = mix(C.stone, C.haze, .4); g.fillRect(0, 26, w, h); g.fillStyle = '#fff2c0'; g.fillRect(0, 30, w, 1); g.fillRect(0, 36, w, 1);
  }, { grain: 5 });
  P.exit = paint(36, 12, ['#0c3a22', '#1f8a4c', '#8dffb4', '#e8fff0'], (g, w, h) => { g.fillStyle = '#1f8a4c'; g.fillRect(0, 0, w, h); g.fillStyle = '#0c3a22'; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1); }, { grain: 3, after: (g, w) => centred(g, 'ΕΞΟΔΟΣ', w / 2, 3, '#e8fff0') });
  P.notice = paint(64, 40, ['#efe7cf', '#d9cfb0', C.red, C.ink, '#b8ae90'], (g, w, h) => { fill(g, w, h, '#efe7cf', '#efe7cf', '#d9cfb0'); g.fillStyle = '#b8ae90'; g.fillRect(0, h - 1, w, 1); g.fillRect(w - 1, 0, 1, h); g.fillStyle = C.red; g.fillRect(28, 0, 8, 2.4); },
    { grain: 4, after: (g, w) => { centred(g, 'ΜΗΝ', w / 2, 5, C.red); centred(g, 'ΜΕΤΑΚΙΝΕΙΤΕ', w / 2, 15, C.ink); centred(g, 'ΤΑ ΘΡΑΝΙΑ', w / 2, 25, C.ink); g.fillStyle = C.ink; g.fillRect(40, 35, 16, 1); } });
  P.lamp = paint(32, 8, ['#8f8a96', '#b9b3bd', '#55505c'], (g, w, h) => { fill(g, w, h, '#b9b3bd', '#8f8a96'); g.fillStyle = '#55505c'; g.fillRect(1, 3, w - 2, 2); g.fillRect(0, h - 1, w, 1); }, { grain: 5 });
  P.dark = paint(8, 8, ['#2a2430', '#3a3342'], (g, w, h) => fill(g, w, h, '#3a3342', '#2a2430'), { grain: 5 });
  P.chalk = paint(16, 6, ['#f0eedc', '#c9c7b8', '#f2dc7a', '#e89aa8', '#5a5048', '#8a7f72'], (g, w, h) => { g.fillStyle = '#5a5048'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0eedc'; g.fillRect(1, 2, 4, 2); g.fillStyle = '#f2dc7a'; g.fillRect(6, 3, 3, 2); g.fillStyle = '#e89aa8'; g.fillRect(10, 2, 2, 2); g.fillStyle = '#8a7f72'; g.fillRect(12, 1, 4, 4); }, { grain: 3 });
  return P;
}

/* ---------- The room ---------- */

/* Light, worked out once: dim and violet, warmer on whatever faces the windows, darker towards the ceiling and the east. */
function bake([nx, ny], [x, y]) {
  const far = Math.max(0, Math.min(1, (x + W) / (2 * W))), k = (.66 - .2 * far) * (.74 + .26 * (1 - Math.min(1, y / H))) * (ny > .5 ? 1.06 : 1);
  const warm = Math.max(0, -nx) * (.42 - .2 * far) + (ny > .5 ? .05 * (1 - far) : 0);
  return [k * .97 + warm, k * .93 + warm * .66, k * 1.1 + warm * .26];
}

export function createPlace() {
  const scene = new THREE.Scene(), b = batch(bake), S = pack(pictures()), at = S.at, m = flat(S.map), F = furniture(), X = props();
  const glow = flat(null, { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });
  m.name = 'building room';
  /* Never seen, except as single pixels where two walls meet: so it has the colour of the walls. */
  scene.background = new THREE.Color('#574a59');
  const add = (s, o) => b.add(s, m, o), lit = { lit: false };

  /* floor: squares of terrazzo; three rows of four desks stood here, and the mop has been by the door */
  const nx = 8, nz = 7, sx = 2 * W / nx, sz = 2 * D / nz;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const x = -W + i * sx, z = -D + k * sz, desk = k >= 2 && k <= 5 && [1, 3, 4, 6].includes(i), wet = k === 6 && i >= 3 && i <= 5 || k === 5 && i === 5;
    const pic = at[wet ? 'wet' : desk ? 'mark' : 'floor'], turn = desk || wet ? 0 : (i * 7 + k * 3) % 4, c = [[x, 0, z + sz], [x + sx, 0, z + sz], [x + sx, 0, z], [x, 0, z]];
    add(card(c[turn], c[(turn + 1) % 4], c[(turn + 2) % 4], c[(turn + 3) % 4], pic));
  }
  /* walls: the picture repeats every two metres along the wall and fits its height exactly */
  const wall = (ax, az, bx, bz, y0 = 0, y1 = H) => {
    const len = Math.hypot(bx - ax, bz - az), [u0, v0, u1, v1] = at.wall, n = Math.max(1, Math.round(len / 2));
    for (let i = 0; i < n; i++) {
      const p = i / n, q = (i + 1) / n, P = [ax + (bx - ax) * p, az + (bz - az) * p], Q = [ax + (bx - ax) * q, az + (bz - az) * q];
      add(card([P[0], y0, P[1]], [Q[0], y0, Q[1]], [Q[0], y1, Q[1]], [P[0], y1, P[1]], [i % 2 ? u1 : u0, v0 + (v1 - v0) * y0 / H, i % 2 ? u0 : u1, v0 + (v1 - v0) * y1 / H]));
    }
  };
  wall(-W, -D, W, -D); wall(W, -D, W, D); wall(-W, D, -W, -D);
  wall(W, D, DOOR.w, D); wall(-DOOR.w, D, -W, D); wall(DOOR.w, D, -DOOR.w, D, DOOR.h, H);
  wall(DOOR.w, D, DOOR.w, D + DOOR.deep, 0, DOOR.h); wall(-DOOR.w, D + DOOR.deep, -DOOR.w, D, 0, DOOR.h);
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const x = -W + i * sx, z = -D + k * sz;
    add(card([x, H, z], [x + sx, H, z], [x + sx, H, z + sz], [x, H, z + sz], at[i === 5 && k === 4 ? 'stain' : 'ceil']), { tint: '#d6cfe0' });
  }
  add(card([-DOOR.w, DOOR.h, D], [DOOR.w, DOOR.h, D], [DOOR.w, DOOR.h, D + DOOR.deep], [-DOOR.w, DOOR.h, D + DOOR.deep], at.plain), { tint: '#cfc8d8' });
  add(card([-DOOR.w, 0, D + DOOR.deep], [DOOR.w, 0, D + DOOR.deep], [DOOR.w, 0, D], [-DOOR.w, 0, D], at.wet));

  /* the way out: far too bright */
  add(card([DOOR.w, 0, D + DOOR.deep], [-DOOR.w, 0, D + DOOR.deep], [-DOOR.w, DOOR.h, D + DOOR.deep], [DOOR.w, DOOR.h, D + DOOR.deep], at.outside), lit);
  for (const s of [1, -1]) add(crate(s * DOOR.w - .03, s * DOOR.w + .03, 0, DOOR.h, D + .03, D + .95, { all: at.dark, [s > 0 ? 'x' : 'X']: at.door }), { tint: '#d8d0e8', line: true });
  add(crate(-.3, .3, DOOR.h + .14, DOOR.h + .34, D - .05, D, { z: at.exit, all: at.dark }), { ...lit, line: true });
  add(card([-2.35, 1.25, D - .01], [-2.99, 1.25, D - .01], [-2.99, 1.65, D - .01], [-2.35, 1.65, D - .01], at.notice), { tint: '#e8e0f0' });

  /* the front: a step up, the blackboard in its frame, chalk, and the clock that stopped */
  add(crate(-DAIS.x, DAIS.x, 0, DAIS.h, -D, DAIS.z, { all: at.wood, y: null }), { line: true });
  const third = BOARD.x * 2 / 3;
  for (let i = 0; i < 3; i++) add(card([-BOARD.x + i * third, BOARD.y0, -D + .07], [-BOARD.x + (i + 1) * third, BOARD.y0, -D + .07], [-BOARD.x + (i + 1) * third, BOARD.y1, -D + .07], [-BOARD.x + i * third, BOARD.y1, -D + .07], at['board' + i]), { lit: false, tint: '#bdb8cc' });
  add(join(
    crate(-BOARD.x - .08, BOARD.x + .08, BOARD.y1, BOARD.y1 + .08, -D, -D + .1, at.wood), crate(-BOARD.x - .08, BOARD.x + .08, BOARD.y0 - .1, BOARD.y0, -D, -D + .18, { all: at.wood, Y: part(at.chalk, 0, 0, 1, 1) }),
    crate(-BOARD.x - .08, -BOARD.x, BOARD.y0, BOARD.y1, -D, -D + .1, at.wood), crate(BOARD.x, BOARD.x + .08, BOARD.y0, BOARD.y1, -D, -D + .1, at.wood)
  ), { line: true });
  add(wear(loft([[-.03, .3], [.03, .3]], 10), at.dark), { at: pose(.4, 2.82, -D + .04, 0, 1, Math.PI / 2 - .04, .12), line: true });
  add(card([.1, 2.52, -D + .075], [.7, 2.52, -D + .075], [.7, 3.12, -D + .075], [.1, 3.12, -D + .075], at.clock), { lit: false, tint: '#b4adc6', at: pose(.4, 2.82, 0, 0, 1, 0, -.12).multiply(pose(-.4, -2.82, 0)) });

  /* windows on the west wall, a radiator under each, and lamps nobody switched on, except the one that tries */
  for (const { z0, z1, y0, y1 } of WINDOWS) {
    add(crate(-W, -W + .07, y0, y1, z0, z1, { X: at.window, all: at.dark }), { ...lit, line: true });
    add(crate(-W, -W + .2, y0 - .1, y0 - .04, z0 - .1, z1 + .1, at.plain), { line: true });
    add(crate(-W + .04, -W + .2, .16, .8, z0 + .15, z1 - .15, { X: at.radiator, all: part(at.radiator, 0, 0, .1, 1) }), { line: true });
  }
  const LAMPS = [[-2.3, -1.7], [2.3, -1.7], [-2.3, 1.7], [2.3, 1.7]];
  for (const [x, z] of LAMPS) add(crate(x - .7, x + .7, H - .09, H, z - .09, z + .09, { all: part(at.lamp, 0, 0, .2, 1), y: at.lamp }), { tint: '#c8c0d8', line: true });

  /* the chair that was forgotten, and a sign for a floor that dried long ago */
  const seat = pose(CHAIR.x, 0, CHAIR.z, CHAIR.turn);
  b.add(F.chair.wood, F.material, { at: seat, line: true, tint: '#f0e4d8' }); b.add(F.chair.legs, F.material, { at: seat });
  b.add(wetSign(X.at), X.material, { at: pose(SIGN.x, 0, SIGN.z, .5), line: true, tint: '#c9c0d6' });

  /* light that comes in: on the floor, and hanging in the dust */
  for (const p of PATCHES) {
    const q = (i, k) => { const a = [p[0][0] + (p[3][0] - p[0][0]) * k, p[0][1] + (p[3][1] - p[0][1]) * k], c = [p[1][0] + (p[2][0] - p[1][0]) * k, p[1][1] + (p[2][1] - p[1][1]) * k]; return [a[0] + (c[0] - a[0]) * i, .012, a[1] + (c[1] - a[1]) * i]; };
    for (const [i0, i1] of [[.04, .47], [.53, .96]]) for (const [k0, k1] of [[.03, .62], [.7, .97]])
      b.add(card(q(i0, k0), q(i1, k0), q(i1, k1), q(i0, k1), [0, 0, 1, 1], true), glow, { lit: false, tint: k0 < .2 ? '#5a3c14' : '#4c300e' });
  }
  WINDOWS.forEach(({ z0, z1, y0, y1 }, i) => {
    const p = PATCHES[i];
    b.add(card([-W + .08, y0, z0], [p[0][0], .02, p[0][1]], [p[3][0], .02, p[3][1]], [-W + .08, y1, z0], [0, 0, 1, 1], true), glow, { lit: false, tint: '#120a03' });
    b.add(card([-W + .08, y0, z1], [p[1][0], .02, p[1][1]], [p[2][0], .02, p[2][1]], [-W + .08, y1, z1], [0, 0, 1, 1], true), glow, { lit: false, tint: '#120a03' });
  });
  scene.add(b.build());

  /* the lamp at the back flickers; it gets a tube of its own so its light can change */
  const tube = new THREE.Mesh(new THREE.BoxGeometry(1.24, .03, .07), new THREE.MeshBasicMaterial({ color: '#fff6dc', fog: false }));
  tube.position.set(LAMPS[1][0], H - .1, LAMPS[1][1]);
  tube.matrixAutoUpdate = false; tube.updateMatrix();
  scene.add(tube);

  /* For the pigeon only: dusk all round, and the sun from the windows. */
  scene.add(new THREE.AmbientLight('#b9b2e2', .46 * Math.PI));
  const sun = new THREE.DirectionalLight('#ffc27a', .62 * Math.PI);
  sun.position.set(-1, .5, .33);
  scene.add(sun);

  const wall3 = (...a) => box(...a, 0, H, { tag: 'wall' });
  const solids = [
    wall3(-W - 2, W + 2, -D - 2, -D), wall3(-W - 2, -W, -D, D), wall3(W, W + 2, -D, D), wall3(-W - 2, -DOOR.w, D, D + 2), wall3(DOOR.w, W + 2, D, D + 2),
    box(-DOOR.w, DOOR.w, D + DOOR.deep, D + 2, 0, H, { tag: 'wall' }), box(-DOOR.w, DOOR.w, D, D + 2, DOOR.h, H + 1, { tag: 'wall' }), box(-W, W, -D, D, H, H + 1, { tag: 'wall' }),
    box(-DAIS.x, DAIS.x, -D, DAIS.z, 0, DAIS.h, { tag: 'dais', cam: false }),
    box(-BOARD.x - .1, BOARD.x + .1, -D, -D + .2, BOARD.y0 - .1, BOARD.y1 + .1, { tag: 'board', cam: false }),
    ...WINDOWS.map(w => box(-W, -W + .22, w.z0 + .1, w.z1 - .1, 0, .82, { tag: 'radiator', cam: false })),
    /* What the camera keeps clear of: the radiators and the window sills over them. */
    ...WINDOWS.map(w => box(-W, -W + .22, w.z0 - .1, w.z1 + .1, 0, 1, { tag: 'sill', veil: true })),
    circle(CHAIR.x, CHAIR.z, .27, 0, .86, { tag: 'chair', cam: false }), circle(SIGN.x, SIGN.z, .2, 0, .7, { tag: 'sign', cam: false })
  ];
  const ON = new THREE.Color('#fff6dc'), OFF = new THREE.Color('#4a4452');
  let shown = -1;
  return {
    scene, world: { solids, surface: (floor, x, z) => z > D - 1.4 && Math.abs(x - .7) < 2.2 ? 'wet' : 'tile' },
    spawn: { x: 0, z: D - 1, yaw: Math.PI }, exit: { x: 0, z: D + .35, r: .6 },
    spots: [{ id: 'blackboard', reach: 1.7, x0: -BOARD.x, x1: BOARD.x, z0: -D + .2, z1: -D + .2 }],
    lightAt: (x, z) => inPatch(x, z) ? 1 : .12,
    update(dt, time) {
      const p = Math.floor(time * 16);
      if (p === shown) return;
      shown = p;
      /* mostly dead, sometimes a few tries in a row */
      const on = (p * 7919 % 97 < 9) || (p % 160 > 128 && p * 31 % 5 < 2);
      tube.material.color.copy(on ? ON : OFF);
    }
  };
}
