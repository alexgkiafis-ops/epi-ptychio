/* The two vans of the university and the moped. None of them has moved for years.
   A van is one hull lofted from rear to nose; everything else on it is paint and a few stickers. */
import { flat } from '../engine/batch.js';
import { dice, fill } from '../engine/paint.js';
import { loft, pose, shape } from '../engine/shapes.js';
import { MOPED, VANS } from './layout.js';
import { C } from './palette.js';
import { TAU, card, centred, crate, join, pack, paint, part, pipe, tone, tones, wear, write } from './kit.js';
import { plants, tuft } from './trees.js';

/* Stations from rear to nose: [z, floor, belt, roof, half width at floor, at belt, at roof].
   `screen` is the station where the windscreen starts (its top edge). */
const BODY = {
  navy: { screen: 2, y: [.24, 1.98], wheels: [[1.5, .35], [-1.45, .35]], track: .69, stations: [
    [-2.45, .3, 1.08, 1.94, .86, .88, .78], [-2.33, .28, 1.08, 1.96, .88, .9, .8], [.9, .28, 1.08, 1.95, .88, .9, .8],
    [1.62, .28, 1.08, 1.14, .88, .9, .84], [2.3, .28, 1, 1.03, .88, .88, .82], [2.45, .3, .92, .98, .84, .84, .78]] },
  silver: { screen: 2, y: [.24, 1.84], wheels: [[1.28, .31], [-1.3, .31]], track: .62, stations: [
    [-2.15, .32, 1, 1.7, .77, .81, .7], [-2.04, .3, 1, 1.8, .81, .83, .73], [.35, .3, 1, 1.78, .81, .83, .73],
    [1.15, .3, 1, 1.06, .81, .83, .77], [1.98, .3, .84, .88, .8, .8, .74], [2.15, .32, .76, .8, .76, .76, .7]] }
};

/* ---------- Pictures ---------- */

const GLASS = ['#1f2f3c', '#33495a', '#557584', '#9fc3c6'];

