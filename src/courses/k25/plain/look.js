/* How the Κάμπος looks (docs/places/plain.md, 3; docs/rules.md, «Πότε ένας τόπος μοιάζει φτηνός»): gold under a low sun in the west. What faces
   the sun is warm white, what faces east is a cool violet, and every tall thing throws a long shadow to the east. Against the gold stand the
   red of bricks and tiles, the blue of doors and shutters, the green of poplars and the white of the silo. Colours, the baked light, the pictures
   that things wear, the shadows on the ground, and the wheat that moves.

     C                 the colours            bake(normal, position)   the light of the low sun in the west, for batch()
     createLook() → { mat, at, on }
       mat   pictures that repeat, one material each:  field (beyond: the same behind the ditch) stalk dust road stubble grass gravel pave flag water track tile brick stone plaster plank leaves
             sheet: every single picture (at.name → its rectangle)   plain: colour only   none: nothing is drawn, only its outline (a hull)
             train: the pictures of the train on a sheet of their own (on.name), 24 dots a metre. on.white: what has only a colour, so that a wagon is one thing to draw
       wind(time)   moves the water of the canal, in steps
     createWheat(rows, { mat, grows, light, y, lid, on }) → { mesh, tufts, shade(picture, x0, z0), tick(dt, time, crowd, camera, reading) }   the wheat that moves: ears that sway at the edge of every field (rows:
               [[x0, z0, x1, z1, tall, y]…]), and round whoever walks in it real ears that give way to him (engine/tufts.js). It opens mat.field and mat.stalk round him, and its gusts
               are the bands of light on mat.field. crowd: who walks about, the one the lens follows first
     createShade(casts, { area, heightAt }) → { mesh, at(x, z) }   every shadow as one picture, laid on the ground and on the wheat
       casts   { box: [x0, x1, z0, z1], h, ridge?: 'x' | 'z', top? }   a house: h to the eaves, top to the ridge
               { round: [x, z, r], h }   a tower      { crown: [x, z, r], h, from }   a tree: its leaves begin at `from`
               { clear: [x0, x1, z0, z1] }   no shadow falls here: what is drawn on a floor stays clear
     createGlow(n) → { mesh, set(i, { x, y, z, r, least, colour, on }) }   the light round a lamp, r metres wide and never smaller than `least` of the height of the picture
     createSteam(n) → { mesh, set(i, x, y, z, size, old, light) }   round puffs like those over the chimneys far away (land/far/index.js): old 0 to 1, and at the end they go away dot by dot.
               size 0: there is none. Both are one thing to draw and no triangles
   The sky, the sun and whatever is far away are not here: land/country.js has them for every region. */
import { steps } from '../../../engine/steps.js';
import * as THREE from 'three';
import { lean } from '../../../engine/batch.js';
import { dice, fill, sheet, texture } from '../../../engine/paint.js';
import { GUSTS, WIND, createTufts } from '../../../engine/tufts.js';
import { shape } from '../../../engine/shapes.js';
import { painted, paint, tones } from '../../../world/kit.js';

export const C = {
  sky: '#e79a5a', haze: '#f3c27a', sun: '#fff3c8', gold: '#ffd772', wheat: '#e2b13c', ear: '#f4cf5a', stalk: '#c9922e', earth: '#cf9a62', gravel: '#b9a08c',
  pave: '#dcc6a8', cream: '#f8e6c4', tile: '#c8442e', green: '#2e5b46', wood: '#a8683f', plank: '#c08a55', iron: '#4a3f4c', white: '#fff6e6', brass: '#e0a82e',
  red: '#c8322a', ink: '#2a1420', glass: '#3b3a5c', water: '#5f8f9c', sea: '#a55a66', far: '#d9a05e', mount: '#9a5a86', mesa: '#b97f7a', tower: '#5a2f55', slate: '#32554e', sack: '#d8c08c',
  brick: '#c86f4c', mortar: '#e6cfae', stone: '#d9c7b2', plaster: '#f7ecd6', ochre: '#e8b566', blue: '#3f6ea5', shutter: '#4a78a8', leaf: '#7ea050', leafDark: '#557f48', poplar: '#86a552',
  grass: '#b3ac56', stubble: '#e9cd8a', dust: '#e3c19a', coal: '#3a3340', rust: '#a5563a', poppy: '#e0402c', hay: '#e8c45a', bark: '#7d5a52', weathered: '#9a8676', zinc: '#aab4b8'
};

/** The train: heavy, dark green, lined with cream, black below, red where it bumps. */
export const T = { green: '#2c5a48', cream: '#f1dfb6', black: '#2b2632', red: '#b9342a', brass: '#dfa93a', lit: '#ffdf8c', roof: '#8d8672' };

/* ---------- Light ---------- */
export const LIT = [1.04, .98, .84], GRAZED = [.93, .79, .68], SHADE = [.58, .56, .8];
/** The sun is low and due west. West walls are warm white, the ground and the roofs nearly so, north and south walls are grazed by it, and east
    walls have only the sky: a cool violet. Near the ground everything is a little darker, so that things stand on it. */
export function bake([nx, ny, nz = 0], [, y]) {
  const k = Math.max(0, Math.min(1, .08 + .92 * Math.max(0, -nx) + .34 * Math.abs(nz) - .08 * Math.max(0, nx) + .8 * Math.max(0, ny))), low = .88 + .12 * Math.min(1, Math.max(0, y - 1.1) / 1.8);
  const [a, b, t] = k < .5 ? [SHADE, GRAZED, k * 2] : [GRAZED, LIT, k * 2 - 1];
  return a.map((v, i) => (v + (b[i] - v) * t) * low);
}

/* ---------- Pictures ---------- */
const rnd = dice(57), TAU = Math.PI * 2, pick = list => list[Math.floor(rnd() * list.length)];
const speck = (g, w, h, colours, n) => { for (let i = 0; i < n; i++) { g.fillStyle = pick(colours); g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1 + (rnd() < .3), 1); } };
const CREAM = tones(C.cream, .68, .86, .95, 1), TILE = tones(C.tile, .6, .82, 1, 1.2), GREEN = tones(C.green, .6, .82, 1, 1.3), WOOD = tones(C.wood, .6, .8, 1, 1.18), WHITE = tones(C.white, .7, .86, .95, 1), BRASS = tones(C.brass, .5, .75, 1, 1.25), RED = tones(C.red, .62, 1, 1.2);
const BLUE = tones(C.blue, .6, .82, 1, 1.25), LEAF = tones(C.leaf, .62, .82, 1, 1.18), GREY = tones(C.weathered, .7, .86, 1, 1.15);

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
/** Ears as one sees them from near, each a thing of its own: kernels in two rows, one side in the light, awns, and a stalk. For the tufts round whoever walks in the wheat
    (createWheat). The rows at the edges, which nobody sees from so near, wear ears(). 2 cm a dot, and no higher than the ears are: without a graphics card every dot of it costs,
    also the clear ones. */
