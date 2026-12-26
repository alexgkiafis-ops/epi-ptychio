/* Everything that stands in the yard and never moves, except plants (trees.js), vehicles and the pile of desks. */
import { flat } from '../engine/batch.js';
import { dice, fill, texture } from '../engine/paint.js';
import { loft, pose, shape } from '../engine/shapes.js';
import { BINS, BOLLARDS, CLEANER, COOLERS, EAST, KERB, NOTICE_BOARDS, PLANTERS, SEATS, SIGNS, SOUTH, WEST, NORTH, WET_SIGNS } from './layout.js';
import * as light from './light.js';
import { C } from './palette.js';
import { TAU, card, centred, crate, inset, join, mix, pack, paint, part, pipe, tone, tones, wear, write } from './kit.js';
import { addVehicles } from './vehicles.js';

/** Soil lies a little below the kerb's top, which is the height you stand at. */
export const SOIL = KERB - .03;

/** Colour of something under the arcade's roof, where the painted sun must not reach. */
export const DIM = '#' + (light.SHADE ?? [.66, .62, .74]).map(v => Math.round(v * 255 * 1.08).toString(16).padStart(2, '0')).join('');

/* ---------- Pictures ---------- */

const blobs = (g, rnd, n, w, h, colours, min, max, squash = .6) => {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = min + rnd() * (max - min), a = rnd() * 3;
    g.fillStyle = colours[Math.floor(rnd() * colours.length)];
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * squash, a, 0, TAU); g.fill(); }
  }
};

function ground() {
  const rnd = dice(23), o = tones(mix(C.ochre, C.stripe, .3), .5, .74, 1, 1.12, 1.3), bare = ['#8f8d88', '#b3afa4'];
  const kerb = paint(64, 24, [...o, ...bare], (g, w, h) => {
    g.fillStyle = o[4]; g.fillRect(0, 0, w, 7);
    g.fillStyle = o[3]; g.fillRect(0, 7, w, h);
    g.fillStyle = o[2]; g.fillRect(0, 7, w, 1.2); g.fillRect(0, h - 5, w, 5);
    for (let i = 0; i < 5; i++) g.fillRect(rnd() * w, h - 8 - rnd() * 2, 4 + rnd() * 8, 4);
    g.fillStyle = o[1]; g.fillRect(0, h - 1.6, w, 2); g.fillRect(31, 7, 1, h);
    /* Paint knocked off the concrete, mostly along the edge and the foot. */
    for (let i = 0; i < 6; i++) {
      const x = rnd() * w, y = i < 3 ? 6 + rnd() * 3 : 13 + rnd() * 8, r = 1.6 + rnd() * 2.6;
      for (const dx of [-w, 0, w]) { g.fillStyle = bare[0]; g.beginPath(); g.ellipse(x + dx, y, r, r * .6, rnd(), 0, TAU); g.fill(); g.fillStyle = bare[1]; g.beginPath(); g.ellipse(x + dx - .4, y - .4, r * .62, r * .32, 0, 0, TAU); g.fill(); }
    }
  }, { grain: 7 });

  const s = tones(C.soil, .6, .8, 1, 1.2), leaf = [tone(C.leaf, .78), tone(C.leaf, 1.12)];
  const soil = paint(64, 64, [...s, ...leaf, mix(C.rust, C.soil, .3), '#a39a88'], (g, w, h) => {
    g.fillStyle = s[2]; g.fillRect(0, 0, w, h);
    blobs(g, rnd, 26, w, h, [s[1], s[1], s[3]], 3, 8);
    blobs(g, rnd, 30, w, h, [s[0], s[1]], 1, 2.5);
    /* Thin grass that never quite took, dead leaves, a few stones. */
    g.lineWidth = 1; g.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const x = rnd() * w, y = rnd() * h;
      for (let k = 0; k < 6; k++) {
        const a = x + (rnd() - .5) * 8, b = y + (rnd() - .5) * 6, lean = (rnd() - .5) * 3;
        g.strokeStyle = leaf[k % 2];
        for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(a + dx, b + dy); g.lineTo(a + dx + lean, b + dy - 2.5 - rnd() * 2); g.stroke(); }
      }
    }
    blobs(g, rnd, 22, w, h, [mix(C.rust, C.soil, .3)], .8, 1.5, .5);
    blobs(g, rnd, 9, w, h, ['#a39a88'], .7, 1.2, .8);
  }, { grain: 22 });
  return { kerb: flat(texture(kerb)), soil: flat(texture(soil)) };
}

