/* Classroom Κ25, Θεωρία Υπολογισμού: how far the player has got, as a room. Its desks are out in the yard, so at first it is a
   blackboard, one forgotten chair, a clock that gave up, and the last of the afternoon coming in from the left. Whoever is freed
   brings a desk back and sits at it, busy with something; the blackboard counts them, the lamps come on one for every three,
   and the room gets warmer. Who sits where is in seats.js. Its own light, not the yard's.
   In its east wall is κυρ Θόδωρος, a door with a face (../doors), and behind him the way down to k25/lodge. The first desk comes from
   there on the pigeon's head, with Argyris in it: bring() puts it down, and reveal.js is what he takes out of his shell afterwards.
   x: -W at the windows to W. z: -D at the blackboard to D at the way out. Those measures are in room.js, with where the pigeon comes
   in and goes out, and how somebody who sits is looked at while it speaks: it turns its head, and the camera goes round to its face.

     createPlace(game) → a place (docs/engine.md), which also has
       fill({ saved, awards, count })   show this class: lists of ids, and how many are back if we do not know all their names.
                                        The room does it by itself from the save, whenever you walk in and whenever it changes
       count                            desks that are back
     Awards get a cup on the shelf by the east wall, a frame or a rosette on the cork board by the door, or a plant on a
     window sill (AWARDS in seats.js). */
import * as THREE from 'three';
import { box, circle } from '../../../engine/physics.js';
import { batch, flat } from '../../../engine/batch.js';
import { dice, fill, sheet, texture } from '../../../engine/paint.js';
import { loft, pose, shape } from '../../../engine/shapes.js';
import { save } from '../../../game/save.js';
import { person } from '../../../people/people.js';
import { TAU, card, centred, crate, join, mix, pack, paint, part, tones, wear, write } from '../../../world/kit.js';
import { C } from '../../../world/palette.js';
import { furniture } from '../../../world/desks.js';
import { DOORS } from '../doors/data.js';
import { createDoor } from '../doors/door.js';
import { TEXT as LODGE } from '../lodge/lines.js';
import { argyris } from '../doors/people.js';
import { props, wetSign } from '../../../world/things.js';
import { plan } from './plan.js';
import { TEXT } from './lines.js';
import { reveal } from './reveal.js';
import { D, DOOR, EXIT, H, PORTRAIT, SIGHT, W, entry, heed } from './room.js';
import { BLOCK, COLS, COURSE, EXAM, JUNE, ROOM, ROWS, SEATS, TILE, WRITTEN, board as chalked, boardSays, chair, lit, present, spot, trying, warmth } from './seats.js';
import { BUSY, award, pictures as small, sitter } from './sitters.js';

const POSES = 16, SEAT = .465;
const DAIS = { x: 3.4, z: -D + 1.5, h: .16 }, BOARD = { x: 2.4, y0: .98, y1: 2.38 };
const WINDOWS = [-.9, 1.1, 3.1].map(z => ({ z0: z - .75, z1: z + .75, y0: 1, y1: 2.6 }));
const SPARE = { x: -.75, z: 3.15, turn: Math.PI - .5 }, SIGN = { x: 1.75, z: 2.95 };
/* Where the tiles of the floor begin, so that every desk stands in the middle of one. */
const FLOOR = { x0: -W, z0: ROWS[0] - TILE.z / 2 - TILE.z * 2 };
const LAMPS = [[-2.3, -1.7], [2.3, -1.7], [-2.3, 1.7], [2.3, 1.7]];
/* The hole in the east wall where the door with the face stands, how deep the way behind it goes, and where that leads. */
const EAST = { z: -.6, w: 1.2, h: 2.6, deep: 1.7, gone: .1 }, MAT = { x: 4.7, z: -1.4 };
const FIRST = { x: COLS[1], z: ROWS[0] };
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

/* ---------- The blackboard ---------- */

const CHALK = '#f0eedc', JUNE0 = 268;
/* Where things are on it, in the pixels of its picture, 384 × 112. Whatever has to be read is not in the picture: it is a label over it,
   as sharp as the screen (SLATE says where their middles are). The picture keeps what is only looked at: Κ25, the smudges, a stroke for
   every desk, the small line that was crossed out, the boxes of June, and the circles and arrows of the machine. */
const SLATE = { count: [43, 60], tally: [85, 61], big: [[176, 13], [176, 29]], small: [176, 47, 59], exam: [318, 19], written: [318, 39], pass: [327, 62] };
const ROW = [45, 57], PASS = [44, 65];
/* The machine of the player stands under the box it is the answer to, clear of the pass mark: a circle of plan() at x, and the letter of an arrow. */
const MX = v => Math.round(251 + v * .29), MY = 93;
const letterAt = e => e.from === e.to ? [MX(e.x0) + e.side * 2, MY - 25] : [(MX(e.x0) + MX(e.x1)) / 2, MY + e.bend * 4 + (e.bend > 0 ? 6.5 : -6)];

