/* How the coast looks (docs/places/coast.md, 3): coral. Sky, haze and distance are one hue, the sea is darker, and on it stand white houses that
   the light turns pink, blue doors, bronze machines, red books. Here are the colours, the light that is baked into everything still, the
   pictures that things wear, the painted ring of what is too far to walk to, the sea and the shadows. room.js and props.js build with it.

     C                 the colours            bake(normal, position)   the light of a sun that stands low in the west, for batch()
     createLook() → { mat: { sheet, plain, cobble, flag, sand, field, plaster }, at: { name: [u0, v0, u1, v1] } }   at: where a picture is on the sheet
     createSky()       the ring. It goes with the camera, so what is on it is endlessly far: the sun and the tower are due west from everywhere
     createSea()  → { mesh, road, foam(x0, x1, z), tick(time) }   the water of the bay, and the road of gold under the sun. Beyond what is drawn, the ring has the sea
     createShade(casts, { area }) → { mesh, at(x, z) }  every shadow of the place as one picture on the ground, and how light it is at a point
     BEARING           where things are on the ring, degrees clockwise from the north */
import * as THREE from 'three';
import { flat } from '../../../engine/batch.js';
import { dice, fill, sheet, texture } from '../../../engine/paint.js';
import { pack, paint, tones } from '../../../world/kit.js';

export const C = {
  sky: '#e9785f', haze: '#f6a27c', sea: '#98465f', seaLight: '#c66a74', gold: '#ffd772', sun: '#fff3c8',
  white: '#fff3e8', blue: '#2f5fa8', bronze: '#e0a82e', red: '#c8322a', ink: '#2a1420',
  cobble: '#e4b89c', flag: '#dcbba9', stone: '#c9a092', sand: '#f3d29c', wood: '#a8683f', rope: '#d9b98a', field: '#f2c14e',
  olive: '#7f9668', plane: '#6b9354', tamarisk: '#b3a674', bark: '#7d5a52', far: '#b25d7c', tower: '#5a2f55', glass: '#3b3a5c', glow: '#ffe9a0'
};
export const BEARING = { tower: 270, sun: 270, plateau: 300, mountain: 330, plain: 8 };

/* ---------- Light ---------- */
const LIT = [1, .95, .88], SHADE = [.8, .6, .72];
/** The sun is low in the west: what faces it is white, roofs and ground nearly so, north and south walls are rose, east walls are in shade. */
export function bake([nx, ny], [, y]) {
  const k = Math.max(0, Math.min(1, .34 - nx * (nx < 0 ? .66 : .34) + .5 * Math.max(0, ny))) ** .8, low = .9 + .1 * Math.min(1, Math.max(0, y - .2) / 1.6);
  return LIT.map((v, i) => (SHADE[i] + (v - SHADE[i]) * k) * low);
}

/* ---------- Pictures ---------- */
const rnd = dice(41);
const speck = (g, w, h, colours, n) => { for (let i = 0; i < n; i++) { g.fillStyle = colours[Math.floor(rnd() * colours.length)]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1 + (rnd() < .3), 1); } };

