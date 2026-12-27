/* The things a clockmaker paints. A sheet of small pictures for the entire town. The largest is the porcelain
   under the brass hands of the big clock, in four quarters. Its little copies already have their hands.
   Painted as the plain paints (world/kit.js, plain/look.js): a few colours each, hard dots of four or five centimetres where the picture hangs, and a little grain.
   Walls, doors, windows, shutters, tiles and paving are not here: those are the plain's own (plain/look.js). What the plain has no picture of is painted here in its manner:
   a window as tall as a door for a balcony, its iron rail, a box of geraniums, washing on a line, the tall windows of the tower. Nothing is borrowed from the village
   any more: whoever knew neither place told the street from the plain by exactly those («not consistent», the user, 26/12/2026). */
import * as THREE from 'three';
import { flat, lean } from '../../../engine/batch.js';
import { dice, texture } from '../../../engine/paint.js';
import { pack, centred, paint, tones } from '../../../world/kit.js';
import { C, createLook } from '../plain/look.js';
import { INK, MILK, GOLD, BLUE, RED, GREEN } from './kit.js';

const TAU = Math.PI * 2, iron = C.iron, rnd = dice(91);
const BRASS = tones(GOLD, .5, .75, 1, 1.25), FACE = tones(C.white, .7, .86, .95, 1), REDS = tones(RED, .62, .82, 1, 1.2), CREAM = tones(MILK, .7, .88, 1), WOOD = tones(C.wood, .6, .8, 1, 1.18);
const BLUES = tones(BLUE, .6, .82, 1, 1.25), LEAF = tones(C.leaf, .62, .82, 1, 1.18), IRON = tones(iron, .7, 1, 1.5), POPPY = tones(C.poppy, .8, 1, 1.15), SHINE = '#6a688c';
const dot = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }, box = (g, x, y, a, b, color) => { g.fillStyle = color; g.fillRect(x, y, a, b); };
/** The face of the great clock, 13.7 m of it, with the sun under XII and the moon at VI: its hands are of brass and stand before it. It is painted in four quarters
    (quarter: 0 upper left, 1 upper right, 2 lower left, 3 lower right), each as large as a picture may be: a dot of it is 5 cm, as on everything that hangs, where one
    picture for all of it had dots of 11 cm before whoever stands on the plank. And the dial of a shop or a station, a metre and a half, with its hands at 7:12. */
