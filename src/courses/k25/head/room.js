/* Inside a head (docs/places/opening.md 2.5): a dome over nothing, the face seen from behind, and a mind laid out as discs,
   bridges, reels and keys. Only the look: no solids, no spots, no labels, no rules. head/index.js decides what happens and asks
   for it here; where things stand comes from plan() of play.js, so the picture and the game cannot disagree.
   The face is north: you land on the first disc, the southernmost, with the eyes in front of you.
   The letter a is ochre and the letter b pale blue here too, as on the envelopes: reels, plates and the edges of the planks.

     HEAD                        numbers of 2.5: dome, eye, mouth, disc, and the two pictures (cams)
     headRoom() → {
       scene
       dress(scheme, view)       whose head: 'plum' (Voula) or 'paper' (the new one), and what the eyes look out on: 'landing' | 'hall' | 'class'
       slices(n) / slice(i, on)  seven slices of the dome, each turns warm yellow for a customer that got through (3.5)
       bright(k)                 the whole dome lights up, 0 … 1
       wall(k)                   the wall with the face: 0 near (z −8.5, eyes at y 1.5), 1 far (z −14.5, y 2.5), as FACE in play.js
       eyes.right                { at, under (where the word is written), over (where its stamp is), snow(on),
                                   stage: THREE.Group for a giant(): its origin is the floor in front of the door outside, +x to the right }
       eyes.left                 { at, slate: { x, y, z } where «w = bb» is written }
       mouth                     { at, glow(k) }: the letter slot from inside
                                 All these points are in the world and move with the wall: the same objects every time
       mind(door, m?)            builds the mind of this door from door.moods (id, at, face, rim) with nothing tied and nothing hung,
                                 and takes the one before away. → a mind
       trail(x, z)               a glowing footprint of the Thought, gone in 6 s
       update(dt, time)
     }
     A mind → {
       discs[id]                 { x, z, glow(k), pulse(on), colour(k) (0 pencil … 1 painted, bare wood only), want(on) (its hook blinks),
                                   key(null | 'hung' | 'locked' | 'fallen'), turn() (the key comes down, turns and goes up: await), swap(id) (two faces change places) }
       reel(from, letter)        { x, z, blink(0 | 1), screwed(on) }. One that has nothing tied blinks slowly by itself, blink(1) is fast
       bridge(from, letter)      { to (id | null), tie(to | null, secs = .5) await: it rolls out plank by plank, or back onto its reel,
                                   stub(on) one plank that leads nowhere, bar(k) 0 shut … 1 up, boing() the bar throws you back, lit(n) so many planks glow }
       rope(from, letter, to)    the rope from that reel to a point { x, y, z } (your beak), or null: let go
       thought                   the lantern on legs: { root, pose(wait | idle | walk | run | sleep | fall | point | ride), tint(colour), update(dt, time) }
       tube                      { x, y, z } the mouth of the pipe you fall out of, which is also the slide
       update(dt, time)   remove()
     } */
import * as THREE from 'three';
import { fill, sheet, texture } from '../../../engine/paint.js';
import { loft, shape } from '../../../engine/shapes.js';
import { TAU, card, crate, join, mix, pack, paint, pipe, tones, write } from '../../../world/kit.js';
import { C } from '../../../world/palette.js';
import { disc as round, portrait, puppet } from '../doors/look.js';
import { FACE, R, THICK, plan, stub } from './play.js';

export const HEAD = {
  dome: { r: 24, slices: 7 }, eye: { r: FACE.r, x: FACE.eye }, mouth: { w: 1.8, h: .45 }, disc: { r: R, thick: THICK, kerb: .25 }, plank: .8, key: { up: 2.6, tall: .7 }, tube: 2.5, floor: -30,
  cams: { near: { pitch: .35, reach: 5.5 }, far: { from: { x: 0, y: 6.5, z: 9.5 }, at: { x: 0, y: .6, z: -3.5 }, across: 13.5 }, tall: { from: { x: 0, y: 6.6, z: 9.8 }, at: { x: 0, y: .6, z: -3.5 }, across: 13.5 } }
};
const POSES = 16, D = Math.PI / 180, U = [0, 0, 1, 1], PLANKS = 22, STEP = .36;
const SCHEMES = {
  plum: { wall: '#6a2038', high: '#9a3a52', low: '#2a0c18', warm: '#f0b84a', line: '#7c2a44', glow: '#ffc9a0', wood: '#b8763e' },
  paper: { wall: '#3f78b8', high: '#6fa4dc', low: '#12283f', warm: '#f6cf5c', line: '#cfe4f6', glow: '#ffe08a', wood: '#d8b684' }
};
const INK = { a: '#e3b24c', b: '#9fd0e6' };

/** A ring that lies flat, y from 0 to h, between two radii: the kerb of a disc. */
const ringUp = (r0, r1, h, sides) => shape(tri => {
  const at = (i, r, y) => { const a = i / sides * TAU; return [Math.sin(a) * r, y, -Math.cos(a) * r, i / sides * 4 % 1 || (i ? 1 : 0), y ? 1 : 0]; };
  for (let i = 0; i < sides; i++) for (const [a, ya, b, yb] of [[r1, 0, r1, h], [r1, h, r0, h], [r0, h, r0, 0]]) { tri(at(i + 1, a, ya), at(i, a, ya), at(i, b, yb)); tri(at(i + 1, a, ya), at(i, b, yb), at(i + 1, b, yb)); }
});

