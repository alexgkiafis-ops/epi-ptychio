/* The things a clockmaker paints. A sheet of small pictures for the entire town. The largest is the porcelain
   under the brass hands of the big clock. Its little copies already have their hands. */
import * as THREE from 'three';
import { lean } from '../../../engine/batch.js';
import { sheet } from '../../../engine/paint.js';
import { pack, centred } from '../../../world/kit.js';
import { createSkin } from '../coast/skin.js';
import { createLook } from '../plain/look.js';
import { INK, MILK, GOLD, BLUE, RED } from './kit.js';

const TAU = Math.PI * 2, teal = '#227e73', light = '#fff6b8', iron = '#494053';
const piece = (w, h, draw) => {
  const c = sheet(w, h), g = c.getContext('2d');
  const box = (x, y, a, b, color) => { g.fillStyle = color; g.fillRect(x, y, a, b); };
  const dot = (x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  draw(g, box, dot); return c;
};
function dial(big) {
  return piece(128, 128, (g, b, d) => {
    g.translate(64, 64);
    for (const [r, c] of [[64, INK], [61, '#a35b36'], [59, GOLD], [56, INK], [54, '#ffe494'], [52, '#fff3cb'], [34, '#d69d63'], [33, '#ffe6ad'], [27, MILK]]) d(0, 0, r, c);
    for (let i = 0; i < 60; i++) {
      g.save(); g.rotate(i * TAU / 60);
      b(-1, -52, 2, i % 5 ? 2 : 5, i % 15 ? iron : RED);
      if (i % 5 === 0) {
        d(0, -58, 1.5, INK);
        if (big) {
          g.font = 'bold 12px serif'; g.fillStyle = INK; g.textAlign = 'center';
          g.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i / 5], 0, -36);
        } else b(-2, -48, 4, i % 15 ? 9 : 13, INK);
      }
      g.restore();
    }
    if (big) {
      d(0, -19, 6, GOLD); d(-1, -21, 4, light);
      d(0, 18, 7, BLUE); d(3, 16, 6, MILK);
    } else {
      for (const [a, l] of [[7.2 / 12, 27], [.2, 43]]) { g.save(); g.rotate(a * TAU); b(-3, -l, 6, l + 8, INK); g.restore(); }
      d(0, 0, 6, INK); d(0, 0, 3, GOLD);
    }
  });
}
function gear(n) {
  return piece(64, 64, (g, b, d) => {
    g.translate(32, 32);
    for (const [r, color] of [[26, INK], [24, '#ffffff']]) {
      for (let i = 0; i < n; i++) { g.rotate(TAU / n); b(21, r === 26 ? -5 : -3, r === 26 ? 11 : 9, r === 26 ? 10 : 6, color); }
      d(0, 0, r, color);
    }
    d(0, 0, 18, INK); g.globalCompositeOperation = 'destination-out'; d(0, 0, 16, INK); g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); b(-2, -18, 4, 18, '#fff'); }
    d(0, 0, 8, INK); d(0, 0, 6, '#fff'); d(0, 0, 3, INK);
  });
}
function windowPane(color, kind) {
  return piece(68, 54, (g, b, d) => {
    const arc = kind === 2;
    b(3, 7, 65, 47, '#956545'); b(14, 3, 40, 48, INK); b(16, 4, 36, 45, MILK);
    b(18, 6, 32, 40, iron);
    for (let i = 0; i < 2; i++) {
      const x = i ? 50 : 0;
      b(x, 6, 18, 41, INK); b(x + 1, 7, 16, 39, color);
      /* Louvres, fielded panels and braced boards share the same two triangles. */
      if (kind === 3) {
        for (const y of [10, 28]) {
          b(x + 3, y, 12, 15, '#21153099'); b(x + 4, y + 2, 10, 12, color);
          b(x + 4, y + 13, 10, 1, '#ffd99b99'); d(x + 9, y + 8, 2, GOLD);
        }
      } else if (kind === 1) {
        for (let j = 0; j < 12; j++) b(x + 2 + (i ? 11 - j : j), 13 + 2 * j, 3, 4, '#21153099');
        for (const y of [10, 38]) { b(x + 1, y, 16, 4, INK); b(x + 2, y + 1, 14, 2, GOLD); }
      } else for (let j = 0; j < 11; j++) b(x + 3, 10 + 3 * j, 12, 1, '#21153099');
      b(x + 1, 7, 16, 1, '#ffd99b99');
    }
    if (!arc) {
      for (const x of [19, 35]) for (const y of [7, 20, 33]) {
        b(x, y, 14, 11, kind === 1 ? '#ffa145' : '#51486a'); b(x, y + 1, 14, 9, kind === 1 ? '#ffda76' : '#7975a0');
        b(x + 2, y + 2, 2, 7, kind === 1 ? light : '#b0b4d6');
      }
      b(33, 6, 2, 39, MILK);
      for (const x of [19, 44]) for (let j = 0; j < 8; j++) b(x + (x < 30 ? 0 : -j), 40 - j * 2, 5 + j, 4, '#ffd3ad');
    } else {
      b(22, 7, 24, 39, '#5e3534'); b(25, 8, 18, 36, INK);
      b(33, 20, 2, 17, GOLD); d(34, 37, 5, GOLD); d(34, 16, 9, GOLD); d(34, 16, 7, MILK); g.save(); g.translate(34, 16); g.rotate(TAU * .2); b(-1, -6, 2, 7, INK); g.rotate(TAU * .4); b(-1, -4, 2, 5, INK); g.restore();
    }
    b(11, 0, 46, 4, INK); b(12, 1, 44, 2, MILK); b(10, 46, 48, 6, INK); b(11, 46, 46, 3, MILK); b(12, 49, 44, 2, '#c78e6b');
  });
}
function sign(text, bg = BLUE, fg = MILK, w = 96) {
  return piece(w, 27, (g, b) => { b(0, 0, w, 27, INK); b(1, 1, w - 2, 25, GOLD); b(2, 2, w - 4, 23, bg); centred(g, text, w / 2, 5, fg, { size: 15 }); });
}
/* The station shares the hands, lettering and colours, and needs just these few small pictures. */
export function signs() {
  return { stationClock: dial(false),
    town: sign('ΡΟΛΟΓΑΔΕΣ'), plain: sign('ΚΑΜΠΟΣ'), trainTime: sign('ΑΝΑΧΩΡΗΣΗ 7:15', BLUE, MILK, 128),
    paper: piece(24, 32, (g, b, d) => { b(0, 0, 24, 32, MILK); for (let i = 0; i < 5; i++) b(3, i * 4 + 6, i % 2 ? 11 : 18, 2, iron); d(12, 2, 2, RED); d(18, 27, 3, RED); }),
  };
}