/** Stones set in rows: a lane, a quay. */
function stones(colour, sx, sy, grain = 9) {
  const T = tones(colour, .72, .9, 1, 1.1);
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[0]; g.fillRect(0, 0, w, h);
    for (let y = 0, r = 0; y < h; y += sy, r++) for (let x = r % 2 ? -sx / 2 : 0; x < w; x += sx) {
      g.fillStyle = T[1 + Math.floor(rnd() * 2.6)];
      g.beginPath(); g.roundRect(x + 1, y + 1, sx - 1.4, sy - 1.4, Math.min(sx, sy) * .28); g.fill();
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
  /* The way out of Κ25: glass with the light of the room behind it. */
  exit: () => paint(40, 56, ['#fff6c8', '#ffe28a', '#f6c25a', C.ink, '#7a6a72', '#4c9a5a', '#ffffff'], (g, w, h) => {
    g.fillStyle = '#7a6a72'; g.fillRect(0, 0, w, h); g.fillStyle = C.ink; g.fillRect(3, 9, w - 6, h - 9); fill(g, w, h, '#fff6c8', '#ffe28a', '#f6c25a'); g.fillRect(4, 10, w - 8, h - 11);
    g.fillStyle = C.ink; g.fillRect(19, 10, 1, h - 11); g.fillRect(4, 30, w - 8, 1); g.fillStyle = '#4c9a5a'; g.fillRect(8, 1, 24, 7); g.fillStyle = '#ffffff'; g.fillRect(11, 3, 9, 1); g.fillRect(11, 5, 13, 1); g.fillRect(24, 2, 3, 4);
  }, { grain: 5 }),
  /* The wall of the department over the balcony: cream, with its rows of windows. */
  campus: () => paint(64, 64, ['#e7d0a9', '#d8bb92', '#c4a27c', '#2c4a58', '#6c98a0', '#fff1a8'], (g, w, h) => {
    g.fillStyle = '#e7d0a9'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8bb92'; g.fillRect(0, 28, w, 4); g.fillRect(0, 60, w, 4);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { g.fillStyle = '#c4a27c'; g.fillRect(3 + i * 16, 6 + j * 32, 11, 16); g.fillStyle = (i + j * 3) % 5 === 1 ? '#fff1a8' : '#2c4a58'; g.fillRect(4 + i * 16, 7 + j * 32, 9, 14); g.fillStyle = '#6c98a0'; g.fillRect(4 + i * 16, 7 + j * 32, 9, 2); }
  }, { grain: 6 }),
  brass: () => paint(32, 32, BRASS, (g, w, h) => { fill(g, w, h, BRASS[3], BRASS[2], BRASS[2], BRASS[1]); g.fillStyle = BRASS[1]; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1); g.fillStyle = BRASS[0]; for (const [x, y] of [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]]) g.fillRect(x, y, 2, 2); }, { grain: 7 }),
  wood: () => paint(32, 32, WOOD, (g, w, h) => { g.fillStyle = WOOD[2]; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = WOOD[1]; g.fillRect(x, 0, 1, h); g.fillStyle = WOOD[x % 16 ? 3 : 2]; g.fillRect(x + 1, 0, 2, h); } speck(g, w, h, [WOOD[1], WOOD[0]], 22); }, { grain: 8 }),
  wallStone: () => stones(C.stone, 16, 8),
  hull: () => paint(32, 16, [...WHITE, ...BLUE, RED[1]], (g, w, h) => { g.fillStyle = WHITE[3]; g.fillRect(0, 0, w, h); g.fillStyle = BLUE[2]; g.fillRect(0, 2, w, 3); g.fillStyle = BLUE[1]; g.fillRect(0, 5, w, 1); g.fillStyle = RED[1]; g.fillRect(0, h - 3, w, 3); g.fillStyle = WHITE[1]; g.fillRect(0, h - 4, w, 1); }, { grain: 4 }),
  /* The lighthouse, once round: white with one blue band, small windows one over the other, and its door at the foot, in the middle. */
  tower: () => paint(64, 128, [...WHITE, ...BLUE, C.ink, C.glass, C.bronze], (g, w, h) => {
    fill(g, w, h, WHITE[3], WHITE[3], WHITE[2]); g.fillStyle = BLUE[2]; g.fillRect(0, 44, w, 20); g.fillStyle = BLUE[1]; g.fillRect(0, 62, w, 2); g.fillStyle = BLUE[3]; g.fillRect(0, 44, w, 1);
    for (const y of [20, 74]) { g.fillStyle = C.ink; g.fillRect(29, y, 6, 9); g.fillStyle = C.glass; g.fillRect(30, y + 1, 4, 7); }
    g.fillStyle = C.ink; g.fillRect(27, 105, 10, 23); g.fillStyle = BLUE[2]; g.fillRect(28, 106, 8, 22); g.fillStyle = BLUE[1]; g.fillRect(28, 106, 8, 1); g.fillStyle = C.bronze; g.fillRect(33, 117, 2, 2);
    g.fillStyle = WHITE[1]; for (let y = 10; y < h; y += 17) for (let x = (y * 7) % 13; x < w; x += 13) g.fillRect(x, y, 4, 1);
  }, { grain: 5 }),
  /* A lantern room: panes between bronze bars. Dark: nobody is at home. */
  pane: () => paint(32, 32, [C.glass, '#55507a', C.ink, ...BRASS], (g, w, h) => { fill(g, w, h, '#55507a', C.glass); g.fillStyle = BRASS[1]; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h); }, { grain: 4 }),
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
  material.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAway;').replace('#include <project_vertex>', '#include <project_vertex>\nvAway = -mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAway;\nfloat grid(vec2 p) { p = floor(mod(p, 4.)); vec2 a = mod(p, 2.), b = floor(p * .5); return (mod(2. * a.x + 3. * a.y, 4.) * 4. + mod(2. * b.x + 3. * b.y, 4.) + .5) / 16.; }')
      .replace('void main() {', `void main() {\nif ((vAway - ${GONE}) / ${(WHOLE - GONE).toFixed(2)} < grid(gl_FragCoord.xy)) discard;`);
  };
  material.customProgramCacheKey = () => 'coast thin';
  return material;
}
/** The outlines of what is built from them go at the same distance. */
export function thinned(group) { group.name = 'thin'; group.traverse(m => { if (m.material?.fragmentShader?.includes('away < .6')) m.material.fragmentShader = m.material.fragmentShader.replace('away < .6', `away < ${((GONE + WHOLE) / 2).toFixed(2)}`); }); return group; }