function heads() {
  const T = tones(C.wheat, .7, .86, 1, 1.12), S = tones(C.stalk, .82, 1);
  return paint(64, 18, [...T, C.ear, ...S], (g, w, h) => {
    for (let x = 2; x < w - 3; x += 5 + Math.floor(rnd() * 2)) {
      const top = 3 + Math.floor(rnd() * 4), long = 9 + Math.floor(rnd() * 3), nod = rnd() < .5 ? -1 : 1, bright = rnd() < .35;
      g.fillStyle = S[rnd() < .5 ? 0 : 1]; g.fillRect(x, top + long, 1, h);
      for (let k = 0; k < long; k++) {
        const at = x + (k < long / 2 ? nod : 0);   /* it nods at its top */
        g.fillStyle = bright ? C.ear : T[3]; g.fillRect(at, top + k, 1, 1); g.fillStyle = T[k % 3 ? 2 : 1]; g.fillRect(at + 1, top + k, 1, 1);
        if (k && k < long - 1 && k % 3 === 1) { g.fillStyle = T[2]; g.fillRect(at - 1, top + k, 1, 1); } if (k && k < long - 2 && k % 3 === 2) { g.fillStyle = T[0]; g.fillRect(at + 2, top + k, 1, 1); }
      }
      g.fillStyle = T[3]; g.fillRect(x + nod - 1, top - 2, 1, 2); g.fillRect(x + nod + 2, top - 3, 1, 3); g.fillRect(x + nod, top - 1, 1, 1);
    }
  }, { grain: 4, clear: true });
}
/** Trodden earth: pale, with small stones. Laid in a band it has two ruts of wheels along it and grass at both edges. */
function dust(road = false) {
  const T = tones(C.dust, .8, .9, 1, 1.06), G = tones(C.grass, .8, 1);
  return paint(64, 64, [...T, ...G], (g, w, h) => {
    g.fillStyle = T[2]; g.fillRect(0, 0, w, h); speck(g, w, h, [T[1], T[1], T[3], T[3], T[0]], 230);
    for (let i = 0; i < 9; i++) { g.fillStyle = pick([T[0], T[3]]); g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 2, 2); }
    if (!road) return;
    for (const y of [20, 43]) for (let x = 0; x < w; x += 2) { g.fillStyle = T[rnd() < .25 ? 0 : 1]; g.fillRect(x, y + Math.round(Math.sin(x / 10) * 1.2), 2, 3); }
    for (let x = 0; x < w; x++) for (const [y, d] of [[0, 1], [h - 1, -1]]) { const n = 2 + Math.floor(rnd() * 5); g.fillStyle = G[rnd() < .5 ? 0 : 1]; g.fillRect(x, d > 0 ? y : y - n + 1, 1, n); }
  }, { grain: 5 });
}
/** A mown field: pale straw on the ground, and the rows of what the scythe left. */
function stubble() {
  const T = tones(C.stubble, .78, .9, 1, 1.07), S = tones(C.stalk, .8, 1);
  return paint(64, 64, [...T, ...S], (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); speck(g, w, h, [T[1], T[3], T[3], T[1], T[0]], 240); for (let x = 3; x < w; x += 8) for (let y = 0; y < h; y += 3) { if (rnd() < .2) continue; g.fillStyle = pick([S[0], S[1], T[0]]); g.fillRect(x + Math.floor(rnd() * 2), y, 1, 2); } }, { grain: 6 });
}
function grass() {
  const T = tones(C.grass, .74, .88, 1, 1.12);
  return paint(64, 64, [...T, C.stubble], (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); speck(g, w, h, [T[1], T[3], T[1], T[0], C.stubble], 300); for (let i = 0; i < 40; i++) { g.fillStyle = T[rnd() < .5 ? 0 : 3]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1, 3); } }, { grain: 7 });
}
/** Fine gravel, raked and walked on: quiet, a few stones that catch the light with their shadow beside them. A large picture, so that nobody sees where it begins again (room.js mixes light and dark over it). */
function gravel(colour) {
  const T = tones(colour, .8, .93, 1, 1.05, 1.16);
  return paint(128, 128, T, (g, w, h) => {
    g.fillStyle = T[2]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 34; i++) { g.fillStyle = T[i % 2 ? 1 : 3]; const x = rnd() * w, y = rnd() * h, a = 7 + rnd() * 13, b = 3 + rnd() * 6; for (const p of [-w, 0]) for (const q of [-h, 0]) { g.beginPath(); g.ellipse(x + p, y + q, a, b, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x + p + w, y + q + h, a, b, 0, 0, TAU); g.fill(); } }
    speck(g, w, h, [T[1], T[3], T[1], T[3], T[2]], 900);
    for (let i = 0; i < 70; i++) { const x = Math.floor(rnd() * w), y = Math.floor(rnd() * h), l = 1 + Math.floor(rnd() * 2); g.fillStyle = T[4]; g.fillRect(x, y, l, 1); g.fillStyle = T[0]; g.fillRect(x + l, y, 1, 1); if (l > 1) g.fillRect(x, y + 1, 2, 1); }
  }, { grain: 5 });
}
/** Stones set in rows, sx × sy pixels each: 64 pixels are 1.8 m, so a sett of 16 is 45 cm. */
function setts(colour, sx, sy, T = tones(colour, .74, .9, 1, 1.08), grain = 6) {
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[0]; g.fillRect(0, 0, w, h); for (let y = 0, r = 0; y < h; y += sy, r++) for (let x = r % 2 ? -sx / 2 : 0; x < w; x += sx) { g.fillStyle = T[1 + Math.floor(rnd() * 2.7)]; g.fillRect(x + 1, y + 1, sx - 1, sy - 1); } speck(g, w, h, [T[1]], 30); }, { grain });
}
function water() {
  const T = tones(C.water, .78, 1, 1.22);
  return paint(64, 64, [...T, C.haze, C.gold], (g, w, h) => { g.fillStyle = T[1]; g.fillRect(0, 0, w, h); for (let i = 0; i < 34; i++) { g.fillStyle = pick([T[0], T[2], T[2], C.haze, T[0], C.gold]); g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h / 2) * 2, 4 + Math.floor(rnd() * 10), 1); } }, { grain: 5 });
}
/** Sleepers under two rails, seen from above: along u. */
function track() {
  const T = tones(C.gravel, .7, .88, 1, 1.1), S = tones(C.wood, .5, .68);
  return paint(64, 64, [...T, ...S], (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = T[Math.floor(rnd() * 4)]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 2, 2); } for (let x = 4; x < w; x += 16) { g.fillStyle = S[1]; g.fillRect(x, 9, 7, h - 18); g.fillStyle = S[0]; g.fillRect(x + 6, 9, 1, h - 18); } }, { grain: 7 });
}
/** Bricks of 40 × 20 cm in mortar (64 pixels are 1.6 m), some burnt darker, some pale. White: it takes the colour of the wall. */
function brick() {
  const T = ['#b9b0a8', '#d6cdc4', '#e9e2da', '#fbf6ee'], M = '#f4ead8';
  return paint(64, 64, [...T, M], (g, w, h) => { g.fillStyle = M; g.fillRect(0, 0, w, h); for (let y = 0, r = 0; y < h; y += 8, r++) for (let x = r % 2 ? -8 : 0; x < w; x += 16) { g.fillStyle = T[rnd() < .1 ? 0 : 1 + Math.floor(rnd() * 2.6)]; g.fillRect(x + 1, y + 1, 15, 7); } speck(g, w, h, [T[0], T[1]], 40); }, { grain: 5 });
}
/** Cut stone in courses of 40 cm, blocks of uneven length. White as well. */
function stone() {
  const T = ['#b3a9a4', '#d1c8c0', '#e6dfd6', '#f8f2e8'];
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[0]; g.fillRect(0, 0, w, h); for (let y = 0, r = 0; y < h; y += 16, r++) for (let x = r % 2 ? -9 : 0; x < w;) { const l = 14 + Math.floor(rnd() * 3) * 5; g.fillStyle = T[1 + Math.floor(rnd() * 2.8)]; g.fillRect(x + 1, y + 1, l - 1, 15); g.fillStyle = T[3]; g.fillRect(x + 1, y + 1, l - 1, 1); x += l; } speck(g, w, h, [T[1], T[0]], 50); }, { grain: 6 });
}
/** Whitewash that has seen some winters: clouds of damp, a crack, and brick where a piece has fallen off. */
function plaster() {
  const T = ['#d2c6bc', '#e6ddd2', '#f3ece2', '#fffaf2'];
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[3]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) { g.fillStyle = T[2]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 9, 3 + rnd() * 5, rnd() * 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 2; i++) { g.fillStyle = T[1]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 4, 2 + rnd() * 2, rnd() * 3, 0, TAU); g.fill(); }
    g.fillStyle = T[1]; let x = 14, y = 0; for (; y < 26; y += 2) { g.fillRect(x, y, 1, 2); x += rnd() < .4 ? 1 : rnd() < .3 ? -1 : 0; }
    speck(g, w, h, [T[2], T[2], T[1]], 60);
  }, { grain: 4 });
}
/** Leaves: a mass of them in clumps, light on top of each clump. White-green: it takes the colour of the tree. 64 pixels are about 2 m. */
function leaves() {
  const T = ['#8fa58a', '#b4c8a6', '#d8e6c4', '#f4fbe2'];
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[1]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const x = rnd() * w, y = rnd() * h, r = 4 + rnd() * 5; for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { g.fillStyle = T[0]; g.beginPath(); g.ellipse(x + dx, y + dy + r * .5, r, r * .7, 0, 0, TAU); g.fill(); g.fillStyle = T[2]; g.beginPath(); g.ellipse(x + dx, y + dy, r, r * .7, 0, 0, TAU); g.fill(); g.fillStyle = T[3]; g.beginPath(); g.ellipse(x + dx - r * .2, y + dy - r * .25, r * .5, r * .3, 0, 0, TAU); g.fill(); } }
  }, { grain: 7 });
}
/** Boards of 20 cm, upright, nailed at the top and the bottom of the picture. White as well. */
function plank() {
  const T = ['#a89a90', '#c9bdb2', '#e2d8cc', '#f6efe4'];
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = T[1 + Math.floor(rnd() * 2.9)]; g.fillRect(x + 1, 0, 7, h); g.fillStyle = T[0]; g.fillRect(x, 0, 1, h); if (rnd() < .5) { g.fillStyle = T[1]; g.fillRect(x + 2 + Math.floor(rnd() * 4), Math.floor(rnd() * h), 1, 9); } g.fillStyle = T[0]; g.fillRect(x + 4, 3, 1, 1); g.fillRect(x + 4, h - 4, 1, 1); } }, { grain: 6 });
}