function pictures() {
  const rnd = dice(61), P = {}, W = tones(C.white, .6, .8, 1), Y = tones(C.stripe, .7, 1, 1.25), dust = '#b9a583';
  const pane = (g, pts, glare = true) => {
    g.fillStyle = GLASS[1]; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
    g.save(); g.clip();
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    g.fillStyle = GLASS[0]; g.fillRect(x0, y0 + (y1 - y0) * .62, x1 - x0, y1 - y0);
    if (glare) { g.fillStyle = GLASS[2]; for (const k of [.25, .55]) { const x = x0 + (x1 - x0) * k; g.beginPath(); g.moveTo(x, y1); g.lineTo(x + 7, y0); g.lineTo(x + 10, y0); g.lineTo(x + 3, y1); g.fill(); } }
    g.fillStyle = GLASS[3]; g.fillRect(x0, y0, x1 - x0, 1);
    g.restore();
  };

  /* Side views, nose to the left. The other side wears the same picture mirrored, so no letters here. */
  const side = (look, w, h) => {
    const navy = look === 'navy', B = navy ? tones(C.navy, .62, .82, 1, 1.28) : tones(C.silver, .58, .78, 1, 1.18), trim = navy ? B[0] : '#4b525a';
    const { stations: S, y, wheels } = BODY[look], z1 = S[5][0], L = z1 - S[0][0], X = z => (z1 - z) / L * w, Yp = v => (y[1] - v) / (y[1] - y[0]) * h;
    return paint(w, h, [...B, ...Y, ...GLASS, trim, '#17171c', dust, W[2], C.red, '#e9d9a6'], (g) => {
      fill(g, w, h, B[3], B[2], B[2], B[1]);
      /* glass */
      const top = Yp(S[2][3]) + 4, sill = Yp(S[2][2]) - 2.5, a = X(S[3][0]) + 2.5, b = X(S[2][0]) + 1;
      pane(g, [[a + 3, sill], [b + 1, top], [X(.1), top], [X(.1), sill]]);
      if (navy) { pane(g, [[X(-.02), top], [X(-1.1), top], [X(-1.1), sill], [X(-.02), sill]], false); pane(g, [[X(-1.22), top], [X(-2.18), top], [X(-2.18), sill], [X(-1.22), sill]], false); }
      else { pane(g, [[X(-.04), top], [X(-.95), top], [X(-.95), sill], [X(-.04), sill]]); pane(g, [[X(-1.05), top], [X(-1.92), top], [X(-1.82), sill], [X(-1.05), sill]]); }
      /* the yellow stripe */
      const sy = Yp(navy ? 1.02 : .92);
      g.fillStyle = Y[1]; g.fillRect(0, sy, w, navy ? 3.4 : 4.6); g.fillStyle = Y[0]; g.fillRect(0, sy + (navy ? 2.6 : 3.8), w, .9);
      /* doors, handles, lamps */
      g.fillStyle = B[0];
      for (const z of navy ? [.1, -1.16, -2.24] : [.04, -1, -1.98]) g.fillRect(X(z), top - 2, .9, h);
      g.fillRect(a + 1.5, sill + 1, .9, h);
      g.fillStyle = '#17171c'; for (const z of navy ? [-.02, -1.05] : [-.06, -.9]) g.fillRect(X(z) - 4, sy + 6, 3.2, 1.3);
      g.fillStyle = '#e9d9a6'; g.fillRect(0, Yp(navy ? .98 : .86), 4, 4.2);
      g.fillStyle = C.red; g.fillRect(w - 3, Yp(navy ? 1.3 : 1.5), 3, navy ? 9 : 14);
      /* cladding low down, and the arches */
      g.fillStyle = trim; g.fillRect(0, h - (navy ? 3 : 8), w, 8); if (!navy) g.fillRect(0, h - 14, 7, 14), g.fillRect(w - 8, h - 14, 8, 14);
      for (const [z, r] of wheels) { g.fillStyle = '#17171c'; g.beginPath(); g.arc(X(z), Yp(r) + 1, (r + .1) / L * w, 0, TAU); g.fill(); }
      /* years of dust, thickest low down */
      g.fillStyle = dust; g.globalAlpha = .5;
      for (let i = 0; i < 46; i++) g.fillRect(rnd() * w, h * (.5 + rnd() * .5), 2 + rnd() * 7, 1 + rnd() * 1.6);
      if (navy) for (let i = 0; i < 14; i++) g.fillRect(rnd() * w, sill + 1, 1, 3 + rnd() * 9);
      g.globalAlpha = 1;
    }, { grain: navy ? 9 : 7 });
  };
  P.navySide = side('navy', 128, 52);
  P.silverSide = side('silver', 112, 48);

  /* From the front: windscreen, then everything below it. */
  const screen = look => paint(64, 36, [...GLASS, dust, W[2], '#17171c', '#d9cdb4'], (g, w, h) => {
    fill(g, w, h, GLASS[2], GLASS[1], GLASS[1], GLASS[0]);
    g.fillStyle = '#17171c'; g.fillRect(0, 0, w, 1.6); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h); g.fillRect(0, h - 2.4, w, 3);
    g.fillStyle = GLASS[3]; g.beginPath(); g.moveTo(6, h - 3); g.lineTo(20, 2); g.lineTo(25, 2); g.lineTo(11, h - 3); g.fill();
    g.strokeStyle = '#17171c'; g.lineWidth = 1.2;
    for (const x of [14, 40]) { g.beginPath(); g.moveTo(x, h - 3); g.lineTo(x + 17, h - 6.5); g.stroke(); }
    if (look === 'navy') {
      /* Dust, the birds' opinion, and a clean window where somebody tried to look in. */
      g.fillStyle = dust; g.globalAlpha = .5; for (let i = 0; i < 60; i++) g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 1 + rnd() * 2); g.globalAlpha = 1;
      g.fillStyle = W[2]; for (const [x, y] of [[9, 9], [26, 22], [57, 7]]) { g.beginPath(); g.ellipse(x, y, 1.6, 1.1, 0, 0, TAU); g.fill(); g.fillRect(x - .4, y, .9, 3.4); }
    }
  }, { grain: 8, after: look === 'navy' ? g => { write(g, 'ΠΛΥΝΕ', 34, 5, '#d9cdb4'); write(g, 'ΜΕ', 41, 14, '#d9cdb4'); } : undefined });
  P.navyGlass = screen('navy');
  P.silverGlass = screen('silver');
  const nose = look => {
    const navy = look === 'navy', B = navy ? tones(C.navy, .62, .82, 1, 1.28) : tones(C.silver, .58, .78, 1, 1.18), trim = navy ? '#1d2230' : '#4b525a';
    return paint(64, 26, [...B, ...Y, trim, '#17171c', '#e9d9a6', '#fff6d0', dust, '#8e959b'], (g, w, h) => {
      fill(g, w, h, B[3], B[2], B[1]);
      if (navy) { g.fillStyle = Y[1]; g.fillRect(0, 3, w, 2.6); }
      g.fillStyle = '#17171c'; g.fillRect(17, 7.6, 30, 5.4);
      g.fillStyle = '#8e959b'; for (let y = 8.6; y < 13; y += 1.8) g.fillRect(18, y, 28, .7); g.beginPath(); g.arc(32, 10.2, 2.6, 0, TAU); g.fill();
      for (const x of [3, 49]) { g.fillStyle = '#e9d9a6'; g.fillRect(x, 6.4, 12, 6.2); g.fillStyle = '#fff6d0'; g.fillRect(x + 2, 7.6, 5, 3); g.fillStyle = '#17171c'; g.fillRect(x, 12.4, 12, .9); }
      g.fillStyle = trim; g.fillRect(0, 15.4, w, h); g.fillStyle = '#17171c'; g.fillRect(8, 20, 48, 3.4); g.fillRect(0, h - 1.4, w, 2);
      g.fillStyle = dust; g.globalAlpha = .45; for (let i = 0; i < 26; i++) g.fillRect(rnd() * w, 13 + rnd() * 13, 2 + rnd() * 6, 1); g.globalAlpha = 1;
    }, { grain: 8 });
  };
  P.navyNose = nose('navy');
  P.silverNose = nose('silver');
  const rear = look => {
    const navy = look === 'navy', B = navy ? tones(C.navy, .62, .82, 1, 1.28) : tones(C.silver, .58, .78, 1, 1.18), trim = navy ? '#1d2230' : '#4b525a';
    return paint(60, 52, [...B, ...Y, ...GLASS, trim, '#17171c', C.red, tone(C.red, .7), '#f0a030', dust], (g, w, h) => {
      fill(g, w, h, B[3], B[2], B[2], B[1]);
      pane(g, [[7, 5], [w - 7, 5], [w - 5, 21], [5, 21]]);
      g.fillStyle = B[0]; g.fillRect(w / 2 - .5, 3, 1, h); g.fillRect(4, 23.4, w - 8, .9);
      g.fillStyle = Y[1]; g.fillRect(0, 27, w, navy ? 3.4 : 4.6);
      for (const x of [0, w - 5]) { g.fillStyle = C.red; g.fillRect(x, 14, 5, 13); g.fillStyle = '#f0a030'; g.fillRect(x, 18, 5, 3); g.fillStyle = tone(C.red, .7); g.fillRect(x, 26, 5, 1); }
      g.fillStyle = '#17171c'; g.fillRect(w / 2 + 2, 33, 6, 1.6);
      g.fillStyle = trim; g.fillRect(0, h - 10, w, 10); g.fillStyle = '#17171c'; g.fillRect(0, h - 1.6, w, 2);
      g.fillStyle = dust; g.globalAlpha = .45; for (let i = 0; i < 40; i++) g.fillRect(rnd() * w, 20 + rnd() * 32, 2 + rnd() * 6, 1); g.globalAlpha = 1;
    }, { grain: 8 });
  };
  P.navyRear = rear('navy');
  P.silverRear = rear('silver');
  const roof = look => {
    const navy = look === 'navy', B = navy ? tones(C.navy, .7, .9, 1.12, 1.4) : tones(C.silver, .7, .9, 1.08, 1.22);
    return paint(28, 64, [...B, dust, W[2], '#8a6a2a'], (g, w, h) => {
      fill(g, w, h, B[2], B[2]); g.fillStyle = B[3]; g.fillRect(3, 0, w - 6, h); g.fillStyle = B[1]; g.fillRect(0, 0, 1.4, h); g.fillRect(w - 1.4, 0, 1.4, h);
      for (let y = 6; y < h; y += 9) g.fillRect(3, y, w - 6, .8);
      if (!navy) return;
      g.fillStyle = dust; g.globalAlpha = .55; for (let i = 0; i < 50; i++) { g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 1.5 + rnd() * 3, 1 + rnd() * 2, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
      g.fillStyle = W[2]; for (let i = 0; i < 7; i++) { const x = 3 + rnd() * (w - 6), y = rnd() * h; g.beginPath(); g.ellipse(x, y, 1.5, 1.1, 0, 0, TAU); g.fill(); g.fillRect(x, y, .9, 2.6); }
      g.fillStyle = '#8a6a2a'; for (let i = 0; i < 9; i++) g.fillRect(rnd() * w, rnd() * h, 2, 1.2);
    }, { grain: 9 });
  };
  P.navyRoof = roof('navy');
  P.silverRoof = roof('silver');

  /* Wheels */
  P.tyre = paint(8, 8, ['#17171c', '#26262d', '#3a3a44'], (g, w, h) => { fill(g, w, h, '#26262d', '#17171c'); g.fillStyle = '#3a3a44'; for (let x = 0; x < w; x += 2) g.fillRect(x, 0, 1, h); }, { grain: 6 });
  const hub = (cap, spokes) => paint(20, 20, ['#17171c', '#26262d', ...cap, dust], (g, w, h) => {
    g.fillStyle = '#26262d'; g.fillRect(0, 0, w, h); g.fillStyle = '#17171c'; g.beginPath(); g.arc(10, 10, 9.6, 0, TAU); g.fill();
    g.fillStyle = cap[1]; g.beginPath(); g.arc(10, 10, 6.2, 0, TAU); g.fill();
    g.fillStyle = cap[0]; for (let i = 0; i < spokes; i++) { g.beginPath(); g.arc(10 + Math.cos(i * TAU / spokes) * 4, 10 + Math.sin(i * TAU / spokes) * 4, 1.1, 0, TAU); g.fill(); }
    g.fillStyle = cap[2]; g.beginPath(); g.arc(10, 10, 1.8, 0, TAU); g.fill();
    g.fillStyle = dust; g.globalAlpha = .5; g.fillRect(0, 14, w, 6); g.globalAlpha = 1;
  }, { grain: 7 });
  P.hubNavy = hub(['#30343c', '#565c66', '#8e959b'], 5);
  P.hubSilver = hub(['#6d747b', '#a9b0b3', '#d8dcda'], 8);
  P.dark = paint(8, 8, ['#17171c', '#26262d', '#3a3a44'], (g, w, h) => fill(g, w, h, '#3a3a44', '#26262d', '#17171c'), { grain: 6 });

  /* What is stuck on them */
  const old = ['#e8d38c', '#f1e2a8', '#d2b566', '#b89448'];
  P.note = paint(80, 52, [...old, '#f3ead0', '#2a2f6a', '#8a8f98'], (g, w, h) => {
    g.fillStyle = old[1]; g.fillRect(0, 0, w, h);
    g.fillStyle = old[0]; g.fillRect(0, 0, w, 5); g.fillRect(0, 0, 6, h); g.fillRect(0, h - 8, w, 8);
    g.fillStyle = old[2]; g.fillRect(0, h - 3, w, 3); g.fillRect(w - 4, 0, 4, h); g.beginPath(); g.ellipse(58, 40, 9, 5, .3, 0, TAU); g.fill();
    g.fillStyle = old[3]; g.beginPath(); g.moveTo(w, h); g.lineTo(w - 11, h); g.lineTo(w, h - 9); g.fill(); g.fillRect(0, 25.6, w, .7);
    g.fillStyle = '#f3ead0'; g.fillRect(4, 0, 11, 4.4); g.fillRect(w - 17, 0, 11, 4.4);
  }, { grain: 9, after: (g, w) => {
    centred(g, 'ΕΡΧΟΜΑΙ', w / 2 - 1, 7, '#2a2f6a', { size: 20 });
    centred(g, 'ΣΕ 5\'', w / 2 - 6, 26, '#2a2f6a', { size: 20 });
    g.fillStyle = '#2a2f6a'; g.fillRect(49, 41, 16, 1); g.fillRect(52, 43, 9, 1);
    write(g, 'ΟΚΤ.2009', w - 44, 44, '#8a8f98');
    for (let x = 5; x < 30; x += 4) g.fillRect(x, 46 + (x % 3), 3, 1);
  } });
  P.ticket = paint(14, 22, ['#f2c9c9', '#e59a9a', '#fbe9e4', '#6a3a4a'], (g, w, h) => {
    g.fillStyle = '#f2c9c9'; g.fillRect(0, 0, w, h); g.fillStyle = '#fbe9e4'; g.fillRect(1, 5, w - 2, 8); g.fillStyle = '#e59a9a'; g.fillRect(0, 0, w, 3.4); g.fillRect(0, h - 2, w, 2);
    g.fillStyle = '#6a3a4a'; for (let y = 6; y < 19; y += 2) g.fillRect(2, y, 4 + (y * 3 % 7), .9);
  }, { grain: 5 });
  const N = tones(C.navy, .82, 1);
  P.name = paint(64, 11, [...N, Y[1]], (g, w, h) => { g.fillStyle = N[1]; g.fillRect(0, 0, w, h); }, { grain: 4, after: (g, w) => centred(g, 'ΠΑΝΕΠΙΣΤΗΜΙΟ', w / 2, 2, Y[1]) });
  /* Not the real emblem: a pigeon who has borrowed a helmet. */
  P.badge = paint(24, 24, [...N, Y[1], Y[0]], (g, w, h) => {
    g.fillStyle = N[1]; g.fillRect(0, 0, w, h);
    g.fillStyle = Y[1];
    g.beginPath(); g.moveTo(5, 9); g.quadraticCurveTo(7, 1, 16, 2.4); g.quadraticCurveTo(21, 4, 20.6, 11); g.lineTo(18.6, 7); g.quadraticCurveTo(13, 3.6, 8, 8); g.fill();
    g.beginPath(); g.ellipse(11.4, 11.6, 5.6, 5.4, 0, 0, TAU); g.fill();
    g.fillRect(7, 12, 9, 9); g.beginPath(); g.moveTo(7, 21); g.lineTo(18, 21); g.lineTo(20, 23.4); g.lineTo(5, 23.4); g.fill();
    g.beginPath(); g.moveTo(5.6, 12.4); g.lineTo(1.4, 14.4); g.lineTo(6, 15.6); g.fill();
    g.fillStyle = N[1]; g.fillRect(7.4, 10.6, 2.6, 2.2); g.fillRect(9.4, 12.8, 1.2, 5); g.fillRect(12.4, 16, 4, 1);
    g.fillStyle = Y[0]; g.fillRect(8, 20, 9, 1);
  }, { grain: 3 });
  const plate = text => paint(46, 11, [W[2], W[1], '#2b4ea0', '#17171c'], (g, w, h) => { g.fillStyle = W[2]; g.fillRect(0, 0, w, h); g.fillStyle = W[1]; g.fillRect(0, h - 1.4, w, 1.4); g.fillStyle = '#2b4ea0'; g.fillRect(0, 0, 4, h); },
    { grain: 3, after: (g, w) => { g.fillStyle = '#17171c'; g.fillRect(0, 0, w, 1); g.fillRect(0, 10, w, 1); g.fillRect(w - 1, 0, 1, 11); centred(g, text, w / 2 + 2, 2, '#17171c'); } });
  /* Σ, Λ, Π and Δ are never used on real plates, so none of these can exist. */
  P.plateNavy = plate('ΣΕΛ-5005'); P.plateSilver = plate('ΚΛΠ-0003'); P.plateMoped = plate('ΔΛ-42');

  /* The moped */
  const R = tones(C.red, .55, .78, 1, 1.25);
  P.red = paint(16, 16, R, (g, w, h) => { fill(g, w, h, R[3], R[2], R[1]); g.fillStyle = R[0]; g.fillRect(0, h - 2, w, 2); g.fillStyle = R[3]; g.fillRect(2, 2, 6, 1.4); }, { grain: 8 });
  P.shield = paint(20, 24, [...W, ...R], (g, w, h) => { fill(g, w, h, W[2], W[2], W[1]); g.fillStyle = R[2]; g.fillRect(0, 0, w, 4); g.fillStyle = W[0]; g.fillRect(w / 2 - .5, 5, 1, h); g.fillRect(0, h - 2, w, 2); }, { grain: 7 });
  P.spokes = paint(20, 20, ['#17171c', '#26262d', '#8e959b', '#c9cdca'], (g, w, h) => {
    g.fillStyle = '#26262d'; g.fillRect(0, 0, w, h); g.fillStyle = '#17171c'; g.beginPath(); g.arc(10, 10, 9.6, 0, TAU); g.fill();
    g.fillStyle = '#26262d'; g.beginPath(); g.arc(10, 10, 6.6, 0, TAU); g.fill();
    g.strokeStyle = '#8e959b'; g.lineWidth = .8; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(10, 10); g.lineTo(10 + Math.cos(i * TAU / 8) * 6.6, 10 + Math.sin(i * TAU / 8) * 6.6); g.stroke(); }
    g.beginPath(); g.arc(10, 10, 6.6, 0, TAU); g.stroke();
    g.fillStyle = '#c9cdca'; g.beginPath(); g.arc(10, 10, 1.8, 0, TAU); g.fill();
  }, { grain: 5 });
  const K = ['#1f5f8a', '#2f86b8', '#61b0d8'];
  P.box = paint(24, 16, [...K, '#17171c'], (g, w, h) => {
    fill(g, w, h, K[2], K[1], K[0]);
    g.fillStyle = '#17171c'; for (let x = 2; x < w - 2; x += 4) for (let y = 4; y < h - 3; y += 4) g.fillRect(x, y, 2.4, 2.4);
    g.fillStyle = K[2]; g.fillRect(0, 0, w, 2.4); g.fillStyle = K[0]; g.fillRect(0, h - 2, w, 2);
  }, { grain: 7 });
  P.lamp = paint(12, 12, ['#8e959b', '#e9d9a6', '#fff6d0', '#17171c'], (g, w, h) => { g.fillStyle = '#17171c'; g.fillRect(0, 0, w, h); g.fillStyle = '#8e959b'; g.beginPath(); g.arc(6, 6, 5.4, 0, TAU); g.fill(); g.fillStyle = '#e9d9a6'; g.beginPath(); g.arc(6, 6, 4, 0, TAU); g.fill(); g.fillStyle = '#fff6d0'; g.fillRect(4, 3.4, 3, 2); }, { grain: 4 });
  P.leaf = paint(8, 8, ['#8a6a2a', '#b08a3a', '#6e5a2a'], (g, w, h) => { g.fillStyle = '#b08a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a6a2a'; g.fillRect(0, 3.4, w, 1); g.fillRect(0, 6, w, 2); }, { grain: 12 });
  return P;
}