export function createLook() {
  const s = pack(Object.fromEntries(Object.entries(PICTURES).map(([k, f]) => [k, f()])), 256);
  const rep = c => flat(texture(c)), sheetMat = flat(s.map), plain = flat();
  sheetMat.name = 'coast sheet'; plain.name = 'coast plain';
  return { at: s.at, mat: { sheet: sheetMat, plain, thin: thin(flat()), thinSheet: thin(flat(s.map)), cobble: rep(stones(C.cobble, 11, 8)), plaster: rep(plaster()), flag: rep(stones(C.flag, 22, 16, 6)), sand: rep(sandy()), field: rep(wheat()) } };
}

/* ---------- The ring ---------- */
const TAU = Math.PI * 2, W = 1536, H = 192, HORIZON = 148, R = 100, PIXEL = TAU * R / W;
const SKY = [C.sky, '#ec8163', '#ef8b69', '#f29470', '#f49b76', C.haze], SUN = ['#f9b37c', '#fcc47f', '#ffd88a', '#ffe9a8', C.sun];

/** Smooth line through [bearing, degrees up] points, zero outside them. */
const profile = pts => b => {
  if (b <= pts[0][0] || b >= pts.at(-1)[0]) return 0;
  let i = 1; while (pts[i][0] < b) i++;
  const [b0, e0] = pts[i - 1], [b1, e1] = pts[i], t = (b - b0) / (b1 - b0);
  return e0 + (e1 - e0) * t * t * (3 - 2 * t);
};

