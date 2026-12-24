/* Classroom Κ25, Θεωρία Υπολογισμού (docs/world.md, moments 1 and 2). Its desks are out in the yard, so the class sits on chairs, and it sleeps.
   The professor goes on in a low voice. You sit down on the empty chair at the back, he draws the country on the board without knowing it, and
   you fall asleep too: that is how one gets to the other country, and the menu's «Ξύπνα» is how one comes back, into the same chair.
   Whoever is helped over there wakes up here, fetches his desk and is busy with something; the blackboard counts the desks, the lamps come on one
   for every three, and the room gets warmer. Who sits where, and how each sleeps, is in seats.js. Its own light, not the yard's.
   x: -W at the windows to W. z: -D at the blackboard to D at the way out. Those measures are in room.js, with where the pigeon comes
   in and goes out, and how somebody who sits is looked at while it speaks: it turns its head, and the camera goes round to its face.
   The eyelids, and the chalk that stays on them, are in eyes.js.

     createPlace(game) → a place (docs/engine.md), which also has
       fill({ saved, awards, count })   show this class: lists of ids, and how many are back if we do not know all their names.
                                        The room does it by itself from the save, whenever you walk in and whenever it changes
       count                            desks that are back
     Awards get a cup on the shelf by the east wall, a frame or a rosette on the cork board by the door, or a plant on a
     window sill (AWARDS in seats.js).
   What is on the blackboard is really written on it (board.js), and written again when a desk comes back and when the sheet of June is done. */
import * as THREE from 'three';
import { box, circle } from '../../../engine/physics.js';
import { batch, flat } from '../../../engine/batch.js';
import { dice, fill, sheet, texture } from '../../../engine/paint.js';
import { loft, pose, shape } from '../../../engine/shapes.js';
import { resumeAt } from '../../../game/places.js';
import { save } from '../../../game/save.js';
import { cast as dressed, role } from '../../../people/cast.js';
import { person } from '../../../people/people.js';
import { TAU, card, centred, crate, join, mix, pack, paint, part, tones, wear } from '../../../world/kit.js';
import { C } from '../../../world/palette.js';
import { furniture } from '../../../world/desks.js';
import { BOARD, CHALK, DRAWN, SKETCH, chalk } from './board.js';
import { plan } from './plan.js';
import { clear, eyes, seen as projected, shut, wake as openEyes } from './eyes.js';
import { LECTURE, TEXT } from './lines.js';
import { D, DOOR, DROWSY, EXIT, H, PORTRAIT, PROF, SEATED, W, WINDOWS, entry, heed } from './room.js';
import { BLOCK, COLS, COURSE, MINE, ROOM, ROWS, SEATS, TILE, boardSays, chair, lit, present, spot, trying, warmth } from './seats.js';
import { BUSY, award, pictures as small, sitter } from './sitters.js';

const POSES = 16, SEAT = .465;
const DAIS = { x: 3.4, z: -D + 1.5, h: .16 };
/* Where the tiles of the floor begin, so that every desk stands in the middle of one. */
const FLOOR = { x0: -W, z0: ROWS[0] - TILE.z / 2 - TILE.z * 2 };
const LAMPS = [[-2.3, -1.7], [2.3, -1.7], [-2.3, 1.7], [2.3, 1.7]];
const SHELF = { y: 1.44, z0: 1.2, z1: 4.3, deep: .3 }, CORK = { x0: 1.45, x1: 4.95, y0: 1.12, y1: 2.2 }, CLOCK = { x: .4, y: 2.82, r: .3 };
/** A round picture: the circle inside a square of the sheet, as a fan of triangles that faces south. No corner of the square is ever seen. */
const round = (r, [u0, v0, u1, v1], sides = 12, k = .97) => shape(tri => {
  const um = (u0 + u1) / 2, vm = (v0 + v1) / 2, at = i => { const a = i / sides * TAU; return [Math.cos(a) * r, Math.sin(a) * r, 0, um + Math.cos(a) * (u1 - u0) / 2 * k, vm + Math.sin(a) * (v1 - v0) / 2 * k]; };
  for (let i = 0; i < sides; i++) tri([0, 0, 0, um, vm], at(i), at(i + 1));
}, { flat: true });

/* The sun is low and comes from the west, a little from the south: one metre of height throws 2.4 m of light. */
const REACH = 2.4, DRIFT = [.95, -.31];
const PATCHES = WINDOWS.map(({ z0, z1, y0, y1 }) => {
  const at = (y, z) => [-W + y * REACH * DRIFT[0], z + y * REACH * DRIFT[1]];
  return [at(y0, z0), at(y0, z1), at(y1, z1), at(y1, z0)];
});
const inPatch = (x, z) => PATCHES.some(p => p.every(([ax, az], i) => { const [bx, bz] = p[(i + 1) % 4]; return (bx - ax) * (z - az) - (bz - az) * (x - ax) <= 0; }));

/* ---------- Pictures ---------- */