const PICTURES = {
  /* Tiles in rows, the lower edge of each row dark. */
  roof: () => paint(32, 32, TILE, (g, w, h) => { g.fillStyle = TILE[2]; g.fillRect(0, 0, w, h); for (let y = 0, r = 0; y < h; y += 8, r++) { g.fillStyle = TILE[0]; g.fillRect(0, y + 7, w, 1); for (let x = r % 2 ? 0 : 4; x < w; x += 8) { g.fillStyle = TILE[1]; g.fillRect(x, y, 1, 7); g.fillStyle = TILE[3]; g.fillRect(x + 3, y + 1, 2, 2); } } speck(g, w, h, [TILE[1], TILE[3]], 14); }, { grain: 5 }),
  /* A door of two leaves with panels, blue, a brass handle, and a pane over it. 1.3 × 2.5 m. */
  door: () => paint(28, 52, [...BLUE, C.ink, C.brass, C.glass, '#6a688c'], (g, w, h) => { g.fillStyle = C.ink; g.fillRect(0, 0, w, h); g.fillStyle = C.glass; g.fillRect(2, 2, w - 4, 7); g.fillStyle = '#6a688c'; g.fillRect(2, 2, w - 4, 2); g.fillStyle = C.ink; g.fillRect(13, 2, 2, 7); for (const x of [2, 15]) { g.fillStyle = BLUE[2]; g.fillRect(x, 11, 11, h - 12); g.fillStyle = BLUE[1]; g.fillRect(x + 2, 14, 7, 14); g.fillRect(x + 2, 31, 7, 16); g.fillStyle = BLUE[3]; g.fillRect(x + 2, 14, 7, 1); g.fillRect(x + 2, 31, 7, 1); } g.fillStyle = C.brass; g.fillRect(11, 30, 2, 3); g.fillRect(15, 30, 2, 3); }, { grain: 4 }),
  /* The wide door of a store: boards, a brace across each leaf, iron at the top where it runs. 3 × 3.2 m. */
  gate: () => paint(56, 60, [...GREEN, C.ink, C.iron, C.rust], (g, w, h) => { g.fillStyle = C.ink; g.fillRect(0, 0, w, h); g.fillStyle = C.iron; g.fillRect(0, 0, w, 3); for (const x0 of [1, 28]) { g.fillStyle = GREEN[2]; g.fillRect(x0, 4, 27, h - 5); for (let x = x0; x < x0 + 27; x += 5) { g.fillStyle = GREEN[1]; g.fillRect(x, 4, 1, h - 5); } g.strokeStyle = GREEN[3]; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x0 + 1, 6); g.lineTo(x0 + 26, h - 3); g.moveTo(x0 + 26, 6); g.lineTo(x0 + 1, h - 3); g.stroke(); g.fillStyle = GREEN[0]; g.fillRect(x0, h - 7, 27, 6); } g.fillStyle = C.rust; g.fillRect(25, 30, 2, 4); g.fillRect(29, 30, 2, 4); }, { grain: 5 }),
  /* A window of six panes in a white frame, the sky of the west in its glass. 1.1 × 1.6 m. */
  window: () => paint(22, 32, [...WHITE, C.ink, C.glass, '#6a688c', C.haze], (g, w, h) => { g.fillStyle = C.ink; g.fillRect(0, 0, w, h); g.fillStyle = WHITE[3]; g.fillRect(1, 1, w - 2, h - 2); for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const x = 3 + i * 9, y = 3 + j * 9; g.fillStyle = C.glass; g.fillRect(x, y, 7, 8); g.fillStyle = '#6a688c'; g.fillRect(x, y, 7, 2); if ((i + j) % 2) { g.fillStyle = C.haze; g.fillRect(x + 4, y + 3, 2, 3); } } g.fillStyle = WHITE[1]; g.fillRect(1, h - 3, w - 2, 2); }, { grain: 3 }),
  /* One shutter, open: slats. */
  shutter: () => paint(10, 32, BLUE, (g, w, h) => { g.fillStyle = BLUE[2]; g.fillRect(0, 0, w, h); g.fillStyle = BLUE[1]; for (let y = 3; y < h - 2; y += 3) g.fillRect(2, y, w - 4, 1); g.fillStyle = BLUE[0]; g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h); g.fillStyle = BLUE[3]; g.fillRect(1, 0, w - 2, 1); g.fillRect(1, 15, w - 2, 2); }, { grain: 3 }),
  /* The panes of a cabin from which one sees the line: a row of them, green frames. */
  panes: () => paint(48, 24, [...GREEN, C.ink, C.glass, '#6a688c', C.haze], (g, w, h) => { g.fillStyle = GREEN[2]; g.fillRect(0, 0, w, h); for (let x = 1; x < w; x += 12) for (const [y, n] of [[2, 6], [10, 12]]) { g.fillStyle = C.glass; g.fillRect(x + 1, y, 9, n); g.fillStyle = '#6a688c'; g.fillRect(x + 1, y, 9, 2); if (y > 5 && (x % 24) < 12) { g.fillStyle = C.haze; g.fillRect(x + 6, y + 4, 3, 5); } } g.fillStyle = GREEN[0]; g.fillRect(0, h - 1, w, 1); g.fillStyle = GREEN[3]; g.fillRect(0, 0, w, 1); }, { grain: 3 }),
  /* The side of a coach: dark green, a row of windows, a cream line. */
  coach: () => paint(64, 32, [...GREEN, C.cream, C.ink, C.glass, '#6a688c', C.brass], (g, w, h) => { fill(g, w, h, GREEN[3], GREEN[2], GREEN[2], GREEN[1]); g.fillStyle = C.cream; g.fillRect(0, 18, w, 1); for (let x = 4; x < w - 8; x += 12) { g.fillStyle = C.ink; g.fillRect(x, 5, 9, 11); g.fillStyle = C.glass; g.fillRect(x + 1, 6, 7, 9); g.fillStyle = '#6a688c'; g.fillRect(x + 1, 6, 7, 2); } g.fillStyle = GREEN[0]; g.fillRect(0, h - 3, w, 3); }, { grain: 5 }),
  /* The side of a wagon for wheat: planks, iron bands. */
  wagon: () => paint(64, 32, [...WOOD, C.iron], (g, w, h) => { g.fillStyle = WOOD[2]; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = WOOD[1]; g.fillRect(0, y, w, 1); g.fillStyle = WOOD[3]; g.fillRect(0, y + 1, w, 1); } g.fillStyle = C.iron; for (const x of [2, 31, 60]) g.fillRect(x, 0, 2, h); g.fillRect(0, h - 3, w, 3); speck(g, w, h, [WOOD[0]], 30); }, { grain: 6 }),
  engine: () => paint(64, 32, [...GREEN, C.ink, C.brass, C.red], (g, w, h) => { fill(g, w, h, GREEN[3], GREEN[2], GREEN[1]); g.fillStyle = C.brass; g.fillRect(0, 8, w, 2); g.fillRect(0, 22, w, 1); g.fillStyle = GREEN[0]; for (let x = 6; x < w; x += 14) g.fillRect(x, 10, 1, 12); g.fillStyle = C.red; g.fillRect(0, h - 4, w, 4); }, { grain: 5 }),
  plank: () => paint(32, 32, WOOD, (g, w, h) => { g.fillStyle = WOOD[2]; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = WOOD[1]; g.fillRect(x, 0, 1, h); g.fillStyle = WOOD[x % 16 ? 3 : 2]; g.fillRect(x + 1, 0, 2, h); } speck(g, w, h, [WOOD[1], WOOD[0]], 22); }, { grain: 8 }),
  brass: () => paint(32, 32, BRASS, (g, w, h) => { fill(g, w, h, BRASS[3], BRASS[2], BRASS[2], BRASS[1]); g.fillStyle = BRASS[0]; for (const [x, y] of [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]]) g.fillRect(x, y, 2, 2); }, { grain: 7 }),
  /* The clock of the station, stopped at 7:12. */
  clock: () => paint(32, 32, [...WHITE, C.ink, C.brass, BRASS[1]], (g, w, h) => {
    g.fillStyle = BRASS[1]; g.fillRect(0, 0, w, h); g.fillStyle = C.ink; g.beginPath(); g.arc(16, 16, 15, 0, 7); g.fill(); g.fillStyle = WHITE[3]; g.beginPath(); g.arc(16, 16, 13.4, 0, 7); g.fill();
    g.fillStyle = C.ink; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.fillRect(Math.round(15.5 + Math.sin(a) * 11.4 - (i % 3 ? 0 : .5)), Math.round(15.5 - Math.cos(a) * 11.4 - (i % 3 ? 0 : .5)), i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
    g.strokeStyle = C.ink; g.lineCap = 'round'; const hand = (a, l, wd) => { g.lineWidth = wd; g.beginPath(); g.moveTo(16, 16); g.lineTo(16 + Math.sin(a) * l, 16 - Math.cos(a) * l); g.stroke(); };
    hand((7 + 12 / 60) / 12 * TAU, 6.2, 2.4); hand(12 / 60 * TAU, 10, 1.5);
  }, { grain: 3 }),
  book: () => paint(16, 22, [...RED, C.gold, C.ink], (g, w, h) => { g.fillStyle = RED[1]; g.fillRect(0, 0, w, h); g.fillStyle = RED[0]; g.fillRect(0, 0, 2, h); g.fillStyle = C.gold; g.beginPath(); g.arc(9, 9, 4.2, 0, 7); g.fill(); g.fillStyle = RED[1]; g.beginPath(); g.arc(9, 9, 2.6, 0, 7); g.fill(); g.fillStyle = C.gold; g.fillRect(5, 17, 8, 1); }, { grain: 3 }),
  sack: () => { const T = tones(C.sack, .7, .88, 1, 1.1); return paint(24, 24, [...T, C.blue], (g, w, h) => { fill(g, w, h, T[3], T[2], T[1]); g.fillStyle = T[0]; for (let y = 3; y < h; y += 6) g.fillRect(0, y, w, 1); g.fillStyle = C.blue; g.fillRect(7, 9, 10, 1); g.fillRect(7, 13, 10, 1); speck(g, w, h, [T[1], T[0]], 20); }, { grain: 5 }); },
  /* A sail of a mill: a ladder of laths, and cloth on half of it. */
  sail: () => paint(16, 48, [...WOOD, C.cream, CREAM[1]], (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = WOOD[1]; g.fillRect(2, 0, 2, h); g.fillRect(w - 3, 4, 1, h - 4); for (let y = 5; y < h; y += 6) g.fillRect(2, y, w - 4, 2); g.fillStyle = C.cream; for (let y = 7; y < h - 4; y += 12) g.fillRect(4, y, w - 7, 4); g.fillStyle = CREAM[1]; for (let y = 10; y < h - 4; y += 12) g.fillRect(4, y, w - 7, 1); }, { grain: 4, clear: true }),
  slate: () => { const T = tones(C.slate, .8, 1, 1.15); return paint(32, 16, [...T, ...WOOD], (g, w, h) => { g.fillStyle = WOOD[1]; g.fillRect(0, 0, w, h); g.fillStyle = T[1]; g.fillRect(1, 1, w - 2, h - 2); speck(g, w, h, [T[2], T[0]], 12); }, { grain: 4 }); },
  lampGlass: () => paint(16, 16, ['#8d7f96', '#a898ab', ...BRASS], (g, w, h) => { fill(g, w, h, '#a898ab', '#8d7f96'); g.fillStyle = BRASS[1]; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1); g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h); g.fillRect(7, 0, 2, h); }, { grain: 3 }),
  /* Straw: a sheaf, a stack, a nest, the thatch of a rick. */
  straw: () => { const T = tones(C.hay, .66, .84, 1, 1.14); return paint(32, 32, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x++) { g.fillStyle = T[Math.floor(rnd() * 4)]; g.fillRect(x, 0, 1, h); if (rnd() < .5) { g.fillStyle = T[rnd() < .5 ? 0 : 3]; g.fillRect(x, Math.floor(rnd() * h), 1, 6); } } g.fillStyle = T[0]; g.fillRect(0, 12, w, 1); g.fillStyle = T[1]; g.fillRect(0, 13, w, 1); }, { grain: 6 }); },
  bark: () => { const T = tones(C.bark, .7, .88, 1, 1.15); return paint(16, 32, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 3) { g.fillStyle = T[Math.floor(rnd() * 4)]; g.fillRect(x, 0, 1 + (rnd() < .4), h); } speck(g, w, h, [T[0], T[3]], 16); }, { grain: 6 }); },
  /* Coal in a heap, and the soot of an engine house. */
  coal: () => { const T = tones(C.coal, .7, 1, 1.5, 2.1); return paint(24, 24, T, (g, w, h) => { g.fillStyle = T[1]; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = T[Math.floor(rnd() * 4)]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 3, 2); } }, { grain: 6 }); },
  /* Iron with rivets, rusty at the seams: a tank, a beam, a lattice. */
  iron: () => { const T = tones(C.zinc, .6, .8, 1, 1.12); return paint(32, 32, [...T, C.rust], (g, w, h) => { fill(g, w, h, T[3], T[2], T[2], T[1]); g.fillStyle = T[0]; g.fillRect(0, 15, w, 1); g.fillRect(15, 0, 1, h); for (let x = 3; x < w; x += 6) { g.fillRect(x, 13, 1, 1); g.fillRect(x, 18, 1, 1); } g.fillStyle = C.rust; for (let i = 0; i < 9; i++) g.fillRect(Math.floor(rnd() * w), 16 + Math.floor(rnd() * 5), 1, 2 + Math.floor(rnd() * 4)); }, { grain: 5 }); },
  /* What grows where nobody mows: poppies in the wheat, reeds at the water, a tuft at a post. Clear between the stalks. */
  poppies: () => { const T = tones(C.leafDark, .8, 1), R = tones(C.poppy, .8, 1, 1.15); return paint(32, 16, [...T, ...R, C.ink], (g, w, h) => { for (let x = 1; x < w; x += 2) { if (rnd() < .3) continue; const top = 3 + Math.floor(rnd() * 8); g.fillStyle = T[rnd() < .5 ? 0 : 1]; g.fillRect(x, top, 1, h - top); if (rnd() < .45) { g.fillStyle = R[Math.floor(rnd() * 3)]; g.fillRect(x - 1, top - 2, 3, 2); g.fillStyle = C.ink; g.fillRect(x, top - 1, 1, 1); } } }, { grain: 3, clear: true }); },
  reeds: () => { const T = tones(C.leaf, .66, .86, 1), B = tones(C.bark, .8, 1); return paint(32, 32, [...T, ...B], (g, w, h) => { for (let x = 1; x < w; x += 2) { const top = Math.floor(rnd() * 14); g.fillStyle = T[Math.floor(rnd() * 3)]; g.fillRect(x, top + 5, 1, h); if (rnd() < .35) { g.fillStyle = B[rnd() < .5 ? 0 : 1]; g.fillRect(x, top, 2, 6); } else { g.fillStyle = T[2]; g.fillRect(x + (rnd() < .5 ? -1 : 1), top + 3, 1, 5); } } }, { grain: 4, clear: true }); },
  tuft: () => { const T = tones(C.grass, .7, .9, 1.1); return paint(16, 8, T, (g, w, h) => { for (let x = 0; x < w; x++) { const top = Math.floor(rnd() * 6); if (rnd() < .25) continue; g.fillStyle = T[Math.floor(rnd() * 3)]; g.fillRect(x, top, 1, h - top); } }, { grain: 3, clear: true }); },
  /* A wheel of a cart: a rim of wood, eight spokes. */
  wheel: () => paint(24, 24, [...WOOD, C.iron], (g, w, h) => { g.strokeStyle = C.iron; g.lineWidth = 2; g.beginPath(); g.arc(12, 12, 10.6, 0, TAU); g.stroke(); g.strokeStyle = WOOD[2]; g.lineWidth = 2.2; g.beginPath(); g.arc(12, 12, 8.6, 0, TAU); g.stroke(); g.lineWidth = 1.4; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(12 - Math.cos(a) * 8, 12 - Math.sin(a) * 8); g.lineTo(12 + Math.cos(a) * 8, 12 + Math.sin(a) * 8); g.stroke(); } g.fillStyle = C.iron; g.beginPath(); g.arc(12, 12, 2.2, 0, TAU); g.fill(); }, { grain: 3, clear: true }),
  /* A timetable behind glass, and a plate of blue enamel for a number or a name. */
  paper: () => paint(16, 22, [...WHITE, C.ink, C.blue, C.red], (g, w, h) => { g.fillStyle = WHITE[3]; g.fillRect(0, 0, w, h); g.fillStyle = C.blue; g.fillRect(2, 2, w - 4, 3); g.fillStyle = C.ink; for (let y = 7; y < h - 2; y += 2) g.fillRect(2, y, 5 + Math.floor(rnd() * 7), 1); g.fillStyle = C.red; g.fillRect(10, 11, 3, 1); }, { grain: 2 }),
  /* A vine on a wall: leaves in a cloud, the stem below. */
  vine: () => paint(32, 48, [...LEAF, C.bark], (g, w, h) => { g.fillStyle = C.bark; let x = 14; for (let y = h - 1; y > 18; y -= 2) { g.fillRect(x, y - 1, 2, 2); x += rnd() < .4 ? 1 : rnd() < .4 ? -1 : 0; } for (let i = 0; i < 150; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 15, px = 16 + Math.cos(a) * r, py = 15 + Math.sin(a) * r * .9; g.fillStyle = LEAF[Math.floor(rnd() * 4)]; g.fillRect(Math.floor(px), Math.floor(py), 3, 2); } }, { grain: 4, clear: true }),
  grey: () => paint(16, 32, GREY, (g, w, h) => { g.fillStyle = GREY[2]; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 2) { g.fillStyle = GREY[Math.floor(rnd() * 4)]; g.fillRect(x, 0, 1, h); } speck(g, w, h, [GREY[0]], 10); }, { grain: 5 })
};