function panorama() {
  const r = dice(23), col = b => Math.round((b % 360 + 360) % 360 / 360 * W), up = deg => Math.tan(deg * Math.PI / 180) * R / PIXEL;
  const wave = (x, ...f) => f.reduce((s, [n, a, p]) => s + Math.sin(x / W * TAU * n + p) * a, 0);
  const picture = sheet(W, H), g = picture.getContext('2d', { willReadFrequently: true });
  const column = (x, deg, colour, from = 0) => { if (deg > from) { g.fillStyle = colour; const top = Math.round(HORIZON - up(deg)), low = Math.round(HORIZON - up(from)); g.fillRect(((x % W) + W) % W, top, 1, low - top); } };
  g.fillStyle = C.sky; g.fillRect(0, 0, W, H);
  /* The sky pales towards the horizon in steps, and more so in the west. */
  for (let x = 0; x < W; x++) {
    const west = Math.max(0, Math.cos((x / W * 360 - 270) * Math.PI / 180)) ** 2, k = 1 + .7 * west;
    [24, 18, 12.5, 8, 4].forEach((deg, i) => {
      const y = Math.round(HORIZON - up(deg * k) + wave(x, [3, 1.5, i], [11, .8, i * 2]));
      g.fillStyle = SKY[i + 1]; g.fillRect(x, y, 1, HORIZON - y);
      if (x + i & 1) g.fillRect(x, y - 2, 1, 1); else { g.fillRect(x, y - 1, 1, 1); g.fillRect(x, y - 4, 1, 1); }
    });
  }
  /* The sun: half the sky in the west glows round it. It stands still, low, and very large. */
  const sx = col(BEARING.sun), sy = HORIZON - up(5.4);
  [[58, SUN[0]], [44, SUN[1]], [33, SUN[2]]].forEach(([rad, c], i) => { g.fillStyle = c; for (let a = -rad; a <= rad; a++) { const hh = Math.sqrt(rad * rad - a * a) * (.62 - i * .04), fr = (a * 7 + i * 3 & 3) - 1; g.fillRect(sx + a, Math.round(sy - hh + fr), 1, Math.round(hh * 2 - fr * 2)); } });
  g.fillStyle = SUN[3]; g.beginPath(); g.arc(sx, sy, 25, 0, TAU); g.fill(); g.fillStyle = SUN[4]; g.beginPath(); g.arc(sx, sy, 21, 0, TAU); g.fill();
  /* Long flat clouds, lit from below. Two of them cross the sun. */
  for (let i = 0; i < 17; i++) {
    const x = i * W / 17 + r() * 60, y = HORIZON - up(9 + r() * 15), n = 5 + Math.floor(r() * 7), near = Math.abs(((x - sx + W * 1.5) % W) - W / 2) < 170;
    g.save(); g.beginPath(); g.rect(0, 0, W, y + 2); g.clip();
    for (const dx of [0, -W]) for (let k = 0; k < n; k++) {
      const cx = x + (k - n / 2) * 11 + r() * 6 + dx, cy = y - r() * 2, rx = 9 + r() * 12, ry = 2.5 + r() * 3.5;
      g.fillStyle = near ? '#f6a07a' : '#f39a78'; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill();
      g.fillStyle = near ? SUN[2] : '#fbbd92'; g.beginPath(); g.ellipse(cx, cy + ry * .45, rx * .8, ry * .3, 0, 0, TAU); g.fill();
    }
    g.restore();
  }
  for (const [dx, dy, wd] of [[-30, -6, 46], [12, 9, 38], [-8, 17, 30]]) { g.fillStyle = SUN[1]; g.fillRect(sx + dx, Math.round(sy + dy), wd, 2); g.fillStyle = '#f6a07a'; g.fillRect(sx + dx + 3, Math.round(sy + dy) - 1, wd - 8, 1); }

  /* North: the Κάμπος, low and golden. Then the purple Mountain with the towers of its lifts, the flat Plateau, and in the west the Tower. */
  const FIELD = ['#f6c968', '#eeb55c', '#e3a157'], MOUNT = ['#a2598d', '#8a4a82', '#c27a98'], MESA = ['#d28a86', '#bd7480'];
  const plain = profile([[-50, 0], [-36, 1.6], [-18, 2.6], [6, 3.2], [30, 2.4], [48, 1.2], [60, 0]]), mount = profile([[306, 0], [314, 5.5], [322, 9.5], [329, 13.2], [334, 11.6], [340, 12.4], [347, 8.2], [354, 4], [361, 0]]);
  const mesa = profile([[283, 0], [287, 4.6], [290, 5.6], [308, 5.9], [311, 5], [315, 0]]);
  for (let x = 0; x < W; x++) { const b = x / W * 360, p = plain(b > 180 ? b - 360 : b) + wave(x, [37, .3, 1], [83, .15, 0]); column(x, p, FIELD[1]); column(x, p * .55, FIELD[0]); if (p > .8 && x % 7 < 2) column(x, p * .55, FIELD[2], p * .5); }
  for (let x = 0; x < W; x++) { const b = x / W * 360, m = mesa(b) + (mesa(b) > 4 ? wave(x, [150, .12, 0]) : 0); column(x, m, MESA[0]); column(x, m * .45, MESA[1]); if (m > 4 && x % 5 === 0) column(x, m - .5, MESA[1], m * .5); }
  for (let x = 0; x < W; x++) { const b = x / W * 360, m = mount(b) + (mount(b) > 0 ? wave(x, [61, .5, 2], [140, .25, 1]) : 0); column(x, m, MOUNT[0]); column(x, m * .5 + wave(x, [47, .7, 0]), MOUNT[1]); if (m > 3 && (x * 13 & 15) < 3) column(x, m - .4, MOUNT[2], m * .72); }
  /* The lifts: thin towers up the slope, each with its car stuck halfway. */
  for (const [b, e, tall] of [[318, 7.2, 13], [325, 11, 16], [331.5, 12.2, 19], [338, 11.6, 15], [345, 8.6, 12]]) { const x = col(b), y = Math.round(HORIZON - up(e)); g.fillStyle = MOUNT[1]; g.fillRect(x, y - tall, 2, tall + 2); g.fillRect(x - 1, y - tall, 4, 1); g.fillStyle = C.gold; g.fillRect(x - 1, y - Math.round(tall * .55), 4, 3); }
  /* The Tower of the Know-all: far, huge, dark against the sun, with its two lamps out. */
  const tx = col(BEARING.tower), T = C.tower, half = e => e < 2.2 ? 9 : e < 3 ? 6 : e < 11.5 ? 4 : 3;
  for (let a = -9; a <= 9; a++) { let top = 0; for (let e = 16.5; e > 0; e -= .1) if (Math.abs(a) <= half(e)) { top = e; break; } column(tx + a, top, T); }
  const ty = Math.round(HORIZON - up(16.5));
  /* A beam across its top, a lamp at each end (ΝΑΙ and ΟΧΙ: both out), and a mast between them. */
  g.fillStyle = T; g.fillRect(tx - 17, ty + 3, 35, 3); g.fillRect(tx - 5, ty - 3, 11, 6); g.fillRect(tx, ty - 12, 1, 10);
  for (const s of [-1, 1]) { g.fillStyle = T; g.fillRect(tx + s * 15 - 4, ty - 8, 9, 12); g.fillStyle = '#9a6a86'; g.fillRect(tx + s * 15 - 2, ty - 6, 5, 7); g.fillStyle = '#7d4d72'; g.fillRect(tx + s * 15 - 2, ty - 2, 5, 3); }
  g.fillStyle = '#7b4270'; for (let e = 3.6; e < 15; e += 2.6) { const y = Math.round(HORIZON - up(e)); g.fillRect(tx - 1, y, 2, 2); }
  /* East and south-east: the hill of the town, white houses one over the other. */
  const hill = profile([[36, 0], [52, 5], [70, 9], [90, 11.4], [112, 9.6], [130, 6], [146, 2.6], [158, 0]]);
  for (let x = 0; x < W; x++) { const b = x / W * 360, e = hill(b) + (hill(b) > 0 ? wave(x, [53, .5, 1], [120, .2, 0]) : 0); column(x, e, '#d98a7c'); column(x, e * .5, '#cf7d78'); }
  for (let b = 40; b < 154; b += .9 + r() * 1.5) { const e = hill(b) * (.25 + r() * .62), x = col(b), wd = 3 + Math.floor(r() * 5), tall = 3 + Math.floor(r() * 4), y = Math.round(HORIZON - up(e)); if (e < .8) continue; g.fillStyle = '#ffe3d6'; g.fillRect(x, y - tall, wd, tall); g.fillStyle = '#e5a9a6'; g.fillRect(x + wd - 1, y - tall, 2, tall); if (r() < .5) { g.fillStyle = C.blue; g.fillRect(x + 1, y - tall + 1, 1, 2); } }
  /* South: two islands on the water, hardly there. */
  for (const [b0, wd, e] of [[186, 13, 1.7], [212, 8, 1.1]]) for (let x = col(b0); x < col(b0 + wd); x++) { const t = (x - col(b0)) / (col(b0 + wd) - col(b0)); column(x, e * Math.sin(t * Math.PI) ** .7 + wave(x, [90, .1, 0]), '#e98d74'); }
  /* Below the horizon: the sea as far as it goes, dark under a pale line of haze, with the gold of the sun on it. In the north the plain, in the east the hill. */
  for (let x = 0; x < W; x++) {
    const b = x / W * 360, land = b > 316 || b < 58 ? FIELD[0] : b < 150 ? '#d9a48f' : null;
    g.fillStyle = land ?? C.sea; g.fillRect(x, HORIZON, 1, H - HORIZON);
    /* The shore of the plain comes nearer from the west on: a slant, not a cut. */
    if (b > 316 && b < 336) { const dry = Math.floor((b - 316) / 5) + (x >> 2 & 1); g.fillStyle = C.sea; g.fillRect(x, HORIZON + dry, 1, H - HORIZON); }
    if (!land) { g.fillStyle = '#c9707a'; g.fillRect(x, HORIZON, 1, 1); if (x & 1) g.fillRect(x, HORIZON + 1, 1, 1); }
  }
  for (let y = HORIZON; y < H; y++) for (let n = 0; n < 3; n++) { const wd = 3 + Math.floor(r() * (5 + (y - HORIZON) * .5)), x = sx + Math.round((r() + r() - 1) * (5 + (y - HORIZON) * .9)); g.fillStyle = r() < .4 ? C.sun : C.gold; if (r() < .75) g.fillRect(x - (wd >> 1), y, wd, 1); }
  return picture;
}

