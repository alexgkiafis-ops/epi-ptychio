/* How the Κάμπος looks (docs/places/plain.md, 3): gold. Wheat to the horizon under a sky that goes from pale gold low down to orange, a sun
   that stands low in the west right over the railway, long shadows to the east. On it: the red tiles of the station, the dark green train,
   the white silo, brass, red books. Colours, the baked light, the pictures things wear, and the wheat that moves.

     C                 the colours            bake(normal, position)   the light of the low sun in the west, for batch()
     createLook() → { mat: { sheet, plain, field, stalk, tile, track, earth, gravel, pave, water }, at: { name: [u0, v0, u1, v1] } }
     createWheat(rows) → { mesh, tick(time) }   ears that sway at the edge of every field. rows: [[x0, z0, x1, z1, tall, y]…]
   The sky, the sun and whatever is far away are not here: land/country.js has them for every region. */
import * as THREE from 'three';
import { flat } from '../../../engine/batch.js';
import { dice, fill, texture } from '../../../engine/paint.js';
import { shape } from '../../../engine/shapes.js';
import { pack, paint, tones } from '../../../world/kit.js';

export const C = {
  sky: '#e79a5a', haze: '#f3c27a', sun: '#fff3c8', gold: '#ffd772', wheat: '#e2b13c', ear: '#f4cf5a', stalk: '#c9922e', earth: '#cf9a62', gravel: '#b9a08c',
  pave: '#dcc6a8', cream: '#f8e6c4', tile: '#c8442e', green: '#2e5b46', wood: '#a8683f', plank: '#c08a55', iron: '#4a3f4c', white: '#fff6e6', brass: '#e0a82e',
  red: '#c8322a', ink: '#2a1420', glass: '#3b3a5c', water: '#7a8a8e', sea: '#a55a66', far: '#d9a05e', mount: '#9a5a86', mesa: '#b97f7a', tower: '#5a2f55', slate: '#32554e', sack: '#d8c08c'
};

/* ---------- Light ---------- */
const LIT = [1, .96, .86], SHADE = [.74, .58, .6];
/** The sun is low in the west: what faces it is bright, roofs and ground nearly so, north and south walls are warm, east walls are in shade. */
export function bake([nx, ny], [, y]) {
  const k = Math.max(0, Math.min(1, .34 - nx * (nx < 0 ? .66 : .34) + .5 * Math.max(0, ny))) ** .8, low = .9 + .1 * Math.min(1, Math.max(0, y - 1.2) / 1.6);
  return LIT.map((v, i) => (SHADE[i] + (v - SHADE[i]) * k) * low);
}

/* ---------- Pictures ---------- */
const rnd = dice(57), TAU = Math.PI * 2;
const speck = (g, w, h, colours, n) => { for (let i = 0; i < n; i++) { g.fillStyle = colours[Math.floor(rnd() * colours.length)]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1 + (rnd() < .3), 1); } };
const CREAM = tones(C.cream, .68, .86, .95, 1), TILE = tones(C.tile, .6, .82, 1, 1.2), GREEN = tones(C.green, .6, .82, 1, 1.3), WOOD = tones(C.wood, .6, .8, 1, 1.18), WHITE = tones(C.white, .7, .86, .95, 1), BRASS = tones(C.brass, .5, .75, 1, 1.25), RED = tones(C.red, .62, 1, 1.2);