export function paints() {
  const look = createLook(), village = createSkin();
  const pics = { dial: dial(true), clock: dial(false), cog: gear(12), wheel: gear(8), time: sign('7:12', RED, MILK, 52),
    stripes: piece(36, 32, (g, b, d) => { for (let i = 0; i < 6; i++) { const c = i % 2 ? MILK : RED; b(i * 6, 0, 6, 29, c); d(i * 6 + 3, 29, 3, c); } }),
    rug: piece(54, 40, (g, b) => { for (const [i, c] of [INK, GOLD, RED, BLUE, '#af3433'].entries()) b(i * 2, i * 2, 54 - i * 4, 40 - i * 4, c); g.translate(27, 20); g.rotate(TAU / 8); b(-8, -8, 16, 16, GOLD); b(-5, -5, 10, 10, BLUE); }),
    chain: piece(10, 96, (g, b) => { for (let j = 0; j < 96; j += 12) { b(1, j, 8, 10, INK); b(3, j + 2, 4, 6, GOLD); b(4, j + 6, 2, 8, INK); } }) };
  for (const [i, c] of [BLUE, RED, teal, '#814637', '#42577e'].entries()) for (let j = 0; j < 4; j++) pics['win' + i + j] = windowPane(c, j);
  const a = pack(pics, 512), ink = lean(a.map, { alphaTest: .5 }), cut = lean(a.map, { alphaTest: .5, side: THREE.DoubleSide });
  ink.name = 'porcelain'; cut.name = 'signs';
  return { ...look, farm: look.at, at: { ...village.at, ...a.at }, mat: { ...look.mat, ...village.mat, ink, sign: cut } };
}