/** One board, 4.8 m long, painted in one go and kept as three pieces one under the other, because no picture may be wider than 128.
    Returns { map, parts: [[u0, v0, u1, v1] × 3], write(n, june) }: what is drawn changes with the number of desks. */
function blackboard() {
  const G = tones('#2f5d48', .7, .85, 1, 1.16), yellow = '#f2dc7a', pale = '#a8c2a8', SLOT = 128, TALL = 112;
  const canvas = sheet(128, SLOT * 3), all = canvas.getContext('2d'), map = texture(canvas, { repeat: false });
  map.name = 'sheet';
  const draw = (n, june) => paint(384, TALL, [...G, CHALK, yellow, pale], (g, w, h) => {
    fill(g, w, h, G[2], G[2], G[1]);
    g.fillStyle = G[3]; g.globalAlpha = .6;
    for (const [x, y, rx, ry, a] of [[120, 40, 90, 24, -.08], [300, 30, 60, 18, .1], [70, 88, 60, 14, .05], [310, 86, 60, 16, -.04], [200, 70, 50, 10, 0]]) { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = G[0]; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
  }, { grain: 7, after: g => {
    const t = chalked(n), chalk = (text, x, y, o = {}, c = CHALK) => write(g, text, x, y, c, { wear: .1, ...o });
    chalk('Κ25', 16, 10, { size: 40, wear: .05 });
    g.fillStyle = CHALK; for (let x = 14; x < 76; x++) { if (x % 13 !== 5) g.fillRect(x, 43 + (x > 40 ? 1 : 0), 1, 1); if (x % 11 !== 3) g.fillRect(x, 47, 1, 1); }
    /* the small line in two, because the right third belongs to the exam. The pigeon reads it aloud: here it is a smear, and a stroke through it */
    const all = t.small.split(' '), half = Math.ceil(all.length / 2), [mid, ...rows] = SLATE.small;
    [all.slice(0, half), all.slice(half)].forEach((l, i) => {
      const text = l.join(' '), wide = write(g, text, 0, 0, pale, { dry: true }), x0 = Math.round(mid - wide / 2);
      chalk(text, x0, rows[i], { wear: .16 }, pale);
      if (t.struck) { g.fillStyle = CHALK; for (let x = x0 - 4; x < x0 + wide + 4; x++) if (x % 17 !== 4) g.fillRect(x, rows[i] + 3 + (x % 29 > 20 ? 1 : 0), 1, 1); }
    });
    /* one stroke for each desk, the fifth across the other four */
    g.fillStyle = CHALK;
    for (let i = 0; i < t.tally; i++) { const five = Math.floor(i / 5), x = 17 + five * 26; if (i % 5 < 4) g.fillRect(x + (i % 5) * 5, 84 + (i * 3) % 2, 1, 9); else for (let k = 0; k < 20; k++) g.fillRect(x - 2 + k, 91 - Math.round(k * .28), 1, 1); }
    const ring = (x, y, r) => { for (let a = 0; a < 64; a++) g.fillRect(Math.round(x + Math.cos(a / 64 * TAU) * r), Math.round(y + Math.sin(a / 64 * TAU) * r), 1, 1); };
    if (june) return after(g, ring, june);
    /* A small machine that is in a state: q0 → q1 → q2, and q1 likes it where it is. */
    g.fillStyle = yellow;
    [[262, 'q0'], [306, 'q1'], [350, 'q2']].forEach(([x, name], i) => {
      ring(x, 92, 10); if (i === 2) ring(x, 92, 7);
      write(g, name, x - 5, 89, CHALK);
      if (i < 2) { g.fillStyle = yellow; g.fillRect(x + 12, 92, 20, 1); for (let k = 0; k < 3; k++) { g.fillRect(x + 31 - k, 92 - k, 1, 1); g.fillRect(x + 31 - k, 92 + k, 1, 1); } write(g, i ? 'β' : 'α', x + 19, 82, yellow); }
      g.fillStyle = yellow;
    });
    g.fillRect(240, 92, 10, 1); for (let k = 0; k < 3; k++) { g.fillRect(249 - k, 92 - k, 1, 1); g.fillRect(249 - k, 92 + k, 1, 1); }
    for (let a = 0; a < 40; a++) { const q = Math.PI * (1.12 + a / 40 * .76); g.fillRect(Math.round(306 + Math.cos(q) * 7), Math.round(79 + Math.sin(q) * 6 + 1), 1, 1); }
    write(g, 'α', 303, 63, yellow);
  } });
  /** Once the sheet of June has been written: its row of boxes, a pixel for every point, the pass mark, and the machine of the player where
      the old one was. The mark is as tall as the boxes and a little more below them, where its name stands beside it: it never reaches the
      line above. Names and letters are labels (written() in createPlace). */
  function after(g, ring, { filled, plan }) {
    let x = JUNE0;
    const [top, foot] = ROW;
    g.fillStyle = CHALK; g.fillRect(x, top, 100, 1); g.fillRect(x, foot, 101, 1); g.fillRect(x, top, 1, foot - top);
    for (const [name, points] of JUNE) {
      if (filled.includes(name)) for (let i = 1; i < points; i++) for (let k = top + 1; k < foot; k++) if ((i * 5 + k * 3) % 7 || k > top + 2 && k < foot - 2) g.fillRect(x + i, k, 1, 1);
      x += points; g.fillStyle = CHALK; g.fillRect(x, top, 1, foot - top);
    }
    g.fillStyle = yellow; g.fillRect(JUNE0 + 50, PASS[0], 1, PASS[1] - PASS[0]);
    if (!plan) return;
    const y = MY, line = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1); };
    const tip = (x, y, dx, dy) => { for (let k = 0; k < 3; k++) { g.fillRect(x - dx * k - dy * k, y - dy * k - dx * k, 1, 1); g.fillRect(x - dx * k + dy * k, y - dy * k + dx * k, 1, 1); } };
    for (const n of plan.nodes) {
      const cx = MX(n.x);
      g.fillStyle = yellow; ring(cx, y, 9); if (n.final) ring(cx, y, 6);
      if (n.start) { g.fillRect(cx, y - 20, 1, 10); tip(cx, y - 10, 0, 1); }
    }
    for (const e of plan.edges) {
      const a = MX(e.x0), b = MX(e.x1), d = Math.sign(b - a);
      g.fillStyle = yellow;
      if (!d) { const s = e.side; for (let k = 0; k < 26; k++) { const q = Math.PI * (.85 + k / 25 * 1.3); g.fillRect(Math.round(a + s * 2 + Math.cos(q) * 5), Math.round(y - 12 + Math.sin(q) * 7), 1, 1); } tip(a + s * 2 + 4, y - 9, 0, 1); }
      else { const up = e.bend * 4; line(a + d * 9, y + up, b - d * 10, y + up); tip(b - d * 10, y + up, d, 0); }
    }
  }
  return {
    map, parts: [0, 1, 2].map(i => [0, 1 - (i * SLOT + TALL) / (SLOT * 3), 1, 1 - i * SLOT / (SLOT * 3)]),
    write(n, june = null) {
      const whole = draw(n, june);
      for (let i = 0; i < 3; i++) {
        all.drawImage(whole, i * 128, 0, 128, TALL, 0, i * SLOT, 128, TALL);
        all.drawImage(whole, i * 128, TALL - 1, 128, 1, 0, i * SLOT + TALL, 128, SLOT - TALL);
      }
      map.needsUpdate = true;
    }
  };
}

