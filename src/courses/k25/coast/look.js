/* How the coast looks (docs/places/coast.md, 3): coral. Sky, haze and distance are one hue, the sea is darker, and on it stand white houses, warm
   where the low sun reaches them and blue violet in the shade, blue doors, bronze machines, red books. Here are the colours, the light that is baked into everything still, the
   pictures that things wear, and the shadows. The sky, the water and all that is far: land/country.js. room.js and props.js build with it.

     C                 the colours            bake(normal, position)   the light of a sun that stands low in the west, for batch()
     createLook() → { mat: { sheet, plain, cobble, flag, sand, field, plaster }, at: { name: [u0, v0, u1, v1] } }   at: where a picture is on the sheet
     createShade(casts, { area }) → { mesh, at(x, z) }  every shadow of the place as one picture on the ground, and how light it is at a point */
import { steps } from '../../../engine/steps.js';
import * as THREE from 'three';
import { lean } from '../../../engine/batch.js';
import { dice, fill, sheet, texture } from '../../../engine/paint.js';
import { painted, paint, tones } from '../../../world/kit.js';

export const C = {
  sky: '#e9785f', haze: '#f6a27c', sea: '#98465f', seaLight: '#c66a74', gold: '#ffd772', sun: '#fff3c8',
  white: '#fffaf0', blue: '#2f5fa8', bronze: '#e0a82e', red: '#c8322a', ink: '#2a1420',
  cobble: '#e3d8cb', flag: '#ebe1d5', stone: '#c9a092', sand: '#f3d29c', wood: '#a8683f', rope: '#d9b98a', field: '#f2c14e',
  olive: '#7f9668', plane: '#6b9354', tamarisk: '#b3a674', bark: '#7d5a52', far: '#b25d7c', tower: '#5a2f55', glass: '#3b3a5c', glow: '#ffe9a0'
};

/* ---------- Light ---------- */
const LIT = [1.03, .98, .86], GRAZED = [.95, .82, .74], SHADE = [.62, .62, .88];
/** The sun is low in the west, a little to the north. What faces it is warm white. Roofs and ground get most of it, north walls are grazed by it and
    glow, south and east walls have only the sky: a cool blue violet, so that white stays white in the shade (docs/rules.md). */
export function bake([nx, ny, nz = 0], [, y]) {
  const k = Math.max(0, Math.min(1, .12 + .88 * Math.max(0, -nx) + .38 * Math.max(0, -nz) - .12 * Math.max(0, nx) + .6 * Math.max(0, ny))), low = .9 + .1 * Math.min(1, Math.max(0, y - .2) / 1.6);
  const [a, b, t] = k < .5 ? [SHADE, GRAZED, k * 2] : [GRAZED, LIT, k * 2 - 1];
  return a.map((v, i) => (v + (b[i] - v) * t) * low);
}

/* ---------- Pictures ---------- */
const rnd = dice(41);
const speck = (g, w, h, colours, n) => { for (let i = 0; i < n; i++) { g.fillStyle = colours[Math.floor(rnd() * colours.length)]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1 + (rnd() < .3), 1); } };

/** Stones set in rows: a lane, a quay. */
function stones(colour, sx, sy, grain = 9) {
  const T = tones(colour, .8, .92, 1, 1.07);
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[0]; g.fillRect(0, 0, w, h);
    for (let y = 0, r = 0; y < h; y += sy, r++) for (let x = r % 2 ? -sx / 2 : 0; x < w; x += sx) {
      g.fillStyle = T[1 + Math.floor(rnd() * 2.6)];
      g.beginPath(); g.roundRect(x + .5, y + .5, sx - 1, sy - 1, Math.min(sx, sy) * .22); g.fill();
    }
  }, { grain });
}
function sandy() {
  const T = tones(C.sand, .82, .93, 1, 1.07);
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); speck(g, w, h, [T[1], T[1], T[3], T[0]], 240); for (let y = 6; y < h; y += 13) { g.fillStyle = T[1]; for (let x = 0; x < w; x += 2) g.fillRect(x, y + Math.round(Math.sin(x / 5 + y) * 1.6), 2, 1); } }, { grain: 6 });
}
/** The floor of a machine: smooth pale plaster, swept. */
function plaster() {
  const T = tones('#f6dccb', .9, .96, 1, 1.04);
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = T[1 + Math.floor(rnd() * 3)]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 7, 2 + rnd() * 4, rnd() * 3, 0, 7); g.fill(); } speck(g, w, h, [T[0], T[0], T[3]], 40); }, { grain: 4 });
}
function wheat() {
  const T = tones(C.field, .78, .92, 1, 1.1);
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 4) { g.fillStyle = T[x % 8 ? 1 : 3]; g.fillRect(x, 0, 1, h); } speck(g, w, h, [T[0], T[3]], 160); }, { grain: 8 });
}