/* ---------- The train ---------- */
/* What faces north wears the same picture turned round (flip() in train.js), so there are no letters here: those are written on it (game.writing). */
const TG = tones(T.green, .52, .72, .88, 1, 1.18), TB = tones(T.black, .7, 1, 1.5, 2.1), TC = tones(T.cream, .78, 1), TW = tones('#8a5a38', .55, .76, 1, 1.18), TL = ['#ffe9a6', '#ffd676', '#f0b354', '#b9763c'], TR = tones(T.roof, .7, .86, 1, 1.12);
/** Boards of the side, upright, from y0 to y1, each `wide` dots. */
const boards = (g, x0, x1, y0, y1, wide, c) => { for (let x = x0; x < x1; x += wide) { g.fillStyle = c[1 + Math.floor(rnd() * 1.6)]; g.fillRect(x, y0, wide - 1, y1 - y0); g.fillStyle = c[0]; g.fillRect(x + wide - 1, y0, 1, y1 - y0); } };
const lining = (g, x, y, w, h, c = TC[1]) => { g.strokeStyle = c; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, w - 1, h - 1); };
const rivets = (g, x0, x1, y, step, c) => { g.fillStyle = c; for (let x = x0; x < x1; x += step) g.fillRect(x, y, 1, 1); };
/** Who sits behind a window: a lamp over his head, so he is dark against it with a light rim. Two pictures each: he looks out, and he turns. */
const rider = (kind, turned) => paint(18, 21, [...TL, '#5a3428', '#7d4a34', '#a8683f', '#3a2228', ...TC, '#7a8aa8', '#a84a3a'], (g, w, h) => {
  fill(g, w, h, TL[0], TL[1], TL[2]);
  g.fillStyle = TC[0]; g.beginPath(); g.moveTo(0, 0); g.lineTo(3.4, 0); g.quadraticCurveTo(3.2, 9, 0, 12); g.fill(); g.beginPath(); g.moveTo(w, 0); g.lineTo(w - 3.4, 0); g.quadraticCurveTo(w - 3.2, 9, w, 12); g.fill();
  if (!kind) return;
  const X = turned ? 10.6 : 8, blob = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }, [coat, fur, more] = { goat: ['#7d4a34', '#c79a6a', 'horns'], rabbit: ['#7a8aa8', '#a8683f', 'ears'], bear: ['#a84a3a', '#7d4a34', 'round'], owl: ['#5a3428', '#a8683f', 'glasses'], cat: ['#7a8aa8', '#5a3428', 'points'], hat: ['#5a3428', '#c79a6a', 'hat'] }[kind];
  blob(X, 21, 6.4, 7, '#3a2228'); blob(X, 21.4, 5.8, 6.4, coat); blob(X, 11.4, 4.3, 4.4, '#3a2228'); blob(X, 11.6, 3.7, 3.8, fur);
  g.fillStyle = '#3a2228';
  if (more === 'horns') { g.fillRect(X - 3, 4.4, 1.2, 4); g.fillRect(X + 1.8, 4.4, 1.2, 4); } else if (more === 'ears') { blob(X - 2, 5, 1.2, 4.2, '#3a2228'); blob(X + 2, 5, 1.2, 4.2, '#3a2228'); blob(X - 2, 5.2, .6, 3.2, fur); blob(X + 2, 5.2, .6, 3.2, fur); }
  else if (more === 'round') { blob(X - 3.4, 7.8, 1.6, 1.6, '#3a2228'); blob(X + 3.4, 7.8, 1.6, 1.6, '#3a2228'); } else if (more === 'points') for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X + s * 4, 10); g.lineTo(X + s * 3.6, 5.4); g.lineTo(X + s * .8, 8); g.fill(); }
  else if (more === 'hat') { g.fillRect(X - 5, 7.6, 10, 1.5); g.fillRect(X - 3, 4.4, 6, 3.6); }
  const e = turned ? 1.2 : -.4; g.fillStyle = '#3a2228'; g.fillRect(X - 1.9 + e, 11, 1.2, 1.4); g.fillRect(X + 1.1 + e, 11, 1.2, 1.4); if (more === 'glasses') { g.strokeStyle = TC[1]; g.lineWidth = .8; g.strokeRect(X - 3 + e, 10.2, 2.6, 2.6); g.strokeRect(X + .4 + e, 10.2, 2.6, 2.6); }
  if (turned && kind === 'bear' || turned && kind === 'rabbit') { blob(X + 5.4, 12.6, 1.4, 2.6, '#3a2228'); blob(X + 5.4, 12.6, .9, 2, coat); }   /* waves */
}, { grain: 5 });
const RIDERS = ['goat', 'rabbit', 'bear', 'owl', 'cat', 'hat'];
const ONBOARD = {
  white: () => paint(8, 8, ['#ffffff'], (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }, { grain: 0 }),
  /* A coach from .98 to 3.35 over the rail, 5.4 m: a band of cream under the roof, four windows and the door at the end that looks to the engine. */
  coach: () => paint(128, 56, [...TG, ...TC, ...TB, T.brass], (g, w, h) => {
    g.fillStyle = TG[2]; g.fillRect(0, 0, w, h); g.fillStyle = TG[1]; g.fillRect(0, 0, w, 3); g.fillStyle = TC[1]; g.fillRect(0, 4, w, 1);
    boards(g, 0, w, 31, h - 2, 5, [TG[1], TG[2], TG[3]]); g.fillStyle = TG[4]; g.fillRect(0, 29, w, 1); g.fillStyle = TC[1]; g.fillRect(0, 31, w, 1);
    for (const x of [16, 41, 66, 91]) { g.fillStyle = TG[0]; g.fillRect(x - 10.5, 6, 21, 23); g.fillStyle = TC[1]; g.fillRect(x - 9.6, 7, 19.2, 21.4); g.fillStyle = TB[0]; g.fillRect(x - 8.6, 8, 17.2, 19.6); g.fillStyle = TC[0]; g.fillRect(x - 9.6, 28, 19.2, 1); }
    g.fillStyle = TG[0]; g.fillRect(105, 3, 21, h); g.fillStyle = TB[0]; g.fillRect(106, 4, 19, h - 6);
    g.fillStyle = TB[1]; g.fillRect(0, h - 2, w, 2); rivets(g, 2, w, h - 4, 6, TG[0]);
  }, { grain: 4 }),
  /* Its door from outside: a pane, a panel, a handle of brass. */
  door: () => paint(20, 50, [...TG, ...TC, ...TL, T.brass, ...TB], (g, w, h) => { g.fillStyle = TG[3]; g.fillRect(0, 0, w, h); g.strokeStyle = TG[0]; g.lineWidth = 1; g.strokeRect(.5, .5, w - 1, h - 1); g.fillStyle = TC[1]; g.fillRect(4, 4, 12, 19); g.fillStyle = TL[1]; g.fillRect(5, 5, 10, 17); g.fillStyle = TL[0]; g.fillRect(5, 5, 10, 4); lining(g, 4, 27, 12, 18); g.fillStyle = T.brass; g.fillRect(15, 24, 3, 2); }, { grain: 4 }),
  inside: () => paint(20, 50, [...TL, ...TW, ...TB], (g, w, h) => { fill(g, w, h, TL[1], TL[2], TW[2], TW[1]); g.fillStyle = TW[0]; g.fillRect(3, 24, 14, 3); g.fillRect(3, 27, 2, 14); g.fillRect(15, 27, 2, 14); g.fillStyle = TB[1]; g.fillRect(0, h - 3, w, 3); }, { grain: 6 }),
  /* The end of a wagon. */
  end: () => paint(62, 56, [...TG, ...TC, ...TB], (g, w, h) => { boards(g, 0, w, 0, h, 6, [TG[0], TG[1], TG[2]]); g.fillStyle = TG[1]; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 4, w, 4); lining(g, 5, 7, w - 10, h - 15, TC[0]); }, { grain: 4 }),
  /* The side of the open coach: a panel as high as an elbow. */
  low: () => paint(128, 24, [...TG, ...TC, ...TB], (g, w, h) => { boards(g, 0, w, 0, h, 5, [TG[1], TG[2], TG[3]]); g.fillStyle = TG[4]; g.fillRect(0, 0, w, 2); g.fillStyle = TC[1]; g.fillRect(0, 3, w, 1); g.fillRect(0, h - 5, w, 1); g.fillStyle = TB[1]; g.fillRect(0, h - 2, w, 2); }, { grain: 4 }),
  /* The side of the wagon for goods: boards that lie, five irons across them, a frame. Rubbed by what was thrown into it. */
  goods: () => paint(128, 32, [...TG, ...TB, ...TC, '#6f8a70'], (g, w, h) => {
    for (let y = 0; y < h; y += 6) { g.fillStyle = TG[2 + (y / 6 | 0) % 2]; g.fillRect(0, y, w, 5); g.fillStyle = TG[0]; g.fillRect(0, y + 5, w, 1); }
    for (let i = 0; i < 26; i++) { g.fillStyle = rnd() < .5 ? '#6f8a70' : TG[1]; g.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 8, 1); }
    for (const x of [1, 32, 93, 122]) { g.fillStyle = TB[1]; g.fillRect(x, 0, 5, h); g.fillStyle = TB[2]; g.fillRect(x, 0, 1, h); for (let y = 3; y < h; y += 6) { g.fillStyle = TB[3]; g.fillRect(x + 2, y, 1, 1); } }
    g.fillStyle = TB[1]; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 3, w, 3); rivets(g, 3, w, h - 2, 5, TB[3]);
  }, { grain: 4 }),
  /* Boards, as inside and on the floor. */
  wood: () => paint(48, 24, TW, (g, w, h) => { for (let y = 0; y < h; y += 5) { g.fillStyle = TW[1 + Math.floor(rnd() * 2.4)]; g.fillRect(0, y, w, 4); g.fillStyle = TW[0]; g.fillRect(0, y + 4, w, 1); } speck(g, w, h, [TW[1], TW[0]], 16); }, { grain: 6 }),
  /* The tank beside the boiler and the cabin: smooth iron, a double line, rivets along the edges. */
  tank: () => paint(64, 32, [...TG, ...TC, ...TB], (g, w, h) => { fill(g, w, h, TG[4], TG[3], TG[3], TG[2]); g.strokeStyle = TG[0]; g.lineWidth = 1; g.strokeRect(.5, .5, w - 1, h - 1); lining(g, 4, 4, w - 8, h - 8); rivets(g, 3, w - 2, 2, 4, TG[1]); rivets(g, 3, w - 2, h - 2, 4, TG[0]); g.fillStyle = TG[4]; g.fillRect(6, 6, w - 26, 1); }, { grain: 4 }),
  cabin: () => paint(40, 32, [...TG, ...TC, ...TB], (g, w, h) => { fill(g, w, h, TG[3], TG[3], TG[2]); g.strokeStyle = TG[0]; g.lineWidth = 1; g.strokeRect(.5, .5, w - 1, h - 1); lining(g, 4, 4, w - 8, h - 8); rivets(g, 3, w - 2, 2, 4, TG[1]); }, { grain: 4 }),
  /* The boiler goes round, u about it and v along it: two bands of brass, rivets. */
  boiler: () => paint(48, 48, [...TG, ...TB, T.brass], (g, w, h) => { fill(g, w, h, TG[3], TG[3]); for (const y of [6, 30]) { g.fillStyle = T.brass; g.fillRect(0, y, w, 1.4); g.fillStyle = TG[0]; g.fillRect(0, y + 1.4, w, 1); rivets(g, 2, w, y + 6, 5, TG[1]); } }, { grain: 4 }),
  /* Its face: the round door with two hinges, a wheel to shut it, rivets all round. */
  face: () => paint(48, 48, [...TB, T.brass, ...TC, T.red], (g, w, h) => { g.fillStyle = TB[1]; g.fillRect(0, 0, w, h); g.fillStyle = TB[2]; g.beginPath(); g.arc(24, 24, 23, 0, TAU); g.fill(); g.fillStyle = TB[1]; g.beginPath(); g.arc(24, 24, 18, 0, TAU); g.fill(); g.strokeStyle = TB[3]; g.lineWidth = 1; g.beginPath(); g.arc(24, 24, 15.5, 0, TAU); g.stroke(); g.fillStyle = TB[3]; for (let i = 0; i < 16; i++) g.fillRect(23.5 + Math.cos(i / 16 * TAU) * 20.5, 23.5 + Math.sin(i / 16 * TAU) * 20.5, 1.2, 1.2); g.fillRect(7, 17, 19, 1.6); g.fillRect(7, 30, 19, 1.6); g.fillStyle = T.brass; g.beginPath(); g.arc(24, 24, 3.4, 0, TAU); g.fill(); g.fillStyle = TB[0]; g.beginPath(); g.arc(24, 24, 1.5, 0, TAU); g.fill(); g.fillStyle = T.brass; g.fillRect(23.2, 17, 1.6, 14); }, { grain: 4 }),
  /* The roof: canvas, tarred along its seams, black where the smoke goes over it. */
  roof: () => paint(64, 24, TR, (g, w, h) => { g.fillStyle = TR[2]; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 11) { g.fillStyle = TR[0]; g.fillRect(x, 0, 1, h); g.fillStyle = TR[3]; g.fillRect(x + 1, 0, 1, h); } speck(g, w, h, [TR[1], TR[1], TR[0]], 70); }, { grain: 6 }),
  /* What hangs under the floor: a beam, springs over the axles, boxes, a rod for the brakes. */
  gear: () => paint(128, 15, [...TB, T.red], (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = TB[1]; g.fillRect(0, 0, w, 3); for (const x of [25, 103]) { for (let i = 0; i < 4; i++) { g.fillStyle = TB[i % 2 ? 2 : 1]; g.fillRect(x - 13 + i * 2.6, 3 + i * 1.6, 26 - i * 5.2, 1.6); } g.fillStyle = TB[1]; g.fillRect(x - 4, 7, 8, 7); g.fillStyle = TB[3]; g.fillRect(x - 2, 9, 4, 2); } g.fillStyle = TB[1]; g.fillRect(40, 9, 48, 1.4); g.fillRect(60, 3, 7, 7); g.fillStyle = TB[2]; g.fillRect(60, 3, 7, 1); }, { grain: 3, clear: true }),
  /* A wheel: an iron tyre that shines, ten spokes. */
  wheel: () => paint(32, 32, [...TB, T.red, '#8a2a26', '#c9c2b4'], (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = TB[1]; g.lineWidth = 3; g.beginPath(); g.arc(16, 16, 14.2, 0, TAU); g.stroke(); g.strokeStyle = '#c9c2b4'; g.lineWidth = 1; g.beginPath(); g.arc(16, 16, 15.2, 0, TAU); g.stroke(); g.fillStyle = TB[0]; g.beginPath(); g.arc(16, 16, 12.8, 0, TAU); g.fill(); g.strokeStyle = T.red; g.lineWidth = 1.9; for (let i = 0; i < 5; i++) { const a = i * Math.PI / 5; g.beginPath(); g.moveTo(16 - Math.cos(a) * 13, 16 - Math.sin(a) * 13); g.lineTo(16 + Math.cos(a) * 13, 16 + Math.sin(a) * 13); g.stroke(); } g.fillStyle = '#8a2a26'; g.beginPath(); g.arc(16, 16, 4.6, 0, TAU); g.fill(); g.fillStyle = TB[2]; g.beginPath(); g.arc(16, 16, 2, 0, TAU); g.fill(); }, { grain: 3, clear: true }),
  rider0: () => rider(null), ...Object.fromEntries(RIDERS.flatMap(k => [[`${k}0`, () => rider(k, false)], [`${k}1`, () => rider(k, true)]]))
};
export { RIDERS };

