/* How the amphitheatre looks (docs/places/hall.md, 6): the department in the evening, as classroom Κ25 has it. Cream plaster and green
   woodwork like the yard, old wood, chalk, and the gold of the yard coming in low through the high windows on the west. Here are the colours,
   the light that is baked into everything still, the pictures that things wear, and where the light of a window lands. room.js builds with it.

     C                        the colours            H    how high the ceiling is, for the light
     bake(normal, position)   dim and violet, warmer on whatever faces the windows, for batch()
     lights(scene)            the two lamps that the pigeon and whoever sits need (docs/engine.md, «Εικόνα»)
     createLook() → { mat, glow, at: { name: [u0, v0, u1, v1] } }   mat: the one sheet of pictures. glow: light that is added, for patches and dust
     slate(w, h)              a blackboard of w × h metres without a word on it, as the ground of game.writing
     SUN                      { reach, drift: [east, south] }: one metre of height throws `reach` metres of light, towards drift
     landing(pane, y)         where the light of a pane { z0, z1, y0, y1 } of the west wall lands on a level at height y: four [x, z]
     clip(points, x0, x1, z0, z1)   the part of such a shape that is inside a rectangle: [[x, z]…], empty if none */
import * as THREE from 'three';
import { flat } from '../../../engine/batch.js';
import { dice, fill } from '../../../engine/paint.js';
import { pictures as small } from '../class/sitters.js';
import { TAU, mix, pack, paint, tones } from '../../../world/kit.js';
import { C as YARD } from '../../../world/palette.js';

export const H = 5.6, WEST = -11, EAST = 11;
export const C = {
  back: '#574a59', cream: YARD.cream, green: YARD.green, wood: '#a8763e', dark: '#6a4630', plank: '#8f6a48', chalk: '#f0eedc',
  sky: YARD.sky, haze: YARD.haze, sun: '#fff2c0', ink: '#2a2430', paper: '#f6f1e4', band: '#e9d9a8', red: '#c8322a', gold: '#f2c230',
  ambient: '#b9b2e2', low: '#ffc27a', warm: '#fff0d8', cool: '#f0e4d8'
};

/* ---------- Light ---------- */

/** The same sun as in the classroom: low in the west and a little to the south. */
export const SUN = { reach: 2.4, drift: [.95, -.31] };

/** Dim and violet, warmer on whatever faces the windows, darker towards the ceiling and the east wall. */
export function bake([nx, ny], [x, y]) {
  const far = Math.max(0, Math.min(1, (x - WEST) / (EAST - WEST))), k = (.68 - .16 * far) * (.8 + .2 * (1 - Math.min(1, y / H))) * (ny > .5 ? 1.07 : 1);
  const warm = Math.max(0, -nx) * (.4 - .2 * far) + (ny > .5 ? .05 * (1 - far) : 0);
  return [k * .97 + warm, k * .93 + warm * .66, k * 1.1 + warm * .26];
}

export function lights(scene) {
  const dusk = new THREE.AmbientLight(C.ambient, .5 * Math.PI), sun = new THREE.DirectionalLight(C.low, .6 * Math.PI);
  sun.position.set(-1, .5, .33);
  scene.add(dusk, sun);
  return { dusk, sun };
}

export function landing({ z0, z1, y0, y1 }, y) {
  const at = (h, z) => [WEST + (h - y) * SUN.reach * SUN.drift[0], z + (h - y) * SUN.reach * SUN.drift[1]];
  return [at(y0, z0), at(y0, z1), at(y1, z1), at(y1, z0)].filter(() => y1 > y);
}