/** Ears seen from above: rows that run north, light and dark. */
function field() {
  const T = tones(C.wheat, .8, .92, 1, 1.12);
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = T[1]; g.fillRect(x, 0, 2, h); g.fillStyle = T[3]; g.fillRect(x + 4, 0, 1, h); } speck(g, w, h, [T[0], T[3], T[3], T[1]], 260); }, { grain: 8 });
}
/** The side of a field: stalks. */
function stalks() {
  const T = tones(C.stalk, .7, .88, 1, 1.15);
  return paint(64, 32, [...T, C.ear], (g, w, h) => { fill(g, w, h, C.ear, T[3], T[2], T[1], T[0]); for (let x = 0; x < w; x += 2) { g.fillStyle = T[Math.floor(rnd() * 4)]; g.fillRect(x, 6 + Math.floor(rnd() * 5), 1, h); } g.fillStyle = C.ear; for (let x = 1; x < w; x += 3) g.fillRect(x, Math.floor(rnd() * 5), 1, 4); }, { grain: 6 });
}
/** Ears on thin stalks with nothing between them: what sways. */
function ears() {
  const T = tones(C.wheat, .72, .9, 1, 1.14);
  return paint(64, 32, [...T, C.ear], (g, w, h) => { for (let x = 1; x < w; x += 3) { const top = Math.floor(rnd() * 9), lean = rnd() < .5 ? -1 : 1; g.fillStyle = T[1 + Math.floor(rnd() * 2)]; g.fillRect(x, top + 8, 1, h); g.fillStyle = rnd() < .4 ? C.ear : T[3]; g.fillRect(x, top, 2, 8); g.fillStyle = T[2]; g.fillRect(x + lean, top + 2, 1, 4); } }, { grain: 5, clear: true });
}
function earth() {
  const T = tones(C.earth, .84, .93, 1, 1.07);
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); speck(g, w, h, [T[1], T[1], T[3], T[0]], 200); for (const x of [18, 44]) { g.fillStyle = T[1]; for (let y = 0; y < h; y += 2) g.fillRect(x + Math.round(Math.sin(y / 9) * 1.5), y, 3, 2); } }, { grain: 6 });
}
function gravel(colour, n = 420) {
  const T = tones(colour, .74, .9, 1, 1.12);
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = T[Math.floor(rnd() * 4)]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 2, 2); } }, { grain: 7 });
}
function paving() {
  const T = tones(C.pave, .74, .9, 1, 1.08);
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[0]; g.fillRect(0, 0, w, h); for (let y = 0, r = 0; y < h; y += 16, r++) for (let x = r % 2 ? -16 : 0; x < w; x += 32) { g.fillStyle = T[1 + Math.floor(rnd() * 2.6)]; g.fillRect(x + 1, y + 1, 30, 14); } }, { grain: 6 });
}
function water() {
  const T = tones(C.water, .8, 1, 1.2);
  return paint(64, 64, [...T, C.haze], (g, w, h) => { g.fillStyle = T[1]; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { g.fillStyle = [T[0], T[2], T[2], C.haze][Math.floor(rnd() * 4)]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h / 2) * 2, 4 + Math.floor(rnd() * 9), 1); } }, { grain: 5 });
}