const BLUE = tones(C.blue, .62, .82, 1, 1.25), WHITE = tones(C.white, .7, .86, .95, 1), BRASS = tones(C.bronze, .5, .75, 1, 1.25), WOOD = tones(C.wood, .6, .8, 1, 1.18), RED = tones(C.red, .62, 1, 1.2);
const PICTURES = {
  /* Whitewash: almost nothing, a brush mark here and there, and it greys towards the ground. */
  wall: () => paint(32, 32, WHITE, (g, w, h) => { fill(g, w, h, WHITE[3], WHITE[3], WHITE[2]); speck(g, w, h, [WHITE[2]], 26); g.fillStyle = WHITE[1]; g.fillRect(0, h - 2, w, 2); }, { grain: 4 }),
  roof: () => paint(32, 32, WHITE, (g, w, h) => { g.fillStyle = WHITE[2]; g.fillRect(0, 0, w, h); g.fillStyle = WHITE[3]; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h); g.fillStyle = WHITE[1]; g.fillRect(3, 3, w - 6, 1); g.fillRect(3, 3, 1, h - 6); speck(g, w, h, [WHITE[1]], 10); }, { grain: 4 }),
  door: () => paint(24, 44, [...BLUE, ...WHITE, C.ink, C.bronze], (g, w, h) => {
    g.fillStyle = WHITE[3]; g.fillRect(0, 0, w, h); g.fillStyle = C.ink; g.fillRect(2, 3, w - 4, h - 3); g.fillStyle = BLUE[2]; g.fillRect(3, 4, w - 6, h - 5);
    g.fillStyle = BLUE[1]; g.fillRect(11, 4, 1, h - 5); for (const [x, y] of [[5, 8], [14, 8], [5, 25], [14, 25]]) { g.fillRect(x, y, 6, 13); g.fillStyle = BLUE[3]; g.fillRect(x, y, 6, 1); g.fillStyle = BLUE[1]; }
    g.fillStyle = C.bronze; g.fillRect(13, 23, 2, 2); g.fillStyle = WHITE[1]; g.fillRect(0, h - 2, w, 2);
  }, { grain: 5 }),
  window: () => paint(28, 28, [...BLUE, ...WHITE, C.ink, C.glass, '#e58a8a', '#6f8a4a'], (g, w, h) => {
    g.fillStyle = WHITE[3]; g.fillRect(0, 0, w, h); g.fillStyle = C.ink; g.fillRect(8, 3, 12, 17); g.fillStyle = C.glass; g.fillRect(9, 4, 10, 15); g.fillStyle = WHITE[3]; g.fillRect(13, 4, 1, 15); g.fillRect(9, 11, 10, 1);
    for (const x of [1, 20]) { g.fillStyle = C.ink; g.fillRect(x, 3, 7, 17); g.fillStyle = BLUE[2]; g.fillRect(x + 1, 4, 5, 15); g.fillStyle = BLUE[1]; for (let y = 6; y < 18; y += 3) g.fillRect(x + 1, y, 5, 1); }
    g.fillStyle = WHITE[1]; g.fillRect(6, 20, 16, 2); g.fillStyle = '#6f8a4a'; g.fillRect(9, 17, 10, 3); g.fillStyle = '#e58a8a'; for (const x of [10, 13, 17]) g.fillRect(x, 16, 2, 2);
  }, { grain: 5 }),
  brass: () => paint(32, 32, BRASS, (g, w, h) => { fill(g, w, h, BRASS[3], BRASS[2], BRASS[2], BRASS[1]); g.fillStyle = BRASS[1]; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1); g.fillStyle = BRASS[0]; for (const [x, y] of [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]]) g.fillRect(x, y, 2, 2); }, { grain: 7 }),
  wood: () => paint(32, 32, WOOD, (g, w, h) => { g.fillStyle = WOOD[2]; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = WOOD[1]; g.fillRect(x, 0, 1, h); g.fillStyle = WOOD[x % 16 ? 3 : 2]; g.fillRect(x + 1, 0, 2, h); } speck(g, w, h, [WOOD[1], WOOD[0]], 22); }, { grain: 8 }),
  wallStone: () => stones(C.stone, 16, 8),
  hull: () => paint(32, 16, [...WHITE, ...BLUE, RED[1]], (g, w, h) => { g.fillStyle = WHITE[3]; g.fillRect(0, 0, w, h); g.fillStyle = BLUE[2]; g.fillRect(0, 2, w, 3); g.fillStyle = BLUE[1]; g.fillRect(0, 5, w, 1); g.fillStyle = RED[1]; g.fillRect(0, h - 3, w, 3); g.fillStyle = WHITE[1]; g.fillRect(0, h - 4, w, 1); }, { grain: 4 }),
  /* The lighthouse, once round: white with one blue band, small windows one over the other, and its door at the foot, in the middle. */
  tower: () => paint(64, 128, [...WHITE, ...BLUE, C.ink, C.glass, C.bronze], (g, w, h) => {
    fill(g, w, h, WHITE[3], WHITE[3], WHITE[2]); g.fillStyle = BLUE[2]; g.fillRect(0, 44, w, 20); g.fillStyle = BLUE[1]; g.fillRect(0, 62, w, 2); g.fillStyle = BLUE[3]; g.fillRect(0, 44, w, 1);
    for (const y of [20, 74]) { g.fillStyle = C.ink; g.fillRect(29, y, 6, 9); g.fillStyle = C.glass; g.fillRect(30, y + 1, 4, 7); }
    g.fillStyle = WHITE[1]; for (let y = 10; y < h; y += 17) for (let x = (y * 7) % 13; x < w; x += 13) g.fillRect(x, y, 4, 1);
    g.fillStyle = C.ink; g.fillRect(28, 105, 8, 23);   /* the frame of its door, as wide as one side of the tower. The door itself opens: lightDoor() in props.js */
  }, { grain: 5 }),
  /* A lantern room: panes between bronze bars. Dark: nobody is at home. */
  pane: () => paint(32, 32, [C.glass, '#55507a', C.ink, ...BRASS], (g, w, h) => { fill(g, w, h, '#55507a', C.glass); g.fillStyle = BRASS[1]; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h); }, { grain: 4 }),
  /* Behind the window of the tolls: warm light, a lamp that hangs, the back wall with its hooks and papers, and the glass open at the bottom, where one hands the money in. */
  payHere: () => paint(56, 36, ['#fff6d2', '#ffe9a0', '#ffd772', '#f0b24a', '#b5742e', C.ink, '#fffaf0', C.blue], (g, w, h) => {
    fill(g, w, h, '#ffe9a0', '#ffe9a0', '#ffd772'); g.fillStyle = '#fff6d2'; g.beginPath(); g.ellipse(w / 2, 5, 17, 11, 0, 0, 7); g.fill();
    g.fillStyle = C.ink; g.fillRect(w / 2 - .5, 0, 1, 4); g.fillStyle = '#b5742e'; g.fillRect(w / 2 - 4, 4, 8, 2); g.fillStyle = '#fffaf0'; g.fillRect(w / 2 - 2, 6, 4, 2);
    for (const [x, y, a, b] of [[6, 7, 7, 9], [15, 9, 6, 7], [40, 7, 10, 7]]) { g.fillStyle = '#b5742e'; g.fillRect(x, y, a, b); g.fillStyle = '#fffaf0'; g.fillRect(x + 1, y + 1, a - 2, b - 2); }
    g.fillStyle = '#f0b24a'; g.fillRect(0, h - 11, w, 11); g.fillStyle = '#b5742e'; g.fillRect(0, h - 12, w, 1);
    g.fillStyle = C.blue; g.fillRect(0, h - 10, 17, 1.4); g.fillRect(w - 17, h - 10, 17, 1.4); g.beginPath(); g.arc(w / 2, h - 1, 12.4, Math.PI, 0); g.lineTo(w / 2 + 11, h); g.arc(w / 2, h - 1, 11, 0, Math.PI, true); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(3, 22); g.lineTo(17, 1); g.lineTo(21, 1); g.lineTo(7, 22); g.fill();
  }, { grain: 3 }),
  clock: () => paint(32, 32, [...WHITE, C.ink, C.bronze, BRASS[1]], (g, w, h) => {
    g.fillStyle = BRASS[1]; g.fillRect(0, 0, w, h); g.fillStyle = C.ink; g.beginPath(); g.arc(16, 16, 15, 0, 7); g.fill(); g.fillStyle = WHITE[3]; g.beginPath(); g.arc(16, 16, 13.4, 0, 7); g.fill();
    g.fillStyle = C.ink; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(Math.round(15.5 + Math.sin(a) * 11.4 - (i % 3 ? 0 : .5)), Math.round(15.5 - Math.cos(a) * 11.4 - (i % 3 ? 0 : .5)), i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
    /* 7:12 — the hour hand just past seven, the minute hand a little past two. */
    g.strokeStyle = C.ink; g.lineCap = 'round'; const hand = (a, l, wd) => { g.lineWidth = wd; g.beginPath(); g.moveTo(16, 16); g.lineTo(16 + Math.sin(a) * l, 16 - Math.cos(a) * l); g.stroke(); };
    hand((7 + 12 / 60) / 12 * Math.PI * 2, 6.2, 2.4); hand(12 / 60 * Math.PI * 2, 10, 1.5);
  }, { grain: 3 }),
  book: () => paint(16, 22, [...RED, C.gold, C.ink, '#f6ead2'], (g, w, h) => { g.fillStyle = RED[1]; g.fillRect(0, 0, w, h); g.fillStyle = RED[0]; g.fillRect(0, 0, 2, h); g.fillStyle = C.gold; g.beginPath(); g.arc(9, 9, 4.2, 0, 7); g.fill(); g.fillStyle = RED[1]; g.beginPath(); g.arc(9, 9, 2.6, 0, 7); g.fill(); g.fillStyle = C.gold; g.fillRect(5, 17, 8, 1); }, { grain: 3 }),
  /* The shelf of the workshop: the manuals, spine by spine, and a few tools. */
  shelf: () => paint(64, 40, [...RED, ...WOOD, C.gold, C.ink, ...BRASS], (g, w, h) => {
    g.fillStyle = WOOD[0]; g.fillRect(0, 0, w, h);
    for (const y of [2, 21]) { for (let x = 2; x < w - 4;) { const wd = 3 + Math.floor(rnd() * 3), tall = 13 + Math.floor(rnd() * 4), lean = y === 21 && x > 40; if (lean) break; g.fillStyle = RED[rnd() < .25 ? 2 : 1]; g.fillRect(x, y + 17 - tall, wd, tall); g.fillStyle = C.gold; g.fillRect(x + 1, y + 20 - tall, wd - 2, 1); g.fillStyle = RED[0]; g.fillRect(x + wd, y + 17 - tall, 1, tall); x += wd + 1; } g.fillStyle = WOOD[2]; g.fillRect(0, y + 17, w, 2); g.fillStyle = WOOD[3]; g.fillRect(0, y + 17, w, 1); }
    g.fillStyle = BRASS[2]; g.beginPath(); g.arc(50, 31, 6, 0, 7); g.fill(); g.fillStyle = WOOD[0]; g.beginPath(); g.arc(50, 31, 3.4, 0, 7); g.fill(); g.fillStyle = BRASS[3]; g.fillRect(58, 26, 2, 12);
  }, { grain: 5 }),
  awning: () => paint(32, 16, [...BLUE, ...WHITE], (g, w, h) => { for (let x = 0; x < w; x += 8) { g.fillStyle = BLUE[2]; g.fillRect(x, 0, 4, h); g.fillStyle = WHITE[3]; g.fillRect(x + 4, 0, 4, h); } g.fillStyle = BLUE[1]; g.fillRect(0, h - 2, w, 1); }, { grain: 4 }),
  net: () => { const T = tones(C.rope, .6, .8, 1, 1.12); return paint(32, 32, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); g.strokeStyle = T[0]; g.lineWidth = .8; for (let i = -h; i < w; i += 5) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } speck(g, w, h, [T[3]], 30); }, { grain: 8 }); },
  leafOlive: () => leaves(C.olive), leafPlane: () => leaves(C.plane), leafTamarisk: () => leaves(C.tamarisk),
  bark: () => { const T = tones(C.bark, .7, 1, 1.2); return paint(16, 32, T, (g, w, h) => { g.fillStyle = T[1]; g.fillRect(0, 0, w, h); for (let x = 1; x < w; x += 4) { g.fillStyle = T[x % 8 === 1 ? 0 : 2]; g.fillRect(x, 0, 1, h); } }, { grain: 9 }); },
  /* A dead street lamp: grey glass in a bronze cage. */
  lampGlass: () => paint(16, 16, ['#8d7f96', '#a898ab', ...BRASS], (g, w, h) => { fill(g, w, h, '#a898ab', '#8d7f96'); g.fillStyle = BRASS[1]; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1); g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h); g.fillRect(7, 0, 2, h); }, { grain: 3 })
};
function leaves(colour) {
  const T = tones(colour, .66, .84, 1, 1.16);
  return paint(32, 32, T, (g, w, h) => { fill(g, w, h, T[3], T[2], T[1], T[0]); for (let i = 0; i < 46; i++) { const x = rnd() * w, y = rnd() * h; g.fillStyle = T[Math.max(0, Math.min(3, Math.round(3 - y / h * 3 + (rnd() - .5) * 1.6)))]; g.beginPath(); g.ellipse(x, y, 2.4, 1.3, rnd() * 3, 0, 7); g.fill(); } }, { grain: 8 });
}

