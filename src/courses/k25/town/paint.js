/* The things a clockmaker paints. A sheet of small pictures for the entire town. The largest is the porcelain
   under the brass hands of the big clock. Its little copies already have their hands.
   Painted as the plain and the village paint (world/kit.js): a few colours each, hard dots of four or five centimetres where the picture hangs, and a little grain.
   Walls, doors, windows, shutters, tiles and paving are not here: those are the plain's own (plain/look.js), and rails and flowers the village's (coast/skin.js). */
import * as THREE from 'three';
import { lean } from '../../../engine/batch.js';
import { pack, centred, paint, tones } from '../../../world/kit.js';
import { createSkin } from '../coast/skin.js';
import { C, createLook } from '../plain/look.js';
import { INK, MILK, GOLD, BLUE, RED, GREEN } from './kit.js';

const TAU = Math.PI * 2, iron = C.iron;
const BRASS = tones(GOLD, .5, .75, 1, 1.25), FACE = tones(C.white, .7, .86, .95, 1), REDS = tones(RED, .62, .82, 1, 1.2), CREAM = tones(MILK, .7, .88, 1), WOOD = tones(C.wood, .6, .8, 1, 1.18);
const dot = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }, box = (g, x, y, a, b, color) => { g.fillStyle = color; g.fillRect(x, y, a, b); };
/** The face of the great clock, 13.7 m of it, with the sun under XII and the moon at VI: its hands are of brass and stand before it. And the dial of a shop or a
    station, a metre and a half, with its hands at 7:12. */
function dial(big) {
  const n = big ? 128 : 40, k = n / 128;
  return paint(n, n, [INK, ...BRASS, ...FACE, iron, RED, BLUE], (g) => {
    g.translate(n / 2, n / 2); g.scale(k, k);
    for (const [r, c] of big ? [[64, INK], [61, BRASS[1]], [59, BRASS[2]], [56, INK], [54, FACE[2]], [52, FACE[3]], [34, BRASS[1]], [33, FACE[2]], [27, FACE[3]]] : [[64, INK], [58, BRASS[2]], [50, INK], [46, FACE[3]]]) dot(g, 0, 0, r, c);
    for (let i = 0; i < 60; i++) {
      g.save(); g.rotate(i * TAU / 60);
      if (big) box(g, -1, -52, 2, i % 5 ? 2 : 5, i % 15 ? iron : RED);
      if (i % 5 === 0) {
        if (big) {
          dot(g, 0, -58, 1.5, INK); g.font = 'bold 12px serif'; g.fillStyle = INK; g.textAlign = 'center';
          g.fillText(['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i / 5], 0, -36);
        } else box(g, -3, -44, 6, i % 15 ? 7 : 12, INK);
      }
      g.restore();
    }
    if (big) { dot(g, 0, -19, 6, BRASS[2]); dot(g, -1, -21, 4, BRASS[3]); dot(g, 0, 18, 7, BLUE); dot(g, 3, 16, 6, FACE[3]); }
    else {
      for (const [a, l, w] of [[7.2 / 12, 24, 9], [.2, 38, 6]]) { g.save(); g.rotate(a * TAU); box(g, -w / 2, -l, w, l + 6, INK); g.restore(); }
      dot(g, 0, 0, 8, INK); dot(g, 0, 0, 4, BRASS[2]);
    }
  }, { grain: 3, clear: true });
}
/** A wheel with teeth, white: it takes the colour of whoever hangs it up. 1.2 m. */
function gear(n) {
  return paint(32, 32, ['#ffffff', '#d9d9d9', INK], (g) => {
    g.translate(16, 16); g.scale(.5, .5);
    for (const [r, color] of [[26, INK], [23.5, '#ffffff']]) {
      for (let i = 0; i < n; i++) { g.rotate(TAU / n); box(g, 20, r === 26 ? -5.5 : -3, r === 26 ? 12 : 9.5, r === 26 ? 11 : 6, color); }
      dot(g, 0, 0, r, color);
    }
    dot(g, 0, 0, 18, INK); g.globalCompositeOperation = 'destination-out'; dot(g, 0, 0, 15.5, INK); g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); box(g, -2.5, -18, 5, 18, '#d9d9d9'); }
    dot(g, 0, 0, 9, INK); dot(g, 0, 0, 6.5, '#ffffff'); dot(g, 0, 0, 3, INK);
  }, { grain: 0, clear: true });
}
function sign(text, bg = BLUE, fg = MILK, w = 96) {
  return paint(w, 27, [INK, GOLD, bg, fg], (g) => { box(g, 0, 0, w, 27, INK); box(g, 1, 1, w - 2, 25, GOLD); box(g, 2, 2, w - 4, 23, bg); }, { grain: 0, after: g => centred(g, text, w / 2, 5, fg, { size: 15 }) });
}
/* The station shares the hands, lettering and colours, and needs just these few small pictures. */
export function signs() {
  return { stationClock: dial(false),
    town: sign('ΡΟΛΟΓΑΔΕΣ'), plain: sign('ΚΑΜΠΟΣ'), trainTime: sign('ΑΝΑΧΩΡΗΣΗ 7:15', BLUE, MILK, 128),
    paper: paint(16, 22, [...FACE, iron, RED], (g) => { box(g, 0, 0, 16, 22, FACE[3]); for (let i = 0; i < 5; i++) box(g, 2, i * 3 + 4, i % 2 ? 7 : 12, 1, iron); dot(g, 8, 1.5, 1.4, RED); dot(g, 12, 19, 2, RED); }, { grain: 2 }),
  };
}