let made = null;
function sheetOf() {
  if (made) return made;
  const rnd = (seed => () => (seed = seed * 16807 % 2147483647) / 2147483647)(57), P = {};
  const B = tones('#c9a03c', .45, .72, 1, 1.25), W = tones('#b8824a', .5, .72, .9, 1.1), petrol = tones('#2c6a74', .5, .72, .9, 1.06, 1.2), cream = '#e8dcb8';
  P.brass = paint(16, 16, B, (g, w, h) => { fill(g, w, h, B[3], B[2], B[1]); g.fillStyle = B[3]; g.fillRect(2, 2, 5, 1.4); }, { grain: 6 });
  P.plank = paint(32, 12, W, (g, w, h) => { fill(g, w, h, W[3], W[2]); g.fillStyle = W[1]; g.fillRect(0, h - 1.4, w, 1.4); g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h); for (let i = 0; i < 7; i++) g.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 6, 1); g.fillStyle = W[0]; g.fillRect(3, 5, 1.4, 1.4); g.fillRect(w - 5, 5, 1.4, 1.4); }, { grain: 7 });
  /* every third plank says which way: a bridge is walked one way only */
  P.arrow = paint(32, 12, [...W, '#fff6d8'], (g, w, h) => { fill(g, w, h, W[3], W[2]); g.fillStyle = W[1]; g.fillRect(0, h - 1.4, w, 1.4); g.fillStyle = '#fff6d8'; g.beginPath(); g.moveTo(16, 1.5); g.lineTo(23, 9.5); g.lineTo(19, 9.5); g.lineTo(16, 6); g.lineTo(13, 9.5); g.lineTo(9, 9.5); g.fill(); }, { grain: 5 });
  P.side = paint(16, 16, ['#3a2c34', '#5a4650', '#7a6470', '#221a22'], (g, w, h) => { fill(g, w, h, '#7a6470', '#5a4650', '#3a2c34', '#221a22'); }, { grain: 9 });
  P.kerb = paint(16, 8, ['#e8dcb8', '#b8ac8c', '#8a7e64', C.ink], (g, w, h) => { fill(g, w, h, '#e8dcb8', '#b8ac8c'); g.fillStyle = '#8a7e64'; g.fillRect(0, h - 1.4, w, 1.4); g.fillRect(7.5, 0, 1, h); }, { grain: 5 });
  P.post = paint(8, 16, W, (g, w, h) => { fill(g, w, h, W[2], W[1]); g.fillStyle = W[0]; g.fillRect(0, 0, 1, h); }, { grain: 6 });
  P.steel = paint(8, 8, ['#a9a4b0', '#6a6470', '#dedae6'], (g, w, h) => { fill(g, w, h, '#dedae6', '#a9a4b0'); g.fillStyle = '#6a6470'; g.fillRect(0, 3, w, 1.6); }, { grain: 4 });
  P.rope = paint(8, 8, ['#d8c08a', '#a8905a'], (g, w, h) => { fill(g, w, h, '#d8c08a', '#a8905a'); }, { grain: 8 });
  P.wound = paint(16, 16, W, (g, w, h) => { fill(g, w, h, W[3], W[1]); g.fillStyle = W[0]; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h); }, { grain: 7 });
  P.bar = paint(32, 8, [C.red, '#f6f1e4', '#a82418', '#cfc7b4'], (g, w, h) => { for (let x = -8; x < w + 8; x += 8) { g.fillStyle = C.red; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 4, h); g.lineTo(x + 8, 0); g.lineTo(x + 4, 0); g.fill(); g.fillStyle = '#f6f1e4'; g.beginPath(); g.moveTo(x + 4, h); g.lineTo(x + 8, h); g.lineTo(x + 12, 0); g.lineTo(x + 8, 0); g.fill(); } }, { grain: 3 });
  for (const [l, c] of Object.entries(INK)) {
    const T = tones(c, .6, .82, 1, 1.14);
    P[l] = paint(16, 16, [...T, C.ink], (g, w, h) => { fill(g, w, h, T[3], T[2]); g.fillStyle = T[0]; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1); g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h); }, { grain: 4, after: g => write(g, l, 4, 1, C.ink, { size: 20, weight: 700 }) });
    P['flange' + l] = paint(8, 8, T, (g, w, h) => fill(g, w, h, T[3], T[1]), { grain: 5 });
  }
  const glass = tones('#ffd76a', .6, .85, 1, 1.3);
  P.lantern = paint(16, 16, [...glass, '#fffbe8', C.ink], (g, w, h) => { fill(g, w, h, glass[3], '#fffbe8', glass[2], glass[1]); g.fillStyle = C.ink; for (const x of [0, 5, 10, 15]) g.fillRect(x, 0, 1, h); g.fillRect(4, 5, 2, 3); g.fillRect(10, 5, 2, 3); }, { grain: 3 });
  P.dark = paint(8, 8, [C.ink, '#3a2c24'], (g, w, h) => fill(g, w, h, '#3a2c24', C.ink), { grain: 3 });
  P.light = paint(8, 8, ['#fffbe8', '#ffe9a8'], (g, w, h) => fill(g, w, h, '#fffbe8', '#ffe9a8'), { grain: 3 });
  P.slate = paint(64, 24, ['#1f2a28', '#2c3a36', '#3f504a', '#8a6a42', '#5e4426'], (g, w, h) => { g.fillStyle = '#8a6a42'; g.fillRect(0, 0, w, h); g.fillStyle = '#5e4426'; g.fillRect(0, h - 2, w, 2); g.fillStyle = '#2c3a36'; g.fillRect(2, 2, w - 4, h - 4); g.fillStyle = '#3f504a'; g.globalAlpha = .6; g.beginPath(); g.ellipse(24, 11, 18, 5, -.1, 0, TAU); g.fill(); g.globalAlpha = 1; g.fillStyle = '#1f2a28'; g.fillRect(2, 2, w - 4, 1); }, { grain: 7 });
  for (let i = 0; i < 2; i++) P['snow' + i] = paint(32, 32, ['#e8e4f0', '#8a8694', '#2a2630', '#b8b4c4'], (g, w, h) => { for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { g.fillStyle = ['#e8e4f0', '#8a8694', '#2a2630', '#b8b4c4'][Math.floor(rnd() * 4)]; g.fillRect(x, y, 2, 2); } }, { grain: 0, over: 1 });
  /* what the eyes look out on: the place in front of the door, painted once */
  const out = (kind) => paint(128, 128, [...petrol, cream, '#ffd76a', '#fff6c8', '#16323a', '#c9a03c', '#5d7f7c', '#46605e', '#574a59', '#e7d0a9', '#2f5d48', '#ffb14a'], (g, w, h) => {
    if (kind === 'class') { fill(g, w, h, '#e7d0a9', '#e7d0a9', '#574a59'); g.fillStyle = '#2f5d48'; g.fillRect(20, 30, 70, 34); g.fillStyle = '#ffb14a'; g.fillRect(100, 20, 28, 50); g.fillStyle = '#fff6c8'; g.fillRect(104, 24, 20, 20); g.fillStyle = '#574a59'; g.fillRect(0, 86, w, h); g.fillStyle = '#ffd76a'; g.beginPath(); g.moveTo(128, 90); g.lineTo(60, 128); g.lineTo(128, 128); g.fill(); return; }
    fill(g, w, h, petrol[3], petrol[4], petrol[3]); g.fillStyle = petrol[2]; g.fillRect(0, 52, w, 40); g.fillStyle = petrol[1]; g.fillRect(0, 50, w, 2); g.fillStyle = '#16323a'; g.fillRect(0, 88, w, 4);
    for (let r = 0; r < 5; r++) for (let k = -1; k < 9; k++) { g.fillStyle = (r + k) % 2 ? '#5d7f7c' : '#46605e'; const y0 = 92 + r * r * 1.6 + r * 2, y1 = 92 + (r + 1) * (r + 1) * 1.6 + (r + 1) * 2, s0 = 14 + r * 5, s1 = 14 + (r + 1) * 5; g.beginPath(); g.moveTo(64 + (k - 4) * s0, y0); g.lineTo(64 + (k - 3) * s0, y0); g.lineTo(64 + (k - 3) * s1, y1); g.lineTo(64 + (k - 4) * s1, y1); g.fill(); }
    const lamp = g.createRadialGradient(64, 16, 1, 64, 16, 46); lamp.addColorStop(0, '#fff6c8'); lamp.addColorStop(.25, '#ffd76a'); lamp.addColorStop(1, 'rgba(255,215,106,0)'); g.fillStyle = lamp; g.globalAlpha = .7; g.fillRect(0, 0, w, 70); g.globalAlpha = 1;
    g.fillStyle = '#16323a'; g.fillRect(63.5, 0, 1, 12); g.fillStyle = '#fff6c8'; g.fillRect(62, 12, 4, 5);
    if (kind === 'landing') { for (let k = 0; k < 9; k++) { g.fillStyle = petrol[1]; g.fillRect(34 + k * 3, 84 - k * 6, 64 - k * 6, 6); g.fillStyle = '#c9a03c'; g.fillRect(34 + k * 3, 84 - k * 6, 64 - k * 6, 1.4); } g.fillStyle = cream; g.fillRect(36, 22, 56, 9); }
    else { g.fillStyle = '#16323a'; g.fillRect(8, 60, 34, 30); g.fillStyle = cream; g.fillRect(12, 50, 12, 10); g.fillStyle = '#c9a03c'; g.fillRect(92, 46, 26, 44); g.fillStyle = '#16323a'; g.fillRect(104.5, 46, 1, 44); }
  }, { grain: 7 });
  P.landing = out('landing'); P.hall = out('hall'); P.class = out('class');
  return made = pack(P, 256);
}