export function createLook(extra, signs, rest) { return steps(palette(extra, signs), rest); }
function* palette(extra = {}, signs = {}) {
  const s = yield* painted({ ...PICTURES, ...extra }, signs), train = yield* painted(ONBOARD), rep = (c, name) => { const m = lean(texture(c)); m.name = `plain ${name}`; return m; };
  const sheetMat = lean(s.map, { alphaTest: .5 }), plain = lean(), none = lean(null, { visible: false });
  /* The crop shares its sheet with crates, shutters and wheels. Keep the soft patches identifiable after batching. */
  sheetMat.userData.straw = s.at.straw;
  sheetMat.userData.soft = [s.at.poppies, s.at.reeds, s.at.tuft, s.at.sail, s.at.linen].filter(Boolean);
  /* 27/12/2026. A flower can grow through the paper even when the wheat is bent.
     Lower the nearby crosses, using their parts of the atlas so the field stays one batch. */
  const reader = { value: new THREE.Vector2(1e4, 1e4) }, paint = sheetMat.onBeforeCompile;
  const beds = [s.at.poppies, s.at.reeds, s.at.tuft].map(([l, t, r, b]) =>
    `(uv.x >= ${l} && uv.x <= ${r} && uv.y >= ${t} && uv.y <= ${b})`).join(' || ');
  sheetMat.onBeforeCompile = function (shader, r) {
    paint.call(this, shader, r); shader.uniforms.reader = reader;
    shader.vertexShader = 'uniform vec2 reader;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       if (distance((modelMatrix * vec4(position,1.)).xz, reader) < 2.4 && (${beds})) transformed.y -= 2.;`);
  };
  sheetMat.customProgramCacheKey = () => 'meadow ' + beds;
  const trainMat = lean(train.map, { alphaTest: .5 }); trainMat.name = 'plain train'; sheetMat.name = 'plain sheet'; plain.name = 'plain plain'; none.name = 'plain hull';
  yield;
  const mat = { sheet: sheetMat, train: trainMat, plain, none, ...crop(field()) };
  const pictures = {
    stalk: () => stalks(), tile: () => PICTURES.roof(), track: () => track(), dust: () => dust(), road: () => dust(true),
    stubble: () => stubble(), grass: () => grass(), gravel: () => gravel(C.gravel), pave: () => setts(C.pave, 16, 16), flag: () => setts(C.pave, 32, 16, tones(C.pave, .93, .975, 1, 1.02), 2),
    water: () => water(), brick: () => brick(), stone: () => stone(), plaster: () => plaster(), plank: () => plank(), leaves: () => leaves()
  };
  for (const [key, f] of Object.entries(pictures)) { yield; mat[key] = rep(f(), key); }
  /* What lies on the ground is painted last, and the upper layers of it before the lower ones: a dot that is behind a house, a wagon or a flag is then not painted at all (built.js, renderOrder). */
  ['pave', 'flag', 'track', 'road', 'dust', 'grass', 'field', 'stalk', 'gravel', 'stubble', 'water'].forEach((n, i) => { mat[n].userData.order = 1 + i / 20; }); mat.beyond.userData.order = mat.field.userData.order;
  return { at: s.at, on: train.at, mat, reader: reader.value, wind(time) { mat.water.map.offset.x = Math.floor(time * 5) / 5 * .035; } };
}