/** The blackboard without a word on it. */
function picture() {
  const G = tones('#2f5d48', .7, .85, 1, 1.16);
  return paint(Math.round(BOARD.x * 128), Math.round((BOARD.y1 - BOARD.y0) * 64), G, (g, w, h) => {
    fill(g, w, h, G[2], G[2], G[1]);
    g.fillStyle = G[3]; g.globalAlpha = .6;
    for (const [x, y, rx, ry, a] of [[120, 36, 90, 21, -.08], [300, 27, 60, 16, .1], [70, 79, 60, 12, .05], [310, 77, 60, 14, -.04], [200, 62, 50, 9, 0]]) { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = G[0]; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
  }, { grain: 7 });
}

function pictures() {
  const rnd = dice(25), P = small(), wall = tones(C.cream, .58, .76, .92, 1.04), dado = tones(mix(C.green, '#8fa89a', .62), .62, .8, 1, 1.12);
  const blob = (g, n, w, h, colours, lo, hi) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = lo + rnd() * (hi - lo); g.fillStyle = colours[Math.floor(rnd() * colours.length)]; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * .7, rnd() * 3, 0, TAU); g.fill(); } } };

  /* Terrazzo, a tile of 1.375 × 1.7 m: plain, with the marks of a desk for two, and freshly mopped. North is up. */
  const T = ['#6f6a78', '#8a8490', '#a39c9f', '#bdb4ac', '#3f3a4a', '#d8cfc0'];
  const floor = kind => paint(64, 80, T, (g, w, h) => {
    g.fillStyle = kind === 'wet' ? T[1] : T[2]; g.fillRect(0, 0, w, h);
    blob(g, 86, w, h, [T[1], T[3], T[3], T[0]], .8, 2.2); blob(g, 38, w, h, [T[5], T[4]], .5, 1);
    g.fillStyle = T[0]; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h);
    if (kind === 'mark') {
      /* where the legs stood for thirty years, and where two chairs scraped back every hour */
      g.fillStyle = T[3]; g.globalAlpha = .8; g.fillRect(4, 29, 57, 22); g.globalAlpha = 1; g.fillStyle = T[5]; g.fillRect(4, 29, 57, 1); g.fillRect(4, 29, 1, 22);
      g.fillStyle = T[0]; g.fillRect(4, 51, 57, 1.2); g.fillRect(61, 29, 1.2, 23);
      g.fillStyle = T[4]; for (const [x, y] of [[6, 31], [56, 31], [6, 47], [56, 47]]) g.fillRect(x, y, 3, 3);
      for (const x of [9, 37]) { g.fillStyle = T[3]; g.globalAlpha = .6; g.fillRect(x, 55, 18, 17); g.globalAlpha = 1; g.fillStyle = T[4]; for (const [dx, dy] of [[1, 1], [15, 1], [1, 14], [15, 14]]) g.fillRect(x + dx, 55 + dy, 2, 2); g.strokeStyle = T[0]; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x + 2, 71); g.lineTo(x, 80); g.moveTo(x + 16, 71); g.lineTo(x + 17, 80); g.stroke(); }
    }
    if (kind === 'wet') { g.strokeStyle = T[5]; g.lineWidth = 1.2; g.globalAlpha = .7; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(-4, 8 + i * 10); g.quadraticCurveTo(30, i * 10 - 4 + (i % 2) * 12, 68, 6 + i * 10); g.stroke(); } g.globalAlpha = 1; }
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
  /* The same evening as on the coast (../coast/look.js): coral, with a dark sea. */
  const sun = ['#e9785f', '#ef8e6c', '#f6a27c', '#ffc48a', '#8a4f63'], frame = tones(C.green, .7, 1, 1.3);
  P.window = paint(48, 52, [...sun, ...frame, '#ffe2a8'], (g, w, h) => {
    fill(g, w, h, sun[0], sun[1], sun[2], sun[3], '#ffe2a8');
    g.fillStyle = sun[1]; for (const [x, y, r] of [[12, 11, 9], [34, 24, 11]]) { g.beginPath(); g.ellipse(x, y, r, 1.6, 0, 0, TAU); g.fill(); }
    g.fillStyle = sun[4]; g.fillRect(0, 43, w, h); g.fillStyle = sun[3]; for (const [x, y, l] of [[6, 45, 7], [27, 46, 10], [16, 48, 5]]) g.fillRect(x, y, l, 1);
    g.fillStyle = frame[1]; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h); g.fillRect(22.6, 0, 2.8, h); g.fillRect(0, 17, w, 2.4);
    g.fillStyle = frame[2]; g.fillRect(0, 0, w, 1); g.fillStyle = frame[0]; g.fillRect(0, h - 1, w, 1);
  }, { grain: 7 });
  const R = tones(C.white, .5, .68, .86);
  P.radiator = paint(32, 20, R, (g, w, h) => { fill(g, w, h, R[2], R[1]); g.fillStyle = R[0]; for (let x = 0; x < w; x += 4) g.fillRect(x + 2.6, 1, 1.4, h - 2); g.fillRect(0, h - 1.4, w, 1.4); g.fillStyle = R[2]; for (let x = 0; x < w; x += 4) g.fillRect(x, 1, 1, h - 3); }, { grain: 6 });

  /* The clock. It stopped just after the Secretariat closed: twelve marks and three hands. Only the circle inside this square is ever
     shown (round()), so its corners are the colour of its rim. The thin hand is put in pixel by pixel, or it would come out as dots. */
  const INK = '#22222a', hand = (g, a, from, to, wide) => { g.strokeStyle = INK; g.lineWidth = wide; g.beginPath(); g.moveTo(24 + Math.sin(a) * from, 24 - Math.cos(a) * from); g.lineTo(24 + Math.sin(a) * to, 24 - Math.cos(a) * to); g.stroke(); };
  P.clock = paint(48, 48, [INK, '#f2ecdc', '#d9d1bd', C.red], (g, w, h) => {
    g.fillStyle = INK; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d9d1bd'; g.beginPath(); g.arc(24, 24, 21.6, 0, TAU); g.fill(); g.fillStyle = '#f2ecdc'; g.beginPath(); g.arc(23.4, 23, 20.4, 0, TAU); g.fill();
    g.lineCap = 'butt'; for (let i = 0; i < 12; i++) hand(g, i * TAU / 12, i % 3 ? 17.2 : 15.4, 19.6, i % 3 ? 1.5 : 2.3);
    g.lineCap = 'round'; hand(g, -.5, -2, 10.5, 2.8); hand(g, .63, -2.5, 16, 1.9);
  }, { grain: 3, after: g => {
    g.fillStyle = C.red; for (let k = -5; k <= 17; k += .5) g.fillRect(Math.round(23.5 + Math.sin(4.05) * k), Math.round(23.5 - Math.cos(4.05) * k), 1, 1);
    g.fillStyle = INK; g.fillRect(23, 23, 2, 2);
  } });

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

  /* Where the awards go: cork with pins in it and a strip that says what for. */
  const K = tones('#b88a56', .62, .82, 1, 1.14);
  P.cork = paint(32, 32, K, (g, w, h) => { g.fillStyle = K[2]; g.fillRect(0, 0, w, h); blob(g, 60, w, h, [K[1], K[3], K[1], K[0]], .5, 1.4); }, { grain: 14 });
  P.honours = paint(64, 12, ['#efe7cf', '#d9cfb0', C.ink, C.red], (g, w, h) => { fill(g, w, h, '#efe7cf', '#d9cfb0'); g.fillStyle = C.red; g.fillRect(0, 0, w, 1.4); }, { grain: 3, after: (g, w) => centred(g, 'ΔΙΑΚΡΙΣΕΙΣ', w / 2, 3, C.ink) });
  return P;
}

/* ---------- The room ---------- */

/* Light, worked out once: dim and violet, warmer on whatever faces the windows, darker towards the ceiling and the east. */
function bake([nx, ny], [x, y]) {
  const far = Math.max(0, Math.min(1, (x + W) / (2 * W))), k = (.66 - .2 * far) * (.74 + .26 * (1 - Math.min(1, y / H))) * (ny > .5 ? 1.06 : 1);
  const warm = Math.max(0, -nx) * (.42 - .2 * far) + (ny > .5 ? .05 * (1 - far) : 0);
  return [k * .97 + warm, k * .93 + warm * .66, k * 1.1 + warm * .26];
}

/** Where things that awards bring stand: n-th place on the shelf, on the cork board, on a window sill. */
const SHOW = {
  shelf: n => pose(W - SHELF.deep / 2 - .02, SHELF.y + .02, SHELF.z0 + .35 + n * (SHELF.z1 - SHELF.z0 - .7) / (ROOM.shelf - 1), -Math.PI / 2),
  wall: n => pose(CORK.x0 + .48 + n * (CORK.x1 - CORK.x0 - .96) / (ROOM.wall - 1), CORK.y0 + .5, D - .05, Math.PI),
  sill: n => pose(-W + .11, WINDOWS[n].y0 - .04, WINDOWS[n].z0 + .3, Math.PI / 2)
};