/* ---------- Shapes ---------- */

/** The hull of a van. Each face takes the picture that suits the way it looks. */
function hull({ stations: S, screen, y }, skin) {
  const z0 = S[0][0], z1 = S[S.length - 1][0], L = z1 - z0, W = Math.max(...S.map(s => s[5])), n = S.length;
  const ring = ([z, a, b, c, wa, wb, wc]) => [[wa, a, z], [wb, b, z], [wc, c, z], [-wc, c, z], [-wb, b, z], [-wa, a, z]];
  const R = S.map(ring), into = ([u0, v0, u1, v1], u, v) => [u0 + (u1 - u0) * Math.max(0, Math.min(1, u)), v0 + (v1 - v0) * Math.max(0, Math.min(1, v))];
  const side = p => [...p, ...into(skin.side, (z1 - p[2]) / L, (p[1] - y[0]) / (y[1] - y[0]))];
  const top = p => [...p, ...into(skin.roof, (p[0] + W) / (2 * W), (p[2] - z0) / L)];
  const under = p => [...p, ...into(skin.dark, .5, .5)];
  const cap = (pts, pic, mirror) => { const ys = pts.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys); return pts.map(p => [...p, ...into(pic, mirror ? (W - p[0]) / (2 * W) : (p[0] + W) / (2 * W), (p[1] - lo) / (hi - lo))]); };
  return shape(tri => {
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    for (let i = 0; i + 1 < n; i++) {
      const A = R[i], B = R[i + 1];
      for (const k of [0, 1, 3, 4]) quad(side(A[k]), side(A[k + 1]), side(B[k + 1]), side(B[k]));
      quad(under(A[5]), under(A[0]), under(B[0]), under(B[5]));
      if (i === screen) {
        const g = (p, v) => [...p, ...into(skin.glass, (p[0] + S[i][6]) / (2 * S[i][6]), v)];
        quad(g(A[2], 1), g(A[3], 1), g([B[3][0], B[3][1], B[3][2]], 0), g(B[2], 0));
      } else quad(top(A[2]), top(A[3]), top(B[3]), top(B[2]));
    }
    const f = cap(R[n - 1], skin.nose), r = cap(R[0], skin.rear, true);
    for (let k = 1; k < 5; k++) { tri(f[0], f[k], f[k + 1]); tri(r[0], r[k + 1], r[k]); }
  }, { flat: true });
}