/** The sheet that is the wheat from far: its picture times the light of its corners, and nothing else that three.js would ask (lean() in engine/batch.js: half the price where there is
    no graphics card). Wind goes over it in gusts, a few steps a second: a light crest where the ears bow, a darker wake behind it, in patches that come from the west. Where the tufts
    stand (createWheat) it is open, and goes in the squares of its own picture at the rim: how early each of them goes is written beside its colour. Seen from below too, by a lens that
    stands in the wheat. Its uniforms are the tufts' own.
    → { field, beyond }: beyond is the same for the fields behind the ditch, where nobody ever walks: it never opens, and under it there is no ground. It is painted with the far country and has its kind of depth (placedFar() in
    land/country.js), so that trees, houses and hills which stand before a field are before it. */
function crop(picture) {
  const w = picture.width, h = picture.height, from = picture.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, d = new Uint8Array(w * h * 4), BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  /* a canvas begins at the top, a list of numbers at the bottom */
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (j * w + i) * 4, b = ((h - 1 - j) * w + i) * 4; d[b] = from[a]; d[b + 1] = from[a + 1]; d[b + 2] = from[a + 2]; d[b + 3] = 128 + Math.round(127 * (BAYER[(j & 3) * 4 + (i & 3)] + .5) / 16); }
  const map = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.UnsignedByteType); map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapLinearFilter; map.generateMipmaps = true; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.needsUpdate = true;
  const sheet = (name, opens, far = false) => new THREE.ShaderMaterial({
    name, side: opens ? THREE.DoubleSide : THREE.FrontSide, uniforms: { map: { value: map }, uHole: { value: new THREE.Vector3(0, 0, 1e3) }, uGust: { value: new THREE.Vector2() } },
    vertexShader: `uniform vec3 uHole; uniform vec2 uGust; attribute vec3 color; varying vec2 vUv, vHole, vGust; varying vec3 vTint;
      void main() { vUv = uv; vTint = color; ${opens ? 'vHole = (position.xz - uHole.xy) * uHole.z;' : ''} vGust = vec2(dot(position.xz, vec2(${WIND.a[0]}, ${WIND.a[1]})), dot(position.xz, vec2(${WIND.b[0]}, ${WIND.b[1]}))) - uGust; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); ${far ? 'gl_Position.z = gl_Position.w - .8;' : ''} }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv, vHole, vGust; varying vec3 vTint;
      void main() { vec4 c = texture2D(map, vUv); ${opens ? 'if (dot(vHole, vHole) < c.a * .96 + .04) discard;' : ''} vec2 g = fract(vGust); gl_FragColor = vec4(c.rgb * vTint * (1. + (.09 * step(g.x, .16) - .05 * step(.86, g.x)) * step(g.y, .6)), 1.); }`
  });
  return { field: sheet('plain field', true), beyond: sheet('plain beyond', false, true) };
}