/* ---------- People who sit still ---------- */

/* Bones are what costs most in this room on a computer without a graphics card: twelve people took 23 ms of every frame.
   So whoever the pigeon is not near is a still copy of itself, the same shape and picture without the bones, and every half
   second one of the copies is made again, so that there is always somebody who blinks or looks up. */
const NEAR = [3 ** 2, 3.6 ** 2], v3 = new THREE.Vector3(), m4 = new THREE.Matrix4();
function copyOf(mesh) {
  const from = mesh.geometry, n = from.attributes.position.count, g = new THREE.BufferGeometry();
  g.setIndex(from.index);
  if (from.attributes.uv) g.setAttribute('uv', from.attributes.uv);
  for (const name of ['position', 'normal']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const still = new THREE.Mesh(g, mesh.material);
  still.matrixAutoUpdate = false;
  return still;
}
/** The pose that a mesh with bones is in now, pressed into its copy. */
function pressed(mesh, still) {
  const { position, normal, skinIndex } = mesh.geometry.attributes, { position: P, normal: N } = still.geometry.attributes, bones = mesh.skeleton.boneMatrices;
  for (let i = 0; i < position.count; i++) {
    mesh.getVertexPosition(i, v3); P.setXYZ(i, v3.x, v3.y, v3.z);
    v3.fromBufferAttribute(normal, i).transformDirection(m4.fromArray(bones, skinIndex.getX(i) * 16)).transformDirection(mesh.bindMatrixInverse); N.setXYZ(i, v3.x, v3.y, v3.z);
  }
  P.needsUpdate = N.needsUpdate = true;
  still.geometry.computeBoundingSphere();
  still.matrix.copy(mesh.matrixWorld); still.matrixWorldNeedsUpdate = true;
}

/** Is he asleep in that place? The rest of the course, but not the lecture hall, which is a room of the department. */
const dreamt = from => !!from?.startsWith(`${COURSE}/`) && from !== `${COURSE}/hall`;

export function createPlace(game = {}) {
  const scene = new THREE.Scene(), b = batch(bake), S = pack(pictures()), at = S.at, m = flat(S.map), F = furniture();
  /* The yard draws with the same pictures of desks, so the room has a sheet of its own to warm up. */
  const wood = flat(F.material.map);
  const glow = flat(null, { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });
  m.name = 'building room';
  /* Never seen, except as single pixels where two walls meet: so it has the colour of the walls. */
  scene.background = new THREE.Color('#574a59');
  const add = (s, o) => b.add(s, m, o), lit0 = { lit: false };

  /* floor: tiles of terrazzo. Twelve of them remember a desk, and the mop has been by the door. */
  const seats = new Set(SEATS.map(s => `${s.col},${s.row}`));
  for (let x = FLOOR.x0, i = 0; x < W - .01; x += TILE.x, i++) for (let z = FLOOR.z0, k = 0; z < D; z += TILE.z, k++) {
    const a = Math.max(z, -D), c = Math.min(z + TILE.z, D), col = COLS.findIndex(v => Math.abs(v - x - TILE.x / 2) < .01), row = ROWS.findIndex(v => Math.abs(v - z - TILE.z / 2) < .01);
    const wet = Math.abs(x + TILE.x / 2) < TILE.x && z > 2.6, pic = at[seats.has(`${col},${row}`) ? 'mark' : wet ? 'wet' : 'floor'], flip = pic === at.floor && (i * 7 + k * 3) % 2;
    const [u0, v0, u1, v1] = part(pic, 0, (a - z) / TILE.z, 1, (c - z) / TILE.z);
    add(card([x, 0, c], [x + TILE.x, 0, c], [x + TILE.x, 0, a], [x, 0, a], flip ? [u1, v0, u0, v1] : [u0, v0, u1, v1]));
  }
  /* walls: the picture repeats every two metres along the wall and fits its height exactly */
  const wall = (ax, az, bx, bz, y0 = 0, y1 = H) => {
    const len = Math.hypot(bx - ax, bz - az), [u0, v0, u1, v1] = at.wall, n = Math.max(1, Math.round(len / 2));
    for (let i = 0; i < n; i++) {
      const p = i / n, q = (i + 1) / n, P = [ax + (bx - ax) * p, az + (bz - az) * p], Q = [ax + (bx - ax) * q, az + (bz - az) * q];
      add(card([P[0], y0, P[1]], [Q[0], y0, Q[1]], [Q[0], y1, Q[1]], [P[0], y1, P[1]], [i % 2 ? u1 : u0, v0 + (v1 - v0) * y0 / H, i % 2 ? u0 : u1, v0 + (v1 - v0) * y1 / H]));
    }
  };
  wall(-W, -D, W, -D); wall(-W, D, -W, -D);
  wall(W, -D, W, D);
  wall(W, D, DOOR.w, D); wall(-DOOR.w, D, -W, D); wall(DOOR.w, D, -DOOR.w, D, DOOR.h, H);
  wall(DOOR.w, D, DOOR.w, D + DOOR.deep, 0, DOOR.h); wall(-DOOR.w, D + DOOR.deep, -DOOR.w, D, 0, DOOR.h);
  const nx = 8, nz = 7, sx = 2 * W / nx, sz = 2 * D / nz;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const x = -W + i * sx, z = -D + k * sz;
    add(card([x, H, z], [x + sx, H, z], [x + sx, H, z + sz], [x, H, z + sz], at[i === 5 && k === 4 ? 'stain' : 'ceil']), { tint: '#d6cfe0' });
  }
  add(card([-DOOR.w, DOOR.h, D], [DOOR.w, DOOR.h, D], [DOOR.w, DOOR.h, D + DOOR.deep], [-DOOR.w, DOOR.h, D + DOOR.deep], at.plain), { tint: '#cfc8d8' });
  add(card([-DOOR.w, 0, D + DOOR.deep], [DOOR.w, 0, D + DOOR.deep], [DOOR.w, 0, D], [-DOOR.w, 0, D], part(at.wet, 0, 0, 1, .6)));

  /* the way out: far too bright */
  add(card([DOOR.w, 0, D + DOOR.deep], [-DOOR.w, 0, D + DOOR.deep], [-DOOR.w, DOOR.h, D + DOOR.deep], [DOOR.w, DOOR.h, D + DOOR.deep], at.outside), lit0);
  for (const s of [1, -1]) add(crate(s * DOOR.w - .03, s * DOOR.w + .03, 0, DOOR.h, D + .03, D + .95, { all: at.dark, [s > 0 ? 'x' : 'X']: at.door }), { tint: '#d8d0e8', line: true });
  add(crate(-.3, .3, DOOR.h + .14, DOOR.h + .34, D - .05, D, { z: at.exit, all: at.dark }), { ...lit0, line: true });
  add(card([-2.35, 1.25, D - .01], [-2.99, 1.25, D - .01], [-2.99, 1.65, D - .01], [-2.35, 1.65, D - .01], at.notice), { tint: '#e8e0f0' });

  /* the front: a step up, the frame of the blackboard, chalk, and the clock that stopped */
  add(crate(-DAIS.x, DAIS.x, 0, DAIS.h, -D, DAIS.z, { all: at.wood, y: null }), { line: true });
  add(join(
    crate(-BOARD.x - .08, BOARD.x + .08, BOARD.y1, BOARD.y1 + .08, -D, -D + .1, at.wood), crate(-BOARD.x - .08, BOARD.x + .08, BOARD.y0 - .1, BOARD.y0, -D, -D + .18, { all: at.wood, Y: part(at.chalk, 0, 0, 1, 1) }),
    crate(-BOARD.x - .08, -BOARD.x, BOARD.y0, BOARD.y1, -D, -D + .1, at.wood), crate(BOARD.x, BOARD.x + .08, BOARD.y0, BOARD.y1, -D, -D + .1, at.wood)
  ), { line: true });
  /* The rim is a drum flat against the wall. The face is round and stands in front of all of it, hung a little crooked. */
  add(wear(loft([[-.03, CLOCK.r], [.03, CLOCK.r]], 12), at.dark), { at: pose(CLOCK.x, CLOCK.y, -D + .035, 0, 1, Math.PI / 2), line: true });
  add(round(CLOCK.r - .03, at.clock), { lit: false, tint: '#b4adc6', at: pose(CLOCK.x, CLOCK.y, -D + .072, 0, 1, 0, -.12) });

  /* windows on the west wall, a radiator under each, and the housings of four lamps */
  for (const { z0, z1, y0, y1 } of WINDOWS) {
    add(crate(-W, -W + .07, y0, y1, z0, z1, { X: at.window, all: at.dark }), { ...lit0, line: true });
    add(crate(-W, -W + .2, y0 - .1, y0 - .04, z0 - .1, z1 + .1, at.plain), { line: true });
    add(crate(-W + .04, -W + .2, .16, .8, z0 + .15, z1 - .15, { X: at.radiator, all: part(at.radiator, 0, 0, .1, 1) }), { line: true });
  }
  for (const [x, z] of LAMPS) add(crate(x - .7, x + .7, H - .09, H, z - .09, z + .09, { all: part(at.lamp, 0, 0, .2, 1), y: at.lamp }), { tint: '#c8c0d8', line: true });

  /* room for what awards bring: a shelf along the east wall, and a cork board by the door */
  add(crate(W - SHELF.deep, W, SHELF.y - .04, SHELF.y, SHELF.z0, SHELF.z1, at.wood), { line: true });
  for (const z of [SHELF.z0 + .3, (SHELF.z0 + SHELF.z1) / 2, SHELF.z1 - .3]) add(crate(W - SHELF.deep + .04, W, SHELF.y - .26, SHELF.y - .04, z - .02, z + .02, at.dark), { tint: '#c8c0d8' });
  add(crate(CORK.x0, CORK.x1, CORK.y0, CORK.y1, D - .04, D, { z: part(at.wood, 0, 0, 1, .2), all: at.wood }), { line: true });
  for (let x = CORK.x0 + .06; x < CORK.x1 - .1; x += .845) add(card([x + .845, CORK.y0 + .06, D - .042], [x, CORK.y0 + .06, D - .042], [x, CORK.y1 - .06, D - .042], [x + .845, CORK.y1 - .06, D - .042], at.cork), { tint: '#e8e0f0' });
  add(card([CORK.x1 - 1, CORK.y1 - .26, D - .046], [CORK.x0 + 1, CORK.y1 - .26, D - .046], [CORK.x0 + 1, CORK.y1 - .02, D - .046], [CORK.x1 - 1, CORK.y1 - .02, D - .046], at.honours), { tint: '#e8e0f0' });

  /* light that comes in: on the floor, and hanging in the dust */
  for (const p of PATCHES) {
    const q = (i, k) => { const a = [p[0][0] + (p[3][0] - p[0][0]) * k, p[0][1] + (p[3][1] - p[0][1]) * k], c = [p[1][0] + (p[2][0] - p[1][0]) * k, p[1][1] + (p[2][1] - p[1][1]) * k]; return [a[0] + (c[0] - a[0]) * i, .012, a[1] + (c[1] - a[1]) * i]; };
    for (const [i0, i1] of [[.04, .47], [.53, .96]]) for (const [k0, k1] of [[.03, .62], [.7, .97]])
      b.add(card(q(i0, k0), q(i1, k0), q(i1, k1), q(i0, k1), [0, 0, 1, 1], true), glow, { lit: false, tint: k0 < .2 ? '#5e3a18' : '#4e2d12' });
  }
  WINDOWS.forEach(({ z0, z1, y0, y1 }, i) => {
    const p = PATCHES[i];
    b.add(card([-W + .08, y0, z0], [p[0][0], .02, p[0][1]], [p[3][0], .02, p[3][1]], [-W + .08, y1, z0], [0, 0, 1, 1], true), glow, { lit: false, tint: '#120a03' });
    b.add(card([-W + .08, y0, z1], [p[1][0], .02, p[1][1]], [p[2][0], .02, p[2][1]], [-W + .08, y1, z1], [0, 0, 1, 1], true), glow, { lit: false, tint: '#120a03' });
  });
  /* your own chair */
  const mine = pose(MINE.x, 0, MINE.z, Math.PI);
  b.add(F.chair.wood, wood, { at: mine, line: true, tint: '#f0e4d8' }); b.add(F.chair.legs, wood, { at: mine });
  scene.add(b.build());

  /* ---------- What changes ---------- */

  const quads = (list, white = true) => {
    const g = new THREE.BufferGeometry(), pos = [], uv = [];
    for (const [[a, c, e, f], [u0, v0, u1, v1]] of list) { pos.push(...a, ...c, ...e, ...a, ...e, ...f); uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(white ? 1 : 0), 3));
    return g;
  };
  const still = o => { o.matrixAutoUpdate = false; o.updateMatrix(); scene.add(o); return o; };

  /* the lamps: one object for the four tubes, and one for what they throw on the floor */
  const tubes = still(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
  {
    const pos = [], one = new THREE.BoxGeometry(1.24, .03, .07).toNonIndexed().attributes.position;
    for (const [x, z] of LAMPS) for (let i = 0; i < one.count; i++) pos.push(one.getX(i) + x, one.getY(i) + H - .1, one.getZ(i) + z);
    tubes.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    tubes.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3));
  }
  const halo = sheet(16, 16), hg = halo.getContext('2d'), hr = hg.createRadialGradient(8, 8, 1, 8, 8, 8);
  hr.addColorStop(0, '#fff'); hr.addColorStop(.5, '#777'); hr.addColorStop(1, '#000'); hg.fillStyle = hr; hg.fillRect(0, 0, 16, 16);
  const pools = still(new THREE.Mesh(quads(LAMPS.map(([x, z]) => [[[x - 2.3, .016, z + 1.7], [x + 2.3, .016, z + 1.7], [x + 2.3, .016, z - 1.7], [x - 2.3, .016, z - 1.7]], [0, 0, 1, 1]]), false),
    new THREE.MeshBasicMaterial({ map: texture(halo, { repeat: false, mips: false }), vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })));
  pools.renderOrder = 1;
  const ON = [1, .965, .86], OFF = [.29, .27, .32], POOL = [.5, .37, .17];
  for (let v = 0, pc = pools.geometry.attributes.color; v < pc.count; v++) pc.setXYZ(v, ...POOL);
  const paintLamp = (i, on) => {
    const tc = tubes.geometry.attributes.color, per = tc.count / LAMPS.length, c = on ? ON : OFF;
    for (let v = i * per; v < (i + 1) * per; v++) tc.setXYZ(v, c[0], c[1], c[2]);
    tc.needsUpdate = true;
  };

  /* For the pigeon and the class only: dusk all round, and the sun from the windows. */
  const dusk = new THREE.AmbientLight('#b9b2e2', .46 * Math.PI), sun = new THREE.DirectionalLight('#ffc27a', .62 * Math.PI);
  sun.position.set(-1, .5, .33);
  scene.add(dusk, sun);
  const COLD = new THREE.Color('#b9b2e2'), WARM = new THREE.Color('#ffe4c0'), BACK = [new THREE.Color('#574a59'), new THREE.Color('#7a6248')];

  const wall3 = (...a) => box(...a, 0, H, { tag: 'wall' });
  const solids = [
    wall3(-W - 2, W + 2, -D - 2, -D), wall3(-W - 2, -W, -D, D), wall3(W, W + 2, -D, D), wall3(-W - 2, -DOOR.w, D, D + 2), wall3(DOOR.w, W + 2, D, D + 2),
    box(-DOOR.w, DOOR.w, D + DOOR.deep, D + 2, 0, H, { tag: 'wall' }), box(-DOOR.w, DOOR.w, D, D + 2, DOOR.h, H + 1, { tag: 'wall' }), box(-W, W, -D, D, H, H + 1, { tag: 'wall' }),
    /* The camera has the mouth of the doorway to stand in when the pigeon comes in. Deeper, the leaves of the door would fill the side of the picture. */
    box(-DOOR.w, DOOR.w, D + .5, D + DOOR.deep, 0, DOOR.h, { tag: 'doorway', veil: true }),
    box(-DAIS.x, DAIS.x, -D, DAIS.z, 0, DAIS.h, { tag: 'dais', cam: false }),
    box(-BOARD.x - .1, BOARD.x + .1, -D, -D + .2, BOARD.y0 - .1, BOARD.y1 + .1, { tag: 'board', cam: false }),
    ...WINDOWS.map(w => box(-W, -W + .22, w.z0 + .1, w.z1 - .1, 0, .82, { tag: 'radiator', cam: false })),
    /* What the camera keeps clear of: the radiators and the window sills over them. */
    ...WINDOWS.map(w => box(-W, -W + .22, w.z0 - .1, w.z1 + .1, 0, 1, { tag: 'sill', veil: true })),
    box(W - SHELF.deep, W, SHELF.z0, SHELF.z1, SHELF.y - .26, SHELF.y + .4, { tag: 'shelf', cam: false }),
    box(MINE.x - .2, MINE.x + .2, MINE.z - .24, MINE.z + .2, 0, MINE.seat, { tag: 'chair', cam: false }), box(MINE.x - .2, MINE.x + .2, MINE.z + .2, MINE.z + .25, 0, .86, { tag: 'chair', cam: false })
  ];
  const world = { solids, surface: (floor, x, z) => z > 2.6 && Math.abs(x) < TILE.x ? 'wet' : 'tile' };

  /* ---------- Who is back ---------- */

  const says = { n: -1, list: null }, cast = new Map(), sitting = [];
  const blackboardSpot = { id: 'blackboard', x: 0, z: -D + .2, w: BOARD.x * 2, reach: 1.7, verb: 'Διάβασε', title: 'Πίνακας', do: () => game.say?.(boardSays(count, !!mem.slept)) };
  /** While the lecture lasts, and while his eyes close, nobody can be spoken to. */
  const awake = reach => lecturing || dozing ? 0 : reach;
  const chairSpot = { id: 'chair', x: MINE.x, z: MINE.z, w: .4, d: .4, get reach() { return lecturing || dozing || game.hero?.doing === 'sit' && game.hero.y > .3 ? 0 : 1.35; }, verb: TEXT.chair.verb, title: TEXT.chair.first, do: sit };
  const own = [blackboardSpot, chairSpot], spots = [...own];
  let him = null;   /* who sits on his desk */
  let desks = null, block = [], shown = '', written = false, count = -1, warm = 0, flicker = -1, tick = -1, seen = null, anybody = false;

  /** Somebody from src/people on a chair, or null if it will not be made: then a stand-in sits there (sitters.js). */
  function seated(seat, c, nap = null) {
    const key = nap ? `${seat.id} asleep` : seat.id;
    if (cast.has(key)) return cast.get(key);
    let one = null;
    try {
      const look = nap ? { ...seat.look, ...nap.look, face: { ...seat.look.face, lids: 1 } } : seat.look;
      const p = seat.cast ? dressed(seat.cast, look) : person(look), gaze = nap ? null : seat.gaze ?? null, extra = { seat: SEAT, look: gaze, talk: false, doze: nap }, hips = p.joints.hips?.position.y ?? p.tall * .4;
      p.root.position.set(c.x, 0, c.z + .04); p.root.rotation.y = Math.PI;
      p.strike('sit', 0, extra);
      /* face: how high its eyes are now that its hips are on the chair. side: where the camera goes when somebody speaks to it from straight
         behind or ahead: to where its two desks have a way past them and not another desk, 1 east, -1 west */
      one = { p, extra, gaze, stills: [copyOf(p.body), copyOf(p.line)], live: null, x: c.x, z: c.z, face: p.eye - hips + SEAT + .08, side: seat.col % 2 ? 1 : -1, heeds: false,
        name: seat.name, voice: seat.voice ?? 'office', phase: cast.size / 7, shown: -1, talk(on) { extra.talk = on; } };
    } catch (e) { console.error(`${seat.id} cannot sit yet, a stand-in takes the chair:`, e); }
    cast.set(key, one);
    return one;
  }

  const press = s => { s.p.root.updateMatrixWorld(true); s.p.body.skeleton.update(); pressed(s.p.body, s.stills[0]); pressed(s.p.line, s.stills[1]); };
  /** live: with its bones, moving. Otherwise the still copy of how it sits at this moment. */
  function wake(s, live) {
    if (s.live === live) return;
    s.live = live; s.shown = -1;
    if (live) { scene.remove(...s.stills); scene.add(s.p.root); } else { press(s); scene.remove(s.p.root); scene.add(...s.stills); }
  }

  /** You see who you rescued when it speaks: it looks round at the pigeon, and the camera goes round to its face (heed() in room.js).
      The pigeon is free meanwhile. As soon as it walks off, or the line is over, the picture is its own again. */
  function talk(seat, one) {
    const h = game.hero, x = h.x, z = h.z, tall = innerWidth < innerHeight;
    game.scene('seat', async s => {
      const { look, yaw, reach } = heed(x - one.x, z - one.z, one.side);
      let over = false;
      try {
        one.heeds = true; one.extra.look = look;
        s.look(one, { yaw, dist: tall ? Math.min(reach, PORTRAIT.tall) : reach, height: one.face + (innerHeight < 480 ? PORTRAIT.low : 0), side: PORTRAIT.side, pitch: PORTRAIT.pitch, secs: PORTRAIT.secs });
        s.say(one, seat.line).then(() => { over = true; }, () => {});
        while (!over && Math.hypot(h.x - x, h.z - z) < PORTRAIT.leave) await s.wait(.05);
      } finally { one.heeds = false; one.extra.look = one.gaze; }
    }, { free: true });
  }

  /** Not helped yet: asleep on his chair, without a desk. */
  function nods(seat, fb, put) {
    const c = chair(seat), at0 = pose(c.x, 0, c.z, Math.PI + .06 * seat.side), tint = inPatch(c.x, c.z) ? '#fff0d8' : '#f0e4d8', one = seated(seat, c, seat.nap), k = BLOCK.chairs;
    fb.add(F.chair.wood, wood, { at: at0, line: true, tint }); fb.add(F.chair.legs, wood, { at: at0 });
    if (one) { sitting.push(one); wake(one, false); }
    if (seat.nap.cup) for (const [rows, tint, r] of [[[[0, .034], [.13, .045]], '#b98a5a', 0], [[[.13, .045], [.165, .043], [.165, .001]], '#f2e6d2', 0], [[[.16, .008], [.25, .008]], '#d8674a', .012]]) put(wear(loft(rows, 7), at.plain), { at: pose(c.x - .42 + r, 0, c.z - .12), tint, line: !r });
    block.push(box(c.x - .22, c.x + .22, c.z - .2, c.z + .24, 0, k.h, { tag: 'chair', cam: false }), box(c.x - .2, c.x + .2, c.z - .2, c.z + .24, k.h, 1.8, { tag: 'classmate', cam: false }));
    spots.push({ id: 'seat-' + seat.id, x: c.x, z: c.z, w: .4, d: .4, get reach() { return awake(1.2); }, verb: 'Μίλα', title: seat.name, do: () => game.say(TEXT.asleep) });
  }

  function furnish(here, awards) {
    if (desks) { scene.remove(desks); desks.traverse(o => { o.geometry?.dispose(); if (o.material && o.material !== wood && o.material !== m) o.material.dispose(); }); }
    for (const s of sitting) { scene.remove(s.p.root, ...s.stills); s.live = null; }
    /* Only what was put here by the last class: the list also has what characters stand on. */
    for (const s of block) solids.splice(solids.indexOf(s), 1);
    block = []; spots.length = 0; spots.push(...own); sitting.length = 0; him?.remove(); him = null;
    const fb = batch(bake), put = (s, o) => fb.add(s, m, o);
    for (const seat of SEATS) if (!here.includes(seat)) nods(seat, fb, put);
    for (const seat of here) {
      const { x, z } = spot(seat), c = chair(seat), lit = inPatch(x, z) ? '#fff0d8' : '#f0e4d8', turn = Math.PI + (seat.col % 2 ? .03 : -.04);
      const set = (thing, x, z, turn) => { const at = pose(x, 0, z, turn); fb.add(thing.wood, wood, { at, line: true, tint: lit }); fb.add(thing.legs, wood, { at }); };
      set(seat.row === 1 && seat.col === 2 ? F.carved : F.desk, x, z, turn);
      if (seat.doing === 'on-desk') {
        const { desk: d } = BLOCK, sx = x + .3;
        him = game.actor?.({ ...role(seat.cast), x: sx, z: z + .06, yaw: -.35, y: 0, give: 0 }) ?? null;
        /* He sits on the desk with his legs over its edge, so his feet belong on the floor in the middle of it. Whoever is put inside
           something solid is stood on top of it (src/people/actor.js) and would sit in the air: so the desk is solid on both sides of
           him, and between them he is what is solid. The gap is narrower than a pigeon. */
        const half = him ? him.r * .8 + .04 : 0;
        for (const [a, c] of him ? [[x - d.x, sx - half], [sx + half, x + d.x]] : [[x - d.x, x + d.x]]) if (c - a > .02) block.push(box(a, c, z + d.z0, z + d.z1, 0, d.h, { tag: 'desk', cam: false }));
        if (!him) continue;
        him.seat(d.h + .02); him.pose('sit'); him.look('hero');
        /* What is chalked on the board is not read through his head (hides, src/ui/labels.js). Above his own solid, so that he is not inside it. */
        block.push(circle(sx, z + .06, .22, him.tall * .9 + .01, 1.78, { tag: 'head', cam: false, hides: true }));
        spots.push({ id: 'seat-' + seat.id, x: sx, z, w: .5, d: .5, get reach() { return awake(1.45); }, verb: 'Μίλα', title: seat.name, do: () => game.say(TEXT.argyris, { who: him }) });
        continue;
      }
      set(F.chair, c.x, c.z, Math.PI + .06 * seat.side); 
      const beside = x - seat.side * .3 === MINE.x && c.z === MINE.z;   /* the other chair at this desk is yours, and it is there already */
      if (!beside) set(F.chair, x - seat.side * .3, z + .53, Math.PI - .4 * seat.side);
      const one = seated(seat, c), M = pose(c.x, 0, c.z, Math.PI);
      if (one) { sitting.push(one); wake(one, false); if (!BUSY[seat.doing]?.held) BUSY[seat.doing]?.things?.((s, o = {}) => put(s, { ...o, at: o.at ? M.clone().multiply(o.at) : M }), at); }
      else sitter(put, at, seat, M);
      const { desk: d, chairs: k } = BLOCK;
      block.push(box(x - d.x, x + d.x, z + d.z0, z + d.z1, 0, d.h, { tag: 'desk', cam: false }), box(beside ? x + .05 : x - k.x, x + k.x, z + k.z0, z + k.z1, 0, k.h, { tag: 'chair', cam: false }),
        /* nobody stands on a classmate, nobody reads the board through one, and the camera does not sit inside one */
        box(c.x - .2, c.x + .2, z + k.z0, z + k.z1, k.h, 1.8, { tag: 'classmate', cam: false, hides: true }),
        box(c.x - .2, c.x + .2, c.z - .25, c.z + .2, .5, 1.3, { tag: 'classmate', veil: true }));
      if (game.say) spots.push({ id: 'seat-' + seat.id, x: c.x, z: c.z, w: .4, d: .4, get reach() { return awake(1.45); }, verb: 'Μίλα', title: seat.name, do: () => one && game.scene ? talk(seat, one) : game.say(seat.line, { who: one ?? { who: seat.name, voice: seat.voice ?? 'office' } }) });
    }
    for (const a of awards) award(put, at, a.kind, SHOW[a.at](a.n));
    solids.push(...block);
    desks = fb.build();
    scene.add(desks);
    world.grid = null;
  }

  function warmUp(n) {
    warm = warmth(n);
    for (const material of [m, wood]) material.color.setRGB(1 + .3 * warm, 1 + .17 * warm, 1 - .03 * warm);
    slate?.tint(new THREE.Color('#dcd8e8').lerp(new THREE.Color('#fbf4e2'), warm));
    dusk.color.copy(COLD).lerp(WARM, warm); dusk.intensity = (.46 + .14 * warm) * Math.PI;
    scene.background.copy(BACK[0]).lerp(BACK[1], warm);
    flicker = trying(n);
    for (let i = 0; i < LAMPS.length; i++) paintLamp(i, i < lit(n));
    /* Light on the floor is paid for by the pixel, so only under the lamps that are on. The one that tries does not get that far. */
    pools.visible = lit(n) > 0; pools.geometry.setDrawRange(0, lit(n) * 6);
  }

  /** saved, awards: ids. count: how many are back, if that is more than the names. */
  function fill({ saved = [], awards = [], count: back = 0 } = {}) {
    const { here, shown: got } = present({ saved, awards, count: back }), key = here.map(s => s.id).join() + '|' + got.map(a => a.id + a.n).join();
    if (key === shown) return;
    shown = key; written = awards.includes('june-1a');
    furnish(here, got);
    if (here.length !== count || written) { count = here.length; chalkUp(); says.n = count; says.list = boardSays(count, !!game.mem?.slept); warmUp(count); }
  }
  const slate = game.writing?.({ at: { x: 0, y: (BOARD.y0 + BOARD.y1) / 2, z: -D + .06 }, w: BOARD.x * 2, h: BOARD.y1 - BOARD.y0, ground: picture(), ink: CHALK, worn: .2 });
  const mem = game.mem ?? {};
  /* drawn: how much of the lecture is on the board. Once it has been given it stays there. */
  let drawn = mem.slept ? DRAWN : 0;
  /** The board says how many are here, what he has drawn, and what has been written on the sheet. */
  function chalkUp() { slate?.draw(pen => chalk(pen, { n: count, drawn, ...written && { filled: ['1α'], plan: plan() } })); }

  /* ---------- The professor ---------- */
  const prof = game.actor?.({ ...role('professor'), ...PROF.left, give: .15, y: 0 }) ?? null;
  spots.push(own[own.length] = { id: 'professor', get x() { return prof?.x ?? 0; }, get z() { return prof?.z ?? 0; }, w: .7, d: .7, get reach() { return awake(1.5); }, verb: 'Μίλα', title: TEXT.professor, do: () => game.say(mem.slept ? TEXT.rules : TEXT.hello.slice(1), { who: prof }) });
  /* What he does while he speaks: he walks along the board, and each thing appears where his hand is. at: where he stands for it, secs: how long it takes.
     The first is the line, and it grows as he walks. */
  const TALE = [{ at: 3.75, z: -3.42, secs: 5 }, { at: -1.7, z: -3.3, secs: 2.4 }, { at: -1.7, z: -3.3, secs: 1.6 }, { at: 3.75, z: -3.42, secs: 1.8 }, { at: PROF.left.x, z: PROF.left.z, secs: 3 }];
  let want = drawn, sent = -1, scratch = 0, shownAt = -1;
  function draws(dt) {
    if (drawn > want - 1e-4 || !prof) { drawn = Math.min(drawn, want); return; }
    const i = Math.floor(drawn + 1e-4), t = TALE[i];
    if (sent !== i) {
      sent = i;
      prof.walk(t.at, t.z, { yaw: i === 4 ? .5 : Math.PI + (i === 3 ? .7 : -.5) * (i ? 1 : 0), run: want - drawn > 1.2 }).then(there => { if (there && i === 4) prof.look('hero'); });
      if (i < 4) prof.look('ahead');
    }
    /* He draws within reach of his arm, but nobody waits for him longer than for two things. Who has read ahead sees him hurry. */
    if (i && Math.abs(prof.x - t.at) > (i === 4 ? 2.6 : 1.2) && want - drawn < 2.5) return;
    drawn = Math.min(want, i + 1, drawn + dt / t.secs * (want - drawn > 1.6 ? 2 : 1));
    if (Math.floor(drawn * 24) !== shownAt) { shownAt = Math.floor(drawn * 24); chalkUp(); }
    if ((scratch -= dt) <= 0) { scratch = .34; game.sound?.('chalk', { x: prof.x, z: -D, gain: .7 }); }
  }

  /* ---------- Falling asleep, and waking up ---------- */
  const flat3 = (x, y) => ({ x: x - BOARD.x, y: BOARD.y1 - y, z: -D + .07 });
  const loops = SKETCH.lamps.concat(SKETCH.circles).map(({ x, y, r }) => Array.from({ length: 19 }, (_, i) => [x + Math.cos(i / 18 * TAU) * r, y + Math.sin(i / 18 * TAU) * r]));
  let lens = null, dozing = false, lecturing = false, greeted = false, seated0 = false;
  scene.onBeforeRender = (_, __, camera) => { lens = camera; };
  /** The strokes of the board where the eye sees them now: the line, the box and its two lamps, and apart from them the two circles. */
  function onLids() {
    if (!lens) return;
    const on = strokes => strokes.map(points => points.map(([x, y]) => projected(flat3(x, y), { camera: lens }) ?? [0, 0]));
    eyes.marks = on([SKETCH.line, SKETCH.box, loops[0], loops[1]]); eyes.rest = on([loops[2], loops[3], [[SKETCH.circles[0].x + .26, .84], [SKETCH.circles[1].x - .26, .84]]]);
  }
  /** Where one goes on: where he was, or the hill over the village. */
  const next = () => { const to = resumeAt(COURSE, save.course(COURSE).at); return to === COURSE ? 'k25/coast' : to; };
  async function leave() {
    if (await game.travel(next(), { from: COURSE, with: { asleep: true } })) return;
    clear(); game.audio?.mood('inside'); dozing = false; game.hero.freeze(false); game.frame(null);
  }
  function sit() {
    if (dozing || lecturing) return;
    const h = game.hero;
    h.place(MINE.x, MINE.z, Math.PI, MINE.seat); h.freeze('calm'); h.act('sit'); game.sound?.('chair', MINE);
    game.frame(SEATED, .9);
    if (mem.slept) return void nap();
    lecturing = true;
    game.scene('lecture', async s => {
      try {
        await s.wait(.8);
        prof?.look(null);
        for (const [i, { text, draw }] of LECTURE.entries()) {
          want = draw;
          if (i === LECTURE.length - 1) prof?.look('hero');
          await s.say(prof, text);
        }
        for (let left = 9; drawn < DRAWN && left > 0; left -= .1) await s.wait(.1);
        await drift(s);
        mem.slept = true; game.keep(); leave();
      } finally { lecturing = false; prof?.look(null); }
    }, { free: true });
  }
  /** He has heard the lecture: two seconds, and he is there. */
  function nap() {
    dozing = true;
    game.scene('nap', async s => { await s.wait(.9); eyes.open = 1; game.audio?.mood('silence'); await s.wait(1.1, k => { eyes.open = 1 - k * k * (3 - 2 * k); eyes.dim = .5 * k; eyes.draw(); }); leave(); }, { free: true });
  }

  /** Six seconds: the words come slower and lower, the lids are heavy, and the chalk stays when everything else has gone. */
  async function drift(s) {
    dozing = true;
    const eye = { from: { ...DROWSY.from }, at: { ...DROWSY.at }, across: 1 }, soft = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
    /* [at which second, how far open]: twice he catches himself */
    const OPEN = [[0, 1], [1.5, .92], [2.5, .3], [3, .34], [3.5, .8], [4, .74], [5, .1], [5.3, .12], [5.75, .46], [6.05, .4], [7, 0]];
    const NOD = [[0, 0], [1.4, .06], [2.6, .5], [3.4, .02], [4, .1], [5.2, .72], [5.7, .2], [7, 1]];
    const curve = (list, t) => { const i = list.findIndex(([a]) => a > t); if (i < 0) return list.at(-1)[1]; const [a, u] = list[i - 1], [b, v] = list[i]; return u + (v - u) * soft((t - a) / (b - a)); };
    game.goal?.(null);
    s.look(eye, { secs: 1.2 });
    game.audio?.mood('silence'); game.audio?.bed('room', 0, 5);
    s.say(prof, TEXT.sleepy, { slow: 2.3, flows: true, voice: { like: 'cow', pitch: .82, speed: .6, rough: .1 } }).catch(() => {});
    let snored = 0;
    await s.wait(7, k => {
      const t = k * 7, n = curve(NOD, t), near = .55 * soft(t / 7);
      Object.assign(eye.from, { x: DROWSY.from.x - near * .5, y: DROWSY.from.y - .12 * n, z: DROWSY.from.z - near });
      Object.assign(eye.at, { x: DROWSY.at.x + .15 * n, y: DROWSY.at.y - 1.5 * n * n });
      eyes.open = curve(OPEN, t); eyes.dim = .1 * soft(t / 2) + .34 * soft((t - 2.2) / 1.4) + .3 * soft((t - 4.6) / 1.6); eyes.ink = .5 * soft((t - 2.4) / 1.4) + .5 * soft((t - 4.8) / 1.5); eyes.faint = eyes.ink;
      onLids(); eyes.draw();
      const breath = Math.floor((t - 1.2) / 2.7);
      if (t > 1.2 && breath >= snored) { snored = breath + 1; game.sound?.('snore', { x: 2.36, z: 2.3 }); }
    });
    /* It is dark, and only the chalk is there. */
    await s.wait(.9, k => { eyes.faint = 1 - soft(k * 1.2); eyes.draw(); });
  }

  const ids = o => Object.keys(o ?? {}).filter(k => o[k]);
  function refresh() {
    const c = save.course(COURSE);
    seen = game.progress?.(COURSE) ?? null;
    anybody = ids(c.saved).length > 0;
    fill({ saved: ids(c.saved), awards: ids(c.awards), count: seen?.saved ?? 0 });
  }
  refresh();

  return {
    scene, world, mood: 'inside', fill,
    spots,
    get count() { return count; },
    /* From the yard: two steps inside (entry() in room.js). From the other country: in his chair. */
    spawn: from => dreamt(from) ? { x: MINE.x, z: MINE.z, y: MINE.seat, ...SEATED } : entry(innerWidth < innerHeight),
    exit: EXIT, sounds: new URL('./sounds.js', import.meta.url),
    lightAt: (x, z) => inPatch(x, z) ? 1 : .12 + .5 * warm,
    start(from) {
      dozing = lecturing = false; refresh(); game.fetch?.(next());
      if (!mem.slept) { drawn = want = 0; sent = -1; chalkUp(); }
      prof?.place(PROF.left.x, PROF.left.z, PROF.left.yaw);
      game.audio?.bed('room', 1, .5);
      if (!dreamt(from)) { clear(); greeted = false; return; }
      /* He wakes up in his chair, whichever way he got here. */
      eyes.open = 0; eyes.draw(); greeted = true;
      if (!mem.slept) { mem.slept = true; drawn = want = DRAWN; chalkUp(); }
      game.hero.act('sit'); game.frame(SEATED, 0); seated0 = true;
      setTimeout(() => openEyes(1.7), 280);
      if (!mem.back) { mem.back = true; game.keep(); game.scene('back', async s => { await s.wait(1.6); prof?.look('hero'); await s.say(prof, TEXT.back); prof?.look(null); }, { free: true }); }
    },
    stop() { prof?.look(null); },
    update(dt, time, who) {
      /* Somebody was freed, or the progress came from another computer, while the player stood here. */
      if (game.progress && game.progress(COURSE) !== seen) refresh();
      if (!lecturing && !dozing) game.goal?.(...!mem.slept ? [TEXT.goals.sit, { at: { x: MINE.x, y: 1.25, z: MINE.z } }] : [anybody ? TEXT.goals.talk : TEXT.goals.on]);
      else if (!dozing) { game.goal?.(TEXT.goals.listen); if (game.hero.doing !== 'sit') game.hero.act('sit'); }
      chairSpot.title = mem.slept ? TEXT.chair.title : TEXT.chair.first;
      draws(dt);
      /* As he comes in and walks to his chair. */
      if (!greeted && !mem.slept && !lecturing && prof) { greeted = true; prof.look('hero'); game.say(TEXT.hello, { who: prof }); }
      /* He gets up: the camera is behind him again. */
      if (seated0 && !lecturing && !dozing && game.hero.doing !== 'sit') { seated0 = false; game.frame(null); }
      for (const s of sitting) {
        wake(s, s.extra.talk || s.heeds || (who.x - s.x) ** 2 + (who.z - s.z) ** 2 < NEAR[s.live ? 1 : 0]);
        const p = Math.floor(time * POSES + s.phase);
        if (s.live && p !== s.shown) { s.shown = p; s.p.strike('sit', time, s.extra); }
      }
      const p = Math.floor(time * POSES);
      if (p === tick) return;
      tick = p;
      if (p % 8 === 0 && sitting.length) { const s = sitting[(p / 8) % sitting.length]; if (!s.live) { s.p.strike('sit', time, s.extra); press(s); } }
      /* the next lamp tries: mostly dead, sometimes a few goes in a row */
      if (flicker >= 0) paintLamp(flicker, (p * 7919 % 97 < 9) || (p % 160 > 128 && p * 31 % 5 < 2));
    }
  };
}