/** Materials of thin things that stand in the way of nobody but the lens: nearer to it than GONE they are not drawn, and up to WHOLE they come in squares. */
const GONE = 2.3, WHOLE = 3.7;
function thin(material) {
  const was = material.onBeforeCompile;
  material.onBeforeCompile = (s, r) => {
    was.call(material, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAway;').replace('#include <project_vertex>', '#include <project_vertex>\nvAway = -mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAway;\nfloat grid(vec2 p) { p = floor(mod(p, 4.)); vec2 a = mod(p, 2.), b = floor(p * .5); return (mod(2. * a.x + 3. * a.y, 4.) * 4. + mod(2. * b.x + 3. * b.y, 4.) + .5) / 16.; }')
      .replace('void main() {', `void main() {\nif ((vAway - ${GONE}) / ${(WHOLE - GONE).toFixed(2)} < grid(gl_FragCoord.xy)) discard;`);
  };
  material.customProgramCacheKey = () => 'coast thin';
  return material;
}
/** The outlines of what is built from them go at the same distance. */
export function thinned(group) { group.name = 'thin'; group.traverse(m => { if (m.material?.fragmentShader?.includes('away < .6')) m.material.fragmentShader = m.material.fragmentShader.replace('away < .6', `away < ${((GONE + WHOLE) / 2).toFixed(2)}`); }); return group; }

export function createLook(rest) { return steps(palette(), rest); }
function* palette() {
  const s = yield* painted(PICTURES); yield;
  const rep = c => lean(texture(c)), sheetMat = lean(s.map), plain = lean();
  sheetMat.name = 'coast sheet'; plain.name = 'coast plain';
  return { at: s.at, mat: { sheet: sheetMat, plain, thin: thin(lean()), thinSheet: thin(lean(s.map)), cobble: rep(stones(C.cobble, 8, 6.4, 6)), plaster: rep(plaster()), flag: rep(stones(C.flag, 64 / 6, 8, 5)), thinFlag: thin(rep(stones(C.flag, 64 / 6, 8, 5))), sand: rep(sandy()), field: rep(wheat()) } };
}

/* ---------- Shadows ---------- */
const TAU = Math.PI * 2, PX = 3;   /* pixels for a metre: large soft squares */
/** casts: [{ box: [x0, x1, z0, z1], h } | { round: [x, z, r], h } | { clear: [x, z, r] }], on ground of one height. A thing of height h throws its
    shadow `long` × h to the east. clear: no shadow falls there (an automaton is read there). area: [x0, x1, z0, z1]. → { mesh, at(x, z) → 1 sun … .6 shade } */
export function createShade(casts, { area, y = 1, long = 1.5, most = 12, cell = 6 }) {
  const [x0, x1, z0, z1] = area, w = Math.ceil((x1 - x0) * PX), h = Math.ceil((z1 - z0) * PX), c = sheet(w, h), g = c.getContext('2d', { willReadFrequently: true });
  const X = x => (x - x0) * PX, Z = z => (z - z0) * PX;
  g.fillStyle = '#000';
  for (const s of casts) {
    const l = Math.min(s.most ?? most, s.h * long);
    if (s.box) { const [a, b, e, f] = s.box; g.fillRect(Math.round(X(a)), Math.round(Z(e)), Math.max(1, Math.round((b - a + l) * PX)), Math.max(1, Math.round((f - e) * PX))); }
    if (s.round) { const [x, z, r] = s.round; g.beginPath(); g.ellipse(X(x + l * .55), Z(z), (r + l * .5) * PX, r * PX, 0, 0, TAU); g.fill(); }
  }
  g.globalCompositeOperation = 'destination-out';
  for (const s of casts) if (s.clear) { const [x, z, r] = s.clear; g.beginPath(); g.arc(X(x), Z(z), r * PX, 0, TAU); g.fill(); }
  const data = g.getImageData(0, 0, w, h).data, dark = (i, j) => i >= 0 && j >= 0 && i < w && j < h && data[(j * w + i) * 4 + 3] > 127;
  /* Hard squares: what the brush left half dark is made dark or clear. One byte for each, and not four: it says only whether there is shade. */
  const bits = new Uint8Array(w * h); for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) bits[(h - 1 - b) * w + a] = data[(b * w + a) * 4 + 3] > 127 ? 255 : 0;
  const map = new THREE.DataTexture(bits, w, h, THREE.RedFormat); map.name = 'coast shade'; map.magFilter = map.minFilter = THREE.NearestFilter; map.needsUpdate = true;
  /* Only the squares of ground that have a shadow in them are drawn. */
  const pos = [], uv = [], n = cell * PX;
  for (let j = 0; j < h; j += n) for (let i = 0; i < w; i += n) {
    let any = false; for (let b = j; b < Math.min(h, j + n) && !any; b++) for (let a = i; a < Math.min(w, i + n); a++) if (dark(a, b)) { any = true; break; }
    if (!any) continue;
    const i1 = Math.min(w, i + n), j1 = Math.min(h, j + n);
    for (const [a, b] of [[i, j1], [i1, j1], [i1, j], [i, j1], [i1, j], [i, j]]) { pos.push(x0 + a / PX, y + .012, z0 + b / PX); uv.push(a / w, 1 - b / h); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ alphaMap: map, color: '#3d2aa8', transparent: true, opacity: .36, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  mesh.material.onBeforeCompile = q => { q.fragmentShader = 'uniform vec3 diffuse; uniform float opacity; uniform sampler2D alphaMap; varying vec2 vAlphaMapUv; void main() { gl_FragColor = vec4(diffuse, opacity * texture2D(alphaMap, vAlphaMapUv).r); }'; };
  mesh.name = 'coast shade'; mesh.matrixAutoUpdate = false; mesh.renderOrder = 1;
  return { mesh, at: (x, z) => dark(Math.floor(X(x)), Math.floor(Z(z))) ? .62 : 1 };
}
export { tones };

/* The same boats and their gear on the other side of the bay (plain/shore.js). */
export const { hull } = PICTURES;