/** Sleepers under two rails, seen from above: along u. */
function track() {
  const T = tones(C.gravel, .7, .88, 1, 1.1), S = tones(C.wood, .5, .68);
  return paint(64, 64, [...T, ...S], (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = T[Math.floor(rnd() * 4)]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 2, 2); } for (let x = 4; x < w; x += 16) { g.fillStyle = S[1]; g.fillRect(x, 9, 7, h - 18); g.fillStyle = S[0]; g.fillRect(x + 6, 9, 1, h - 18); } }, { grain: 7 });
}
const PICTURES = {
  wall: () => paint(32, 32, CREAM, (g, w, h) => { fill(g, w, h, CREAM[3], CREAM[3], CREAM[2]); speck(g, w, h, [CREAM[2]], 26); g.fillStyle = CREAM[1]; g.fillRect(0, h - 5, w, 5); g.fillStyle = CREAM[0]; g.fillRect(0, h - 5, w, 1); }, { grain: 4 }),
  white: () => paint(32, 32, WHITE, (g, w, h) => { fill(g, w, h, WHITE[3], WHITE[3], WHITE[2]); for (let x = 0; x < w; x += 8) { g.fillStyle = WHITE[2]; g.fillRect(x, 0, 1, h); } g.fillStyle = WHITE[1]; g.fillRect(0, h - 2, w, 2); }, { grain: 4 }),
  /* Tiles in rows, the lower edge of each row dark. */
  roof: () => paint(32, 32, TILE, (g, w, h) => { g.fillStyle = TILE[2]; g.fillRect(0, 0, w, h); for (let y = 0, r = 0; y < h; y += 8, r++) { g.fillStyle = TILE[0]; g.fillRect(0, y + 7, w, 1); for (let x = r % 2 ? 0 : 4; x < w; x += 8) { g.fillStyle = TILE[1]; g.fillRect(x, y, 1, 7); g.fillStyle = TILE[3]; g.fillRect(x + 3, y + 1, 2, 2); } } }, { grain: 5 }),
  door: () => paint(24, 44, [...GREEN, ...CREAM, C.ink, C.brass], (g, w, h) => { g.fillStyle = CREAM[3]; g.fillRect(0, 0, w, h); g.fillStyle = C.ink; g.fillRect(2, 3, w - 4, h - 3); g.fillStyle = GREEN[2]; g.fillRect(3, 4, w - 6, h - 5); g.fillStyle = GREEN[1]; for (const [x, y] of [[5, 8], [14, 8], [5, 25], [14, 25]]) g.fillRect(x, y, 6, 13); g.fillStyle = C.brass; g.fillRect(13, 23, 2, 2); }, { grain: 5 }),
  window: () => paint(28, 28, [...GREEN, ...CREAM, C.ink, C.glass], (g, w, h) => { g.fillStyle = CREAM[3]; g.fillRect(0, 0, w, h); g.fillStyle = C.ink; g.fillRect(5, 3, 18, 19); g.fillStyle = C.glass; g.fillRect(6, 4, 16, 17); g.fillStyle = CREAM[3]; g.fillRect(13, 4, 2, 17); g.fillRect(6, 11, 16, 1); g.fillStyle = GREEN[2]; g.fillRect(4, 22, 20, 2); }, { grain: 5 }),
  /* The side of a coach: dark green, a row of windows, a cream line. */
  coach: () => paint(64, 32, [...GREEN, C.cream, C.ink, C.glass, '#6a688c', C.brass], (g, w, h) => { fill(g, w, h, GREEN[3], GREEN[2], GREEN[2], GREEN[1]); g.fillStyle = C.cream; g.fillRect(0, 18, w, 1); for (let x = 4; x < w - 8; x += 12) { g.fillStyle = C.ink; g.fillRect(x, 5, 9, 11); g.fillStyle = C.glass; g.fillRect(x + 1, 6, 7, 9); g.fillStyle = '#6a688c'; g.fillRect(x + 1, 6, 7, 2); } g.fillStyle = GREEN[0]; g.fillRect(0, h - 3, w, 3); }, { grain: 5 }),
  /* The side of a wagon for wheat: planks, iron bands. */
  wagon: () => paint(64, 32, [...WOOD, C.iron], (g, w, h) => { g.fillStyle = WOOD[2]; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = WOOD[1]; g.fillRect(0, y, w, 1); g.fillStyle = WOOD[3]; g.fillRect(0, y + 1, w, 1); } g.fillStyle = C.iron; for (const x of [2, 31, 60]) g.fillRect(x, 0, 2, h); g.fillRect(0, h - 3, w, 3); speck(g, w, h, [WOOD[0]], 30); }, { grain: 6 }),
  engine: () => paint(64, 32, [...GREEN, C.ink, C.brass, C.red], (g, w, h) => { fill(g, w, h, GREEN[3], GREEN[2], GREEN[1]); g.fillStyle = C.brass; g.fillRect(0, 8, w, 2); g.fillRect(0, 22, w, 1); g.fillStyle = GREEN[0]; for (let x = 6; x < w; x += 14) g.fillRect(x, 10, 1, 12); g.fillStyle = C.red; g.fillRect(0, h - 4, w, 4); }, { grain: 5 }),
  plank: () => paint(32, 32, WOOD, (g, w, h) => { g.fillStyle = WOOD[2]; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = WOOD[1]; g.fillRect(x, 0, 1, h); g.fillStyle = WOOD[x % 16 ? 3 : 2]; g.fillRect(x + 1, 0, 2, h); } speck(g, w, h, [WOOD[1], WOOD[0]], 22); }, { grain: 8 }),
  brass: () => paint(32, 32, BRASS, (g, w, h) => { fill(g, w, h, BRASS[3], BRASS[2], BRASS[2], BRASS[1]); g.fillStyle = BRASS[0]; for (const [x, y] of [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]]) g.fillRect(x, y, 2, 2); }, { grain: 7 }),
  /* The clock of the station, stopped at 7:12. */
  clock: () => paint(32, 32, [...WHITE, C.ink, C.brass, BRASS[1]], (g, w, h) => {
    g.fillStyle = CREAM[3]; g.fillRect(0, 0, w, h); g.fillStyle = C.ink; g.beginPath(); g.arc(16, 16, 15, 0, 7); g.fill(); g.fillStyle = WHITE[3]; g.beginPath(); g.arc(16, 16, 13.4, 0, 7); g.fill();
    g.fillStyle = C.ink; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.fillRect(Math.round(15.5 + Math.sin(a) * 11.4 - (i % 3 ? 0 : .5)), Math.round(15.5 - Math.cos(a) * 11.4 - (i % 3 ? 0 : .5)), i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
    g.strokeStyle = C.ink; g.lineCap = 'round'; const hand = (a, l, wd) => { g.lineWidth = wd; g.beginPath(); g.moveTo(16, 16); g.lineTo(16 + Math.sin(a) * l, 16 - Math.cos(a) * l); g.stroke(); };
    hand((7 + 12 / 60) / 12 * TAU, 6.2, 2.4); hand(12 / 60 * TAU, 10, 1.5);
  }, { grain: 3 }),
  book: () => paint(16, 22, [...RED, C.gold, C.ink], (g, w, h) => { g.fillStyle = RED[1]; g.fillRect(0, 0, w, h); g.fillStyle = RED[0]; g.fillRect(0, 0, 2, h); g.fillStyle = C.gold; g.beginPath(); g.arc(9, 9, 4.2, 0, 7); g.fill(); g.fillStyle = RED[1]; g.beginPath(); g.arc(9, 9, 2.6, 0, 7); g.fill(); g.fillStyle = C.gold; g.fillRect(5, 17, 8, 1); }, { grain: 3 }),
  sack: () => { const T = tones(C.sack, .7, .88, 1, 1.1); return paint(24, 24, T, (g, w, h) => { fill(g, w, h, T[3], T[2], T[1]); g.fillStyle = T[0]; for (let y = 3; y < h; y += 6) g.fillRect(0, y, w, 1); speck(g, w, h, [T[1], T[0]], 20); }, { grain: 5 }); },
  /* A sail of a mill: a ladder of laths. */
  sail: () => paint(16, 48, [...WOOD, C.cream], (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = WOOD[1]; g.fillRect(2, 0, 2, h); g.fillRect(w - 3, 4, 1, h - 4); for (let y = 5; y < h; y += 6) g.fillRect(2, y, w - 4, 2); g.fillStyle = C.cream; for (let y = 7; y < h - 4; y += 12) g.fillRect(4, y, w - 7, 4); }, { grain: 4, clear: true }),
  slate: () => { const T = tones(C.slate, .8, 1, 1.15); return paint(32, 16, [...T, ...WOOD], (g, w, h) => { g.fillStyle = WOOD[1]; g.fillRect(0, 0, w, h); g.fillStyle = T[1]; g.fillRect(1, 1, w - 2, h - 2); speck(g, w, h, [T[2], T[0]], 12); }, { grain: 4 }); },
  lampGlass: () => paint(16, 16, ['#8d7f96', '#a898ab', ...BRASS], (g, w, h) => { fill(g, w, h, '#a898ab', '#8d7f96'); g.fillStyle = BRASS[1]; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1); g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h); g.fillRect(7, 0, 2, h); }, { grain: 3 })
};