/** A wheel lying along x, its outer face towards +x. flat: 0 to 1, how much air is missing. */
function wheel(r, wide, tyre, cap, sag = 0) {
  const n = 9, sq = y => y < 0 ? y * (1 - sag * .45) : y, P = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU; return [Math.cos(a) * r * (1 + (Math.sin(a) < -.5 ? sag * .22 : 0)), sq(Math.sin(a) * r)]; });
  const [u0, v0, u1, v1] = tyre, [a0, b0, a1, b1] = cap;
  return shape(tri => {
    for (let i = 0; i < n; i++) {
      const [z, y] = P[i], [c, d] = P[i + 1];
      tri([0, y, z, u0, v0], [wide, d, c, u1, v1], [0, d, c, u1, v0]); tri([0, y, z, u0, v0], [wide, y, z, u0, v1], [wide, d, c, u1, v1]);
      const uv = (p, q) => [(a0 + a1) / 2 + p / r * (a1 - a0) / 2, (b0 + b1) / 2 + q / r * (b1 - b0) / 2];
      tri([wide, d, c, ...uv(-c, d)], [wide, y, z, ...uv(-z, y)], [wide, 0, 0, ...uv(0, 0)]);
    }
  }, { flat: true });
}

const leafLitter = (rnd, skin, n, x0, x1, y, z0, z1, slope = 0) => join(...Array.from({ length: n }, () => {
  const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), a = rnd() * TAU, c = Math.cos(a) * .07, s = Math.sin(a) * .045, h = y + (z - z0) * slope + .012;
  return card([x - c, h, z + s], [x + s, h, z + c], [x + c, h, z - s], [x - s, h, z - c], skin);
}));