function wallpaper(S) {
  return texture(paint(32, 32, [S.wall, S.line, mix(S.wall, S.line, .4)], (g, w, h) => {
    g.fillStyle = S.wall; g.fillRect(0, 0, w, h);
    if (S === SCHEMES.paper) { g.fillStyle = S.line; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); g.fillStyle = mix(S.wall, S.line, .4); g.fillRect(16, 0, .6, h); g.fillRect(0, 16, w, .6); }
    else { g.fillStyle = S.line; for (const [x, y] of [[8, 8], [24, 24]]) { g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 3.4, y); g.lineTo(x, y + 5); g.lineTo(x - 3.4, y); g.fill(); } g.fillStyle = mix(S.wall, S.line, .4); for (const [x, y] of [[24, 8], [8, 24]]) g.fillRect(x - 1, y - 1, 2, 2); }
  }, { grain: 5 }));
}
const rgb = c => new THREE.Color(c);

export function headRoom() {
  const scene = new THREE.Scene(), S = sheetOf(), at = S.at, maps = { plum: wallpaper(SCHEMES.plum), paper: wallpaper(SCHEMES.paper) };
  scene.background = new THREE.Color('#000000');
  scene.add(new THREE.AmbientLight('#ffe8d8', .62 * Math.PI));
  const sun = new THREE.DirectionalLight('#fff0c8', .4 * Math.PI); sun.position.set(0, 1, -.6); scene.add(sun);
  let scheme = SCHEMES.plum, warm = new Array(HEAD.dome.slices).fill(false), lit = 0, lift = 1, tick = -1, clock = 0;

  /* ----- the dome: seven slices of wallpaper, black where it goes under ----- */
  const SL = HEAD.dome.slices, COLS = 3, ROWS = [-38, -18, 0, 16, 34, 54, 72, 90], dome = new THREE.BufferGeometry(), dp = [], du = [], RD = HEAD.dome.r;
  const on = (az, el) => [Math.cos(el * D) * Math.sin(az) * RD, Math.sin(el * D) * RD, -Math.cos(el * D) * Math.cos(az) * RD];
  for (let s = 0; s < SL; s++) for (let c = 0; c < COLS; c++) for (let r = 0; r + 1 < ROWS.length; r++) {
    const a0 = (s + c / COLS) / SL * TAU, a1 = (s + (c + 1) / COLS) / SL * TAU, e0 = ROWS[r], e1 = ROWS[r + 1];
    for (const [a, e] of [[a0, e0], [a1, e0], [a1, e1], [a0, e0], [a1, e1], [a0, e1]]) { dp.push(...on(a, e)); du.push(a / TAU * 56, e / 90 * 14); }
  }
  dome.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); dome.setAttribute('uv', new THREE.Float32BufferAttribute(du, 2));
  dome.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(dp.length), 3));
  const paper = new THREE.MeshBasicMaterial({ map: maps.plum, vertexColors: true, side: THREE.DoubleSide, fog: false }), sky = new THREE.Mesh(dome, paper);
  sky.frustumCulled = false; scene.add(sky);
  function shadeDome() {
    const col = dome.attributes.color, per = COLS * (ROWS.length - 1) * 6, base = rgb(scheme.wall), high = rgb(scheme.high), gold = rgb(scheme.warm), c = new THREE.Color(), white = rgb('#ffffff');
    for (let i = 0; i < col.count; i++) {
      const y = dp[i * 3 + 1] / RD, s = Math.floor(i / per);
      /* the map carries the colour of the paper, so here 1 is that colour: darker below, lighter above, gold where somebody got through */
      c.copy(white).multiplyScalar(y < 0 ? Math.max(0, 1 + y * 2.2) * .8 : .8 + .5 * y);
      if (warm[s] && y > -.05) c.lerp(new THREE.Color(gold.r / base.r, gold.g / base.g, gold.b / base.b), .78 - .2 * y);
      else if (y >= 0) c.lerp(new THREE.Color(high.r / base.r, high.g / base.g, high.b / base.b), .5 * y);
      c.multiplyScalar(1 + .45 * lit);
      col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  }

  /* ----- the wall with the face: two round windows and the letter slot ----- */
  const face = new THREE.Group(), EY = FACE.far.y, ER = FACE.r, EX = FACE.eye, MY = EY - FACE.mouth;
  scene.add(face);
  const wg = new THREE.BufferGeometry(), wp = [], wu = [], quad = (a, b, c, d) => { for (const p of [a, b, c, a, c, d]) { wp.push(p[0], p[1], 0); wu.push(p[0] / 2.7, p[1] / 2.7); } };
  for (const sx of [-1, 1]) for (let i = 0; i < 24; i++) {
    const a0 = i / 24 * TAU, a1 = (i + 1) / 24 * TAU, edge = a => { const c = Math.cos(a), s = Math.sin(a), k = 4.2 / Math.max(Math.abs(c), Math.abs(s)); return [sx * EX + c * k, EY + s * k]; }, rimAt = a => [sx * EX + Math.cos(a) * ER, EY + Math.sin(a) * ER];
    quad(rimAt(a0), edge(a0), edge(a1), rimAt(a1));
  }
  quad([-30, EY + 4.2], [30, EY + 4.2], [30, 30], [-30, 30]); quad([-30, -30], [30, -30], [30, EY - 4.2], [-30, EY - 4.2]); quad([-30, EY - 4.2], [-8.4, EY - 4.2], [-8.4, EY + 4.2], [-30, EY + 4.2]); quad([8.4, EY - 4.2], [30, EY - 4.2], [30, EY + 4.2], [8.4, EY + 4.2]);
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(wu, 2));
  const wc = new Float32Array(wp.length); for (let i = 0; i < wp.length; i += 3) { const k = wp[i + 1] < -2 ? Math.max(0, 1 + (wp[i + 1] + 2) / 9) * .62 : .62; wc[i] = wc[i + 1] = wc[i + 2] = k; }
  wg.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3));
  const plaster = new THREE.MeshBasicMaterial({ map: maps.plum, vertexColors: true, fog: false }), wallMesh = new THREE.Mesh(wg, plaster);
  wallMesh.frustumCulled = false; face.add(wallMesh);
  const F = puppet(S.map, { line: .05 });
  const brassRing = shape(tri => { const n = 20, at2 = (i, r, z) => { const a = i / n * TAU; return [Math.cos(a) * r, Math.sin(a) * r, z, i % 2, r > ER ? 1 : 0]; }; for (let i = 0; i < n; i++) for (const [a, za, b, zb] of [[ER + .5, 0, ER + .5, .4], [ER + .5, .4, ER, .4], [ER, .4, ER, -3.3]]) { tri(at2(i, a, za), at2(i + 1, a, za), at2(i + 1, b, zb)); tri(at2(i, a, za), at2(i + 1, b, zb), at2(i, b, zb)); } });
  const views = [-1, 1].map(sx => { F.add(brassRing, { skin: at.brass, line: true }).put(sx * EX, EY, 0); return F.add(round(ER + 1.4, 16), { skin: at.landing }).put(sx * EX, EY, -3.2); });
  F.add(crate(-2.5, 2.5, -1.2, .9, -.1, .1, { Z: at.slate, all: at.post }), { line: true }).put(-EX, EY, -2.2);
  F.add(crate(-HEAD.mouth.w / 2 - .12, HEAD.mouth.w / 2 + .12, -HEAD.mouth.h / 2 - .12, HEAD.mouth.h / 2 + .12, 0, .08, at.brass), { line: true }).put(0, MY, 0);
  const slot = F.add(card([-HEAD.mouth.w / 2, -HEAD.mouth.h / 2, .09], [HEAD.mouth.w / 2, -HEAD.mouth.h / 2, .09], [HEAD.mouth.w / 2, HEAD.mouth.h / 2, .09], [-HEAD.mouth.w / 2, HEAD.mouth.h / 2, .09], U), { skin: at.light }).put(0, MY, 0);
  face.add(F.build()); F.flush();
  const stage = new THREE.Group(); stage.position.set(EX, EY - 1.45, -1.9); face.add(stage);
  const pt = () => ({ x: 0, y: 0, z: 0 }), eyes = { right: { at: pt(), under: pt(), over: pt(), stage, snow(on) { snowing = !!on; if (!on) views[1].wear(at[seen] ?? at.landing); } }, left: { at: pt(), slate: pt() } }, mouth = { at: pt(), glow(k) { slot.hue(.6 + .9 * k, .6 + .8 * k, .5 + .6 * k); F.flush(); } };
  let snowing = false, seen = 'landing';
  function wall(k) {
    lift = Math.max(0, Math.min(1, k));
    const z = FACE.near.z + (FACE.far.z - FACE.near.z) * lift, dy = FACE.near.y + (FACE.far.y - FACE.near.y) * lift - EY;
    face.position.set(0, dy, z);
    Object.assign(eyes.right.at, { x: EX, y: EY + dy, z }); Object.assign(eyes.right.under, { x: EX, y: EY + dy - ER - .5, z: z + .3 }); Object.assign(eyes.right.over, { x: EX, y: EY + dy + ER + .45, z: z + .3 });
    Object.assign(eyes.left.at, { x: -EX, y: EY + dy, z }); Object.assign(eyes.left.slate, { x: -EX, y: EY + dy - .15, z: z - 2 }); Object.assign(mouth.at, { x: 0, y: MY + dy, z });
  }

  /* ----- footprints of light ----- */
  const PRINTS = 24, tg = new THREE.BufferGeometry(), tp = new Float32Array(PRINTS * 18), tu = new Float32Array(PRINTS * 12), tc = new Float32Array(PRINTS * 18), born = new Float32Array(PRINTS).fill(-99);
  for (let i = 0; i < PRINTS; i++) tu.set([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], i * 12);
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('uv', new THREE.BufferAttribute(tu, 2)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 3));
  const halo = sheet(16, 16), hg = halo.getContext('2d'), hr = hg.createRadialGradient(8, 8, 1, 8, 8, 8); hr.addColorStop(0, '#fff'); hr.addColorStop(.5, '#666'); hr.addColorStop(1, '#000'); hg.fillStyle = hr; hg.fillRect(0, 0, 16, 16);
  const haloMap = new THREE.CanvasTexture(halo), prints = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ map: haloMap, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  prints.frustumCulled = false; prints.renderOrder = 2; scene.add(prints);
  let nextPrint = 0, current = null;

  const view = {
    scene, eyes, mouth, wall,
    dress(name, outside = 'landing') {
      scheme = SCHEMES[name] ?? SCHEMES.plum; paper.map = plaster.map = maps[name] ?? maps.plum; seen = at[outside] ? outside : 'landing';
      for (const v of views) v.wear(at[seen]); F.flush(); warm.fill(false); lit = 0; shadeDome();
    },
    slices(n) { warm = warm.map((_, i) => i < n); shadeDome(); },
    slice(i, yes) { warm[i] = !!yes; shadeDome(); },
    bright(k) { lit = k; shadeDome(); },
    trail(x, z) { const i = nextPrint++ % PRINTS, r = .22; tp.set([x - r, .03, z + r, x + r, .03, z + r, x + r, .03, z - r, x - r, .03, z + r, x + r, .03, z - r, x - r, .03, z - r], i * 18); born[i] = clock; tg.attributes.position.needsUpdate = true; },
    mind(door, m) { current?.remove(); return current = mind(view, door, scheme, S); },
    update(dt, time) {
      clock += dt;
      const t = Math.floor(time * POSES);
      if (t === tick) return;
      tick = t;
      for (let i = 0; i < PRINTS; i++) { const k = Math.max(0, 1 - (clock - born[i]) / 6) * .8; for (let v = 0; v < 6; v++) { tc[i * 18 + v * 3] = k; tc[i * 18 + v * 3 + 1] = k * .85; tc[i * 18 + v * 3 + 2] = k * .45; } }
      tg.attributes.color.needsUpdate = true;
      if (snowing) { views[1].wear(at['snow' + t % 2]); F.flush(); }
    }
  };
  wall(1); shadeDome();
  return view;
}