/* ---------- Pictures ---------- */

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
  P.mat = paint(64, 42, ['#6a4a32', '#8f6844', '#3a2a20', '#e8d6b0'], (g, w, h) => { fill(g, w, h, '#8f6844', '#6a4a32'); g.strokeStyle = '#3a2a20'; g.lineWidth = 2; g.strokeRect(2, 2, w - 4, h - 4); for (let x = 0; x < w; x += 3) { g.fillStyle = '#3a2a20'; g.fillRect(x, 0, 1, 1.4); g.fillRect(x, h - 1.4, 1, 1.4); } },
    { grain: 12, after: (g, w) => ['ΣΚΟΥΠΙΣΤΕ', 'ΤΑ ΠΟΔΙΑ', 'ΣΑΣ'].forEach((l, i) => centred(g, l, w / 2, 6 + i * 11, '#e8d6b0')) });
  P.warm = paint(16, 32, ['#ffd45e', '#e8a040', '#9a5a2a', '#4a2c20'], (g, w, h) => fill(g, w, h, '#4a2c20', '#9a5a2a', '#e8a040', '#ffd45e'), { grain: 6 });
  P.step = paint(32, 8, ['#c9a878', '#a07c50', '#6a4a30'], (g, w, h) => { fill(g, w, h, '#c9a878', '#a07c50'); g.fillStyle = '#6a4a30'; g.fillRect(0, h - 1.6, w, 1.6); }, { grain: 8 });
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

