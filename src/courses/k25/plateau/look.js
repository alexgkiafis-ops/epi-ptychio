/* How the plateau looks (docs/places/plateau.md, 6): the blue of dusk. Frozen ground with dry grass, grey-blue slabs with hoar-frost, pale cut stone
   for the Archive, dark slate on the roofs, bronze on gates and machines, red on books, warm yellow on whatever burns. Here are the colours, the
   light that is baked into everything still, and the pictures of ground, slabs and slate. The sky, the sun and all that is far (the Tower, the
   peak, the quarry, the plain, the bay) are createCountry() of land/country.js, and the colours that other regions have too are its C.

     C                   the colours           bake(normal, position)   the light of the low sun in the west, in the air of the plateau (bakeAt)
     createLook() → { mat: { plain, ground, slab, slate, cut, rock, gravel, pale, plank, thin, sheet, thinSheet }, at, T, M }
                         cut … thinSheet, at, T: those of the mountain and the coast (mountain/look.js), M: the things of the mountain (mountain/props.js),
                         so that the upper station, a lamp, a pole or a lever is the same thing here as there */
import { flat } from '../../../engine/batch.js';
import { dice, texture } from '../../../engine/paint.js';
import { mix, paint, tones } from '../../../world/kit.js';
import { C as FAR, bakeAt } from '../land/country.js';
import { createLook as mountainLook } from '../mountain/look.js';
import { createProps as mountainProps } from '../mountain/props.js';

export const C = {
  ...FAR, ground: '#8d9cc0', earth: '#7b88ae', straw: '#aba17c', strawDark: '#8c8468', frost: '#e8eefc', slab: '#b3bdd8', kerb: '#8791b4',
  stone: '#d5d9ee', stoneDark: '#9aa2c6', slate: '#4a4f80', slateLight: '#666ca0', glass: '#2c3358', lit: '#ffd98a', shutter: '#3c5a8c', paper: '#f4ecd8', tarp: '#c9b48c', rope: '#7d6a52'
};
export { mix, tones };
export const bake = bakeAt('k25/plateau');

const rnd = dice(83);
const speck = (g, w, h, colours, n, long = 1) => { for (let i = 0; i < n; i++) { g.fillStyle = colours[Math.floor(rnd() * colours.length)]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1 + (rnd() < .3), long); } };
/** Frozen earth: blue-grey, trodden, with blades of dry grass and a breath of frost. */
function ground() {
  const T = [...tones(C.ground, .86, .94, 1, 1.07), C.straw, C.strawDark, mix(C.ground, C.frost, .55)];
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[2]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = T[Math.floor(rnd() * 4)]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 9, 2 + rnd() * 5, rnd() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 7; i++) { g.fillStyle = T[6]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 6, 1.5 + rnd() * 3, rnd() * 3, 0, 7); g.fill(); }
    speck(g, w, h, [T[4], T[4], T[5]], 90, 2); speck(g, w, h, [T[0], T[3]], 70);
  }, { grain: 5 });
}
/** The slabs of the road and the yards: large, grey-blue, each a little other than the next, frost in the joints. */
function slab() {
  const T = [...tones(C.slab, .8, .92, 1, 1.06), C.frost, C.kerb];
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[5]; g.fillRect(0, 0, w, h);
    for (let y = 0, r = 0; y < h; y += 16, r++) for (let x = r % 2 ? -12 : 0; x < w; x += 32) { g.fillStyle = T[1 + Math.floor(rnd() * 3)]; g.fillRect(x + 1, y + 1, 31, 15); if (rnd() < .5) { g.fillStyle = T[4]; g.fillRect(x + 1, y + 1, 31, 1); g.fillRect(x + 1 + Math.floor(rnd() * 8), y + 2, 6 + rnd() * 10, 1); } }
    speck(g, w, h, [T[0], T[4]], 50);
  }, { grain: 4 });
}
/** Slate on a roof: rows of dark scales. */
function slate() {
  const T = tones(C.slate, .78, .9, 1, 1.18);
  return paint(32, 32, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let y = 0, r = 0; y < h; y += 8, r++) { g.fillStyle = T[0]; g.fillRect(0, y + 7, w, 1); for (let x = r % 2 ? 4 : 0; x < w; x += 8) { g.fillStyle = T[1 + Math.floor(rnd() * 3)]; g.fillRect(x, y, 7, 7); g.fillStyle = T[0]; g.fillRect(x + 7, y, 1, 7); } } }, { grain: 5 });
}

let look = null;
export function createLook() {
  if (look) return look;
  const mountain = mountainLook(), rep = (c, name) => { const m = flat(texture(c)); m.name = `plateau ${name}`; return m; };
  return look = { at: mountain.at, T: mountain.T, M: mountainProps(), mat: { ...mountain.mat, ground: rep(ground(), 'ground'), slab: rep(slab(), 'slab'), slate: rep(slate(), 'slate') } };
}