function dial(big, quarter = 0, n = big ? 128 : 40) {
  const k = big ? 2 : n / 128;
  return paint(n, n, [INK, ...BRASS, ...FACE, iron, RED, BLUE], (g) => {
    if (big) g.translate(quarter % 2 ? 0 : n, quarter > 1 ? 0 : n); else g.translate(n / 2, n / 2);
    g.scale(k, k);
    for (const [r, c] of big ? [[64, INK], [62.5, BRASS[1]], [61, BRASS[2]], [59.5, BRASS[3]], [58, BRASS[2]], [56.5, INK], [55.5, FACE[2]], [54, FACE[3]], [34.5, BRASS[1]], [33.5, FACE[2]], [27.5, FACE[3]]] : [[64, INK], [58, BRASS[2]], [50, INK], [46, FACE[3]]]) dot(g, 0, 0, r, c);
    for (let i = 0; i < 60; i++) {
      g.save(); g.rotate(i * TAU / 60);
      if (big) box(g, i % 5 ? -.5 : -1, -53, i % 5 ? 1 : 2, i % 5 ? 2.5 : 5, i % 15 ? iron : RED);
      if (i % 5 === 0) {
        if (big) {
          dot(g, 0, -59.5, 1, INK); g.font = 'bold 12px serif'; g.fillStyle = INK; g.textAlign = 'center';
          g.fillText(['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i / 5], 0, -36.5);
        } else box(g, -3, -44, 6, i % 15 ? 7 : 12, INK);
      }
      g.restore();
    }
    if (big) {
      dot(g, 0, -19, 6, BRASS[1]); dot(g, 0, -19, 5, BRASS[2]); dot(g, -1, -20.5, 3, BRASS[3]);
      for (let i = 0; i < 8; i++) { g.save(); g.translate(0, -19); g.rotate(i * TAU / 8); box(g, -.5, -9, 1, 2.5, BRASS[1]); g.restore(); }
      dot(g, 0, 18, 6.5, BLUE); dot(g, 2.5, 16.5, 5.5, FACE[3]);
    } else {
      for (const [a, l, w] of [[7.2 / 12, 24, 9], [.2, 38, 6]]) { g.save(); g.rotate(a * TAU); box(g, -w / 2, -l, w, l + 6, INK); g.restore(); }
      dot(g, 0, 0, 8, INK); dot(g, 0, 0, 4, BRASS[2]);
    }
  }, { grain: 3, clear: true });
}
/** A wheel with teeth, white: it takes the colour of whoever hangs it up. 1.2 m in 32 dots, and larger ones for the wheels that are larger. */
function gear(n, size = 32) {
  return paint(size, size, ['#ffffff', '#d9d9d9', INK], (g) => {
    g.translate(size / 2, size / 2); g.scale(size / 64, size / 64);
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
/** What hangs on a line, 3.2 m of it: a sheet with the red stripe of the plain's linen, a shirt, a cloth, trousers. Pegs of wood, and air between them. */
const linen = () => paint(64, 32, [...CREAM, ...REDS, ...BLUES, ...WOOD], (g) => {
  const peg = x => box(g, x, 0, 1, 3, WOOD[1]);
  box(g, 2, 2, 19, 24, CREAM[2]); box(g, 2, 2, 19, 1, CREAM[1]); box(g, 2, 20, 19, 2, REDS[2]); box(g, 2, 23, 19, 1, REDS[2]); box(g, 20, 2, 1, 24, CREAM[1]); box(g, 8, 6, 1, 14, CREAM[1]); peg(4); peg(18);
  box(g, 26, 2, 11, 15, BLUES[2]); box(g, 24, 3, 2, 8, BLUES[2]); box(g, 37, 3, 2, 8, BLUES[2]); box(g, 26, 2, 11, 1, BLUES[3]); box(g, 31, 2, 1, 15, BLUES[1]); box(g, 26, 16, 11, 1, BLUES[1]); peg(27); peg(35);
  box(g, 43, 2, 8, 12, REDS[2]); box(g, 43, 2, 8, 1, REDS[3]); box(g, 43, 6, 8, 1, CREAM[2]); box(g, 43, 10, 8, 1, CREAM[2]); peg(46);
  box(g, 55, 2, 8, 9, CREAM[2]); box(g, 55, 11, 3, 13, CREAM[2]); box(g, 60, 11, 3, 13, CREAM[2]); box(g, 55, 2, 8, 1, CREAM[1]); box(g, 57, 11, 1, 13, CREAM[1]); box(g, 62, 11, 1, 13, CREAM[1]); peg(56); peg(61);
}, { grain: 3, clear: true });
/* The station shares the hands, lettering and colours, and needs just these few small pictures. */
export const time = () => sign('7:12', RED, MILK, 52);
export function signs() {
  return { stationClock: dial(false), linen: linen(),
    town: sign('ΡΟΛΟΓΑΔΕΣ'), plain: sign('ΚΑΜΠΟΣ'), time: time(),
    /* The join is at 84 dots, between the word and the hour (crossing.js). */
    trainTime: paint(128, 27, [INK, GOLD, BLUE], g => {
      box(g, 0, 0, 128, 27, INK); box(g, 1, 1, 126, 25, GOLD); box(g, 2, 2, 124, 23, BLUE);
    }, { grain: 0, after(g) { centred(g, 'ΑΝΑΧΩΡΗΣΗ', 43, 8, MILK, { size: 15, gap: 1 }); centred(g, '7:15', 105, 7, MILK, { size: 17 }); } }),
    paper: paint(16, 22, [...FACE, iron, RED], (g) => { box(g, 0, 0, 16, 22, FACE[3]); for (let i = 0; i < 5; i++) box(g, 2, i * 3 + 4, i % 2 ? 7 : 12, 1, iron); dot(g, 8, 1.5, 1.4, RED); dot(g, 12, 19, 2, RED); }, { grain: 2 }),
  };
}

/** Whitewash over brick, for a whole street of houses: the plain's own (plaster() in its look.js) is painted for a mill, where one sees a picture of it once, and
    its clouds of damp came back every 1.6 m along a street like a printed pattern. This one is 3.2 m, the same dots: quiet, a few broad clouds a shade darker, hairlines, and in one
    place the lime has come off three bricks. White: it takes the colour of the house. */
function lime() {
  const T = ['#d8cdc2', '#ebe3d8', '#f6f0e6', '#fffaf2'], TAU2 = TAU;
  return paint(128, 128, T, (g, w, h) => {
    g.fillStyle = T[3]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { const x = rnd() * w, y = rnd() * h, a = 14 + rnd() * 22, b = 5 + rnd() * 6; g.fillStyle = T[2]; for (const p of [-w, 0, w]) for (const q of [-h, 0, h]) { g.beginPath(); g.ellipse(x + p, y + q, a, b, 0, 0, TAU2); g.fill(); } }
    for (const [x0, y0, n] of [[23, 9, 17], [88, 70, 12], [54, 104, 9]]) { let x = x0; g.fillStyle = T[1]; for (let y = y0; y < y0 + n * 2; y += 2) { g.fillRect(x, y, 1, 2); x += rnd() < .35 ? 1 : rnd() < .3 ? -1 : 0; } }
    for (const [x, y, l] of [[70, 31, 15], [78, 39, 16], [70, 47, 9]]) { g.fillStyle = T[0]; g.fillRect(x, y, l, 7); g.fillStyle = T[1]; g.fillRect(x + 1, y + 1, l - 2, 5); g.fillStyle = T[2]; g.fillRect(x + 1, y + 1, l - 2, 1); }
    for (let i = 0; i < 150; i++) { g.fillStyle = T[rnd() < .75 ? 2 : 1]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1 + (rnd() < .3), 1); }
  }, { grain: 3 });
}
/* Six panes in a white frame with the sky of the west in them, as the plain paints a window (its `window`): the panes of everything here are those. */
const panes = (g, x0, y0, cols, rows, pw = 7, ph = 8) => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = x0 + i * (pw + 2), y = y0 + j * (ph + 1); box(g, x, y, pw, ph, C.glass); box(g, x, y, pw, 2, SHINE); if ((i + j) % 2) box(g, x + pw - 3, y + 3, 2, 3, C.haze); } };

export function paints(look = createLook()) {
  const pics = { dial0: dial(true, 0), dial1: dial(true, 1), dial2: dial(true, 2), dial3: dial(true, 3), clock: dial(false),
    /* A window as tall as a door, for a balcony: two leaves of four panes each over a panel. 1.1 × 2.3 m. */
    french: paint(22, 46, [...FACE, INK, C.glass, SHINE, C.haze, GOLD], (g, w, h) => { box(g, 0, 0, w, h, INK); box(g, 1, 1, w - 2, h - 2, FACE[3]); panes(g, 3, 3, 2, 4); box(g, 3, 39, 7, 5, FACE[2]); box(g, 12, 39, 7, 5, FACE[2]); box(g, 3, 39, 16, 1, FACE[1]); box(g, 10, 2, 1, h - 3, FACE[1]); box(g, 11, 2, 1, h - 3, INK); box(g, 9, 24, 1, 2, GOLD); box(g, 12, 24, 1, 2, GOLD); }, { grain: 3 }),
    /* The iron rail of that balcony, 2.3 m: straight bars a hand apart between two flats, a post at either end, and air between them. */
    bars: paint(46, 18, IRON, (g, w, h) => { for (let x = 1; x < w; x += 3) box(g, x, 2, 1, h - 3, IRON[1]); box(g, 0, 0, w, 2, IRON[1]); box(g, 0, 0, w, 1, IRON[2]); box(g, 0, h - 3, w, 1, IRON[1]); box(g, 0, 0, 2, h, IRON[0]); box(g, w - 2, 0, 2, h, IRON[0]); }, { grain: 0, clear: true }),
    /* A box of geraniums on the rail or on a sill, 1.3 m: the red of the poppies in the wheat, leaves, boards. */
    box: paint(26, 13, [...LEAF, ...POPPY, ...WOOD, INK], (g, w, h) => {
      for (let i = 0; i < 34; i++) { const x = 1 + Math.floor(rnd() * (w - 4)), y = 2 + Math.floor(rnd() * 6); box(g, x, y, 3, 2, LEAF[Math.floor(rnd() * 4)]); }
      for (let x = 2; x < w - 3; x += 4) { const y = Math.floor(rnd() * 4); box(g, x, y, 3, 2, POPPY[1]); box(g, x + 1, y, 1, 1, POPPY[2]); box(g, x, y + 1, 1, 1, POPPY[0]); }
      box(g, 0, h - 5, w, 5, INK); box(g, 1, h - 4, w - 2, 3, WOOD[2]); box(g, 1, h - 4, w - 2, 1, WOOD[3]); for (let x = 8; x < w; x += 8) box(g, x, h - 4, 1, 3, WOOD[1]);
    }, { grain: 3, clear: true }),
    linen: linen(),
    /* A tall window of the tower with a round head, 2 × 4.4 m: stone round it, and the plain's panes. */
    lancet: paint(40, 88, [...FACE, INK, C.glass, SHINE, C.haze], (g, w, h) => {
      dot(g, w / 2, 20, 20, INK); box(g, 0, 20, w, h - 20, INK); dot(g, w / 2, 20, 19, FACE[2]); box(g, 1, 20, w - 2, h - 21, FACE[2]); dot(g, w / 2, 20, 16, INK); box(g, 4, 20, w - 8, h - 26, INK);
      dot(g, w / 2, 20, 15, FACE[3]); box(g, 5, 20, w - 10, h - 27, FACE[3]);
      g.save(); g.beginPath(); g.arc(w / 2, 20, 13, 0, TAU); g.rect(7, 20, w - 14, h - 31); g.clip(); box(g, 0, 0, w, h, FACE[3]); panes(g, 7, 6, 3, 8); g.restore();
      box(g, 1, h - 6, w - 2, 5, FACE[3]); box(g, 1, h - 6, w - 2, 1, FACE[1]); box(g, w / 2 - 2, 1, 4, 4, FACE[3]);
    }, { grain: 3, clear: true }),
    /* A small window over a lane, 80 cm. */
    peep: paint(16, 16, [...FACE, INK, C.glass, SHINE, C.haze], (g, w, h) => { box(g, 0, 0, w, h, INK); box(g, 1, 1, w - 2, h - 2, FACE[3]); panes(g, 3, 3, 2, 2, 4, 4); box(g, 1, h - 3, w - 2, 2, FACE[1]); }, { grain: 3 }),
    /* A glass of the carousel's drum, half a metre: a frame of brass with a round head. */
    mirror: paint(10, 52, [...BRASS, INK, C.glass, SHINE, C.haze], (g, w, h) => { box(g, 0, 4, w, h - 4, INK); dot(g, 5, 5, 5, INK); box(g, 1, 5, w - 2, h - 6, BRASS[2]); dot(g, 5, 5, 4, BRASS[2]); box(g, 3, 6, w - 6, h - 10, C.glass); dot(g, 5, 6, 2, C.glass); box(g, 3, 6, w - 6, 3, SHINE); box(g, 4, 20, 2, 6, C.haze); box(g, 1, h - 3, w - 2, 1, BRASS[1]); }, { grain: 3, clear: true }),
    /* A rose of the winds for the square, a quarter of it (the middle is its lower left corner): a round of pale stone in a band of the plain's red brick, eight points of
       brick and eight of grey stone between them, each with its darker half. 4 m. */
    rose: paint(80, 80, [C.brick, tones(C.brick, .78)[0], '#f6ead8', C.stone, tones(C.stone, .8)[0], tones(C.pave, .72)[0], GOLD, tones(GOLD, .75)[0]], (g, w, h) => {
      const D = tones(C.pave, .72)[0], P = '#f6ead8', B = C.brick; g.translate(0, h);
      const ring = (r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, -TAU / 4, 0); g.fill(); };
      ring(80, D); ring(79, B); ring(71, D); ring(70, P);
      for (let k = 0; k < 9; k++) { g.save(); g.rotate((k + .5) * TAU / 36); box(g, -.5, -79, 1, 8, D); g.restore(); }   /* the joints of the bricks in the band */
      for (let i = 0; i <= 4; i++) { g.save(); g.rotate(i * TAU / 16); const long = i % 2 ? 40 : i % 4 ? 54 : 68, wide = i % 2 ? 8 : 11, c = i % 2 ? [C.stone, tones(C.stone, .8)[0]] : [B, tones(B, .78)[0]];
        for (const [s, col] of [[1, c[0]], [-1, c[1]]]) { g.fillStyle = D; g.beginPath(); g.moveTo(0, -long - 1.5); g.lineTo(s * (wide + 1.5), -17); g.lineTo(0, 0); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(0, -long); g.lineTo(s * wide, -17.5); g.lineTo(0, -2); g.fill(); }
        g.restore(); }
      ring(10, D); ring(9, tones(GOLD, .75)[0]); ring(7, GOLD);
    }, { grain: 4, clear: true }), cog: gear(12), wheel: gear(8), big: gear(8, 64), great: gear(8, 128), rear: dial(false, 0, 80), time: time(),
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
  ink.name = 'porcelain'; cut.name = 'signs'; cut.userData.soft = [a.at.linen, a.at.stripes];
  const whitewash = texture(lime()); whitewash.repeat.set(.5, .5);   /* twice as many metres as every other wall's picture, for the same dots */
  const plaster = flat(whitewash); plaster.name = 'plain plaster';
  /* A wall is whitewash wherever somebody says only `wall`. farm: where the plain's pictures are on its own sheet, for whoever asks with 'sheet'. */
  return { ...look, farm: look.at, at: { ...a.at, farm: look.at }, mat: { ...look.mat, plaster, wall: plaster, ink, sign: cut } };
}