function pictures() {
  const rnd = dice(5), W = tones(C.white, .6, .8, 1), steel = ['#585d66', '#83888c', '#b2b6b3'], O = tones(C.orange, .55, .78, 1, 1.25);
  const Y = tones(C.stripe, .62, .82, 1, 1.25), paper = ['#f6f1e4', '#f3e7a6', '#f4c9c2', '#cfe3ee', '#e9e2cf'];
  const P = {};
  P.steel = paint(8, 16, steel, (g, w, h) => fill(g, w, h, steel[2], steel[1], steel[1], steel[0]), { grain: 10 });
  P.dark = paint(8, 8, ['#22222a', '#34343e', '#4a4a56'], (g, w, h) => fill(g, w, h, '#4a4a56', '#34343e', '#22222a'), { grain: 8 });
  P.white = paint(12, 16, W, (g, w, h) => fill(g, w, h, W[2], W[2], W[1], W[1]), { grain: 7 });

  /* No parking, and the smaller print underneath. */
  P.sign = paint(36, 44, [W[2], W[1], C.red, tone(C.red, .7), C.ink], (g, w, h) => {
    fill(g, w, h, W[2], W[2], W[1]);
    g.strokeStyle = C.ink; g.lineWidth = 1; g.strokeRect(1.5, 1.5, w - 3, h - 3);
    g.strokeStyle = C.red; g.lineWidth = 3.2;
    g.beginPath(); g.arc(18, 18, 12.4, 0, TAU); g.stroke();
    g.lineWidth = 2.6; g.beginPath(); g.moveTo(9.6, 9.6); g.lineTo(26.4, 26.4); g.stroke();
    g.strokeStyle = tone(C.red, .7); g.lineWidth = 1; g.beginPath(); g.arc(18, 18, 14, .3, 2.2); g.stroke();
  }, { grain: 4, after: g => {
    write(g, 'P', 14, 11, C.ink, { size: 20, weight: 800 });
    g.fillStyle = C.ink; for (let x = 5; x < 31; x += 3 + (x * 7 % 4)) { g.fillRect(x, 36, 2, 1); g.fillRect(x + 1, 39, 2, 1); }
  } });
  const WORDS = ['ΚΑΙ ΕΣΥ', 'ΟΥΤΕ 5\'', 'ΠΟΤΕ', 'ΣΟΒΑΡΑ'];
  P.words = paint(36, 44, [W[2], W[1], C.ink], (g, w, h) => { g.fillStyle = W[2]; g.fillRect(0, 0, w, h); g.fillStyle = W[1]; for (let i = 0; i < 4; i++) g.fillRect(0, i * 11 + 9, w, 2); },
    { grain: 3, after: (g, w) => WORDS.forEach((t, i) => centred(g, t, w / 2, i * 11 + 2, C.ink)) });

  /* Bins */
  P.bin = paint(48, 28, [...O, W[2], C.ink], (g, w, h) => {
    fill(g, w, h, O[3], O[2], O[2], O[1]);
    g.fillStyle = O[1]; for (let x = 0; x < w; x += 8) g.fillRect(x, 3, 1.2, h);
    g.fillStyle = O[0]; g.fillRect(0, h - 2, w, 2);
    for (let i = 0; i < 6; i++) g.fillRect(rnd() * w, h - 7 + rnd() * 4, 2 + rnd() * 4, 1);
    g.fillStyle = W[2]; g.fillRect(19, 9, 10, 11);
    g.fillStyle = C.ink; g.fillRect(23, 11, 2, 2); g.fillRect(22, 13, 4, 3); g.fillRect(21, 16, 2, 2); g.fillRect(25, 16, 2, 2); g.fillRect(26.5, 12, 2, 1.2);
  }, { grain: 9 });
  const blue = ['#22407c', '#3058a6', '#4d79c4', '#86a8dd'];
  P.bag = paint(24, 10, blue, (g, w, h) => {
    fill(g, w, h, blue[2], blue[1], blue[0]);
    g.strokeStyle = blue[3]; g.lineWidth = .9;
    for (let x = 1; x < w; x += 3.4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (x * 5 % 3) - 1, 4 + x % 4); g.stroke(); }
    g.fillStyle = blue[0]; for (let x = 0; x < w; x += 5) g.fillRect(x + 2, h - 3, 2, 3);
  }, { grain: 12 });
  P.hole = paint(8, 8, ['#14141c', '#22222c'], (g, w, h) => fill(g, w, h, '#22222c', '#14141c'), { grain: 5 });
  const st = tones(C.stone, .55, .78, 1, 1.15);
  P.stone = paint(56, 24, [...st, '#6f6a62'], (g, w, h) => {
    fill(g, w, h, st[3], st[2], st[2], st[1]);
    g.fillStyle = st[1]; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 3, w, 3);
    g.fillStyle = st[0]; g.fillRect(0, 2, w, .8); for (let x = 0; x < w; x += 14) g.fillRect(x, 0, 1, h);
    for (let i = 0; i < 110; i++) { g.fillStyle = i % 3 ? '#6f6a62' : st[3]; g.fillRect(rnd() * w, 3 + rnd() * (h - 6), 1.2, 1.2); }
  }, { grain: 16 });
  P.bollard = paint(8, 32, [C.ink, '#3a3630', ...Y], (g, w, h) => {
    g.fillStyle = '#3a3630'; g.fillRect(0, 0, w, h);
    for (const y of [3, 14]) { fill(g, w, h, Y[3], Y[2]); g.fillStyle = Y[2]; g.fillRect(0, y, w, 6); g.fillStyle = Y[1]; g.fillRect(0, y + 5, w, 1); }
    g.fillStyle = '#3a3630'; g.fillRect(0, 0, w, 3); g.fillRect(0, 9, w, 5); g.fillRect(0, 20, w, h);
    g.fillStyle = C.ink; g.fillRect(0, h - 3, w, 3); g.fillRect(0, 12.6, w, 1.4);
    g.fillStyle = Y[0]; g.fillRect(2, 16, 2, 1); g.fillRect(5, 6, 2, 1);
  }, { grain: 8 });

  /* Air conditioners */
  P.cooler = paint(40, 26, [...W, '#3b4048', '#23262c', '#8f8f86', mix(C.rust, '#603020', .4)], (g, w, h) => {
    fill(g, w, h, W[2], W[2], W[1]);
    g.fillStyle = W[1]; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 2, w, 2); g.fillRect(27, 2, .8, h - 4);
    g.fillStyle = '#23262c'; g.beginPath(); g.arc(14, 13, 10.4, 0, TAU); g.fill();
    g.strokeStyle = '#8f8f86'; g.lineWidth = .9;
    for (const r of [3.4, 6.6, 9.6]) { g.beginPath(); g.arc(14, 13, r, 0, TAU); g.stroke(); }
    for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(14, 13); g.lineTo(14 + Math.cos(a * TAU / 6 + .3) * 10, 13 + Math.sin(a * TAU / 6 + .3) * 10); g.stroke(); }
    g.fillStyle = '#3b4048'; g.beginPath(); g.arc(14, 13, 2.2, 0, TAU); g.fill();
    g.fillStyle = '#8f8f86'; for (let y = 4; y < 16; y += 2) g.fillRect(30, y, 8, .9);
    g.fillStyle = '#3b4048'; g.fillRect(30, 18, 5, 3);
    g.fillStyle = mix(C.rust, '#603020', .4); g.fillRect(6, h - 3, 1, 3); g.fillRect(22, h - 4, 1.2, 4); g.fillRect(33, h - 2, 4, 1);
  }, { grain: 6 });

  /* Notice boards: white frame, green cloth, paper nobody takes down. */
  const cloth = tones(mix(C.green, '#3f8a5c', .45), .72, 1, 1.2);
  const board = seed => {
    const r = dice(seed);
    return paint(50, 46, [...W, ...cloth, ...paper, C.red, '#7f8793', C.ink], (g, w, h) => {
      g.fillStyle = W[2]; g.fillRect(0, 0, w, h);
      g.fillStyle = W[1]; g.fillRect(0, h - 2, w, 2); g.fillRect(w - 1.4, 0, 1.4, h);
      fill(g, w, h, cloth[1], cloth[1], cloth[0]); g.fillRect(4, 4, w - 8, h - 8);
      g.fillStyle = cloth[0]; g.fillRect(4, 4, w - 8, 1.6); g.fillRect(4, 4, 1.4, h - 8);
      g.fillStyle = W[2]; g.fillRect(w / 2 - 1, 3, 2, h - 6);
      for (let i = 0; i < 7; i++) {
        const pw = 7 + r() * 8, ph = 8 + r() * 9, x = 6 + r() * (w - 13 - pw), y = 6 + r() * (h - 13 - ph);
        g.save(); g.translate(x + pw / 2, y + ph / 2); g.rotate((r() - .5) * .22);
        g.fillStyle = paper[Math.floor(r() * paper.length)]; g.fillRect(-pw / 2, -ph / 2, pw, ph);
        g.fillStyle = i % 3 ? '#7f8793' : C.red; g.fillRect(-pw / 2 + 1, -ph / 2 + 1.4, pw - 2 - r() * 3, 1.6);
        g.fillStyle = '#7f8793'; for (let k = 4.4; k < ph - 2; k += 2) g.fillRect(-pw / 2 + 1, -ph / 2 + k, pw - 2 - r() * 4, .8);
        if (i === 2) { g.fillStyle = C.ink; for (let k = 1; k < pw - 1; k += 2) g.fillRect(-pw / 2 + k, ph / 2 - 3, .7, 3); }
        g.fillStyle = C.red; g.fillRect(-.8, -ph / 2 + .2, 1.6, 1.4);
        g.restore();
      }
      /* The glass */
      g.fillStyle = 'rgba(255,255,255,.3)';
      for (const x of [7, 13, 31]) { g.beginPath(); g.moveTo(x, h - 4); g.lineTo(x + 13, 4); g.lineTo(x + (x > 30 ? 18 : 15), 4); g.lineTo(x + (x > 30 ? 5 : 2), h - 4); g.fill(); }
    }, { grain: 8 });
  };
  P.board1 = board(31); P.board2 = board(77);

  /* Seats of the arcade */
  P.seat = paint(20, 28, O, (g, w, h) => {
    fill(g, w, h, O[3], O[2], O[2], O[1]);
    g.fillStyle = O[1]; g.fillRect(0, 15, w, 1.4); g.fillRect(0, h - 2, w, 2);
    g.fillStyle = O[0]; for (const x of [5, 9, 13]) g.fillRect(x, 3, 2, 5);
    g.fillStyle = O[3]; g.fillRect(2, 17.5, w - 4, 1.4);
    g.fillStyle = O[1]; g.fillRect(3, 22, 6, 1); g.fillRect(11, 24, 5, 1);
  }, { grain: 9 });

  /* The guard's things */
  P.wet = paint(40, 60, [...Y, C.ink, C.red], (g, w, h) => {
    fill(g, w, h, Y[3], Y[2], Y[2], Y[1]);
    g.fillStyle = Y[1]; g.fillRect(0, h - 3, w, 3);
    g.fillStyle = C.ink; g.fillRect(2, 2, w - 4, 1); g.fillRect(2, 11, w - 4, 1);
    /* A pigeon losing its footing, inside a triangle. */
    g.strokeStyle = C.ink; g.lineWidth = 2; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(20, 14); g.lineTo(35, 40); g.lineTo(5, 40); g.closePath(); g.stroke();
    g.fillStyle = C.ink;
    g.save(); g.translate(20, 31); g.rotate(-.75);
    g.beginPath(); g.ellipse(0, 0, 5.4, 3.4, 0, 0, TAU); g.fill();
    g.beginPath(); g.arc(5.6, -3.2, 2.3, 0, TAU); g.fill();
    g.fillRect(7.4, -3.6, 2.6, 1); g.fillRect(-9, -.6, 4.4, 1.6);
    g.fillRect(-1, 2.6, 1.1, 5); g.fillRect(2.4, 2.4, 1.1, 4.4);
    g.restore();
    g.fillRect(12, 38, 16, 1);
  }, { grain: 5, after: (g, w) => { centred(g, 'ΠΡΟΣΟΧΗ', w / 2, 3, C.ink); centred(g, 'ΒΡΕΓΜΕΝΟ', w / 2, 43, C.ink); centred(g, 'ΔΑΠΕΔΟ', w / 2, 51, C.ink); } });
  P.yellow = paint(8, 8, Y, (g, w, h) => fill(g, w, h, Y[2], Y[1], Y[0]), { grain: 6 });
  const B = ['#1d4f8f', '#2b6cb8', '#4c8fd6', '#9cc4ec'];
  P.bucket = paint(32, 16, [...B, W[2]], (g, w, h) => {
    fill(g, w, h, B[2], B[1], B[1], B[0]);
    g.fillStyle = B[3]; g.fillRect(0, 0, w, 2); g.fillStyle = B[0]; g.fillRect(0, 2, w, 1);
    g.fillStyle = B[2]; for (let x = 0; x < w; x += 8) g.fillRect(x + 2, 4, 1.5, h);
    g.fillStyle = W[2]; g.fillRect(12, 6, 8, 5);
  }, { grain: 8 });
  P.suds = paint(12, 12, ['#6f8796', '#93abb8', '#dfe9ec', '#ffffff'], (g, w, h) => {
    g.fillStyle = '#6f8796'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#93abb8'; g.beginPath(); g.ellipse(6, 6, 5, 4, .4, 0, TAU); g.fill();
    g.fillStyle = '#ffffff'; for (const [x, y, r] of [[3, 4, 1.8], [5, 3, 1.4], [8, 8, 1.6], [4, 8, 1]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  }, { grain: 10 });
  const K = ['#8a6a44', '#a98458', '#c7a06c', '#dcbb8a'];
  P.mat = paint(40, 28, [...K, C.ink, '#5a4a3a'], (g, w, h) => {
    fill(g, w, h, K[2], K[2]);
    g.fillStyle = K[1]; g.fillRect(0, 0, w, 1.4); g.fillRect(0, h - 1.4, w, 1.4); g.fillRect(12.6, 0, 1, h); g.fillRect(27, 0, 1, h);
    g.fillStyle = K[3]; g.fillRect(0, 12, w, 3.4);
    g.fillStyle = K[0]; for (let x = 0; x < w; x += 2) g.fillRect(x, 26.4, 1, 1.6);
    /* Paw prints: the only way anybody got here. */
    g.fillStyle = '#5a4a3a';
    for (const [x, y] of [[5, 20], [10, 8], [18, 21], [23, 7]]) { g.fillRect(x, y, 3, 2.4); for (const d of [-1, 1, 3]) g.fillRect(x + d, y - 2, 1.2, 1.2); }
    g.strokeStyle = C.ink; g.lineWidth = 1; g.beginPath(); g.moveTo(33, 22); g.lineTo(33, 7); g.moveTo(30, 10); g.lineTo(33, 6.4); g.lineTo(36, 10); g.stroke();
  }, { grain: 9 });
  return P;
}

/* ---------- Shapes ---------- */

/** Solid shape of a collision solid: used by the yard for walls and by the tools. */
export const prism = s => !s.edges ? loft([[s.y0, s.r], [s.y1, s.r]], 8) : shape(tri => {
  const p = s.points, n = p.length;
  p.forEach(([x, z], i) => { const [a, c] = p[(i + 1) % n]; tri([a, s.y0, c, 0, 0], [x, s.y0, z, 0, 0], [x, s.y1, z, 0, 0]); tri([a, s.y0, c, 0, 0], [x, s.y1, z, 0, 0], [a, s.y1, c, 0, 0]); });
  for (let i = 1; i + 1 < n; i++) tri([p[0][0], s.y1, p[0][1], 0, 0], [p[i + 1][0], s.y1, p[i + 1][1], 0, 0], [p[i][0], s.y1, p[i][1], 0, 0]);
}, { flat: true });

const clockwise = points => {
  let area = 0;
  points.forEach(([x, z], i) => { const [a, b] = points[(i + 1) % points.length]; area += x * b - a * z; });
  return area > 0 ? [...points].reverse() : points;
};

/** A raised bed: kerb all round, soil inside, and the hose that waters nothing. */
function planter(b, G, S, { id, points }, k) {
  const out = clockwise(points), inn = inset(out, .17), n = out.length, TOP = 1 - 7 / 24, U = 1.6;
  let run = 0;
  const kerb = shape(tri => {
    const q = (a, bb, c, d, u0, u1, v0, v1) => { tri([...a, u0, v0], [...bb, u1, v0], [...c, u1, v1]); tri([...a, u0, v0], [...c, u1, v1], [...d, u0, v1]); };
    out.forEach(([x, z], i) => {
      const j = (i + 1) % n, [a, c] = out[j], [ix, iz] = inn[i], [jx, jz] = inn[j], u0 = run / U, u1 = (run += Math.hypot(a - x, c - z)) / U;
      if (!(x === WEST && a === WEST || z === NORTH && c === NORTH)) q([x, 0, z], [a, 0, c], [a, KERB, c], [x, KERB, z], u0, u1, 0, TOP);
      q([x, KERB, z], [a, KERB, c], [jx, KERB, jz], [ix, KERB, iz], u0, u1, TOP, 1);
      q([jx, SOIL - .04, jz], [ix, SOIL - .04, iz], [ix, KERB, iz], [jx, KERB, jz], u1, u0, TOP - .2, TOP);
    });
  }, { flat: true });
  b.add(kerb, G.kerb, { line: true });
  b.add(shape(tri => { for (let i = 1; i + 1 < n; i++) tri(...[0, i, i + 1].map(m => [inn[m][0], SOIL, inn[m][1], inn[m][0] / 2.4, inn[m][1] / 2.4])); }, { flat: true }), G.soil, { tint: id === 'northeast' ? '#e9f7c8' : id === 'west' ? '#dfe6cf' : '#ffffff' });

  /* The hose: once round the bed, sagging off course, with a loose end. */
  const rnd = dice(41 + k * 7), ring = inset(out, .52), path = [];
  ring.forEach(([x, z], i) => {
    const [a, c] = ring[(i + 1) % n], len = Math.hypot(a - x, c - z), steps = Math.max(1, Math.round(len / 1.5));
    for (let m = 0; m < steps; m++) { const t = m / steps; path.push([x + (a - x) * t + (rnd() - .5) * .22, SOIL + .022, z + (c - z) * t + (rnd() - .5) * .22, .022]); }
  });
  const end = path[0];
  path.push([end[0] + .5, SOIL + .09, end[2] + .35, .022], [end[0] + .62, SOIL + .1, end[2] + .5, .022]);
  b.add(pipe(path, 3, S.at.dark, { smooth: false }), S.material, { tint: '#8a8a90' });
}

let stuff = null;
/** Pictures and material of the small things, made once: { at, material }. */
export function props() {
  if (!stuff) { stuff = pack(pictures()); stuff.material = flat(stuff.map); }
  return stuff;
}

/** A yellow sign that stands like a tent: «ΠΡΟΣΟΧΗ, ΒΡΕΓΜΕΝΟ ΔΑΠΕΔΟ». Its faces look along z. */
export function wetSign(at) {
  return shape(tri => {
    const w = .22, h = .7, d = .2, q = (a, bb, c, e, r) => { tri([...a, r[0], r[1]], [...bb, r[2], r[1]], [...c, r[2], r[3]]); tri([...a, r[0], r[1]], [...c, r[2], r[3]], [...e, r[0], r[3]]); };
    q([-w, 0, d], [w, 0, d], [w, h, .015], [-w, h, .015], at.wet);
    q([w, 0, -d], [-w, 0, -d], [-w, h, -.015], [w, h, -.015], at.wet);
    q([w, 0, d], [w, 0, -d], [w, h, -.015], [w, h, .015], at.yellow);
    q([-w, 0, -d], [-w, 0, d], [-w, h, .015], [-w, h, -.015], at.yellow);
    q([-w, h, .015], [w, h, .015], [w, h, -.015], [-w, h, -.015], at.yellow);
  }, { flat: true });
}

export function addThings(b) {
  const G = ground(), S = props(), at = S.at;
  const add = (s, o) => b.add(s, S.material, o);

  PLANTERS.forEach((p, k) => planter(b, G, S, p, k));

  /* No parking. The van is under three of them, and has read them all. */
  const plate = (pic, w, h, y, lean = 0) => placedAt(crate(-w / 2, w / 2, -h / 2, h / 2, 0, .024, { Z: pic, all: at.steel }), 0, y, .03, 0, lean);
  const placedAt = (s, x, y, z, ry = 0, rz = 0) => ({ s, m: pose(x, y, z, ry, 1, 0, rz) });
  const word = i => part(at.words, 0, i / 4, 1, (i + .91) / 4);
  const POSTS = [
    { lean: .035, plates: [plate(at.sign, .5, .61, 2.28, .03), plate(word(0), .5, .14, 1.86, -.05)] },
    { lean: -.02, plates: [plate(at.sign, .5, .61, 2.3, -.02), plate(at.sign, .42, .51, 1.71, .05), plate(at.sign, .34, .41, 1.22, -.07), plate(word(1), .5, .14, .9, .04)] },
    { lean: .09, plates: [plate(at.sign, .5, .61, 2.27, .05), plate(word(2), .5, .14, 1.86, .1), plate(word(3), .5, .14, 1.69, -.04)] }
  ];
  SIGNS.forEach(({ x, z }, i) => {
    const post = POSTS[i % POSTS.length], m = pose(x, 0, z, 0, 1, 0, post.lean);
    add(pipe([[0, 0, 0, .032], [0, 2.62, 0, .032]], 5, at.steel), { at: m, line: true });
    for (const p of post.plates) add(p.s, { at: m.clone().multiply(p.m), line: true });
  });

  /* Bins: orange with a blue bag folded over the rim, and one of stone. */
  const bin = join(wear(loft([[0, .25], [.03, .27], [.8, .31]], 6), at.bin), wear(loft([[.74, .325], [.9, .34], [.95, .31]], 6), at.bag), wear(loft([[.959, .27], [.96, .02]], 6), at.hole));
  const stone = join(wear(loft([[0, .4], [.84, .43], [.86, .4]], 4), at.stone), wear(loft([[.86, .36], [.93, .37], [.95, .3]], 4), at.dark), wear(loft([[.959, .26], [.96, .02]], 4), at.hole));
  BINS.forEach(({ x, z, look }, i) => add(look === 'stone' ? stone : bin, { at: pose(x, 0, z, look === 'stone' ? Math.PI / 4 : i * 1.3 + .4), line: true }));

  const bollard = wear(loft([[0, .095], [.98, .095], [1.03, .06]], 6), at.bollard);
  BOLLARDS.forEach(({ x, z }, i) => add(bollard, { at: pose(x, 0, z, i * 2.1, 1, 0, [.02, -.05, .03][i % 3]), line: true }));

  /* Air conditioners on the east wall, their brackets, and the pipes that find their own way up. */
  COOLERS.forEach(([z0, z1, y0, y1], i) => {
    const x0 = EAST - .4, zm = (z0 + z1) / 2;
    add(crate(x0, EAST, y0 + .06, y1, z0 + .03, z1 - .03, { x: at.cooler, all: at.white }), { line: true });
    for (const z of [z0 + .16, z1 - .16]) add(crate(x0 + .05, EAST, y0, y0 + .06, z - .03, z + .03, at.steel), { tint: '#9a9a9a' });
    /* The longest run goes above the other three bends. */
    const up = 3.02 + [3, 1, 2, 0][i] * .08, side = i % 2 ? z1 - .08 : z0 + .08;
    add(pipe([[EAST - .04, y1 - .12, side, .05], [EAST - .04, up, side, .05], [EAST - .04, up, -1.86, .05]], 4, at.white, { smooth: false, spin: TAU / 8 }), { line: true });
    add(pipe([[x0 + .1, y0 + .1, zm + .2, .018], [EAST - .03, y0 - .12, zm + .26, .018], [EAST - .03, .03, zm + .3 - i * .04, .018]], 3, at.dark, { smooth: false }));
  });

  /* Four glass cases on the south wall. */
  const { x0, x1, y0, y1 } = NOTICE_BOARDS, wide = (x1 - x0) / 4;
  for (let i = 0; i < 4; i++) {
    const pic = at[i % 2 ? 'board2' : 'board1'], flip = i > 1 ? [pic[2], pic[1], pic[0], pic[3]] : pic;
    add(crate(x0 + i * wide + .045, x0 + (i + 1) * wide - .045, y0, y1, SOUTH - .11, SOUTH, { z: flip, all: at.white }), { line: true });
  }

  /* Orange seats on a steel beam, under the arcade. One shell went missing years ago. */
  const shell = join(
    crate(-.23, .23, 0, .05, 0, .42, { all: part(at.seat, 0, .6, 1, 1) }),
    crate(-.23, .23, -.02, .44, -.05, 0, { Z: part(at.seat, 0, 0, 1, .55), all: part(at.seat, 0, .62, 1, .9) })
  );
  for (const row of SEATS.rows) {
    const n = Math.round((row.x1 - row.x0) / .55), z = SEATS.z + .16;
    add(crate(row.x0 + .05, row.x1 - .05, .3, .37, z + .14, z + .21, at.dark), { lit: false, tint: DIM });
    for (const x of [row.x0 + .3, row.x1 - .3]) add(join(crate(x - .03, x + .03, .02, .3, z + .14, z + .2, at.dark), crate(x - .04, x + .04, 0, .03, z - .08, z + .42, at.dark)), { lit: false, tint: DIM });
    for (let i = 0; i < n; i++) if (i !== row.gone) add(shell, { at: pose(row.x0 + (i + .5) * .55, .38, z, 0, 1, -.1), line: true, lit: false, tint: DIM });
  }

  /* Around the guard: wet-floor signs, the bucket, and the cardboard that is the only dry spot. */
  const sign = wetSign(at);
  const inside = { line: true, lit: false, tint: DIM };
  WET_SIGNS.forEach(({ x, z, turn = 0 }) => add(sign, { ...inside, at: pose(x, 0, z, Math.PI / 2 + turn) }));
  const cx = CLEANER.x, cz = CLEANER.z;
  for (const [x, z, turn] of [[-.5, -1.25, .3], [-.35, 1.5, -.25], [1.3, -.9, .9]]) add(sign, { ...inside, at: pose(cx + x, 0, cz + z, Math.PI / 2 + turn) });
  add(sign, { ...inside, at: pose(cx + 1.45, .2, cz + 1.75, .6, 1, 0, Math.PI / 2 - .05) });
  add(join(wear(loft([[0, .15], [.3, .19], [.32, .2]], 8), at.bucket), wear(loft([[.3, .175], [.301, .02]], 8), at.suds)), { ...inside, at: pose(cx - .1, 0, cz + .78, 1) });
  add(pipe([[-.19, .3, 0, .012], [-.16, .5, 0, .012], [0, .56, 0, .012], [.16, .5, 0, .012], [.19, .3, 0, .012]], 3, at.steel, { smooth: false }), { lit: false, tint: DIM, at: pose(cx - .1, 0, cz + .78, 1, 1, .5) });
  add(card([-.62, .014, .48], [.62, .014, .48], [.62, .014, -.48], [-.62, .014, -.48], at.mat), { lit: false, tint: DIM, at: pose(cx - .02, 0, cz + .02, Math.PI / 2 + .12) });

  addVehicles(b);
}