export function createPlace(game = {}) {
  const scene = new THREE.Scene(), b = batch(bake), S = pack(pictures()), at = S.at, m = flat(S.map), F = furniture(), X = props();
  /* The yard draws with the same pictures of desks, so the room has a sheet of its own to warm up. */
  const wood = flat(F.material.map), sign = flat(X.material.map);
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
  const [E0, E1] = [EAST.z - EAST.w / 2, EAST.z + EAST.w / 2];
  wall(W, -D, W, E0); wall(W, E1, W, D); wall(W, E0, W, E1, EAST.h, H);
  wall(W, D, DOOR.w, D); wall(-DOOR.w, D, -W, D); wall(DOOR.w, D, -DOOR.w, D, DOOR.h, H);
  wall(DOOR.w, D, DOOR.w, D + DOOR.deep, 0, DOOR.h); wall(-DOOR.w, D + DOOR.deep, -DOOR.w, D, 0, DOOR.h);
  const nx = 8, nz = 7, sx = 2 * W / nx, sz = 2 * D / nz;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const x = -W + i * sx, z = -D + k * sz;
    add(card([x, H, z], [x + sx, H, z], [x + sx, H, z + sz], [x, H, z + sz], at[i === 5 && k === 4 ? 'stain' : 'ceil']), { tint: '#d6cfe0' });
  }
  add(card([-DOOR.w, DOOR.h, D], [DOOR.w, DOOR.h, D], [DOOR.w, DOOR.h, D + DOOR.deep], [-DOOR.w, DOOR.h, D + DOOR.deep], at.plain), { tint: '#cfc8d8' });
  add(card([-DOOR.w, 0, D + DOOR.deep], [DOOR.w, 0, D + DOOR.deep], [DOOR.w, 0, D], [-DOOR.w, 0, D], part(at.wet, 0, 0, 1, .6)));

  /* the way down, behind the door with the face: a landing, stairs that go under the floor, and the light from below */
  {
    const far = W + EAST.deep, lit = { lit: false };
    add(card([W, 0, E1], [W + .5, 0, E1], [W + .5, 0, E0], [W, 0, E0], at.floor), lit);
    for (let i = 0; i < 4; i++) {
      const x = W + .5 + i * .3, y = -.19 * (i + 1);
      add(card([x, y, E1], [x + .3, y, E1], [x + .3, y, E0], [x, y, E0], at.step), { ...lit, tint: ['#ffe0a8', '#ffd890', '#ffd078', '#ffc860'][i] });
    }
    add(card([W, -.8, E0], [far, -.8, E0], [far, EAST.h, E0], [W, EAST.h, E0], at.warm), lit); add(card([far, -.8, E1], [W, -.8, E1], [W, EAST.h, E1], [far, EAST.h, E1], at.warm), lit);
    add(card([far, -.8, E0], [far, -.8, E1], [far, EAST.h, E1], [far, EAST.h, E0], at.warm), lit); add(card([W, EAST.h, E0], [far, EAST.h, E0], [far, EAST.h, E1], [W, EAST.h, E1], at.dark), lit);
  }
  /* what he has in front of him for the feet of others */
  add(card([MAT.x - .4, .012, MAT.z - .6], [MAT.x - .4, .012, MAT.z + .6], [MAT.x + .4, .012, MAT.z + .6], [MAT.x + .4, .012, MAT.z - .6], at.mat));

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
      b.add(card(q(i0, k0), q(i1, k0), q(i1, k1), q(i0, k1), [0, 0, 1, 1], true), glow, { lit: false, tint: k0 < .2 ? '#5a3c14' : '#4c300e' });
  }
  WINDOWS.forEach(({ z0, z1, y0, y1 }, i) => {
    const p = PATCHES[i];
    b.add(card([-W + .08, y0, z0], [p[0][0], .02, p[0][1]], [p[3][0], .02, p[3][1]], [-W + .08, y1, z0], [0, 0, 1, 1], true), glow, { lit: false, tint: '#120a03' });
    b.add(card([-W + .08, y0, z1], [p[1][0], .02, p[1][1]], [p[2][0], .02, p[2][1]], [-W + .08, y1, z1], [0, 0, 1, 1], true), glow, { lit: false, tint: '#120a03' });
  });
  /* the chair that was forgotten, and a sign for a floor that dried long ago */
  const spare = pose(SPARE.x, 0, SPARE.z, SPARE.turn);
  b.add(F.chair.wood, wood, { at: spare, line: true, tint: '#f0e4d8' }); b.add(F.chair.legs, wood, { at: spare });
  b.add(wetSign(X.at), sign, { at: pose(SIGN.x, 0, SIGN.z, .5), line: true, tint: '#c9c0d6' });
  scene.add(b.build());

  /* ---------- What changes ---------- */

  /* the blackboard: three pieces of one picture that is painted again whenever a desk comes back */
  const slate = blackboard(), third = BOARD.x * 2 / 3, front = -D + .07, chalk = new THREE.MeshBasicMaterial({ map: slate.map, color: '#bdb8cc', fog: false });
  const quads = (list, white = true) => {
    const g = new THREE.BufferGeometry(), pos = [], uv = [];
    for (const [[a, c, e, f], [u0, v0, u1, v1]] of list) { pos.push(...a, ...c, ...e, ...a, ...e, ...f); uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(white ? 1 : 0), 3));
    return g;
  };
  const still = o => { o.matrixAutoUpdate = false; o.updateMatrix(); scene.add(o); return o; };
  still(new THREE.Mesh(quads(slate.parts.map((uv, i) => [[[-BOARD.x + i * third, BOARD.y0, front], [-BOARD.x + (i + 1) * third, BOARD.y0, front], [-BOARD.x + (i + 1) * third, BOARD.y1, front], [-BOARD.x + i * third, BOARD.y1, front]], uv])), chalk));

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
    wall3(-W - 2, W + 2, -D - 2, -D), wall3(-W - 2, -W, -D, D), wall3(W, W + 2, -D, E0), wall3(W, W + 2, E1, D), box(W, W + 2, E0, E1, EAST.h, H, { tag: 'wall' }), wall3(W + EAST.deep, W + 2, E0, E1), wall3(-W - 2, -DOOR.w, D, D + 2), wall3(DOOR.w, W + 2, D, D + 2),
    box(-DOOR.w, DOOR.w, D + DOOR.deep, D + 2, 0, H, { tag: 'wall' }), box(-DOOR.w, DOOR.w, D, D + 2, DOOR.h, H + 1, { tag: 'wall' }), box(-W, W, -D, D, H, H + 1, { tag: 'wall' }),
    /* The camera has the mouth of the doorway to stand in when the pigeon comes in. Deeper, the leaves of the door would fill the side of the picture. */
    box(-DOOR.w, DOOR.w, D + .5, D + DOOR.deep, 0, DOOR.h, { tag: 'doorway', veil: true }),
    box(-DAIS.x, DAIS.x, -D, DAIS.z, 0, DAIS.h, { tag: 'dais', cam: false }),
    box(-BOARD.x - .1, BOARD.x + .1, -D, -D + .2, BOARD.y0 - .1, BOARD.y1 + .1, { tag: 'board', cam: false }),
    ...WINDOWS.map(w => box(-W, -W + .22, w.z0 + .1, w.z1 - .1, 0, .82, { tag: 'radiator', cam: false })),
    /* What the camera keeps clear of: the radiators and the window sills over them. */
    ...WINDOWS.map(w => box(-W, -W + .22, w.z0 - .1, w.z1 + .1, 0, 1, { tag: 'sill', veil: true })),
    box(W - SHELF.deep, W, SHELF.z0, SHELF.z1, SHELF.y - .26, SHELF.y + .4, { tag: 'shelf', cam: false }),
    circle(SPARE.x, SPARE.z, .27, 0, .86, { tag: 'chair', cam: false }), circle(SIGN.x, SIGN.z, .2, 0, .7, { tag: 'sign', cam: false })
  ];
  const world = { solids, surface: (floor, x, z) => z > 2.6 && Math.abs(x) < TILE.x ? 'wet' : 'tile' };

  /* ---------- Who is back ---------- */

  const says = { n: -1, list: null }, cast = new Map(), sitting = [];
  const blackboardSpot = { id: 'blackboard', x: 0, z: -D + .2, w: BOARD.x * 2, reach: 1.7, verb: 'Διάβασε', title: 'Πίνακας', do: () => game.say?.(says.list) };
  const mem = game.mem ?? {}, shared = game.shared ?? {};
  const door = game.hero ? createDoor(game, DOORS.thodoros, { x: W, z: EAST.z, face: -Math.PI / 2, world, on: {
    opened(e) { if (e.word.length > 30) game.award('novel'); }
  } }) : null;
  if (door) scene.add(door.group);
  let busy = false, gone = false, him = null, first = null;   /* busy: the sheet is being written, and nothing else is offered */
  const load = () => !!game.hero?.carrying, asleep = () => !!door && !shared.thodoros?.open;   /* asleep: nobody has opened the door in the east wall yet */
  const spots = [blackboardSpot, ...door?.spots ?? [],
    { id: 'desk', ...FIRST, w: 1.1, d: .5, reach: 1.7, verb: TEXT.put[0], title: TEXT.put[1], when: () => load() && !mem.desk, do: () => bring() },
    { id: 'sheet', x: FIRST.x - .3, z: FIRST.z, w: .5, d: .5, reach: 1.5, peck: true, verb: TEXT.look[0], title: TEXT.look[1], when: () => !!mem.desk && !mem.sheet && !!him && fold.visible, do: () => write1a() }
  ], own = spots.length;
  let desks = null, block = [], shown = '', count = -1, warm = 0, flicker = -1, tick = -1, seen = null;

  /** Somebody from src/people on a chair, or null if it will not be made: then a stand-in sits there (sitters.js). */
  function seated(seat, c) {
    if (cast.has(seat.id)) return cast.get(seat.id);
    let one = null;
    try {
      const p = person(seat.look), gaze = seat.gaze ?? null, extra = { seat: SEAT, look: gaze, talk: false }, hips = p.joints.hips?.position.y ?? p.tall * .4;
      p.root.position.set(c.x, 0, c.z + .04); p.root.rotation.y = Math.PI;
      p.strike('sit', 0, extra);
      /* face: how high its eyes are now that its hips are on the chair. side: where the camera goes when somebody speaks to it from straight
         behind or ahead: to where its two desks have a way past them and not another desk, 1 east, -1 west */
      one = { p, extra, gaze, stills: [copyOf(p.body), copyOf(p.line)], live: null, x: c.x, z: c.z, face: p.eye - hips + SEAT + .08, side: seat.col % 2 ? 1 : -1, heeds: false,
        name: seat.name, voice: seat.voice ?? 'office', phase: cast.size / 7, shown: -1, talk(on) { extra.talk = on; } };
    } catch (e) { console.error(`${seat.id} cannot sit yet, a stand-in takes the chair:`, e); }
    cast.set(seat.id, one);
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

  function furnish(here, awards) {
    if (desks) { scene.remove(desks); desks.traverse(o => { o.geometry?.dispose(); if (o.material && o.material !== wood && o.material !== m) o.material.dispose(); }); }
    for (const s of sitting) { scene.remove(s.p.root, ...s.stills); s.live = null; }
    /* Only what was put here by the last class: the list also has what characters stand on. */
    for (const s of block) solids.splice(solids.indexOf(s), 1);
    block = []; spots.length = own; sitting.length = 0; him?.remove(); him = null;
    const fb = batch(bake), put = (s, o) => fb.add(s, m, o);
    for (const seat of here) {
      const { x, z } = spot(seat), c = chair(seat), lit = inPatch(x, z) ? '#fff0d8' : '#f0e4d8', turn = Math.PI + (seat.col % 2 ? .03 : -.04);
      const set = (thing, x, z, turn) => { const at = pose(x, 0, z, turn); fb.add(thing.wood, wood, { at, line: true, tint: lit }); fb.add(thing.legs, wood, { at }); };
      set(seat.row === 1 && seat.col === 2 ? F.carved : F.desk, x, z, turn);
      if (seat.doing === 'on-desk') {
        const { desk: d } = BLOCK, sx = x + .3;
        him = game.actor?.({ ...argyris(), x: sx, z: z + .06, yaw: -.35, y: 0, give: 0 }) ?? null;
        /* He sits on the desk with his legs over its edge, so his feet belong on the floor in the middle of it. Whoever is put inside
           something solid is stood on top of it (src/people/actor.js) and would sit in the air: so the desk is solid on both sides of
           him, and between them he is what is solid. The gap is narrower than a pigeon. */
        const half = him ? him.r * .8 + .04 : 0;
        for (const [a, c] of him ? [[x - d.x, sx - half], [sx + half, x + d.x]] : [[x - d.x, x + d.x]]) if (c - a > .02) block.push(box(a, c, z + d.z0, z + d.z1, 0, d.h, { tag: 'desk', cam: false }));
        if (!him) continue;
        him.seat(d.h + .02); him.pose('sit'); him.look('hero');
        /* What is chalked on the board is not read through his head (hides, src/ui/labels.js). Above his own solid, so that he is not inside it. */
        block.push(circle(sx, z + .06, .22, him.tall * .9 + .01, 1.78, { tag: 'head', cam: false, hides: true }));
        spots.push({ id: 'seat-' + seat.id, x: sx, z, w: .5, d: .5, reach: 1.45, verb: 'Μίλα', title: seat.name, when: () => !!mem.sheet, do: () => game.say(TEXT.argyris, { who: him }) });
        continue;
      }
      set(F.chair, c.x, c.z, Math.PI + .06 * seat.side); set(F.chair, x - seat.side * .3, z + .53, Math.PI - .4 * seat.side);
      const one = seated(seat, c), M = pose(c.x, 0, c.z, Math.PI);
      if (one) { sitting.push(one); wake(one, false); if (!BUSY[seat.doing]?.held) BUSY[seat.doing]?.things?.((s, o = {}) => put(s, { ...o, at: o.at ? M.clone().multiply(o.at) : M }), at); }
      else sitter(put, at, seat, M);
      const { desk: d, chairs: k } = BLOCK;
      block.push(box(x - d.x, x + d.x, z + d.z0, z + d.z1, 0, d.h, { tag: 'desk', cam: false }), box(x - k.x, x + k.x, z + k.z0, z + k.z1, 0, k.h, { tag: 'chair', cam: false }),
        /* nobody stands on a classmate, nobody reads the board through one, and the camera does not sit inside one */
        box(c.x - .2, c.x + .2, z + k.z0, z + k.z1, k.h, 1.8, { tag: 'classmate', cam: false, hides: true }),
        box(c.x - .2, c.x + .2, c.z - .25, c.z + .2, .5, 1.3, { tag: 'classmate', veil: true }));
      if (game.say) spots.push({ id: 'seat-' + seat.id, x: c.x, z: c.z, w: .4, d: .4, reach: 1.45, verb: 'Μίλα', title: seat.name, do: () => one && game.scene ? talk(seat, one) : game.say(seat.line, { who: one ?? { who: seat.name, voice: seat.voice ?? 'office' } }) });
    }
    for (const a of awards) award(put, at, a.kind, SHOW[a.at](a.n));
    solids.push(...block);
    desks = fb.build();
    scene.add(desks);
    world.grid = null;
  }

  function warmUp(n) {
    warm = warmth(n);
    for (const material of [m, wood, sign]) material.color.setRGB(1 + .3 * warm, 1 + .17 * warm, 1 - .03 * warm);
    chalk.color.set('#bdb8cc').lerp(new THREE.Color('#e4dcc8'), warm);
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
    shown = key;
    furnish(here, got);
    if (here.length !== count) { count = here.length; chalkUp(); says.n = count; says.list = boardSays(count); warmUp(count); }
  }
  /* What is read on the board: chalk as sharp as the screen, over the picture (SLATE). tall: how high its letters are there, in metres. */
  const label = o => game.label?.({ look: 'slate', far: 14, ...o }), px = (x, y) => ({ x: -BOARD.x + x / 384 * BOARD.x * 2, y: BOARD.y1 - y / 112 * (BOARD.y1 - BOARD.y0), z: front + .02 });
  const big = SLATE.big.map(at => label({ at: px(...at), tall: .2 })), tally = label({ at: px(...SLATE.tally), tall: .36 });
  label({ text: chalked(0).count.join(' '), at: px(...SLATE.count), tall: .15 });
  label({ text: EXAM, at: px(...SLATE.exam), look: 'slate two', tall: .19 });
  /** The board says how many are here and, once the sheet has been written, what is on it. */
  function chalkUp() {
    const t = chalked(count);
    slate.write(count, mem.sheet ? { filled: ['1α'], plan: plan() } : null);
    big.forEach((l, i) => l?.set(t.big[i] ?? '')); tally?.set(t.tally);
  }

  /* ---------- The first desk ---------- */
  let extra = false;
  /** The line under the exam, the names of the boxes of June and of the pass mark, and the names and letters of the machine. */
  function written() {
    if (extra) return; extra = true;
    label({ text: WRITTEN(1), at: px(...SLATE.written), tall: .135 });
    let x = JUNE0;
    for (const [name, points] of JUNE) { label({ text: name, at: px(x + points / 2, (ROW[0] + ROW[1]) / 2 + .5), look: name === '1α' ? 'slate dark' : 'slate', tall: .1 }); x += points; }
    label({ text: TEXT.pass, at: px(...SLATE.pass), look: 'slate hot', tall: .1 });
    const machine = plan();
    for (const n of machine.nodes) label({ text: n.q.replace(/(\d)/, '_$1'), at: px(MX(n.x), MY - .5), tall: .12 });
    for (const e of machine.edges) label({ text: e.both ? 'a, b' : e.letter, at: px(...letterAt(e)), look: 'slate hot', tall: .11 });
  }
  if (mem.sheet) written();
  /* where it goes, and the paper he puts on it */
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pools.material.map, color: '#ffc42b', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  mark.position.set(FIRST.x, .02, FIRST.z); mark.visible = false; mark.renderOrder = 1; scene.add(mark);
  const fold = new THREE.Mesh(new THREE.BoxGeometry(.2, .018, .15), new THREE.MeshBasicMaterial({ color: '#efe0b4', fog: false }));
  fold.position.set(FIRST.x - .28, .79, FIRST.z + .02); fold.rotation.y = .25; fold.visible = !!mem.desk && !mem.sheet; scene.add(fold);
  /** From its head to its place: up, over, and down on its four feet. The room counts it at the moment it touches the floor. */
  async function bring() {
    const h = game.hero;
    game.scene('desk', async s => {
      const thing = h.carry(null), from = { x: h.x, y: h.y + 1.72, z: h.z }, yaw = h.yaw, turn = Math.atan2(Math.sin(Math.PI / 2 - yaw), Math.cos(Math.PI / 2 - yaw));
      h.freeze('calm'); h.speed = 1; h.face(FIRST.x, FIRST.z);
      scene.add(thing); thing.rotation.order = 'YXZ';
      await s.wait(.62, k => {
        const e = k * k * (3 - 2 * k), y = from.y + (.79 - from.y) * k * k + .5 * 4 * k * (1 - k);
        thing.position.set(from.x + (FIRST.x - from.x) * e, y, from.z + (FIRST.z - from.z) * e);
        thing.rotation.set(0, yaw + turn * e, Math.PI * e);
      });
      scene.remove(thing); thing.rotation.set(0, 0, 0); thing.position.set(0, 0, 0);
      mem.desk = true; game.keep(); game.rescue('argyris'); refresh();
      game.sound('desk-down', { ...FIRST, far: 8 }); game.sound('board', { x: 0, z: -D, far: 8, delay: .5 }); game.shake(.35);
      h.freeze(false); clear();
      await s.wait(.6);
      await s.say(him, TEXT.first);
      fold.visible = true; game.sound('page', FIRST);
      await s.say(him, TEXT.paper);
    }, { free: true });
  }
  /** Nobody is left standing inside the desk that has just come down. */
  function clear() { const h = game.hero, { desk: d } = BLOCK; if (Math.abs(h.x - FIRST.x) < d.x + .3 && Math.abs(h.z - FIRST.z) < .55) h.place(h.x, FIRST.z + (h.z < FIRST.z ? -.62 : .62), h.yaw); }
  async function write1a() {
    if (busy) return;
    busy = true; fold.visible = false;
    try {
      await reveal(game, { argyris: him, thodoros: door, first: FIRST, helped: !!shared.neos?.helped,
        board() { mem.sheet = true; shared.gates = true; game.keep(); chalkUp(); written(); } });
    } finally { busy = false; fold.visible = !mem.sheet; }
  }

  const ids = o => Object.keys(o ?? {}).filter(k => o[k]);
  function refresh() {
    const c = save.course(COURSE);
    seen = game.progress?.(COURSE) ?? null;
    fill({ saved: ids(c.saved), awards: ids(c.awards), count: seen?.saved ?? 0 });
  }
  refresh();

  return {
    scene, world, mood: 'inside', fill,
    get spots() { return busy ? [] : spots; },
    ...door && { sounds: new URL('../doors/sounds.js', import.meta.url) },
    get count() { return count; },
    /* From the yard: well inside, and the camera in the doorway behind, so that the first thing seen is the room (entry() in room.js). */
    spawn: from => from === 'k25/lodge' ? { x: W - 2.6, z: EAST.z + .3, yaw: -Math.PI / 2, look: -2 } : entry(asleep(), innerWidth < innerHeight),
    exit: EXIT,
    lightAt: (x, z) => inPatch(x, z) ? 1 : Math.hypot(x - W, z - EAST.z) < 1.9 ? .55 : .12 + .5 * warm,
    start(from) {
      gone = false; refresh();
      /* The first picture has both of them in it: the count on the board, and who is asleep in the wall. An upright phone is too narrow, so it
         reads the board first and then comes round to him by itself (SIGHT in room.js). It lets go at the first step. */
      if (from !== 'k25/lodge' && asleep() && innerWidth < innerHeight) { first = { x: game.hero.x, z: game.hero.z, wait: SIGHT.hold }; game.frame(SIGHT, 0); }
      if (load()) { game.hero.speed = .55; if (!mem.desk) door?.say(LODGE.up.thodoros, { secs: 3.4 }); }
    },
    stop() {
      door?.stop(); busy = false; first = null; fold.visible = !!mem.desk && !mem.sheet;
      if (load()) game.hero.carry(null);   /* the desk does not go for a walk: it is back where it was found */
    },
    update(dt, time, who) {
      /* Somebody was freed, or the progress came from another computer, while the player stood here. */
      if (game.progress && game.progress(COURSE) !== seen) refresh();
      door?.update(dt, time);
      if (door && !gone && who.x > W + EAST.gone) { gone = true; game.travel('k25/lodge'); }
      if (first) {
        /* Whoever walks before the picture has turned keeps it as it looks, so that the stick does not change its mind under his thumb. */
        const moved = Math.hypot(who.x - first.x, who.z - first.z) > .35;
        if (moved || (first.wait -= dt) <= 0) { first = null; if (!door.standing) { if (moved) game.frame({ yaw: SIGHT.yaw }); game.frame(null, moved ? 1 : SIGHT.turn); } }
      }
      mark.visible = load() && !mem.desk;
      if (mark.visible) mark.material.opacity = .55 + .3 * Math.sin(time * 4);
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