export function paints() {
  const look = createLook(), village = createSkin();
  const pics = { dial: dial(true), clock: dial(false), cog: gear(12), wheel: gear(8), time: sign('7:12', RED, MILK, 52),
    /* A clock that somebody carries to the market or hangs on a shelf, 65 cm: a rim, two hands. */
    watch: paint(16, 16, [INK, ...BRASS, ...FACE], (g) => { dot(g, 8, 8, 8, INK); dot(g, 8, 8, 7, BRASS[2]); dot(g, 8, 8, 5.4, FACE[3]); box(g, 7.5, 4, 1, 4.5, INK); box(g, 5, 7.5, 3.5, 1, INK); for (const [x, y] of [[7.5, 3], [12, 7.5], [7.5, 12], [3, 7.5]]) box(g, x, y, 1, 1, INK); }, { grain: 0, clear: true }),
    /* The cloth of an awning, 4.7 m of it: red and cream, a darker hem, and its edge in tongues. */
    stripes: paint(96, 48, [...REDS, ...CREAM], (g, w, h) => {
      for (let i = 0; i < 12; i++) { const c = i % 2 ? CREAM : REDS; box(g, i * 8, 0, 8, h - 4, c[2]); box(g, i * 8, 0, 1, h - 4, c[1]); box(g, i * 8, h - 8, 8, 2, c[1]); dot(g, i * 8 + 4, h - 4.5, 4, c[2]); box(g, i * 8 + 2, h - 3, 4, 1, c[1]); }
    }, { grain: 4, clear: true }),
    rug: paint(54, 40, [INK, ...BRASS, ...REDS, BLUE], (g) => { for (const [i, c] of [INK, BRASS[2], REDS[2], BLUE, REDS[1]].entries()) box(g, i * 2, i * 2, 54 - i * 4, 40 - i * 4, c); g.translate(27, 20); g.rotate(TAU / 8); box(g, -8, -8, 16, 16, BRASS[2]); box(g, -5, -5, 10, 10, BLUE); }, { grain: 5 }),
    chain: paint(4, 32, [INK, ...BRASS], (g) => { for (let j = 0; j < 32; j += 4) { box(g, 0, j, 4, 3, BRASS[2]); box(g, 1, j + 1, 2, 1, INK); box(g, 1, j + 3, 2, 1, BRASS[1]); } }, { grain: 0, clear: true }),
    /* What a clockmaker shows in the window beside his door: a clock with a pendulum behind glass, in a frame of his green. 1.1 × 1.5 m. */
    show: paint(24, 34, [...tones(GREEN, .6, .82, 1, 1.3), ...BRASS, ...FACE, C.glass, '#6a688c', INK, ...WOOD], (g, w, h) => {
      const T = tones(GREEN, .6, .82, 1, 1.3); box(g, 0, 0, w, h, INK); box(g, 1, 1, w - 2, h - 2, T[2]); box(g, 1, 1, w - 2, 1, T[3]); box(g, 3, 3, w - 6, h - 7, C.glass); box(g, 3, 3, w - 6, 3, '#6a688c');
      box(g, 7, 6, 10, 22, WOOD[1]); box(g, 8, 7, 8, 20, WOOD[0]); dot(g, 12, 12, 4.4, BRASS[2]); dot(g, 12, 12, 3.2, FACE[3]); box(g, 11.5, 9.5, 1, 3, INK); box(g, 11.5, 12, 2.5, 1, INK);
      box(g, 11.5, 17, 1, 6, BRASS[2]); dot(g, 12, 24, 2.2, BRASS[2]); dot(g, 11.5, 23.5, 1, BRASS[3]); box(g, 1, h - 4, w - 2, 3, T[1]); box(g, 1, h - 4, w - 2, 1, T[3]);
    }, { grain: 3 }) };
  const a = pack(pics, 256), ink = lean(a.map, { alphaTest: .5 }), cut = lean(a.map, { alphaTest: .5, side: THREE.DoubleSide });
  ink.name = 'porcelain'; cut.name = 'signs';
  /* A wall is the plain's plaster wherever somebody says only `wall`. farm: where the plain's pictures are on its own sheet, for whoever asks with 'sheet'. */
  return { ...look, farm: look.at, at: { ...village.at, ...a.at, farm: look.at }, mat: { ...look.mat, ...village.mat, wall: look.mat.plaster, ink, sign: cut } };
}