export function createSky() {
  const map = new THREE.CanvasTexture(panorama());
  map.name = 'coast sky'; map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.wrapS = THREE.RepeatWrapping;
  const pos = [], uv = [], N = 48, top = HORIZON * PIXEL, low = -(H - HORIZON) * PIXEL;
  const corner = (i, y, t) => { const a = i / N * TAU; pos.push(Math.sin(a) * R, y, -Math.cos(a) * R); uv.push(i / N, t); };
  for (let i = 0; i < N; i++) { corner(i, low, 0); corner(i + 1, low, 0); corner(i + 1, top, 1); corner(i, low, 0); corner(i + 1, top, 1); corner(i, top, 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, fog: false, side: THREE.DoubleSide, depthWrite: false, depthTest: false }));
  sky.name = 'coast sky'; sky.frustumCulled = false; sky.matrixAutoUpdate = false; sky.renderOrder = -10;
  /* It is drawn first and behind everything, and it stands round whoever looks: its horizon is always at the height of the eye. */
  sky.onBeforeRender = (_, __, camera) => { sky.matrixWorld.makeTranslation(camera.position.x, camera.position.y, camera.position.z); };
  return sky;
}
/** A point far away in that direction, as seen from `from`: for a camera to look at. */
export const afar = (from, bearing, up = 4, dist = 140) => { const a = bearing * Math.PI / 180; return { x: from.x + Math.sin(a) * dist, y: (from.y ?? 0) + Math.tan(up * Math.PI / 180) * dist, z: from.z - Math.cos(a) * dist }; };

