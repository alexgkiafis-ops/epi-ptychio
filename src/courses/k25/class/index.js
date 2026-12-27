/* The final explanation continues on a quiet frame. The invitation to the exam expires on leaving.
   Classroom Κ25, Θεωρία Υπολογισμού (docs/world.md, moments 1 and 2). Thirteen desks in rows, each with its chair and a thing or two on it, and the class
   is asleep on twelve of them, each in his own way. The professor goes on in a low voice. You sit down at the empty desk, he draws the country on the
   board without knowing it, and you fall asleep too: that is how one gets to the other country, and the menu's «Ξύπνα» is how one comes back, to the
   same desk, with one's head on it. Whoever is helped over there wakes up here, sits up and is busy with something: who is awake is how far the game
   has got. Nothing is counted, and no desk ever moves. The lamps come on one for every three who are awake, and the room gets warmer.
   Who sits where, what lies there, and how each sleeps, is in seats.js. Its own light, not the yard's.
   x: -W at the windows to W. z: -D at the blackboard to D at the way out. Those measures are in room.js, with where the pigeon comes
   in and goes out, and how somebody who sits is looked at while it speaks: it turns its head, and the camera goes round to its face.
   The eyelids, and the chalk that stays on them, are in eyes.js. How the pigeon sits, sleeps and gets off its chair: src/player/moves.js.

     createPlace(game) → a place (docs/engine.md), which also has
       fill({ saved, awards, count })   show this class: lists of ids, and how many are awake if we do not know all their names.
                                        The room does it by itself from the save, whenever you walk in and whenever it changes
       count                            how many are awake
     Awards get a cup on the shelf by the east wall, a frame or a rosette on the cork board by the door, or a plant on a
     window sill (AWARDS in seats.js).
   What is on the blackboard is really written on it (board.js), and written again when the sheet of June is done.
   The end of the story is here too (docs/world.md, «Το τέλος»): when the sun has set in the other country, all twelve are awake. Whoever wakes up then
   sees them all sit up, and is asked to the board: there he draws the third lamp himself (answer.js). game.mem: end (he was sent here awake),
   twelve (he has seen them all awake), text (his strokes), answered (as soon as the answer is on the board, the yard and the hall open the exam). The professor still owes the unread part of his answer.
   Until the road goes on over there, it ends here, plainly, as soon as he has spoken with everybody who woke up (../sofar.js): met, { id: true }. */
import { createLessons } from '../story.js';
import * as THREE from 'three';
import { PIGEON_SCALE } from '../../../config.js';
import { hasBag, wear as shoulder } from '../../../content/bag.js';
import { box } from '../../../engine/physics.js';
import { rig } from '../../../engine/rig.js';
import { batch, flat } from '../../../engine/batch.js';
import { dice, fill, sheet, texture } from '../../../engine/paint.js';
import { loft, pose, shape } from '../../../engine/shapes.js';
import { COURSES, resumeAt } from '../../../game/places.js';
import { save } from '../../../game/save.js';
import { cast as dressed, role } from '../../../people/cast.js';
import { person } from '../../../people/people.js';
import { pouch } from '../../../player/bag.js';
import { hasScarf } from '../../../player/scarf.js';
import { button } from '../../../ui/pieces.js';
import { TAU, card, centred, crate, join, mix, pack, paint, part, pipe, tones, wear } from '../../../world/kit.js';
import { C } from '../../../world/palette.js';
import { furniture } from '../../../world/desks.js';
import { createAnswer } from './answer.js';
import { BOARD, CHALK, DRAWN, LAMP, SKETCH, WORDS, chalk } from './board.js';
import { plan } from './plan.js';
import { clear, eyes, seen as projected, shut, wake as openEyes } from './eyes.js';
import { END, LECTURE, TEXT, WANTS } from './lines.js';
import { D, DOOR, DROWSY, EXIT, H, PORTRAIT, PROF, RESTED, SEATED, W, WINDOWS, entry, heed } from './room.js';
import { BLOCK, COURSE, MINE, PILLOW, ROOM, ROWS, SEATS, TILE, boardSays, chair, lit, present, spot, trying, warmth } from './seats.js';
import { BUSY, award, pictures as small, sitter, thing } from './sitters.js';
import { SOFAR, asleep, awake as risenNow, ended, through as walked } from '../sofar.js';

const POSES = 16, SEAT = .465, DESK = .76, RAD = Math.PI / 180;
/** What the pigeon does while it is on its chair (src/player/moves.js). */
const SITS = ['seat', 'sat', 'nap', 'doze'];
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

  /* Terrazzo, a tile of 1.375 × 1.7 m: plain, or freshly mopped. North is up. */
  const T = ['#6f6a78', '#8a8490', '#a39c9f', '#bdb4ac', '#3f3a4a', '#d8cfc0'];
  const floor = kind => paint(64, 80, T, (g, w, h) => {
    g.fillStyle = kind === 'wet' ? T[1] : T[2]; g.fillRect(0, 0, w, h);
    blob(g, 86, w, h, [T[1], T[3], T[3], T[0]], .8, 2.2); blob(g, 38, w, h, [T[5], T[4]], .5, 1);
    g.fillStyle = T[0]; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h);
    if (kind === 'wet') { g.strokeStyle = T[5]; g.lineWidth = 1.2; g.globalAlpha = .7; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(-4, 8 + i * 10); g.quadraticCurveTo(30, i * 10 - 4 + (i % 2) * 12, 68, 6 + i * 10); g.stroke(); } g.globalAlpha = 1; }
  }, { grain: 12 });
  P.floor = floor('plain'); P.wet = floor('wet');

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
    { grain: 4, after: (g, w) => { centred(g, 'ΗΣΥΧΙΑ', w / 2, 5, C.red); centred(g, 'ΓΙΝΕΤΑΙ', w / 2, 15, C.ink); centred(g, 'ΜΑΘΗΜΑ', w / 2, 25, C.ink); g.fillStyle = C.ink; g.fillRect(40, 35, 16, 1); } });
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
  still.matrixAutoUpdate = false; still.userData.moves = true; /* the pose is refreshed every few frames */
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