function van(b, V, v, rnd) {
  const navy = v.look === 'navy', B = BODY[v.look], at = V.at, S = B.stations, m = V.material;
  const skin = { side: at[v.look + 'Side'], roof: at[v.look + 'Roof'], glass: at[v.look + 'Glass'], nose: at[v.look + 'Nose'], rear: at[v.look + 'Rear'], dark: at.dark };
  /* The navy one sags over its flat tyre: front left, the side the yard can see. */
  const here = pose(v.x, 0, v.z, v.angle), sunk = navy ? here.clone().multiply(pose(0, -.035, 0, 0, 1, .014, .026)) : here;
  const on = (s, o) => b.add(s, m, { at: sunk, ...o });
  on(hull(B, skin), { line: true });
  B.wheels.forEach(([z, r], axle) => [1, -1].forEach(sideways => {
    const gone = navy && axle === 0 && sideways === 1, w = wheel(r, .22, at.tyre, at[navy ? 'hubNavy' : 'hubSilver'], gone ? 1 : 0);
    b.add(w, m, { at: here.clone().multiply(pose(sideways * B.track, gone ? r * .56 : r, z, sideways < 0 ? Math.PI : 0)), line: true });
  }));
  /* mirrors */
  const sz = S[B.screen + 1][0], sy = S[B.screen + 1][2];
  for (const sx of [1, -1]) on(crate(sx * (S[2][5] + .02) - .09, sx * (S[2][5] + .02) + .09, sy + .06, sy + .3, sz - .28, sz - .2, { all: at.dark, z: part(skin.glass, .3, .3, .5, .6) }), { line: true });
  /* stickers on both sides: the name and the badge */
  const sideY = navy ? .62 : .5, wb = S[2][5] + .012;
  for (const sx of [1, -1]) {
    const flip = (z, w, h, pic, y = sideY) => on(card([sx * wb, y, z + sx * w / 2], [sx * wb, y, z - sx * w / 2], [sx * wb, y + h, z - sx * w / 2], [sx * wb, y + h, z + sx * w / 2], pic));
    if (navy) { flip(-.75, 1.5, .26, at.name); flip(.42, .5, .5, at.badge, .46); } else flip(.6, .34, .34, at.badge, .46);
  }
  /* plates */
  const zn = S[5][0] + .012, zr = S[0][0] - .012, plate = at[navy ? 'plateNavy' : 'plateSilver'];
  on(card([-.26, .5, zn], [.26, .5, zn], [.26, .62, zn], [-.26, .62, zn], plate));
  on(card([.26, .56, zr], [-.26, .56, zr], [-.26, .68, zr], [.26, .68, zr], plate));

  /* On the windscreen. It runs from the top edge (station `screen`) down to the bonnet. */
  const [zt, , , yt] = S[B.screen], [zb, , , yb] = S[B.screen + 1], len = Math.hypot(zb - zt, yt - yb), ux = [0, (yt - yb) / len, (zt - zb) / len], out = [0, ux[2] * -1, ux[1]];
  const onGlass = (x, t, w, h, pic, lean = 0) => {
    const o = [x, yb + ux[1] * t + out[1] * .015, zb + ux[2] * t + out[2] * .015], c = Math.cos(lean), s = Math.sin(lean), r = [c, s * ux[1], s * ux[2]], u = [-s, c * ux[1], c * ux[2]];
    const p = (i, j) => [o[0] + r[0] * i * w / 2 + u[0] * j * h, o[1] + r[1] * i * w / 2 + u[1] * j * h, o[2] + r[2] * i * w / 2 + u[2] * j * h];
    on(card(p(-1, 0), p(1, 0), p(1, 1), p(-1, 1), pic));
  };
  if (navy) {
    onGlass(-.34, .2, .92, .6, at.note, .06);
    on(leafLitter(rnd, at.leaf, 9, -.7, .7, S[3][3], S[3][0] + .05, S[4][0] - .1, (S[4][3] - S[3][3]) / (S[4][0] - S[3][0])));
    on(leafLitter(rnd, at.leaf, 6, -.6, .6, S[2][3], -1.6, .6));
    /* Weeds have had time to find the wheels. */
    const P = plants();
    for (const [x, z, size] of [[.95, 1.9, .34], [1.02, 1.15, .42], [.9, -1.1, .3], [.3, 2.5, .3], [-.5, 2.52, .24], [1, .2, .26], [-1, 1.6, .3]])
      b.add(tuft(rnd, P.at.blade, size), P.leaf, { at: here.clone().multiply(pose(x, 0, z)) });
  } else {
    /* Three tickets. The third is for the other two. */
    onGlass(-.42, .1, .13, .21, at.ticket, .5); onGlass(-.3, .12, .13, .21, at.ticket, .12); onGlass(-.16, .09, .13, .21, at.ticket, -.3);
    /* roof bars */
    for (const z of [-1.5, -.2]) on(crate(-.76, .76, S[2][3] + .06, S[2][3] + .1, z - .03, z + .03, at.dark));
    for (const sx of [1, -1]) on(crate(sx * .7 - .02, sx * .7 + .02, S[2][3], S[2][3] + .08, -1.75, .1, at.dark));
  }
}

