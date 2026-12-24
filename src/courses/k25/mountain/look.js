/* How the mountain looks (docs/places/mountain.md, 4): violet. The rock goes from #6b4f8f in the shade to #b79ad6 in the light, cut stone is
   almost white, the machines are bronze, books and the tops of the lift towers are red. Here are the colours, the light that is baked into
   everything still, and the pictures of rock and stone. The sky, the sun and all that is far (the plateau, the Tower, the peak, the plain, the bay)
   are createCountry() of land/country.js, and the colours that other regions have too are its C. room.js and props.js build with it.

     C                   the colours           bake(normal, position)   the light of the low sun in the west, in the air of the mountain (bakeAt)
     createLook() → { mat: { plain, rock, cut, gravel, plank, pale, thin, sheet, thinSheet }, at, T }   at, T: the sheet and the things of the coast
                         (coast/look.js, coast/props.js), so that a lamp, a pole or a lever is the same thing here as there */
import { flat } from '../../../engine/batch.js';
import { dice, texture } from '../../../engine/paint.js';
import { mix, paint, tones } from '../../../world/kit.js';
import { createLook as coastLook } from '../coast/look.js';
import { createProps as coastProps } from '../coast/props.js';
import { C as FAR, bakeAt } from '../land/country.js';

export const C = {
  ...FAR, gravel: '#ae97c9', dust: '#e9dcee', rope: '#d9b98a', pineDark: '#44705a', glass: '#3b3a5c'
};
export { mix, tones };
export const bake = bakeAt('k25/mountain');

/* ---------- Pictures ---------- */
const rnd = dice(57);
const speck = (g, w, h, colours, n) => { for (let i = 0; i < n; i++) { g.fillStyle = colours[Math.floor(rnd() * colours.length)]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1 + (rnd() < .3), 1); } };
/** Rock as the saw left it: long level beds, a few cracks that go down, a lighter seam. */
function rock() {
  const T = tones(C.rock, .78, .9, 1, 1.12);
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[2]; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) { g.fillStyle = T[1 + Math.floor(rnd() * 2.4)]; g.fillRect(0, y, w, 7); g.fillStyle = T[0]; g.fillRect(0, y + 7, w, 1); for (let n = 0; n < 2; n++) g.fillRect(Math.floor(rnd() * w), y, 1, 7); }
    g.fillStyle = T[3]; g.fillRect(0, 24, w, 1); g.fillRect(0, 49, w, 1); speck(g, w, h, [T[1], T[3]], 60);
  }, { grain: 7 });
}
/** The floor of the quarry: trodden rock with chips of stone. */
function gravel() {
  const T = tones(C.gravel, .82, .92, 1, 1.08);
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { g.fillStyle = T[1 + Math.floor(rnd() * 3)]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 8, 2 + rnd() * 4, rnd() * 3, 0, 7); g.fill(); } speck(g, w, h, [T[0], T[3], T[3]], 150); }, { grain: 6 });
}
/** Cut stone laid as a floor or a wall: large pale blocks. */
function cut() {
  const T = tones(C.cut, .78, .9, .97, 1);
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[1]; g.fillRect(0, 0, w, h);
    for (let y = 0, r = 0; y < h; y += 16, r++) for (let x = r % 2 ? -16 : 0; x < w; x += 32) { g.fillStyle = T[2 + (rnd() < .5 ? 1 : 0)]; g.fillRect(x + 1, y + 1, 31, 15); }
    speck(g, w, h, [T[1]], 40);
  }, { grain: 4 });
}
/** Swept pale stone, for the floor of a machine. */
function pale() {
  const T = tones('#efe2f2', .9, .96, 1, 1.03);
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let i = 0; i < 24; i++) { g.fillStyle = T[1 + Math.floor(rnd() * 3)]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 7, 2 + rnd() * 4, rnd() * 3, 0, 7); g.fill(); } speck(g, w, h, [T[0], T[3]], 36); }, { grain: 4 });
}
function plank() {
  const T = tones(C.wood, .6, .8, 1, 1.15);
  return paint(32, 32, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = T[0]; g.fillRect(x, 0, 1, h); g.fillStyle = T[x % 16 ? 3 : 1]; g.fillRect(x + 2, 0, 2, h); } speck(g, w, h, [T[1], T[0]], 24); }, { grain: 8 });
}

/** Thin things do not stop the camera: nearer to the lens than GONE they are not drawn, and up to WHOLE they come in squares (as on the coast). */
const GONE = 2.3, WHOLE = 3.7;
function thin(material) {
  material.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAway;').replace('#include <project_vertex>', '#include <project_vertex>\nvAway = -mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAway;\nfloat grid(vec2 p) { p = floor(mod(p, 4.)); vec2 a = mod(p, 2.), b = floor(p * .5); return (mod(2. * a.x + 3. * a.y, 4.) * 4. + mod(2. * b.x + 3. * b.y, 4.) + .5) / 16.; }')
      .replace('void main() {', `void main() {\nif ((vAway - ${GONE}) / ${(WHOLE - GONE).toFixed(2)} < grid(gl_FragCoord.xy)) discard;`);
  };
  material.customProgramCacheKey = () => 'mountain thin';
  return material;
}

let look = null;
export function createLook() {
  if (look) return look;
  const coast = coastLook(), rep = (c, name) => { const m = flat(texture(c)); m.name = `mountain ${name}`; return m; }, plain = flat();
  plain.name = 'mountain plain';
  return look = { at: coast.at, T: coastProps(coast.at),
    mat: { plain, rock: rep(rock(), 'rock'), cut: rep(cut(), 'cut'), gravel: rep(gravel(), 'gravel'), pale: rep(pale(), 'pale'), plank: rep(plank(), 'plank'), thin: thin(flat()), sheet: coast.mat.sheet, thinSheet: coast.mat.thinSheet } };
}