/* ---------- One mind ---------- */

function mind(view, door, scheme, S) {
  const at = S.at, P = plan(door), root = new THREE.Group(), M = puppet(S.map, { line: .03 }), bare = door.wood === 'bare';
  view.scene.add(root);
  const yawOf = (dx, dz) => Math.atan2(dx, dz), tasks = new Set();
  /** Something that takes time: step(k) with k from 0 to 1, and a promise for its end. */
  const during = (secs, step) => new Promise(done => { const t = { t: 0, secs: Math.max(.001, secs), step, done }; tasks.add(t); step(0); });

  /* the faces of the moods, flat on their discs: one small sheet for this mind, pencil and paint */
  const faces = pack(Object.fromEntries(door.moods.flatMap(q => [[q.id, portrait(q.face, door.wood, true)], ...(bare ? [[q.id + '?', portrait(q.face, door.wood, false)]] : [])])), 256);
  const tg = new THREE.BufferGeometry(), N = 18, tp = [], tuv = new Float32Array(door.moods.length * N * 6), tcol = new Float32Array(door.moods.length * N * 9).fill(1);
  const tops = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ map: faces.map, vertexColors: true, fog: false }));
  const discs = {};
  P.discs.forEach((d, i) => {
    const o = discs[d.id] = { x: d.x, z: d.z, i, pic: d.id + (bare ? '?' : ''), lit: 0, pulsing: false, wanted: false, state: null, keyY: HEAD.key.up, spin: i * 2, turning: null };
    for (let k = 0; k < N; k++) { const a = k / N * TAU, b = (k + 1) / N * TAU, r = R - .13; tp.push(d.x, .012, d.z, d.x + Math.sin(b) * r, .012, d.z - Math.cos(b) * r, d.x + Math.sin(a) * r, .012, d.z - Math.cos(a) * r); }
    M.add(loft([[-THICK, R * .9], [-.1, R], [0, R]], 18), { skin: at.side, line: true }).put(d.x, 0, d.z);
    M.add(ringUp(R - .14, R, HEAD.disc.kerb, 18), { skin: at.kerb, line: true }).put(d.x, 0, d.z);
    /* a post on the kerb, and on it the hook where the key of this mood is hung or taken. Its name is a label, not ours */
    const hx = d.hook.x + Math.sin(d.hook.deg * D) * .1, hz = d.hook.z - Math.cos(d.hook.deg * D) * .1, turn = Math.PI - d.hook.deg * D;
    M.add(crate(-.05, .05, 0, 1.22, -.05, .05, at.post), { line: true }).put(hx, 0, hz);
    o.hook = M.add(pipe(Array.from({ length: 6 }, (_, k) => { const a = -.4 + k / 5 * 4; return [Math.sin(a) * .09, -.09 + Math.cos(a) * .09, 0, .02]; }), 3, U, { ends: [null, null], smooth: false }), { skin: at.brass, line: true }).put(hx, 1.08, hz, 0, turn);
    /* the chain comes down out of the dark, and the key turns slowly on its end */
    o.chain = M.add(crate(-.02, .02, 0, 18, -.02, .02, at.steel));
    o.brass = M.add(join(pipe(Array.from({ length: 9 }, (_, k) => { const a = k / 8 * TAU; return [Math.sin(a) * .13, -.13 + Math.cos(a) * .13, 0, .035]; }), 4, [0, 0, 1, 1], { ends: [null, null], smooth: false }), crate(-.035, .035, -.66, -.26, -.03, .03, U), crate(.035, .17, -.66, -.58, -.025, .025, U), crate(.035, .13, -.52, -.45, -.025, .025, U)), { skin: at.brass, line: true });
    o.lock = M.add(join(crate(-.1, .1, -.16, 0, -.045, .045, U), pipe([[-.06, 0, 0, .018], [-.06, .09, 0, .018], [.06, .09, 0, .018], [.06, 0, 0, .018]], 3, U, { ends: [null, null], smooth: false })), { skin: at.steel, line: true });
    Object.assign(o, {
      glow(k) { o.lit = k; }, pulse(yes) { o.pulsing = !!yes; }, want(yes) { o.wanted = !!yes; },
      colour(k) { o.pic = d.id + (bare && k < .5 ? '?' : ''); paintTops(); },
      key(state) { o.state = state || null; },
      turn() { return during(.9, k => { const e = k < .35 ? k / .35 : k < .65 ? 1 : 1 - (k - .65) / .35; o.keyY = HEAD.key.up - 1.25 * e; o.twist = k < .35 ? 0 : Math.min(1, (k - .35) / .2) * Math.PI / 2; if (k === 1) { o.keyY = HEAD.key.up; o.twist = 0; } }); },
      swap(id) { const other = discs[id]; if (!other) return; return during(1.2, k => { o.flash = other.flash = Math.sin(k * Math.PI); if (k >= .5 && !o.swapped) { o.swapped = true; [o.pic, other.pic] = [other.pic, o.pic]; paintTops(); } if (k === 1) o.swapped = false; }); }
    });
  });
  tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tg.setAttribute('uv', new THREE.BufferAttribute(tuv, 2)); tg.setAttribute('color', new THREE.BufferAttribute(tcol, 3));
  tops.frustumCulled = false; root.add(tops);
  function paintTops() {
    for (const o of Object.values(discs)) {
      const [u0, v0, u1, v1] = faces.at[o.pic] ?? faces.at[Object.keys(faces.at)[0]];
      for (let k = 0; k < N; k++) { const a = k / N * TAU, b = (k + 1) / N * TAU, j = (o.i * N + k) * 6, uv = t => [u0 + (u1 - u0) * (.5 + Math.sin(t) / 2), v0 + (v1 - v0) * (.5 + Math.cos(t) / 2)]; tuv.set([(u0 + u1) / 2, (v0 + v1) / 2, ...uv(b), ...uv(a)], j); }
    }
    tg.attributes.uv.needsUpdate = true;
  }
  paintTops();

  /* reels: two on the kerb of every disc, a bridge wound on each */
  const reels = {}, bridges = {}, key = (from, letter) => `${from}-${letter}`;
  for (const d of P.discs) for (const letter of door.alphabet) {
    const r = d.reels[letter], out = r.deg * D, turn = -out, o = reels[key(d.id, letter)] = { x: r.x, z: r.z, fast: false, fixed: false, full: true };
    const lay = p => p.put(r.x, .25 + .3, r.z, 0, turn, Math.PI / 2);
    o.ends = lay(M.add(join(loft([[-.21, .3], [-.17, .3]], 8), loft([[.17, .3], [.21, .3]], 8)), { skin: at['flange' + letter] ?? at.flangea, line: true }));
    o.fullDrum = lay(M.add(loft([[-.17, .25], [.17, .25]], 8), { skin: at.wound }));
    o.drum = lay(M.add(loft([[-.17, .09], [.17, .09]], 6), { skin: at.post }));
    M.add(crate(-.2, .2, 0, .3, -.06, .06, at.post), { line: true }).put(r.x, .25, r.z, 0, turn);
    o.screw = M.add(loft([[0, .09], [.05, .09], [.07, .05]], 6), { skin: at.steel, line: true }).put(r.x, .86, r.z).show(false);
    Object.assign(o, { blink(n) { o.fast = !!n; }, screwed(yes) { o.fixed = !!yes; o.screw.show(o.fixed); } });

    /* its bridge: planks kept ready, laid along whatever path it is tied to */
    const b = bridges[key(d.id, letter)] = { from: d.id, letter, to: null, path: null, n: 0, shown: 0, glow: 0, up: 0, kick: 0, stubbed: false, reel: o };
    const tint = rgb(mix('#ffffff', INK[letter] ?? '#ffffff', .45));
    b.planks = Array.from({ length: PLANKS }, (_, i) => M.add(crate(-.4, .4, -.07, 0, -.15, .15, { all: at.plank, Y: i % 3 === 1 ? at.arrow : at.plank, y: null }), {}).show(false));
    b.rails = [-1, 1].map(side => M.soft(2 * (PLANKS + 1), (pos, uv, part) => {
      const pts = b.line ?? [], k = part.skin, n = Math.min(pts.length - 1, Math.ceil(b.shown));
      pos.fill(0);
      for (let i = 0; i < n; i++) { const p = pts[i], q = pts[i + 1], y0 = .5 - .1 * Math.sin((i % 3) / 3 * Math.PI), y1 = .5 - .1 * Math.sin(((i + 1) % 3) / 3 * Math.PI); pos.set([p.x + p.nx * side * b.half, y0, p.z + p.nz * side * b.half, q.x + q.nx * side * b.half, y1, q.z + q.nz * side * b.half, q.x + q.nx * side * b.half, y1 + .05, q.z + q.nz * side * b.half, p.x + p.nx * side * b.half, y0, p.z + p.nz * side * b.half, q.x + q.nx * side * b.half, y1 + .05, q.z + q.nz * side * b.half, p.x + p.nx * side * b.half, y0 + .05, p.z + p.nz * side * b.half], i * 18); }
      for (let j = 0; j < uv.length; j += 2) { uv[j] = (k[0] + k[2]) / 2; uv[j + 1] = (k[1] + k[3]) / 2; }
    }, { skin: at.rope }));
    b.pole = M.add(crate(0, .86, -.05, .05, -.035, .035, at.bar), { line: true }).show(false);
    /** Planks along a path: where each one lies, and which way it looks. */
    const lay2 = path => {
      const pts = [], { pts: raw } = path, total = path.length, n = Math.min(PLANKS, Math.max(1, Math.round(total / STEP)));
      for (let i = 0; i <= n; i++) {
        let left = total * (i + (i < n ? .5 : 0)) / n, j = 1; if (i === n) left = total;
        for (; j < raw.length - 1; j++) { const l = Math.hypot(raw[j][0] - raw[j - 1][0], raw[j][1] - raw[j - 1][1]); if (left <= l) break; left -= l; }
        const ax = raw[j - 1][0], az = raw[j - 1][1], dx = raw[j][0] - ax, dz = raw[j][1] - az, l = Math.hypot(dx, dz) || 1;
        pts.push({ x: ax + dx / l * left, z: az + dz / l * left, yaw: yawOf(dx, dz), nx: dz / l, nz: -dx / l });
      }
      b.path = path; b.line = pts; b.n = n; b.half = path.half + .05;
      const [x0, z0] = raw[0], [x1, z1] = raw[1], l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (z1 - z0) / l, nz = -(x1 - x0) / l, yaw = yawOf(x1 - x0, z1 - z0);
      b.gate = { x: x0 - nx * (path.half + .08), z: z0 - nz * (path.half + .08), yaw: yaw - Math.PI / 2 };
    };
    const show = () => {
      b.planks.forEach((p, i) => { const s = b.line?.[i]; if (s && i < b.n && i < b.shown) { const hot = i < b.glow; p.put(s.x, .0, s.z, 0, s.yaw, 0, [path2w(b), 1, 1]).hue(...(hot ? [1.5, 1.4, 1] : [tint.r, tint.g, tint.b])).show(true); } else p.show(false); });
      for (const r2 of b.rails) r2.show(b.shown > 1).touch();
      o.full = !b.to; o.fullDrum.show(o.full); o.drum.show(!o.full);
    };
    const path2w = q => (q.half ?? .4) / .4;
    Object.assign(b, {
      tie(to, secs = .5) {
        if (to === b.to && !b.stubbed) return Promise.resolve(true);
        b.stubbed = false;
        if (to === null) { const had = b.shown; b.to = null; return during(secs, k => { b.shown = had * (1 - k); if (k === 1) b.pole.show(false); show(); }); }
        b.to = to; lay2(P.path(d.id, letter, to)); b.pole.show(true);
        return during(secs, k => { b.shown = b.n * k; show(); });
      },
      stub(yes) { if (b.to) return; b.stubbed = !!yes; if (yes) { lay2(stub(P, d.id, letter)); b.shown = 1; b.pole.show(true); } else { b.shown = 0; b.pole.show(false); } show(); },
      bar(k) { b.up = k; }, boing() { b.kick = 1; }, lit(n) { if (b.glow !== n) { b.glow = n; show(); } }
    });
  }

  /* the rope from a reel to the beak */
  const rope = { from: null, to: null }, line = M.soft(12, (pos, uv, part) => {
    const a = rope.from, c = rope.to, k = part.skin; pos.fill(0);
    if (a && c) for (let i = 0; i < 6; i++) { const p = t => [a.x + (c.x - a.x) * t, .55 + (c.y - .55) * t - Math.sin(t * Math.PI) * .35, a.z + (c.z - a.z) * t], s = p(i / 6), e = p((i + 1) / 6); pos.set([...s, ...e, e[0], e[1] + .05, e[2], ...s, e[0], e[1] + .05, e[2], s[0], s[1] + .05, s[2]], i * 18); }
    for (let j = 0; j < uv.length; j += 2) { uv[j] = (k[0] + k[2]) / 2; uv[j + 1] = (k[1] + k[3]) / 2; }
  }, { skin: at.rope });
  /* the mouth of the pipe you fall out of: a brass funnel on a cord, so that it hides nothing of what is below it */
  const tube = { x: P.tube.x, y: HEAD.tube + .9, z: P.tube.z }, hoop = r => pipe(Array.from({ length: 9 }, (_, k) => { const a = k / 8 * TAU; return [Math.sin(a) * r, 0, Math.cos(a) * r, .04]; }), 3, U, { ends: [null, null], smooth: false });
  M.add(hoop(.56), { skin: at.brass, line: true }).put(tube.x, tube.y, tube.z); M.add(hoop(.4), { skin: at.brass }).put(tube.x, tube.y + .45, tube.z);
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4; M.add(pipe([[Math.sin(a) * .56, 0, Math.cos(a) * .56, .022], [Math.sin(a) * .4, .45, Math.cos(a) * .4, .022], [0, .9, 0, .022]], 3, U, { ends: [null, null], smooth: false }), { skin: at.brass }).put(tube.x, tube.y, tube.z); }
  M.add(crate(-.02, .02, .9, 20, -.02, .02, at.steel)).put(tube.x, tube.y, tube.z);
  root.add(M.build());

  /* ----- the Thought: a lantern on two legs, .6 m of it ----- */
  const T = puppet(S.map, { line: .014 }), thought = { root: new THREE.Group(), name: 'wait', c: [1, 1, 1] };
  const lamp = T.add(loft([[0, .1], [.03, .15], [.26, .15], [.3, .09], [.34, .04]], 6), { skin: at.lantern, line: true }), ring = T.add(pipe(Array.from({ length: 7 }, (_, k) => { const a = k / 6 * TAU; return [Math.sin(a) * .06, .06 + Math.cos(a) * .06, 0, .012]; }), 3, U, { ends: [null, null], smooth: false }), { skin: at.dark });
  const legs = [-1, 1].map(s => T.add(join(crate(-.014, .014, -.22, 0, -.014, .014, U), crate(-.04, .04, -.26, -.21, -.03, .07, U)), { skin: at.dark, line: true }));
  thought.root.add(T.build()); root.add(thought.root);
  Object.assign(thought, { pose(name) { thought.name = name || 'wait'; }, tint(colour) { const c = rgb(colour); thought.c = [.6 + c.r * .8, .6 + c.g * .8, .6 + c.b * .8]; },
    update(dt, time) {
      const t = time * TAU, n = thought.name; let y = .26, lean = 0, roll = 0, sw = [0, 0], bob = Math.sin(t * .8) * .015;
      if (n === 'walk' || n === 'run') { const f = n === 'run' ? 3 : 2; sw = [Math.sin(t * f) * .7, -Math.sin(t * f) * .7]; bob = Math.abs(Math.sin(t * f)) * .03; lean = .12; }
      else if (n === 'sleep') { roll = 1.35; y = .14; bob = 0; }
      else if (n === 'fall') { roll = t * .8; sw = [1.2, -1.2]; }
      else if (n === 'point') { lean = .35 + Math.sin(t * 1.5) * .1; bob = Math.abs(Math.sin(t * 1.5)) * .06; }
      else if (n === 'ride') { sw = [1.3, 1.3]; y = .08; }
      else if (n === 'wait' || n === 'idle') { sw = [Math.max(0, Math.sin(t * .9)) * 1.1, 0]; }
      lamp.put(0, y + bob, 0, lean, 0, roll).hue(...thought.c); ring.put(0, y + bob + .32, 0, lean, 0, roll);
      legs.forEach((p, i) => p.put((i ? .07 : -.07) * Math.cos(roll), y + bob - (roll ? .0 : 0), 0, -sw[i], 0, roll));
      T.flush();
    } });
  thought.update(0, 0);

  let tick = -1, clock = 0;
  const api = {
    discs, thought, tube, plan: P,
    reel: (from, letter) => reels[key(from, letter)], bridge: (from, letter) => bridges[key(from, letter)],
    rope(from, letter, to) { const r = reels[key(from, letter)]; rope.from = to && r ? r : null; rope.to = to || null; line.touch(); },
    update(dt, time) {
      clock += dt;
      for (const t of tasks) { t.t += dt; const k = Math.min(1, t.t / t.secs); t.step(k); if (k === 1) { tasks.delete(t); t.done(true); } }
      const p = Math.floor(time * POSES);
      thought.update(dt, time);
      if (p === tick) return;
      tick = p;
      const col = tg.attributes.color, slow = .5 + .5 * Math.sin(clock * 3), fast = .5 + .5 * Math.sin(clock * 11);
      for (const o of Object.values(discs)) {
        const k = .78 + .5 * o.lit + (o.pulsing ? .3 * slow : 0) + (o.flash ?? 0) * .8;
        for (let v = o.i * N * 3; v < (o.i + 1) * N * 3; v++) col.setXYZ(v, k, k, k * (1 - .12 * o.lit));
        o.spin += .12;
        const hung = o.state === 'hung' || o.state === 'locked', fallen = o.state === 'fallen';
        o.chain.put(o.x, (hung ? o.keyY : HEAD.key.up + .5), o.z);
        o.brass.show(hung || fallen); if (hung) o.brass.put(o.x, o.keyY, o.z, 0, o.spin + (o.twist ?? 0)); else if (fallen) o.brass.put(o.x + .5, .05, o.z + .3, Math.PI / 2, .6);
        o.lock.show(o.state === 'locked').put(o.x, o.keyY + .32, o.z, 0, o.spin * .2);
        const w = o.wanted ? 1 + .9 * fast : 1; o.hook.hue(w, w, w * .8);
      }
      col.needsUpdate = true;
      for (const r of Object.values(reels)) { const k = r.fast ? 1 + .9 * fast : r.full && !r.fixed ? 1 + .35 * slow : 1; r.fullDrum.hue(k, k, k * .9); r.ends.hue(k, k, k); }
      for (const b of Object.values(bridges)) {
        if (!b.gate) continue;
        b.kick *= .7; if (b.kick < .03) b.kick = 0;
        b.pole.put(b.gate.x, .58, b.gate.z, 0, b.gate.yaw + Math.PI, -(b.up * 1.35) + Math.sin(clock * 40) * b.kick * .5);
      }
      M.flush();
    },
    remove() { for (const t of tasks) t.done(false); tasks.clear(); root.removeFromParent(); M.dispose(); T.dispose(); tg.dispose(); tops.material.dispose(); faces.map.dispose(); }
  };
  api.update(0, 0);
  return api;
}