export function clip(points, x0, x1, z0, z1) {
  let p = points;
  for (const [i, s, v] of [[0, 1, x0], [0, -1, x1], [1, 1, z0], [1, -1, z1]]) {
    const out = [];
    p.forEach((a, n) => {
      const b = p[(n + 1) % p.length], da = s * (a[i] - v), db = s * (b[i] - v);
      if (da >= 0) out.push(a);
      if (da * db < 0) { const k = da / (da - db); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    });
    p = out;
  }
  return p.length > 2 ? p : [];
}

/* ---------- Pictures ---------- */

export function slate(w, h) {
  const G = tones('#2f5d48', .7, .85, 1, 1.16), rnd = dice(7);
  return paint(Math.round(w * 32), Math.round(h * 32), G, (g, W, T) => {
    fill(g, W, T, G[2], G[2], G[1]);
    /* where a sponge went over it, and it was never quite clean again */
    g.fillStyle = G[3]; g.globalAlpha = .55;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(rnd() * W, 6 + rnd() * (T - 12), 26 + rnd() * 34, 4 + rnd() * 7, (rnd() - .5) * .2, 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = G[0]; g.fillRect(0, 0, W, 1.4); g.fillRect(0, T - 1.4, W, 1.4); g.fillRect(0, 0, 1.4, T); g.fillRect(W - 1.4, 0, 1.4, T);
  }, { grain: 7 });
}

function pictures() {
  const rnd = dice(57), P = small();
  const blob = (g, n, w, h, colours, lo, hi) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = lo + rnd() * (hi - lo); g.fillStyle = colours[Math.floor(rnd() * colours.length)]; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * .7, rnd() * 3, 0, TAU); g.fill(); } } };
  const streak = (g, w, h, colour, n, lo = 4, hi = 12) => { g.fillStyle = colour; for (let i = 0; i < n; i++) g.fillRect(rnd() * w, rnd() * h, lo + rnd() * (hi - lo), .8); };

  /* The floor at the front: terrazzo, as in the classroom. A tile of 2 × 2 m. */
  const T = ['#6f6a78', '#8a8490', '#a39c9f', '#bdb4ac', '#3f3a4a', '#d8cfc0'];
  P.floor = paint(64, 64, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); blob(g, 80, w, h, [T[1], T[3], T[3], T[0]], .8, 2.2); blob(g, 34, w, h, [T[5], T[4]], .5, 1); g.fillStyle = T[0]; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); }, { grain: 12 });

  /* The steps that the rows stand on: boards that run along the row, worn pale where feet go. 2 × 2.2 m. */
  const K = tones(C.plank, .56, .76, .9, 1.06);
  P.planks = paint(64, 64, K, (g, w, h) => {
    g.fillStyle = K[2]; g.fillRect(0, 0, w, h);
    for (let y = 0, r = 0; y < h; y += 8, r++) { g.fillStyle = K[r % 3 === 1 ? 3 : 2]; g.fillRect(0, y, w, 8); g.fillStyle = K[0]; g.fillRect(0, y, w, .8); g.fillRect((r * 23) % w, y, .8, 8); }
    streak(g, w, h, K[1], 46); streak(g, w, h, K[3], 14, 6, 16);
  }, { grain: 10 });
  /* the front of such a step, and the edge of a stair where a thousand shoes have turned */
  P.riser = paint(32, 16, K, (g, w, h) => { fill(g, w, h, K[1], K[1], K[0]); streak(g, w, h, K[0], 10); g.fillStyle = K[2]; g.fillRect(0, 0, w, 1.2); }, { grain: 8 });
  P.tread = paint(32, 12, K, (g, w, h) => { g.fillStyle = K[2]; g.fillRect(0, 0, w, h); streak(g, w, h, K[1], 8); g.fillStyle = K[3]; g.fillRect(4, 0, w - 8, 4); g.fillStyle = K[0]; g.fillRect(0, h - 1, w, 1); }, { grain: 8 });

  /* Walls: plaster, and oil paint to shoulder height with a skirting under it. 2 m of wall each. */
  const wall = tones(C.cream, .58, .76, .92, 1.04), dado = tones(mix(C.green, '#8fa89a', .62), .62, .8, 1, 1.12);
  P.wall = paint(64, 64, wall, (g, w, h) => {
    fill(g, w, h, wall[2], wall[3], wall[3]);
    g.fillStyle = wall[2]; g.globalAlpha = .7; for (let i = 0; i < 5; i++) { const x = rnd() * w, y = 4 + rnd() * 52; for (const dx of [-w, 0, w]) { g.beginPath(); g.ellipse(x + dx, y, 5 + rnd() * 9, 2 + rnd() * 3, 0, 0, TAU); g.fill(); } } g.globalAlpha = 1;
  }, { grain: 9 });
  P.dado = paint(64, 40, [...dado, '#4a4038'], (g, w, h) => {
    fill(g, w, h, dado[3], dado[2], dado[2], dado[1]);
    g.fillStyle = dado[0]; g.fillRect(0, 0, w, 2); g.fillStyle = '#4a4038'; g.fillRect(0, h - 4, w, 4);
    g.fillStyle = dado[1]; for (let i = 0; i < 7; i++) g.fillRect(rnd() * w, 8 + rnd() * 24, 3 + rnd() * 6, 1);
  }, { grain: 7 });
  P.ceil = paint(32, 32, wall, (g, w, h) => { g.fillStyle = wall[3]; g.fillRect(0, 0, w, h); g.fillStyle = wall[1]; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); g.fillStyle = wall[2]; for (let i = 0; i < 40; i++) g.fillRect(rnd() * w, rnd() * h, 1, 1); }, { grain: 6 });
  P.plain = paint(16, 16, wall, (g, w, h) => fill(g, w, h, wall[2], wall[3]), { grain: 8 });

  /* The wood of the rows. `top` is where people write: 2 m of it, with what forty years of exams left there. */
  const W = tones(C.wood, .5, .72, .9, 1.1), D = tones(C.dark, .55, .78, 1, 1.18), pen = '#2c3f8f';
  P.wood = paint(32, 32, W, (g, w, h) => { fill(g, w, h, W[3], W[2]); g.fillStyle = W[1]; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h); for (let i = 0; i < 20; i++) g.fillRect(rnd() * w, rnd() * h, 1, 3 + rnd() * 6); g.fillStyle = W[0]; g.fillRect(0, h - 2, w, 2); }, { grain: 10 });
  P.panel = paint(32, 24, D, (g, w, h) => { fill(g, w, h, D[3], D[2], D[1]); streak(g, w, h, D[1], 12); g.fillStyle = D[0]; g.fillRect(0, h - 1.4, w, 1.4); g.fillRect(0, 0, .8, h); g.fillStyle = D[3]; g.fillRect(0, 0, w, 1); }, { grain: 9 });
  P.top = paint(64, 16, [...W, pen, C.ink], (g, w, h) => {
    fill(g, w, h, W[3], W[3], W[2]); streak(g, w, h, W[2], 22);
    g.fillStyle = W[0]; g.fillRect(0, h - 1.4, w, 1.4); g.fillStyle = W[1]; g.fillRect(0, 0, w, 1);
    /* a pencil groove along the far edge */
    g.fillStyle = W[1]; g.fillRect(2, 2.6, w - 4, 1);
    g.strokeStyle = pen; g.lineWidth = .8; g.beginPath(); g.arc(11, 9, 2.6, 0, TAU); g.moveTo(13.6, 9); g.lineTo(19, 9); g.moveTo(17.4, 8); g.lineTo(19, 9); g.lineTo(17.4, 10); g.stroke();
    g.strokeStyle = C.ink; g.beginPath(); g.moveTo(41, 12); g.lineTo(43, 8); g.lineTo(45, 12); g.lineTo(47, 8); g.lineTo(49, 12); g.stroke();
  }, { grain: 9 });

  /* What a high window lets in: the gold of the yard over the roof across it, behind four panes. 2.2 × 1.7 m. */
  const sky = [C.sky, C.haze, C.sun, '#f3a660', '#d98a6a'], frame = tones(C.green, .7, 1, 1.3);
  P.window = paint(44, 34, [...sky, ...frame], (g, w, h) => {
    fill(g, w, h, sky[0], sky[1], sky[2]);
    g.fillStyle = sky[1]; for (const [x, y, r] of [[10, 8, 9], [31, 15, 11]]) { g.beginPath(); g.ellipse(x, y, r, 1.5, 0, 0, TAU); g.fill(); }
    g.fillStyle = sky[3]; g.fillRect(0, 27, w, h); g.fillStyle = sky[4]; g.fillRect(0, 30, w, h); g.fillStyle = sky[2]; g.fillRect(0, 27, w, .8);
    g.fillStyle = frame[1]; g.fillRect(0, 0, w, 2.4); g.fillRect(0, h - 2.4, w, 2.4); g.fillRect(0, 0, 2.4, h); g.fillRect(w - 2.4, 0, 2.4, h); for (const x of [11, 22, 33]) g.fillRect(x - 1, 0, 2, h);
    g.fillStyle = frame[2]; g.fillRect(0, 0, w, .8); g.fillStyle = frame[0]; g.fillRect(0, h - .8, w, .8);
  }, { grain: 7 });
  P.frame = paint(16, 32, frame, (g, w, h) => { fill(g, w, h, frame[2], frame[1], frame[1]); g.fillStyle = frame[0]; g.fillRect(0, h - 1, w, 1); }, { grain: 6 });
  const dg = tones(C.green, .6, .8, 1, 1.2);
  P.door = paint(24, 60, [...dg, '#c9a548'], (g, w, h) => { fill(g, w, h, dg[2], dg[2], dg[1]); g.fillStyle = dg[0]; g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h); for (const [y, hh] of [[4, 20], [28, 12], [44, 12]]) { g.fillStyle = dg[1]; g.fillRect(4, y, w - 8, hh); g.fillStyle = dg[3]; g.fillRect(4, y, w - 8, 1); g.fillStyle = dg[0]; g.fillRect(4, y + hh - 1, w - 8, 1); } g.fillStyle = '#c9a548'; g.fillRect(w - 4, 30, 2, 5); }, { grain: 7 });
  /* Out of the upper door: the yard, far too bright after this hall. Out of the lower one: the arcade, its columns and its orange seats. */
  const far = k => mix(k, C.haze, .35);
  P.yard = paint(32, 40, [C.sky, C.haze, C.sun, far(YARD.stone), far(YARD.cream), far(YARD.green)], (g, w, h) => {
    fill(g, w, h, C.sky, C.haze, C.sun); g.fillStyle = far(YARD.cream); g.fillRect(0, 12, w, 14); g.fillStyle = far(YARD.green); for (const x of [4, 14, 24]) g.fillRect(x, 15, 5, 4);
    g.fillStyle = far(YARD.stone); g.fillRect(0, 26, w, h); g.fillStyle = C.sun; g.fillRect(0, 30, w, 1); g.fillRect(0, 36, w, 1);
  }, { grain: 5 });
  P.arcade = paint(32, 40, [C.haze, C.sun, far(YARD.stone), far(YARD.cream), far(YARD.white), far(YARD.orange), mix(YARD.cream, C.back, .45)], (g, w, h) => {
    g.fillStyle = mix(YARD.cream, C.back, .45); g.fillRect(0, 0, w, h); g.fillStyle = C.haze; g.fillRect(0, 7, w, 20); g.fillStyle = C.sun; g.fillRect(0, 18, w, 9);
    g.fillStyle = far(YARD.white); for (const x of [3, 15, 27]) g.fillRect(x, 5, 3, 23);
    g.fillStyle = far(YARD.stone); g.fillRect(0, 27, w, h); g.fillStyle = C.sun; g.fillRect(0, 31, w, 1);
    g.fillStyle = far(YARD.orange); for (const x of [8, 11, 20, 23]) g.fillRect(x, 23, 2.4, 3.4);
  }, { grain: 5 });

  /* The clock: twelve marks and no hands. The hands are things of their own, because this one goes. Only the circle inside is shown. */
  const INK = '#22222a';
  P.clock = paint(48, 48, [INK, '#f2ecdc', '#d9d1bd'], (g, w, h) => {
    g.fillStyle = INK; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d9d1bd'; g.beginPath(); g.arc(24, 24, 21.6, 0, TAU); g.fill(); g.fillStyle = '#f2ecdc'; g.beginPath(); g.arc(23.4, 23, 20.4, 0, TAU); g.fill();
    g.strokeStyle = INK; g.lineCap = 'butt';
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12, from = i % 3 ? 17.2 : 15.4; g.lineWidth = i % 3 ? 1.5 : 2.3; g.beginPath(); g.moveTo(24 + Math.sin(a) * from, 24 - Math.cos(a) * from); g.lineTo(24 + Math.sin(a) * 19.6, 24 - Math.cos(a) * 19.6); g.stroke(); }
  }, { grain: 3 });
  P.dark = paint(8, 8, ['#2a2430', '#3a3342'], (g, w, h) => fill(g, w, h, '#3a3342', '#2a2430'), { grain: 5 });
  P.chalk = paint(16, 6, ['#f0eedc', '#c9c7b8', '#f2dc7a', '#e89aa8', '#5a5048', '#8a7f72'], (g, w, h) => { g.fillStyle = '#5a5048'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0eedc'; g.fillRect(1, 2, 4, 2); g.fillStyle = '#f2dc7a'; g.fillRect(6, 3, 3, 2); g.fillStyle = '#e89aa8'; g.fillRect(10, 2, 2, 2); g.fillStyle = '#8a7f72'; g.fillRect(12, 1, 4, 4); }, { grain: 3 });
  const R = tones(YARD.white, .5, .68, .86);
  P.radiator = paint(32, 20, R, (g, w, h) => { fill(g, w, h, R[2], R[1]); g.fillStyle = R[0]; for (let x = 0; x < w; x += 4) g.fillRect(x + 2.6, 1, 1.4, h - 2); g.fillRect(0, h - 1.4, w, 1.4); g.fillStyle = R[2]; for (let x = 0; x < w; x += 4) g.fillRect(x, 1, 1, h - 3); }, { grain: 6 });

  /* On the table: the edge of a stack of sheets, the paper band round it, a sheet of the exam from above, the little red book with
     the gold circle that every manual has, and the red pencil. */
  const paper = [C.paper, '#e4dcc8', '#cfc6b0', '#9a917e'];
  P.edges = paint(16, 8, paper, (g, w, h) => { g.fillStyle = paper[0]; g.fillRect(0, 0, w, h); g.fillStyle = paper[2]; for (let y = 1; y < h; y += 2) g.fillRect(0, y, w, .7); g.fillStyle = paper[3]; g.fillRect(0, h - .8, w, .8); }, { grain: 4 });
  P.sheet = paint(14, 20, [...paper, C.ink], (g, w, h) => { fill(g, w, h, paper[0], paper[0], paper[1]); g.fillStyle = C.ink; g.fillRect(3, 2, 8, 1); g.fillStyle = paper[3]; for (let y = 5; y < h - 2; y += 2) g.fillRect(2, y, 6 + (y * 5) % 5, .8); }, { grain: 4 });
  P.band = paint(16, 8, [C.band, mix(C.band, C.ink, .25), mix(C.band, '#ffffff', .4)], (g, w, h) => { g.fillStyle = C.band; g.fillRect(0, 0, w, h); g.fillStyle = mix(C.band, '#ffffff', .4); g.fillRect(0, 0, w, 1); g.fillStyle = mix(C.band, C.ink, .25); g.fillRect(0, h - 1, w, 1); }, { grain: 4 });
  const B = tones(C.red, .6, .85, 1, 1.2);
  P.manual = paint(14, 18, [...B, C.gold], (g, w, h) => { fill(g, w, h, B[3], B[2], B[1]); g.fillStyle = B[0]; g.fillRect(0, 0, 2, h); g.strokeStyle = C.gold; g.lineWidth = 1.3; g.beginPath(); g.arc(8, 8, 3.2, 0, TAU); g.stroke(); }, { grain: 5 });
  P.pencil = paint(16, 4, [C.red, mix(C.red, C.ink, .4), '#e8c9a0', C.ink], (g, w, h) => { g.fillStyle = C.red; g.fillRect(0, 0, w, h); g.fillStyle = mix(C.red, C.ink, .4); g.fillRect(0, h - 1, w, 1); g.fillStyle = '#e8c9a0'; g.fillRect(w - 3, 0, 3, h); g.fillStyle = C.ink; g.fillRect(w - 1, 1, 1, 2); }, { grain: 3 });
  return P;
}

export function createLook() {
  const S = pack(pictures()), mat = flat(S.map);
  mat.name = 'building hall';
  return { mat, at: S.at, glow: flat(null, { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }) };
}