/* ---------- Wheat that moves ---------- */
/** Along every edge of a field stand ears, in rows one behind the other, and the gusts that go over the sheet bow them as they pass, a few times a second, in steps. Round whoever
    walks in the wheat stand real ears (engine/tufts.js), with a finer picture of their own: there these rows, the sheet and its sides go away, and the tufts are what answers him. */
export function createWheat(rows, { mat, grows, light, y = 1, lid = .8, on }) {
  const map = texture(ears()), q = dice(3);
  /* Dot for dot: near the lens every ear stays one, however flat a card lies. Where they sink into the sheet they take on its colour: that of the wheat, in the light on what lies
     flat. And the ground between the stalks is that colour in the dark, or nearly that colour for whoever looks down on it from above. */
  const gold = bake([0, 1, 0], [0, y + lid, 0]).map((v, i) => v * parseInt(C.wheat.slice(1 + i * 2, 3 + i * 2), 16) / 255);
  const tufts = createTufts({ map: { picture: texture(heads(), { mips: false }), across: 1.3, up: .35 }, grows, light, y, lid, far: gold, floor: { dark: gold.map((v, i) => v * [.68, .6, .56][i]), light: gold.map(v => v * .94) }, tall: 1.06, head: .35, stem: C.stalk, chaff: [C.sun, C.ear, C.wheat], on });
  const s = shape(tri => {
    for (const [x0, z0, x1, z1, tall = 1, y = 1] of rows) {
      const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 7)), u = q() * 5;
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, p = [x0 + (x1 - x0) * a, z0 + (z1 - z0) * a], r = [x0 + (x1 - x0) * b, z0 + (z1 - z0) * b]; tri([p[0], y, p[1], u + a * l / 2.1, 0], [r[0], y, r[1], u + b * l / 2.1, 0], [r[0], y + tall, r[1], u + b * l / 2.1, 1]); tri([p[0], y, p[1], u + a * l / 2.1, 0], [r[0], y + tall, r[1], u + b * l / 2.1, 1], [p[0], y + tall, p[1], u + a * l / 2.1, 1]); }
    }
  }, { flat: true });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2));
  const clock = { value: 0 }, material = new THREE.ShaderMaterial({
    name: 'plain wheat', side: THREE.DoubleSide, uniforms: { map: { value: map }, gust: tufts.gust, uWind: clock, uShade: { value: null }, uArea: { value: new THREE.Vector4() } },
    vertexShader: `uniform vec2 gust; uniform float uWind; varying vec2 vUv;
      #ifdef SHADED
        uniform vec4 uArea; varying vec2 vAt;
      #endif
      void main() {
        vec2 at = position.xz, g = ${GUSTS()}; vUv = uv;
        #ifdef SHADED
          vAt = vec2((at.x - uArea.x) * uArea.z, 1. - (at.y - uArea.y) * uArea.w);
        #endif
        float blows = max(1. - smoothstep(.1, .2, g.x), smoothstep(.7, 1., g.x)) * smoothstep(0., .08, g.y) * (1. - smoothstep(.52, .6, g.y)), sway = sin(uWind * 2.3 + position.x * .9 + position.z * 1.3) * .06;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(${WIND.to[0]} * .24 * blows + sway, -.06 * blows, ${WIND.to[1]} * .24 * blows + sway * .4) * uv.y, 1.);
      }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv;
      #ifdef SHADED
        uniform sampler2D uShade; varying vec2 vAt;
      #endif
      void main() {
        vec4 c = texture2D(map, vUv); if (c.a < .5) discard;
        #ifdef SHADED
          if (texture2D(uShade, vAt).r > .5) c.rgb = c.rgb * .64 + vec3(.072, .056, .175);
        #endif
        gl_FragColor = vec4(c.rgb, 1.);
      }`
  });
  tufts.opens(material, { inner: .6, squares: false }); tufts.opens(mat.stalk, { inner: .6, squares: false });   /* at one line, which costs every dot of them least: the tufts that stand there instead come one by one, and hide it */
  mat.field.uniforms.uHole = tufts.hole; mat.field.uniforms.uGust = mat.beyond.uniforms.uGust = tufts.gust;
  const mesh = new THREE.Mesh(g, material);
  mesh.name = 'plain wheat'; mesh.matrixAutoUpdate = false; mesh.frustumCulled = false;
  return { mesh, tufts,
    /** The picture of the shadows (createShade) and where it begins. These ears stand upright, so no shadow is laid on them: round a field in the shade of a house they were a bright yellow rim. It has just the colour of the shadow that lies on the sheet. */
    shade(picture, x0, z0) { material.uniforms.uShade.value = picture; material.uniforms.uArea.value.set(x0, z0, PX / picture.image.width, PX / picture.image.height); material.defines = { ...material.defines, SHADED: '' }; material.needsUpdate = true; },
    tick(dt, time, crowd, camera, reading) { clock.value = Math.floor(time * 8) / 8; tufts.update(dt, time, crowd, camera, reading); } };
}

