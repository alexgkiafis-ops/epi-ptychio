/* How the cape of the tower looks (docs/places/tower.md, 3): deep blue. The sky goes from dark blue down to red, the sun stands half in the sea
   due west and is red, and everything between it and whoever arrives is nearly a shadow: dark stone with a warm edge where the sun reaches it,
   bronze on the machines, white on the ribbons, red books. Colours, the baked light and the few pictures. The sky, the sun, the sea and all that is far are land/country.js.

     C                 the colours            bake(normal, position)   the light of a red sun that stands low in the west, for batch()
     createLook() → { mat: { plain, wall, flag, rock }, night(k) }   night: every still thing gets darker and bluer, at no cost */
import * as THREE from 'three';
import { flat } from '../../../engine/batch.js';
import { dice, sheet, texture } from '../../../engine/paint.js';
import { paint, tones } from '../../../world/kit.js';

export const C = {
  top: '#1d2a5c', low: '#c8452e', sun: '#e2452b', sunCore: '#f4643a', sea: '#1c2558', seaLight: '#34408a', far: '#222b66', gold: '#ff8a52',
  stone: '#b4aecb', dark: '#8c88ad', rock: '#8a84a6', flag: '#c9c4dd', bronze: '#f0b23c', white: '#fff4e2', red: '#e0483a', ink: '#0b0d24',
  wood: '#a99ab0', glass: '#59608f', glow: '#ffe9a0', yes: '#8dff9a', no: '#ff8a7a', unknown: '#ffe28a', plateau: '#5d6fa8', mountain: '#5a3f86', plain: '#b98a54', coast: '#c8705f'
};
/* ---------- Light ---------- */
const SHADE = [.42, .42, .68], ROOF = [.3, .28, .28], WEST = [.92, .46, .26];
/** What looks at the sun glows red, what looks up is the blue of the sky, the rest is shadow. Low down it is darker still. */
export function bake([nx, ny], [, y]) {
  const west = Math.max(0, -nx) ** .8, up = Math.max(0, ny), low = .86 + .14 * Math.min(1, Math.max(0, y) / 3);
  return SHADE.map((v, i) => (v * (1 - .6 * west) + ROOF[i] * up + WEST[i] * west) * low);
}

/* ---------- Pictures ---------- */
const rnd = dice(57);
function stones(colour, sx, sy, grain = 7) {
  const T = tones(colour, .7, .86, 1, 1.08);
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[0]; g.fillRect(0, 0, w, h);
    for (let y = 0, r = 0; y < h; y += sy, r++) for (let x = r % 2 ? -sx / 2 : 0; x < w; x += sx) { g.fillStyle = T[1 + Math.floor(rnd() * 2.7)]; g.fillRect(x + 1, y + 1, sx - 1, sy - 1); }
  }, { grain });
}
function crag() {
  const T = tones(C.rock, .62, .8, 1, 1.1);
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { g.fillStyle = T[Math.floor(rnd() * 4)]; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 12, y + rnd() * 4); g.lineTo(x + rnd() * 8, y + 5 + rnd() * 9); g.fill(); } }, { grain: 7 });
}

export function createLook() {
  const rep = (c, name) => { const m = flat(texture(c)); m.name = name; return m; };
  const mat = { plain: flat(), wall: rep(stones(C.stone, 16, 8), 'tower wall'), flag: rep(stones(C.flag, 16, 16, 5), 'tower flags'), rock: rep(crag(), 'tower rock') };
  mat.plain.name = 'tower plain';
  const day = new THREE.Color('#ffffff'), dark = new THREE.Color('#5a6cb4');
  return { mat, night(k) { for (const m of Object.values(mat)) m.color.copy(day).lerp(dark, k); } };
}