/** The camera while he sits. While he listens on a phone on its side the talk box has the top of the picture: there it looks level, so that the
    board is under the box. woken: the lecture is over, and he has slept there. */
const seatedView = (woken = false) => woken ? RESTED : innerHeight < 480 ? { ...SEATED, pitch: .03, up: 1.5 } : SEATED;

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

  /* floor: tiles of terrazzo, and the mop has been by the door */
  for (let x = FLOOR.x0, i = 0; x < W - .01; x += TILE.x, i++) for (let z = FLOOR.z0, k = 0; z < D; z += TILE.z, k++) {
    const a = Math.max(z, -D), c = Math.min(z + TILE.z, D), wet = Math.abs(x + TILE.x / 2) < TILE.x && z > 2.6, pic = at[wet ? 'wet' : 'floor'], flip = !wet && (i * 7 + k * 3) % 2;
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
    add(crate(-W, -W + .2, .16, .8, z0 + .15, z1 - .15, { X: at.radiator, all: part(at.radiator, 0, 0, .1, 1) }), { line: true });
  }
  for (const [x, z] of LAMPS) add(crate(x - .7, x + .7, H - .09, H, z - .09, z + .09, { all: part(at.lamp, 0, 0, .2, 1), y: at.lamp }), { tint: '#c8c0d8', line: true });

  /* room for what awards bring: a shelf along the east wall, and a cork board by the door */
  add(crate(W - SHELF.deep, W, SHELF.y - .04, SHELF.y, SHELF.z0, SHELF.z1, at.wood), { line: true });
  for (const z of [SHELF.z0 + .3, (SHELF.z0 + SHELF.z1) / 2, SHELF.z1 - .3]) add(crate(W - SHELF.deep + .04, W, SHELF.y - .26, SHELF.y - .04, z - .02, z + .02, at.dark), { tint: '#c8c0d8' });
  add(crate(CORK.x0, CORK.x1, CORK.y0, CORK.y1, D - .035, D, { z: part(at.wood, 0, 0, 1, .2), all: at.wood }), { line: true });
  for (let x = CORK.x0 + .06; x < CORK.x1 - .1; x += .845) add(card([x + .845, CORK.y0 + .06, D - .042], [x, CORK.y0 + .06, D - .042], [x, CORK.y1 - .06, D - .042], [x + .845, CORK.y1 - .06, D - .042], at.cork), { tint: '#e8e0f0' });
  add(card([CORK.x1 - 1, CORK.y1 - .26, D - .049], [CORK.x0 + 1, CORK.y1 - .26, D - .049], [CORK.x0 + 1, CORK.y1 - .02, D - .049], [CORK.x1 - 1, CORK.y1 - .02, D - .049], at.honours), { tint: '#e8e0f0' });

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
  /* your own desk, with nothing on it yet, and its chair, pulled out */
  for (const [thing, at] of [[F.desk, pose(MINE.desk.x, 0, MINE.desk.z, Math.PI + .02)], [F.chair, pose(MINE.chair.x, 0, MINE.chair.z, Math.PI - .05)]]) { b.add(thing.wood, wood, { at, line: true, tint: '#f0e4d8' }); b.add(thing.legs, wood, { at }); }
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
    /* What the camera keeps clear of: the radiators and the window sills over them, and the shelf and the ledge for the chalk, whose boards would hang before the lens. */
    box(-BOARD.x - .08, BOARD.x + .08, -D, -D + .18, BOARD.y0 - .1, BOARD.y0, { tag: 'ledge', veil: true }),
    ...WINDOWS.map(w => box(-W, -W + .22, w.z0 - .1, w.z1 + .1, 0, 1, { tag: 'sill', veil: true })),
    box(W - SHELF.deep, W, SHELF.z0, SHELF.z1, SHELF.y - .26, SHELF.y + .4, { tag: 'shelf', veil: true }),
    box(W - SHELF.deep, W, SHELF.z0, SHELF.z1, SHELF.y - .26, SHELF.y + .4, { tag: 'shelf', cam: false }),
    box(MINE.chair.x - .2, MINE.chair.x + .2, MINE.chair.z - .24, MINE.chair.z + .2, 0, MINE.seat, { tag: 'chair', cam: false }), box(MINE.chair.x - .2, MINE.chair.x + .2, MINE.chair.z + .2, MINE.chair.z + .25, 0, .86, { tag: 'chair', cam: false }),
    box(MINE.desk.x - BLOCK.desk.x, MINE.desk.x + BLOCK.desk.x, MINE.desk.z + BLOCK.desk.z0, MINE.desk.z + BLOCK.desk.z1, 0, BLOCK.desk.h, { tag: 'desk', cam: false })
  ];
  /* With a wall at his back the lens comes close and looks into the room over his head (camera.js): from above he would see the floor and nothing else. */
  const world = { solids, narrow: () => .12, surface: (floor, x, z) => z > 2.6 && Math.abs(x) < TILE.x ? 'wet' : 'tile' };

  /* ---------- Who is awake ---------- */

  /** The goal line, and what it asks and why: the tools read that back (probe.asks). */
  let asks = { want: null, why: null };
  const goal = (text, o) => { asks = { want: o?.want ?? null, why: o?.why ?? null }; game.goal?.(text, o); };

  const cast = new Map(), sitting = [];
  const blackboardSpot = { id: 'blackboard', x: 0, z: -D + .2, w: BOARD.x * 2, reach: 1.7, verb: () => asked() ? 'Γράψε' : 'Διάβασε', title: 'Πίνακας', when: () => !answer.on, do: () => asked() ? toBoard() : game.say?.(boardSays(!!mem.slept, !!mem.text)) };
  /** While the lecture lasts, and while his eyes close, nobody can be spoken to. */
  const awake = reach => lecturing || dozing ? 0 : reach;
  let spoken = -9;   /* when the last line was still on the screen. The E that closed it does not start it again: for a moment nobody answers */
  const rested = () => !(game.time - spoken < 1);
  const onChair = () => SITS.includes(game.hero?.doing);
  /* Whoever has just woken up there gets up with E, and nothing else. Once it was «Κοιμήσου ξανά»: the key that had closed a line put him to sleep again, and he woke up, and went in a
     circle. His desk takes him back when he has stood for a moment, and for longer where nothing is left to do over there. */
  let rose = -9;
  const chairSpot = { id: 'chair', x: MINE.chair.x, z: MINE.chair.z, w: .4, d: .4, get reach() { return lecturing || dozing || lifting || staging || !onChair() && game.time - rose < (through() ? 3 : 1.2) ? 0 : 1.35; }, when: rested,
    verb: () => onChair() ? TEXT.chair.up : mem.slept && !over() ? TEXT.chair.again : TEXT.chair.verb, title: TEXT.chair.first, do: () => { if (!onChair()) sit(); else if (seated0) { seated0 = false; getOff(); } } };
  const own = [blackboardSpot, chairSpot], spots = [...own];
  let desks = null, block = [], shown = '', written = false, count = -1, warm = 0, flicker = -1, tick = -1, seen = null;

  /** Asleep on its desk: the back comes forward until the head lies on what is there, a cheek goes down, and the arms go where it put them.
      A wing stays at the side (src/people). → what puts it there again after every strike. */
  function slump(p, extra, nap) {
    const j = p.joints, size = p.measures?.S ?? p.tall * .2, top = DESK + (PILLOW[nap.on] ?? 0) + size * (nap.rest ?? .4), doze = extra.doze, arms = j.wingL ? 'lap' : nap.arms;
    const fit = () => {
      j.head.rotation.y = (nap.turn ?? 0) * RAD;
      if (arms === 'lap') return;
      for (const [s, sign] of [['L', 1], ['R', -1]]) {
        const out = arms === 'reach' && sign * (nap.turn ?? 1) < 0;   /* the arm that the face is turned away from lies stretched out */
        j['arm' + s].rotation.set(-(doze.lean + (out ? 88 : 74)) * RAD, 0, sign * (out ? 6 : 16) * RAD);
        j['fore' + s].rotation.set(-(out ? 8 : 96) * RAD, -sign * (out ? 0 : 80) * RAD, 0);
      }
    };
    let lo = 15, hi = 82;
    p.strike('sit', 0, extra);   /* the first pose of something new is only halfway there */
    for (let i = 0; i < 7; i++) {
      doze.lean = (lo + hi) / 2;
      p.strike('sit', 0, extra); fit(); p.root.updateMatrixWorld(true);
      if (v3.set(0, size * .5, 0).applyMatrix4(j.head.matrixWorld).y > top) lo = doze.lean; else hi = doze.lean;
    }
    return fit;
  }

  /** He has a question: his right arm is up, and stays up. A wing stays at the side. → what puts it there again after every strike. */
  const raised = p => () => { const j = p.joints; if (j.wingR || !j.armR) return; j.armR.rotation.set(-175 * RAD, 0, -25 * RAD); j.foreR?.rotation.set(0, 0, 0); };

  /** Somebody from src/people on a chair, or null if it will not be made: then a stand-in sits there (sitters.js). nap: asleep on the desk. */
  function seated(seat, c, nap = null) {
    const key = nap ? `${seat.id} asleep` : seat.id;
    if (cast.has(key)) return cast.get(key);
    let one = null;
    try {
      const look = nap ? { ...seat.look, ...nap.look, face: { ...seat.look.face, lids: 1 } } : seat.look;
      const p = seat.cast ? dressed(seat.cast, look) : person(look), gaze = nap ? null : seat.gaze ?? null, hips = p.joints.hips?.position.y ?? p.tall * .4;
      const extra = { seat: SEAT, look: gaze, talk: false, doze: nap && { nod: nap.nod ?? 12, tilt: nap.tilt ?? 0, roll: nap.roll ?? 0, mouth: nap.mouth ?? .12, lean: 50, arms: 'lap' } };
      /* Leave the narrow way between the rows open even when a sleeper leans over the desk. */
      p.root.position.set(c.x, 0, c.z + .04 + (nap?.back ?? 0)); p.root.rotation.y = Math.PI;
      const fit = nap ? slump(p, extra, nap) : seat.doing === 'hand' ? raised(p) : null;
      /* face: how high its eyes are now that its hips are on the chair. side: where the camera goes when somebody speaks to it from straight
         behind or ahead: to where its two desks have a way past them and not another desk, 1 east, -1 west */
      one = { p, extra, gaze, stills: [copyOf(p.body), copyOf(p.line)], live: null, x: c.x, z: c.z, face: p.eye - hips + SEAT + .08, side: seat.col % 2 ? 1 : -1, heeds: false,
        name: seat.name, voice: seat.voice ?? 'office', phase: cast.size / 7, shown: -1, talk(on) { extra.talk = on; }, strike(t) { p.strike('sit', t, extra); fit?.(); } };
      one.strike(0); one.strike(0);   /* twice: the first pose of something new is only halfway there, and this one stands still until its turn comes */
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
        s.say(one, COURSES[COURSE].saved[seat.id].line).then(() => { greets(seat.id); over = true; }, () => {});
        while (!over && Math.hypot(h.x - x, h.z - z) < PORTRAIT.leave) await s.wait(.05);
      } finally { one.heeds = false; one.extra.look = one.gaze; }
    }, { free: true });
  }

  /** He has spoken with him since he woke up. */
  const greets = id => { mem.met = { ...mem.met, [id]: true }; game.keep?.(); };
  /** The next one who is awake and has not been spoken to: over his head the goal has its mark. */
  const risen = [], unmet = () => { const s = risen.find(o => !mem.met?.[o.id]); return s ? { at: { x: s.x, y: 1.75, z: s.z } } : {}; };

  /** Every desk with its chair and its things, and at each of them somebody: awake and busy if he is `here`, else asleep on it. */
  function furnish(here, awards) {
    if (desks) { scene.remove(desks); desks.traverse(o => { o.geometry?.dispose(); if (o.material && o.material !== wood && o.material !== m) o.material.dispose(); }); }
    for (const s of sitting) { scene.remove(s.p.root, ...s.stills); s.live = null; }
    risen.length = 0;
    /* Only what was put here by the last class: the list also has what characters stand on. */
    for (const s of block) solids.splice(solids.indexOf(s), 1);
    block = []; spots.length = 0; spots.push(...own); sitting.length = 0;
    const fb = batch(bake), put = (s, o) => fb.add(s, m, o), { desk: d, chair: k } = BLOCK;
    for (const [n, seat] of SEATS.entries()) {
      const { x, z } = spot(seat), c = chair(seat), up = here.includes(seat), tint = inPatch(x, z) ? '#fff0d8' : '#f0e4d8', M = pose(c.x, 0, c.z, Math.PI);
      const set = (thing, x, z, turn) => { const at = pose(x, 0, z, turn); fb.add(thing.wood, wood, { at, line: true, tint }); fb.add(thing.legs, wood, { at }); };
      /** On the top of the desk, as whoever sits there sees it: so far to his left, so far ahead of his chair. */
      const lay = (name, dx, dz, turn = 0) => thing(put, at, name, M.clone().multiply(pose(dx, DESK, dz, turn)));
      set(F.desk, x, z, Math.PI + (seat.col % 2 ? .03 : -.04));
      set(seat.look.species === 'tortoise' ? F.stool : F.chair, c.x, c.z, Math.PI + .06 * seat.side);   /* a shell would be in the back of a chair */
      /* its things: the first on the side it leans to, the second on the other */
      seat.has.forEach((name, i) => lay(name, (i ? -1 : 1) * seat.side * (.41 + .03 * i), .6 - .1 * i, ((n * 5 + i * 3) % 7 - 3) * .16));
      const title = { id: 'seat-' + seat.id, verb: 'Μίλα', title: seat.name };
      block.push(box(x - d.x, x + d.x, z + d.z0, z + d.z1, 0, d.h, { tag: 'desk', cam: false }), box(c.x - k.x, c.x + k.x, z + k.z0, z + k.z1, 0, k.h, { tag: 'chair', cam: false }));
      const nap = up ? null : seat.nap, one = seated(seat, c, nap);
      if (one) { sitting.push(one); wake(one, false); }
      if (nap) {
        /* what the head lies on, and what else lies there while he sleeps */
        if (nap.on === 'book' || nap.on === 'books' || nap.on === 'notes') lay(nap.on === 'book' ? 'open' : nap.on, .02 * seat.side, .52, .1 * seat.side);
        if (nap.with) lay(nap.with, -seat.side * .38, .5, .5 * seat.side);
        /* he lies over his desk: nobody stands on him, and the camera does not sit inside him */
        block.push(box(c.x - .25, c.x + .25, z + d.z0, z + k.z1, d.h, 1.25, { tag: 'classmate', cam: false }));
        spots.push({ ...title, x: c.x, z: c.z, w: .4, d: .4, get reach() { return awake(1.3); }, when: rested, do: () => game.say(TEXT.asleep) });
        continue;
      }
      risen.push({ id: seat.id, x: c.x, z: c.z });
      if (one) { if (!BUSY[seat.doing]?.held) BUSY[seat.doing]?.things?.((s, o = {}) => put(s, { ...o, at: o.at ? M.clone().multiply(o.at) : M }), at); }
      else sitter(put, at, seat, M);
      block.push(
        /* nobody stands on a classmate, nobody reads the board through one, and the camera does not sit inside one */
        box(c.x - .2, c.x + .2, z + k.z0, z + k.z1, k.h, 1.8, { tag: 'classmate', cam: false, hides: true }),
        box(c.x - .2, c.x + .2, c.z - .25, c.z + .2, .5, 1.3, { tag: 'classmate', veil: true }));
      if (game.say) spots.push({ ...title, x: c.x, z: c.z, w: .4, d: .4, get reach() { return awake(1.45); }, when: rested, do: () => { if (one && game.scene) return talk(seat, one); greets(seat.id); game.say(COURSES[COURSE].saved[seat.id].line, { who: one ?? { who: seat.name, voice: seat.voice ?? 'office' } }); } });
    }
    for (const a of awards) award(put, at, a.kind, SHOW[a.at](a.n));
    solids.push(...block);
    desks = fb.build();
    for (const o of desks.children) if (o.name) o.name = 'things';   /* they are in the same picture as the walls, and are none (tools/look.js) */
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

  /** saved, awards: ids. count: how many are awake, if that is more than the names. */
  function fill({ saved = [], awards = [], count: back = 0 } = {}) {
    const { here, shown: got } = present({ saved, awards, count: back }), key = here.map(s => s.id).join() + '|' + got.map(a => a.id + a.n).join();
    if (key === shown) return;
    const sheet = awards.includes('june-1a'), fresh = sheet !== written;
    shown = key; written = sheet;
    furnish(here, got);
    if (here.length !== count || fresh) { count = here.length; chalkUp(); warmUp(count); }
  }
  const slate = game.writing?.({ at: { x: 0, y: (BOARD.y0 + BOARD.y1) / 2, z: -D + .06 }, w: BOARD.x * 2, h: BOARD.y1 - BOARD.y0, ground: picture(), ink: CHALK, worn: .2 });
  const mem = game.mem ?? {};
  /* drawn: how much of the lecture is on the board. Once it has been given it stays there. */
  let drawn = mem.slept ? DRAWN : 0;
  /** The board says what he has drawn, what the player has answered, and what has been written on the sheet. */
  function chalkUp() { slate?.draw(pen => chalk(pen, { drawn, answer: his, ...written && { filled: ['1α'], plan: plan() } })); }

  /* ---------- The professor ---------- */
  const prof = game.actor?.({ ...role('professor'), ...PROF.left, give: .15, y: 0 }) ?? null;
  let says = [];   /* what he has still to say to whoever is on his feet, line by line (update). Whoever sits down has the lecture instead */
  spots.push(own[own.length] = { id: 'professor', get x() { return prof?.x ?? 0; }, get z() { return prof?.z ?? 0; }, w: .7, d: .7, get reach() { return awake(1.5); }, when: rested, verb: 'Μίλα', title: TEXT.professor, do: () => { says = [mem.answered ? END.exam : asked() ? END.come : !mem.slept ? TEXT.hello[1] : [count > 3 ? TEXT.waking : TEXT.rules[0], ...through() ? [] : [TEXT.rules[1]]]].flat(); } });   /* the first of his rules only as long as it is true, and the second as long as there is something to sleep for */
  /* What he does while he speaks: he walks along the board, and each thing appears where his hand is. at: where he stands for it, secs: how long it takes.
     The first is the line, and it grows as he walks. */
  const TALE = [{ at: 3.75, z: -3.42, secs: 5 }, { at: -1.7, z: -3.3, secs: 2.4 }, { at: -1.7, z: -3.3, secs: 1.6 }, { at: 3.75, z: -3.42, secs: 1.8 }, { at: PROF.left.x, z: PROF.left.z, secs: 3 }];
  let want = drawn, sent = -1, scratch = 0, shownAt = -1, rush = false;   /* rush: he has said it all, and nobody waits for the chalk */
  function draws(dt) {
    if (drawn > want - 1e-4 || !prof) { drawn = want; return; }   /* a hair less than all of it, and the lecture would wait for the chalk */
    const i = Math.floor(drawn + 1e-4), t = TALE[i];
    if (sent !== i) {
      sent = i;
      prof.walk(t.at, t.z, { yaw: i === 4 ? .5 : Math.PI + (i === 3 ? .7 : -.5) * (i ? 1 : 0), run: rush || want - drawn > 1.2 }).then(there => { if (there && i === 4) prof.look('hero'); });
      if (i < 4) prof.look('ahead');
    }
    /* He draws within reach of his arm, but nobody waits for him longer than for two things. Who has read ahead sees him hurry. */
    if (!rush && i && Math.abs(prof.x - t.at) > (i === 4 ? 2.6 : 1.2) && want - drawn < 2.5) return;
    drawn = Math.min(want, i + 1, drawn + (rush ? dt / .6 : dt / t.secs * (want - drawn > 1.6 ? 2 : 1)));
    if (Math.floor(drawn * 24) !== shownAt) { shownAt = Math.floor(drawn * 24); chalkUp(); }
    if ((scratch -= dt) <= 0) { scratch = .34; game.sound?.('chalk', { x: prof.x, z: -D, gain: .7 }); }
  }

  /* ---------- Falling asleep, and waking up ---------- */
  const flat3 = (x, y) => ({ x: x - BOARD.x, y: BOARD.y1 - y, z: -D + .07 });
  const loops = SKETCH.lamps.concat(SKETCH.circles).map(({ x, y, r }) => Array.from({ length: 19 }, (_, i) => [x + Math.cos(i / 18 * TAU) * r, y + Math.sin(i / 18 * TAU) * r]));
  let lens = null, dozing = false, lecturing = false, greeted = false, came = null, seated0 = false, lifting = false, gaze = null;   /* seated0: he is on his chair. lifting: and his head is still on the desk. gaze: where his eyes are during the lecture */
  scene.onBeforeRender = (_, __, camera) => { lens = camera; };
  /** The strokes of the board where the eye sees them now: the line, the box and its two lamps, and apart from them the two circles. */
  function onLids() {
    if (!lens) return;
    const look = projected(lens), on = strokes => strokes.map(points => points.map(([x, y]) => look(flat3(x, y)) ?? [0, 0]));
    eyes.marks = on([SKETCH.line, SKETCH.box, loops[0], loops[1]]); eyes.rest = on([loops[2], loops[3], [[SKETCH.circles[0].x + .26, .84], [SKETCH.circles[1].x - .26, .84]]]);
  }
  /** Is there nothing left to do over there, for now (../sofar.js)? Then nothing here sends him back to sleep. */
  const through = () => !over() && walked(save.course(COURSE));
  /** Where one goes on: where he was, or the hill over the village. */
  const next = () => { const to = resumeAt(COURSE, save.course(COURSE).at); return to === COURSE ? 'k25/coast' : to; };
  async function leave() {
    const to = next();
    /* The coast opens his eyes itself, with the chalk still on them. In every other region they open here. */
    if (await game.travel(to, { from: COURSE, with: { asleep: true } })) return to === 'k25/coast' ? undefined : void openEyes(1.7);
    clear(); game.audio?.mood('inside'); dozing = false; game.hero.freeze(false); game.frame(null);
  }
  function sit() {
    if (dozing || lecturing) return;
    const h = game.hero;
    says = [];
    if (!onChair()) { h.place(MINE.x, MINE.z, Math.PI, MINE.seat); h.act('seat'); game.sound?.('chair', MINE); game.frame(seatedView(!!mem.slept), .9); seated0 = true; }
    h.freeze('calm');
    if (mem.slept) return void nap();
    lecturing = true;
    game.scene('lecture', async s => {
      try {
        await s.wait(.8);
        prof?.look(null);
        /* An upright phone sees so little to the sides that from behind him the board is a strip, and what is drawn on it a few dots. There he
           looks at it with his own eyes, over the row in front, for as long as the professor speaks: the eyes that close in the end. They stay on the
           board, and only when he stands beside it, at one of its ends, they go as far as he is (update). */
        if (innerWidth < innerHeight) s.look(gaze = { ...DROWSY, at: { ...DROWSY.at }, across: BOARD.x * 2 + .2 }, { secs: 1.1 });
        for (const [i, { text, draw }] of LECTURE.entries()) {
          want = draw;
          if (i === LECTURE.length - 1) prof?.look('hero');
          await s.say(prof, text);
        }
        /* Whoever has read faster than he draws does not sit and wait for the chalk: the rest of it is on the board in two or three seconds. */
        rush = true;
        for (let left = 4; drawn < DRAWN && left > 0; left -= .1) await s.wait(.1);
        gaze = null; await drift(s); leave();
      } finally { lecturing = rush = false; gaze = null; prof?.look(null); }
    }, { free: true });
  }
  /* His bag. A pigeon with a pouch behind its hip does not fit between the seat and the back of a chair: so while he sits it hangs on the back of
     his chair by its strap, where he sees it, and he takes it again as he gets up. Nothing of it if he has none yet. */
  let hung = null, hangs = false;
  function hang(on) {
    on = on && hasBag() && !hasScarf();   /* the scarf hangs down his back over the bag, and both stay where they are */
    if (on === hangs) return;
    hangs = on;
    if (on && !hung) {
      const strap = pipe([[-.27, .12, -.02, .022], [-.24, .3, -.1, .022], [0, .34, -.16, .022], [.24, .3, -.1, .022], [.27, .12, -.02, .022]], 4, [0, 0, 1, 1]), all = pouch();
      hung = rig({ bag: [null, 0, 0, 0] }, [...all.map(([s, picture]) => ['bag', s, picture]), ['bag', strap, all[1][1]]], { line: .02, tall: 1 }).root;
      hung.scale.setScalar(PIGEON_SCALE); /* On the corner of the back that is away from the way: his tail comes out under the middle of it. */
      hung.position.set(MINE.chair.x + .3, .6, MINE.chair.z + .3); hung.rotation.set(.1, .3, -.05);
      scene.add(hung);
    }
    if (hung) hung.visible = on;
    game.hero.bag?.(!on && hasBag());
  }
  /** He has had enough of sitting: he slides off the chair on the side of the way, and the camera is behind him again. */
  function getOff() { const h = game.hero; rose = game.time; h.place(MINE.beside.x, MINE.beside.z, Math.PI, 0); h.act('alight'); game.frame(null); }
  /** Where he wakes up: with his head on his desk. He lifts it as his eyes open, and sits. */
  function rest(secs) { const h = game.hero; lifting = true; h.act('nap', secs).then(whole => { lifting = false; if (whole) h.act('sat'); }); game.frame(seatedView(true), 0); seated0 = true; }
  /** He has heard the lecture: two seconds, and he is there. Whoever has not seen the hill yet takes the chalk with him this time too, if he has the box before his eyes. */
  function nap() {
    dozing = true;
    const m = save.course(COURSE).places['k25/coast'], hill = next() === 'k25/coast' && !(m?.hill && m?.seen), box = () => eyes.marks.slice(1).flat().every(([x, y]) => x > 0 && x < 1 && y > 0 && y < 1);
    game.scene('nap', async s => {
      await s.wait(.5); game.hero.act('doze', 30); await s.wait(.4); eyes.open = 1; game.audio?.mood('silence');
      if (hill) { onLids(); if (!box()) eyes.marks = []; }
      await s.wait(1.1, k => { eyes.open = 1 - k * k * (3 - 2 * k); eyes.dim = .5 * k; if (hill && eyes.marks.length) { onLids(); eyes.ink = k; } eyes.draw(); });
      leave();
    }, { free: true });
  }

  /** Six seconds: the words come slower and lower, the lids are heavy, and the chalk stays when everything else has gone. */
  async function drift(s) {
    dozing = true;
    const eye = { from: { ...DROWSY.from }, at: { ...DROWSY.at }, across: 1 }, soft = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
    /* [at which second, how far open]: twice he catches himself */
    const OPEN = [[0, 1], [1.5, .92], [2.5, .3], [3, .34], [3.5, .8], [4, .74], [5, .1], [5.3, .12], [5.75, .46], [6.05, .4], [7, 0]];
    const NOD = [[0, 0], [1.4, .06], [2.6, .5], [3.4, .02], [4, .1], [5.2, .72], [5.7, .2], [7, 1]];
    const curve = (list, t) => { const i = list.findIndex(([a]) => a > t); if (i < 0) return list.at(-1)[1]; const [a, u] = list[i - 1], [b, v] = list[i]; return u + (v - u) * soft((t - a) / (b - a)); };
    goal(null);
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
    mem.slept = true; game.keep();
    /* It is dark, and only the chalk is there. */
    await s.wait(.9, k => { eyes.faint = 1 - soft(k * 1.2); eyes.draw(); });
  }

  /* ---------- The end of the story ---------- */
  /** The sun has set in the other country: from then on all twelve are awake, whoever of them was helped by hand. */
  const over = () => !!(mem.end || save.course(COURSE).awards.sunset);
  /** The professor waits for his answer. */
  const asked = () => over() && !mem.text;
  const passed = () => !!save.course(COURSE).awards.passed;
  let staging = false, stick = null;
  const tall = () => innerWidth < innerHeight, at3 = (x, y, z = -D) => ({ x: x - BOARD.x, y: BOARD.y1 - y, z });
  const SHOTS = {
    /* From the board: the whole class, and the way in from the door between the desks. */
    room: () => tall() ? { from: { x: -.35, y: 2.2, z: -3.9 }, at: { x: .25, y: .8, z: 1.9 }, across: 5.6 } : { from: { x: -.5, y: 2.1, z: -3.7 }, at: { x: .45, y: .7, z: 1.4 }, across: 7 },
    lamp: () => ({ from: { x: .15, y: 1.72, z: -2.2 }, at: at3(LAMP.x, LAMP.y - (tall() ? .2 : .3)), across: tall() ? 1.35 : 2 }),
    words: () => ({ from: { x: -.5, y: 1.72, z: -1.5 }, at: at3(tall() ? 2 : 2.2, LAMP.y - .06), across: tall() ? 2.35 : 3.7 }),
    /* The board as it stood there on the first day, with the professor beside it, and what is new on it. */
    board: () => tall() ? { from: { x: -1.2, y: 1.95, z: 1 }, at: { x: -2.05, y: 1.45, z: -D }, across: 5.2 } : { from: { x: .5, y: 1.7, z: .4 }, at: { x: -1.1, y: 1.5, z: -D }, across: 7 },
    /* All of them look at him. */
    faces: () => tall() ? { from: { x: .5, y: 2.3, z: -4.2 }, at: { x: .1, y: .8, z: 1.6 }, across: 5.5 } : { from: { x: .55, y: 2.2, z: -4.3 }, at: { x: .05, y: .72, z: .8 }, across: 7 }
  };
  let his = mem.text ? { strokes: JSON.parse(mem.text), said: 11, lit: true } : null;
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 0, 1), D - .06), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
  const answer = createAnswer(game, {
    /** Where on the board a finger is: through the lens as it stands now. */
    point(x, y) {
      const r = document.getElementById('view').getBoundingClientRect();
      if (!lens) return null;
      ray.setFromCamera(ndc.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), lens);
      return ray.ray.intersectPlane(ground, hit) ? [hit.x + BOARD.x, BOARD.y1 - hit.y] : null;
    },
    shown(a) { his = a; chalkUp(); },
    step(name) { game.frame(SHOTS[name](), .9); },
    done(strokes) { mem.text = JSON.stringify(strokes); }   /* closing() keeps both in this frame */
  });
  /** The piece of chalk, where the hand is. */
  function marks() {
    const t = answer.tip;
    if (!t) { if (stick) stick.visible = false; return; }
    if (!stick) { stick = new THREE.Mesh(new THREE.CylinderGeometry(.017, .02, .13, 6).translate(0, .065, 0), new THREE.MeshBasicMaterial({ color: '#fffbe6', fog: false })); stick.rotation.set(.85, 0, -.7, 'ZXY'); scene.add(stick); }
    stick.visible = true; stick.position.set(t.x - BOARD.x, BOARD.y1 - t.y, -D + .08);
  }
  /** To the right of the box, where he hides nothing of what he writes. */
  function toBoard() {
    game.scene('to-board', async s => { prof?.look(null); await s.walk(game.hero, 1.12, -3.62); }, { free: false }).then(() => {
      const h = game.hero;
      h.place(1.12, -3.62, Math.PI + .5, DAIS.h); h.freeze('calm');
      game.panel?.(button(END.later, leaveBoard, { key: 'KeyQ' }));
      answer.begin(leaveBoard);
    });
  }
  function leaveBoard() { if (!answer.on) return; answer.stop(); if (!mem.text) { his = null; chalkUp(); } game.panel?.(null); game.hero.freeze(false); game.frame(null); }
  /** Everybody who is awake looks at somebody, or back at what he was busy with. */
  function heads(to) {
    for (const one of sitting) {
      if (one.extra.doze) continue;
      one.extra.look = to ? [-Math.max(-1.2, Math.min(1.2, Math.atan2(to.x - one.x, one.z - to.z))), .12] : one.gaze;
      if (!one.live) { one.strike(0); one.strike(.1); press(one); }
    }
  }
  /** The board stays answered even if his explanation is interrupted. */
  const lessons = createLessons(game, (_, lines, { keys, after }) =>
    game.scene('answer', async s => {
      const h = game.hero;
      try {
        await s.wait(.7);
        game.frame(null, 0); h.freeze(false);
        /* He steps back to the side, so that the whole board is seen. */
        s.walk(h, 3, -3.35).then(() => h.face(-1, -3.2), () => {});
        prof?.place(PROF.left.x, PROF.left.z, PROF.left.yaw); prof?.pose('show');
        s.look(SHOTS.board(), { secs: 1.1 }); await s.wait(.5);
        for (const [i, line] of lines.entries()) {
          if (keys[i] === 'unknown') {
            heads(h); h.face(h.x - 1.4, h.z + 2); prof?.pose('teach'); prof?.look('hero');
            await s.look(SHOTS.faces(), { secs: .1 });
          }
          if (keys[i] === 'exam') s.look(null, { secs: .9 });
          await s.say(prof, line); after(i);
        }
      } finally { heads(null); h.freeze(false); prof?.pose('idle'); prof?.look(null); staging = false; }
    }, { always: true }));
  lessons.add(null, { answer: END.done });
  lessons.moment('answer', { directions: ['exam'] });
  function closing() {
    staging = true; game.panel?.(null); goal(null);
    mem.answered = true; lessons.say('answer');
  }
  /** He opens his eyes on the board as it was when they closed. The professor is still in the same sentence, and the whole class is awake:
      they look round at the one who slept longest. */
  function finale() {
    const h = game.hero;
    staging = true; mem.slept = mem.back = mem.end = true; game.keep();
    game.scene('end', async s => {
      try {
        h.freeze('calm'); prof?.pose('teach');
        await s.look({ ...DROWSY, across: 1 }, { secs: 0 });
        await s.wait(.35);
        openEyes(2.4);
        await s.say(prof, END.asks, { slow: 1.5 });
        heads(h);
        await s.look(SHOTS.room(), { secs: 1.3 });
        await s.wait(1.8);
        prof?.pose('idle'); prof?.look('hero');
        s.look(prof, { secs: .1, dist: 3.4, side: .5 });
        await s.say(prof, END.come);
        mem.twelve = true; game.keep();
      } finally { heads(null); staging = false; h.freeze(false); prof?.look(null); clear(); }
    });
  }

  const ids = o => Object.keys(o ?? {}).filter(k => o[k]);
  function refresh() {
    const c = save.course(COURSE);
    seen = game.progress?.(COURSE) ?? null;
    fill({ saved: over() ? SEATS.map(s => s.id) : ids(c.saved), awards: ids(c.awards), count: seen?.saved ?? 0 });
  }
  refresh();
  /** Whoever was helped over there is awake here, also if the pigeon left before they had finished talking (../coast/index.js). */
  function helped() { const m = save.course(COURSE).places['k25/coast']; if (m?.lamp) game.rescue?.('argyris'); if (m?.sheet) game.rescue?.('arrow'); }

  return {
    scene, world, mood: 'inside', fill, probe: { get asks() { return asks; }, get hangs() { return hangs; } },
    spots,
    get count() { return count; },
    /* From the yard: two steps inside (entry() in room.js). From the other country: in his chair. */
    spawn: from => dreamt(from) ? { x: MINE.x, z: MINE.z, y: MINE.seat, ...seatedView(true) } : entry(innerWidth < innerHeight),
    exit: EXIT, sounds: new URL('./sounds.js', import.meta.url),
    lightAt: (x, z) => inPatch(x, z) ? 1 : .12 + .5 * warm,
    start(from, how) {
      lessons.clear(); gaze = null; staging = rush = dozing = lecturing = lifting = false; says = []; if (dreamt(from)) helped(); refresh(); game.ahead?.(next(), COURSE, { asleep: true });
      if (!mem.slept) { drawn = want = 0; sent = -1; chalkUp(); }
      prof?.place(PROF.left.x, PROF.left.z, PROF.left.yaw);
      game.audio?.bed('room', 1, .5);
      if (!dreamt(from)) {
        clear(); greeted = seated0 = false; if (over()) { mem.end = mem.twelve = true; game.keep(); }
        /* The first picture: the class as he stands in the door. The wall is close behind him, and a camera that went round to find the professor,
           who speaks, would be pressed against it and look down at the floor (reveal in src/main.js): so it is held until he takes a step. */
        const e = entry(innerWidth < innerHeight);
        came = { x: e.x, z: e.z }; game.frame({ yaw: e.yaw, pitch: e.pitch, reach: 2.4, across: innerWidth < innerHeight ? 1.3 : 2.4 }, 0);
        return;
      }
      came = null;
      /* He wakes up at his desk, whichever way he got here. */
      eyes.open = 0; eyes.draw(); greeted = true; if (how?.end) mem.end = true;
      if (!mem.slept) { mem.slept = true; drawn = want = DRAWN; chalkUp(); }
      rest(over() && !mem.twelve && !mem.text ? 2.6 : 1.7);
      if (over() && !mem.twelve && !mem.text) { refresh(); return finale(); }
      setTimeout(() => openEyes(1.7), 280);
      if (!mem.back) { mem.back = true; game.keep(); game.scene('back', async s => { await s.wait(1.6); prof?.look('hero'); await s.say(prof, TEXT.back); prof?.look(null); }, { free: true }); }
    },
    stop() { leaveBoard(); prof?.look(null); hang(false); if (game.hero) shoulder(game); },   /* wherever he goes from here, his bag goes with him */
    update(dt, time, who) {
      /* Somebody was freed, or the progress came from another computer, while the player stood here. */
      if (game.progress && game.progress(COURSE) !== seen && !staging) refresh();
      if (game.ui?.saying) spoken = game.time;
      const mine = { at: { x: MINE.chair.x, y: .95, z: MINE.chair.z } };   /* just over the back of his chair: higher, the mark stands on the head of whoever sits beside it */
      if (staging) goal(null);
      else if (answer.on) { const touch = document.querySelector('[data-hands=touch]') ? 'touch' : 'keys'; goal((his?.guide === 'words' ? END.write : END.lamp)[touch], WANTS.board); }
      else if (over() && !dozing && !(mem.answered && passed())) goal(...mem.answered ? [END.door, { at: { x: 0, y: DOOR.h + .15, z: D }, ...WANTS.exam }] : [END.go, { at: { ...at3(LAMP.x, .05), z: -D + .2 }, ...WANTS.board }]);
      else if (!lecturing && !dozing) goal(...!mem.slept ? [TEXT.goals.sit, { ...mine, ...WANTS.lecture }] : mem.answered ? [END.after] : through() ? ended(save.course(COURSE)) ? [SOFAR.goal, SOFAR] : [seated0 ? TEXT.goals.rest : TEXT.goals.meet, { ...unmet(), ...WANTS.wait, ...risenNow(save.course(COURSE), true) }]
        : seated0 ? [TEXT.goals.seated, { ...WANTS.rise, ...asleep(save.course(COURSE), true) }] : [TEXT.goals.on, { ...mine, ...WANTS.sleep, ...asleep(save.course(COURSE)) }]);
      else if (!dozing) { goal(TEXT.goals.listen); if (!onChair() && !lifting) game.hero.act('sat'); }
      chairSpot.title = mem.slept ? TEXT.chair.title : TEXT.chair.first;
      hang(onChair() || lifting);
      draws(dt);
      if (gaze && prof) { const x = prof.x, to = x > 2.2 ? (x - 2.2) * 1.15 : x < -2.6 ? (x + 2.6) * .8 : 0; gaze.at.x += (to - gaze.at.x) * Math.min(1, dt * 3); }
      answer.update(dt); marks();
      if (mem.text && !staging && !dozing) { if (mem.answered) lessons.update(); else closing(); }
      /* As he comes in and walks to his chair. */
      if (!greeted && !mem.slept && !lecturing && prof) { greeted = true; prof.look('hero'); says = [...TEXT.hello]; }
      if (!greeted && asked() && !staging && prof) { greeted = true; prof.look('hero'); says = [END.come]; }
      if (says.length && !game.ui?.saying) game.say(says.shift(), { who: prof });
      if (came && (seated0 || answer.on || staging || Math.hypot(who.x - came.x, who.z - came.z) > .5)) { came = null; if (!seated0 && !answer.on && !staging) game.frame(null, .7); }
      if (seated0 && !lecturing && !dozing && !lifting && !onChair()) { seated0 = false; getOff(); }
      sits(time, who);
    },
    alive(dt, time, who) { sits(time, who); }
  };
  /** Whoever sits there moves a little, and the lamp that is next in turn tries. */
  function sits(time, who) {
    for (const s of sitting) {
      wake(s, s.extra.talk || s.heeds || (who.x - s.x) ** 2 + (who.z - s.z) ** 2 < NEAR[s.live ? 1 : 0]);
      const p = Math.floor(time * POSES + s.phase);
      if (s.live && p !== s.shown) { s.shown = p; s.strike(time); }
    }
    const p = Math.floor(time * POSES);
    if (p === tick) return;
    tick = p;
    if (p % 8 === 0 && sitting.length) { const s = sitting[(p / 8) % sitting.length]; if (!s.live) { s.strike(time); press(s); } }
    /* the next lamp tries: mostly dead, sometimes a few goes in a row */
    if (flicker >= 0) paintLamp(flicker, (p * 7919 % 97 < 9) || (p % 160 > 128 && p * 31 % 5 < 2));
  }
}
