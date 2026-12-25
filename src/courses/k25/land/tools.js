/* What the standing machines have in common (reel.js, bench.js, twin.js, punch.js, lever.js): where a thing stands, parts with a black outline, soft
   movement, a lamp, paper, a light that blinks. For the files of this folder.
     stand({ x, y, z }, face) → { group, world(x, y, z) → { x, y, z }, solid(x, z, w, d, h, o), face }     local z is towards the reader, x to his right */
import { detail } from '../../../engine/pace.js';
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { INK } from '../../../engine/ink.js';
import { turned } from '../../../engine/physics.js';
import { broken, lay } from '../../../engine/writing.js';
import { block, loft, placed, pose } from '../../../engine/shapes.js';

/** The colours of whatever people made in this country. Brass is what one touches, red is only what is to blame. */
export const C = { brass: '#e0a336', dark: '#8a5a24', iron: '#3a3f63', steel: '#565d8c', wood: '#7a4c33', plank: '#a06a44', cream: '#fff0c8', white: '#fffaea', hot: '#ffd21f', bad: '#ff6a4a', slate: '#2b3157', dim: '#8b8fb0' };
/** One for each line of a table, always in this order: on the table, on the ribbon, on the board of a queue. */
export const PIECES = ['#ffd58a', '#a9def5', '#c6eda0', '#f2c0ea', '#ffc0a6', '#d6cdf8'];
export const FINE = 130;

export const ease = (now, to, dt, speed) => { const v = now + (to - now) * (1 - Math.exp(-dt * speed)); return Math.abs(v - to) < .002 ? to : v; };
const shade = ([, ny, nz]) => { const k = .76 + .24 * Math.max(0, ny) + .08 * nz; return [k, k * .98, k * 1.03]; };
export const bar = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 0, skip });
/** Parts [shape, colour, options] as one thing with a black outline. */
export function thing(parts, line = .022) { const b = batch(shade), m = flat(); for (const [s, tint, o] of parts) b.add(s, m, { tint, line: true, ...o }); return b.build({ line }); }
/** One that moves by itself: batch() gives things that stand still. */
export const moving = (parts, line) => { const g = new THREE.Group(); g.add(thing(parts, line)); return g; };
/** A rod from one point to another, for spokes and arms. */
export const knob = (x, y, z, r) => loft([[y - r, r * .5], [y - r * .4, r], [y + r * .4, r], [y + r, r * .5]].map(([h, w]) => [h, w, w, x, z]), 8);
export const lying = (s, x, y, z, rx = Math.PI / 2, ry = 0) => placed(s, pose(x, y, z, ry, 1, rx));

export function stand({ x = 0, y = 0, z = 0 }, face = 0) {
  const group = new THREE.Group(), sin = Math.sin(face), cos = Math.cos(face);
  group.position.set(x, y, z); group.rotation.y = face;
  const world = (a, up, b) => ({ x: x + a * cos + b * sin, y: y + up, z: z - a * sin + b * cos });
  return { group, face, world, solid: (a, b, w, d, h, o = {}) => { const p = world(a, 0, b); return turned(p.x, p.z, w, d, face, y + (o.up ?? 0), y + h, { cam: false, ...o }); } };
}

/** Paper, wood or slate with words on it. */
export const sheet = (game, on, o) => game.writing({ on, face: 0, fine: FINE, ink: INK, ...o });

/** Words in a box, broken into lines, as large as they fit. For draw() of a writing. */
export function fitted(p, text, x, y, { wide, high, most = .3, ink = INK }) {
  const width = (t, size) => { p.g.font = '700 64px Zero, Handjet, Commissioner, sans-serif'; return p.g.measureText(t).width * size / 64; };
  let size = most, lines;
  for (; size > .06; size *= .96) { lines = broken(text, size, wide, width); if (lines.length * size * 1.08 <= high && Math.max(...lines.map(l => lay(l, size, width).w)) <= wide) break; }
  p.text(lines.join('\n'), x, y, { size, ink });
  return size;
}

/** One line with round brackets, which the letters of the game draw nearly square. For the moves and the pieces of a ribbon. */
export function rounded(p, text, x, y, { size = .3, wide = Infinity, ink = INK }) {
  const width = (t, z) => { p.g.font = '700 64px Zero, Handjet, Commissioner, sans-serif'; return p.g.measureText(t).width * z / 64; }, bits = text.split(/([()])/).filter(Boolean), B = .27;
  const all = bits.reduce((w, t) => w + (t === '(' || t === ')' ? B : lay(t, 1, width).w), 0);
  size = Math.min(size, wide / all);
  let at = x - all * size / 2;
  for (const t of bits) {
    if (t !== '(' && t !== ')') { const lead = t.length - t.trimStart().length; p.text(t.trim(), at + (lead ? width(' '.repeat(lead), size) : 0), y, { size, ink, align: 'left' }); at += lay(t, size, width).w; continue; }
    const h = size * .44, r = size * .62, s = t === '(' ? 1 : -1, a = Math.asin(h / r), c = at + B * size / 2 + s * (r * (1 + Math.cos(a)) / 2);
    p.line(Array.from({ length: 9 }, (_, i) => { const b = -a + 2 * a * i / 8; return [c - s * r * Math.cos(b), y + r * Math.sin(b)]; }), { line: size * .1, ink });
    at += B * size;
  }
}

/** A lamp with a word on it, that burns or does not. y: its middle. → { light(yes), update(dt, time) } */
const GLOW = 'uniform vec3 tint; uniform float much; varying vec2 p; void main() { float k = max(0., 1. - length(p)); gl_FragColor = vec4(tint * k * k * much, 1.); }';
export function lamp(game, on, { x = 0, y = 0, z = 0, w = .8, h = .4, words, yes = true }) {
  const [off, lit, dull] = yes ? ['#24402f', '#8dff9a', '#6f9c7c'] : ['#4b2230', '#ff7a5c', '#a8707a'];
  const s = sheet(game, on, { at: { x, y, z }, w, h, ground: off, draw: p => p.text(words, w / 2, h / 2, { size: h * .95, ink: dull, wide: w * .9 }) });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.4, h * 3.6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tint: { value: new THREE.Color(lit) }, much: { value: 0 } }, vertexShader: 'varying vec2 p; void main() { p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: GLOW }));
  halo.position.set(x, y, z + .05); halo.renderOrder = 4; halo.visible = false; on.add(halo);
  let burns = false;
  return {
    get burns() { return burns; },
    light(now) { now = !!now; if (now === burns) return; burns = now; halo.visible = now; s.draw(p => { p.box(0, 0, w, h, { line: 0, fill: now ? lit : off }); p.text(words, w / 2, h / 2, { size: h * .95, ink: now ? INK : dull, wide: w * .9 }); }); },
    update(dt, time) { if (burns) halo.material.uniforms.much.value = .5 + .1 * Math.sin(time * 5); }
  };
}
/** Distance for drawing the small parts of a machine. A floor up or down counts twice: from there he cannot read it anyway. */
export const away = (who, at) => who ? Math.hypot(who.x - at.x, who.z - at.z, 2 * ((who.y ?? 0) - (at.y ?? 0))) / detail.reach : 0;
/** What blinks until the player has done it: 0 to 1. */
export const pulse = time => .5 + .5 * Math.sin(time * 6);
export { INK, THREE };