/* ---------- The sea ---------- */
export function createSea() {
  const S = tones(C.sea, .88, 1, 1.12), water = texture(paint(64, 64, [...S, C.seaLight], (g, w, h) => {
    g.fillStyle = S[1]; g.fillRect(0, 0, w, h); const q = dice(5);
    for (let i = 0; i < 26; i++) { g.fillStyle = [S[0], S[2], S[2], C.seaLight][Math.floor(q() * 4)]; g.fillRect(Math.floor(q() * w), Math.floor(q() * h / 2) * 2, 4 + Math.floor(q() * 9), 1); }
  }, { grain: 5 }));
  water.repeat.set(60, 60);
  /* No haze on it: the far water is on the ring (createSky), in the colour this picture has from far away. */
  const material = new THREE.MeshBasicMaterial({ map: water, fog: false });
  material.name = 'coast sea';
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(720, 720).rotateX(-Math.PI / 2), material);
  mesh.name = 'coast sea'; mesh.matrixAutoUpdate = false; mesh.renderOrder = -5; mesh.frustumCulled = false;

  /* The road of gold: short strokes of light, thick under the sun and few at the sides. It lies between whoever looks and the sun. */
  const strokes = sheet(32, 64), g = strokes.getContext('2d'), q = dice(9);
  for (let y = 0; y < 64; y++) for (let n = 0; n < 3; n++) { const x = 16 + (q() + q() + q() - 1.5) * 15, wd = 2 + q() * 5; g.fillStyle = q() < .35 ? C.sun : C.gold; if (q() < .62) g.fillRect(Math.round(x - wd / 2), y, Math.round(wd), 1); }
  const gold = texture(strokes, { mips: false });
  gold.repeat.set(1, 20);
  const strip = new THREE.PlaneGeometry(17, 250).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(-118, .03, 0);
  const road = new THREE.Mesh(strip, new THREE.MeshBasicMaterial({ map: gold, transparent: true, depthWrite: false, fog: false }));
  road.name = 'coast gold'; road.matrixAutoUpdate = false; road.renderOrder = -4; road.frustumCulled = false;
  road.onBeforeRender = (_, __, camera) => { road.matrixWorld.makeTranslation(0, 0, camera.position.z * .85); };
  /** White water where the sea runs up the sand: a strip along x. */
  const foam = (x0, x1, z, wide = 1.8) => {
    const g = new THREE.PlaneGeometry(x1 - x0, wide).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, .03, z), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 9, uv.getY(i) * wide / 250);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: gold, color: '#ffe6dc', transparent: true, depthWrite: false, fog: false }));
    m.name = 'coast foam'; m.matrixAutoUpdate = false; m.renderOrder = -3;
    return m;
  };
  let beat = -1;
  return {
    mesh, road, foam,
    /** Water moves like everything here: a few times a second, in steps. */
    tick(time) { const b = Math.floor(time * 3); if (b === beat) return; beat = b; water.offset.set((b % 16) / 128, ((b * 3) % 32) / 256); gold.offset.y = -(b % 64) / 64; }
  };
}