/* ---------- What shines and what rises ---------- */
/** Round points: list → attributes of so many numbers each. They are measured in lines of the picture, so they look the same on every screen. */
function dots(name, n, sizes, material) {
  const g = new THREE.BufferGeometry(), a = Object.fromEntries(Object.entries({ position: 3, ...sizes }).map(([k, w]) => { const t = new THREE.BufferAttribute(new Float32Array(n * w), w); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, t); return [k, t]; }));
  const lines = { value: 360 }, mesh = new THREE.Points(g, new THREE.ShaderMaterial({ ...material, uniforms: { lines } })); mesh.name = name; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.onBeforeRender = r => { lines.value = r.domElement.height; };
  return { mesh, a };
}
export function createGlow(n) {
  const { mesh, a } = dots('glow', n, { tone: 3, more: 2 }, { transparent: true, depthWrite: false,
    vertexShader: 'attribute vec3 tone; attribute vec2 more; uniform float lines; varying vec3 c; void main() { vec4 e = modelViewMatrix * vec4(position, 1.); e.z += .5; vec4 p = projectionMatrix * e; c = tone; gl_Position = more.x > 0. ? p : vec4(9., 9., 9., 1.); gl_PointSize = max(lines * more.y, more.x * projectionMatrix[1][1] * lines / p.w); }',
    fragmentShader: 'varying vec3 c; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(c, d < .36 ? .62 : d < .66 ? .34 : .14); }' }), colour = new THREE.Color();
  return { mesh, set(i, { x, y, z, r, least = 0, colour: c, on = true }) { a.position.setXYZ(i, x, y, z); colour.set(c); a.tone.setXYZ(i, colour.r, colour.g, colour.b); a.more.setXY(i, on ? r : 0, least); for (const t of Object.values(a)) t.needsUpdate = true; } };
}
export function createSteam(n) {
  const { mesh, a } = dots('steam', n, { more: 3 }, {
    vertexShader: 'attribute vec3 more; uniform float lines; varying float old, light; void main() { vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); old = more.y; light = more.z; gl_Position = more.x > 0. ? p : vec4(9., 9., 9., 1.); gl_PointSize = more.x * projectionMatrix[1][1] * lines / p.w; }',
    fragmentShader: `varying float old, light; void main() { vec2 q = gl_PointCoord - .5, p = mod(floor(gl_FragCoord.xy), 2.); if (length(q) > .5 || old > .42 + .14 * (p.x + 2. * abs(p.x - p.y) + 1.)) discard;
      float lit = dot(q, vec2(-.55, -.83)); gl_FragColor = vec4((lit > .06 ? vec3(1., .965, .9) : lit > -.2 ? vec3(.965, .87, .78) : vec3(.87, .74, .7)) * light, 1.); }` });
  for (let i = 0; i < n; i++) a.more.setX(i, 0);
  return { mesh, set(i, x, y, z, size, old, light = 1) { a.position.setXYZ(i, x, y, z); a.more.setXYZ(i, size, old, light); a.position.needsUpdate = a.more.needsUpdate = true; } };
}

/* ---------- Shadows ---------- */
const PX = 2, LONG = 2.1;   /* pixels of shadow for a metre of ground · metres of shadow for a metre of height: the sun stands 25° over the west */
/** Every shadow of the place as one picture: long, to the east, violet, with a ragged edge of squares. It lies on whatever heightAt(x, z) says is there:
    the ground, a platform, the top of the wheat. cell: metres of one square of it, as the wheat is cut. */
export function createShade(casts, { area, heightAt = () => 1, most = 26, cell = 2 }) {
  const [x0, x1, z0, z1] = area, w = Math.ceil((x1 - x0) * PX), h = Math.ceil((z1 - z0) * PX), c = sheet(w, h), g = c.getContext('2d', { willReadFrequently: true });
  const X = x => (x - x0) * PX, Z = z => (z - z0) * PX, poly = pts => { g.beginPath(); pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Z(z))); g.closePath(); g.fill(); };
  g.fillStyle = '#000';
  for (const s of casts) {
    const l = Math.min(s.most ?? most, s.h * LONG);
    if (s.box) {
      const [a, b, e, f] = s.box, top = Math.min(s.most ?? most, (s.top ?? s.h) * LONG), m = (e + f) / 2;
      poly(s.ridge === 'x' ? [[a, e], [b, e], [b + l, e], [b + top, m], [b + l, f], [b, f], [a, f]] : [[a, e], [b, e], [b + (s.ridge === 'z' ? top : l), e], [b + (s.ridge === 'z' ? top : l), f], [b, f], [a, f]]);
    }
    if (s.round) { const [x, z, r] = s.round; poly([[x, z - r], [x + l, z - r * .8], [x + l + r * .7, z], [x + l, z + r * .8], [x, z + r]]); g.beginPath(); g.arc(X(x), Z(z), r * PX, 0, TAU); g.fill(); }
    if (s.crown) { const [x, z, r] = s.crown, from = (s.from ?? s.h * .3) * LONG, mid = (from + l) / 2; g.fillRect(X(x), Z(z) - .5, from * PX, 1.2); g.beginPath(); g.ellipse(X(x + mid), Z(z), Math.max(r, (l - from) / 2) * PX, r * PX, 0, 0, TAU); g.fill(); }
  }
  g.globalCompositeOperation = 'destination-out';
  for (const s of casts) if (s.clear) { const [a, b, e, f] = s.clear; g.fillRect(X(a), Z(e), (b - a) * PX, (f - e) * PX); }
  /* Hard squares. What the brush left half dark is dark on every second square, like the shadows of the yard. */
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4 + 3, a = d[k]; d[k] = a > 200 || a > 40 && (i + j) % 2 === 0 ? 255 : 0; }
  /* The ink was black everywhere. Keep just its coverage, one byte at the original resolution. */
  const alpha = new Uint8Array(w * h);
  for (let i = 0; i < alpha.length; i++) alpha[i] = d[4 * i + 3];
  const dark = (i, j) => i >= 0 && j >= 0 && i < w && j < h && alpha[j * w + i] > 127;
  const map = new THREE.DataTexture(alpha, w, h, THREE.RedFormat); map.flipY = true; map.needsUpdate = true; map.name = 'plain shade'; map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false;
  /* Only the squares that have a shadow in them are drawn, each at the height of what it falls on. */
  const pos = [], uv = [], n = cell * PX, any = (i, j) => { for (let b = j; b < Math.min(h, j + n); b++) for (let a = i; a < Math.min(w, i + n); a++) if (dark(a, b)) return true; return false; };
  const strip = (i0, i1, j, y) => { const j1 = Math.min(h, j + n); for (const [a, b] of [[i0, j1], [i1, j1], [i1, j], [i0, j1], [i1, j], [i0, j]]) { pos.push(x0 + a / PX, y, z0 + b / PX); uv.push(a / w, 1 - b / h); } };
  /* Shadows are long from west to east: squares in a row that lie at one height are one strip. */
  for (let j = 0; j < h; j += n) { let from = -1, y0 = 0; for (let i = 0; i <= w; i += n) { const on = i < w && any(i, j), y = on ? heightAt(x0 + (i + n / 2) / PX, z0 + (j + n / 2) / PX) + .014 : 0; if (from >= 0 && (!on || y !== y0)) { strip(from, Math.min(w, i), j, y0); from = -1; } if (on && from < 0) { from = i; y0 = y; } } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ alphaMap: map, color: 0, transparent: true, opacity: .36, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  mesh.material.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <alphamap_fragment>', 'diffuseColor.a *= texture2D(alphaMap, vAlphaMapUv).r;'); };
  mesh.name = 'plain shade'; mesh.matrixAutoUpdate = false; mesh.renderOrder = 1;
  return { mesh, at: (x, z) => dark(Math.floor(X(x)), Math.floor(Z(z))) ? .62 : 1 };
}

export { tones };