export function createLook() {
  const s = pack(Object.fromEntries(Object.entries(PICTURES).map(([k, f]) => [k, f()])), 256), rep = c => flat(texture(c));
  const sheetMat = flat(s.map, { alphaTest: .5 }), plain = flat();
  sheetMat.name = 'plain sheet'; plain.name = 'plain plain';
  return { at: s.at, mat: { sheet: sheetMat, plain, field: rep(field()), stalk: rep(stalks()), tile: rep(PICTURES.roof()), track: rep(track()), earth: rep(earth()), gravel: rep(gravel(C.gravel)), pave: rep(paving()), water: rep(water()) } };
}

/* ---------- Wheat that moves ---------- */
/** Along every edge of a field stand ears, in rows one behind the other. Wind goes over them in bands, a few times a second, in steps. */
export function createWheat(rows) {
  const map = texture(ears()), clock = { value: 0 }, q = dice(3);
  const s = shape(tri => {
    for (const [x0, z0, x1, z1, tall = 1, y = 1] of rows) {
      const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 7)), u = q() * 5;
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, p = [x0 + (x1 - x0) * a, z0 + (z1 - z0) * a], r = [x0 + (x1 - x0) * b, z0 + (z1 - z0) * b]; tri([p[0], y, p[1], u + a * l / 2.1, 0], [r[0], y, r[1], u + b * l / 2.1, 0], [r[0], y + tall, r[1], u + b * l / 2.1, 1]); tri([p[0], y, p[1], u + a * l / 2.1, 0], [r[0], y + tall, r[1], u + b * l / 2.1, 1], [p[0], y + tall, p[1], u + a * l / 2.1, 1]); }
    }
  }, { flat: true });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2));
  const material = new THREE.MeshBasicMaterial({ map, alphaTest: .5, side: THREE.DoubleSide, fog: false });
  material.onBeforeCompile = sh => {
    sh.uniforms.uWind = clock;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float gust = sin(uWind * .9 - (position.x + position.z * .6) * .07), sway = sin(uWind * 2.3 + position.x * .9 + position.z * 1.3) * .06 + max(0., gust) * .22;
      transformed.x += sway * uv.y; transformed.z += sway * .4 * uv.y; transformed.y -= max(0., gust) * .06 * uv.y;`);
  };
  material.customProgramCacheKey = () => 'plain wheat';
  const mesh = new THREE.Mesh(g, material);
  mesh.name = 'plain wheat'; mesh.matrixAutoUpdate = false; mesh.frustumCulled = false;
  return { mesh, tick(time) { clock.value = Math.floor(time * 8) / 8; } };
}

export { tones };