/* ---------- Shadows ---------- */
const PX = 3;   /* pixels for a metre: large soft squares */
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
  /* Hard squares: what the brush left half dark is made dark or clear. */
  const img = g.getImageData(0, 0, w, h); for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] > 127 ? 255 : 0; g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(c); map.name = 'coast shade'; map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false;
  /* Only the squares of ground that have a shadow in them are drawn. */
  const pos = [], uv = [], n = cell * PX;
  for (let j = 0; j < h; j += n) for (let i = 0; i < w; i += n) {
    let any = false; for (let b = j; b < Math.min(h, j + n) && !any; b++) for (let a = i; a < Math.min(w, i + n); a++) if (dark(a, b)) { any = true; break; }
    if (!any) continue;
    const i1 = Math.min(w, i + n), j1 = Math.min(h, j + n);
    for (const [a, b] of [[i, j1], [i1, j1], [i1, j], [i, j1], [i1, j], [i, j]]) { pos.push(x0 + a / PX, y + .012, z0 + b / PX); uv.push(a / w, 1 - b / h); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, color: '#4a1f4e', transparent: true, opacity: .26, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  mesh.name = 'coast shade'; mesh.matrixAutoUpdate = false; mesh.renderOrder = 1;
  return { mesh, at: (x, z) => dark(Math.floor(X(x)), Math.floor(Z(z))) ? .62 : 1 };
}
export { tones };