/* The kind of moped everybody's uncle has: step-through frame, leg shield, a crate tied on the back. */
function moped(b, V) {
  const at = V.at, here = pose(MOPED.x, 0, MOPED.z, MOPED.angle).multiply(pose(0, 0, 0, 0, 1, 0, -.12));
  const add = (s, o) => b.add(s, V.material, { at: here, ...o });
  const wheelAt = z => wear(loft([[-.04, .26], [.04, .26]], 9), at.tyre);
  for (const z of [.6, -.6]) {
    b.add(wheelAt(z), V.material, { at: here.clone().multiply(pose(0, .27, z, 0, 1, 0, Math.PI / 2)), line: true });
    for (const sx of [1, -1]) add(card([sx * .045, .03, z + sx * .24], [sx * .045, .03, z - sx * .24], [sx * .045, .51, z - sx * .24], [sx * .045, .51, z + sx * .24], at.spokes));
  }
  add(join(
    crate(-.09, .09, .3, .44, -.5, .34, at.red), crate(-.13, .13, .44, .7, -.78, -.08, at.red),
    crate(-.15, .15, .7, .8, -.66, -.02, at.dark),
    crate(-.21, .21, .34, .92, .3, .36, { all: at.shield, y: null }),
    crate(-.07, .07, .5, .62, .5, .82, at.red),
    crate(-.09, .09, .84, 1.02, .34, .5, { all: at.red, Z: at.lamp })
  ), { line: true });
  add(pipe([[0, .27, .62, .03], [0, .92, .4, .03]], 4, at.dark, { smooth: false }));
  add(pipe([[-.3, 1.02, .36, .018], [-.1, 1.06, .42, .018], [.1, 1.06, .42, .018], [.3, 1.02, .36, .018]], 3, at.dark, { smooth: false }));
  for (const sx of [1, -1]) { add(pipe([[sx * .22, 1.04, .4, .01], [sx * .3, 1.26, .36, .01]], 3, at.dark, { smooth: false })); add(crate(sx * .3 - .06, sx * .3 + .06, 1.24, 1.33, .34, .36, { all: at.dark, z: part(at.navyGlass, .3, .3, .5, .6) }), { line: true }); }
  add(crate(-.2, .2, .8, 1.06, -1, -.62, { all: at.box, Y: at.dark }), { line: true });
  add(card([.13, .52, -.905], [-.13, .52, -.905], [-.13, .62, -.905], [.13, .62, -.905], part(at.plateMoped, 0, 0, .74, 1)));
  add(pipe([[.02, .32, -.1, .012], [.16, .02, -.02, .012]], 3, at.dark, { smooth: false }));
}

export function addVehicles(b) {
  const V = pack(pictures()), rnd = dice(87);
  V.material = flat(V.map);
  for (const v of VANS) van(b, V, v, rnd);
  moped(b, V);
}
